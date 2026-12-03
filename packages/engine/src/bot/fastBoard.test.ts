import assert from "node:assert/strict";
import test from "node:test";
import {
  applyAction,
  createGame,
  FastBoard,
  legalMoves,
  legalWalls,
  routeLengths,
  WALL_TYPES,
} from "@obelisk/engine";
import type { Action, Game, Side, WallType } from "@obelisk/engine";

const to = (row: number, col: number): Action => ({ type: "move", to: { row, col } });
const wall = (row: number, col: number, kind: WallType = "stone"): Action => ({
  type: "wall",
  wall: { row, col, axis: "horizontal" },
  kind,
});

function play(game: Game, action: Action): Game {
  const result = applyAction(game, action);
  assert(result.ok, !result.ok ? result.reason : undefined);
  return result.game;
}

function compare(fast: FastBoard, game: Game) {
  assert.deepEqual(fast.legalMoves(), legalMoves(game));
  for (const kind of WALL_TYPES) assert.deepEqual(fast.legalWalls(kind), legalWalls(game, kind));
  assert.deepEqual([fast.routeLength(0), fast.routeLength(1)], routeLengths(game));
  assert.deepEqual(fast.result, game.result);
}

test("matches and undoes a Phase Gate crossing and Phantom expiry", () => {
  let game = createGame({ ruleSet: "arsenal" });
  const fast = FastBoard.fromGame(game);
  const history = [game];
  const hashes = [fast.hash];
  for (const action of [wall(7, 3, "gate"), wall(0, 3, "phantom"), to(7, 4), to(0, 5), to(6, 4)]) {
    game = play(game, action);
    assert(fast.make(action));
    assert.deepEqual(fast.toGame(), game);
    assert.equal(fast.hash, FastBoard.fromGame(game).hash);
    history.push(game);
    hashes.push(fast.hash);
    compare(fast, game);
  }
  for (let index = history.length - 2; index >= 0; index--) {
    assert(fast.unmake());
    assert.equal(fast.hash, hashes[index]);
    assert.deepEqual(fast.toGame(), history[index]);
    compare(fast, history[index]);
  }
  assert.equal(fast.unmake(), false);
});

test("both rule sets reach a goal and restore the previous position on undo", () => {
  for (const ruleSet of ["classic", "arsenal"] as const) {
    let game = createGame({ ruleSet });
    const fast = FastBoard.fromGame(game);
    for (let row = 7; row >= 0; row--) {
      const advance = to(row, 4);
      const previous = game;
      const hash = fast.hash;
      game = play(game, advance);
      assert(fast.make(advance));
      if (row === 0) {
        assert.deepEqual(fast.result, { winner: 0, reason: "goal" });
        assert.deepEqual(fast.toGame(), game);
        assert(fast.unmake());
        assert.deepEqual(fast.toGame(), previous);
        assert.equal(fast.hash, hash);
      } else {
        const sidestep = to(0, row % 2 ? 5 : 6);
        game = play(game, sidestep);
        assert(fast.make(sidestep));
      }
    }
  }
});

test("illegal actions are harmless and a repetition draw is reversible", () => {
  let game = createGame();
  const fast = FastBoard.fromGame(game);
  const original = fast.hash;
  assert.equal(fast.make(wall(0, 0, "phantom")), false);
  assert.equal(fast.make({ type: "pass" }), false);
  assert.equal(fast.hash, original);
  assert.deepEqual(fast.toGame(), game);
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const action of [to(8, 5), to(0, 5), to(8, 4), to(0, 4)]) {
      game = play(game, action);
      assert(fast.make(action));
    }
  }
  assert.deepEqual(fast.toGame(), game);
  assert.deepEqual(fast.result, { winner: null, reason: "repetition" });
  assert(fast.unmake());
  assert.equal(fast.result, null);
});

test("a forced-pass sequence unwinds as one search turn", () => {
  const initial = createGame();
  const stock = { stone: 0, phantom: 0, gate: 0 };
  const pocket: Game = {
    ...initial,
    players: [
      { at: { row: 1, col: 0 }, stock },
      { at: { row: 0, col: 0 }, stock },
    ],
    walls: [
      { row: 0, col: 0, axis: "vertical", owner: 0, kind: "stone" },
      { row: 1, col: 0, axis: "horizontal", owner: 1, kind: "stone" },
    ],
    positionHistory: [],
  };
  const fast = FastBoard.fromGame(pocket);
  const hash = fast.hash;
  const pass = { type: "pass" } as const;
  assert(fast.make(pass));
  assert.deepEqual(fast.toGame(), play(pocket, pass));
  assert(fast.unmake());
  assert.deepEqual(fast.toGame(), pocket);
  assert.equal(fast.hash, hash);
});

test("seeded duels cross-check every searched ply and unwind their exact state", (context) => {
  let seed = 91471;
  const random = (size: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 8) % size;
  };
  const count = process.env.OBELISK_FUZZ_FULL === "1" ? 10_000 : 1_000;
  let checked = 0;
  for (let duel = 0; duel < count; duel++) {
    const opening = createGame({ ruleSet: duel % 2 ? "classic" : "arsenal", first: random(2) as Side });
    let game = opening;
    const fast = FastBoard.fromGame(game);
    const stored = [{ game, hash: fast.hash }];
    const length = 12 + random(12);
    for (let ply = 0; ply < length; ply++) {
      compare(fast, game);
      checked++;
      if (game.result) break;
      const pawns = legalMoves(game);
      let kind = WALL_TYPES[random(WALL_TYPES.length)];
      let walls = random(3) === 0 || pawns.length === 0 ? legalWalls(game, kind) : [];
      if (!pawns.length && !walls.length) {
        for (const candidate of WALL_TYPES) {
          walls = legalWalls(game, candidate);
          if (walls.length) {
            kind = candidate;
            break;
          }
        }
      }
      const action: Action = walls.length
        ? { type: "wall", kind, wall: walls[random(walls.length)] }
        : pawns.length
          ? { type: "move", to: pawns[random(pawns.length)] }
          : { type: "pass" };
      game = play(game, action);
      assert(fast.make(action), `duel ${duel}, ply ${ply}`);
      assert.deepEqual(fast.toGame(), game, `duel ${duel}, ply ${ply}`);
      assert.equal(fast.hash, FastBoard.fromGame(game).hash);
      stored.push({ game, hash: fast.hash });
    }
    compare(fast, game);
    for (let index = stored.length - 2; index >= 0; index--) {
      assert(fast.unmake());
      assert.deepEqual(fast.toGame(), stored[index].game);
      assert.equal(fast.hash, stored[index].hash);
    }
    assert.equal(fast.unmake(), false);
  }
  context.diagnostic(`Cross-checked ${count} seeded games and ${checked} plies.`);
});

test("depth-two opening count and benchmark", (context) => {
  const opening = createGame();
  const actions: Action[] = [
    ...legalMoves(opening).map((cell) => ({ type: "move", to: cell }) as const),
    ...legalWalls(opening).map((anchor) => ({ type: "wall", kind: "stone", wall: anchor }) as const),
  ];
  const fast = FastBoard.fromGame(opening);
  const reference = () => {
    let size = 0;
    for (const action of actions) {
      const game = play(opening, action);
      size += legalMoves(game).length + legalWalls(game).length;
    }
    return size;
  };
  const optimized = () => {
    let size = 0;
    for (const action of actions) {
      assert(fast.make(action));
      size += fast.legalMoves().length + fast.legalWalls().length;
      assert(fast.unmake());
    }
    return size;
  };
  const expected = reference();
  assert.equal(optimized(), expected);
  for (let warm = 0; warm < 4; warm++) {
    reference();
    optimized();
  }
  function measure(run: () => number) {
    const samples: number[] = [];
    for (let cycle = 0; cycle < 5; cycle++) {
      const start = performance.now();
      assert.equal(run(), expected);
      samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b)[2];
  }
  const msReference = measure(reference);
  const msFast = measure(optimized);
  const ratio = msReference / msFast;
  context.diagnostic(
    `${expected} depth-two actions. Reference ${msReference.toFixed(2)} ms, fast ${msFast.toFixed(2)} ms, ${ratio.toFixed(2)}×.`,
  );
  assert(ratio >= 10, "The search board must be at least 10× faster than the reference.");
});
