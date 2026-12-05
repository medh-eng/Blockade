# P1-06 · AudioEngine v2: buses, cue registry, file override

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-01

## Why

Sound must be a system, not scattered beeps: volume buses, file overrides for Pixabay or commissioned sounds, and code-made fallbacks so the game is never silent.

## Read first

- docs/ART_AND_AUDIO.md §3
- docs/DECISIONS.md D-007
- packages/client/src/audio.ts (prototype synth)

## Build

1. `audio/AudioEngine.ts`: one AudioContext created on the first user gesture; buses `master → sfx, ui, music` with gain settings; a resume on `visibilitychange`; suspend when the app is backgrounded (Capacitor `App` pause and resume events).
2. `audio/cues.ts`: a registry matching the §3 table. Each cue: `{ files: ['sfx/wallDrop.ogg','sfx/wallDrop.mp3'], synth: recipeFn, maxVoices, bus }`. Try decoding files from `public/audio/` once at startup; fall back to the synth recipe when they are missing.
3. Port the prototype recipes into `audio/synth.ts` and add the new ones from the table.
4. Subscribe to the board events bus (from P1-05; if P1-05 isn't merged, subscribe to the match controller's events) and play the cues. Duck sfx by 4 dB during victory or defeat.
5. Settings hooks: `soundOn`, `sfxVolume`, `uiVolume` (UI arrives in P1-11).
6. Add `public/audio/README.md` explaining for Pon how to drop in a file with the right name.

## Acceptance (all must be true)

- [x] Every cue in the §3 table plays (a debug 'sound board' scenario lists and plays them)
- [x] Dropping a file named `wallDrop.mp3` into public/audio/sfx replaces the synth (test: mock fetch)
- [x] No AudioContext warnings before the first gesture
- [ ] Sound stops when the app goes to the background on Android

## Pon's phone check

Open …/blockade/?scenario=sound-board and tap each sound. In a game, every action should have its own sound.
