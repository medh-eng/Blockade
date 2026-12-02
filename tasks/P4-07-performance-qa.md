# P4-07 · Performance pass, low-end mode, device QA script

**Phase:** 4 · Launch · **Size:** M · **Difficulty:** medium · **Depends on:** P1-05, P1-07

## Why

Many players in our main market use budget phones. The game must be smooth and battery-friendly on them.

## Read first

- docs/ARCHITECTURE.md §7
- docs/ART_AND_AUDIO.md §2 (budget)

## Build

1. Measure: cold start, JS bundle sizes, FPS during the win sequence, memory after 20 games (leaks: Pixi textures, AudioNodes, listeners).
2. Fix the top issues. Add automatic low-end mode (`hardwareConcurrency ≤ 4` or deviceMemory ≤ 3 → battery saver on by default, resolution 1.5).
3. `docs/QA.md`: a 15-minute manual test script for Pon covering install, tutorial, bots, puzzles, online, reconnect, purchase, settings, themes, rotation, backgrounding, and low battery mode.
4. Pause the Pixi ticker and music when the app is backgrounded.

## Acceptance (all must be true)

- [ ] Before/after numbers in the PR
- [ ] No growth in memory over 20 games
- [ ] QA.md exists and Pon has run it once

## Pon's phone check

Run docs/QA.md on your cheapest test phone.
