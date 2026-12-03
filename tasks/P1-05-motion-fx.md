# P1-05 · Motion and FX pack

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-02

## Why

'Juice' is half of why a game feels premium. Every row of the motion table in ART_AND_AUDIO.

## Read first

- docs/ART_AND_AUDIO.md §2 (the entire table + performance budget)

## Build

1. Implement every row of the §2 motion table: step and jump arcs with squash, wall drop with overshoot and stone chips, invalid shake, Key Wall sweep, Phantom pip crack and glass-shatter expiry, Gate keyhole glow and lock, active-player glow, the win sequence (slow motion, loser shatter, crown, then a result-card hook), and the low-time pulse hook.
2. `fx/particles.ts`: a pooled particle system (max 150 live), built on Pixi `ParticleContainer` or pooled Sprites, with textures generated in code.
3. Screen shake through a board-container offset (never moving the hit-test geometry).
4. Reduced motion (OS setting or app setting) → durations ×0.3, no shake, no slow motion. A `batterySaver` setting → no particles.
5. An events bus (`board/events.ts`) so audio and haptics can subscribe: `pawnLanded`, `wallPlaced`, `keyWall`, `invalid`, `phantomTick`, `phantomExpired`, `gateLocked`, `win`, `lose`.

## Acceptance (all must be true)

- [x] Each motion-table row visibly implemented (list them in the PR with a GIF or screenshots)
- [ ] 60 fps holds in Chrome DevTools with 4× CPU slowdown during the win sequence
- [x] Reduced-motion path verified
- [x] No input is ever blocked by an animation

## Pon's phone check

Play a full game: walls should thud into place with chips flying, pawns hop, and the winning move plays in slow motion with the loser shattering.

## Performance check

At a 412 × 915 viewport and device scale factor 2, headless Chromium with SwiftShader and 4× CPU slowdown delivered 28.5–29.7 frames per second across two isolated runs of the winning move. Device scale factor 1 delivered 49.5–50.7 frames per second under the same slowdown. The 60 FPS acceptance item remains open. Confirm on GPU-backed Chrome and a mid-range Android phone.
