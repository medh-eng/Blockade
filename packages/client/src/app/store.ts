import { create } from "zustand";
import type { RuleSet } from "@obelisk/engine";
import { LocalMatch } from "./match/LocalMatch";
import { configureSound } from "../audio";
import { defaultSettings } from "./settings";
import type { Settings } from "./settings";
import { createSettingsStorage } from "./storage";
import type { MatchSource } from "./match/MatchSource";

export type Screen = "home" | "match" | "settings";
type AppState = {
  screen: Screen;
  match: MatchSource | null;
  scenarioMode: boolean;
  ruleSet: RuleSet["id"];
  settings: Settings;
  changeScreen: (screen: Screen) => void;
  selectRules: (ruleSet: RuleSet["id"]) => void;
  startDuel: () => void;
  setSetting: <Key extends keyof Settings>(key: Key, value: Settings[Key]) => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  ruleSet: "classic",
  settings: { ...defaultSettings },
  changeScreen: (screen) => set({ screen }),
  selectRules: (ruleSet) => set({ ruleSet }),
  startDuel: () => set({ match: new LocalMatch({ ruleSet: get().ruleSet }), scenarioMode: false }),
  setSetting: (key, value) =>
    set(({ settings }) => (settings[key] === value ? {} : { settings: { ...settings, [key]: value } })),
}));

export async function initializeSettings() {
  const storage = createSettingsStorage();
  const settings = await storage.load();
  useAppStore.setState({ settings });
  configureSound(settings.soundOn, settings.sfxVolume);
  useAppStore.subscribe((state, previous) => {
    if (state.settings === previous.settings) return;
    configureSound(state.settings.soundOn, state.settings.sfxVolume);
    void storage.save(state.settings);
  });
}
