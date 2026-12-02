import type { Cell, Side, Wall, WallAnchor } from "./types.ts";

/** Number of cells along either edge of the board. */
export const BOARD_SIZE = 9;

export const GOAL = [0, BOARD_SIZE - 1] as const;
export const DIRECTIONS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/** Switches from Ember to Tide or from Tide to Ember. */
export function otherSide(side: Side): Side {
  return side === 0 ? 1 : 0;
}

/** Formats a cell for board labels and player-facing move descriptions. */
export function cellName(cell: Cell): string {
  return `${String.fromCharCode(65 + cell.col)}${BOARD_SIZE - cell.row}`;
}

/** Compares a pair of board coordinates by row and column. */
export function sameCell(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

export function inside(cell: Cell, size = BOARD_SIZE): boolean {
  return (
    Number.isInteger(cell.row) &&
    Number.isInteger(cell.col) &&
    cell.row >= 0 &&
    cell.col >= 0 &&
    cell.row < size &&
    cell.col < size
  );
}

export function key(cell: Cell): number {
  return cell.row * BOARD_SIZE + cell.col;
}

export function edgeKey(a: Cell, b: Cell): number {
  const first = key(a);
  const second = key(b);
  return Math.min(first, second) * 2 + Number(a.col === b.col);
}

export function wallEdges({ row, col, axis }: WallAnchor): readonly [number, number] {
  const corner = { row, col };
  const right = { row, col: col + 1 };
  const bottom = { row: row + 1, col };
  const diagonal = { row: row + 1, col: col + 1 };
  return axis === "horizontal"
    ? [edgeKey(corner, bottom), edgeKey(right, diagonal)]
    : [edgeKey(corner, right), edgeKey(bottom, diagonal)];
}

export function indexEdges(walls: readonly Wall[]): Map<number, Wall> {
  const edges = new Map<number, Wall>();
  for (const wall of walls) {
    const [a, b] = wallEdges(wall);
    edges.set(a, wall);
    edges.set(b, wall);
  }
  return edges;
}

export const NEIGHBORS = Array.from({ length: BOARD_SIZE ** 2 }, (_, cell) => {
  const from = { row: Math.floor(cell / BOARD_SIZE), col: cell % BOARD_SIZE };
  return DIRECTIONS.flatMap(([dr, dc]) => {
    const to = { row: from.row + dr, col: from.col + dc };
    return inside(to) ? [{ to: key(to), edge: edgeKey(from, to) }] : [];
  });
});
