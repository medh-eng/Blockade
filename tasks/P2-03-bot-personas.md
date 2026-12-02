# P2-03 · Bot personas and the ladder screen

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** medium · **Depends on:** P2-02, P1-01

## Why

Personalities make bots fun to beat and give an offline progression ladder (rivals do this with named bots).

## Read first

- docs/VISION.md (honesty)
- docs/DECISIONS.md D-005

## Build

1. `packages/content/bots.ts`: six personas, each with `{ id, name, title, approxRating, avatar (a code-drawn crystal variant), search: { depth|budgetMs, noise, wallBias, randomBlunderRate }, lines: { greet[], win[], lose[], keyWall[] } }`. Original names only:
   - **Pebble** (~400): depth 1, high noise, a sometimes-silly wall.
   - **Riko** (~800): depth 2, moderate noise.
   - **The Sprinter** (~1100): races, rarely walls until late.
   - **The Architect** (~1400): loves early long walls.
   - **The Bluffer** (~1600): Arsenal specialist, Phantom and Gate tricks (in Classic, plays like the Architect).
   - **Obelisk** (~1900+): full strength, 1.5 s budget.
2. `BotMatch` implements MatchSource: the bot replies after `max(thinkTime, 450 ms)` so it feels natural, with a "thinking…" shimmer on its avatar.
3. Bot ladder screen: cards for each persona showing name, rating, your record against them, and a lock until you beat the previous one (Pebble and Riko unlocked). Choose a rule set and time control.
4. Speech bubble lines at the start, after Key Walls and at the end (short and kind; never mocking).
5. Calibrate: run self-play between adjacent personas; each should beat the one below it in ≥ 65% of games. Put the numbers in the PR.

## Acceptance (all must be true)

- [ ] Six personas playable in both rule sets
- [ ] Calibration table in the PR
- [ ] Records saved locally
- [ ] 'Bot' label visible on every bot avatar

## Pon's phone check

Home → Play Bots. Beat Pebble, then Riko should feel noticeably smarter.
