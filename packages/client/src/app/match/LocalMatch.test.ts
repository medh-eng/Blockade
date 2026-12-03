import assert from "node:assert/strict";
import test from "node:test";
import { LocalMatch } from "./LocalMatch.ts";

test("a submitted action publishes one new immutable match snapshot", () => {
  const match = new LocalMatch();
  const initial = match.state();
  let publications = 0;
  const unsubscribe = match.subscribe(() => {
    publications++;
  });
  assert(match.submit({ type: "move", to: { row: 7, col: 4 } }));
  assert.equal(publications, 1);
  assert.equal(initial.game.turnsPlayed, 0);
  assert.equal(match.state().game.turn, 1);
  assert.equal(match.state().cue, "step");

  unsubscribe();
  assert.equal(match.submit({ type: "move", to: { row: 8, col: 4 } }), false);
  assert.equal(publications, 1);
  assert.equal(match.state().cue, "invalid");
  assert.equal(match.state().game.turnsPlayed, 1);
});

test("resignation awards the other side and a rematch alternates the starter", () => {
  const match = new LocalMatch({ ruleSet: "arsenal", first: 1 });
  match.resign();
  assert.deepEqual(match.state().game.result, { winner: 0, reason: "resign" });
  assert.equal(match.submit({ type: "move", to: { row: 1, col: 4 } }), false);
  match.rematch();
  assert.equal(match.state().game.result, null);
  assert.equal(match.state().game.ruleSet, "arsenal");
  assert.equal(match.state().game.turn, 0);
  assert.deepEqual(match.state().game.players[0].stock, { stone: 8, phantom: 1, gate: 1 });
});
