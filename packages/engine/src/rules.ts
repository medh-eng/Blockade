import {
  BOARD_SIZE,
  DIRECTIONS,
  edgeKey,
  GOAL,
  indexEdges,
  inside,
  otherSide,
  sameCell,
  wallEdges,
} from "./geometry.ts";
import { routeLength } from "./paths.ts";
import type {
  Action,
  Cell,
  Game,
  Player,
  Refusal,
  Result,
  RuleSet,
  Side,
  Wall,
  WallAnchor,
  WallType,
} from "./types.ts";

/** The starting inventories for Classic and Arsenal duels. */
export const RULE_SETS: Readonly<Record<RuleSet["id"], RuleSet>> = {
  classic: { id: "classic", stock: { stone: 10, phantom: 0, gate: 0 } },
  arsenal: { id: "arsenal", stock: { stone: 8, phantom: 1, gate: 1 } },
};

type GameOptions = { ruleSet?: RuleSet["id"]; first?: Side };

/** Creates a fresh duel, defaulting to Classic rules and an Ember first turn. */
export function createGame({ ruleSet = "classic", first = 0 }: GameOptions = {}): Game {
  const stock = RULE_SETS[ruleSet].stock;
  return {
    ruleSet,
    players: [
      { at: { row: BOARD_SIZE - 1, col: 4 }, stock: { ...stock } },
      { at: { row: 0, col: 4 }, stock: { ...stock } },
    ],
    walls: [],
    turn: first,
    turnsPlayed: 0,
    winner: null,
  };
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
    if (game.ruleSet === "arsenal" && !Number.isFinite(routeLength(to, turn, edges))) return false;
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

/** Lists the legal destinations for the side to move. */
export function legalMoves(game: Game): Cell[] {
  return moves(game).map(({ to }) => to);
}

/** Returns the first wall-placement refusal, or null when placement is legal. */
export function wallRefusal(game: Game, wall: WallAnchor, kind: WallType): Refusal | null {
  if (game.winner !== null) return "finished";
  if (!inside(wall, BOARD_SIZE - 1) || (wall.axis !== "horizontal" && wall.axis !== "vertical"))
    return "bounds";
  if (RULE_SETS[game.ruleSet].stock[kind] === 0 || game.players[game.turn].stock[kind] <= 0) return "stock";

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

/** Validates a turn and returns its next position without mutating the original. */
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
    game: {
      ...game,
      players,
      walls,
      turn: winner ?? otherSide(turn),
      turnsPlayed: game.turnsPlayed + 1,
      winner,
    },
    expired,
    gatesLocked,
  };
}
