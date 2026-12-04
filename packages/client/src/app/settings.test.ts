import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultSettings, parseSettings } from "./settings.ts";

test("migrates the older sound and volume fields with the previous theme choice", () => {
  const legacy = JSON.stringify({
    version: 1,
    settings: { sound: false, volume: 0.4, confirmPlacement: true },
  });
  assert.deepEqual(parseSettings(legacy, "sandstone"), {
    ...defaultSettings,
    soundOn: false,
    sfxVolume: 0.4,
    confirmPlacement: true,
    theme: "sandstone",
  });
});

test("keeps valid preferences, repairs invalid fields, and handles corrupted data", () => {
  const saved = JSON.stringify({
    version: 2,
    settings: {
      moveDots: false,
      leftHandedTray: true,
      reducedMotion: true,
      uiVolume: 2,
      musicVolume: -1,
      sfxVolume: "loud",
      pathSight: "off",
      theme: "unknown",
    },
  });
  assert.deepEqual(parseSettings(saved), {
    ...defaultSettings,
    moveDots: false,
    leftHandedTray: true,
    reducedMotion: true,
    musicVolume: 0,
  });
  assert.deepEqual(parseSettings("{"), defaultSettings);
  assert.deepEqual(
    parseSettings(JSON.stringify({ version: 99, settings: { soundOn: false } })),
    defaultSettings,
  );
});
