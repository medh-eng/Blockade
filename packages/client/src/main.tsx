import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./theme/shell.css";
import "./style.css";

import { createRoot } from "react-dom/client";
import { App, prepareNavigation } from "./app/App";
import { LocalMatch } from "./app/match/LocalMatch";
import { initializeSettings, useAppStore } from "./app/store";
import { bindAudio } from "./audio";
import { bindBoardHaptics } from "./haptics";
import { SoundBoard } from "./audio/SoundBoard";
import { SCENARIOS } from "./scenarios/index";

const root = document.getElementById("root");
if (!root) throw new Error("Obelisk root element is missing.");
const view = createRoot(root);
const requested = new URLSearchParams(window.location.search).get("scenario");
const selected = SCENARIOS.find(({ name }) => name === requested);

async function start() {
  bindAudio({ scenario: requested !== null });
  if (requested === null) bindBoardHaptics();
  await initializeSettings();
  if (requested === "sound-board") {
    view.render(<SoundBoard />);
  } else if (requested !== null && !selected) {
    view.render(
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
        scenarioDraft: ui.draft,
      });
    }
    prepareNavigation(Boolean(selected));
    view.render(<App />);
  }
}

void start();
