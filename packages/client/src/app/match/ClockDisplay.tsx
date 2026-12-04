import { useEffect, useState } from "react";
import type { Side } from "@obelisk/engine";
import { clockRefreshMs, formatSeconds, SECOND, timeLeft } from "./clock";
import type { ClockState } from "./clock";
import { SIDE_NAMES } from "./LocalMatch";

export function ClockDisplay({ side, clock }: { side: Side; clock: ClockState }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (clock.active !== side) return;
    const update = () => setNow(performance.now());
    update();
    const id = window.setInterval(update, clockRefreshMs);
    return () => window.clearInterval(id);
  }, [clock, side]);

  const remaining = timeLeft(clock, side, now);
  const active = clock.active === side;
  const warning =
    active && remaining < 10 * SECOND ? "critical" : active && remaining < 20 * SECOND ? "low" : undefined;
  return (
    <span className="duel-clock" role="timer" aria-label={`${SIDE_NAMES[side]} clock`} data-warning={warning}>
      {formatSeconds(Math.ceil(remaining / SECOND))}
    </span>
  );
}
