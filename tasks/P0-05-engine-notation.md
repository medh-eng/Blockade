# P0-05 · Engine: notation, match records, replay, repetition draw, forced pass

**Phase:** 0 · Groundwork · **Size:** M · **Difficulty:** medium · **Depends on:** P0-04

## Why

Replays, puzzles, reviews, the network protocol and bug reports all need a compact text form of the game. Draw and forced-pass rules close the last rule gaps.

## Read first

- docs/RULES.md §4.3, §6, §7

## Build

1. `notation.ts`: `actionToText(action)`, `textToAction(text) → Action | null`, and `cellToText` / `textToCell`, exactly as in RULES §6 (lowercase; walls named by the SW cell of the midpoint; `p` and `g` prefixes; `--` for a forced pass).
2. `RULES_VERSION = 1` exported. `MatchRecord = { rulesVersion, ruleSet, first, timeControl?, actions: string[], result? }`. Add `replay(record) → { game, error? }` and `recordFrom(history)`.
3. `hash.ts`: a deterministic 32-bit position hash (FNV-1a over a canonical encoding is fine; Zobrist comes in P2-01). Track the hash history on `Game` (or alongside it) and set `game.result = { winner: null, reason: "repetition" }` on the third occurrence. Add `Game.result` with reasons `goal | repetition | timeout | resign` (timeout and resign are set by the match layer, not the engine).
4. `hasLegalAction(game)`, plus the automatic forced pass when there is no legal move and no legal wall (RULES §4.3). Construct that position in a test.
5. Round-trip tests: for 200 seeded random games, `replay(recordFrom(history))` equals the live game, and every action string parses back to the same action.

## Acceptance (all must be true)

- [x] Notation matches RULES §6 examples exactly (`d1h` ⇄ anchor {7,3,h})
- [x] Repetition draw and forced pass have dedicated tests
- [x] 200 random games round-trip
- [x] Docs: RULES.md marks v1 as implemented

## Pon's phone check

Open `?scenario=repetition-draw` after deployment to see the draw result and rematch control.
