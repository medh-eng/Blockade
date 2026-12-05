# P1-12 · Android shell polish: app id, icon, splash, back button, keep awake

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-01

## Why

The APK must feel like a real app: the right name and icon, no white flash, a back button that behaves, and a screen that doesn't sleep mid-game.

## Read first

- docs/HUMAN_TASKS.md (app id decision)
- docs/ART_AND_AUDIO.md §6
- packages/client/capacitor.config.ts

## Build

1. App id: **ask Pon** if HUMAN_TASKS doesn't list a decision yet. Use the placeholder `com.medhaneeka.obelisk` only after he confirms. Display name "Obelisk".
2. Icon and splash: design the icon in code as an SVG (§6) at `packages/client/assets/icon.svg`. Generate all densities with `@capacitor/assets` (dev dependency). Splash = Obsidian background + logo, with no white flash (theme the Android window background).
3. `@capacitor/status-bar` and edge-to-edge with safe areas (Capacitor 8: use CSS `env(safe-area-inset-*)`). The status bar colour follows the theme.
4. `@capacitor/app`: the Android back button navigates screens; on the match screen it asks "Leave match?"; on home it exits.
5. Keep the screen awake during matches (`@capacitor-community/keep-awake`, or a Wake Lock API fallback on web). Lock to portrait on phones.
6. `versionCode` / `versionName` read from root package.json + CI run number (prepare for P2-11).

## Acceptance (all must be true)

- [ ] APK installs with the new icon and name
- [ ] No white flash on launch
- [ ] Back button behaves as specified
- [ ] Screen stays on during a 5-minute match

## Pon's phone check

Install the APK. Check the icon on your home screen, open it (no white flash), press back in a match, and leave the phone untouched for 2 minutes mid-game: the screen should stay on.

## Build and verification

- The build uses `com.medhaneeka.obelisk`, as recorded in publishing decision D-010 (PR #21).
- Regenerate the Android artwork with `npm run android:assets -w @obelisk/client`.
- Debug builds use the root package version and `GITHUB_RUN_NUMBER`. Local builds use version code `1`.
- `npm run shots` verifies Back from Settings, both choices on the match prompt, resuming a match, and the native wake-lock calls in Chromium with a mocked Capacitor bridge. The four acceptance items also need a phone check.
