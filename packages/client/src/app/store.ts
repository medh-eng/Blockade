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
  settings: { sound: boolean; confirmPlacement: boolean; reducedMotion: boolean; batterySaver: boolean };
  changeScreen: (screen: Screen) => void;
  selectRules: (ruleSet: RuleSet["id"]) => void;
  startDuel: () => void;
  toggleSound: () => void;
  toggleConfirmPlacement: () => void;
  toggleReducedMotion: () => void;
  toggleBatterySaver: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  ruleSet: "classic",
  settings: { sound: true, confirmPlacement: false, reducedMotion: false, batterySaver: false },
  changeScreen: (screen) => set({ screen }),
  selectRules: (ruleSet) => set({ ruleSet }),
  startDuel: () => set({ match: new LocalMatch({ ruleSet: get().ruleSet }), scenarioMode: false }),
  toggleConfirmPlacement: () =>
    set(({ settings }) => ({ settings: { ...settings, confirmPlacement: !settings.confirmPlacement } })),
  toggleReducedMotion: () =>
    set(({ settings }) => ({ settings: { ...settings, reducedMotion: !settings.reducedMotion } })),
  toggleBatterySaver: () =>
    set(({ settings }) => ({ settings: { ...settings, batterySaver: !settings.batterySaver } })),
  toggleSound: () => set(({ settings }) => ({ settings: { ...settings, sound: !settings.sound } })),
}));
