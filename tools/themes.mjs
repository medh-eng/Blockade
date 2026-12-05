import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { cssPalette, themes } from "../packages/client/src/theme/palettes.ts";

export async function verifyThemes(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({
    ...device,
    viewport: { width, height },
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const root = page.locator("html");
  const canvas = page.locator("canvas");

  try {
    await page.goto(address);
    await page.locator('html[data-theme="sandstone"]').waitFor();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await page.locator('html[data-theme="obsidian"]').waitFor();

    await page.getByRole("button", { name: "Start duel" }).click();
    await page.getByRole("button", { name: "Play duel" }).click();
    await page.locator('[data-ready="true"]').waitFor();
    const original = await canvas.elementHandle();
    assert.ok(original);
    const dark = await canvas.screenshot();

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Sandstone" }).click();
    await page.keyboard.press("Escape");
    assert.equal(await root.getAttribute("data-theme"), "sandstone");
    const surface = await root.evaluate((node) => node.style.getPropertyValue("--surface"));
    assert.equal(surface, cssPalette(themes.sandstone).surface);
    assert.equal(await original.evaluate((element) => element === document.querySelector("canvas")), true);
    assert.notDeepEqual(await canvas.screenshot(), dark);

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Obsidian" }).click();
    await page.keyboard.press("Escape");
    assert.deepEqual(await canvas.screenshot(), dark);

    await page.emulateMedia({ colorScheme: "light" });
    await page.reload();
    await page.locator('html[data-theme="obsidian"]').waitFor();

    const client = await page.context().newCDPSession(page);
    const url = new URL(address);
    url.searchParams.set("scenario", "midgame-walls");
    for (const theme of Object.keys(themes)) {
      url.searchParams.set("theme", theme);
      await page.goto(url.href);
      await page.locator('[data-ready="true"]').waitFor();
      for (const type of ["protanopia", "deuteranopia"]) {
        await client.send("Emulation.setEmulatedVisionDeficiency", { type });
        await page.screenshot({
          path: fileURLToPath(new URL(`${theme}-${type}-412x915.png`, output)),
          animations: "disabled",
        });
      }
      await client.send("Emulation.setEmulatedVisionDeficiency", { type: "none" });
    }
    console.log(
      "Verified first-run system preference, persisted theme, live canvas repaint, and vision simulations.",
    );
  } finally {
    await page.close();
  }
}
