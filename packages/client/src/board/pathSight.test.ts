import assert from "node:assert/strict";
import { test } from "node:test";
import { previewWall } from "@obelisk/engine";
import { SCENARIOS } from "../scenarios/index.ts";
import { pathDelta } from "./pathSight.ts";
import { previewSnap } from "./snap.ts";

test("drag preview badge uses the engine's rival and own route differences", () => {
  const scenario = SCENARIOS.find(({ name }) => name === "drag-preview");
  assert.ok(scenario);
  const { game, ui } = scenario.build();
  const draft = ui.draft;
  assert.ok(draft);
  const expected = previewWall(game, draft.wall, draft.kind);
  const { preview } = previewSnap(game, draft.wall, draft.kind);
  assert.ok(preview);
  assert.deepEqual(pathDelta(preview), {
    rival: expected.rivalAfter - expected.rivalBefore,
    own: expected.selfAfter - expected.selfBefore,
    tone: "key-wall",
  });
  assert.deepEqual(pathDelta(preview), { rival: 4, own: 1, tone: "key-wall" });
  assert.equal(previewSnap(game, { ...draft.wall }, draft.kind).preview, preview);
  assert.notEqual(previewSnap(game, { ...draft.wall, axis: "vertical" }, draft.kind).preview, preview);
  assert.notEqual(previewSnap({ ...game }, draft.wall, draft.kind).preview, preview);
});
