import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { clockRefreshMs } from "./clock";
import type { MatchSource } from "./MatchSource";

export function useMatchClock(source: MatchSource, ticking: boolean) {
  useEffect(() => {
    let mounted = true;
    let foreground = true;
    const sync = () => {
      if (mounted) source.setClockRunning?.(foreground && !document.hidden);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    const native = Capacitor.isNativePlatform()
      ? App.addListener("appStateChange", ({ isActive }) => {
          foreground = isActive;
          sync();
        })
      : undefined;
    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", sync);
      source.setClockRunning?.(false);
      if (native) void native.then((handle) => handle.remove());
    };
  }, [source]);

  useEffect(() => {
    if (!ticking || !source.tickClock) return;
    const id = window.setInterval(() => source.tickClock?.(), clockRefreshMs);
    return () => window.clearInterval(id);
  }, [source, ticking]);
}
