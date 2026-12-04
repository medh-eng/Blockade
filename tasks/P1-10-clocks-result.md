# P1-10 · Clocks, Pass & Play polish, resign, result card, rematch

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-01

## Why

Clocks create the tension of competitive play, and the result card plus a one-tap rematch keeps people playing.

## Read first

- docs/RULES.md §7–8
- docs/ART_AND_AUDIO.md §2 (low time, win)

## Build

1. `app/match/clock.ts`: a pure, testable chess clock (increment, pause, timeout callback), driven by `performance.now()` and rendered with tabular digits. Low-time states at < 20 s and < 10 s.
2. Pass & Play setup sheet: rule set + time control (Untimed, Sprint 1|2, Blitz 3|2, Classic 5|3) + an optional "flip the board each turn" switch.
3. Resign (with confirmation) from the action row.
4. Result card: winner, reason (goal/timeout/resign/repetition), match length, walls used; buttons **Rematch** (alternates the first player), **Review** (disabled until P2-08), **Home**.
5. Store the last 50 match records locally (`storage.ts`, versioned keys) for later review.

## Acceptance (all must be true)

- [x] Clock unit tests (increment, timeout, pause on result)
- [x] A timeout ends the game with the correct winner
- [x] Rematch swaps who goes first
- [x] Records persist across reloads

## Pon's phone check

Start a Blitz 3|2 Pass & Play game. Let one clock run out, then try Rematch.
