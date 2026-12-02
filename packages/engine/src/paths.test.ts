import assert from "node:assert/strict";
import test from "node:test";
import {
  applyAction,
  createGame,
  legalWalls,
  openRouteLength,
  previewWall,
  routeLengths,
  shortestPath,
  WALL_TYPES,
  wallRefusal,
} from "@obelisk/engine";
import type { Action, Game, WallAnchor } from "@obelisk/engine";

const cell = (row: number, col: number) => ({ row, col });
const horizontal = (row: number, col: number): WallAnchor => ({ row, col, axis: "horizontal" });
const vertical = (row: number, col: number): WallAnchor => ({ row, col, axis: "vertical" });
const move = (row: number, col: number): Action => ({ type: "move", to: cell(row, col) });
const stone = (wall: WallAnchor): Action => ({ type: "wall", kind: "stone", wall });

function play(game: Game, action: Action) {
  const result = applyAction(game, action);
  assert(result.ok, !result.ok ? result.reason : undefined);
  return result.game;
}

const midgame = () =>
  [
    move(8, 5),
    stone(vertical(3, 6)),
    stone(horizontal(3, 1)),
    move(1, 4),
    stone(vertical(0, 4)),
    stone(horizontal(1, 2)),
  ].reduce(play, createGame({ ruleSet: "arsenal" }));

test("the opening routes include both endpoints and are eight steps each", () => {
  const game = createGame();
  assert.deepEqual(routeLengths(game), [8, 8]);
  assert.deepEqual(
    shortestPath(game, 0),
    Array.from({ length: 9 }, (_, i) => cell(8 - i, 4)),
  );
  assert.deepEqual(
    shortestPath(game, 1),
    Array.from({ length: 9 }, (_, i) => cell(i, 4)),
  );
});

test("route finding ignores the opponent's pawn", () => {
  const start = createGame();
  const game: Game = { ...start, players: [start.players[0], { ...start.players[1], at: cell(7, 4) }] };
  assert.deepEqual(shortestPath(game, 0)[1], cell(7, 4));
  assert.equal(openRouteLength(game, 0), 8);
});

test("equally short paths prefer a forward step and then turn on the board", () => {
  const game = play(createGame(), stone(horizontal(6, 4)));
  assert.deepEqual(shortestPath(game, 0).slice(0, 3), [cell(8, 4), cell(7, 4), cell(7, 3)]);
  assert.equal(openRouteLength(game, 0), 9);
});

test("an occupied goal row yields a one-cell route", () => {
  const start = createGame();
  const game: Game = { ...start, players: [{ ...start.players[0], at: cell(0, 3) }, start.players[1]] };
  assert.deepEqual(shortestPath(game, 0), [cell(0, 3)]);
  assert.equal(openRouteLength(game, 0), 0);
});

test("a constructed position without an open route returns an empty path and Infinity", () => {
  const start = createGame();
  const game: Game = {
    ...start,
    players: [{ ...start.players[0], at: cell(8, 0) }, start.players[1]],
    walls: [
      { ...vertical(7, 1), kind: "stone", owner: 0 },
      { ...horizontal(7, 0), kind: "stone", owner: 1 },
    ],
  };
  assert.deepEqual(shortestPath(game, 0), []);
  assert.equal(openRouteLength(game, 0), Infinity);
});

test("a wall preview finds a four-step rival detour and a one-step self detour", () => {
  const game = midgame();
  const placement = horizontal(1, 4);
  const preview = previewWall(game, placement, "stone");
  assert(preview.legal);
  assert.equal(preview.rivalAfter - preview.rivalBefore, 4);
  assert.equal(preview.selfAfter - preview.selfBefore, 1);
  assert.equal(preview.rivalPath.length, preview.rivalAfter + 1);
  assert.deepEqual(preview.rivalPath, shortestPath(play(game, stone(placement)), 1));
});

test("preview calls leave the original board and route index unchanged", () => {
  const game = midgame();
  const before = JSON.stringify(game);
  const initialRoute = shortestPath(game, 1);
  const preview = previewWall(game, horizontal(1, 4), "stone");
  assert(preview.legal);
  assert.notDeepEqual(preview.rivalPath, initialRoute);
  assert.deepEqual(shortestPath(game, 1), initialRoute);
  assert.equal(JSON.stringify(game), before);
});

test("a sealing wall reports route and keeps the original metrics", () => {
  const start = createGame({ ruleSet: "arsenal" });
  const game: Game = {
    ...start,
    players: [{ ...start.players[0], at: cell(8, 0) }, start.players[1]],
    walls: [{ ...vertical(7, 1), kind: "stone", owner: 1 }],
  };
  for (const kind of WALL_TYPES) {
    const result = previewWall(game, horizontal(7, 0), kind);
    assert.equal(result.legal, false);
    assert.equal(result.reason, "route");
    assert.equal(result.selfAfter, result.selfBefore);
    assert.deepEqual(result.rivalPath, shortestPath(game, 1));
  }
});

test("preview refusal order matches application for bounds, stock and collisions", () => {
  const game = play(createGame(), stone(horizontal(3, 3)));
  assert.equal(previewWall(game, horizontal(8, 4), "phantom").reason, "bounds");
  assert.equal(previewWall(game, vertical(3, 3), "phantom").reason, "stock");
  assert.equal(previewWall(game, vertical(3, 3), "stone").reason, "collision");
  assert.equal(previewWall(game, horizontal(3, 4), "stone").reason, "collision");
});

test("opening wall enumeration gives 128 unique anchors in stable order", () => {
  const game = createGame();
  const anchors = legalWalls(game);
  assert.equal(anchors.length, 128);
  assert.deepEqual(anchors.slice(0, 2), [horizontal(0, 0), vertical(0, 0)]);
  assert.equal(new Set(anchors.map((wall) => JSON.stringify(wall))).size, 128);
  assert.deepEqual(legalWalls(game, "gate"), []);
});

test("omitting the kind works when only a special wall remains", () => {
  const start = createGame({ ruleSet: "arsenal" });
  const game: Game = {
    ...start,
    players: [{ ...start.players[0], stock: { stone: 0, phantom: 0, gate: 1 } }, start.players[1]],
  };
  assert.deepEqual(legalWalls(game, "stone"), []);
  assert.equal(legalWalls(game).length, 128);
  assert.deepEqual(legalWalls(game), legalWalls(game, "gate"));
});

test("enumeration and previews agree with wallRefusal for every anchor and type", () => {
  const game = midgame();
  const candidates = legalWalls(createGame());
  for (const kind of WALL_TYPES) {
    const expected = candidates.filter((anchor) => {
      const refusal = wallRefusal(game, anchor, kind);
      const preview = previewWall(game, anchor, kind);
      assert.equal(preview.reason, refusal);
      assert.equal(preview.legal, refusal === null);
      return refusal === null;
    });
    assert.deepEqual(legalWalls(game, kind), expected);
  }
});

test("remaining Arsenal effects are treated as solid for route analysis", () => {
  let game = createGame({ ruleSet: "arsenal" });
  game = play(game, { type: "wall", kind: "phantom", wall: horizontal(7, 3) });
  game = play(game, { type: "wall", kind: "gate", wall: horizontal(0, 3) });
  assert.deepEqual(routeLengths(game), [9, 9]);
});

test("all 384 wall previews fit the route-preview performance budget", (context) => {
  const game = midgame();
  const candidates = legalWalls(createGame());
  function sweep() {
    for (const kind of WALL_TYPES) {
      for (const anchor of candidates) previewWall(game, anchor, kind);
    }
  }
  for (let warmup = 0; warmup < 5; warmup++) sweep();
  const start = performance.now();
  sweep();
  const elapsed = performance.now() - start;
  context.diagnostic(`384 wall previews: ${elapsed.toFixed(2)} ms (target 8 ms, CI limit 40 ms)`);
  assert(elapsed < 40);
});
