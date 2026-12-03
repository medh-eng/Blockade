import { BOARD_SIZE, openRouteLength, otherSide, shortestPath } from "@obelisk/engine";
import type { Cell, Game, Side, Wall } from "@obelisk/engine";
import { Graphics } from "pixi.js";
import type { Container } from "pixi.js";
import { boardMetrics, fxArt, obsidian } from "../../theme/tokens.ts";
import { emitBoardEvent } from "../events.ts";
import { center, groove } from "../geometry.ts";
import { motion } from "../motion.ts";
import { Particles } from "./particles.ts";

type Job = { elapsed: number; duration: number; update: (progress: number) => void };
type Settings = { reduced: boolean; batterySaver: boolean };

export class BoardEffects {
  private readonly particles: Particles;
  private readonly jobs = new Set<Job>();
  private readonly art = new Set<Graphics>();
  private shake?: Job;
  private settings: Settings = { reduced: false, batterySaver: false };

  private readonly layer: Container;
  private readonly paths: Container;
  private readonly scene: Container;

  constructor(layer: Container, paths: Container, scene: Container) {
    this.layer = layer;
    this.paths = paths;
    this.scene = scene;
    this.particles = new Particles(layer);
  }

  get running() {
    return this.jobs.size > 0 || this.particles.running;
  }

  configure(settings: Settings) {
    this.settings = settings;
    if (settings.batterySaver) this.particles.clear();
    if (settings.reduced || settings.batterySaver) this.stopShake();
  }

  duration(ms: number) {
    return ms * (this.settings.reduced ? motion.reducedFactor : 1);
  }

  tick(ms: number) {
    this.particles.tick(ms);
    for (const job of [...this.jobs]) {
      job.elapsed += ms;
      const progress = Math.min(1, job.elapsed / job.duration);
      job.update(progress);
      if (progress === 1) this.jobs.delete(job);
    }
  }

  reset() {
    this.stopShake();
    this.jobs.clear();
    for (const art of this.art) art.destroy();
    this.art.clear();
    this.particles.clear();
  }

  trail(x: number, y: number, side: Side) {
    const art = new Graphics().circle(x, y, fxArt.jumpTrailRadius).fill(obsidian.sides[side]);
    this.overlay(art, motion.dustMs, (progress) => {
      art.alpha = (1 - progress) * 0.32;
    });
  }

  land(at: Cell, side: Side, jump: boolean) {
    emitBoardEvent({ type: "pawnLanded", side, at, jump });
    this.burst(center(at.col), center(at.row), obsidian.sides[side], 6, motion.dustMs, fxArt.dustSpread);
  }

  place(wall: Wall, previous: Game, game: Game) {
    emitBoardEvent({ type: "wallPlaced", wall });
    const x = groove(wall.col);
    const y = groove(wall.row);
    this.burst(x, y, obsidian.sides[wall.owner], 10, motion.dropMs, fxArt.chipsSpread);
    this.shakeBoard(fxArt.wallKick, motion.dropMs, 1);
    const rival = otherSide(wall.owner);
    const detour = openRouteLength(game, rival) - openRouteLength(previous, rival);
    if (detour < 4) return;

    emitBoardEvent({ type: "keyWall", wall, detour });
    const horizontal = wall.axis === "horizontal";
    const length = boardMetrics.pitch * 2 - boardMetrics.wallEndGap;
    const sweep = new Graphics()
      .roundRect(
        -fxArt.sweepSize / 2,
        -boardMetrics.wallThickness / 2,
        fxArt.sweepSize,
        boardMetrics.wallThickness,
        boardMetrics.wallRadius,
      )
      .fill(obsidian.white);
    sweep.rotation = horizontal ? 0 : Math.PI / 2;
    this.overlay(sweep, motion.keyWallMs, (p) => {
      const offset = (p - 0.5) * length;
      sweep.position.set(x + (horizontal ? offset : 0), y + (horizontal ? 0 : offset));
      sweep.alpha = Math.sin(Math.PI * p);
    });

    const route = new Graphics();
    shortestPath(game, rival).forEach((cell, index) => {
      if (index === 0) route.moveTo(center(cell.col), center(cell.row));
      else route.lineTo(center(cell.col), center(cell.row));
    });
    route.stroke({ width: fxArt.routeStroke, color: obsidian.sides[rival] });
    this.overlay(
      route,
      motion.shimmerMs,
      (p) => {
        route.alpha = 0.38 * Math.sin(Math.PI * p);
      },
      this.paths,
    );
  }

  phantom(wall: Wall, expired: boolean) {
    emitBoardEvent({ type: expired ? "phantomExpired" : "phantomTick", wall });
    const x = groove(wall.col);
    const y = groove(wall.row);
    if (expired) {
      this.burst(x, y, obsidian.sides[wall.owner], 12, motion.phantomExpireMs, fxArt.shardsSpread);
      return;
    }
    const crack = new Graphics()
      .circle(0, 0, fxArt.pipRadius)
      .fill(obsidian.marker)
      .moveTo(-fxArt.pipRadius, 0)
      .lineTo(fxArt.pipRadius, 0)
      .stroke({ color: obsidian.slab, width: 1 });
    this.overlay(crack, motion.phantomPipMs, (p) => {
      crack.position.set(x + p * fxArt.dustSpread, y + p * fxArt.pipRadius);
      crack.rotation = Math.PI * p;
      crack.alpha = 1 - p;
    });
  }

  gate(wall: Wall) {
    emitBoardEvent({ type: "gateLocked", wall });
    const light = new Graphics().circle(0, 0, fxArt.pipRadius).fill(obsidian.marker);
    const vertical = wall.axis === "vertical";
    this.overlay(light, motion.gateMs, (p) => {
      const gap = (1 - p) * fxArt.sweepSize;
      light.position.set(groove(wall.col) + (vertical ? 0 : gap), groove(wall.row) + (vertical ? gap : 0));
      light.alpha = Math.sin(Math.PI * p);
    });
  }

  invalid() {
    emitBoardEvent({ type: "invalid" });
    this.shakeBoard(fxArt.invalidKick, motion.invalidMs, 3, true);
  }

  victory(game: Game, winner: Side, landingMs: number, hideLoser: () => void) {
    const loser = winner === 0 ? 1 : 0;
    this.after(landingMs, () => {
      emitBoardEvent({ type: "win", side: winner });
      emitBoardEvent({ type: "lose", side: loser });
      const fallen = game.players[loser].at;
      hideLoser();
      this.burst(
        center(fallen.col),
        center(fallen.row),
        obsidian.sides[loser],
        24,
        motion.phantomExpireMs,
        fxArt.shardsSpread,
      );
      const at = game.players[winner].at;
      const y = center(at.row) + (at.row === 0 ? fxArt.crownOffset : -fxArt.crownOffset);
      const crown = new Graphics().poly([...fxArt.crown]).fill(obsidian.emberLight);
      this.art.add(crown);
      this.layer.addChild(crown);
      const duration = Math.max(this.duration(motion.resultMs), this.duration(motion.winMs) - landingMs);
      this.schedule(duration, (p) => {
        crown.position.set(center(at.col), y + (motion.easeOutBack(p) - 1) * fxArt.crownDrop);
        crown.alpha = Math.min(1, p * 4);
      });
    });
  }

  private burst(x: number, y: number, color: number, count: number, ms: number, spread: number) {
    if (!this.settings.batterySaver) this.particles.burst(x, y, color, count, this.duration(ms), spread);
  }

  private overlay(art: Graphics, ms: number, update: (p: number) => void, layer = this.layer) {
    this.art.add(art);
    layer.addChild(art);
    this.schedule(this.duration(ms), (p) => {
      update(p);
      if (p === 1) {
        art.destroy();
        this.art.delete(art);
      }
    });
  }

  private after(ms: number, callback: () => void) {
    this.schedule(ms, (p) => {
      if (p === 1) callback();
    });
  }

  private schedule(duration: number, update: (p: number) => void) {
    const job = { elapsed: 0, duration, update };
    update(0);
    this.jobs.add(job);
    return job;
  }

  private stopShake() {
    if (this.shake) this.jobs.delete(this.shake);
    this.shake = undefined;
    this.scene.x = 0;
    this.scene.y = 0;
  }

  private shakeBoard(distance: number, ms: number, cycles: number, horizontal = false) {
    if (this.settings.reduced || this.settings.batterySaver) return;
    this.stopShake();
    this.shake = this.schedule(ms, (p) => {
      const offset = Math.sin(2 * Math.PI * cycles * p) * distance * (1 - p);
      this.scene.position.set(offset, horizontal ? 0 : offset / BOARD_SIZE);
    });
  }
}
