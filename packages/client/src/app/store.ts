import { create } from "zustand";
import type { RuleSet } from "@obelisk/engine";
import { LocalMatch } from "./match/LocalMatch";
import type { WallDraft } from "./match/useWallPlacement";
import type { MatchSource } from "./match/MatchSource";

export type Screen = "home" | "match" | "settings";
type AppState = {
  screen: Screen;
  match: MatchSource | null;
  scenarioMode: boolean;
  scenarioDraft?: WallDraft;
  ruleSet: RuleSet["id"];
  settings: { sound: boolean; confirmPlacement: boolean; pathSight: boolean };
  changeScreen: (screen: Screen) => void;
  selectRules: (ruleSet: RuleSet["id"]) => void;
  startDuel: () => void;
  toggleSound: () => void;
  toggleConfirmPlacement: () => void;
  togglePathSight: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  screen: "home",
  match: null,
  scenarioMode: false,
  ruleSet: "classic",
  settings: { sound: true, confirmPlacement: false, pathSight: true },
  changeScreen: (screen) => set({ screen }),
  selectRules: (ruleSet) => set({ ruleSet }),
  startDuel: () =>
    set({ match: new LocalMatch({ ruleSet: get().ruleSet }), scenarioMode: false, scenarioDraft: undefined }),
  toggleConfirmPlacement: () =>
    set(({ settings }) => ({ settings: { ...settings, confirmPlacement: !settings.confirmPlacement } })),
  togglePathSight: () =>
    set(({ settings }) => ({ settings: { ...settings, pathSight: !settings.pathSight } })),
  toggleSound: () => set(({ settings }) => ({ settings: { ...settings, sound: !settings.sound } })),
}));
