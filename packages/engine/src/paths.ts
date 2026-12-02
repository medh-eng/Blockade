import { BOARD_SIZE, edgeKey, GOAL, inside, key, wallEdges } from "./geometry.ts";
import type { Cell, Game, Side, WallAnchor } from "./types.ts";

const CELL_COUNT = BOARD_SIZE ** 2;
const EDGE_COUNT = CELL_COUNT * 2;
const STEP_COUNT = 4;
const routesByGame = new WeakMap<Game, Uint8Array>();
const queue = new Uint8Array(CELL_COUNT);
const distances = new Int8Array(CELL_COUNT);
const parents = new Int8Array(CELL_COUNT);

function cellAt(index: number): Cell {
  return { row: Math.floor(index / BOARD_SIZE), col: index % BOARD_SIZE };
}

// Likewise for both sides: forward, left and right on the displayed board, then back.
const neighbors = ([0, 1] as const).map((side) => {
  const forward = side === 0 ? -1 : 1;
  const direction = [
    [forward, 0],
    [0, -1],
    [0, 1],
    [-forward, 0],
  ];
  const cells = new Int8Array(CELL_COUNT * STEP_COUNT).fill(-1);
  const edges = new Uint8Array(cells.length);
  for (let index = 0; index < CELL_COUNT; index++) {
    const from = cellAt(index);
    for (const [step, [dr, dc]] of direction.entries()) {
      const to = { row: from.row + dr, col: from.col + dc };
      if (!inside(to)) continue;
      const slot = index * STEP_COUNT + step;
      cells[slot] = key(to);
      edges[slot] = edgeKey(from, to);
    }
  }
  return { cells, edges };
});

export function blockedRoutes(game: Game): Uint8Array {
  let blocked = routesByGame.get(game);
  if (!blocked) {
    blocked = new Uint8Array(EDGE_COUNT);
    for (const wall of game.walls) {
      for (const edge of wallEdges(wall)) blocked[edge] = 1;
    }
    routesByGame.set(game, blocked);
  }
  return blocked;
}

// Searches are synchronous. Each search reuses the queue and reconstructs a route
// before starting another, and candidate wall edges never change the shared index.
function findGoal(start: Cell, side: Side, blocked: Uint8Array, a = -1, b = -1): number {
  const initial = key(start);
  const goal = GOAL[side] * BOARD_SIZE;
  if (initial >= goal && initial < goal + BOARD_SIZE) {
    distances[initial] = 0;
    parents[initial] = -1;
    return initial;
  }

  const { cells, edges } = neighbors[side];
  distances.fill(-1);
  distances[initial] = 0;
  parents[initial] = -1;
  queue[0] = initial;
  let tail = 1;

  for (let head = 0; head < tail; head++) {
    const current = queue[head];
    const offset = current * STEP_COUNT;
    for (let slot = offset; slot < offset + STEP_COUNT; slot++) {
      const next = cells[slot];
      if (next === -1 || distances[next] !== -1) continue;
      const edge = edges[slot];
      if (blocked[edge] || edge === a || edge === b) continue;
      distances[next] = distances[current] + 1;
      parents[next] = current;
      if (next >= goal && next < goal + BOARD_SIZE) return next;
      queue[tail++] = next;
    }
  }
  return -1;
}

function readRoute(goal: number): Cell[] {
  const path: Cell[] = [];
  for (let cell = goal; cell !== -1; cell = parents[cell]) path.push(cellAt(cell));
  return path.reverse();
}

export function routeLength(start: Cell, side: Side, blocked: Uint8Array, a = -1, b = -1): number {
  const goal = findGoal(start, side, blocked, a, b);
  return goal === -1 ? Infinity : distances[goal];
}

/** Counts steps to the goal treating all walls as solid. Returns Infinity if no route exists. */
export function openRouteLength(game: Game, side: Side): number {
  return routeLength(game.players[side].at, side, blockedRoutes(game));
}

/** Counts the open routes for Ember and Tide, in that order. */
export function routeLengths(game: Game): [number, number] {
  return [openRouteLength(game, 0), openRouteLength(game, 1)];
}

/** Finds a shortest path including the pawn and its goal cell, ignoring the other pawn. */
export function shortestPath(game: Game, side: Side): Cell[] {
  return readRoute(findGoal(game.players[side].at, side, blockedRoutes(game)));
}

export function routeWithWall(game: Game, side: Side, wall: WallAnchor): { length: number; path: Cell[] } {
  const [a, b] = wallEdges(wall);
  const goal = findGoal(game.players[side].at, side, blockedRoutes(game), a, b);
  return { length: goal === -1 ? Infinity : distances[goal], path: readRoute(goal) };
}
