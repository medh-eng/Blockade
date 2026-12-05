import { useAppStore } from "./store";
import type { BooleanSetting } from "./settings";

function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="shell-button setting-toggle"
      role="switch"
      aria-label={label}
      aria-checked={!disabled && checked}
      onClick={onChange}
      disabled={disabled}
    >
      <span>{label}</span>
      <strong>{disabled ? "Unavailable" : checked ? "On" : "Off"}</strong>
    </button>
  );
}

function Volume({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const percent = Math.round(value * 100);
  return (
    <label className="setting-volume">
      <span>{label}</span>
      <span className="setting-value" aria-hidden="true">
        {disabled ? "Unavailable" : `${percent}%`}
      </span>
      <input
        type="range"
        min="0"
        max="100"
        value={percent}
        aria-valuetext={`${percent}%`}
        onChange={(event) => onChange(event.target.valueAsNumber / 100)}
        disabled={disabled}
      />
    </label>
  );
}

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const settings = useAppStore((state) => state.settings);
  const setSetting = useAppStore((state) => state.setSetting);
  const toggle = (key: BooleanSetting) => () => setSetting(key, !settings[key]);

  return (
    <main className="launcher settings-screen" data-screen="settings">
      <header className="settings-heading">
        <h1>Settings</h1>
        <button className="shell-button" type="button" onClick={onBack}>
          Back
        </button>
      </header>

      <section className="launcher-panel settings-section" aria-labelledby="sound-heading">
        <h2 id="sound-heading">Sound</h2>
        <Toggle label="Sound effects" checked={settings.soundOn} onChange={toggle("soundOn")} />
        <Volume
          label="Effects volume"
          value={settings.sfxVolume}
          onChange={(value) => setSetting("sfxVolume", value)}
        />
        <Toggle label="Music" checked={settings.musicOn} onChange={toggle("musicOn")} disabled />
        <Volume
          label="Music volume"
          value={settings.musicVolume}
          onChange={(value) => setSetting("musicVolume", value)}
          disabled
        />
        <Volume
          label="Interface volume"
          value={settings.uiVolume}
          onChange={(value) => setSetting("uiVolume", value)}
        />
        <Toggle label="Haptics" checked={settings.hapticsOn} onChange={toggle("hapticsOn")} />
      </section>

      <section className="launcher-panel settings-section" aria-labelledby="board-heading">
        <h2 id="board-heading">Board</h2>
        <label className="setting-select">
          <span id="theme-label">Theme</span>
          <select
            aria-labelledby="theme-label"
            className="shell-button"
            value={settings.theme}
            onChange={(event) => {
              const theme = event.target.value;
              if (theme === "system" || theme === "obsidian" || theme === "sandstone")
                setSetting("theme", theme);
            }}
          >
            <option value="system">System</option>
            <option value="obsidian">Obsidian</option>
            <option value="sandstone">Sandstone</option>
          </select>
        </label>
        <Toggle label="Path Sight" checked={settings.pathSight} onChange={toggle("pathSight")} />
        <Toggle label="Move dots" checked={settings.moveDots} onChange={toggle("moveDots")} />
        <Toggle
          label="Confirm wall placement"
          checked={settings.confirmPlacement}
          onChange={toggle("confirmPlacement")}
        />
        <Toggle
          label="Flip the board each turn"
          checked={settings.flipBoard}
          onChange={toggle("flipBoard")}
        />
        <Toggle
          label="Left-handed tray"
          checked={settings.leftHandedTray}
          onChange={toggle("leftHandedTray")}
        />
      </section>

      <section className="launcher-panel settings-section" aria-labelledby="motion-heading">
        <h2 id="motion-heading">Motion</h2>
        <Toggle label="Reduce motion" checked={settings.reducedMotion} onChange={toggle("reducedMotion")} />
        <Toggle
          label="Battery saver"
          checked={settings.batterySaver}
          onChange={toggle("batterySaver")}
          disabled
        />
      </section>

      <section className="launcher-panel settings-section" aria-labelledby="about-heading">
        <h2 id="about-heading">About</h2>
        <p>OBELISK {__APP_VERSION__}</p>
        <p className="quiet">Build {__BUILD__}</p>
        <details>
          <summary>Open-source licences</summary>
          <ul>
            <li>React, PixiJS, Zustand and Capacitor · MIT</li>
            <li>Barlow Condensed and Space Grotesk · SIL Open Font License 1.1</li>
          </ul>
        </details>
        <button type="button" className="shell-button" disabled>
          Privacy policy
        </button>
      </section>
    </main>
  );
}
