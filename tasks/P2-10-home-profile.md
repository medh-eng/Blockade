# P2-10 · Home screen and local profile and stats

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** medium · **Depends on:** P2-03, P2-07

## Why

The home screen is the daily dashboard. It should make the next game one tap away.

## Read first

- docs/VISION.md
- docs/ART_AND_AUDIO.md

## Build

1. Home: a header with the streak and (later) the rating, then cards with live mini-board previews:
   - **Continue** (an unfinished bot game, if any)
   - **Daily Puzzle**
   - **Play Bots** (the next persona to beat)
   - **Pass & Play**
   - **Play Online** ("Coming soon" until Phase 3; honest wording)

   A big Play button opens the most likely next action.

2. Bottom navigation: Home · Puzzles · Profile · More.
3. Profile (local): name (editable, default "Player-XXXX"), a crystal avatar picker, stats (games, wins by mode, puzzles solved, best streak, biggest detour), match history with Review links, earned badges.
4. "More": settings, how to play, tutorial, about, rate the app (Play in-app review prompt, at most once per 30 days after a win), contact.

## Acceptance (all must be true)

- [ ] Every card works offline
- [ ] Previews render from real data (not static images)
- [ ] History shows the last 50 games

## Pon's phone check

Open the app cold. Within one tap you should be in a game or a puzzle.
