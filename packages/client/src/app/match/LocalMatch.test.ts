import assert from "node:assert/strict";
import test from "node:test";
import { replay } from "@obelisk/engine";
import type { MatchRecord } from "@obelisk/engine";
import { LocalMatch } from "./LocalMatch.ts";

test("a submitted action publishes one new immutable match snapshot", () => {
  const match = new LocalMatch();
  const initial = match.state();
  let publications = 0;
  const unsubscribe = match.subscribe(() => {
    publications++;
  });
  assert(match.submit({ type: "move", to: { row: 7, col: 4 } }));
  assert.equal(publications, 1);
  assert.equal(initial.game.turnsPlayed, 0);
  assert.equal(match.state().game.turn, 1);
  assert.equal(match.state().cue, "step");

  unsubscribe();
  assert.equal(match.submit({ type: "move", to: { row: 8, col: 4 } }), false);
  assert.equal(publications, 1);
  assert.equal(match.state().cue, "invalid");
  assert.equal(match.state().game.turnsPlayed, 1);
});

test("resignation awards the other side and a rematch alternates the starter", () => {
  const match = new LocalMatch({ ruleSet: "arsenal", first: 1 });
  match.resign();
  assert.deepEqual(match.state().game.result, { winner: 0, reason: "resign" });
  assert.equal(match.submit({ type: "move", to: { row: 1, col: 4 } }), false);
  match.rematch();
  assert.equal(match.state().game.result, null);
  assert.equal(match.state().game.ruleSet, "arsenal");
  assert.equal(match.state().game.turn, 0);
  assert.deepEqual(match.state().game.players[0].stock, { stone: 8, phantom: 1, gate: 1 });
});

test("a late action loses to timeout, saves once, and rematches with the other starter", () => {
  let now = 0;
  const saved: MatchRecord[] = [];
  const match = new LocalMatch({
    timeControl: "sprint",
    now: () => now,
    onRecord: (record) => saved.push(record),
  });
  match.setClockRunning(true);
  now = 3_000;
  assert.equal(match.submit({ type: "move", to: { row: 7, col: 4 } }), true);
  now = 63_001;
  assert.equal(match.submit({ type: "move", to: { row: 1, col: 4 } }), false);
  match.tickClock();
  match.resign();
  assert.deepEqual(match.state().game.result, { winner: 0, reason: "timeout" });
  assert.equal(match.state().elapsedMs, 63_000);
  assert.equal(match.state().clock?.active, null);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].timeControl, "1|2");
  assert.deepEqual(replay(saved[0]), { game: match.state().game });
  match.rematch();
  assert.equal(match.state().game.turn, 1);
  assert.equal(match.state().clock?.active, 1);
  assert.deepEqual(match.state().clock?.remaining, [60_000, 60_000]);
});

test("resignation freezes both clocks and the match length excludes pauses", () => {
  let now = 0;
  const match = new LocalMatch({ timeControl: "blitz", now: () => now });
  match.setClockRunning(true);
  now = 4_000;
  match.setClockRunning(false);
  now = 100_000;
  match.setClockRunning(true);
  now = 103_000;
  match.resign();
  assert.deepEqual(match.state().game.result, { winner: 1, reason: "resign" });
  assert.equal(match.state().elapsedMs, 7_000);
  assert.equal(match.state().clock?.active, null);
  assert.deepEqual(match.state().clock?.remaining, [173_000, 180_000]);
});
