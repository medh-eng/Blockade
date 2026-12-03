import assert from "node:assert/strict";
import { test } from "node:test";
import { createHapticFeedback } from "./feedback.ts";

test("native feedback matches every cue and throttles groove ticks for 45 ms", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  let time = 50;
  const calls: string[] = [];
  const feedback = createHapticFeedback({
    now: () => time,
    native: {
      impact: async (intensity) => {
        calls.push(intensity);
      },
      warning: async () => {
        calls.push("warning");
      },
      selection: async () => {
        calls.push("selection");
      },
    },
  });
  feedback.play("grooveTick");
  time += 44;
  feedback.play("grooveTick");
  assert.deepEqual(calls, ["light"]);
  time++;
  feedback.play("grooveTick");
  feedback.play("wallPlaced");
  feedback.play("keyWall");
  assert.deepEqual(calls, ["light", "light", "medium", "heavy"]);
  context.mock.timers.tick(79);
  assert.equal(calls.at(-1), "heavy");
  context.mock.timers.tick(1);
  assert.equal(calls.at(-1), "light");

  feedback.play("invalid");
  feedback.play("turnReady");
  feedback.play("win");
  context.mock.timers.tick(119);
  assert.deepEqual(calls.slice(-3), ["warning", "selection", "heavy"]);
  context.mock.timers.tick(1);
  feedback.play("lose");
  assert.deepEqual(calls.slice(-5), ["warning", "selection", "heavy", "heavy", "light"]);
});

test("the off setting suppresses new pulses and cancels any delayed native pulse", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const impact = context.mock.fn(async () => undefined);
  const feedback = createHapticFeedback({ native: { impact, warning: impact, selection: impact } });
  feedback.play("win");
  feedback.setEnabled(false);
  feedback.play("invalid");
  context.mock.timers.tick(120);
  assert.equal(impact.mock.callCount(), 1);
  feedback.setEnabled(true);
  feedback.play("wallPlaced");
  assert.equal(impact.mock.callCount(), 2);
});

test("web uses the timed patterns and stops any active vibration on disable", () => {
  const patterns: (number | number[])[] = [];
  const feedback = createHapticFeedback({
    vibrate: (pattern) => {
      patterns.push(pattern);
    },
  });
  feedback.play("keyWall");
  feedback.play("win");
  feedback.setEnabled(false);
  feedback.play("wallPlaced");
  assert.deepEqual(patterns, [[30, 50, 9], [30, 90, 30], 0]);
  assert.doesNotThrow(() => createHapticFeedback({}).play("wallPlaced"));
});
