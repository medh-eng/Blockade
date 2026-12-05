import assert from "node:assert/strict";
import { test } from "node:test";
import { ChessClock, timeControls, timeLeft } from "./clock.ts";

test("accepted turns add increment only for the player who acted", () => {
  const clock = new ChessClock(timeControls.sprint, () => assert.fail("No timeout expected"));
  clock.resume(0, 100);
  clock.completeTurn(0, 1, 3_100);
  assert.deepEqual(clock.state().remaining, [59_000, 60_000]);
  assert.equal(timeLeft(clock.state(), 1, 3_600), 59_500);
  clock.completeTurn(1, 1, 3_600);
  assert.deepEqual(clock.state().remaining, [59_000, 61_500]);
  assert.equal(clock.state().active, 1);
});

test("pause freezes both clocks and expiry fires once at the original deadline", () => {
  const timeouts: [number, number][] = [];
  const clock = new ChessClock(timeControls.sprint, (side, deadline) => timeouts.push([side, deadline]));
  clock.resume(1, 0);
  clock.pause(20_000);
  assert.equal(clock.tick(120_000), false);
  assert.equal(timeLeft(clock.state(), 1, 120_000), 40_000);
  clock.resume(1, 120_000);
  assert.equal(clock.tick(159_999), false);
  assert.equal(clock.tick(160_010), true);
  assert.equal(clock.tick(170_000), false);
  assert.deepEqual(timeouts, [[1, 160_000]]);
  assert.deepEqual(clock.state().remaining, [60_000, 0]);
});

test("completion on a result halts the clock even when time remains", () => {
  const clock = new ChessClock(timeControls.blitz, () => assert.fail("The finished clock is stopped"));
  clock.resume(0, 0);
  clock.completeTurn(0, null, 5_000);
  assert.equal(clock.state().active, null);
  assert.equal(clock.tick(500_000), false);
  assert.equal(timeLeft(clock.state(), 0, 500_000), 177_000);
});
