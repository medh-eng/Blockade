# P2-07 · Daily puzzle, streak and weekly freeze

**Phase:** 2 · Single-player loop + closed test · **Size:** S · **Difficulty:** easy · **Depends on:** P2-05

## Why

A daily reason to open the app. Forgiving streaks retain people without punishing them.

## Read first

- docs/VISION.md (honest by default)

## Build

1. Daily puzzle = a deterministic pick from the mined pack by local date (`YYYY-MM-DD`, Asia/Kolkata as the canonical day boundary). It is the same for everyone, so it can be shared.
2. Streak: increments when you solve (or finish trying) the daily puzzle or win any game that day. One automatic **streak freeze** per week covers a missed day.
3. A streak celebration sheet (flame/crystal animation, the week strip, the next milestone). Milestones unlock cosmetic badges only (day 3, 7, 30).
4. Stored locally now; synced to the server later (P3-03 adds an endpoint stub).

## Acceptance (all must be true)

- [ ] Day-boundary logic unit-tested, including the freeze and time-zone edges
- [ ] Celebration shows once per day
- [ ] No guilt-trip copy (e.g. no 'You'll lose everything!')

## Pon's phone check

Solve today's puzzle and see the streak screen. Tomorrow it should say day 2.
