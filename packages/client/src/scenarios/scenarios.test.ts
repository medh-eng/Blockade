import assert from "node:assert/strict";
import test from "node:test";
import { legalMoves, openRouteLength } from "@obelisk/engine";
import { SCENARIOS } from "./index.ts";

function build(name: string) {
  const scenario = SCENARIOS.find((entry) => entry.name === name);
  assert(scenario, name);
  return scenario.build().game;
}

test("every scenario replays deterministically and keeps both routes open", () => {
  for (const scenario of SCENARIOS) {
    const state = scenario.build();
    assert.deepEqual(state, scenario.build(), scenario.name);
    assert(Number.isFinite(openRouteLength(state.game, 0)), scenario.name);
    assert(Number.isFinite(openRouteLength(state.game, 1)), scenario.name);
    assert.equal(state.ui.motion, false);
  }
});

test("the fixtures show the intended wall types, diagonal jump, and match result", () => {
  const opening = build("opening");
  assert.equal(opening.turnsPlayed, 0);
  assert.equal(opening.ruleSet, "classic");
  assert.equal(build("midgame-walls").walls.length, 6);
  const moves = legalMoves(build("jump-available"));
  assert(moves.some(({ row, col }) => row === 3 && col === 3));
  assert(moves.some(({ row, col }) => row === 3 && col === 5));
  assert(!moves.some(({ row, col }) => row === 2 && col === 4));
  const phantomGame = build("arsenal-phantom");
  assert.equal(phantomGame.ruleSet, "arsenal");
  const phantom = phantomGame.walls[0];
  assert(phantom.kind === "phantom" && phantom.enemyTurnsLeft === 1);
  const gate = build("arsenal-gate").walls[0];
  assert(gate.kind === "gate" && !gate.locked);
  const nearWin = build("near-win");
  assert.equal(nearWin.result, null);
  assert(legalMoves(nearWin).some(({ row }) => row === 0));
  assert.deepEqual(build("victory").result, { winner: 0, reason: "goal" });
  assert.deepEqual(build("repetition-draw").result, { winner: null, reason: "repetition" });
});
