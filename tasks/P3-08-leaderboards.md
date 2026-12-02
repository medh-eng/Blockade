# P3-08 · Leaderboards: global, country, played-with

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P3-07

## Why

Status and goals. The country board matters a lot for an India-first audience.

## Read first

- docs/ARCHITECTURE.md §5

## Build

1. `GET /leaderboard?scope=global|country|played&cursor=`: top 100 + your own row pinned. Requires ≥ 10 rated games to appear.
2. "Played-with" = everyone you've finished a game against (a friends-lite list without a friend system).
3. A Leaderboard tab: rank, crystal avatar, name, flag, tier chip, rating, W–L.
4. Cache the global and country boards for 60 s (the Cache API in the Worker).

## Acceptance (all must be true)

- [ ] Pinned own row correct even outside the top 100
- [ ] Pagination works
- [ ] Response < 200 ms from India (measure from the CI or Pon's phone)

## Pon's phone check

Open the Leaderboard tab and switch between Global, India and Played-with.
