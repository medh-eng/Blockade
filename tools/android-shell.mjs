import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

export async function verifyAndroidShell(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height }, colorScheme: "dark" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  try {
    await page.addInitScript(() => {
      const calls = [];
      const callbacks = new Map();
      const methods = {
        App: { addListener: "callback", removeListener: "promise", exitApp: "promise" },
        Preferences: { get: "promise", set: "promise" },
        Haptics: { notification: "promise", impact: "promise" },
        KeepAwake: { keepAwake: "promise", allowSleep: "promise" },
        StatusBar: { setStyle: "promise", setBackgroundColor: "promise" },
        SystemBars: { setStyle: "promise" },
      };
      window.androidBridge = {};
      window.nativeShell = {
        calls,
        back: () =>
          callbacks.forEach(({ eventName, callback }) => {
            if (eventName === "backButton") callback({ canGoBack: true });
          }),
      };
      window.Capacitor = {
        PluginHeaders: Object.entries(methods).map(([name, entries]) => ({
          name,
          methods: Object.entries(entries).map(([name, rtype]) => ({ name, rtype })),
        })),
        nativeCallback(plugin, method, options, callback) {
          calls.push([plugin, method, options]);
          const id = String(calls.length);
          callbacks.set(id, { eventName: options.eventName, callback });
          return id;
        },
        async nativePromise(plugin, method, options) {
          calls.push([plugin, method, options]);
          if (method === "removeListener") callbacks.delete(options.callbackId);
          if (plugin === "Preferences" && method === "get") return { value: null };
        },
      };
      document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.style.setProperty("--safe-area-inset-top", "32px");
        document.documentElement.style.setProperty("--safe-area-inset-bottom", "24px");
      });
    });

    await page.route("**/audio/sfx/*", (route) => route.fulfill({ status: 204 }));
    const back = () => page.evaluate(() => window.nativeShell.back());
    const call = (plugin, method) =>
      page.waitForFunction(
        ([plugin, method]) => window.nativeShell.calls.some(([p, m]) => p === plugin && m === method),
        [plugin, method],
      );

    await page.goto(address);
    await call("App", "addListener");
    await call("StatusBar", "setStyle");
    await page.getByRole("button", { name: "Settings" }).click();
    await back();
    await page.getByRole("heading", { name: "Pass & Play" }).waitFor();
    await back();
    await call("App", "exitApp");
    await page.getByRole("button", { name: "Start duel" }).click();
    await page.getByRole("button", { name: "Play duel" }).click();
    await page.locator('[data-ready="true"]').waitFor();
    await call("KeepAwake", "keepAwake");

    const heading = await page.getByRole("heading", { name: "Classic duel" }).boundingBox();
    const controls = await page.getByRole("navigation", { name: "Match controls" }).boundingBox();
    assert.ok(heading && controls && heading.y >= 32 && controls.y + controls.height <= height - 24);

    await page.getByRole("button", { name: "Menu" }).click();
    await back();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await back();
    const dialog = page.getByRole("dialog", { name: "Leave match?" });
    await dialog.waitFor();
    assert.equal(
      await dialog
        .getByRole("button", { name: "Keep playing" })
        .evaluate((button) => button === document.activeElement),
      true,
    );
    await page.screenshot({ path: fileURLToPath(new URL("android-leave-match-412x915.png", output)) });
    await dialog.getByRole("button", { name: "Keep playing" }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(() => window.nativeShell.calls.some(([, m]) => m === "allowSleep")),
      false,
    );

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Sandstone" }).click();
    await back();
    await page.waitForFunction(() =>
      window.nativeShell.calls.some(
        ([p, m, args]) => p === "StatusBar" && m === "setBackgroundColor" && args.color === "#efe6d6",
      ),
    );
    assert.ok(
      await page.evaluate(() =>
        window.nativeShell.calls.some(
          ([p, m, args]) => p === "SystemBars" && m === "setStyle" && args.style === "LIGHT",
        ),
      ),
    );

    await back();
    await dialog.getByRole("button", { name: "Leave match" }).click();
    await page.getByRole("heading", { name: "Pass & Play" }).waitFor();
    await call("KeepAwake", "allowSleep");
    await page.getByRole("button", { name: "Resume duel" }).click();
    await page.getByRole("heading", { name: "Classic duel" }).waitFor();
    await page.getByRole("button", { name: "Resign" }).click();
    await page.getByRole("button", { name: "Confirm resignation" }).click();
    await page.waitForFunction(
      () => window.nativeShell.calls.filter(([, m]) => m === "allowSleep").length === 2,
    );
    assert.deepEqual(errors, []);
    console.log("Android shell verified with a mocked Capacitor bridge.");
  } finally {
    await page.close();
  }
}

export async function verifyWebWakeLock(browser, address, phone) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height } });
  try {
    await page.addInitScript(() => {
      window.wakeLockRequests = [];
      Object.defineProperty(navigator, "wakeLock", {
        value: {
          request: (type) => new Promise((resolve) => window.wakeLockRequests.push({ type, resolve })),
        },
      });
    });
    await page.goto(address);
    await page.getByRole("button", { name: "Start duel" }).click();
    await page.getByRole("button", { name: "Play duel" }).click();
    await page.waitForFunction(() => window.wakeLockRequests.length === 1);
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Home" }).click();
    await page.getByRole("heading", { name: "Pass & Play" }).waitFor();
    assert.equal(await page.evaluate(() => window.wakeLockRequests[0].type), "screen");
    await page.evaluate(() => {
      window.wakeLockRequests[0].resolve({
        release: async () => {
          window.wakeLockReleased = true;
        },
      });
    });
    await page.waitForFunction(() => window.wakeLockReleased === true);
    console.log("Web screen wake lock released after leaving during acquisition.");
  } finally {
    await page.close();
  }
}
