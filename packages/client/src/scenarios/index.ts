import { applyAction, createGame } from "@obelisk/engine";
import type { WallDraft } from "../app/match/useWallPlacement";
import type { Action, Axis, Game, RuleSet, WallType } from "@obelisk/engine";

export type ScenarioState = {
  game: Game;
  ui: { message: string; sound: false; motion: false; draft?: WallDraft };
};

type Scenario = {
  name: string;
  description: string;
  build: () => ScenarioState;
};

const move = (row: number, col: number): Action => ({ type: "move", to: { row, col } });
const wall = (row: number, col: number, axis: Axis = "horizontal", kind: WallType = "stone"): Action => ({
  type: "wall",
  wall: { row, col, axis },
  kind,
});

function scenario(
  name: string,
  description: string,
  actions: readonly Action[] = [],
  ruleSet: RuleSet["id"] = "classic",
  draft?: WallDraft,
): Scenario {
  return {
    name,
    description,
    build() {
      const game = actions.reduce((position, action, index) => {
        const result = applyAction(position, action);
        if (!result.ok) {
          throw new Error(`Scenario "${name}" rejected action ${index + 1} (${result.reason}).`);
        }
        return result.game;
      }, createGame({ ruleSet }));
      return { game, ui: { message: description, sound: false, motion: false, draft } };
    },
  };
}

const centerApproach = [move(7, 4), move(1, 4), move(6, 4), move(2, 4), move(5, 4), move(3, 4)];
const repetitionCycle = [move(8, 5), move(0, 5), move(8, 4), move(0, 4)];
const farEdgeApproach = [
  move(7, 4),
  move(0, 5),
  move(6, 4),
  move(0, 6),
  move(5, 4),
  move(0, 5),
  move(4, 4),
  move(0, 6),
  move(3, 4),
  move(0, 5),
  move(2, 4),
  move(0, 6),
  move(1, 4),
  move(0, 5),
];

export const SCENARIOS: readonly Scenario[] = [
  scenario("opening", "Reach the opposite edge first."),
  scenario("midgame-walls", "Both pawns are mid-board with six walls in play.", [
    ...centerApproach,
    wall(1, 0),
    wall(1, 6, "vertical"),
    wall(4, 6),
    wall(5, 0, "vertical"),
    wall(5, 2),
    wall(4, 5, "vertical"),
  ]),
  scenario("jump-available", "The wall behind Tide opens two diagonal moves for Ember.", [
    ...centerApproach,
    move(4, 4),
    wall(2, 3),
  ]),
  scenario(
    "arsenal-phantom",
    "The Phantom fades after Tide’s next completed turn.",
    [wall(0, 3, "horizontal", "phantom"), move(0, 5)],
    "arsenal",
  ),
  scenario(
    "arsenal-gate",
    "Ember can cross this Phase Gate once.",
    [wall(7, 3, "horizontal", "gate"), move(1, 4)],
    "arsenal",
  ),
  scenario(
    "drag-preview",
    "This wall adds four steps to Tide’s route and one to Ember’s.",
    [move(8, 5), wall(3, 6, "vertical"), wall(3, 1), move(1, 4), wall(0, 4, "vertical"), wall(1, 2)],
    "arsenal",
    { wall: { row: 1, col: 4, axis: "horizontal" }, kind: "stone" },
  ),
  scenario("near-win", "Move Ember to the north edge to win.", farEdgeApproach),
  scenario("victory", "Ember reached the opposite edge.", [...farEdgeApproach, move(0, 4)]),
  scenario("repetition-draw", "The same position occurred three times.", [
    ...repetitionCycle,
    ...repetitionCycle,
  ]),
];
