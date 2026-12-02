/** Wall kinds supported by the duel engine, in tray order. */
export const WALL_TYPES = ["stone", "phantom", "gate"] as const;

/** The two players: Ember (0) and Tide (1). */
export type Side = 0 | 1;
/** The kind of wall placed on a turn. */
export type WallType = (typeof WALL_TYPES)[number];

/** The supported two-player inventories and their starting wall counts. */
export type RuleSet = Readonly<{ id: "classic" | "arsenal"; stock: Readonly<Record<WallType, number>> }>;
/** The direction of a wall along the board grooves. */
export type Axis = "horizontal" | "vertical";
/** A zero-based cell with row zero at the north edge. */
export type Cell = Readonly<{ row: number; col: number }>;
/** The north-west cell of the two-by-two area around a wall’s midpoint. */
export type WallAnchor = Readonly<Cell & { axis: Axis }>;
/** A placed wall with its owner and any remaining special effect. */
export type Wall = Readonly<
  WallAnchor & { owner: Side } & (
      { kind: "stone" } | { kind: "phantom"; enemyTurnsLeft: 1 | 2 } | { kind: "gate"; locked: boolean }
    )
>;
/** One pawn and its remaining walls by type. */
export type Player = Readonly<{
  at: Cell;
  stock: Readonly<Record<WallType, number>>;
}>;
/** A result produced by the engine or supplied by the match layer. */
export type GameResult = Readonly<
  { winner: Side; reason: "goal" | "timeout" | "resign" } | { winner: null; reason: "repetition" }
>;

/** A position fingerprint with its full key to disambiguate 32-bit hash collisions. */
export type PositionSnapshot = Readonly<{ hash: number; key: string }>;

/** An immutable position and turn counter for a duel. */
export type Game = Readonly<{
  ruleSet: RuleSet["id"];
  players: readonly [Player, Player];
  walls: readonly Wall[];
  turn: Side;
  turnsPlayed: number;
  result: GameResult | null;
  positionHistory: readonly PositionSnapshot[];
}>;
/** A pawn movement, wall placement, or forced pass. */
export type Action = Readonly<
  { type: "move"; to: Cell } | { type: "wall"; wall: WallAnchor; kind: WallType } | { type: "pass" }
>;
/** The first rule that refused an action. */
export type Refusal = "finished" | "move" | "bounds" | "stock" | "collision" | "route" | "pass";
/** The next position and all applied actions (including automatic passes), or the refusal. */
export type Result =
  | { ok: true; game: Game; expired: number; gatesLocked: number; actions: readonly Action[] }
  | { ok: false; reason: Refusal };
