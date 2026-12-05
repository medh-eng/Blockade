import type { BoardPalette } from "../../theme/palettes";
import { BOARD_SIZE } from "@obelisk/engine";
import { Graphics } from "pixi.js";
import { boardMetrics } from "../../theme/tokens";
import { PITCH, position } from "../geometry";

export function drawCell(cells: Graphics, goals: Graphics, row: number, col: number, palette: BoardPalette) {
  const { cellInset, cellRadius, cellLip } = boardMetrics;
  const width = PITCH - 2 * cellInset;
  const x = position(col) + cellInset;
  const y = position(row) + cellInset;
  const goal = row === 0 ? 0 : row === BOARD_SIZE - 1 ? 1 : null;
  cells.roundRect(x, y + cellLip, width, width, cellRadius).fill(palette.cellLip);
  const face = goal === null ? cells : goals;
  const color =
    goal === 0
      ? palette.goalEmber
      : goal === 1
        ? palette.goalTide
        : (row + col) % 2
          ? palette.cellB
          : palette.cellA;
  face
    .roundRect(x, y, width, width - cellLip, cellRadius)
    .fill(color)
    .stroke({ color: palette.white, alpha: palette.bevelStrength, width: 1 });
  face
    .moveTo(x + 7, y + 1)
    .lineTo(x + 42, y + 1)
    .stroke({ color: palette.grooveGlow, alpha: palette.grooveGlowAlpha, width: 1 });
  if (goal !== null) {
    const edgeY = y + (goal === 0 ? 7 : 41);
    goals
      .moveTo(x + 16, edgeY)
      .lineTo(x + 34, edgeY)
      .stroke({ color: palette.sides[goal], alpha: 0.34, width: 1.5 });
  }
}
