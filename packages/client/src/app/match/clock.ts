import type { Side } from "@obelisk/engine";

export const SECOND = 1000;
export const clockRefreshMs = 100;
const minute = 60 * SECOND;
export const timeControls = {
  untimed: { label: "Untimed", notation: "untimed", initial: 0, increment: 0 },
  sprint: { label: "Sprint 1|2", notation: "1|2", initial: minute, increment: 2 * SECOND },
  blitz: { label: "Blitz 3|2", notation: "3|2", initial: 3 * minute, increment: 2 * SECOND },
  classic: { label: "Classic 5|3", notation: "5|3", initial: 5 * minute, increment: 3 * SECOND },
} as const;

export type TimeControl = keyof typeof timeControls;
export type ClockState = Readonly<{
  remaining: readonly [number, number];
  active: Side | null;
  since: number;
}>;

export function timeLeft(clock: ClockState, side: Side, now: number) {
  const elapsed = clock.active === side ? Math.max(0, now - clock.since) : 0;
  return Math.max(0, clock.remaining[side] - elapsed);
}

export function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Uses monotonic timestamps supplied by the match controller. */
export class ChessClock {
  private clock: ClockState;
  private readonly increment: number;
  private readonly onTimeout: (loser: Side, deadline: number) => void;

  constructor(
    control: { initial: number; increment: number },
    onTimeout: (loser: Side, deadline: number) => void,
  ) {
    this.clock = { remaining: [control.initial, control.initial], active: null, since: 0 };
    this.increment = control.increment;
    this.onTimeout = onTimeout;
  }

  state() {
    return this.clock;
  }

  resume(side: Side, now: number) {
    if (this.clock.active === null && this.clock.remaining[side] > 0) {
      this.clock = { ...this.clock, active: side, since: now };
    }
  }

  pause(now: number) {
    if (this.clock.active === null) return;
    this.clock = {
      remaining: [timeLeft(this.clock, 0, now), timeLeft(this.clock, 1, now)],
      active: null,
      since: now,
    };
  }

  tick(now: number) {
    const side = this.clock.active;
    if (side === null || timeLeft(this.clock, side, now) > 0) return false;
    const deadline = this.clock.since + this.clock.remaining[side];
    this.pause(deadline);
    this.onTimeout(side, deadline);
    return true;
  }

  completeTurn(side: Side, next: Side | null, now: number) {
    if (this.clock.active !== side || this.tick(now)) return;
    const remaining: [number, number] = [timeLeft(this.clock, 0, now), timeLeft(this.clock, 1, now)];
    remaining[side] += this.increment;
    this.clock = { remaining, active: next, since: now };
  }
}
