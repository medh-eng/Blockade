import { create } from "zustand";
import type { SetupOptions } from "./match/MatchSetup";
import { saveMatchRecord } from "./storage";
import { LocalMatch } from "./match/LocalMatch";
import type { MatchSource } from "./match/MatchSource";

export type Screen = "home" | "match" | "settings";
type AppState = {
  screen: Screen;
  match: MatchSource | null;
  scenarioMode: boolean;
  setup: SetupOptions;
  settings: { sound: boolean; confirmPlacement: boolean };
  changeScreen: (screen: Screen) => void;
  startDuel: (setup: SetupOptions) => void;
  toggleSound: () => void;
  toggleConfirmPlacement: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  setup: { ruleSet: "classic", timeControl: "untimed", flipBoard: false },
  settings: { sound: true, confirmPlacement: false },
  changeScreen: (screen) => set({ screen }),
  startDuel: (setup) =>
    set({ setup, match: new LocalMatch({ ...setup, onRecord: saveMatchRecord }), scenarioMode: false }),
  toggleConfirmPlacement: () =>
    set(({ settings }) => ({ settings: { ...settings, confirmPlacement: !settings.confirmPlacement } })),
  toggleSound: () => set(({ settings }) => ({ settings: { ...settings, sound: !settings.sound } })),
}));
