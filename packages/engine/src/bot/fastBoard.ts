import { BOARD_SIZE, GOAL, inside, key, otherSide } from "../geometry.ts";
import { positionSnapshot } from "../hash.ts";
import { WALL_TYPES } from "../types.ts";
import type {
  Action,
  Cell,
  Game,
  GameResult,
  Player,
  PositionSnapshot,
  RuleSet,
  Side,
  Wall,
  WallAnchor,
  WallType,
} from "../types.ts";
import {
  anchorIndex,
  ANCHORS,
  AROUND,
  cellAt,
  CELLS,
  EDGES,
  NEXT,
  ROW,
  STEP_EDGE,
  WALL_EDGE_A,
  WALL_EDGE_B,
} from "./fastGeometry.ts";
import { ZOBRIST } from "./fastHash.ts";
import { FastRoutes } from "./fastRoutes.ts";
import type { CachedRoute } from "./fastRoutes.ts";

const TAG = { stone: 1, phantom: 2, gate: 3 } as const;
const BYTE_VALUES = 24;
const STOCK_VALUES = 11;
const EMPTY_EDGE = -1;
const BLOCKED_EDGE = -2;
type Movespec = { to: number; first: number; second: number };
type RouteCache = [CachedRoute | null, CachedRoute | null];

type Undo = {
  pawns: readonly [number, number];
  stock: Uint8Array;
  changes: [number, number][];
  order: number[];
  routes: RouteCache;
  historyLength: number;
  hash: number;
  turn: Side;
  turnsPlayed: number;
  result: GameResult | null;
};

function encode(wall: Wall): number {
  const effect =
    wall.kind === "phantom" ? wall.enemyTurnsLeft : wall.kind === "gate" ? Number(wall.locked) : 0;
  return TAG[wall.kind] | (wall.owner << 2) | (effect << 3);
}

function decode(index: number, byte: number): Wall {
  const owner = ((byte >> 2) & 1) as Side;
  const anchor = ANCHORS[index];
  switch (byte & 3) {
    case TAG.phantom:
      return { ...anchor, kind: "phantom", owner, enemyTurnsLeft: (byte >> 3) as 1 | 2 };
    case TAG.gate:
      return { ...anchor, kind: "gate", owner, locked: Boolean(byte >> 3) };
    default:
      return { ...anchor, kind: "stone", owner };
  }
}

function stockIndex(side: Side, kind: WallType): number {
  return side * WALL_TYPES.length + TAG[kind] - 1;
}

/** Mutable board for search. Conversion preserves the reference engine's full match state. */
export class FastBoard {
  readonly ruleSet: RuleSet["id"];
  private readonly pawns = new Uint8Array(2);
  private readonly stock = new Uint8Array(6);
  private readonly walls = new Uint8Array(ANCHORS.length);
  private readonly edges = new Uint8Array(EDGES);
  private readonly search = new FastRoutes();
  private routes: RouteCache = [null, null];
  private order: number[] = [];
  private readonly history: PositionSnapshot[];
  private readonly counts = new Map<string, number>();
  private readonly undo: Undo[] = [];
  private actor: Side;
  private plies: number;
  private outcome: GameResult | null;
  private fingerprint = 0;

  private constructor(game: Game) {
    this.ruleSet = game.ruleSet;
    this.actor = game.turn;
    this.plies = game.turnsPlayed;
    this.outcome = game.result;
    this.history = [...game.positionHistory];
    for (const entry of this.history) this.counts.set(entry.key, (this.counts.get(entry.key) ?? 0) + 1);
    this.fingerprint = ZOBRIST.modes[this.ruleSet === "classic" ? 0 : 1] ^ ZOBRIST.turn[this.actor];
    for (const side of [0, 1] as const) {
      this.pawns[side] = key(game.players[side].at);
      this.fingerprint ^= ZOBRIST.pawns[side * CELLS + this.pawns[side]];
      for (const kind of WALL_TYPES) {
        const index = stockIndex(side, kind);
        this.stock[index] = game.players[side].stock[kind];
        this.fingerprint ^= ZOBRIST.stock[index * STOCK_VALUES + this.stock[index]];
      }
    }
    for (const wall of game.walls) {
      const id = anchorIndex(wall);
      this.order.push(id);
      this.setWall(id, encode(wall));
    }
  }

  /** Creates an independent search board from an immutable game. */
  static fromGame(game: Game): FastBoard {
    return new FastBoard(game);
  }

  get turn(): Side {
    return this.actor;
  }
  get result(): GameResult | null {
    return this.outcome;
  }
  /** Unsigned incremental Zobrist fingerprint for search lookups. */
  get hash(): number {
    return this.fingerprint >>> 0;
  }

  private assemble(positionHistory: readonly PositionSnapshot[]): Game {
    const player = (side: Side): Player => ({
      at: cellAt(this.pawns[side]),
      stock: {
        stone: this.stock[stockIndex(side, "stone")],
        phantom: this.stock[stockIndex(side, "phantom")],
        gate: this.stock[stockIndex(side, "gate")],
      },
    });
    return {
      ruleSet: this.ruleSet,
      players: [player(0), player(1)],
      walls: this.order.map((id) => decode(id, this.walls[id])),
      turn: this.actor,
      turnsPlayed: this.plies,
      result: this.outcome,
      positionHistory,
    };
  }

  /** Returns an independent immutable-engine snapshot, including repetition history. */
  toGame(): Game {
    return this.assemble([...this.history]);
  }

  private route(side: Side): CachedRoute {
    return this.routes[side] ?? (this.routes[side] = this.search.route(this.pawns[side], side, this.edges));
  }

  /** Counts steps to the goal without considering pawn occupancy or special privileges. */
  routeLength(side: Side): number {
    return this.route(side).length;
  }

  private cross(slot: number): number {
    if (NEXT[slot] < 0) return BLOCKED_EDGE;
    const id = this.edges[STEP_EDGE[slot]] - 1;
    if (id < 0) return EMPTY_EDGE;
    const value = this.walls[id];
    const kind = value & 3;
    return ((value >> 2) & 1) === this.actor &&
      (kind === TAG.phantom || (kind === TAG.gate && value >> 3 === 0))
      ? id
      : BLOCKED_EDGE;
  }

  private moveOptions(): Movespec[] {
    const from = this.pawns[this.actor];
    const rival = this.pawns[otherSide(this.actor)];
    const options: Movespec[] = [];
    const arsenal = this.ruleSet === "arsenal";
    const isolated = arsenal && !Number.isFinite(this.routeLength(this.actor));

    const offer = (to: number, first: number, second = EMPTY_EDGE) => {
      if (
        arsenal &&
        (isolated || first >= 0 || second >= 0) &&
        !this.search.reachable(to, this.actor, this.edges)
      )
        return false;
      options.push({ to, first, second });
      return true;
    };
    for (let direction = 0; direction < 4; direction++) {
      const firstSlot = from * 4 + direction;
      const first = this.cross(firstSlot);
      if (first === BLOCKED_EDGE) continue;
      const next = NEXT[firstSlot];
      if (next !== rival) {
        offer(next, first);
        continue;
      }
      const straight = rival * 4 + direction;
      const second = this.cross(straight);
      if (second !== BLOCKED_EDGE && offer(NEXT[straight], first, second)) continue;
      for (const around of AROUND[direction]) {
        const slot = rival * 4 + around;
        const flank = this.cross(slot);
        if (flank !== BLOCKED_EDGE) offer(NEXT[slot], first, flank);
      }
    }
    return options;
  }

  /** Lists the current player's destinations in reference-engine order. */
  legalMoves(): Cell[] {
    return this.outcome ? [] : this.moveOptions().map(({ to }) => cellAt(to));
  }

  private stocks(kind: WallType): boolean {
    return (this.ruleSet === "arsenal" || kind === "stone") && this.stock[stockIndex(this.actor, kind)] > 0;
  }

  private wallAllowed(index: number, ember: CachedRoute, tide: CachedRoute): boolean {
    const a = WALL_EDGE_A[index];
    const b = WALL_EDGE_B[index];
    if (this.edges[a] || this.edges[b] || this.walls[index ^ 1]) return false;
    return (
      Number.isFinite(ember.length) &&
      Number.isFinite(tide.length) &&
      ((!ember.uses[a] && !ember.uses[b]) || this.search.reachable(this.pawns[0], 0, this.edges, a, b)) &&
      ((!tide.uses[a] && !tide.uses[b]) || this.search.reachable(this.pawns[1], 1, this.edges, a, b))
    );
  }

  /** Lists legal placements for one wall kind, or for any kind still in stock. */
  legalWalls(kind = WALL_TYPES.find((type) => this.stocks(type))): WallAnchor[] {
    if (this.outcome || !kind || !this.stocks(kind)) return [];
    const ember = this.route(0);
    const tide = this.route(1);
    const legal: WallAnchor[] = [];
    for (let index = 0; index < ANCHORS.length; index++) {
      if (this.wallAllowed(index, ember, tide)) legal.push(ANCHORS[index]);
    }
    return legal;
  }

  private hasLegalAction(): boolean {
    if (this.moveOptions().length > 0) return true;
    if (!WALL_TYPES.some((kind) => this.stocks(kind))) return false;
    const ember = this.route(0);
    const tide = this.route(1);
    for (let index = 0; index < ANCHORS.length; index++) {
      if (this.wallAllowed(index, ember, tide)) return true;
    }
    return false;
  }

  private setWall(id: number, byte: number, undo?: Undo) {
    const old = this.walls[id];
    if (old === byte) return;
    undo?.changes.push([id, old]);
    this.walls[id] = byte;
    if (old) this.fingerprint ^= ZOBRIST.walls[id * BYTE_VALUES + old];
    if (byte) this.fingerprint ^= ZOBRIST.walls[id * BYTE_VALUES + byte];
    if (Boolean(old) === Boolean(byte)) return;
    const a = WALL_EDGE_A[id];
    const b = WALL_EDGE_B[id];
    this.edges[a] = this.edges[b] = byte ? id + 1 : 0;
    if (!byte) this.routes = [null, null];
    else {
      for (const side of [0, 1] as const) {
        const route = this.routes[side];
        if (route?.uses[a] || route?.uses[b]) this.routes[side] = null;
      }
    }
  }

  private setPawn(to: number) {
    const side = this.actor;
    const offset = side * CELLS;
    this.fingerprint ^= ZOBRIST.pawns[offset + this.pawns[side]] ^ ZOBRIST.pawns[offset + to];
    this.pawns[side] = to;
    this.routes[side] = null;
  }

  private useWall(kind: WallType, id: number, undo: Undo) {
    const index = stockIndex(this.actor, kind);
    const value = this.stock[index];
    this.fingerprint ^=
      ZOBRIST.stock[index * STOCK_VALUES + value] ^ ZOBRIST.stock[index * STOCK_VALUES + value - 1];
    this.stock[index] = value - 1;
    this.order.push(id);
    this.setWall(id, TAG[kind] | (this.actor << 2) | (kind === "phantom" ? 16 : 0), undo);
  }

  private finish(undo: Undo, reachedGoal = false) {
    for (let offset = this.order.length - 1; offset >= 0; offset--) {
      const index = this.order[offset];
      const byte = this.walls[index];
      if ((byte & 3) !== TAG.phantom || ((byte >> 2) & 1) === this.actor) continue;
      if (byte >> 3 === 1) {
        this.setWall(index, 0, undo);
        this.order.splice(offset, 1);
      } else {
        this.setWall(index, byte - 8, undo);
      }
    }

    this.plies++;
    if (reachedGoal) {
      this.outcome = { winner: this.actor, reason: "goal" };
    } else {
      this.fingerprint ^= ZOBRIST.turn[this.actor] ^ ZOBRIST.turn[otherSide(this.actor)];
      this.actor = otherSide(this.actor);
    }
    const snapshot = positionSnapshot(this.assemble([]));
    const count = (this.counts.get(snapshot.key) ?? 0) + 1;
    this.counts.set(snapshot.key, count);
    this.history.push(snapshot);
    if (count >= 3 && !this.outcome) this.outcome = { winner: null, reason: "repetition" };
  }

  /** Applies one legal action and any resulting forced passes. Illegal actions do not change the board. */
  make(action: Action): boolean {
    if (this.outcome) return false;
    let move: Movespec | undefined;
    let wall: number | undefined;
    if (action.type === "move") {
      if (!inside(action.to)) return false;
      const to = key(action.to);
      move = this.moveOptions().find((option) => option.to === to);
      if (!move) return false;
    } else if (action.type === "wall") {
      if (
        !inside(action.wall, BOARD_SIZE - 1) ||
        !["horizontal", "vertical"].includes(action.wall.axis) ||
        !this.stocks(action.kind)
      )
        return false;
      wall = anchorIndex(action.wall);
      if (!this.wallAllowed(wall, this.route(0), this.route(1))) return false;
    } else if (this.hasLegalAction()) {
      return false;
    }

    const undo: Undo = {
      pawns: [this.pawns[0], this.pawns[1]],
      stock: this.stock.slice(),
      changes: [],
      order: [...this.order],
      routes: [...this.routes],
      historyLength: this.history.length,
      hash: this.fingerprint,
      turn: this.actor,
      turnsPlayed: this.plies,
      result: this.outcome,
    };
    this.undo.push(undo);
    if (move) {
      this.setPawn(move.to);
      for (const id of [move.first, move.second]) {
        if (id >= 0 && (this.walls[id] & 3) === TAG.gate) this.setWall(id, this.walls[id] | 8, undo);
      }
    } else if (action.type === "wall" && wall !== undefined) {
      this.useWall(action.kind, wall, undo);
    }
    this.finish(undo, move !== undefined && ROW[move.to] === GOAL[this.actor]);
    while (!this.outcome && !this.hasLegalAction()) this.finish(undo);
    return true;
  }

  /** Undoes the last action, including automatic passes and temporary-wall effects. */
  unmake(): boolean {
    const undo = this.undo.pop();
    if (!undo) return false;
    while (this.history.length > undo.historyLength) {
      const entry = this.history.pop()!;
      const remaining = (this.counts.get(entry.key) ?? 1) - 1;
      if (remaining) this.counts.set(entry.key, remaining);
      else this.counts.delete(entry.key);
    }
    for (const [id, byte] of undo.changes.reverse()) this.setWall(id, byte);
    this.pawns.set(undo.pawns);
    this.stock.set(undo.stock);
    this.order = undo.order;
    this.routes = undo.routes;
    this.fingerprint = undo.hash;
    this.actor = undo.turn;
    this.plies = undo.turnsPlayed;
    this.outcome = undo.result;
    return true;
  }
}
