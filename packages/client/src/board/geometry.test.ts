import assert from "node:assert/strict";
import { test } from "node:test";
import { center, groove, hitBoard, SIZE } from "./geometry.ts";

test("cell and wall hits stay aligned at phone and desktop sizes", () => {
  for (const width of [344, 720]) {
    const box = { left: 15, top: 40, width, height: width };
    const hit = (x: number, y: number, wall = false) =>
      hitBoard(box, box.left + (x * width) / SIZE, box.top + (y * width) / SIZE, wall);

    assert.deepEqual(hit(center(4), center(8)), { row: 8, col: 4 });
    assert.deepEqual(hit(groove(7), groove(1), true), { row: 1, col: 7 });
    assert.deepEqual(hit(center(8), center(8), true), { row: 7, col: 7 });
    assert.equal(hit(0, center(4)), null);
    assert.equal(hit(center(4), SIZE), null);
  }
});
