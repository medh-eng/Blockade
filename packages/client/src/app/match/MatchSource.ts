import type { Action, Game } from "@obelisk/engine";

export type MatchCue = "step" | "wall" | "detour" | "invalid" | "victory";
export type MatchState = Readonly<{ game: Game; feedback: string; cue: MatchCue | null }>;

/** The interface shared by local, remote, bot, and replay matches. */
export interface MatchSource {
  state(): MatchState;
  subscribe(listener: () => void): () => void;
  submit(action: Action): boolean;
  resign(): void;
  rematch(): void;
}
