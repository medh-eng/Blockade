export { BOARD_SIZE, cellName, otherSide, sameCell } from "./geometry.ts";
export { openRouteLength } from "./paths.ts";
export { applyAction, createGame, legalMoves, RULE_SETS, wallRefusal } from "./rules.ts";
export { WALL_TYPES } from "./types.ts";
export type {
  Action,
  Axis,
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
