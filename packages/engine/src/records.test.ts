import assert from "node:assert/strict";
import test from "node:test";
import {
  actionToText,
  applyAction,
  BOARD_SIZE,
  cellToText,
  createGame,
  hasLegalAction,
  legalMoves,
  otherSide,
  positionSnapshot,
  recordFrom,
  replay,
  RULES_VERSION,
  textToAction,
  textToCell,
  WALL_TYPES,
} from "@obelisk/engine";
import type { Action, Game, Side } from "@obelisk/engine";

const pawnMove = (row: number, col: number): Action => ({ type: "move", to: { row, col } });

function play(game: Game, action: Action) {
  const played = applyAction(game, action);
  assert(played.ok, !played.ok ? played.reason : undefined);
  return played;
}

test("rules-v1 notation uses the southwest cell of a wall's midpoint", () => {
  const pairs: readonly [string, Action][] = [
    ["e2", pawnMove(7, 4)],
    ["d1h", { type: "wall", kind: "stone", wall: { row: 7, col: 3, axis: "horizontal" } }],
    ["e3v", { type: "wall", kind: "stone", wall: { row: 5, col: 4, axis: "vertical" } }],
    ["pd1h", { type: "wall", kind: "phantom", wall: { row: 7, col: 3, axis: "horizontal" } }],
    ["ge3v", { type: "wall", kind: "gate", wall: { row: 5, col: 4, axis: "vertical" } }],
    ["--", { type: "pass" }],
  ];
  for (const [text, action] of pairs) {
    assert.equal(actionToText(action), text);
    assert.deepEqual(textToAction(text), action);
  }
  for (const text of ["e2\n", "d1h\n", "E2", "e0", "i9h", "a9v", "d1x", "gpz1v", " --", "#resign"]) {
    assert.equal(textToAction(text), null, text);
  }
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      assert.deepEqual(textToCell(cellToText({ row, col })), { row, col });
    }
  }
});

test("a third occurrence draws even when the first occurrence is the opening", () => {
  const initial = createGame();
  const cycle = [pawnMove(8, 5), pawnMove(0, 5), pawnMove(8, 4), pawnMove(0, 4)];
  const second = cycle.reduce((game, action) => play(game, action).game, initial);
  assert.equal(second.result, null);
  const third = cycle.reduce((game, action) => play(game, action).game, second);
  assert.deepEqual(third.result, { winner: null, reason: "repetition" });
  assert.deepEqual(legalMoves(third), []);
  assert.deepEqual(applyAction(third, cycle[0]), { ok: false, reason: "finished" });
});

test("identical hashes with different canonical positions do not cause a draw", () => {
  const initial = createGame();
  const next = play(initial, pawnMove(8, 5)).game;
  const collision = { hash: positionSnapshot(next).hash, key: "a different position" };
  assert.equal(
    play({ ...initial, positionHistory: [collision, collision] }, pawnMove(8, 5)).game.result,
    null,
  );
});

test("fingerprints include rule set, turn, wall effects and stock, independent of wall order", () => {
  const initial = createGame({ ruleSet: "arsenal" });
  const first = play(initial, textToAction("pd1h")!).game;
  const game = play(first, textToAction("ge3v")!).game;
  const initialKey = positionSnapshot(game);
  assert.deepEqual(positionSnapshot({ ...game, walls: [...game.walls].reverse() }), initialKey);
  assert.notDeepEqual(positionSnapshot({ ...game, turn: 1 }), initialKey);
  assert.notDeepEqual(positionSnapshot({ ...game, ruleSet: "classic" }), initialKey);
  assert.notDeepEqual(
    positionSnapshot({ ...game, players: [initial.players[0], game.players[1]] }),
    initialKey,
  );
  for (const effect of ["phantom", "gate"] as const) {
    const walls = game.walls.map((wall) => {
      if (effect === "phantom" && wall.kind === "phantom") return { ...wall, enemyTurnsLeft: 2 as const };
      if (effect === "gate" && wall.kind === "gate") return { ...wall, locked: true };
      return wall;
    });
    assert.notDeepEqual(positionSnapshot({ ...game, walls }), initialKey);
  }
});

test("passes require no legal action and forced passes are recorded through to a draw", () => {
  const start = createGame();
  const pass = { type: "pass" } as const;
  assert.deepEqual(applyAction(start, pass), { ok: false, reason: "pass" });

  const emptyStock = { stone: 0, phantom: 0, gate: 0 };
  const pocket: Game = {
    ...start,
    players: [
      { at: { row: 1, col: 0 }, stock: emptyStock },
      { at: { row: 0, col: 0 }, stock: emptyStock },
    ],
    walls: [
      { row: 0, col: 0, axis: "vertical", kind: "stone", owner: 0 },
      { row: 1, col: 0, axis: "horizontal", kind: "stone", owner: 1 },
    ],
    positionHistory: [],
  };
  assert.equal(hasLegalAction(pocket), false);
  const played = play({ ...pocket, positionHistory: [positionSnapshot(pocket)] }, pass);
  assert.deepEqual(played.actions, [pass, pass, pass, pass]);
  assert.equal(played.game.turnsPlayed, 4);
  assert.deepEqual(played.game.result, { winner: null, reason: "repetition" });
});

test("replay rejects an invalid turn, an unsupported version and a mismatched result", () => {
  const record = recordFrom({ ruleSet: "classic", first: 0, actions: [pawnMove(7, 4)] });
  assert.equal(record.rulesVersion, RULES_VERSION);
  assert.match(replay({ ...record, rulesVersion: 0 }).error ?? "", /Unsupported/);
  assert.equal(replay({ ...record, actions: ["e2", "--"] }).game.turnsPlayed, 1);
  assert.match(replay({ ...record, actions: ["e2", "--"] }).error ?? "", /refused/);
  assert.match(replay({ ...record, result: { winner: 1, reason: "goal" } }).error ?? "", /does not match/);
  const timeout = { winner: 0, reason: "timeout" } as const;
  assert.deepEqual(replay({ ...record, result: timeout }).game.result, timeout);
  assert.deepEqual(replay({ ...record, actions: ["e2", "#resign"] }).game.result, {
    winner: 0,
    reason: "resign",
  });
});

test("200 seeded duels round-trip through records and action notation", () => {
  let seed = 2119;
  const random = (range: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 12) % range;
  };
  for (let duel = 0; duel < 200; duel++) {
    const ruleSet = duel % 2 === 0 ? "classic" : "arsenal";
    const first = random(2) as Side;
    let game = createGame({ ruleSet, first });
    const actions: Action[] = [];
    for (let step = 0; step < 45 && !game.result; step++) {
      const wall: Action = {
        type: "wall",
        kind: WALL_TYPES[random(WALL_TYPES.length)],
        wall: { row: random(8), col: random(8), axis: random(2) ? "horizontal" : "vertical" },
      };
      const candidate = step % 3 === 0 ? applyAction(game, wall) : null;
      const moves = legalMoves(game);
      const next = candidate?.ok ? candidate : play(game, { type: "move", to: moves[random(moves.length)] });
      for (const action of next.actions) assert.deepEqual(textToAction(actionToText(action)), action);
      actions.push(...next.actions);
      game = next.game;
    }
    if (!game.result) game = { ...game, result: { winner: otherSide(game.turn), reason: "resign" } };
    assert(game.result);
    const record = recordFrom({ ruleSet, first, actions, result: game.result });
    assert.deepEqual(replay(record), { game }, `Duel ${duel + 1}`);
  }
});
