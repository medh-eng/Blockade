# P1-08 · Haptics

**Phase:** 1 · The duel feels amazing · **Size:** S · **Difficulty:** easy · **Depends on:** P1-01

## Why

Choreographed vibration makes walls feel heavy and turns 'your turn' into a feeling.

## Read first

- docs/ART_AND_AUDIO.md §5

## Build

1. Add `@capacitor/haptics`. `haptics/index.ts` maps semantic events → the §5 table, with the 45 ms throttle on groove ticks.
2. Web fallback: `navigator.vibrate` with short patterns where supported; otherwise do nothing.
3. Subscribe to the board and match events. Setting `hapticsOn` (default true).
4. Run `npx cap sync android` so the plugin is included (this is the one allowed change to generated Android files).

## Acceptance (all must be true)

- [ ] Each §5 row is triggered by its event (unit test with a mocked plugin)
- [ ] No vibration when the setting is off
- [ ] Debug APK vibrates on wall placement

## Pon's phone check

Install the APK from the PR's artifacts. Dragging a wall should tick under your finger, and placing it should thump.
