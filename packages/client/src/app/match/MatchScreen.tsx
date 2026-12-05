import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { legalMoves, RULE_SETS, WALL_TYPES } from "@obelisk/engine";
import type { Action, Game, Side } from "@obelisk/engine";
import { orientPoint } from "../../board/geometry";
import { groovePoint } from "../../board/snap";
import { pathDelta, readRace } from "../../board/pathSight";
import { RaceMeter } from "./RaceMeter";
import { playMatchHaptic } from "../../haptics";
import { audio } from "../../audio";
import { REFUSALS, RULE_NAMES, SIDE_NAMES, WALL_NAMES } from "./LocalMatch";
import type { MatchSource } from "./MatchSource";
import { useAppStore } from "../store";
import { useAndroidBack } from "../androidShell";
import { useMatchWakeLock } from "./useMatchWakeLock";
import { ThemePicker } from "../../theme/ThemePicker";
import { ClockDisplay } from "./ClockDisplay";
import type { ClockState } from "./clock";
import { ResultCard } from "./ResultCard";
import { useMatchClock } from "./useMatchClock";
import { useWallPlacement } from "./useWallPlacement";

const Board = lazy(() =>
  import("../../board/BoardCanvas").then(({ BoardCanvas }) => ({ default: BoardCanvas })),
);
type Sheet = "menu" | "rules" | "resign" | "leave";

const sheetTitles: Record<Sheet, string> = {
  menu: "Match menu",
  rules: "How to play",
  resign: "Resign this duel?",
  leave: "Leave match?",
};

function PlayerBar({ side, game, clock }: { side: Side; game: Game; clock?: ClockState }) {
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
      {clock && <ClockDisplay side={side} clock={clock} />}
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
  onSettings,
  onResign,
  confirmPlacement,
  toggleConfirmPlacement,
}: {
  sheet: Sheet;
  game: Game;
  close: () => void;
  showRules: () => void;
  onHome: () => void;
  onSettings: () => void;
  onResign: () => void;
  confirmPlacement: boolean;
  toggleConfirmPlacement: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const pathSight = useAppStore((state) => state.settings.pathSight);
  const setSetting = useAppStore((state) => state.setSetting);
  useEffect(() => {
    ref.current?.showModal();
    cancelButton.current?.focus();
  }, []);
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
      <h2 id="sheet-title">{sheetTitles[sheet]}</h2>
      {sheet === "menu" && (
        <>
          <ThemePicker />
          <label className="shell-button placement-setting">
            <input type="checkbox" checked={confirmPlacement} onChange={toggleConfirmPlacement} />
            Confirm dragged walls
          </label>
          <label className="shell-button placement-setting">
            <input type="checkbox" checked={pathSight} onChange={() => setSetting("pathSight", !pathSight)} />
            Path Sight
          </label>
          <button className="shell-button" type="button" onClick={onSettings}>
            Settings
          </button>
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
      {sheet === "leave" && (
        <button className="shell-button" type="button" onClick={onHome}>
          Leave match
        </button>
      )}
      <button className="shell-button" type="button" ref={cancelButton} onClick={close}>
        {sheet === "rules" ? "Close" : "Keep playing"}
      </button>
    </dialog>
  );
}

export function MatchScreen({
  source,
  scenario,
  onHome,
  onSettings,
}: {
  source: MatchSource;
  scenario: boolean;
  onHome: () => void;
  onSettings: () => void;
}) {
  const { game, feedback, clock, flipBoard, elapsedMs } = useSyncExternalStore(
    source.subscribe,
    source.state,
    source.state,
  );
  useMatchClock(source, Boolean(clock && !game.result));
  useEffect(() => {
    if (scenario) return;
    return source.subscribe(() => {
      const { cue, effects } = source.state();
      if (cue) {
        audio.play(cue);
        playMatchHaptic(cue);
      }
      for (const effect of effects ?? []) audio.play(effect);
    });
  }, [source, scenario]);
  const settings = useAppStore((state) => state.settings);
  const { confirmPlacement, moveDots, leftHandedTray, reducedMotion } = settings;
  const setSetting = useAppStore((state) => state.setSetting);
  const flipped = Boolean((scenario ? flipBoard : settings.flipBoard) && game.turn === 1);
  const scenarioDraft = useAppStore((state) => state.scenarioDraft);
  const { pathSight } = settings;
  const race = useMemo(() => readRace(game), [game]);
  const steps = useMemo(() => legalMoves(game), [game]);
  const placement = useWallPlacement(
    game,
    confirmPlacement,
    flipped,
    (wall, kind) => submit({ type: "wall", wall, kind }),
    scenarioDraft,
  );
  const preview = pathSight && placement.preview?.legal ? placement.preview : null;
  const delta = preview && pathDelta(preview);
  const badgeBounds = { left: 0, top: 0, width: 100, height: 100 };
  const badge = placement.previewWall && groovePoint(badgeBounds, placement.previewWall);
  const badgePoint = badge && orientPoint(badgeBounds, badge.x, badge.y, flipped);
  const { selected, axis } = placement;
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const { result, ruleSet, turn } = game;
  useMatchWakeLock(result === null);
  useAndroidBack(() => {
    if (useAppStore.getState().screen === "match") {
      placement.clear();
      setSheet((open) => (open ? null : "leave"));
    }
  });
  const kinds = WALL_TYPES.filter((kind) => RULE_SETS[ruleSet].stock[kind] > 0);
  const stock = game.players[turn].stock;
  const status = `${SIDE_NAMES[turn]} to move`;

  function submit(action: Action) {
    if (result || sheet) return;
    if (source.submit(action)) placement.clear();
  }

  function rematch() {
    placement.clear();
    setSheet(null);
    source.rematch();
  }

  const boardHelp = selected
    ? `Tap a groove twice to place a ${axis} wall. Keyboard arrows to aim, Enter twice to place, R to rotate, Escape to cancel.`
    : `${moveDots ? "Tap a marked cell" : "Tap a legal destination"} to move. Keyboard arrows to aim and Enter to move.`;

  return (
    <main
      className="duel"
      data-screen="match"
      data-flipped={flipped}
      data-motion={scenario || reducedMotion ? "off" : undefined}
      data-left-handed={leftHandedTray}
      aria-label={`${RULE_NAMES[ruleSet]} duel`}
    >
      <header className="duel-heading">
        <span className="brand-symbol" aria-hidden="true" />
        <h1>{RULE_NAMES[ruleSet]} duel</h1>
        <span className="quiet">Pass &amp; Play</span>
      </header>
      <PlayerBar side={1} game={game} clock={clock} />
      <RaceMeter paths={race} turn={turn} />
      {!result && (
        <div className={`duel-status side-${turn}`} role="status" aria-atomic="true">
          <strong>{status}</strong>
          {feedback && <span className="quiet">{feedback}</span>}
        </div>
      )}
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
            flipped={flipped}
            moveDots={moveDots}
            steps={steps}
            race={pathSight ? race : undefined}
            previewRoute={preview?.rivalPath}
            dragging={Boolean(placement.ghost)}
            selected={selected}
            axis={axis}
            onMove={(to) => submit({ type: "move", to })}
            pendingWall={placement.placement?.wall}
            onWall={placement.tap}
            onRotate={placement.rotate}
            onCancel={placement.clear}
          />
        </Suspense>
        {delta && badgePoint && (
          <output
            className="route-delta"
            data-tone={delta.tone}
            style={{ left: `${badgePoint.x}%`, top: `${badgePoint.y}%` }}
          >
            <span aria-label={`Rival plus ${delta.rival} steps`}>+{delta.rival}</span>
            {delta.own > 0 && <small>You +{delta.own}</small>}
          </output>
        )}
        {placement.refusal && (
          <p className="placement-toast" role="alert">
            {REFUSALS[placement.refusal]}
          </p>
        )}
        {!result && placement.placement?.explicit && (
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
        {!result && placement.ghost && (
          <span
            className={`placement-ghost side-${turn} ${placement.ghost.legal ? "snapped" : "invalid"}`}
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
      <PlayerBar side={0} game={game} clock={clock} />
      {result ? (
        <ResultCard
          game={game}
          result={result}
          elapsedMs={elapsedMs ?? 0}
          onRematch={rematch}
          onHome={onHome}
        />
      ) : (
        <section className={`duel-tray duel-wall-tray side-${turn}`} aria-label="Wall tray">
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
      {!result && (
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
      )}
      <span className="sr-only" id="board-help">
        {boardHelp}
      </span>
      {sheet && !result && (
        <DuelSheet
          sheet={sheet}
          game={game}
          close={() => setSheet(null)}
          showRules={() => setSheet("rules")}
          onHome={onHome}
          confirmPlacement={confirmPlacement}
          toggleConfirmPlacement={() => setSetting("confirmPlacement", !confirmPlacement)}
          onSettings={onSettings}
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
