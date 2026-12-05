import { shortestPath } from "@obelisk/engine";
import type { Cell, Game, WallPreview } from "@obelisk/engine";

export type RacePaths = readonly [readonly Cell[], readonly Cell[]];

export function readRace(game: Game): RacePaths {
  return [shortestPath(game, 0), shortestPath(game, 1)];
}

export const routeSteps = (route: readonly Cell[]) => Math.max(0, route.length - 1);

export function pathDelta(preview: WallPreview) {
  if (!preview.legal) return null;
  const rival = preview.rivalAfter - preview.rivalBefore;
  const own = preview.selfAfter - preview.selfBefore;
  return { rival, own, tone: rival >= 4 ? "key-wall" : rival >= 2 ? "detour" : "neutral" };
}
