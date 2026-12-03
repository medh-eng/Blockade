import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { groovePoint } from "../packages/client/src/board/snap.ts";

export async function verifyHaptics(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height } });
  await page.addInitScript(() => {
    window.vibrations = [];
    Object.defineProperty(navigator, "vibrate", {
      value: (pattern) => {
        window.vibrations.push(pattern);
        return true;
      },
    });
  });
  await page.route("**/audio/sfx/*", (route) => route.fulfill({ status: 404 }));
  try {
    await page.goto(address);
    await page.getByRole("button", { name: "Start duel" }).tap();

    async function place(col) {
      const board = page.locator('[data-ready="true"]');
      await board.waitFor();
      const box = await board.boundingBox();
      assert.ok(box);
      const at = groovePoint(
        { left: box.x, top: box.y, width: box.width, height: box.height },
        {
          row: 3,
          col,
          axis: "horizontal",
        },
      );
      await page.getByRole("button", { name: /Stone/ }).tap();
      await page.touchscreen.tap(at.x, at.y);
      await page.touchscreen.tap(at.x, at.y);
    }

    await place(2);
    await page.getByRole("region", { name: /Ember, 9 walls left/ }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.vibrations), [20]);

    await page.getByRole("button", { name: "Menu" }).tap();
    await page.getByRole("dialog").getByRole("button", { name: "Home" }).tap();
    await page.getByRole("button", { name: "Settings" }).tap();
    const toggle = page.getByRole("switch", { name: "Haptics on" });
    await toggle.waitFor();
    await page.screenshot({ path: fileURLToPath(new URL("haptics-settings-412x915.png", output)) });
    await toggle.tap();
    await page.getByRole("switch", { name: "Haptics off" }).waitFor();
    await page.getByRole("button", { name: "Home" }).tap();
    await page.getByRole("button", { name: "Resume duel" }).tap();
    await place(5);
    await page.getByRole("region", { name: /Tide, 9 walls left/ }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.vibrations), [20, 0]);
    console.log("Verified wall placement uses vibration and the Settings switch disables it.");
  } finally {
    await page.close();
  }
}
