import assert from "node:assert/strict";
import { test } from "node:test";
import { Graphics } from "pixi.js";
import { motion, Tweens } from "./motion.ts";

test("interrupting a pawn tween starts at its current position", () => {
  const pawn = new Graphics();
  const tweens = new Tweens();
  tweens.start(pawn, { x: 56, y: 0, scale: 1, alpha: 1 }, motion.stepMs, motion.easeOutBack);
  tweens.tick(30);
  assert.ok(pawn.x > 0 && pawn.x < 56);

  const before = pawn.x;
  tweens.start(pawn, { x: 112, y: 0, scale: 1, alpha: 1 }, motion.stepMs, motion.easeOutBack);
  assert.equal(pawn.x, before);
  tweens.tick(motion.stepMs);
  assert.equal(pawn.x, 112);
  assert.equal(tweens.running, false);
  pawn.destroy();
});

test("a wall tween settles to its final scale and opacity", () => {
  const wall = new Graphics();
  const tweens = new Tweens();
  wall.alpha = 0;
  wall.scale.set(motion.dropScale);
  tweens.start(wall, { x: 0, y: 0, scale: 1, alpha: 1 }, motion.dropMs, motion.easeOutCubic);
  tweens.tick(motion.dropMs / 2);
  assert.equal(wall.alpha, 0.5);
  assert.ok(wall.scale.x > 1 && wall.scale.x < motion.dropScale);

  tweens.tick(motion.dropMs / 2);
  assert.equal(wall.alpha, 1);
  assert.equal(wall.scale.x, 1);
  assert.equal(tweens.running, false);
  wall.destroy();
});
