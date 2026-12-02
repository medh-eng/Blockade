# P0-06 · Engine: shortest path, wall preview and wall enumeration

**Phase:** 0 · Groundwork · **Size:** M · **Difficulty:** medium · **Depends on:** P0-04

## Why

Path Sight, the Detour Chime, drag snapping, the bots and the Race Graph all need fast answers to 'what is the route?' and 'what does this wall do?'.

## Read first

- docs/VISION.md (Path Sight)
- docs/RULES.md §4.2
- docs/ARCHITECTURE.md §7 performance targets

## Build

1. `shortestPath(game, side) → Cell[]`: one shortest route (all walls solid, pawns ignored), from the pawn to the goal row inclusive. Tie-break deterministically: prefer straight toward the goal, then left, then right.
2. `routeLengths(game) → [number, number]`.
3. `previewWall(game, anchor, kind) → { legal: boolean; reason: Refusal | null; rivalBefore; rivalAfter; selfBefore; selfAfter; rivalPath: Cell[] }`, computed without mutating anything.
4. `legalWalls(game, kind?) → WallAnchor[]`, every legal anchor for the side to move.
5. Use typed arrays and a reused BFS queue so these run fast. Add a micro benchmark test: previewWall over all 128 anchors × 3 kinds finishes in < 8 ms (on Node; log the time, and assert < 40 ms to avoid flaky CI).
6. Tests: hand-built positions with known path lengths, a wall that adds exactly +4, an illegal sealing wall that reports `route`.

## Acceptance (all must be true)

- [x] All functions exported from the barrel with TSDoc
- [x] Benchmark logged in test output and under the CI threshold
- [x] At least 12 new tests

## Pon's phone check

No visible change. This powers the 'Path Sight' feature in Phase 1.
