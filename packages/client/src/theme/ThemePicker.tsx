import { themes } from "./palettes";
import { useTheme } from "./preference";

export function ThemePicker() {
  const themeId = useTheme((state) => state.themeId);
  const selectTheme = useTheme((state) => state.selectTheme);
  return (
    <fieldset className="theme-picker">
      <legend>Theme</legend>
      {Object.values(themes).map(({ id, name }) => (
        <button
          key={id}
          className="shell-button"
          type="button"
          aria-pressed={themeId === id}
          onClick={() => selectTheme(id)}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}
