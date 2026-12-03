import { BOARD_SIZE, DIRECTIONS, edgeKey, inside, key, wallEdges } from "../geometry.ts";
import type { Cell, WallAnchor } from "../types.ts";

export const CELLS = BOARD_SIZE ** 2;
export const EDGES = 2 * CELLS;
const GROOVES = BOARD_SIZE - 1;
function anchors(): readonly WallAnchor[] {
  return Object.freeze(
    Array.from({ length: GROOVES ** 2 }, (_, index) => ({
      row: Math.floor(index / GROOVES),
      col: index % GROOVES,
    })).flatMap(({ row, col }) => [
      Object.freeze({ row, col, axis: "horizontal" as const }),
      Object.freeze({ row, col, axis: "vertical" as const }),
    ]),
  );
}
export const ANCHORS = /* @__PURE__ */ anchors();

export function anchorIndex(anchor: WallAnchor): number {
  return (anchor.row * GROOVES + anchor.col) * 2 + Number(anchor.axis === "vertical");
}

export function cellAt(id: number): Cell {
  return { row: Math.floor(id / BOARD_SIZE), col: id % BOARD_SIZE };
}

export const AROUND = [
  [3, 2],
  [2, 3],
  [1, 0],
  [0, 1],
] as const;
export const ROW = /* @__PURE__ */ Uint8Array.from({ length: CELLS }, (_, id) => Math.floor(id / BOARD_SIZE));

function indexGeometry() {
  const next = new Int8Array(CELLS * DIRECTIONS.length).fill(-1);
  const stepEdge = new Uint8Array(next.length);
  const wallEdgeA = new Uint8Array(ANCHORS.length);
  const wallEdgeB = new Uint8Array(ANCHORS.length);

  for (let id = 0; id < CELLS; id++) {
    const from = cellAt(id);
    for (const [direction, [dr, dc]] of DIRECTIONS.entries()) {
      const to = { row: from.row + dr, col: from.col + dc };
      if (!inside(to)) continue;
      next[id * 4 + direction] = key(to);
      stepEdge[id * 4 + direction] = edgeKey(from, to);
    }
  }
  for (let id = 0; id < ANCHORS.length; id++) {
    const [a, b] = wallEdges(ANCHORS[id]);
    wallEdgeA[id] = a;
    wallEdgeB[id] = b;
  }
  return { next, stepEdge, wallEdgeA, wallEdgeB };
}

const geometry = /* @__PURE__ */ indexGeometry();
export const NEXT = geometry.next;
export const STEP_EDGE = geometry.stepEdge;
export const WALL_EDGE_A = geometry.wallEdgeA;
export const WALL_EDGE_B = geometry.wallEdgeB;
