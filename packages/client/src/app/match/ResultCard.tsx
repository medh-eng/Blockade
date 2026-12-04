import { RULE_SETS, WALL_TYPES } from "@obelisk/engine";
import type { Game, GameResult, Side } from "@obelisk/engine";
import { formatSeconds, SECOND } from "./clock";
import { SIDE_NAMES } from "./LocalMatch";

const explanations: Record<GameResult["reason"], string> = {
  goal: "Reached the opposite edge.",
  timeout: "The other player ran out of time.",
  resign: "The other player resigned.",
  repetition: "The same position occurred three times.",
};

function usedWalls(game: Game, side: Side) {
  return WALL_TYPES.reduce(
    (count, kind) => count + RULE_SETS[game.ruleSet].stock[kind] - game.players[side].stock[kind],
    0,
  );
}

export function ResultCard({
  game,
  result,
  elapsedMs,
  onRematch,
  onHome,
}: {
  game: Game;
  result: GameResult;
  elapsedMs: number;
  onRematch: () => void;
  onHome: () => void;
}) {
  return (
    <section className="duel-result" aria-label="Match result">
      <div className="result-heading" role="status" aria-atomic="true">
        <strong>{result.winner === null ? "Draw" : `${SIDE_NAMES[result.winner]} wins`}</strong>
        <span>{explanations[result.reason]}</span>
      </div>
      <p className="result-stats">
        {formatSeconds(Math.floor(elapsedMs / SECOND))} · {game.turnsPlayed}{" "}
        {game.turnsPlayed === 1 ? "turn" : "turns"} · Walls used Ember {usedWalls(game, 0)}, Tide{" "}
        {usedWalls(game, 1)}
      </p>
      <div className="result-actions">
        <button type="button" className="shell-button shell-primary" onClick={onRematch}>
          Rematch
        </button>
        <button type="button" className="shell-button" disabled>
          Review
        </button>
        <button type="button" className="shell-button" onClick={onHome}>
          Home
        </button>
      </div>
    </section>
  );
}
