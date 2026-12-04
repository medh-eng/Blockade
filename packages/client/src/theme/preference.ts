import { create } from "zustand";
import { cssPalette, themes } from "./palettes";
import type { ThemeId } from "./palettes";

const preferenceKey = "obelisk.theme";

function readTheme(value: string | null): ThemeId | null {
  return value === "obsidian" || value === "sandstone" ? value : null;
}

function preferredTheme(): ThemeId {
  const preview = readTheme(new URLSearchParams(location.search).get("theme"));
  if (preview) return preview;

  try {
    const stored = readTheme(localStorage.getItem(preferenceKey));
    if (stored) return stored;
  } catch {
    // Match the device if storage is unavailable.
  }

  return matchMedia("(prefers-color-scheme: light)").matches ? "sandstone" : "obsidian";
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

export const useTheme = create<{ themeId: ThemeId; selectTheme: (themeId: ThemeId) => void }>((set) => ({
  themeId: preferredTheme(),
  selectTheme(themeId) {
    applyTheme(themeId);
    const url = new URL(location.href);
    if (url.searchParams.has("theme")) {
      url.searchParams.set("theme", themeId);
      history.replaceState(history.state, "", url);
    }
    try {
      localStorage.setItem(preferenceKey, themeId);
    } catch {
      // The selection still applies for this session.
    }
    set({ themeId });
  },
}));

export function initializeTheme() {
  applyTheme(useTheme.getState().themeId);
}
