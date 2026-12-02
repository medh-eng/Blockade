# P3-06 · Ranked matchmaker with an honest bot offer while waiting

**Phase:** 3 · Online · **Size:** M · **Difficulty:** hard · **Depends on:** P3-04, P2-03

## Why

Ranked play is the heart of the competitive loop, and empty queues kill new games. An honest fallback keeps players playing.

## Read first

- docs/DECISIONS.md D-003, D-005
- docs/ARCHITECTURE.md §5

## Build

1. `Matchmaker` DO (one global instance to start): a queue of `{ playerId, rating, rd, since }`. Pair the closest ratings within a window that widens over time (±100 → ±400 over 30 s, unlimited after 45 s). Never pair a player with themselves or with the same opponent 3 times in a row.
2. Only the Classic Blitz 3|2 ranked queue at launch (the Arsenal event comes in P4-03).
3. Client search screen: the real elapsed time, an honest "Searching for an opponent near your rating…". After 20 s: "Play a bot while you wait? We'll keep searching." Accepting starts a bot game labelled **Bot · unrated**. If a human is found, offer "Opponent found: switch now?" (the bot game is abandoned with no penalty).
4. The VS intro (rival name, flag, rating, tier) → match.
5. Show **only real data**: the number of players searching right now may appear only if it is real and ≥ 3.

## Acceptance (all must be true)

- [ ] Pairing logic unit-tested (window widening, no self-pairs)
- [ ] Load test: 200 simulated players get paired correctly
- [ ] The bot offer is clearly labelled unrated

## Pon's phone check

Two phones both tap Ranked: they should find each other within seconds. Alone, you get the bot offer after 20 s.
