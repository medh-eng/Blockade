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
/** An immutable position and turn counter for a duel. */
export type Game = Readonly<{
  ruleSet: RuleSet["id"];
  players: readonly [Player, Player];
  walls: readonly Wall[];
  turn: Side;
  turnsPlayed: number;
  winner: Side | null;
}>;
/** A pawn movement or a wall placement. */
export type Action =
  Readonly<{ type: "move"; to: Cell }> | Readonly<{ type: "wall"; wall: WallAnchor; kind: WallType }>;
/** The first rule that refused an action. */
export type Refusal = "finished" | "move" | "bounds" | "stock" | "collision" | "route";
/** The next position and wall effects, or the reason the action was refused. */
export type Result =
  { ok: true; game: Game; expired: number; gatesLocked: number } | { ok: false; reason: Refusal };
