# P1-11 · Settings screen and storage

**Phase:** 1 · The duel feels amazing · **Size:** S · **Difficulty:** easy · **Depends on:** P1-01

## Why

One place for every toggle that the other tasks add.

## Read first

- AGENTS.md (accessibility)

## Build

1. `@capacitor/preferences` behind `storage.ts` (localStorage on web), with versioned and migrating settings.
2. Settings screen sections: **Sound** (sound, music, volumes, haptics), **Board** (theme, Path Sight, move dots, confirm placement, flip board in Pass & Play, left-handed tray), **Motion** (reduce motion, battery saver), **About** (version, build stamp, licences, privacy link placeholder).
3. Every setting takes effect immediately.

## Acceptance (all must be true)

- [ ] Settings persist across reloads and app restarts
- [ ] All toggles wired to their systems (where the system exists)
- [ ] Screen is usable at 360 px wide with 44 px targets

## Pon's phone check

Change a few settings, close the app fully, reopen it. They should stick.
