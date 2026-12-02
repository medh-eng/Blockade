import { BOARD_SIZE, GOAL, indexEdges, key, NEIGHBORS } from "./geometry.ts";
import type { Cell, Game, Side, Wall } from "./types.ts";

export function routeLength(start: Cell, side: Side, edges: ReadonlyMap<number, Wall>): number {
  const distance = new Int8Array(BOARD_SIZE ** 2).fill(-1);
  const queue = [key(start)];
  distance[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head];
    if (Math.floor(at / BOARD_SIZE) === GOAL[side]) return distance[at];
    for (const neighbor of NEIGHBORS[at]) {
      if (distance[neighbor.to] !== -1 || edges.has(neighbor.edge)) continue;
      distance[neighbor.to] = distance[at] + 1;
      queue.push(neighbor.to);
    }
  }
  return Infinity;
}

/** Counts steps to the goal treating all walls as solid. Returns Infinity if no route exists. */
export function openRouteLength(game: Game, side: Side): number {
  return routeLength(game.players[side].at, side, indexEdges(game.walls));
}
