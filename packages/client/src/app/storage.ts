import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { parseSettings, settingsVersion } from "./settings.ts";
import type { Settings } from "./settings.ts";

export const settingsKey = "obelisk.settings";
const legacySettingsKey = "obelisk.settings.v1";
const legacyThemeKey = "obelisk.theme";

type StorageBackend = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
};

function browserStorage(): StorageBackend {
  return {
    get: async (key) => localStorage.getItem(key),
    set: async (key, value) => localStorage.setItem(key, value),
  };
}

function platformStorage(): StorageBackend {
  const web = browserStorage();
  if (!Capacitor.isNativePlatform()) return web;
  return {
    get: async (key) => (await Preferences.get({ key })).value ?? (await web.get(key)),
    set: (key, value) => Preferences.set({ key, value }),
  };
}

export function createSettingsStorage(backend = platformStorage()) {
  let pending = Promise.resolve();
  const read = (key: string) => backend.get(key).catch(() => null);
  return {
    async load() {
      const current = await read(settingsKey);
      const [previous, theme] = await Promise.all([
        current === null ? read(legacySettingsKey) : null,
        read(legacyThemeKey),
      ]);
      return parseSettings(current ?? previous, theme);
    },
    save(settings: Settings) {
      const value = JSON.stringify({ version: settingsVersion, settings });
      // Preferences writes can overlap when a slider changes quickly.
      pending = pending.then(() => backend.set(settingsKey, value)).catch(() => undefined);
      return pending;
    },
  };
}
