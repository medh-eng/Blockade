import { applyAction, cellName, createGame, openRouteLength, otherSide, recordFrom } from "@obelisk/engine";
import type {
  Action,
  Game,
  GameResult,
  MatchRecord,
  Refusal,
  RuleSet,
  Side,
  WallType,
} from "@obelisk/engine";
import { ChessClock, timeControls } from "./clock.ts";
import type { TimeControl } from "./clock.ts";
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
  timeControl?: TimeControl;
  flipBoard?: boolean;
  now?: () => number;
  onRecord?: (record: MatchRecord) => void;
};

export class LocalMatch implements MatchSource {
  private current: MatchState;
  private first: Side;
  private timer?: ChessClock;
  private activeSince: number | null = null;
  private elapsedMs = 0;
  private readonly actions: Action[] = [];
  private readonly timeControl: TimeControl;
  private readonly flipBoard: boolean;
  private readonly now: () => number;
  private readonly onRecord?: LocalOptions["onRecord"];
  private readonly listeners = new Set<() => void>();

  constructor({
    ruleSet,
    first = 0,
    game = createGame({ ruleSet, first }),
    feedback = "",
    timeControl = "untimed",
    flipBoard = false,
    now = () => performance.now(),
    onRecord,
  }: LocalOptions = {}) {
    this.first = first;
    this.timeControl = timeControl;
    this.flipBoard = flipBoard;
    this.now = now;
    this.onRecord = onRecord;
    this.timer = this.newClock();
    this.current = this.snapshot(game, feedback, null);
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

  private newClock() {
    if (this.timeControl === "untimed") return;
    return new ChessClock(timeControls[this.timeControl], (loser, deadline) => {
      const game = this.current.game;
      this.finish(
        { ...game, result: { winner: otherSide(loser), reason: "timeout" } },
        "",
        "defeat",
        deadline,
      );
    });
  }

  private snapshot(
    game: Game,
    feedback: string,
    cue: MatchCue | null,
    effects?: MatchState["effects"],
  ): MatchState {
    return {
      game,
      feedback,
      cue,
      effects,
      clock: this.timer?.state(),
      flipBoard: this.flipBoard,
      elapsedMs: this.elapsedMs,
    };
  }

  private stopElapsed(now: number) {
    if (this.activeSince === null) return;
    this.elapsedMs += Math.max(0, now - this.activeSince);
    this.activeSince = null;
  }

  setClockRunning(running: boolean) {
    const { game, feedback } = this.current;
    if (game.result || running === (this.activeSince !== null)) return;
    const now = this.now();
    if (running) {
      this.activeSince = now;
      this.timer?.resume(game.turn, now);
    } else {
      if (this.timer?.tick(now)) return;
      this.stopElapsed(now);
      this.timer?.pause(now);
    }
    if (this.timer) this.publish(this.snapshot(game, feedback, null));
  }

  tickClock() {
    if (!this.current.game.result) this.timer?.tick(this.now());
  }

  private finish(
    game: Game,
    feedback: string,
    cue: MatchCue | null,
    now: number,
    effects?: MatchState["effects"],
  ) {
    const result = game.result;
    if (!result || this.current.game.result) return;
    this.stopElapsed(now);
    this.timer?.pause(now);
    this.onRecord?.(
      recordFrom({
        ruleSet: game.ruleSet,
        first: this.first,
        timeControl: timeControls[this.timeControl].notation,
        actions: this.actions,
        result,
      }),
    );
    this.publish(this.snapshot(game, feedback, cue, effects));
  }

  submit(action: Action): boolean {
    const game = this.current.game;
    const now = this.now();
    if (game.result || this.timer?.tick(now)) return false;
    if (this.timer && this.activeSince === null) return false;
    const result = applyAction(game, action);
    if (!result.ok) {
      this.publish(this.snapshot(game, REFUSALS[result.reason], "invalid"));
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
    this.actions.push(...result.actions);
    this.timer?.completeTurn(game.turn, next.result ? null : next.turn, now);
    if (next.result) this.finish(next, feedback || description, cue, now, effects);
    else this.publish(this.snapshot(next, feedback || description, cue, effects));
    return true;
  }

  resign() {
    const game = this.current.game;
    const now = this.now();
    if (game.result || this.timer?.tick(now)) return;
    const result: GameResult = { winner: otherSide(game.turn), reason: "resign" };
    this.finish({ ...game, result }, "", "defeat", now);
  }

  rematch() {
    this.first = otherSide(this.first);
    this.actions.length = 0;
    this.elapsedMs = 0;
    const now = this.now();
    this.activeSince = now;
    this.timer = this.newClock();
    this.timer?.resume(this.first, now);
    const game = createGame({ first: this.first, ruleSet: this.current.game.ruleSet });
    this.publish(this.snapshot(game, "", null));
  }
}
