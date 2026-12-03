import { BOARD_SIZE, previewWall } from "@obelisk/engine";
import type { Axis, Game, WallAnchor, WallPreview, WallType } from "@obelisk/engine";
import { EDGE, PITCH, SIZE } from "./geometry.ts";
import { boardMetrics } from "../theme/tokens.ts";

type Point = Readonly<{ x: number; y: number }>;
type BoardBounds = Readonly<{ left: number; top: number; width: number; height: number }>;

export function nearestGroove(board: BoardBounds, point: Point, axis: Axis): WallAnchor | null {
  if (!board.width || !board.height) return null;
  const colOffset = (((point.x - board.left) * SIZE) / board.width - EDGE) / PITCH - 1;
  const rowOffset = (((point.y - board.top) * SIZE) / board.height - EDGE) / PITCH - 1;
  const maximum = BOARD_SIZE - 2;
  const nearest = (offset: number) => Math.max(0, Math.min(maximum, Math.round(offset)));
  const col = nearest(colOffset);
  const row = nearest(rowOffset);
  if (Math.hypot(col - colOffset, row - rowOffset) > boardMetrics.snapRadius) return null;
  return { row, col, axis };
}

const previews = new WeakMap<Game, Map<string, WallPreview>>();

export function previewSnap(game: Game, wall: WallAnchor | null, kind: WallType) {
  if (!wall) return { wall: null, reason: "bounds", preview: null } as const;
  let cached = previews.get(game);
  if (!cached) {
    cached = new Map();
    previews.set(game, cached);
  }
  const key = `${wall.row}:${wall.col}:${wall.axis}:${kind}`;
  let preview = cached.get(key);
  if (!preview) {
    preview = previewWall(game, wall, kind);
    cached.set(key, preview);
  }
  return { wall, reason: preview.reason, preview };
}

export function groovePoint(board: BoardBounds, wall: WallAnchor): Point {
  return {
    x: board.left + ((EDGE + (wall.col + 1) * PITCH) * board.width) / SIZE,
    y: board.top + ((EDGE + (wall.row + 1) * PITCH) * board.height) / SIZE,
  };
}

export function sameGroove(a: WallAnchor | null, b: WallAnchor | null) {
  return a !== null && b !== null && a.row === b.row && a.col === b.col && a.axis === b.axis;
}
