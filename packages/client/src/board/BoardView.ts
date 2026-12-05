import { BOARD_SIZE, openRouteLength, otherSide, sameCell, wallRefusal } from "@obelisk/engine";
import type { Axis, Cell, Game, Side, Wall, WallAnchor, WallType } from "@obelisk/engine";
import { Application, Graphics, Text } from "pixi.js";
import type { Ticker } from "pixi.js";
import { boardMetrics, pathArt } from "../theme/tokens";
import { obsidian } from "../theme/palettes";
import type { BoardPalette } from "../theme/palettes";
import { center, EDGE, groove, PITCH, position, SIZE } from "./geometry";
import { emitBoardEvent } from "./events";
import type { RacePaths } from "./pathSight";
import { PathThreads } from "./objects/PathThreads";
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
  palette: BoardPalette;
  flipped: boolean;
  moveDots: boolean;
  race?: RacePaths;
  previewRoute?: readonly Cell[];
  dragging: boolean;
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
  private readonly threads = new PathThreads();
  private readonly shimmer = new Graphics();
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
  private palette = obsidian.board;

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
      this.threads.destroy();
      for (const graphics of [...this.pawns, this.cursor, this.ghost, this.shimmer]) graphics.destroy();
      if (this.app.renderer) this.app.destroy(true, { children: true });
      throw error;
    }

    const { app, layers } = this;
    app.stage.addChild(layers.root);
    layers.root.pivot.set(SIZE / 2);
    layers.pawns.addChild(...this.pawns);
    layers.grooveHighlights.addChild(this.cursor);
    layers.dragGhost.addChild(this.ghost);
    layers.paths.addChild(this.threads.layer);
    layers.fx.addChild(this.shimmer);
    if (this.destroyed) {
      this.threads.destroy();
      app.destroy(true, { children: true });
      return;
    }

    this.palette = this.state?.palette ?? this.palette;
    this.drawTerrain();
    layers.terrain.cacheAsTexture({ resolution: boardMetrics.textureResolution, antialias: true });
    app.canvas.setAttribute("aria-hidden", "true");
    this.mount.appendChild(app.canvas);
    this.started = true;
    app.ticker.add(this.advance);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(this.mount);
    this.reconcile();
    this.resize();
    if (this.threads.running) app.start();
    this.reduced.addEventListener("change", this.updateMotion);
  }

  destroy() {
    this.destroyed = true;
    if (!this.started) return;
    this.reduced.removeEventListener("change", this.updateMotion);
    this.threads.destroy();
    this.observer?.disconnect();
    this.app.destroy(true, { children: true, texture: true, textureSource: true });
  }

  update(state: BoardState, target: Cell | null) {
    this.state = state;
    this.target = target;
    if (!this.started) return;
    this.reconcile();
    // Coalesce pointer updates into the ticker’s next render.
    this.app.start();
  }

  private readonly updateMotion = () => {
    if (this.state) this.update(this.state, this.target);
  };

  private readonly resize = () => {
    const { width, height } = this.mount.getBoundingClientRect();
    if (!width || !height) return;
    this.app.renderer.resize(
      width,
      height,
      Math.min(window.devicePixelRatio || 1, boardMetrics.maxResolution),
    );
    this.layers.root.scale.set(width / SIZE, height / SIZE);
    this.layers.root.position.set(width / 2, height / 2);
    this.app.render();
  };

  private readonly advance = (ticker: Ticker) => {
    this.tweens.tick(ticker.deltaMS);
    this.threads.tick(ticker.deltaMS);
    if (!this.tweens.running && !this.threads.running) this.app.stop();
  };

  private drawTerrain() {
    const { slab, cells, goalTint, coordinates } = this.layers;
    const base = new Graphics();
    base.roundRect(0, 0, SIZE, SIZE, boardMetrics.slabRadius).fill(this.palette.slab);
    const span = PITCH * BOARD_SIZE;
    base
      .roundRect(EDGE - 1, EDGE - 1, span + 2, span + 2, boardMetrics.grooveRadius)
      .fill(this.palette.groove)
      .stroke({ color: this.palette.grooveEdge, width: 1 });
    slab.addChild(base);
    const faces = new Graphics();
    const goals = new Graphics();
    cells.addChild(faces);
    goalTint.addChild(goals);
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) drawCell(faces, goals, row, col, this.palette);
      coordinates.addChild(this.label(String.fromCharCode(65 + row), center(row), EDGE / 2));
      coordinates.addChild(this.label(String(BOARD_SIZE - row), EDGE / 2, center(row)));
    }
  }

  private label(text: string, x: number, y: number) {
    const label = new Text({
      text,
      style: {
        fontFamily: "monospace",
        fontSize: boardMetrics.labelSize,
        fontWeight: "600",
        fill: this.palette.label,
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
    const recolor = state.palette !== this.palette;
    if (recolor) {
      const { slab, cells, goalTint, terrain, coordinates } = this.layers;
      this.palette = state.palette;
      this.overlayKey = "";
      for (const dot of this.dots.values()) dot.destroy();
      this.dots.clear();
      for (const layer of [slab, cells, goalTint, coordinates]) {
        for (const child of layer.removeChildren()) child.destroy();
      }
      this.drawTerrain();
      terrain.updateCacheTexture();
    }
    if (state.game !== this.game || recolor) {
      const animate = this.game !== undefined && state.game.turnsPlayed > this.game.turnsPlayed;
      if (!animate) {
        this.tweens.cancel(this.shimmer);
        this.shimmer.clear();
      }
      this.reconcileWalls(state.game, animate, recolor);
      for (const side of sides) this.reconcilePawn(state.game, side, animate, recolor);
      this.game = state.game;
    }
    this.layers.root.rotation = state.flipped ? Math.PI : 0;
    for (const label of this.layers.coordinates.children) label.rotation = -this.layers.root.rotation;
    this.threads.update(
      state.race,
      state.previewRoute,
      state.game.turn,
      this.palette,
      state.dragging || Boolean(state.game.result) || this.reducedMotion(),
    );
    this.reconcileOverlays(state);
  }

  private duration(milliseconds: number) {
    return milliseconds * (this.reducedMotion() ? motion.reducedFactor : 1);
  }

  private reducedMotion() {
    return this.reduced.matches || Boolean(this.mount.closest('[data-motion="off"]'));
  }

  private reconcilePawn(game: Game, side: Side, animate: boolean, recolor: boolean) {
    const pawn = this.pawns[side];
    const at = game.players[side].at;
    const before = this.game?.players[side].at;
    const active = (game.result ? game.result.winner : game.turn) === side;
    const previousActive =
      this.game && (this.game.result ? this.game.result.winner : this.game.turn) === side;
    if (recolor || previousActive !== active) drawPawn(pawn, side, active, this.palette);
    if (game === this.game) return;
    const x = center(at.col);
    const y = center(at.row);
    if (!animate) {
      this.tweens.cancel(pawn);
      pawn.position.set(x, y);
    } else if (before && !sameCell(before, at)) {
      const jump = Math.abs(before.row - at.row) + Math.abs(before.col - at.col) > 1;
      this.tweens.start(
        pawn,
        { x, y, scale: 1, alpha: 1 },
        this.duration(jump ? motion.jumpMs : motion.stepMs),
        motion.easeOutBack,
      );
    }
  }

  private reconcileWalls(game: Game, animate: boolean, recolor: boolean) {
    const remaining = new Set(this.walls.keys());
    for (const wall of game.walls) {
      const key = wallKey(wall);
      const appearance = wallAppearance(wall);
      const piece = this.walls.get(key);
      remaining.delete(key);
      if (piece) {
        if (recolor || piece.appearance !== appearance) {
          drawWall(
            piece.art,
            wall.axis,
            this.palette,
            wall.owner,
            this.palette.sides[wall.owner],
            1,
            wall.kind,
            wall,
          );
          piece.appearance = appearance;
        }
        continue;
      }
      const art = new Graphics();
      placeWall(art, wall);
      drawWall(art, wall.axis, this.palette, wall.owner, this.palette.sides[wall.owner], 1, wall.kind, wall);
      this.walls.set(key, { art, appearance });
      this.layers.walls.addChild(art);
      if (animate && this.game) {
        this.keyWall(wall, this.game, game);
        art.scale.set(motion.dropScale);
        art.alpha = 0;
        this.tweens.start(
          art,
          { x: art.x, y: art.y, scale: 1, alpha: 1 },
          this.duration(motion.dropMs),
          motion.easeOutCubic,
        );
      }
    }
    for (const key of remaining) {
      const piece = this.walls.get(key);
      if (!piece) continue;
      this.tweens.cancel(piece.art);
      piece.art.destroy();
      this.walls.delete(key);
    }
  }

  private keyWall(wall: Wall, previous: Game, game: Game) {
    const rival = otherSide(wall.owner);
    const detour = openRouteLength(game, rival) - openRouteLength(previous, rival);
    if (detour < 4) return;
    emitBoardEvent({ type: "keyWall", wall, detour });
    placeWall(this.shimmer, wall);
    const horizontal = wall.axis === "horizontal";
    const length = PITCH * 2 - boardMetrics.wallEndGap;
    const width = horizontal ? length : boardMetrics.wallThickness;
    const height = horizontal ? boardMetrics.wallThickness : length;
    this.shimmer
      .clear()
      .roundRect(-width / 2, -height / 2, width, height, boardMetrics.wallRadius)
      .stroke({ color: this.palette.emberLight, width: pathArt.shimmerWidth });
    this.shimmer.alpha = 1;
    this.tweens.start(
      this.shimmer,
      { x: this.shimmer.x, y: this.shimmer.y, alpha: 0, scale: 1 },
      this.duration(motion.keyWallMs),
      motion.easeOutCubic,
    );
  }

  private reconcileOverlays({ game, steps, selected, axis, moveDots }: BoardState) {
    const target = this.target;
    const accent = this.palette.sides[game.turn];
    this.layers.moveDots.visible = moveDots;
    const available = selected ? [] : steps;
    const keys = new Set(available.map(cellKey));
    for (const [key, dot] of this.dots) dot.visible = keys.has(key);
    for (const step of available) {
      const key = cellKey(step);
      let dot = this.dots.get(key);
      if (!dot) {
        dot = new Graphics()
          .circle(0, 0, boardMetrics.moveHalo)
          .fill({ color: this.palette.white, alpha: 0.12 })
          .circle(0, 0, boardMetrics.moveDot)
          .fill({ color: this.palette.white, alpha: 0.85 });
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
      drawWall(
        this.ghost,
        axis,
        this.palette,
        game.turn,
        legal ? accent : this.palette.danger,
        0.75,
        selected,
      );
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
        .stroke({ color: legal ? accent : this.palette.textQuiet, alpha: 0.72, width: cursorStroke });
    }
  }
}
