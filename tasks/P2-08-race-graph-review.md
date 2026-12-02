# P2-08 · Race Graph review and replay scrubber

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** medium · **Depends on:** P0-05, P1-01

## Why

Free, instant review that tells the story of the game (VISION #3). No engine is needed.

## Read first

- docs/VISION.md

## Build

1. `engine/review.ts`: given a record, return per-ply `{ dEmber, dTide, diff, action, delta }` and `keyMoments`: the top 3 plies by swing in (rival − self) distance, labelled `Key Wall`, `Breakaway` (a pawn move that gains the lead) or `Missed chance` (a turn where a +4 wall existed but wasn't played; uses `legalWalls` + `previewWall`).
2. Review screen: the board with a scrubber (drag the timeline, step buttons, auto-play), plus the Race Graph underneath: a line of `diff` per ply, shaded on the leader's side, with markers at the key moments (tap a marker to jump there).
3. Entered from the result card ("Review") and from match history.

## Acceptance (all must be true)

- [ ] Review works for local, bot and (later) online records
- [ ] Key moments tested on crafted records
- [ ] Graph readable at 360 px

## Pon's phone check

Finish a game, tap Review, and drag along the graph. Do the marked 'Key Walls' match what you remember?
