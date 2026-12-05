import type { ClockState } from "./clock.ts";
import type { Action, Game } from "@obelisk/engine";

export type MatchCue =
  "step" | "jump" | "wallDrop" | "detour" | "invalid" | "victory" | "defeat" | "turnReady" | "clockLow";
export type MatchState = Readonly<{
  game: Game;
  feedback: string;
  cue: MatchCue | null;
  clock?: ClockState;
  flipBoard?: boolean;
  elapsedMs?: number;
  effects?: readonly ("phantomExpire" | "gateLock")[];
}>;

/** The interface shared by local, remote, bot, and replay matches. */
export interface MatchSource {
  state(): MatchState;
  subscribe(listener: () => void): () => void;
  submit(action: Action): boolean;
  resign(): void;
  rematch(): void;
  setClockRunning?(running: boolean): void;
  tickClock?(): void;
}
