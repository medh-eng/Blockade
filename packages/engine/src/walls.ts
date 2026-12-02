import { BOARD_SIZE, inside, otherSide, sameCell, wallEdges } from "./geometry.ts";
import { blockedRoutes, routeLength, routeLengths, routeWithWall, shortestPath } from "./paths.ts";
import { RULE_SETS } from "./ruleSets.ts";
import { WALL_TYPES } from "./types.ts";
import type { Cell, Game, Refusal, WallAnchor, WallType } from "./types.ts";

const ALL_ANCHORS: readonly WallAnchor[] = Array.from({ length: (BOARD_SIZE - 1) ** 2 }, (_, index) => {
  const row = Math.floor(index / (BOARD_SIZE - 1));
  const col = index % (BOARD_SIZE - 1);
  return [
    { row, col, axis: "horizontal" },
    { row, col, axis: "vertical" },
  ] as const;
}).flat();

function stocked(game: Game, kind: WallType): boolean {
  return RULE_SETS[game.ruleSet].stock[kind] > 0 && game.players[game.turn].stock[kind] > 0;
}

function wallGeometryRefusal(game: Game, anchor: WallAnchor, kind: WallType): Refusal | null {
  if (game.result !== null) return "finished";
  if (!inside(anchor, BOARD_SIZE - 1) || (anchor.axis !== "horizontal" && anchor.axis !== "vertical"))
    return "bounds";
  if (!stocked(game, kind)) return "stock";
  const blocked = blockedRoutes(game);
  const [a, b] = wallEdges(anchor);
  if (blocked[a] || blocked[b]) return "collision";
  return game.walls.some((wall) => sameCell(wall, anchor) && wall.axis !== anchor.axis) ? "collision" : null;
}

/** Returns the first wall-placement refusal, or null when placement is legal. */
export function wallRefusal(game: Game, anchor: WallAnchor, kind: WallType): Refusal | null {
  const refusal = wallGeometryRefusal(game, anchor, kind);
  if (refusal) return refusal;
  const [a, b] = wallEdges(anchor);
  const blocked = blockedRoutes(game);
  return ([0, 1] as const).every((side) =>
    Number.isFinite(routeLength(game.players[side].at, side, blocked, a, b)),
  )
    ? null
    : "route";
}

/** A placement verdict with the open-route distances and the rival's resulting path. */
export type WallPreview = Readonly<{
  legal: boolean;
  reason: Refusal | null;
  rivalBefore: number;
  rivalAfter: number;
  selfBefore: number;
  selfAfter: number;
  rivalPath: Cell[];
}>;

const routesBefore = new WeakMap<Game, Readonly<[number, number]>>();

/** Previews placement with all walls solid. A refused placement returns the original routes. */
export function previewWall(game: Game, anchor: WallAnchor, kind: WallType): WallPreview {
  const self = game.turn;
  const rival = otherSide(self);
  let before = routesBefore.get(game);
  if (!before) {
    before = routeLengths(game);
    routesBefore.set(game, before);
  }
  const selfBefore = before[self];
  const rivalBefore = before[rival];
  let reason = wallGeometryRefusal(game, anchor, kind);
  if (!reason) {
    const [a, b] = wallEdges(anchor);
    const selfAfter = routeLength(game.players[self].at, self, blockedRoutes(game), a, b);
    if (Number.isFinite(selfAfter)) {
      const { length: rivalAfter, path: rivalPath } = routeWithWall(game, rival, anchor);
      if (Number.isFinite(rivalAfter)) {
        return { legal: true, reason: null, selfBefore, selfAfter, rivalBefore, rivalAfter, rivalPath };
      }
    }
    reason = "route";
  }
  return {
    legal: false,
    reason,
    selfBefore,
    selfAfter: selfBefore,
    rivalBefore,
    rivalAfter: rivalBefore,
    rivalPath: shortestPath(game, rival),
  };
}

/** Lists every legal anchor for the requested stocked wall kind, or for any stocked kind. */
export function legalWalls(game: Game, kind = WALL_TYPES.find((kind) => stocked(game, kind))): WallAnchor[] {
  if (!kind || game.result !== null) return [];
  return ALL_ANCHORS.filter((anchor) => wallRefusal(game, anchor, kind) === null).map((anchor) => ({
    ...anchor,
  }));
}

export function hasLegalWall(game: Game): boolean {
  const kind = WALL_TYPES.find((kind) => stocked(game, kind));
  return kind !== undefined && ALL_ANCHORS.some((anchor) => wallRefusal(game, anchor, kind) === null);
}
