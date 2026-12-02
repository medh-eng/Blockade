# P1-07 · Adaptive three-layer music

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-06

## Why

Music that rises as someone nears victory turns every close game into a moment. No rival does this.

## Read first

- docs/ART_AND_AUDIO.md §4

## Build

1. `audio/music.ts`: three looped layers (calm, pulse, edge) plus a menu loop, gains driven by the tension formula in §4 and crossfaded over 1.5 s.
2. Procedural version: a lookahead scheduler (setInterval + AudioContext time) playing a 4-bar D-minor-pentatonic pattern per layer at 84 BPM. It must sound pleasant, not like test tones: soft attack pads, filtered plucks, a gentle kick. Use subtle variation from a seeded PRNG (changes every 8 bars).
3. Stem mode: if `public/audio/music/{calm,pulse,edge,menu}.ogg` exist, loop those instead (sample-accurate start, same gains).
4. Tension updates after each action and every second when clocks run. The music layer fades out on the result screen and the menu loop fades in.
5. Settings: `musicOn`, `musicVolume`.

## Acceptance (all must be true)

- [ ] Layers audibly enter as tension rises (debug overlay shows t and layer gains in the `near-win` scenario)
- [ ] Stem mode works with test files
- [ ] CPU usage of the music < 3% on a mid-range phone (measure in Chrome Android remote debugging if possible; otherwise desktop with 4× slowdown)

## Pon's phone check

Play a game with music on. It should be calm at the start and build up as either pawn nears the end. Tell us if it is annoying; it is easy to tune.
