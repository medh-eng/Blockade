# P3-07 · Glicko-2 ratings, tiers, settlement

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P3-02

## Why

A trustworthy rating number is the long-term goal for competitive players.

## Read first

- docs/ARCHITECTURE.md §5 (D1 schema, tiers)

## Build

1. `engine/rating.ts`: a pure Glicko-2 implementation (one game per period), with tests against the reference example in Glickman's paper.
2. MatchRoom settlement updates both players' rating, rd and vol plus `rating_history`, atomically, for rated games only (ranked, not aborted).
3. Provisional status: show "?" next to the rating until 10 games are played.
4. The result card online shows the rating change with an animated counter, and a tier-up celebration.

## Acceptance (all must be true)

- [ ] Paper example reproduced within 0.01
- [ ] Settlement atomic (test with a simulated D1 failure)
- [ ] Abort and bot games never change ratings

## Pon's phone check

Play two ranked games and watch your rating change on the result card.
