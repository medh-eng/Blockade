import { create } from "zustand";
import type { RuleSet } from "@obelisk/engine";
import { LocalMatch } from "./match/LocalMatch";
import type { MatchSource } from "./match/MatchSource";

export type Screen = "home" | "match" | "settings";
type AppState = {
  screen: Screen;
  match: MatchSource | null;
  scenarioMode: boolean;
  ruleSet: RuleSet["id"];
  settings: {
    soundOn: boolean;
    hapticsOn: boolean;
    sfxVolume: number;
    uiVolume: number;
    musicVolume: number;
    confirmPlacement: boolean;
  };
  changeScreen: (screen: Screen) => void;
  selectRules: (ruleSet: RuleSet["id"]) => void;
  startDuel: () => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
  setAudioVolume: (bus: "sfxVolume" | "uiVolume" | "musicVolume", volume: number) => void;
  toggleConfirmPlacement: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  ruleSet: "classic",
  settings: {
    soundOn: true,
    hapticsOn: true,
    sfxVolume: 1,
    uiVolume: 1,
    musicVolume: 1,
    confirmPlacement: false,
  },
  changeScreen: (screen) => set({ screen }),
  selectRules: (ruleSet) => set({ ruleSet }),
  startDuel: () => set({ match: new LocalMatch({ ruleSet: get().ruleSet }), scenarioMode: false }),
  toggleConfirmPlacement: () =>
    set(({ settings }) => ({ settings: { ...settings, confirmPlacement: !settings.confirmPlacement } })),
  setAudioVolume: (bus, volume) =>
    set(({ settings }) => ({ settings: { ...settings, [bus]: Math.max(0, Math.min(1, volume)) } })),
  toggleHaptics: () => set(({ settings }) => ({ settings: { ...settings, hapticsOn: !settings.hapticsOn } })),
  toggleSound: () => set(({ settings }) => ({ settings: { ...settings, soundOn: !settings.soundOn } })),
}));
