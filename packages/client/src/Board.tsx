import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Application, Graphics, Text } from "pixi.js";
import { BOARD_SIZE, cellName, sameCell, wallRefusal } from "@obelisk/engine";
import type { Axis, Cell, Game, Side, Wall, WallAnchor, WallType } from "@obelisk/engine";

const EDGE = 24;
const PITCH = 56;
const SIZE = BOARD_SIZE * PITCH + EDGE * 2;
const COLORS = [0xf5ac63, 0x78e1ce] as const;
const ARROW: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};
const position = (index: number) => EDGE + index * PITCH;
const center = (index: number) => position(index) + PITCH / 2;

type Props = {
  game: Game;
  steps: readonly Cell[];
  selected: WallType | null;
  axis: Axis;
  onMove: (to: Cell) => void;
  onWall: (where: WallAnchor) => void;
  onRotate: () => void;
  onCancel: () => void;
};

function terrain(layer: Graphics) {
  layer.roundRect(0, 0, SIZE, SIZE, 15).fill(0x111b1f);
  layer
    .roundRect(EDGE - 1, EDGE - 1, PITCH * 9 + 2, PITCH * 9 + 2, 9)
    .fill(0x0a1114)
    .stroke({ color: 0x314044, width: 1 });

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const x = position(col) + 3;
      const y = position(row) + 3;
      const goalColor = row === 0 ? 0x47362a : row === 8 ? 0x29443f : null;
      const face = goalColor ?? ((row + col) % 2 ? 0x253237 : 0x28363a);
      layer.roundRect(x, y + 2, 50, 50, 5).fill(0x05090b);
      layer.roundRect(x, y, 50, 48, 5).fill(face).stroke({ color: 0xffffff, alpha: 0.058, width: 1 });
      layer
        .moveTo(x + 7, y + 1)
        .lineTo(x + 42, y + 1)
        .stroke({ color: 0xc3d9d7, alpha: 0.11, width: 1 });
      if (goalColor !== null) {
        const edgeY = row === 0 ? y + 7 : y + 41;
        layer
          .moveTo(x + 16, edgeY)
          .lineTo(x + 34, edgeY)
          .stroke({ color: COLORS[row === 0 ? 0 : 1], alpha: 0.34, width: 1.5 });
      }
    }
  }
}

function drawPawn(layer: Graphics, at: Cell, side: Side, active: boolean) {
  const x = center(at.col);
  const y = center(at.row);
  const color = COLORS[side];
  layer.ellipse(x + 1, y + 13, 19, 9).fill({ color: 0x000000, alpha: 0.48 });
  if (active) {
    layer.circle(x, y + 1, 24).fill({ color, alpha: 0.12 });
    layer.circle(x, y + 1, 22).stroke({ color, alpha: 0.73, width: 1.3 });
  }
  if (side === 0) {
    layer.poly([x - 15, y - 1, x, y - 19, x + 15, y - 1, x + 10, y + 14, x - 10, y + 14]).fill(0x9b4c2e);
    layer.poly([x - 15, y - 3, x, y - 21, x + 15, y - 3, x + 10, y + 10, x - 10, y + 10]).fill(color);
    layer.poly([x, y - 21, x + 15, y - 3, x + 10, y + 10, x + 2, y + 4]).fill(0xc8703e);
    layer.poly([x, y - 21, x + 2, y + 4, x - 10, y + 10, x - 15, y - 3]).fill(0xffd398);
  } else {
    layer
      .poly([x, y - 17, x + 16, y - 4, x + 16, y + 8, x, y + 16, x - 16, y + 8, x - 16, y - 4])
      .fill(0x2a827a);
    layer
      .poly([x, y - 21, x + 16, y - 8, x + 16, y + 4, x, y + 12, x - 16, y + 4, x - 16, y - 8])
      .fill(color);
    layer.poly([x, y - 21, x + 16, y - 8, x, y + 1, x - 16, y - 8]).fill(0xb0f8e8);
    layer.poly([x, y + 1, x + 16, y - 8, x + 16, y + 4, x, y + 12]).fill(0x4bae9f);
  }
}

function drawWall(
  layer: Graphics,
  wall: WallAnchor,
  color: number,
  alpha: number,
  style: WallType,
  state?: Wall,
) {
  const horizontal = wall.axis === "horizontal";
  const thickness = 8;
  const length = PITCH * 2 - 3;
  const x = position(wall.col) + (horizontal ? 1.5 : PITCH - thickness / 2);
  const y = position(wall.row) + (horizontal ? PITCH - thickness / 2 : 1.5);
  const width = horizontal ? length : thickness;
  const height = horizontal ? thickness : length;
  layer.roundRect(x, y + 2, width, height, 3).fill({ color: 0x000000, alpha: alpha * 0.7 });
  layer.roundRect(x, y, width, height, 3).fill({ color, alpha: alpha * (style === "phantom" ? 0.45 : 0.88) });
  layer.roundRect(x + 1, y + 1, width - 2, height - 2, 2).stroke({ color, alpha, width: 1.5 });
  const marks = state?.kind === "phantom" ? state.enemyTurnsLeft : style === "gate" ? 1 : 0;
  for (let mark = 0; mark < marks; mark++) {
    const offset = length / 2 + (mark - (marks - 1) / 2) * 7;
    const dotX = x + (horizontal ? offset : thickness / 2);
    const dotY = y + (horizontal ? thickness / 2 : offset);
    const markedColor = state?.kind === "gate" && state.locked ? 0x251b1b : 0xfbffef;
    layer.circle(dotX, dotY, 2.2).fill({ color: markedColor, alpha });
  }
}

function drawState(layer: Graphics, current: Props, target: Cell | null) {
  layer.clear();
  for (const wall of current.game.walls) {
    drawWall(layer, wall, COLORS[wall.owner], 1, wall.kind, wall);
  }
  const accent = COLORS[current.game.turn];

  if (current.selected && target && current.game.result === null) {
    const wall = { ...target, axis: current.axis };
    const valid = wallRefusal(current.game, wall, current.selected) === null;
    drawWall(layer, wall, valid ? accent : 0xec747b, 0.75, current.selected);
  }

  if (!current.selected) {
    for (const step of current.steps) {
      const x = center(step.col);
      const y = center(step.row);
      layer.circle(x, y, 10).fill({ color: accent, alpha: 0.12 });
      layer.circle(x, y, 4).fill({ color: accent, alpha: 0.85 });
    }
    if (target) {
      const legal = current.steps.some((cell) => sameCell(cell, target));
      layer
        .roundRect(position(target.col) + 4, position(target.row) + 4, 48, 46, 5)
        .stroke({ color: legal ? accent : 0x9aa9ad, alpha: 0.72, width: 1.5 });
    }
  }

  for (const side of [0, 1] as const) {
    drawPawn(
      layer,
      current.game.players[side].at,
      side,
      (current.game.result ? current.game.result.winner : current.game.turn) === side,
    );
  }
}

function boardLabel(text: string, x: number, y: number) {
  const label = new Text({
    text,
    style: { fontFamily: "monospace", fontSize: 10, fontWeight: "600", fill: 0x92a3a4 },
    resolution: 2,
  });
  label.anchor.set(0.5);
  label.position.set(x, y);
  return label;
}

export function Board(props: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const graphics = useRef<Graphics | null>(null);
  const renderer = useRef<Application | null>(null);
  const pointer = useRef<number | null>(null);
  const [target, setTarget] = useState<Cell | null>(null);
  const [keyboard, setKeyboard] = useState<Cell | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const container = mount.current;
    if (!container) return;
    const app = new Application();
    let active = true;

    void app
      .init({
        width: SIZE,
        height: SIZE,
        antialias: true,
        autoDensity: true,
        autoStart: false,
        backgroundAlpha: 0,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        preference: "webgl",
      })
      .then(() => {
        if (!active) {
          app.destroy(true, { children: true, texture: true });
          return;
        }
        app.canvas.setAttribute("aria-hidden", "true");
        const base = new Graphics();
        const live = new Graphics();
        terrain(base);
        app.stage.addChild(base);
        for (let index = 0; index < BOARD_SIZE; index++) {
          app.stage.addChild(
            boardLabel(String.fromCharCode(65 + index), center(index), EDGE / 2),
            boardLabel(String(BOARD_SIZE - index), EDGE / 2, center(index)),
          );
        }
        app.stage.addChild(live);
        graphics.current = live;
        renderer.current = app;
        container.appendChild(app.canvas);
        drawState(live, props, null);
        app.render();
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("failed");
      });

    return () => {
      active = false;
      graphics.current = null;
      renderer.current = null;
      if (app.renderer) app.destroy(true, { children: true, texture: true });
    };
  }, []);

  useEffect(() => {
    const layer = graphics.current;
    if (!layer) return;
    drawState(layer, props, target ?? keyboard);
    renderer.current?.render();
  }, [props, target, keyboard, status]);

  function hit(event: PointerEvent<HTMLDivElement>): Cell | null {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) * SIZE) / box.width - EDGE;
    const y = ((event.clientY - box.top) * SIZE) / box.height - EDGE;
    if (x < 0 || y < 0 || x >= PITCH * BOARD_SIZE || y >= PITCH * BOARD_SIZE) return null;
    const maximum = BOARD_SIZE - (props.selected ? 2 : 1);
    const project = (value: number) =>
      Math.max(0, Math.min(maximum, Math.floor(value / PITCH - (props.selected ? 0.5 : 0))));
    return { row: project(y), col: project(x) };
  }

  function confirm(at: Cell) {
    if (props.selected) props.onWall({ ...at, axis: props.axis });
    else props.onMove(at);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (status !== "ready") return;
    const start = keyboard ?? props.game.players[props.game.turn].at;
    const maximum = BOARD_SIZE - (props.selected ? 2 : 1);
    const clamp = (index: number) => Math.max(0, Math.min(maximum, index));
    if (event.key in ARROW) {
      event.preventDefault();
      const [dr, dc] = ARROW[event.key];
      setTarget(null);
      setKeyboard({ row: clamp(start.row + dr), col: clamp(start.col + dc) });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      confirm({ row: clamp(start.row), col: clamp(start.col) });
    } else if (event.key.toLowerCase() === "r") {
      props.onRotate();
    } else if (event.key === "Escape") {
      props.onCancel();
    }
  }

  return (
    <div
      className="board-viewport"
      data-ready={status === "ready"}
      ref={mount}
      tabIndex={0}
      role="group"
      aria-label={props.game.ruleSet === "classic" ? "Classic game board" : "Arsenal game board"}
      aria-describedby="board-help board-cursor"
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) {
          const at = props.game.players[props.game.turn].at;
          setKeyboard(props.selected ? { row: Math.min(7, at.row), col: at.col } : at);
        }
      }}
      onBlur={() => setKeyboard(null)}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || status !== "ready") return;
        const at = hit(event);
        if (!at) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setKeyboard(null);
        setTarget(at);
      }}
      onPointerMove={(event) => {
        if (!event.isPrimary || status !== "ready") return;
        if (props.selected) setTarget(hit(event));
      }}
      onPointerUp={(event) => {
        if (pointer.current !== event.pointerId) return;
        const at = hit(event);
        pointer.current = null;
        if (at) confirm(at);
        setTarget(null);
      }}
      onPointerCancel={() => {
        pointer.current = null;
        setTarget(null);
      }}
      onPointerLeave={() => {
        if (pointer.current === null) setTarget(null);
      }}
    >
      {status === "loading" && <p className="board-placeholder">Preparing the board…</p>}
      {status === "failed" && (
        <p className="board-placeholder" role="alert">
          The board could not start. Reload in a browser with WebGL enabled.
        </p>
      )}
      <span id="board-cursor" className="sr-only" role="status">
        {keyboard &&
          (props.selected
            ? `${props.axis} wall at ${cellName(keyboard)}. ${wallRefusal(props.game, { ...keyboard, axis: props.axis }, props.selected) === null ? "Available." : "Unavailable."}`
            : `${cellName(keyboard)}. ${props.steps.some((cell) => sameCell(cell, keyboard)) ? "Available move." : ""}`)}
      </span>
    </div>
  );
}
