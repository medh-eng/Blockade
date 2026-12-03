import type { Side } from "@obelisk/engine";
import type { Graphics } from "pixi.js";
import { boardMetrics, obsidian } from "../../theme/tokens";

export function drawPawn(layer: Graphics, side: Side, active: boolean) {
  layer.clear();
  const color = obsidian.sides[side];
  const shadow = boardMetrics.pawnShadow;
  layer
    .ellipse(shadow.x, shadow.y, shadow.width, shadow.height)
    .fill({ color: obsidian.shadow, alpha: 0.48 });
  if (active) {
    const halo = boardMetrics.pawnHalo;
    layer.circle(0, halo.y, halo.radius).fill({ color, alpha: 0.12 });
    layer.circle(0, halo.y, halo.rimRadius).stroke({ color, alpha: 0.73, width: halo.stroke });
  }
  if (side === 0) {
    layer.poly([-15, -1, 0, -19, 15, -1, 10, 14, -10, 14]).fill(obsidian.emberDark);
    layer.poly([-15, -3, 0, -21, 15, -3, 10, 10, -10, 10]).fill(color);
    layer.poly([0, -21, 15, -3, 10, 10, 2, 4]).fill(obsidian.emberFacet);
    layer.poly([0, -21, 2, 4, -10, 10, -15, -3]).fill(obsidian.emberLight);
  } else {
    layer.poly([0, -17, 16, -4, 16, 8, 0, 16, -16, 8, -16, -4]).fill(obsidian.tideDark);
    layer.poly([0, -21, 16, -8, 16, 4, 0, 12, -16, 4, -16, -8]).fill(color);
    layer.poly([0, -21, 16, -8, 0, 1, -16, -8]).fill(obsidian.tideLight);
    layer.poly([0, 1, 16, -8, 16, 4, 0, 12]).fill(obsidian.tideFacet);
  }
}
