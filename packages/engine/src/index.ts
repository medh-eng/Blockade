export { BOARD_SIZE, cellName, otherSide, sameCell } from "./geometry.ts";
export { openRouteLength, routeLengths, shortestPath } from "./paths.ts";
export { applyAction, createGame, legalMoves } from "./rules.ts";
export { RULE_SETS } from "./ruleSets.ts";
export { legalWalls, previewWall, wallRefusal } from "./walls.ts";
export type { WallPreview } from "./walls.ts";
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

export { FastBoard } from "./bot/fastBoard.ts";
