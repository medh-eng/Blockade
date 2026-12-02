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
export { positionSnapshot } from "./hash.ts";
export { actionToText, cellToText, textToAction, textToCell } from "./notation.ts";
export { recordFrom, replay, RULES_VERSION } from "./records.ts";
export type { MatchHistory, MatchRecord } from "./records.ts";
export { hasLegalAction } from "./rules.ts";
export type { GameResult, PositionSnapshot } from "./types.ts";
