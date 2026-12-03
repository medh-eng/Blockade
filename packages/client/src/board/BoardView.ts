import { BOARD_SIZE, sameCell, wallRefusal } from "@obelisk/engine";
import type { Axis, Cell, Game, Side, Wall, WallAnchor, WallType } from "@obelisk/engine";
import { Application, Graphics, Text } from "pixi.js";
import type { Ticker } from "pixi.js";
import { boardMetrics, fxArt, obsidian } from "../theme/tokens";
import { BoardEffects } from "./fx/BoardEffects";
import { center, EDGE, groove, PITCH, position, SIZE } from "./geometry";
import { createLayers } from "./layers";
import { motion, Tweens } from "./motion";
import { drawCell } from "./objects/Cell";
import { drawPawn } from "./objects/Pawn";
import { drawWall } from "./objects/WallPiece";

export type BoardState = {
  game: Game;
  steps: readonly Cell[];
  selected: WallType | null;
  axis: Axis;
  pendingWall?: WallAnchor;
  reducedMotion: boolean;
  batterySaver: boolean;
  invalidSignal: object | null;
};

const sides = [0, 1] as const;
const cellKey = (cell: Cell) => cell.row * BOARD_SIZE + cell.col;
const wallKey = (wall: WallAnchor) => `${cellKey(wall)}:${wall.axis}`;
const wallAppearance = (wall: Wall) =>
  `${wall.owner}:${wall.kind}:${wall.kind === "phantom" ? wall.enemyTurnsLeft : wall.kind === "gate" && wall.locked}`;

function placeWall(graphics: Graphics, wall: Cell) {
  graphics.position.set(groove(wall.col), groove(wall.row));
}

export class BoardView {
  private readonly app = new Application();
  private readonly layers = createLayers();
  private readonly effects = new BoardEffects(this.layers.fx, this.layers.paths, this.layers.scene);
  private readonly tweens = new Tweens();
  private readonly pawns = [new Graphics(), new Graphics()] as const;
  private readonly walls = new Map<string, { art: Graphics; appearance: string }>();
  private readonly dots = new Map<number, Graphics>();
  private readonly cursor = new Graphics();
  private readonly ghost = new Graphics();
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  private observer?: ResizeObserver;
  private destroyed = false;
  private started = false;
  private state?: BoardState;
  private target: Cell | null = null;
  private game?: Game;
  private overlayKey = "";
  private invalidSignal: object | null = null;

  constructor(private readonly mount: HTMLDivElement) {}

  async start() {
    try {
      await this.app.init({
        antialias: true,
        autoDensity: true,
        autoStart: false,
        backgroundAlpha: 0,
        preference: "webgl",
        resolution: Math.min(window.devicePixelRatio || 1, boardMetrics.maxResolution),
      });
    } catch (error) {
      this.layers.root.destroy({ children: true });
      for (const graphics of [...this.pawns, this.cursor, this.ghost]) graphics.destroy();
      if (this.app.renderer) this.app.destroy(true, { children: true });
      throw error;
    }

    const { app, layers } = this;
    app.stage.addChild(layers.root);
    layers.pawns.addChild(...this.pawns);
    layers.grooveHighlights.addChild(this.cursor);
    layers.dragGhost.addChild(this.ghost);
    if (this.destroyed) {
      app.destroy(true, { children: true });
      return;
    }

    this.drawTerrain();
    app.canvas.setAttribute("aria-hidden", "true");
    this.mount.appendChild(app.canvas);
    this.started = true;
    app.ticker.add(this.advance);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(this.mount);
    this.reconcile();
    this.resize();
  }

  destroy() {
    this.destroyed = true;
    if (!this.started) return;
    this.observer?.disconnect();
    this.app.destroy(true, { children: true, texture: true, textureSource: true });
  }

  update(state: BoardState, target: Cell | null) {
    this.state = state;
    this.target = target;
    if (!this.started) return;
    this.reconcile();
    this.app.render();
    if (this.tweens.running || this.effects.running) this.app.start();
  }

  private readonly resize = () => {
    const { width, height } = this.mount.getBoundingClientRect();
    if (!width || !height) return;
    this.app.renderer.resize(
      width,
      height,
      Math.min(window.devicePixelRatio || 1, boardMetrics.maxResolution),
    );
    this.layers.root.scale.set(width / SIZE, height / SIZE);
    this.app.render();
  };

  private readonly advance = (ticker: Ticker) => {
    this.tweens.tick(ticker.deltaMS);
    this.effects.tick(ticker.deltaMS);
    if (!this.tweens.running && !this.effects.running) this.app.stop();
  };

  private drawTerrain() {
    const { slab, cells, goalTint, terrain } = this.layers;
    const base = new Graphics();
    base.roundRect(0, 0, SIZE, SIZE, boardMetrics.slabRadius).fill(obsidian.slab);
    const span = PITCH * BOARD_SIZE;
    base
      .roundRect(EDGE - 1, EDGE - 1, span + 2, span + 2, boardMetrics.grooveRadius)
      .fill(obsidian.groove)
      .stroke({ color: obsidian.grooveEdge, width: 1 });
    slab.addChild(base);
    const faces = new Graphics();
    const goals = new Graphics();
    cells.addChild(faces);
    goalTint.addChild(goals);
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) drawCell(faces, goals, row, col);
      slab.addChild(this.label(String.fromCharCode(65 + row), center(row), EDGE / 2));
      slab.addChild(this.label(String(BOARD_SIZE - row), EDGE / 2, center(row)));
    }
    // The terrain is built and cached once. Only changed pieces and indicators reconcile below.
    terrain.cacheAsTexture({ resolution: boardMetrics.textureResolution, antialias: true });
  }

  private label(text: string, x: number, y: number) {
    const label = new Text({
      text,
      style: {
        fontFamily: "monospace",
        fontSize: boardMetrics.labelSize,
        fontWeight: "600",
        fill: obsidian.label,
      },
      resolution: boardMetrics.textureResolution,
    });
    label.anchor.set(0.5);
    label.position.set(x, y);
    return label;
  }

  private reconcile() {
    const state = this.state;
    if (!state) return;
    const reduced =
      state.reducedMotion || this.reduced.matches || Boolean(this.mount.closest('[data-motion="off"]'));
    this.effects.configure({ reduced, batterySaver: state.batterySaver });
    if (state.game !== this.game) {
      const previous = this.game;
      const animate = previous !== undefined && state.game.turnsPlayed > previous.turnsPlayed;
      if (previous && state.game.turnsPlayed < previous.turnsPlayed) {
        this.effects.reset();
        for (const pawn of this.pawns) pawn.visible = true;
      }
      this.reconcileWalls(state.game, animate ? previous : undefined);
      for (const side of sides) this.reconcilePawn(state.game, side, animate, reduced);
      this.game = state.game;
    }
    if (state.invalidSignal && state.invalidSignal !== this.invalidSignal) this.effects.invalid();
    this.invalidSignal = state.invalidSignal;
    this.reconcileOverlays(state);
  }

  private reconcilePawn(game: Game, side: Side, animate: boolean, reduced: boolean) {
    const pawn = this.pawns[side];
    const at = game.players[side].at;
    const before = this.game?.players[side].at;
    const active = (game.result ? game.result.winner : game.turn) === side;
    const previousActive =
      this.game && (this.game.result ? this.game.result.winner : this.game.turn) === side;
    if (previousActive !== active) drawPawn(pawn, side, active);
    const x = center(at.col);
    const y = center(at.row);
    if (!animate) {
      this.tweens.cancel(pawn);
      pawn.position.set(x, y);
      pawn.scale.set(1);
    } else if (before && !sameCell(before, at)) {
      const jump = Math.abs(before.row - at.row) + Math.abs(before.col - at.col) > 1;
      const winner = game.result?.reason === "goal" && game.result.winner === side;
      const duration =
        this.effects.duration(jump ? motion.jumpMs : motion.stepMs) /
        (winner && !reduced ? motion.winSpeed : 1);
      if (jump) this.effects.trail(pawn.x, pawn.y, side);
      const lift = jump ? fxArt.jumpLift : fxArt.stepLift;
      this.tweens.start(
        pawn,
        { x, y, scale: 1, alpha: 1 },
        duration,
        motion.easeOutBack,
        (p) => {
          pawn.y -= Math.sin(Math.PI * p) * lift;
          if (p > 0.8) pawn.scale.y = 1 - Math.sin(((p - 0.8) / 0.2) * Math.PI) * (1 - motion.pawnSquash);
        },
        () => this.effects.land(at, side, jump),
      );
      if (winner)
        this.effects.victory(game, side, duration, () => {
          this.pawns[side === 0 ? 1 : 0].visible = false;
        });
    }
  }

  private reconcileWalls(game: Game, previous?: Game) {
    const remaining = new Set(this.walls.keys());
    const oldWalls = new Map(previous?.walls.map((wall) => [wallKey(wall), wall]));
    for (const wall of game.walls) {
      const key = wallKey(wall);
      const appearance = wallAppearance(wall);
      const piece = this.walls.get(key);
      const old = oldWalls.get(key);
      const color = obsidian.sides[wall.owner];
      remaining.delete(key);
      if (piece) {
        if (piece.appearance !== appearance) {
          piece.appearance = appearance;
          if (old?.kind === "phantom" && wall.kind === "phantom") this.effects.phantom(wall, false);
          if (old?.kind === "gate" && !old.locked && wall.kind === "gate" && wall.locked) {
            this.effects.gate(wall);
            const { x, y } = piece.art;
            this.tweens.start(
              piece.art,
              { x, y, scale: 1, alpha: 1 },
              this.effects.duration(motion.gateMs),
              motion.easeOutCubic,
              (p) => {
                const shift = Math.sin(Math.PI * p) * fxArt.pipRadius;
                piece.art.position.set(
                  x + (wall.axis === "horizontal" ? shift : 0),
                  y + (wall.axis === "vertical" ? shift : 0),
                );
              },
              () => drawWall(piece.art, wall.axis, color, 1, wall.kind, wall),
            );
          } else {
            drawWall(piece.art, wall.axis, color, 1, wall.kind, wall);
          }
        }
        continue;
      }
      const art = new Graphics();
      placeWall(art, wall);
      drawWall(art, wall.axis, color, 1, wall.kind, wall);
      this.walls.set(key, { art, appearance });
      this.layers.walls.addChild(art);
      if (previous) {
        art.scale.set(motion.dropScale);
        art.alpha = 0;
        this.effects.place(wall, previous, game);
        this.tweens.start(
          art,
          { x: art.x, y: art.y, scale: 1, alpha: 1 },
          this.effects.duration(motion.dropMs),
          motion.easeOutCubic,
          (p) => {
            const low = 1 - motion.dropOvershoot;
            const scale =
              p < motion.dropSettleAt
                ? motion.dropScale + (low - motion.dropScale) * motion.easeOutCubic(p / motion.dropSettleAt)
                : low +
                  motion.dropOvershoot *
                    motion.easeOutCubic((p - motion.dropSettleAt) / (1 - motion.dropSettleAt));
            art.scale.y = scale;
          },
        );
      }
    }
    for (const key of remaining) {
      const piece = this.walls.get(key);
      if (!piece) continue;
      const wall = oldWalls.get(key);
      if (wall?.kind === "phantom") this.effects.phantom(wall, true);
      this.tweens.cancel(piece.art);
      piece.art.destroy();
      this.walls.delete(key);
    }
  }

  private reconcileOverlays({ game, steps, selected, axis }: BoardState) {
    const target = this.target;
    const accent = obsidian.sides[game.turn];
    const available = selected ? [] : steps;
    const keys = new Set(available.map(cellKey));
    for (const [key, dot] of this.dots) dot.visible = keys.has(key);
    for (const step of available) {
      const key = cellKey(step);
      let dot = this.dots.get(key);
      if (!dot) {
        dot = new Graphics()
          .circle(0, 0, boardMetrics.moveHalo)
          .fill({ color: obsidian.white, alpha: 0.12 })
          .circle(0, 0, boardMetrics.moveDot)
          .fill({ color: obsidian.white, alpha: 0.85 });
        dot.position.set(center(step.col), center(step.row));
        this.dots.set(key, dot);
        this.layers.moveDots.addChild(dot);
      }
      dot.tint = accent;
    }

    this.cursor.visible = !selected && target !== null;
    this.ghost.visible = Boolean(selected && target && !game.result);
    if (!target || (selected && game.result)) return;
    const legal = selected
      ? wallRefusal(game, { ...target, axis }, selected) === null
      : keys.has(cellKey(target));
    const key = `${cellKey(target)}:${selected}:${axis}:${accent}:${legal}`;
    if (key === this.overlayKey) return;
    this.overlayKey = key;
    if (selected) {
      placeWall(this.ghost, target);
      drawWall(this.ghost, axis, legal ? accent : obsidian.danger, 0.75, selected);
    } else {
      const { cursorInset, cellLip, cellRadius, cursorStroke } = boardMetrics;
      const width = PITCH - 2 * cursorInset;
      this.cursor
        .clear()
        .roundRect(
          position(target.col) + cursorInset,
          position(target.row) + cursorInset,
          width,
          width - cellLip,
          cellRadius,
        )
        .stroke({ color: legal ? accent : obsidian.textQuiet, alpha: 0.72, width: cursorStroke });
    }
  }
}
