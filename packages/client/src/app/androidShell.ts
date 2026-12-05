import { useEffect, useEffectEvent } from "react";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

const isAndroid = () => Capacitor.getPlatform() === "android";

export function useAndroidBack(onBack: () => void) {
  const handleBack = useEffectEvent(onBack);
  useEffect(() => {
    if (!isAndroid()) return;
    let active = true;
    const listener = NativeApp.addListener("backButton", () => {
      if (active) handleBack();
    });
    void listener.catch((error: unknown) => console.error("Could not listen for Android Back", error));
    return () => {
      active = false;
      void listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, []);
}

export function useAndroidSystemBars() {
  useEffect(() => {
    if (!isAndroid()) return;
    const root = document.documentElement;
    function syncStyle() {
      const theme = getComputedStyle(root);
      const useDarkIcons = theme.colorScheme === "light";
      // Modern Android uses the WebView background. The color call covers older versions.
      void Promise.all([
        StatusBar.setStyle({ style: useDarkIcons ? Style.Light : Style.Dark }),
        StatusBar.setBackgroundColor({ color: theme.getPropertyValue("--bg").trim() }),
        SystemBars.setStyle({ style: useDarkIcons ? SystemBarsStyle.Light : SystemBarsStyle.Dark }),
      ]).catch((error: unknown) => console.error("Could not style Android system bars", error));
    }

    syncStyle();
    const observer = new MutationObserver(syncStyle);
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
}
