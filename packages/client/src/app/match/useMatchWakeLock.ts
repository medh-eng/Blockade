import { useEffect } from "react";
import { KeepAwake } from "@capacitor-community/keep-awake";
import { Capacitor } from "@capacitor/core";

let nativeWakeChange = Promise.resolve();

function setNativeWakeLock(awake: boolean) {
  // Leaving and immediately resuming should apply the two native requests in order.
  nativeWakeChange = nativeWakeChange
    .then(() => (awake ? KeepAwake.keepAwake() : KeepAwake.allowSleep()))
    .catch((error: unknown) => console.error("Could not update Android screen wake lock", error));
}

export function useMatchWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (Capacitor.getPlatform() === "android") {
      setNativeWakeLock(true);
      return () => setNativeWakeLock(false);
    }
    if (!navigator.wakeLock) return;

    let sentinel: WakeLockSentinel | undefined;
    let acquiring = false;
    let active = true;

    async function sync() {
      if (document.visibilityState !== "visible" || acquiring || (sentinel && !sentinel.released)) return;
      acquiring = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (active && document.visibilityState === "visible") sentinel = lock;
        else await lock.release();
      } catch {
        // The browser may deny a lock when hidden or low on battery.
      } finally {
        acquiring = false;
      }
    }

    void sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", sync);
      void sentinel?.release().catch(() => {});
    };
  }, [enabled]);
}
