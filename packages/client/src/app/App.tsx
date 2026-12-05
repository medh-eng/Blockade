import { useEffect, useState } from "react";
import { App as NativeApp } from "@capacitor/app";
import { useAndroidBack, useAndroidSystemBars } from "./androidShell";
import { MatchSetup } from "./match/MatchSetup";
import { MatchScreen } from "./match/MatchScreen";
import { useAppStore } from "./store";
import { SettingsScreen } from "./SettingsScreen";
import type { Screen } from "./store";

const marker = "obeliskScreen";

function homeUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("scenario");
  return url;
}

export function prepareNavigation(scenario: boolean) {
  const state = { ...window.history.state, [marker]: "home" };
  const url = window.location.href;
  window.history.replaceState(state, "", homeUrl());
  if (scenario) window.history.pushState({ [marker]: "match" }, "", url);
}

function enter(screen: Exclude<Screen, "home">) {
  if (useAppStore.getState().screen !== screen) {
    window.history.pushState({ [marker]: screen }, "", homeUrl());
  }
  useAppStore.getState().changeScreen(screen);
}

function goHome() {
  if (useAppStore.getState().screen === "home") return;
  window.history.back();
}

function Brand() {
  return (
    <header className="brand">
      <span className="brand-symbol" aria-hidden="true" />
      <div className="brand-text">
        <span>OBELISK</span>
        <small className="build-stamp">Build {__BUILD__}</small>
      </div>
    </header>
  );
}

function Home() {
  const setup = useAppStore((state) => state.setup);
  const flipBoard = useAppStore((state) => state.settings.flipBoard);
  const [setupOpen, setSetupOpen] = useState(false);
  const startDuel = useAppStore((state) => state.startDuel);
  const match = useAppStore((state) => state.match);
  const scenarioMode = useAppStore((state) => state.scenarioMode);
  const canResume = match !== null && match.state().game.result === null && !scenarioMode;

  return (
    <main className="launcher" data-screen="home">
      <Brand />
      <section className="launcher-panel" aria-labelledby="launch-title">
        <p className="eyebrow">LOCAL TWO-PLAYER</p>
        <h1 id="launch-title">PASS &amp; PLAY</h1>
        <button type="button" className="shell-button shell-primary" onClick={() => setSetupOpen(true)}>
          Start duel
        </button>
        {canResume && (
          <button type="button" className="shell-button" onClick={() => enter("match")}>
            Resume duel
          </button>
        )}
        <button className="shell-button" type="button" onClick={() => enter("settings")}>
          Settings
        </button>
      </section>
      {setupOpen && (
        <MatchSetup
          options={{ ...setup, flipBoard }}
          onClose={() => setSetupOpen(false)}
          onStart={(options) => {
            startDuel(options);
            enter("match");
          }}
        />
      )}
    </main>
  );
}

export function App() {
  const screen = useAppStore((state) => state.screen);
  const match = useAppStore((state) => state.match);
  const scenarioMode = useAppStore((state) => state.scenarioMode);

  useAndroidSystemBars();
  useAndroidBack(() => {
    const current = useAppStore.getState().screen;
    if (current === "settings") goHome();
    if (current === "home") {
      const setup = document.querySelector("dialog[open]");
      if (setup) {
        setup.dispatchEvent(new Event("cancel", { cancelable: true }));
        return;
      }
      void NativeApp.exitApp().catch((error: unknown) => console.error("Could not exit Obelisk", error));
    }
  });

  useEffect(() => {
    const restore = (event: PopStateEvent) => {
      const state = useAppStore.getState();
      const next = event.state?.[marker];
      state.changeScreen(next === "settings" || (next === "match" && state.match) ? next : "home");
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  if (screen === "settings") return <SettingsScreen onBack={goHome} />;
  if (screen === "match" && match)
    return (
      <MatchScreen
        source={match}
        scenario={scenarioMode}
        onHome={goHome}
        onSettings={() => enter("settings")}
      />
    );
  return <Home />;
}
