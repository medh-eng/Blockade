import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { legalMoves, RULE_SETS, WALL_TYPES } from "@obelisk/engine";
import type { Action, Game, Side } from "@obelisk/engine";
import { motion } from "../../board/motion";
import type { CSSProperties } from "react";
import { playCue } from "../../audio";
import { REFUSALS, RULE_NAMES, SIDE_NAMES, WALL_NAMES } from "./LocalMatch";
import type { MatchSource } from "./MatchSource";
import { useAppStore } from "../store";
import { useWallPlacement } from "./useWallPlacement";

const Board = lazy(() =>
  import("../../board/BoardCanvas").then(({ BoardCanvas }) => ({ default: BoardCanvas })),
);
type Sheet = "menu" | "rules" | "resign";

function PlayerBar({ side, game }: { side: Side; game: Game }) {
  const stock = game.players[side].stock;
  const count = WALL_TYPES.reduce((sum, kind) => sum + stock[kind], 0);
  const total = WALL_TYPES.reduce((sum, kind) => sum + RULE_SETS[game.ruleSet].stock[kind], 0);
  const active = game.result === null && game.turn === side;
  return (
    <section
      className={`duel-player side-${side}${active ? " active" : ""}`}
      data-side={side}
      aria-label={`${SIDE_NAMES[side]}, ${count} walls left${active ? ", active player" : ""}`}
    >
      <span className={`pawn-mark side-${side}`} aria-hidden="true" />
      <div className="duel-player-info">
        <strong>{SIDE_NAMES[side]}</strong>
        <span className="quiet">{side === 0 ? "North edge" : "South edge"}</span>
      </div>
      <div className="wall-pips" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} data-stock={index < count} />
        ))}
      </div>
      <strong className="duel-stock" aria-hidden="true">
        {count}
      </strong>
    </section>
  );
}

function DuelSheet({
  sheet,
  game,
  close,
  showRules,
  onHome,
  onResign,
  confirmPlacement,
  toggleConfirmPlacement,
}: {
  sheet: Sheet;
  game: Game;
  close: () => void;
  showRules: () => void;
  onHome: () => void;
  onResign: () => void;
  confirmPlacement: boolean;
  toggleConfirmPlacement: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const reducedMotion = useAppStore((state) => state.settings.reducedMotion);
  const batterySaver = useAppStore((state) => state.settings.batterySaver);
  const toggleReducedMotion = useAppStore((state) => state.toggleReducedMotion);
  const toggleBatterySaver = useAppStore((state) => state.toggleBatterySaver);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const title = sheet === "menu" ? "Match menu" : sheet === "rules" ? "How to play" : "Resign this duel?";
  return (
    <dialog
      className="duel-sheet"
      ref={ref}
      aria-labelledby="sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <h2 id="sheet-title">{title}</h2>
      {sheet === "menu" && (
        <>
          <label className="shell-button placement-setting">
            <input type="checkbox" checked={confirmPlacement} onChange={toggleConfirmPlacement} />
            Confirm dragged walls
          </label>
          <label className="shell-button placement-setting">
            <input type="checkbox" checked={reducedMotion} onChange={toggleReducedMotion} />
            Reduce motion
          </label>
          <label className="shell-button placement-setting">
            <input type="checkbox" checked={batterySaver} onChange={toggleBatterySaver} />
            Battery saver
          </label>
          <button className="shell-button" type="button" onClick={showRules}>
            How to play
          </button>
          <button className="shell-button" type="button" onClick={onHome}>
            Home
          </button>
        </>
      )}
      {sheet === "rules" && (
        <ul>
          <li>Move once or place a wall each turn. Ember races north and Tide races south.</li>
          <li>
            Move orthogonally. Jump past an adjacent rival, or step around them when the jump is blocked.
          </li>
          <li>Both players must always have a route to their goal.</li>
          {game.ruleSet === "arsenal" && (
            <li>
              Your Phantom fades after two rival turns. You can cross your Phase Gate once before it locks.
            </li>
          )}
        </ul>
      )}
      {sheet === "resign" && (
        <>
          <p>{SIDE_NAMES[game.turn]} will resign and the other player will win.</p>
          <button className="shell-button" type="button" onClick={onResign}>
            Confirm resignation
          </button>
        </>
      )}
      <button className="shell-button" type="button" autoFocus onClick={close}>
        {sheet === "rules" ? "Close" : "Keep playing"}
      </button>
    </dialog>
  );
}

export function MatchScreen({
  source,
  sound,
  scenario,
  onHome,
}: {
  source: MatchSource;
  sound: boolean;
  scenario: boolean;
  onHome: () => void;
}) {
  const snapshot = useSyncExternalStore(source.subscribe, source.state, source.state);
  const { game, feedback, cue } = snapshot;
  const reducedMotion = useAppStore((state) => state.settings.reducedMotion);
  const batterySaver = useAppStore((state) => state.settings.batterySaver);
  const confirmPlacement = useAppStore((state) => state.settings.confirmPlacement);
  const toggleConfirmPlacement = useAppStore((state) => state.toggleConfirmPlacement);
  const placement = useWallPlacement(game, confirmPlacement, reducedMotion || scenario, (wall, kind) =>
    submit({ type: "wall", wall, kind }),
  );
  const { selected, axis } = placement;
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const { result, ruleSet, turn } = game;
  const kinds = WALL_TYPES.filter((kind) => RULE_SETS[ruleSet].stock[kind] > 0);
  const stock = game.players[turn].stock;
  const status = result
    ? result.winner === null
      ? "Draw"
      : `${SIDE_NAMES[result.winner]} wins`
    : `${SIDE_NAMES[turn]} to move`;
  const explanation =
    result?.reason === "repetition"
      ? "The same position occurred three times."
      : result?.reason === "resign"
        ? "The other player resigned."
        : result?.reason === "goal"
          ? "Reached the opposite edge."
          : "";

  function submit(action: Action) {
    if (result || sheet) return;
    if (source.submit(action)) placement.clear();
    const cue = source.state().cue;
    if (sound && !scenario && cue) playCue(cue);
  }

  function rematch() {
    placement.clear();
    source.rematch();
  }

  const boardHelp = selected
    ? `Tap a groove twice to place a ${axis} wall. Keyboard arrows to aim, Enter twice to place, R to rotate, Escape to cancel.`
    : "Tap a marked cell to move. Keyboard arrows to aim and Enter to move.";

  return (
    <main
      className="duel"
      data-screen="match"
      data-motion={scenario ? "off" : undefined}
      data-reduced-motion={reducedMotion}
      style={
        {
          "--motion-turn": `${motion.turnMs}ms`,
          "--motion-snap": `${motion.snapMs}ms`,
          "--motion-result": `${motion.resultMs}ms`,
          "--motion-result-delay": `${motion.winMs - motion.resultMs}ms`,
          "--motion-turn-reduced": `${motion.turnMs * motion.reducedFactor}ms`,
          "--motion-snap-reduced": `${motion.snapMs * motion.reducedFactor}ms`,
          "--motion-result-reduced": `${motion.resultMs * motion.reducedFactor}ms`,
          "--motion-result-delay-reduced": `${(motion.winMs - motion.resultMs) * motion.reducedFactor}ms`,
        } as CSSProperties
      }
      aria-label={`${RULE_NAMES[ruleSet]} duel`}
    >
      <header className="duel-heading">
        <span className="brand-symbol" aria-hidden="true" />
        <h1>{RULE_NAMES[ruleSet]} duel</h1>
        <span className="quiet">Pass &amp; Play</span>
      </header>
      <PlayerBar side={1} game={game} />
      <div className={`duel-status side-${turn}`} role="status" aria-atomic="true">
        <strong>{status}</strong>
        {!result && feedback && <span className="quiet">{feedback}</span>}
      </div>
      <div className="duel-board" ref={placement.board}>
        <Suspense
          fallback={
            <div className="board-viewport">
              <p className="board-placeholder">Preparing the board…</p>
            </div>
          }
        >
          <Board
            game={game}
            steps={legalMoves(game)}
            selected={selected}
            axis={axis}
            onMove={(to) => submit({ type: "move", to })}
            pendingWall={placement.placement?.wall}
            reducedMotion={reducedMotion}
            batterySaver={batterySaver}
            invalidSignal={placement.invalidSignal ?? (cue === "invalid" ? snapshot : null)}
            onWall={placement.tap}
            onRotate={placement.rotate}
            onCancel={placement.clear}
          />
        </Suspense>
        {placement.refusal && (
          <p className="placement-toast" role="alert">
            {REFUSALS[placement.refusal]}
          </p>
        )}
        {placement.placement?.explicit && (
          <div className="placement-confirm">
            <button
              className="shell-button"
              type="button"
              aria-label="Confirm wall placement"
              onClick={placement.confirm}
            >
              ✓
            </button>
            <button
              className="shell-button"
              type="button"
              aria-label="Cancel wall placement"
              onClick={placement.clear}
            >
              ✕
            </button>
          </div>
        )}
        <span className="placement-ghost invalid" aria-hidden="true" ref={placement.returning} />
        {placement.ghost && (
          <span
            className={`placement-ghost side-${turn} ${placement.ghost.legal ? "snapped" : "invalid"}`}
            key={
              placement.ghost.legal
                ? `${placement.ghost.x}:${placement.ghost.y}:${placement.ghost.axis}`
                : "free"
            }
            aria-hidden="true"
            data-drag-ghost={placement.ghost.legal ? "snapped" : "invalid"}
            style={{
              left: placement.ghost.x,
              top: placement.ghost.y,
              width: placement.ghost.length,
              height: placement.ghost.thickness,
              rotate: placement.ghost.axis === "horizontal" ? undefined : "90deg",
            }}
          />
        )}
      </div>
      <PlayerBar side={0} game={game} />
      {result ? (
        <section
          className="duel-tray duel-result"
          data-goal={result.reason === "goal"}
          aria-label="Match result"
        >
          <p>{explanation}</p>
          <button type="button" className="shell-button shell-primary" onClick={rematch}>
            Rematch
          </button>
        </section>
      ) : (
        <section className={`duel-tray side-${turn}`} aria-label="Wall tray">
          {kinds.map((kind) => (
            <button
              className="shell-button tray-button"
              aria-pressed={selected === kind}
              disabled={stock[kind] === 0}
              type="button"
              key={kind}
              {...placement.tray(kind)}
            >
              <span className={`wall-icon ${kind}`} aria-hidden="true">
                <i />
                <i />
              </span>
              <span>{WALL_NAMES[kind]}</span>
              <strong aria-label={`${stock[kind]} left`}>{stock[kind]}</strong>
            </button>
          ))}
        </section>
      )}
      <nav className="duel-actions" aria-label="Match controls">
        <button
          className="shell-button"
          type="button"
          disabled={!selected || Boolean(result)}
          onClick={placement.rotate}
        >
          Rotate{selected ? ` · ${axis === "horizontal" ? "H" : "V"}` : ""}
        </button>
        <button className="shell-button" type="button" onClick={() => setSheet("menu")}>
          Menu
        </button>
        <button
          className="shell-button"
          type="button"
          disabled={Boolean(result)}
          onClick={() => setSheet("resign")}
        >
          Resign
        </button>
      </nav>
      <span className="sr-only" id="board-help">
        {boardHelp}
      </span>
      {sheet && (
        <DuelSheet
          sheet={sheet}
          game={game}
          close={() => setSheet(null)}
          showRules={() => setSheet("rules")}
          onHome={onHome}
          confirmPlacement={confirmPlacement}
          toggleConfirmPlacement={toggleConfirmPlacement}
          onResign={() => {
            placement.clear();
            source.resign();
            setSheet(null);
          }}
        />
      )}
    </main>
  );
}
