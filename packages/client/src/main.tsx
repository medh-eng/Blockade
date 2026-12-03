import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./theme/shell.css";
import "./style.css";

import { createRoot } from "react-dom/client";
import { App, prepareNavigation } from "./app/App";
import { LocalMatch } from "./app/match/LocalMatch";
import { useAppStore } from "./app/store";
import { audio, bindAudio } from "./audio";
import { bindBoardHaptics, haptics } from "./haptics";
import { SoundBoard } from "./audio/SoundBoard";
import { SCENARIOS } from "./scenarios/index";

const root = document.getElementById("root");
if (!root) throw new Error("Obelisk root element is missing.");
const requested = new URLSearchParams(window.location.search).get("scenario");
const selected = SCENARIOS.find(({ name }) => name === requested);

bindAudio({ scenario: requested !== null });
audio.configure(useAppStore.getState().settings);
if (requested === null) bindBoardHaptics();
haptics.setEnabled(useAppStore.getState().settings.hapticsOn);
useAppStore.subscribe((state, previous) => {
  if (state.settings !== previous.settings) {
    audio.configure(state.settings);
    haptics.setEnabled(state.settings.hapticsOn);
  }
});

if (requested === "sound-board") {
  createRoot(root).render(<SoundBoard />);
} else if (requested !== null && !selected) {
  createRoot(root).render(
    <main className="launcher">
      <section className="launcher-panel">
        <h1>Unknown scenario</h1>
        <ul className="scenario-list">
          <li>
            <a href="?scenario=sound-board">sound-board</a> · Test every audio cue
          </li>
          {SCENARIOS.map(({ name, description }) => (
            <li key={name}>
              <a href={`?scenario=${name}`}>{name}</a> · {description}
            </li>
          ))}
        </ul>
      </section>
    </main>,
  );
} else {
  if (selected) {
    const { game, ui } = selected.build();
    useAppStore.setState({
      screen: "match",
      match: new LocalMatch({ game, feedback: ui.message }),
      scenarioMode: true,
    });
  }
  prepareNavigation(Boolean(selected));
  createRoot(root).render(<App />);
}
