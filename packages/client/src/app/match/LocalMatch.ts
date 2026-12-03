import { applyAction, cellName, createGame, openRouteLength, otherSide } from "@obelisk/engine";
import type { Action, Game, Refusal, RuleSet, Side, WallType } from "@obelisk/engine";
import type { MatchCue, MatchSource, MatchState } from "./MatchSource.ts";

export const SIDE_NAMES = ["Ember", "Tide"] as const;
export const RULE_NAMES = { classic: "Classic", arsenal: "Arsenal" } as const;
export const WALL_NAMES: Record<WallType, string> = {
  stone: "Stone",
  phantom: "Phantom",
  gate: "Phase Gate",
};

export const REFUSALS: Record<Refusal, string> = {
  move: "Choose a marked cell.",
  bounds: "Place the wall inside the board.",
  stock: "That wall type is spent.",
  collision: "Walls cannot overlap or cross.",
  route: "Both players need an open route.",
  pass: "A turn only passes when there are no legal actions.",
  finished: "Start a rematch to play again.",
};

type LocalOptions = {
  ruleSet?: RuleSet["id"];
  first?: Side;
  game?: Game;
  feedback?: string;
};

export class LocalMatch implements MatchSource {
  private current: MatchState;
  private first: Side;
  private readonly listeners = new Set<() => void>();

  constructor({
    ruleSet,
    first = 0,
    game = createGame({ ruleSet, first }),
    feedback = "",
  }: LocalOptions = {}) {
    this.first = first;
    this.current = { game, feedback, cue: null };
  }

  state = () => this.current;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private publish(state: MatchState) {
    this.current = state;
    for (const listener of this.listeners) listener();
  }

  submit(action: Action): boolean {
    const game = this.current.game;
    if (game.result) return false;
    const result = applyAction(game, action);
    if (!result.ok) {
      this.publish({ game, feedback: REFUSALS[result.reason], cue: "invalid" });
      return false;
    }

    const next = result.game;
    const rival = otherSide(game.turn);
    const detour = action.type === "wall" ? openRouteLength(next, rival) - openRouteLength(game, rival) : 0;
    const description =
      action.type === "move"
        ? `Moved to ${cellName(action.to)}.`
        : action.type === "wall"
          ? `${WALL_NAMES[action.kind]} placed.`
          : "Forced pass.";
    const feedback = [
      detour >= 4 ? `+${detour} steps for ${SIDE_NAMES[rival]}.` : "",
      result.gatesLocked ? "Phase Gate locked." : "",
      result.expired ? "Phantom wall faded." : "",
      result.actions.length > 1 ? "A player had no legal action and passed." : "",
    ]
      .filter(Boolean)
      .join(" ");
    const from = game.players[game.turn].at;
    const jumped =
      action.type === "move" && Math.abs(from.row - action.to.row) + Math.abs(from.col - action.to.col) > 1;
    const effects: NonNullable<MatchState["effects"]>[number][] = [];
    if (result.gatesLocked) effects.push("gateLock");
    if (result.expired) effects.push("phantomExpire");
    const cue: MatchCue | null =
      next.result?.reason === "goal"
        ? "victory"
        : detour >= 4
          ? "detour"
          : action.type === "wall"
            ? "wallDrop"
            : action.type === "move"
              ? jumped
                ? "jump"
                : "step"
              : null;
    this.publish({ game: next, feedback: feedback || description, cue, effects });
    return true;
  }

  resign() {
    const game = this.current.game;
    if (game.result) return;
    this.publish({
      game: { ...game, result: { winner: otherSide(game.turn), reason: "resign" } },
      feedback: "",
      cue: "defeat",
    });
  }

  rematch() {
    this.first = otherSide(this.first);
    const game = createGame({ first: this.first, ruleSet: this.current.game.ruleSet });
    this.publish({ game, feedback: "", cue: null });
  }
}
