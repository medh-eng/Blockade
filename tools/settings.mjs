import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { center, SIZE } from "../packages/client/src/board/geometry.ts";

export async function verifySettings(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({
    ...device,
    viewport: { width, height },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem("obelisk.settings.v1")) {
      localStorage.setItem("obelisk.settings.v1", JSON.stringify({ sound: false, volume: 0.6 }));
    }
    window.matchAudio = [];
    const create = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const gain = create.call(this);
      window.matchAudio.push(gain);
      return gain;
    };
  });

  const open = () => page.getByRole("button", { name: "Settings", exact: true }).click();
  const toggle = (name) => page.getByRole("switch", { name, exact: true });
  const back = () => page.getByRole("button", { name: "Back", exact: true }).click();
  const match = page.locator('[data-screen="match"]');

  try {
    await page.goto(address);
    await open();
    assert.equal(await toggle("Sound effects").getAttribute("aria-checked"), "false");
    assert.equal(
      await page.getByRole("slider", { name: "Effects volume" }).getAttribute("aria-valuetext"),
      "60%",
    );
    await toggle("Sound effects").click();
    const volume = page.getByRole("slider", { name: "Effects volume" });
    await volume.press("End");
    await volume.press("ArrowLeft");
    await toggle("Confirm wall placement").click();
    await toggle("Left-handed tray").click();
    await toggle("Reduce motion").click();
    await page.getByLabel("Theme", { exact: true }).selectOption("sandstone");

    for (const viewportWidth of [360, width]) {
      await page.setViewportSize({ width: viewportWidth, height });
      const fits = await page.evaluate(() => {
        const root = document.documentElement;
        return (
          root.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".settings-screen :is(button,input,select,summary)")].every(
            (control) => control.getBoundingClientRect().height >= 44,
          )
        );
      });
      assert.ok(fits, `Settings controls fit and meet the touch minimum at ${viewportWidth}px.`);
      await page.screenshot({
        path: fileURLToPath(new URL(`settings-${viewportWidth}x${height}.png`, output)),
        fullPage: true,
      });
    }

    await back();
    await page.getByRole("button", { name: "Start duel" }).click();
    await page.getByRole("button", { name: "Play duel" }).click();
    const board = page.locator('[data-ready="true"]');
    await board.waitFor();
    assert.equal(await match.getAttribute("data-motion"), "off");
    assert.equal(await match.getAttribute("data-left-handed"), "true");
    const tray = await page.getByRole("region", { name: "Wall tray" }).boundingBox();
    const bounds = await board.boundingBox();
    assert.ok(tray && bounds && tray.width < bounds.width);
    const marked = await board.locator("canvas").screenshot();

    await page.getByRole("button", { name: "Menu" }).click();
    assert.ok(await page.getByRole("checkbox", { name: "Confirm dragged walls" }).isChecked());
    await open();
    await toggle("Move dots").click();
    await back();
    await board.waitFor();
    assert.notDeepEqual(await board.locator("canvas").screenshot(), marked);
    await page.touchscreen.tap(
      bounds.x + (center(4) * bounds.width) / SIZE,
      bounds.y + (center(7) * bounds.height) / SIZE,
    );
    await page.getByText("Tide to move", { exact: true }).waitFor();
    const [masterGain, effectsGain] = await page.evaluate(() =>
      [0, 5].map((i) => window.matchAudio[i].gain.value),
    );
    assert.ok(Math.abs(masterGain - 0.23) < 0.001 && Math.abs(effectsGain - 0.99) < 0.001);

    await page.reload();
    await open();
    assert.equal(await toggle("Sound effects").getAttribute("aria-checked"), "true");
    assert.equal(await toggle("Move dots").getAttribute("aria-checked"), "false");
    assert.equal(await toggle("Confirm wall placement").getAttribute("aria-checked"), "true");
    assert.equal(await toggle("Left-handed tray").getAttribute("aria-checked"), "true");
    assert.equal(await toggle("Reduce motion").getAttribute("aria-checked"), "true");
    assert.equal(await volume.getAttribute("aria-valuetext"), "99%");
    assert.equal(await page.getByLabel("Theme", { exact: true }).inputValue(), "sandstone");
    assert.deepEqual(errors, []);
    console.log(
      "Verified 360px settings, 44px controls, legacy migration, live in-match settings, and reload.",
    );
  } finally {
    await page.close();
  }
}
