export type HapticEvent = "grooveTick" | "wallPlaced" | "keyWall" | "invalid" | "turnReady" | "win" | "lose";
type Intensity = "light" | "medium" | "heavy";
type Pulse = Intensity | "warning" | "selection";
type NativeFeedback = {
  impact: (intensity: Intensity) => Promise<void>;
  warning: () => Promise<void>;
  selection: () => Promise<void>;
};
type Options = {
  native?: NativeFeedback;
  vibrate?: (pattern: number | number[]) => void;
  now?: () => number;
};

const grooveInterval = 45;
const patterns: Record<
  HapticEvent,
  { pulse: Pulse; follow?: { pulse: Intensity; delay: number }; web: number | number[] }
> = {
  grooveTick: { pulse: "light", web: 7 },
  wallPlaced: { pulse: "medium", web: 20 },
  keyWall: { pulse: "heavy", follow: { pulse: "light", delay: 80 }, web: [30, 50, 9] },
  invalid: { pulse: "warning", web: [15, 35, 15] },
  turnReady: { pulse: "selection", web: 8 },
  win: { pulse: "heavy", follow: { pulse: "heavy", delay: 120 }, web: [30, 90, 30] },
  lose: { pulse: "light", web: 10 },
};

export function createHapticFeedback({ native, vibrate, now = () => performance.now() }: Options) {
  let enabled = true;
  let lastGroove = -Infinity;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  function run(pulse: Pulse) {
    if (!native) return;
    const result =
      pulse === "warning"
        ? native.warning()
        : pulse === "selection"
          ? native.selection()
          : native.impact(pulse);
    void result.catch(() => undefined);
  }

  return {
    setEnabled(value: boolean) {
      if (value === enabled) return;
      enabled = value;
      if (enabled) return;
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      vibrate?.(0);
    },
    play(event: HapticEvent) {
      if (!enabled) return;
      if (event === "grooveTick") {
        const time = now();
        if (time - lastGroove < grooveInterval) return;
        lastGroove = time;
      }
      const pattern = patterns[event];
      if (!native) {
        vibrate?.(pattern.web);
        return;
      }
      run(pattern.pulse);
      const follow = pattern.follow;
      if (follow) {
        const timer = setTimeout(() => {
          timers.delete(timer);
          if (enabled) run(follow.pulse);
        }, follow.delay);
        timers.add(timer);
      }
    },
  };
}
