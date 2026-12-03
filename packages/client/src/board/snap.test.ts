import assert from "node:assert/strict";
import { test } from "node:test";
import { applyAction, createGame } from "@obelisk/engine";
import { PITCH, SIZE } from "./geometry.ts";
import { groovePoint, nearestGroove, previewSnap } from "./snap.ts";

test("snap works at different board sizes and respects the magnetic radius", () => {
  const anchor = { row: 2, col: 4, axis: "vertical" } as const;
  for (const width of [344, 720]) {
    const bounds = { left: 12, top: 40, width, height: width };
    const point = groovePoint(bounds, anchor);
    const pitch = (width * PITCH) / SIZE;
    assert.deepEqual(nearestGroove(bounds, point, "vertical"), anchor);
    assert.deepEqual(
      nearestGroove(bounds, { x: point.x + 0.4 * pitch, y: point.y + 0.4 * pitch }, "vertical"),
      anchor,
    );
    assert.equal(
      nearestGroove(bounds, { x: point.x + 0.48 * pitch, y: point.y + 0.48 * pitch }, "vertical"),
      null,
    );
    assert.equal(nearestGroove(bounds, { x: 0, y: 0 }, "vertical"), null);
  }
});

test("snap reports engine refusals for crossed walls and unavailable stock", () => {
  const game = createGame();
  const wall = { row: 3, col: 3, axis: "horizontal" } as const;
  assert.equal(previewSnap(game, wall, "stone").reason, null);
  assert.equal(previewSnap(game, wall, "gate").reason, "stock");
  const placed = applyAction(game, { type: "wall", wall, kind: "stone" });
  assert.ok(placed.ok);
  assert.equal(previewSnap(placed.game, { ...wall, axis: "vertical" }, "stone").reason, "collision");
  assert.equal(previewSnap(placed.game, null, "stone").reason, "bounds");
});
