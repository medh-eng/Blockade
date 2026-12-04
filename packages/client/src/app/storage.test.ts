import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultSettings } from "./settings.ts";
import { createSettingsStorage, settingsKey } from "./storage.ts";

test("reads the legacy key and saves the latest preference across fresh readers", async () => {
  const map = new Map([["obelisk.settings.v1", JSON.stringify({ sound: false })]]);
  const writes: number[] = [];
  const backend = {
    get: async (key: string) => map.get(key) ?? null,
    set: async (key: string, value: string) => {
      const settings = JSON.parse(value);
      writes.push(settings.settings.sfxVolume);
      map.set(key, value);
    },
  };
  const storage = createSettingsStorage(backend);
  assert.equal((await storage.load()).soundOn, false);
  await Promise.all([
    storage.save({ ...defaultSettings, sfxVolume: 0.2 }),
    storage.save({ ...defaultSettings, sfxVolume: 0.7, leftHandedTray: true }),
  ]);
  assert.deepEqual(writes, [0.2, 0.7]);
  assert.equal(JSON.parse(map.get(settingsKey) ?? "").version, 2);
  assert.deepEqual(await createSettingsStorage(backend).load(), {
    ...defaultSettings,
    sfxVolume: 0.7,
    leftHandedTray: true,
  });
});

test("storage denial falls back to defaults and later writes can still succeed", async () => {
  let fail = true;
  let saved: string | null = null;
  const storage = createSettingsStorage({
    get: async () => {
      if (fail) throw new Error("Storage is unavailable");
      return saved;
    },
    set: async (_key, value) => {
      if (fail) throw new Error("Storage is unavailable");
      saved = value;
    },
  });
  assert.deepEqual(await storage.load(), defaultSettings);
  await storage.save({ ...defaultSettings, soundOn: false });
  fail = false;
  await storage.save({ ...defaultSettings, reducedMotion: true });
  assert.equal((await storage.load()).reducedMotion, true);
});
