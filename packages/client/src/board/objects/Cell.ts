import { BOARD_SIZE } from "@obelisk/engine";
import { Graphics } from "pixi.js";
import { boardMetrics, obsidian } from "../../theme/tokens";
import { PITCH, position } from "../geometry";

export function drawCell(cells: Graphics, goals: Graphics, row: number, col: number) {
  const { cellInset, cellRadius, cellLip } = boardMetrics;
  const width = PITCH - 2 * cellInset;
  const x = position(col) + cellInset;
  const y = position(row) + cellInset;
  const goal = row === 0 ? 0 : row === BOARD_SIZE - 1 ? 1 : null;
  cells.roundRect(x, y + cellLip, width, width, cellRadius).fill(obsidian.cellLip);
  const face = goal === null ? cells : goals;
  const color =
    goal === 0
      ? obsidian.goalEmber
      : goal === 1
        ? obsidian.goalTide
        : (row + col) % 2
          ? obsidian.cellB
          : obsidian.cellA;
  face
    .roundRect(x, y, width, width - cellLip, cellRadius)
    .fill(color)
    .stroke({ color: obsidian.white, alpha: 0.058, width: 1 });
  face
    .moveTo(x + 7, y + 1)
    .lineTo(x + 42, y + 1)
    .stroke({ color: obsidian.grooveGlow, alpha: obsidian.grooveGlowAlpha, width: 1 });
  if (goal !== null) {
    const edgeY = y + (goal === 0 ? 7 : 41);
    goals
      .moveTo(x + 16, edgeY)
      .lineTo(x + 34, edgeY)
      .stroke({ color: obsidian.sides[goal], alpha: 0.34, width: 1.5 });
  }
}
