# P2-04 · First-run tutorial (90 seconds or less)

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** medium · **Depends on:** P1-04, P2-03

## Why

Most players decide in the first minute. They must learn by doing, not by reading.

## Read first

- docs/RULES.md §3–4
- docs/VISION.md (secondary audience)

## Build

1. Four interactive steps on special positions, each with one line of coach text and a highlighted target:
   1. "Reach the far side": move the pawn twice.
   2. "Walls block": drag a wall to block a pawn's route (Path Sight shows the detour).
   3. "Jump": jump over the rival.
   4. "Never trap completely": try an illegal sealing wall, and see why it is refused.
2. Then: "Ready? Beat Pebble." It starts the first bot match. Skippable at any time, and replayable from Settings.
3. The first launch goes straight into the tutorial (no login, no menus). Record completion and tutorial step drop-off in local stats.

## Acceptance (all must be true)

- [ ] A new player can finish in ≤ 90 s (time it yourself with Playwright scripted taps)
- [ ] Each step can't be skipped accidentally, but the whole tutorial can be skipped
- [ ] Works in both themes and at 360 px wide

## Pon's phone check

Clear the app data (or use a private browser tab) and give the phone to someone who has never played. Watch without helping.
