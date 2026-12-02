import { otherSide } from "./geometry.ts";
import { actionToText, textToAction } from "./notation.ts";
import { applyAction, createGame } from "./rules.ts";
import type { Action, Game, GameResult, RuleSet, Side } from "./types.ts";

/** Rules version written into newly recorded duels. */
export const RULES_VERSION = 1;

/** A portable record of the starting setup, accepted actions, and optional result. */
export type MatchRecord = Readonly<{
  rulesVersion: number;
  ruleSet: RuleSet["id"];
  first: Side;
  timeControl?: string;
  actions: readonly string[];
  result?: GameResult;
}>;

/** The actions returned by applyAction, in order, including any forced passes. */
export type MatchHistory = Omit<MatchRecord, "rulesVersion" | "actions"> & { actions: readonly Action[] };

/** Converts accepted actions to a portable match record. */
export function recordFrom(history: MatchHistory): MatchRecord {
  return { ...history, rulesVersion: RULES_VERSION, actions: history.actions.map(actionToText) };
}

/** Replays the record, returning the last validated position and an error for an invalid record. */
export function replay(record: MatchRecord): { game: Game; error?: string } {
  let game = createGame({ ruleSet: record.ruleSet, first: record.first });
  if (record.rulesVersion !== RULES_VERSION) {
    return { game, error: `Unsupported rules version ${record.rulesVersion}.` };
  }

  for (let index = 0; index < record.actions.length;) {
    const text = record.actions[index];
    if (text === "#resign" && index === record.actions.length - 1 && game.result === null) {
      if (record.result && record.result.reason !== "resign") {
        return { game, error: "Resignation does not match the recorded result." };
      }
      game = { ...game, result: record.result ?? { winner: otherSide(game.turn), reason: "resign" } };
      break;
    }
    const action = textToAction(text);
    if (!action) return { game, error: `Invalid action at turn ${index + 1}.` };
    const played = applyAction(game, action);
    if (!played.ok) return { game, error: `Turn ${index + 1} was refused (${played.reason}).` };
    for (const [offset, expected] of played.actions.entries()) {
      if (record.actions[index + offset] !== actionToText(expected)) {
        return { game, error: `Missing forced pass at turn ${index + offset + 1}.` };
      }
    }
    index += played.actions.length;
    game = played.game;
  }

  const result = record.result;
  if (result) {
    if (game.result === null && (result.reason === "timeout" || result.reason === "resign")) {
      game = { ...game, result };
    } else if (game.result?.winner !== result.winner || game.result.reason !== result.reason) {
      return { game, error: "The recorded result does not match the replay." };
    }
  }
  return { game };
}
