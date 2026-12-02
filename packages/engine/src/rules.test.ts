import assert from "node:assert/strict";
import test from "node:test";
import { applyAction, createGame, legalMoves, openRouteLength, wallRefusal } from "@obelisk/engine";
import type { Action, Cell, Game, RuleSet, Wall, WallType } from "@obelisk/engine";

const cell = (row: number, col: number): Cell => ({ row, col });
const place = (
  row: number,
  col: number,
  kind: WallType = "stone",
  axis: "horizontal" | "vertical" = "horizontal",
): Action => ({ type: "wall", wall: { row, col, axis }, kind });
const move = (row: number, col: number): Action => ({ type: "move", to: cell(row, col) });
const stone = (row: number, col: number, axis: "horizontal" | "vertical" = "horizontal"): Wall => ({
  row,
  col,
  axis,
  owner: 1,
  kind: "stone",
});

function position(a: Cell, b: Cell, walls: readonly Wall[] = [], ruleSet: RuleSet["id"] = "arsenal"): Game {
  const game = createGame({ ruleSet });
  return {
    ...game,
    walls,
    players: [
      { ...game.players[0], at: a },
      { ...game.players[1], at: b },
    ],
  };
}

function apply(game: Game, action: Action) {
  const result = applyAction(game, action);
  assert(result.ok, !result.ok ? result.reason : undefined);
  return result;
}

test("Arsenal opens with opposing pawns, a choice of steps and a ten-wall inventory", () => {
  const game = createGame({ ruleSet: "arsenal" });
  assert.deepEqual(
    game.players.map((player) => player.at),
    [cell(8, 4), cell(0, 4)],
  );
  assert.deepEqual(game.players[0].stock, { stone: 8, phantom: 1, gate: 1 });
  assert.deepEqual(legalMoves(game), [cell(7, 4), cell(8, 3), cell(8, 5)]);
  assert.equal(openRouteLength(game, 0), 8);
  assert.equal(openRouteLength(game, 1), 8);
});

for (const ruleSet of ["classic", "arsenal"] as const) {
  test(`${ruleSet}: an accepted move changes only the active pawn and advances the turn`, () => {
    const prior = createGame({ ruleSet });
    const next = apply(prior, move(7, 4)).game;
    assert.equal(next.turn, 1);
    assert.equal(next.turnsPlayed, 1);
    assert.deepEqual(next.players[0].at, cell(7, 4));
    assert.deepEqual(prior.players[0].at, cell(8, 4));
    assert.deepEqual(next.players[1], prior.players[1]);
    assert.deepEqual(applyAction(prior, move(6, 4)), { ok: false, reason: "move" });
  });

  test(`${ruleSet}: a straight jump clears an adjacent rival and takes precedence over diagonals`, () => {
    const game = position(cell(4, 4), cell(3, 4), [], ruleSet);
    assert(legalMoves(game).some(({ row, col }) => row === 2 && col === 4));
    assert(!legalMoves(game).some(({ row, col }) => row === 3 && col === 3));
    assert.deepEqual(apply(game, move(2, 4)).game.players[0].at, cell(2, 4));
  });

  test(`${ruleSet}: a blocked straight jump opens only unblocked diagonals`, () => {
    const game = position(cell(4, 4), cell(3, 4), [stone(2, 4), stone(2, 3, "vertical")], ruleSet);
    assert.deepEqual(legalMoves(game), [cell(3, 5), cell(5, 4), cell(4, 3), cell(4, 5)]);
  });

  test(`${ruleSet}: the board edge also blocks the straight jump`, () => {
    const game = position(cell(1, 4), cell(0, 4), [], ruleSet);
    assert.deepEqual(legalMoves(game).slice(0, 2), [cell(0, 5), cell(0, 3)]);
  });

  test(`${ruleSet}: a wall between the two pawns prevents the jump entirely`, () => {
    const game = position(cell(4, 4), cell(3, 4), [stone(3, 4)], ruleSet);
    assert.deepEqual(legalMoves(game), [cell(5, 4), cell(4, 3), cell(4, 5)]);
  });

  test(`${ruleSet}: reaching the opposite edge ends play immediately`, () => {
    const game = position(cell(1, 4), cell(6, 4), [], ruleSet);
    const won = apply(game, move(0, 4)).game;
    assert.equal(won.result?.winner, 0);
    assert.deepEqual(legalMoves(won), []);
    assert.deepEqual(applyAction(won, place(1, 1)), { ok: false, reason: "finished" });
  });
}

test("walls reject out-of-bounds anchors, partial overlaps and perpendicular crossings", () => {
  const game = apply(createGame({ ruleSet: "arsenal" }), place(3, 3)).game;
  assert.equal(game.players[0].stock.stone, 7);
  assert.deepEqual(applyAction(game, place(8, 3)), { ok: false, reason: "bounds" });
  assert.deepEqual(applyAction(game, place(3, 4)), { ok: false, reason: "collision" });
  assert.deepEqual(applyAction(game, place(3, 3, "stone", "vertical")), { ok: false, reason: "collision" });
  assert.equal(wallRefusal(game, { row: 3, col: 5, axis: "horizontal" }, "stone"), null);
});

test("even a temporary wall cannot seal a goal route", () => {
  const game = position(cell(8, 0), cell(0, 4), [stone(7, 1, "vertical")]);
  assert(Number.isFinite(openRouteLength(game, 0)));
  for (const kind of ["stone", "phantom", "gate"] as const) {
    assert.deepEqual(applyAction(game, place(7, 0, kind)), { ok: false, reason: "route" });
  }
});

test("a Phantom ages only on accepted rival turns and disappears on the second", () => {
  const first = apply(createGame({ ruleSet: "arsenal" }), place(0, 3, "phantom"));
  assert.deepEqual(first.game.walls[0], { ...stone(0, 3), kind: "phantom", owner: 0, enemyTurnsLeft: 2 });
  assert.deepEqual(applyAction(first.game, move(1, 4)), { ok: false, reason: "move" });
  const rival = apply(first.game, move(0, 5));
  assert.deepEqual(rival.game.walls[0], { ...first.game.walls[0], enemyTurnsLeft: 1 });
  const owner = apply(rival.game, move(7, 4));
  assert.deepEqual(owner.game.walls, rival.game.walls);
  const last = apply(owner.game, move(1, 5));
  assert.equal(last.expired, 1);
  assert.deepEqual(last.game.walls, []);
  assert.equal(last.game.players[0].stock.phantom, 0);
  assert.deepEqual(applyAction(last.game, place(1, 1, "phantom")), { ok: false, reason: "stock" });
  assert.equal(wallRefusal(last.game, { row: 0, col: 3, axis: "horizontal" }, "stone"), null);
});

test("the owner can move through their Phantom without aging it", () => {
  const opening = apply(createGame({ ruleSet: "arsenal" }), place(7, 3, "phantom")).game;
  const rival = apply(opening, move(1, 4)).game;
  const owner = apply(rival, move(7, 4));
  assert.equal(owner.expired, 0);
  assert.deepEqual(owner.game.walls, rival.walls);
});

test("an unspent gate blocks the rival and locks after its owner crosses", () => {
  const gate = { ...stone(4, 4), owner: 0, kind: "gate", locked: false } as const;
  const game = position(cell(5, 4), cell(4, 5), [gate]);
  assert.deepEqual(applyAction({ ...game, turn: 1 }, move(5, 5)), { ok: false, reason: "move" });
  const crossed = apply(game, move(4, 4));
  assert.equal(crossed.gatesLocked, 1);
  assert.deepEqual(crossed.game.walls, [{ ...gate, locked: true }]);
  const passedBack = apply(crossed.game, move(3, 5)).game;
  assert.deepEqual(applyAction(passedBack, move(5, 4)), { ok: false, reason: "move" });
});

test("a jump across one edge of a Phase Gate uses its charge", () => {
  const gate = { ...stone(3, 4), owner: 0, kind: "gate", locked: false } as const;
  const game = position(cell(4, 4), cell(3, 4), [gate]);
  const crossed = apply(game, move(2, 4));
  assert.equal(crossed.gatesLocked, 1);
  assert.deepEqual(crossed.game.walls, [{ ...gate, locked: true }]);
});

test("entering an isolated pocket through a gate is illegal", () => {
  const gate = { ...stone(7, 0), owner: 0, kind: "gate", locked: false } as const;
  const game = position(cell(7, 0), cell(0, 4), [gate, stone(7, 1, "vertical")]);
  assert.deepEqual(applyAction(game, move(8, 0)), { ok: false, reason: "move" });
});

test("a seeded action sequence replays deterministically and preserves both routes", () => {
  let game = createGame({ ruleSet: "arsenal" });
  let seed = 8123;
  const history: Action[] = [];
  for (let turn = 0; turn < 80 && game.result === null; turn++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const steps = legalMoves(game);
    assert(steps.length > 0);
    const candidate = place(
      seed % 8,
      (seed >>> 7) % 8,
      turn % 5 === 0 ? "phantom" : turn % 7 === 0 ? "gate" : "stone",
      seed & 1 ? "horizontal" : "vertical",
    );
    const action = applyAction(game, candidate).ok
      ? candidate
      : ({ type: "move", to: steps[seed % steps.length] } as const);
    history.push(action);
    game = apply(game, action).game;
    assert(Number.isFinite(openRouteLength(game, 0)));
    assert(Number.isFinite(openRouteLength(game, 1)));
  }
  assert.deepEqual(
    history.reduce((state, action) => apply(state, action).game, createGame({ ruleSet: "arsenal" })),
    game,
  );
});

test("Classic starts by default with ten Stone walls for both players", () => {
  const game = createGame();
  assert.equal(game.ruleSet, "classic");
  assert.deepEqual(
    game.players.map(({ stock }) => stock),
    [
      { stone: 10, phantom: 0, gate: 0 },
      { stone: 10, phantom: 0, gate: 0 },
    ],
  );
});

test("Classic can start with either player", () => {
  const game = createGame({ first: 1 });
  assert.equal(game.turn, 1);
  assert.deepEqual(apply(game, move(1, 4)).game.players[1].at, cell(1, 4));
});

test("Classic refuses both Arsenal wall types before board checks", () => {
  const game = apply(createGame(), place(3, 3)).game;
  for (const kind of ["phantom", "gate"] as const) {
    assert.deepEqual(applyAction(game, place(3, 3, kind)), { ok: false, reason: "stock" });
  }
});

test("Classic accepts ten Stone placements and refuses the eleventh", () => {
  let game = createGame();
  for (let index = 0; index < 10; index++) {
    game = apply(game, place(2 + Math.floor(index / 4), (index % 4) * 2)).game;
    assert.equal(game.players[0].stock.stone, 9 - index);
    game = apply(game, move(0, index % 2 === 0 ? 5 : 4)).game;
  }
  assert.equal(game.walls.length, 10);
  assert.deepEqual(applyAction(game, place(6, 3)), { ok: false, reason: "stock" });
});

test("Classic rejects a Stone wall that seals a goal route", () => {
  const game = position(cell(8, 0), cell(0, 4), [stone(7, 1, "vertical")], "classic");
  assert.deepEqual(applyAction(game, place(7, 0)), { ok: false, reason: "route" });
});

test("a complete Classic duel reaches a win from the opening position", () => {
  let game = createGame();
  for (let row = 7; row >= 0; row--) {
    game = apply(game, move(row, 4)).game;
    if (row > 0) game = apply(game, move(0, row % 2 === 1 ? 5 : 6)).game;
  }
  assert.equal(game.result?.winner, 0);
  assert.equal(game.turnsPlayed, 15);
  assert.equal(game.ruleSet, "classic");
});
