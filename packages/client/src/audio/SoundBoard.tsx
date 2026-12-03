import { audio } from "./index";
import { cues } from "./cues";
import type { CueName } from "./cues";

export function SoundBoard() {
  return (
    <main className="launcher">
      <section className="launcher-panel">
        <h1>Sound board</h1>
        <div className="sound-cues">
          {(Object.keys(cues) as CueName[]).map((name) => (
            <button className="shell-button" type="button" key={name} onClick={() => audio.play(name)}>
              {name}
            </button>
          ))}
        </div>
        <a href="./">Back to OBELISK</a>
      </section>
    </main>
  );
}
