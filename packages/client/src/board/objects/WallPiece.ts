import type { Axis, Wall, WallType } from "@obelisk/engine";
import type { Graphics } from "pixi.js";
import { boardMetrics, obsidian } from "../../theme/tokens";
import { PITCH } from "../geometry";

export function drawWall(
  layer: Graphics,
  axis: Axis,
  color: number,
  alpha: number,
  style: WallType,
  state?: Wall,
) {
  layer.clear();
  const horizontal = axis === "horizontal";
  const {
    wallThickness: thickness,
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
  layer
    .roundRect(x, y + wallShadow, width, height, wallRadius)
    .fill({ color: obsidian.shadow, alpha: alpha * 0.7 });
  layer
    .roundRect(x, y, width, height, wallRadius)
    .fill({ color, alpha: alpha * (style === "phantom" ? 0.45 : 0.88) });
  layer
    .roundRect(x + 1, y + 1, width - 2, height - 2, wallRadius - 1)
    .stroke({ color, alpha, width: wallRim });
  const marks = state?.kind === "phantom" ? state.enemyTurnsLeft : style === "gate" ? 1 : 0;
  for (let mark = 0; mark < marks; mark++) {
    const offset = length / 2 + (mark - (marks - 1) / 2) * wallMarkSpacing;
    const dotX = x + (horizontal ? offset : thickness / 2);
    const dotY = y + (horizontal ? thickness / 2 : offset);
    const markedColor = state?.kind === "gate" && state.locked ? obsidian.lockedGate : obsidian.marker;
    layer.circle(dotX, dotY, wallMarkRadius).fill({ color: markedColor, alpha });
  }
}
