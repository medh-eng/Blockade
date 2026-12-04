# P4-06 · Store screenshots and trailer capture from scenarios

**Phase:** 4 · Launch · **Size:** M · **Difficulty:** medium · **Depends on:** P0-03, P1-05

## Why

Store art sells the install. Generated from the real game, it is always accurate and easy to redo.

## Read first

- docs/ART_AND_AUDIO.md §6
- docs/VISION.md (signature features)

## Build

1. New scenarios for marketing shots: a Key Wall moment with Path Sight, the Arsenal Phantom shattering, the win slow-motion, the Race Graph review, the bot ladder, the daily streak, the leaderboard.
2. `tools/store-shots.mjs`: render at 1080×1920. Overlay a headline band rendered in HTML ("See every route", "Walls that vanish", "Every game tells a story"…). Output to `artifacts/store/`.
3. Feature graphic 1024×500 from code.
4. `tools/trailer.mjs`: Playwright records a scripted 25-s match at 1080×1920 (video), using the scenario autoplayer with music and SFX on (or note that audio must be added in editing).
5. `docs/store/listing.md`: a draft title, short description (80 chars) and full description, keyword-aware ("strategy board game", "walls", "maze", "duel", "multiplayer", "offline bots"), with no trademarked terms. Developer name: **Medhaneeka Games**.
6. A one-page **Medhaneeka Games** website at the web app's root domain path `/studio` (who we are, the game, contact, privacy link). Google asks organization accounts for a website, and this can serve if the company has none.

## Acceptance (all must be true)

- [ ] 8 phone screenshots + feature graphic generated
- [ ] Trailer video file produced
- [ ] Listing text within Play limits

## Pon's phone check

Look at artifacts/store. Choose your favourite 6 screenshots.
