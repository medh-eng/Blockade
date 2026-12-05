import { create } from "zustand";
import type { SetupOptions } from "./match/MatchSetup";
import { LocalMatch } from "./match/LocalMatch";
import { configureSound } from "../audio";
import { setThemePreference, watchSystemTheme } from "../theme/preference";
import { defaultSettings } from "./settings";
import type { Settings } from "./settings";
import { createSettingsStorage, saveMatchRecord } from "./storage";
import type { WallDraft } from "./match/useWallPlacement";
import type { MatchSource } from "./match/MatchSource";

export type Screen = "home" | "match" | "settings";
type AppState = {
  screen: Screen;
  match: MatchSource | null;
  scenarioMode: boolean;
  scenarioDraft?: WallDraft;
  setup: SetupOptions;
  settings: Settings;
  changeScreen: (screen: Screen) => void;
  startDuel: (setup: SetupOptions) => void;
  setSetting: <Key extends keyof Settings>(key: Key, value: Settings[Key]) => void;
};

export const useAppStore = create<AppState>((set) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  setup: { ruleSet: "classic", timeControl: "untimed", flipBoard: false },
  settings: { ...defaultSettings },
  changeScreen: (screen) => set({ screen }),
  startDuel: (setup) => set(({ settings }) => ({
    setup,
    settings: { ...settings, flipBoard: setup.flipBoard },
    match: new LocalMatch({ ...setup, onRecord: saveMatchRecord }),
    scenarioMode: false,
    scenarioDraft: undefined,
  })),
  setSetting: (key, value) =>
    set(({ settings }) => (settings[key] === value ? {} : { settings: { ...settings, [key]: value } })),
}));

export async function initializeSettings() {
  const storage = createSettingsStorage();
  const settings = await storage.load();
  useAppStore.setState({ settings });
  configureSound(settings.soundOn, settings.sfxVolume);
  setThemePreference(settings.theme, true);
  watchSystemTheme(() => useAppStore.getState().settings.theme);
  useAppStore.subscribe((state, previous) => {
    if (state.settings === previous.settings) return;
    configureSound(state.settings.soundOn, state.settings.sfxVolume);
    if (state.settings.theme !== previous.settings.theme) setThemePreference(state.settings.theme);
    void storage.save(state.settings);
  });
}
