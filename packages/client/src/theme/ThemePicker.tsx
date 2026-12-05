import { themes } from "./palettes";
import { useTheme } from "./preference";
import { useAppStore } from "../app/store";

export function ThemePicker() {
  const themeId = useTheme((state) => state.themeId);
  const setSetting = useAppStore((state) => state.setSetting);
  return (
    <fieldset className="theme-picker">
      <legend>Theme</legend>
      {Object.values(themes).map(({ id, name }) => (
        <button
          key={id}
          className="shell-button"
          type="button"
          aria-pressed={themeId === id}
          onClick={() => setSetting("theme", id)}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}
