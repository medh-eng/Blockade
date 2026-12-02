import type { Side } from "../types.ts";
import { GOAL } from "../geometry.ts";
import { CELLS, EDGES, NEXT, ROW, STEP_EDGE } from "./fastGeometry.ts";

export type CachedRoute = Readonly<{ length: number; uses: Uint8Array }>;

export class FastRoutes {
  private readonly queue = new Uint8Array(CELLS);
  private readonly level = new Int8Array(CELLS);
  private readonly parentEdge = new Uint8Array(CELLS);
  private readonly parent = new Uint8Array(CELLS);
  private readonly visited = new Uint32Array(CELLS);
  private visit = 0;

  private search(start: number, side: Side, blocked: Uint8Array): number {
    const aim = GOAL[side];
    this.level.fill(-1);
    this.level[start] = 0;
    this.queue[0] = start;
    if (ROW[start] === aim) return start;
    let length = 1;
    for (let head = 0; head < length; head++) {
      const from = this.queue[head];
      const nextLevel = this.level[from] + 1;
      const startSlot = from * 4;
      for (let slot = startSlot; slot < startSlot + 4; slot++) {
        const to = NEXT[slot];
        if (to < 0 || this.level[to] >= 0) continue;
        const edge = STEP_EDGE[slot];
        if (blocked[edge]) continue;
        this.level[to] = nextLevel;
        this.parent[to] = from;
        this.parentEdge[to] = edge;
        if (ROW[to] === aim) return to;
        this.queue[length++] = to;
      }
    }
    return -1;
  }

  reachable(start: number, side: Side, blocked: Uint8Array, a = -1, b = -1): boolean {
    const aim = GOAL[side];
    const order = side === 0 ? NORTH_FIRST : SOUTH_FIRST;
    if (++this.visit > 0xffffffff) {
      this.visited.fill(0);
      this.visit = 1;
    }
    const stamp = this.visit;
    this.queue[0] = start;
    this.visited[start] = stamp;
    let length = 1;
    while (length > 0) {
      const from = this.queue[--length];
      if (ROW[from] === aim) return true;
      const offset = from * 4;
      for (let index = 0; index < 4; index++) {
        const slot = offset + order[index];
        const to = NEXT[slot];
        if (to < 0 || this.visited[to] === stamp) continue;
        const edge = STEP_EDGE[slot];
        if (blocked[edge] || edge === a || edge === b) continue;
        this.visited[to] = stamp;
        this.queue[length++] = to;
      }
    }
    return false;
  }

  route(start: number, side: Side, blocked: Uint8Array): CachedRoute {
    const goal = this.search(start, side, blocked);
    const uses = new Uint8Array(EDGES);
    if (goal === -1) return { length: Infinity, uses };
    for (let cell = goal; cell !== start; cell = this.parent[cell]) uses[this.parentEdge[cell]] = 1;
    return { length: this.level[goal], uses };
  }
}

// Reachability alone can favor forward exploration without computing distances.
// The stack reads the priorities in reverse, leaving forward as the next cell.
const NORTH_FIRST = [1, 3, 2, 0];
const SOUTH_FIRST = [0, 3, 2, 1];
