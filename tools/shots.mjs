import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";
import { verifyAndroidShell, verifyWebWakeLock } from "./android-shell.mjs";
import { verifyThemes } from "./themes.mjs";
import { themes } from "../packages/client/src/theme/palettes.ts";
import { verifyWallPlacement } from "./wall-drag.mjs";
import { verifySettings } from "./settings.mjs";
import { verifyClocks } from "./clocks.mjs";
import { verifyPathSight } from "./path-sight.mjs";
import { verifySoundBoard } from "./sound-board.mjs";
import { verifyHaptics } from "./haptics.mjs";
import { SCENARIOS } from "../packages/client/src/scenarios/index.ts";

const output = new URL("../artifacts/shots/", import.meta.url);
const phone = { width: 412, height: 915, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const openingSizes = [
  { ...phone, width: 360, height: 640 },
  { ...phone, width: 360, height: 800 },
  { width: 1280, height: 800, deviceScaleFactor: 1, hasTouch: false, isMobile: false },
];

async function takeShot(browser, address, scenario, theme, { width, height, ...device }) {
  const page = await browser.newPage({ ...device, viewport: { width, height }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  try {
    const url = new URL(address);
    url.searchParams.set("scenario", scenario);
    url.searchParams.set("theme", theme);
    await page.goto(url.href);
    await page.locator('[data-ready="true"]').waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const fits = await page.evaluate(() => {
      const root = document.documentElement;
      const match = document.querySelector('[data-screen="match"]');
      return (
        match &&
        root.scrollWidth <= window.innerWidth &&
        root.scrollHeight <= window.innerHeight &&
        match.scrollWidth <= match.clientWidth &&
        match.scrollHeight <= match.clientHeight
      );
    });
    if (!fits) throw new Error(`Scenario "${scenario}" overflows at ${width}×${height}.`);
    const sharp = await page.locator('[data-ready="true"] canvas').evaluate((canvas) => {
      const bounds = canvas.getBoundingClientRect();
      const resolution = Math.min(window.devicePixelRatio, 2);
      return (
        Math.abs(canvas.width - bounds.width * resolution) <= 1 &&
        Math.abs(canvas.height - bounds.height * resolution) <= 1
      );
    });
    if (!sharp)
      throw new Error(`Scenario "${scenario}" canvas has the wrong resolution at ${width}×${height}.`);
    if (errors.length) throw new Error(`Scenario "${scenario}" reported: ${errors.join("; ")}`);

    const filename = `${theme}-${scenario}-${width}x${height}.png`;
    await page.screenshot({ path: fileURLToPath(new URL(filename, output)), animations: "disabled" });
    console.log(filename);
  } finally {
    await page.close();
  }
}

await mkdir(output, { recursive: true });
const server = await preview({
  root: fileURLToPath(new URL("../packages/client/", import.meta.url)),
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});

try {
  const address = server.resolvedUrls?.local[0];
  if (!address) throw new Error("Vite preview did not provide a local URL.");
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  try {
    for (const theme of Object.keys(themes)) {
      for (const { name } of SCENARIOS) {
        await takeShot(browser, address, name, theme, phone);
      }
      await verifyWallPlacement(browser, address, phone, output, theme);
      for (const viewport of openingSizes) {
        await takeShot(browser, address, "opening", theme, viewport);
      }
      await takeShot(browser, address, "victory", theme, openingSizes[0]);
    }
    await verifySoundBoard(browser, address, phone, output);
    await verifyHaptics(browser, address, phone, output);
    await verifyPathSight(browser, address, phone);
    await verifySettings(browser, address, phone, output);
    await verifyClocks(browser, address, phone, output);
    await verifyThemes(browser, address, phone, output);
    await verifyAndroidShell(browser, address, phone, output);
    await verifyWebWakeLock(browser, address, phone);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
