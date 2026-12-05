import { create } from "zustand";
import { cssPalette, themes } from "./palettes";
import type { ThemeId } from "./palettes";

type ThemePreference = ThemeId | "system";
const systemTheme = matchMedia("(prefers-color-scheme: light)");

function activeTheme(preference: ThemePreference): ThemeId {
  return preference === "system" ? (systemTheme.matches ? "sandstone" : "obsidian") : preference;
}

function applyTheme(id: ThemeId) {
  const theme = themes[id];
  const root = document.documentElement;
  const palette = cssPalette(theme);
  for (const [name, color] of Object.entries(palette)) root.style.setProperty(`--${name}`, color);
  root.style.colorScheme = theme.scheme;
  root.dataset.theme = id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", palette.bg);
}

export const useTheme = create<{ themeId: ThemeId }>(() => ({ themeId: activeTheme("system") }));

export function setThemePreference(preference: ThemePreference, initial = false) {
  const url = new URL(location.href);
  const preview = url.searchParams.get("theme");
  const themeId = initial && (preview === "obsidian" || preview === "sandstone")
    ? preview
    : activeTheme(preference);
  if (!initial && preview !== null) {
    url.searchParams.set("theme", themeId);
    history.replaceState(history.state, "", url);
  }
  applyTheme(themeId);
  useTheme.setState({ themeId });
}

export function watchSystemTheme(current: () => ThemePreference) {
  systemTheme.addEventListener("change", () => {
    if (current() === "system" && !new URLSearchParams(location.search).has("theme")) {
      setThemePreference("system");
    }
  });
}
