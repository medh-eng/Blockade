import { Container, Graphics, GraphicsContext } from "pixi.js";
import type { Cell, Side } from "@obelisk/engine";
import { boardMetrics, obsidian, pathArt } from "../../theme/tokens";
import { center } from "../geometry";
import type { RacePaths } from "../pathSight";

type Dot = { art: Graphics; x: number; y: number; dx: number; dy: number; step: number };

export class PathThreads {
  readonly layer = new Container();
  private readonly context = new GraphicsContext()
    .circle(0, 0, pathArt.glowRadius)
    .fill({ color: obsidian.white, alpha: 0.23 })
    .circle(0, 0, pathArt.dotRadius)
    .fill(obsidian.white);
  private readonly routes = [[], [], []] as [Dot[], Dot[], Dot[]];
  private base?: RacePaths;
  private preview?: readonly Cell[];
  private side?: Side;
  private phase = 0;
  private flowing = false;

  get running() {
    return this.flowing;
  }

  update(base: RacePaths | undefined, preview: readonly Cell[] | undefined, side: Side, reduced: boolean) {
    this.layer.visible = Boolean(base);
    const flow = Boolean(base && !reduced && !preview);
    if (this.flowing !== flow && !flow) this.position(0);
    this.flowing = flow;
    if (!base) return;
    if (this.base !== base || this.side !== side) {
      for (const player of [0, 1] as const) {
        this.draw(
          this.routes[player],
          base[player],
          player,
          pathArt.lane * (player === 0 ? -1 : 1),
          player === side ? pathArt.ownAlpha : pathArt.rivalAlpha,
        );
      }
      this.base = base;
    }
    if (this.preview !== preview || this.side !== side) {
      this.draw(this.routes[2], preview ?? [], side === 0 ? 1 : 0, 0, pathArt.previewAlpha);
      this.preview = preview;
    }
    this.side = side;
  }

  tick(ms: number) {
    if (!this.flowing) return;
    this.phase = (this.phase + ms / pathArt.flowMs) % 1;
    this.position(this.phase);
  }

  destroy() {
    this.layer.destroy({ children: true, context: false });
    this.context.destroy();
  }

  private position(phase: number) {
    for (const dots of [this.routes[0], this.routes[1]]) {
      for (const dot of dots) {
        if (!dot.art.visible) continue;
        const offset = (Math.floor(dot.step) + phase) / pathArt.dotsPerCell;
        dot.art.position.set(dot.x + dot.dx * offset, dot.y + dot.dy * offset);
      }
    }
  }

  private draw(dots: Dot[], route: readonly Cell[], side: Side, lane: number, alpha: number) {
    let count = 0;
    for (let i = 1; i < route.length; i++) {
      const from = route[i - 1];
      const to = route[i];
      const dx = (to.col - from.col) * boardMetrics.pitch;
      const dy = (to.row - from.row) * boardMetrics.pitch;
      for (let n = 0; n < pathArt.dotsPerCell; n++) {
        let dot = dots[count];
        if (!dot) {
          const art = this.layer.addChild(new Graphics(this.context));
          dot = { art, x: 0, y: 0, dx: 0, dy: 0, step: 0 };
          dots.push(dot);
        }
        dot.x = center(from.col) + lane;
        dot.y = center(from.row) + lane;
        dot.dx = dx;
        dot.dy = dy;
        dot.step = n + 0.45;
        dot.art.position.set(
          dot.x + (dx * dot.step) / pathArt.dotsPerCell,
          dot.y + (dy * dot.step) / pathArt.dotsPerCell,
        );
        dot.art.tint = obsidian.sides[side];
        dot.art.alpha = alpha;
        dot.art.visible = true;
        count++;
      }
    }
    for (let i = count; i < dots.length; i++) dots[i].art.visible = false;
  }
}
