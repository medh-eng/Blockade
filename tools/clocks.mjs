import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { actionToText } from "@obelisk/engine";
import { matchRecordsKey } from "../packages/client/src/app/storage.ts";
import { center, orientPoint, SIZE } from "../packages/client/src/board/geometry.ts";
import { groovePoint } from "../packages/client/src/board/snap.ts";
import { boardMetrics } from "../packages/client/src/theme/tokens.ts";

export async function verifyClocks(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const screenshot = (name) =>
    page.screenshot({ path: fileURLToPath(new URL(`${name}-412x915.png`, output)) });
  try {
    await page.clock.install();
    await page.goto(address);
    await page.getByRole("button", { name: "Start duel" }).tap();
    const setup = page.getByRole("dialog", { name: "Pass & Play setup" });
    await setup.getByRole("button", { name: "Arsenal", exact: true }).tap();
    await setup.getByRole("button", { name: "Sprint 1|2", exact: true }).tap();
    await setup.getByRole("checkbox", { name: "Flip the board each turn" }).check();
    await screenshot("pass-and-play-setup");
    await setup.getByRole("button", { name: "Play duel" }).tap();
    const board = page.getByRole("group", { name: "Arsenal game board" });
    await page.locator('[data-ready="true"]').waitFor();
    const ember = page.getByRole("timer", { name: "Ember clock" });
    const tide = page.getByRole("timer", { name: "Tide clock" });
    const secondsShown = async (clock) => {
      const [minutes, seconds] = (await clock.textContent()).split(":").map(Number);
      return minutes * 60 + seconds;
    };
    const box = await board.boundingBox();
    assert.ok(box);
    const bounds = { left: box.x, top: box.y, width: box.width, height: box.height };
    const before = await secondsShown(ember);
    await page.touchscreen.tap(
      box.x + (center(4) * box.width) / SIZE,
      box.y + (center(7) * box.height) / SIZE,
    );
    await page.getByText("Tide to move", { exact: true }).waitFor();
    assert.equal(await board.getAttribute("data-flipped"), "true");
    const increment = (await secondsShown(ember)) - before;
    assert.ok([1, 2].includes(increment), "The accepted move earned the increment.");
    await board.focus();
    await page.keyboard.press("ArrowUp");
    await page
      .locator("#board-cursor")
      .getByText(/e8.*Available move/i)
      .waitFor();

    const anchor = { row: 3, col: 4, axis: "horizontal" };
    const logical = groovePoint(bounds, anchor);
    const drop = orientPoint(bounds, logical.x, logical.y, true);
    const stone = await page.getByRole("button", { name: /Stone/ }).boundingBox();
    assert.ok(stone);
    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: stone.x + stone.width / 2, y: stone.y + stone.height / 2 }],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: drop.x, y: drop.y + boardMetrics.dragLift }],
    });
    await page.locator('[data-drag-ghost="snapped"]').waitFor();
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.getByText("Ember to move", { exact: true }).waitFor();
    assert.equal(await board.getAttribute("data-flipped"), "false");

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const frozen = await ember.textContent();
    await page.clock.fastForward(100_000);
    assert.equal(await ember.textContent(), frozen);
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.clock.fastForward(((await secondsShown(ember)) - 17) * 1000);
    assert.equal(await ember.getAttribute("data-warning"), "low");
    assert.equal(await tide.getAttribute("data-warning"), null);
    await screenshot("clock-low");
    await page.clock.fastForward(11_000);
    assert.equal(await ember.getAttribute("data-warning"), "critical");
    await page.clock.fastForward(10_000);

    const result = page.getByRole("region", { name: "Match result" });
    await result.getByText("Tide wins", { exact: true }).waitFor();
    await result.getByText("The other player ran out of time.").waitFor();
    assert.equal(await ember.textContent(), "0:00");
    assert.ok(await result.getByRole("button", { name: "Review" }).isDisabled());
    await screenshot("timeout-result");
    const records = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), matchRecordsKey);
    const [record] = await records();
    assert.deepEqual(record.result, { winner: 1, reason: "timeout" });
    assert.deepEqual(record.actions, [
      actionToText({ type: "move", to: { row: 7, col: 4 } }),
      actionToText({ type: "wall", kind: "stone", wall: anchor }),
    ]);
    await result.getByRole("button", { name: "Rematch" }).click();
    await page.getByText("Tide to move", { exact: true }).waitFor();
    assert.equal(await board.getAttribute("data-flipped"), "true");
    assert.equal(await ember.textContent(), "1:00");

    await page.getByRole("button", { name: "Resign", exact: true }).click();
    await page.getByRole("button", { name: "Confirm resignation" }).click();
    await result.getByText("Ember wins", { exact: true }).waitFor();
    await result.getByRole("button", { name: "Home" }).click();
    await page.getByRole("button", { name: "Start duel" }).waitFor();
    await page.reload();
    const afterReload = await records();
    assert.equal(afterReload.length, 2);
    assert.deepEqual(afterReload[0].result, { winner: 0, reason: "resign" });
    assert.deepEqual(afterReload[1], record);
    assert.deepEqual(errors, []);
    console.log(
      "Verified setup, flipped keyboard and drag, both warnings, pause, timeout, rematch, resignation, and persisted records.",
    );
  } finally {
    await page.close();
  }
}
