# P2-01 · Fast engine for search, with a fuzz cross-check

**Phase:** 2 · Single-player loop + closed test · **Size:** L · **Difficulty:** hard · **Depends on:** P0-05

## Why

Bots search thousands of positions per move. The readable immutable engine is too slow for that. A separate fast board, proven identical by fuzzing, gives us speed without risk.

## Read first

- docs/ARCHITECTURE.md §3
- docs/RULES.md (all)
- packages/engine/src/rules.ts, paths.ts

## Build

1. `bot/fastBoard.ts`: a mutable state in typed arrays: pawn positions, a wall-edge bitset (162 edges is fine as a Uint8Array), the wall-anchor occupancy grid, stocks, Phantom counters and Gate flags, the side to move.
2. `make(action)` / `unmake()` with an undo stack; `legalMoves()`, `legalWalls()` and `routeLength(side)` using a reused BFS buffer.
3. Zobrist hashing (seeded tables) updated incrementally in make/unmake.
4. Speed trick: a wall can only change a route if it cuts the current shortest path, so cache each side's shortest path and only re-BFS when a candidate wall touches an edge on it.
5. Conversion `fromGame(game)` / `toGame()`.
6. **Fuzz test**: 10,000 seeded random games (CI runs 1,000; the full 10,000 behind an env flag). At every ply, assert that fastBoard and the reference engine agree on legal pawn moves, legal walls for every kind, route lengths and winner.
7. Benchmark: perft-style count of legal actions to depth 2 from the opening, with the time logged.

## Acceptance (all must be true)

- [x] Fuzz cross-check passes (1,000 games in CI)
- [x] make/unmake restores the exact state and hash (property test)
- [x] At least 10× faster than the reference engine on the depth-2 benchmark (log both)
- [x] Both Classic and Arsenal supported

## Notes for the agent

If fast and reference engines disagree, the reference engine and RULES.md are right. Never 'fix' the reference engine to match the fast one without a RULES.md discussion.

The default checks compare 1,000 seeded duels. Set `OBELISK_FUZZ_FULL=1` when running the tests to compare 10,000.

## Pon's phone check

No visible change. This is the motor for the bots.
