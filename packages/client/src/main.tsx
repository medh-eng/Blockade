import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./style.css";

import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState } from "react";
import {
  applyAction,
  cellName,
  createGame,
  legalMoves,
  openRouteLength,
  otherSide,
  RULE_SETS,
  WALL_TYPES,
} from "@obelisk/engine";
import type { Action, Axis, Game, Refusal, RuleSet, Side, WallType } from "@obelisk/engine";
import { playCue } from "./audio";
import { SCENARIOS } from "./scenarios/index";
import type { ScenarioState } from "./scenarios/index";

const Board = lazy(() => import("./Board").then(({ Board }) => ({ default: Board })));
const SIDE = ["Ember", "Tide"] as const;
const WALLS: Record<WallType, { title: string; text: string }> = {
  stone: { title: "Stone", text: "Permanent barrier" },
  phantom: { title: "Phantom", text: "Fades after two rival turns" },
  gate: { title: "Phase Gate", text: "Owner crosses once" },
};
const REFUSALS: Record<Refusal, string> = {
  move: "Choose one of the marked moves.",
  bounds: "Place the wall inside the board.",
  stock: "That wall type is spent.",
  collision: "Walls cannot overlap or cross.",
  route: "Both players need an open route to their goal.",
  pass: "A turn only passes when there are no legal actions.",
  finished: "Start a rematch to play again.",
};

type Entry = { turn: number; side: Side; text: string };
type Match = { game: Game; entries: Entry[]; message: string };
type RuleSetId = RuleSet["id"];
const ruleSetNames: Record<RuleSetId, string> = { classic: "Classic", arsenal: "Arsenal" };

function startMatch(first: Side, ruleSet: RuleSetId = "classic"): Match {
  return { game: createGame({ first, ruleSet }), entries: [], message: "Reach the opposite edge first." };
}

function PawnMark({ side }: { side: Side }) {
  return <span aria-hidden="true" className={`pawn-mark side-${side}`} />;
}

function PlayerPanel({ side, game }: { side: Side; game: Game }) {
  const active = game.result === null && game.turn === side;
  const stock = game.players[side].stock;
  const total = Object.values(stock).reduce((sum, count) => sum + count, 0);
  return (
    <div className={`player-panel side-${side}${active ? " active" : ""}`}>
      <div className="player-details">
        <PawnMark side={side} />
        <div>
          <strong>{SIDE[side]}</strong>
          <span>Goal · {side === 0 ? "north" : "south"}</span>
        </div>
      </div>
      <div className="wall-count">
        <strong>{total}</strong>
        <span>{total === 1 ? "wall" : "walls"}</span>
      </div>
    </div>
  );
}

function App({ scenario }: { scenario?: ScenarioState }) {
  const [starter, setStarter] = useState<Side>(0);
  const [match, setMatch] = useState<Match>(() =>
    scenario ? { game: scenario.game, message: scenario.ui.message, entries: [] } : startMatch(0),
  );
  const [selected, setSelected] = useState<WallType | null>(null);
  const [axis, setAxis] = useState<Axis>("horizontal");
  const [sound, setSound] = useState(scenario?.ui.sound ?? true);
  const [resetPrompt, setResetPrompt] = useState<"restart" | RuleSetId | null>(null);
  const { game, message, entries } = match;
  const { turn, result: outcome, ruleSet } = game;
  const activePlayer = game.players[turn];
  const steps = legalMoves(game);
  const wallKinds = WALL_TYPES.filter((kind) => RULE_SETS[ruleSet].stock[kind] > 0);

  function takeTurn(action: Exclude<Action, { type: "pass" }>) {
    if (resetPrompt || outcome !== null) return;
    const result = applyAction(game, action);
    if (!result.ok) {
      setMatch({ ...match, message: REFUSALS[result.reason] });
      if (sound) playCue("invalid");
      return;
    }
    const rival = otherSide(turn);
    const detour =
      action.type === "wall" ? openRouteLength(result.game, rival) - openRouteLength(game, rival) : 0;
    const description =
      action.type === "move"
        ? `Moved to ${cellName(action.to)}${result.gatesLocked ? " · gate locked" : ""}`
        : `${WALLS[action.kind].title} at ${cellName(action.wall)} · ${action.wall.axis === "horizontal" ? "H" : "V"}`;
    const feedback = [
      detour >= 4 ? `Detour · +${detour} steps for ${SIDE[rival]}.` : "",
      result.gatesLocked > 0 ? "Phase Gate locked." : "",
      result.expired > 0 ? "Phantom wall faded." : "",
      result.actions.length > 1 ? "A player had no legal action and passed." : "",
    ]
      .filter(Boolean)
      .join(" ");

    const firstTurn = game.turnsPlayed + 1;
    const playedTurns = result.actions.map((played, index): Entry => ({
      turn: firstTurn + index,
      side: index % 2 === 0 ? turn : rival,
      text: played.type === "pass" ? "Forced pass" : description,
    }));

    setMatch({
      game: result.game,
      entries: [...playedTurns.reverse(), ...entries].slice(0, 3),
      message:
        result.game.result?.reason === "repetition"
          ? "The same position occurred three times."
          : result.game.result?.reason === "goal"
            ? `${SIDE[turn]} reached the opposite edge.`
            : feedback || description,
    });
    setSelected(null);
    if (sound)
      playCue(
        result.game.result?.reason === "goal"
          ? "victory"
          : detour >= 4
            ? "detour"
            : action.type === "wall"
              ? "wall"
              : "step",
      );
  }

  function reset(alternate: boolean, nextRuleSet: RuleSetId = ruleSet) {
    const first = alternate ? otherSide(starter) : starter;
    setStarter(first);
    setMatch(startMatch(first, nextRuleSet));
    setSelected(null);
    setAxis("horizontal");
    setResetPrompt(null);
  }

  function changeRules(nextRuleSet: RuleSetId) {
    if (nextRuleSet === ruleSet) return;
    if (game.turnsPlayed > 0 && outcome === null) {
      setResetPrompt(nextRuleSet);
    } else {
      reset(false, nextRuleSet);
    }
  }

  const title =
    outcome === null
      ? `${SIDE[turn]} to play`
      : outcome.winner === null
        ? "Draw"
        : `${SIDE[outcome.winner]} wins`;

  return (
    <div className="shell" data-motion={scenario?.ui.motion === false ? "off" : undefined}>
      <header className="site-header">
        <div className="brand">
          <span className="brand-symbol" aria-hidden="true" />
          <div className="brand-text">
            <span>OBELISK</span>
            {!scenario && <small className="build-stamp">Build {__BUILD__}</small>}
          </div>
        </div>
        <button className="header-button" type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>
          <span aria-hidden="true" className={`sound-signal${sound ? "" : " muted"}`}>
            <i />
            <i />
            <i />
          </span>
          Sound {sound ? "on" : "off"}
        </button>
      </header>

      <main>
        <div className="intro">
          <div className="panel-heading">
            <p className="eyebrow">LOCAL TWO-PLAYER</p>
            <div className="rule-switch" role="group" aria-label="Duel rules">
              {(["classic", "arsenal"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="subtle"
                  aria-pressed={ruleSet === id}
                  disabled={resetPrompt !== null}
                  onClick={() => changeRules(id)}
                >
                  {ruleSetNames[id]}
                </button>
              ))}
            </div>
          </div>
          {resetPrompt && resetPrompt !== "restart" && (
            <div className="confirm-reset" role="group" aria-label="Change duel rules">
              <p>{`Start a new ${ruleSetNames[resetPrompt]} duel?`}</p>
              <button type="button" className="subtle" onClick={() => reset(false, resetPrompt)}>
                {`Start ${ruleSetNames[resetPrompt]}`}
              </button>
              <button type="button" className="subtle" onClick={() => setResetPrompt(null)}>
                Keep playing
              </button>
            </div>
          )}
          <h1>{ruleSetNames[ruleSet].toUpperCase()} DUEL</h1>
          <p>Move your pawn or place a wall each turn.</p>
        </div>
        <div className="match-layout">
          <section className="arena" aria-label="Match">
            <PlayerPanel side={1} game={game} />
            <Suspense
              fallback={
                <div className="board-viewport">
                  <p className="board-placeholder">Preparing the board…</p>
                </div>
              }
            >
              <Board
                game={game}
                steps={steps}
                selected={selected}
                axis={axis}
                onMove={(to) => takeTurn({ type: "move", to })}
                onWall={(wall) => {
                  if (selected) takeTurn({ type: "wall", wall, kind: selected });
                }}
                onRotate={() => {
                  if (selected) setAxis(axis === "horizontal" ? "vertical" : "horizontal");
                }}
                onCancel={() => setSelected(null)}
              />
            </Suspense>
            <PlayerPanel side={0} game={game} />
          </section>

          <aside className="controls" aria-label="Turn controls">
            <section className={`turn-panel side-${turn}`} aria-live="polite" aria-atomic="true">
              <p className="eyebrow">
                {outcome === null ? `TURN ${game.turnsPlayed + 1}` : "MATCH COMPLETE"}
              </p>
              <h2>{title}</h2>
              <p className="feedback">{message}</p>
              {outcome !== null && (
                <button className="rematch" type="button" onClick={() => reset(true)}>
                  Rematch <span aria-hidden="true">↗</span>
                </button>
              )}
            </section>
            <section className="action-panel" aria-label="Choose an action">
              <div className="panel-heading">
                <h2>{ruleSet === "classic" ? "Walls" : "Arsenal"}</h2>
                <button
                  type="button"
                  className="subtle"
                  aria-pressed={selected === null}
                  onClick={() => setSelected(null)}
                  disabled={outcome !== null}
                >
                  Move pawn
                </button>
              </div>
              <div className={`wall-options${ruleSet === "classic" ? " single-wall" : ""}`}>
                {wallKinds.map((kind) => (
                  <button
                    className={`wall-option side-${turn}`}
                    type="button"
                    key={kind}
                    aria-pressed={selected === kind}
                    disabled={activePlayer.stock[kind] === 0 || outcome !== null}
                    onClick={() => setSelected(selected === kind ? null : kind)}
                  >
                    <span className={`wall-icon ${kind}`} aria-hidden="true">
                      <i />
                      <i />
                    </span>
                    <span className="wall-copy">
                      <strong>{WALLS[kind].title}</strong>
                      <small>{WALLS[kind].text}</small>
                    </span>
                    <span className="stock" aria-label={`${activePlayer.stock[kind]} remaining`}>
                      {activePlayer.stock[kind]}
                    </span>
                  </button>
                ))}
              </div>
              {selected && (
                <div className="axis-picker" aria-label="Wall orientation">
                  <button
                    type="button"
                    aria-pressed={axis === "horizontal"}
                    onClick={() => setAxis("horizontal")}
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    aria-pressed={axis === "vertical"}
                    onClick={() => setAxis("vertical")}
                  >
                    Vertical
                  </button>
                </div>
              )}
              <p className="action-help" id="board-help">
                {selected
                  ? "Tap or drag over a groove and release to place. Keyboard · arrows, Enter, R to rotate."
                  : "Tap a marked tile to move. Keyboard · arrows and Enter."}
              </p>
            </section>

            <section className="history-panel" aria-label="Recent turns">
              <div className="panel-heading">
                <h2>Recent turns</h2>
                {game.turnsPlayed > 0 && outcome === null && resetPrompt === null && (
                  <button className="subtle" type="button" onClick={() => setResetPrompt("restart")}>
                    Restart
                  </button>
                )}
              </div>
              {resetPrompt === "restart" ? (
                <div className="confirm-reset">
                  <p>Restart this duel?</p>
                  <button type="button" className="subtle" onClick={() => reset(false)}>
                    Restart duel
                  </button>
                  <button type="button" className="subtle" onClick={() => setResetPrompt(null)}>
                    Keep playing
                  </button>
                </div>
              ) : entries.length ? (
                <ol className="history">
                  {entries.map((entry) => (
                    <li key={entry.turn}>
                      <span className="history-index">{String(entry.turn).padStart(2, "0")}</span>
                      <PawnMark side={entry.side} />
                      <span>
                        <span className="sr-only">{SIDE[entry.side]}. </span>
                        {entry.text}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="empty-history">Moves and walls appear here.</p>
              )}
            </section>
          </aside>
        </div>
        <details className="rules">
          <summary>How to play</summary>
          <ul>
            <li>Each turn, move once or place one wall. Ember aims north and Tide aims south.</li>
            <li>
              Move orthogonally. Jump past an adjacent rival when the way is open, or around them if the
              straight jump is blocked.
            </li>
            <li>
              Both players must always have an open route to their goal even if every wall is treated as
              solid.
            </li>
            {ruleSet === "arsenal" && (
              <li>
                Your Phantom wall lets you through and disappears after two completed rival turns. Crossing
                your Phase Gate locks it for both players.
              </li>
            )}
          </ul>
        </details>
      </main>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Obelisk root element is missing.");
const requestedScenario = new URLSearchParams(window.location.search).get("scenario");
const selectedScenario = SCENARIOS.find(({ name }) => name === requestedScenario);
createRoot(root).render(
  requestedScenario !== null && !selectedScenario ? (
    <main>
      <h1>Unknown scenario</h1>
      <ul>
        {SCENARIOS.map(({ name, description }) => (
          <li key={name}>
            <a href={`?scenario=${name}`}>{name}</a> · {description}
          </li>
        ))}
      </ul>
    </main>
  ) : (
    <App scenario={selectedScenario?.build()} />
  ),
);
