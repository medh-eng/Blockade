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

- [x] Settings persist across reloads and app restarts
- [x] All toggles wired to their systems (where the system exists)
- [x] Screen is usable at 360 px wide with 44 px targets

## Pon's phone check

Change a few settings, close the app fully, reopen it. They should stick.

## Integration

The app saves its versioned settings through Capacitor Preferences on Android and through localStorage on the web. It reads the older sound and volume field names and the standalone theme preference. Settings opens from Home or the match menu.

The Settings screen enables sound effects, effects volume, move dots, wall confirmation, the left-handed tray, and reduced motion. Theme selection, Path Sight, board flipping, haptics, music, interface volume, and Battery Saver become available when their gameplay systems are integrated.
