import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { groovePoint } from "../packages/client/src/board/snap.ts";
import { boardMetrics } from "../packages/client/src/theme/tokens.ts";

export async function verifyWallPlacement(browser, address, phone, output, theme) {
  const url = new URL(address);
  url.searchParams.set("scenario", "opening");
  url.searchParams.set("theme", theme);
  for (const hasTouch of [false, true]) {
    const { width, height, ...device } = phone;
    const page = await browser.newPage({
      ...device,
      hasTouch,
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    try {
      await page.goto(url.href);
      const board = page.locator('[data-ready="true"]');
      await board.waitFor();
      const stone = page.getByRole("button", { name: /Stone/ });
      const start = await stone.boundingBox();
      const boardBox = await board.boundingBox();
      assert.ok(start && boardBox);
      const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
      const groove = groovePoint(
        { ...boardBox, left: boardBox.x, top: boardBox.y },
        { row: 3, col: 3, axis: "horizontal" },
      );
      const to = { x: groove.x, y: groove.y + boardMetrics.dragLift };
      if (hasTouch) {
        const client = await page.context().newCDPSession(page);
        await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
        await page.locator('[data-drag-ghost="snapped"]').waitFor();
        await page.screenshot({ path: fileURLToPath(new URL(`${theme}-wall-drag-412x915.png`, output)) });
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await page.mouse.move(to.x, to.y, { steps: 8 });
        await page.locator('[data-drag-ghost="snapped"]').waitFor();
        await page.mouse.up();
      }
      await page.getByRole("region", { name: /Ember, 9 walls left/ }).waitFor();

      await stone.click();
      await page.getByRole("button", { name: /Rotate/ }).click();
      await page.mouse.click(groove.x, groove.y);
      await page.getByRole("alert").getByText("Walls cannot overlap or cross.").waitFor();
      const free = groovePoint(
        { ...boardBox, left: boardBox.x, top: boardBox.y },
        { row: 1, col: 1, axis: "vertical" },
      );
      await page.mouse.click(free.x, free.y);
      await page.getByRole("region", { name: /Tide, 10 walls left/ }).waitFor();
      await page.mouse.click(free.x, free.y);
      await page.getByRole("region", { name: /Tide, 9 walls left/ }).waitFor();
      if (!hasTouch) {
        await page.getByRole("button", { name: "Menu" }).click();
        await page.getByRole("checkbox", { name: "Confirm dragged walls" }).check();
        await page.keyboard.press("Escape");
        const box = await stone.boundingBox();
        assert.ok(box);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        const third = groovePoint(
          { ...boardBox, left: boardBox.x, top: boardBox.y },
          { row: 5, col: 5, axis: "vertical" },
        );
        await page.mouse.move(third.x, third.y + boardMetrics.dragLift, { steps: 8 });
        await page.locator('[data-drag-ghost="snapped"]').waitFor();
        await page.mouse.up();
        await page.getByRole("region", { name: /Ember, 9 walls left/ }).waitFor();
        await page.getByRole("button", { name: "Confirm wall placement" }).click();
        await page.getByRole("region", { name: /Ember, 8 walls left/ }).waitFor();
      }
      console.log(
        `Wall placement verified with ${hasTouch ? "touch" : "mouse"} drag, refusal and two-tap placement.`,
      );
    } finally {
      await page.close();
    }
  }
}
