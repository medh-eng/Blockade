import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { boardEvents } from "../board/events";
import type { MatchCue } from "../app/match/MatchSource";
import { createHapticFeedback } from "./feedback";
import type { HapticEvent } from "./feedback";

const intensity = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };
const native = Capacitor.isNativePlatform()
  ? {
      impact: (level: keyof typeof intensity) => Haptics.impact({ style: intensity[level] }),
      warning: () => Haptics.notification({ type: NotificationType.Warning }),
      async selection() {
        await Haptics.selectionStart();
        try {
          await Haptics.selectionChanged();
        } finally {
          await Haptics.selectionEnd();
        }
      },
    }
  : undefined;

export const haptics = createHapticFeedback({
  native,
  vibrate:
    !native && typeof navigator.vibrate === "function"
      ? (pattern) => {
          navigator.vibrate(pattern);
        }
      : undefined,
});

const matchEvents: Partial<Record<MatchCue, HapticEvent>> = {
  wallDrop: "wallPlaced",
  detour: "keyWall",
  invalid: "invalid",
  turnReady: "turnReady",
  victory: "win",
  defeat: "lose",
};

export function playMatchHaptic(cue: MatchCue) {
  const event = matchEvents[cue];
  if (event) haptics.play(event);
}

export function bindBoardHaptics() {
  for (const event of ["grooveTick", "invalid"] as const) {
    boardEvents.addEventListener(event, () => haptics.play(event));
  }
}
