import assert from "node:assert/strict";
import { test } from "node:test";
import { Container } from "pixi.js";
import { createGame } from "@obelisk/engine";
import { clockPulsePeriod, motion } from "../motion.ts";
import { BoardEffects } from "./BoardEffects.ts";
import { Particles } from "./particles.ts";

test("particle bursts stay within the budget and reuse expired sprites", () => {
  const layer = new Container();
  const particles = new Particles(layer);
  particles.burst(0, 0, 0xffffff, motion.maxParticles + 10, 100, 20);
  assert.equal(layer.children.length, motion.maxParticles);
  particles.tick(100);
  assert.equal(particles.running, false);
  assert.ok(layer.children.every((sprite) => !sprite.visible));
  particles.burst(0, 0, 0xffffff, 10, 100, 20);
  assert.equal(layer.children.length, motion.maxParticles);
  assert.equal(layer.children.filter((sprite) => sprite.visible).length, 10);
  layer.destroy({ children: true });
});

test("reduced motion scales effects and both settings suppress shake", () => {
  const scene = new Container();
  const paths = scene.addChild(new Container());
  const layer = scene.addChild(new Container());
  const effects = new BoardEffects(layer, paths, scene);
  effects.configure({ reduced: true, batterySaver: false });
  assert.equal(effects.duration(motion.stepMs), motion.stepMs * 0.3);
  effects.invalid();
  effects.tick(28);
  assert.equal(scene.x, 0);
  effects.configure({ reduced: false, batterySaver: true });
  effects.land({ row: 1, col: 1 }, 0, false);
  assert.equal(layer.children.length, 0);
  effects.invalid();
  effects.tick(28);
  assert.equal(scene.x, 0);
  effects.configure({ reduced: false, batterySaver: false });
  effects.invalid();
  effects.tick(28);
  assert.notEqual(scene.x, 0);
  effects.reset();
  assert.equal(scene.x, 0);
  scene.destroy({ children: true });
});

test("win delays the loser shatter until landing and clears the crown on reset", () => {
  const scene = new Container();
  const paths = scene.addChild(new Container());
  const layer = scene.addChild(new Container());
  const effects = new BoardEffects(layer, paths, scene);
  let hidden = false;
  effects.victory(createGame(), 0, 150, () => {
    hidden = true;
  });
  effects.tick(149);
  assert.equal(hidden, false);
  effects.tick(1);
  assert.equal(hidden, true);
  assert.equal(layer.children.length, 25);
  effects.reset();
  assert.ok(layer.children.every((sprite) => !sprite.visible));
  scene.destroy({ children: true });
});

test("clock pulse changes from one to two hertz below ten seconds", () => {
  assert.equal(clockPulsePeriod(20), null);
  assert.equal(clockPulsePeriod(10), 1000);
  assert.equal(clockPulsePeriod(9), 500);
});
