# P2-06 · Puzzle mining tool and 200 verified puzzles

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** hard · **Depends on:** P2-02, P2-05

## Why

A daily puzzle needs a deep, verified catalogue. Mining from bot games is how chess sites do it.

## Read first

- tasks/P2-05 (format)
- packages/engine/src/bot (search API)

## Build

1. `tools/mine-puzzles.mjs`: play seeded self-play games between mixed personas. At each position, look for:
   - **maxDetour**: the best wall adds ≥ 4, and the second-best adds ≤ best − 2 (a unique-ish answer).
   - **winIn n** (n = 1–3): a forced win found by deep search, where every non-solution move fails.
   - **trap**: a wall sequence that makes the rival's route ≥ 6 longer than yours.
2. Verify each candidate with a deeper search (depth +2). Reject puzzles with more than 2 correct answers. Estimate difficulty from the depth needed.
3. Dedupe by Zobrist. Output `packages/content/puzzles/mined-v1.json` with ≥ 200 puzzles (~60% Classic, ~40% Arsenal), each with an auto-generated coach line.
4. A test validates the whole file (schema + every solution replays).

## Acceptance (all must be true)

- [ ] ≥ 200 puzzles, all verified
- [ ] Difficulty spread reported in the PR (histogram)
- [ ] Generator is deterministic for a seed

## Pon's phone check

Play 10 random puzzles from the new pack. Flag any that feel wrong or have two answers.
