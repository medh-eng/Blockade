import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { boardEvents } from "../board/events";
import { AudioEngine } from "./AudioEngine";

const base = new URL(import.meta.env.BASE_URL, document.baseURI);
export const audio = new AudioEngine(() => new AudioContext(), new URL("audio/", base));

export function bindAudio({ scenario }: { scenario: boolean }) {
  let foreground = true;
  const update = () => audio.setActive(foreground && !document.hidden);
  document.addEventListener("visibilitychange", update);
  if (Capacitor.isNativePlatform()) {
    void CapacitorApp.addListener("pause", () => {
      foreground = false;
      update();
    });
    void CapacitorApp.addListener("resume", () => {
      foreground = true;
      update();
    });
  }
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.isTrusted && event.pointerType === "mouse") audio.unlock();
    },
    true,
  );
  document.addEventListener(
    "pointerup",
    (event) => {
      if (event.isTrusted) audio.unlock();
    },
    true,
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.isTrusted) audio.unlock();
    },
    true,
  );
  document.addEventListener(
    "click",
    (event) => {
      if (!event.isTrusted) return;
      audio.unlock();
      if (!scenario && event.target instanceof Element && event.target.closest("button:not(:disabled)")) {
        audio.play("uiTap");
      }
    },
    true,
  );
  if (!scenario) {
    for (const name of ["grooveTick", "wallPick", "invalid"] as const) {
      boardEvents.addEventListener(name, () => audio.play(name));
    }
  }
}
