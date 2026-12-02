# P4-03 · Arsenal intro cards and the weekend Arsenal event queue

**Phase:** 4 · Launch · **Size:** S · **Difficulty:** medium · **Depends on:** P3-06, P4-04

## Why

Arsenal is our signature variant. It gets a stage without splitting the ranked queue all week.

## Read first

- docs/DECISIONS.md D-003
- docs/RULES.md §5

## Build

1. The first time a player meets Arsenal: three swipeable cards (Phantom, Phase Gate, "Route checks treat everything as solid"), each with a looping mini-animation on a small board.
2. Remote config `arsenalEvent: { enabled, startsAt, endsAt }` → when active, Home shows an "Arsenal Weekend" card and the Matchmaker opens a separate Arsenal 3|2 rated queue (a separate rating, `rating_arsenal`).
3. After the event, a summary: the top 10 for Arsenal.

## Acceptance (all must be true)

- [ ] Event switches on and off from config without an app update
- [ ] Separate Arsenal rating stored
- [ ] Intro cards shown once

## Pon's phone check

Ask the agent to switch the event on for an hour, then play an Arsenal ranked game.
