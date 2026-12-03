import { useEffect } from "react";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { RULE_NAMES } from "./match/LocalMatch";
import { MatchScreen } from "./match/MatchScreen";
import { useAppStore } from "./store";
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
  if (useAppStore.getState().screen === "home") {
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
  const ruleSet = useAppStore((state) => state.ruleSet);
  const selectRules = useAppStore((state) => state.selectRules);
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
        <div className="mode-options" role="group" aria-label="Duel rules">
          {(["classic", "arsenal"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className="shell-button"
              aria-pressed={ruleSet === id}
              onClick={() => selectRules(id)}
            >
              <strong>{RULE_NAMES[id]}</strong>
              <small>{id === "classic" ? "Ten Stone walls" : "Stone, Phantom, Phase Gate"}</small>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="shell-button shell-primary"
          onClick={() => {
            startDuel();
            enter("match");
          }}
        >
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
    </main>
  );
}

function Settings() {
  const sound = useAppStore((state) => state.settings.soundOn);
  const toggleSound = useAppStore((state) => state.toggleSound);
  const hapticsOn = useAppStore((state) => state.settings.hapticsOn);
  const toggleHaptics = useAppStore((state) => state.toggleHaptics);
  return (
    <main className="launcher" data-screen="settings">
      <Brand />
      <section className="launcher-panel" aria-labelledby="settings-title">
        <h1 id="settings-title">Settings</h1>
        <button
          className="shell-button"
          type="button"
          role="switch"
          aria-checked={sound}
          onClick={toggleSound}
        >
          Sound {sound ? "on" : "off"}
        </button>
        <button
          className="shell-button"
          type="button"
          role="switch"
          aria-checked={hapticsOn}
          onClick={toggleHaptics}
        >
          Haptics {hapticsOn ? "on" : "off"}
        </button>
        <button className="shell-button" type="button" onClick={goHome}>
          Home
        </button>
      </section>
    </main>
  );
}

export function App() {
  const screen = useAppStore((state) => state.screen);
  const match = useAppStore((state) => state.match);
  const scenarioMode = useAppStore((state) => state.scenarioMode);

  useEffect(() => {
    const restore = (event: PopStateEvent) => {
      const state = useAppStore.getState();
      const next = event.state?.[marker];
      state.changeScreen(next === "settings" || (next === "match" && state.match) ? next : "home");
    };
    window.addEventListener("popstate", restore);
    const listener = Capacitor.isNativePlatform() ? NativeApp.addListener("backButton", goHome) : null;
    return () => {
      window.removeEventListener("popstate", restore);
      if (listener) void listener.then((handle) => handle.remove());
    };
  }, []);

  if (screen === "settings") return <Settings />;
  if (screen === "match" && match)
    return <MatchScreen source={match} scenario={scenarioMode} onHome={goHome} />;
  return <Home />;
}
