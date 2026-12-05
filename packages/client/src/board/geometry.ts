import { BOARD_SIZE } from "@obelisk/engine";
import type { Cell } from "@obelisk/engine";

import { boardMetrics } from "../theme/tokens.ts";

export const { edge: EDGE, pitch: PITCH } = boardMetrics;
export const SIZE = BOARD_SIZE * PITCH + EDGE * 2;
export const position = (index: number) => EDGE + index * PITCH;
export const center = (index: number) => position(index) + PITCH / 2;
export const groove = (index: number) => position(index + 1);

export function orientPoint(
  box: Pick<DOMRect, "left" | "top" | "width" | "height">,
  x: number,
  y: number,
  flipped: boolean,
) {
  return flipped ? { x: 2 * box.left + box.width - x, y: 2 * box.top + box.height - y } : { x, y };
}

export function hitBoard(
  box: Pick<DOMRect, "left" | "top" | "width" | "height">,
  clientX: number,
  clientY: number,
  wall: boolean,
): Cell | null {
  if (!box.width || !box.height) return null;
  const x = ((clientX - box.left) * SIZE) / box.width - EDGE;
  const y = ((clientY - box.top) * SIZE) / box.height - EDGE;
  if (x < 0 || y < 0 || x >= PITCH * BOARD_SIZE || y >= PITCH * BOARD_SIZE) return null;

  const maximum = BOARD_SIZE - (wall ? 2 : 1);
  const project = (value: number) =>
    Math.max(0, Math.min(maximum, Math.floor(value / PITCH - (wall ? 0.5 : 0))));
  return { row: project(y), col: project(x) };
}
