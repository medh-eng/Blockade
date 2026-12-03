import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { center, SIZE } from "../packages/client/src/board/geometry.ts";
import { groovePoint } from "../packages/client/src/board/snap.ts";
import { motion } from "../packages/client/src/board/motion.ts";

export async function verifyMotion(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({
    ...device,
    viewport: { width, height },
    reducedMotion: "no-preference",
  });
  const url = new URL(address);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  async function open(name) {
    url.searchParams.set("scenario", name);
    await page.goto(url.href);
    const board = page.locator('[data-ready="true"]');
    await board.waitFor();
    await page.locator(".duel").evaluate((duel) => duel.removeAttribute("data-motion"));
    const box = await board.boundingBox();
    assert.ok(box);
    return box;
  }

  function tap(box, row, col) {
    return page.touchscreen.tap(
      box.x + (center(col) / SIZE) * box.width,
      box.y + (center(row) / SIZE) * box.height,
    );
  }

  async function shot(name) {
    await page.screenshot({ path: fileURLToPath(new URL(`fx-${name}-412x915.png`, output)) });
  }

  try {
    const opening = await open("opening");
    await tap(opening, 7, 4);
    await page.getByText("Tide to move", { exact: true }).waitFor();
    await shot("pawn-step");
    const openingGroove = groovePoint(
      { ...opening, left: opening.x, top: opening.y },
      { row: 4, col: 4, axis: "horizontal" },
    );
    await page.getByRole("button", { name: /Stone/ }).tap();
    await page.touchscreen.tap(openingGroove.x, openingGroove.y);
    await page.touchscreen.tap(openingGroove.x, openingGroove.y);
    await page.getByRole("region", { name: /Tide, 9 walls left/ }).waitFor();
    await shot("wall-drop");

    const jump = await open("jump-available");
    await tap(jump, 3, 5);
    await page.getByText("Tide to move", { exact: true }).waitFor();
    await shot("pawn-jump");

    const keyWall = await open("key-wall");
    const selected = groovePoint(
      { ...keyWall, left: keyWall.x, top: keyWall.y },
      { row: 1, col: 4, axis: "horizontal" },
    );
    await page.getByRole("button", { name: /Stone/ }).tap();
    await page.touchscreen.tap(selected.x, selected.y);
    await page.touchscreen.tap(selected.x, selected.y);
    await page.getByText("+4 steps for Tide.").waitFor();
    await shot("key-wall");
    await page.getByRole("button", { name: /Stone/ }).tap();
    await page.touchscreen.tap(selected.x, selected.y);
    await page.getByRole("alert").getByText("Walls cannot overlap or cross.").waitFor();
    await shot("invalid-wall");

    const fresh = await open("arsenal-phantom-fresh");
    await tap(fresh, 0, 5);
    await page.getByText("Ember to move", { exact: true }).waitFor();
    await shot("phantom-pip");

    const phantom = await open("arsenal-phantom");
    await tap(phantom, 7, 4);
    await tap(phantom, 1, 5);
    await page.getByText("Phantom wall faded.").waitFor();
    await shot("phantom-expiry");

    const gate = await open("arsenal-gate");
    await tap(gate, 7, 4);
    await page.getByText("Phase Gate locked.").waitFor();
    await shot("gate-lock");

    const end = await open("near-win");
    await tap(end, 0, 4);
    await page.getByText("Ember wins", { exact: true }).waitFor();
    await page
      .locator(".duel-result")
      .evaluate((card) => Promise.all(card.getAnimations().map((animation) => animation.finished)));
    await shot("win");
    await page.getByRole("button", { name: "Rematch" }).tap();
    await page.getByText("Tide to move", { exact: true }).waitFor();

    await page.emulateMedia({ reducedMotion: "reduce" });
    const reduced = await open("near-win");
    await tap(reduced, 0, 4);
    await page.getByText("Ember wins", { exact: true }).waitFor();
    const duration = await page
      .locator(".duel-result")
      .evaluate((card) => Number.parseFloat(getComputedStyle(card).animationDuration) * 1000);
    assert.equal(duration, motion.resultMs * motion.reducedFactor);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
