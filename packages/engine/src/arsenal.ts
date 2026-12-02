export const BOARD_SIZE = 9;
export const WALL_TYPES = ["stone", "phantom", "gate"] as const;

export type Side = 0 | 1;
export type WallType = (typeof WALL_TYPES)[number];
export type Axis = "horizontal" | "vertical";
export type Cell = Readonly<{ row: number; col: number }>;
export type WallAnchor = Readonly<Cell & { axis: Axis }>;
export type Wall = Readonly<
  WallAnchor & { owner: Side } & (
      { kind: "stone" } | { kind: "phantom"; enemyTurnsLeft: 1 | 2 } | { kind: "gate"; locked: boolean }
    )
>;
export type Player = Readonly<{
  at: Cell;
  stock: Readonly<Record<WallType, number>>;
}>;
export type Game = Readonly<{
  players: readonly [Player, Player];
  walls: readonly Wall[];
  turn: Side;
  turnsPlayed: number;
  winner: Side | null;
}>;
export type Action =
  Readonly<{ type: "move"; to: Cell }> | Readonly<{ type: "wall"; wall: WallAnchor; kind: WallType }>;
export type Refusal = "finished" | "move" | "bounds" | "stock" | "collision" | "route";
export type Result =
  { ok: true; game: Game; expired: number; gatesLocked: number } | { ok: false; reason: Refusal };

const GOAL = [0, BOARD_SIZE - 1] as const;
const DIRECTIONS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

export function otherSide(side: Side): Side {
  return side === 0 ? 1 : 0;
}

export function createGame(first: Side = 0): Game {
  return {
    players: [
      { at: { row: BOARD_SIZE - 1, col: 4 }, stock: { stone: 8, phantom: 1, gate: 1 } },
      { at: { row: 0, col: 4 }, stock: { stone: 8, phantom: 1, gate: 1 } },
    ],
    walls: [],
    turn: first,
    turnsPlayed: 0,
    winner: null,
  };
}

export function cellName(cell: Cell): string {
  return `${String.fromCharCode(65 + cell.col)}${BOARD_SIZE - cell.row}`;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

function inside(cell: Cell, size = BOARD_SIZE): boolean {
  return (
    Number.isInteger(cell.row) &&
    Number.isInteger(cell.col) &&
    cell.row >= 0 &&
    cell.col >= 0 &&
    cell.row < size &&
    cell.col < size
  );
}

function key(cell: Cell): number {
  return cell.row * BOARD_SIZE + cell.col;
}

function edgeKey(a: Cell, b: Cell): number {
  const first = key(a);
  const second = key(b);
  return Math.min(first, second) * 2 + Number(a.col === b.col);
}

function wallEdges({ row, col, axis }: WallAnchor): readonly [number, number] {
  const corner = { row, col };
  const right = { row, col: col + 1 };
  const bottom = { row: row + 1, col };
  const diagonal = { row: row + 1, col: col + 1 };
  return axis === "horizontal"
    ? [edgeKey(corner, bottom), edgeKey(right, diagonal)]
    : [edgeKey(corner, right), edgeKey(bottom, diagonal)];
}

function indexEdges(walls: readonly Wall[]): Map<number, Wall> {
  const edges = new Map<number, Wall>();
  for (const wall of walls) {
    const [a, b] = wallEdges(wall);
    edges.set(a, wall);
    edges.set(b, wall);
  }
  return edges;
}

const NEIGHBORS = Array.from({ length: BOARD_SIZE ** 2 }, (_, cell) => {
  const from = { row: Math.floor(cell / BOARD_SIZE), col: cell % BOARD_SIZE };
  return DIRECTIONS.flatMap(([dr, dc]) => {
    const to = { row: from.row + dr, col: from.col + dc };
    return inside(to) ? [{ to: key(to), edge: edgeKey(from, to) }] : [];
  });
});

function routeLength(start: Cell, side: Side, edges: ReadonlyMap<number, Wall>): number {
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

// Route safety treats every placed wall as solid. Neither expiration nor a gate charge is required to win.
export function openRouteLength(game: Game, side: Side): number {
  return routeLength(game.players[side].at, side, indexEdges(game.walls));
}

type Move = { to: Cell; usedGates: readonly Wall[] };

function moves(game: Game): Move[] {
  if (game.winner !== null) return [];
  const { turn } = game;
  const from = game.players[turn].at;
  const rival = game.players[otherSide(turn)].at;
  const edges = indexEdges(game.walls);
  const options: Move[] = [];

  function cross(a: Cell, b: Cell): Wall | null | false {
    if (!inside(b)) return false;
    const wall = edges.get(edgeKey(a, b));
    if (!wall || (wall.kind === "phantom" && wall.owner === turn)) return null;
    if (wall.kind === "gate" && !wall.locked && wall.owner === turn) return wall;
    return false;
  }

  function offer(to: Cell, ...crossings: (Wall | null)[]): boolean {
    if (!Number.isFinite(routeLength(to, turn, edges))) return false;
    options.push({ to, usedGates: crossings.filter((wall) => wall !== null) });
    return true;
  }

  for (const [dr, dc] of DIRECTIONS) {
    const next = { row: from.row + dr, col: from.col + dc };
    const first = cross(from, next);
    if (first === false) continue;
    if (!sameCell(next, rival)) {
      offer(next, first);
      continue;
    }

    const straight = { row: next.row + dr, col: next.col + dc };
    const second = cross(next, straight);
    if (second !== false && offer(straight, first, second)) continue;

    for (const sign of [-1, 1]) {
      const diagonal = { row: next.row + sign * dc, col: next.col + sign * dr };
      const around = cross(next, diagonal);
      if (around !== false) offer(diagonal, first, around);
    }
  }
  return options;
}

export function legalMoves(game: Game): Cell[] {
  return moves(game).map(({ to }) => to);
}

export function wallRefusal(game: Game, wall: WallAnchor, kind: WallType): Refusal | null {
  if (game.winner !== null) return "finished";
  if (!inside(wall, BOARD_SIZE - 1) || (wall.axis !== "horizontal" && wall.axis !== "vertical"))
    return "bounds";
  if (game.players[game.turn].stock[kind] <= 0) return "stock";

  const [edgeA, edgeB] = wallEdges(wall);
  const edges = indexEdges(game.walls);
  const crossesWall = game.walls.some((placed) => sameCell(placed, wall) && placed.axis !== wall.axis);
  if (edges.has(edgeA) || edges.has(edgeB) || crossesWall) return "collision";

  const blocker = { ...wall, owner: game.turn, kind: "stone" } as const;
  edges.set(edgeA, blocker);
  edges.set(edgeB, blocker);
  return game.players.every((player, side) => Number.isFinite(routeLength(player.at, side as Side, edges)))
    ? null
    : "route";
}

function makeWall(anchor: WallAnchor, owner: Side, kind: WallType): Wall {
  switch (kind) {
    case "stone":
      return { ...anchor, owner, kind };
    case "phantom":
      return { ...anchor, owner, kind, enemyTurnsLeft: 2 };
    case "gate":
      return { ...anchor, owner, kind, locked: false };
  }
}

export function applyAction(game: Game, action: Action): Result {
  if (game.winner !== null) return { ok: false, reason: "finished" };
  const turn = game.turn;
  const players: [Player, Player] = [...game.players];
  let walls = game.walls;
  let gatesLocked = 0;
  let winner: Side | null = null;

  if (action.type === "move") {
    const move = moves(game).find(({ to }) => sameCell(to, action.to));
    if (!move) return { ok: false, reason: "move" };
    players[turn] = { ...players[turn], at: { ...move.to } };
    gatesLocked = move.usedGates.length;
    if (gatesLocked) {
      walls = walls.map((wall) =>
        wall.kind === "gate" && move.usedGates.includes(wall) ? { ...wall, locked: true } : wall,
      );
    }
    if (move.to.row === GOAL[turn]) winner = turn;
  } else {
    const reason = wallRefusal(game, action.wall, action.kind);
    if (reason) return { ok: false, reason };
    const stock = players[turn].stock;
    players[turn] = { ...players[turn], stock: { ...stock, [action.kind]: stock[action.kind] - 1 } };
    walls = [...walls, makeWall(action.wall, turn, action.kind)];
  }

  let expired = 0;
  walls = walls.flatMap((wall): Wall[] => {
    if (wall.kind !== "phantom" || wall.owner === turn) return [wall];
    if (wall.enemyTurnsLeft === 2) return [{ ...wall, enemyTurnsLeft: 1 }];
    expired++;
    return [];
  });

  return {
    ok: true,
    game: { players, walls, turn: winner ?? otherSide(turn), turnsPlayed: game.turnsPlayed + 1, winner },
    expired,
    gatesLocked,
  };
}
