import type { BoardPalette } from "../../theme/palettes";
import type { Axis, Side, Wall, WallType } from "@obelisk/engine";
import type { Graphics } from "pixi.js";
import { boardMetrics } from "../../theme/tokens";
import { PITCH } from "../geometry";

export function drawWall(
  layer: Graphics,
  axis: Axis,
  palette: BoardPalette,
  owner: Side,
  color: number,
  alpha: number,
  style: WallType,
  state?: Wall,
) {
  layer.clear();
  const horizontal = axis === "horizontal";
  const {
    wallThickness: thickness,
    wallBevel,
    wallRadius,
    wallEndGap,
    wallShadow,
    wallRim,
    wallMarkSpacing,
    wallMarkRadius,
  } = boardMetrics;
  const length = PITCH * 2 - wallEndGap;
  const width = horizontal ? length : thickness;
  const height = horizontal ? thickness : length;
  const x = -width / 2;
  const y = -height / 2;
  function cap(left: number, top: number, width: number, height: number, radius: number) {
    if (owner === 1) return layer.roundRect(left, top, width, height, radius);
    const cut = Math.min(wallBevel, width / 2, height / 2);
    const right = left + width;
    const bottom = top + height;
    return layer.poly([
      left + cut,
      top,
      right - cut,
      top,
      right,
      top + cut,
      right,
      bottom - cut,
      right - cut,
      bottom,
      left + cut,
      bottom,
      left,
      bottom - cut,
      left,
      top + cut,
    ]);
  }

  cap(x, y + wallShadow, width, height, wallRadius).fill({ color: palette.shadow, alpha: alpha * 0.7 });
  cap(x, y, width, height, wallRadius).fill({ color, alpha: alpha * (style === "phantom" ? 0.45 : 0.88) });
  cap(x + 1, y + 1, width - 2, height - 2, wallRadius - 1).stroke({ color, alpha, width: wallRim });
  const marks = state?.kind === "phantom" ? state.enemyTurnsLeft : style === "gate" ? 1 : 0;
  for (let mark = 0; mark < marks; mark++) {
    const offset = length / 2 + (mark - (marks - 1) / 2) * wallMarkSpacing;
    const dotX = x + (horizontal ? offset : thickness / 2);
    const dotY = y + (horizontal ? thickness / 2 : offset);
    const markedColor = state?.kind === "gate" && state.locked ? palette.lockedGate : palette.marker;
    layer.circle(dotX, dotY, wallMarkRadius).fill({ color: markedColor, alpha });
  }
}
