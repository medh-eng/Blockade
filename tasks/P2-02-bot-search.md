# P2-02 · Bot search (iterative alpha-beta) in a Web Worker

**Phase:** 2 · Single-player loop + closed test · **Size:** L · **Difficulty:** hard · **Depends on:** P2-01

## Why

Offline bots are the backbone of single-player, reviews and puzzle mining. They must be strong at the top and never freeze the UI.

## Read first

- docs/ARCHITECTURE.md §3, §7
- tasks/P2-03 (how personas will use this)

## Build

1. `bot/eval.ts`: score = `w1·(rivalRoute − myRoute) + w2·(myWalls − rivalWalls) + w3·mobility + w4·(tempo: who moves next)`, plus Arsenal terms (an unspent Phantom or Gate is worth a bonus). Expose the weights as a typed config.
2. `bot/search.ts`: negamax alpha-beta with iterative deepening, a time budget (ms) and a node budget, a transposition table keyed by Zobrist, and move ordering (best TT move first, then pawn moves along the shortest path, then walls ranked by previewed rival delta). **Candidate wall pruning:** only consider walls touching either player's shortest path or within 1 cell of a pawn, plus a few random others (seeded).
3. The search returns `{ best, scoreCp, depth, nodes, pv, rootScores: {action, score}[] }`. rootScores feed the review and puzzles.
4. `client/src/workers/bot.worker.ts`: runs the search with the engine imported from the barrel; message protocol `{ think: { record, persona, budgetMs, seed } } → { result }` with cancellation.
5. Tests (Node, no worker): it finds a win-in-1, blocks a rival's win-in-1 with a wall when that is possible, prefers +4 walls in a crafted position, and respects the time budget ±20%.
6. Self-play script `tools/selfplay.mjs`: two configs play N games from varied openings; print the win rate. Use it to show depth-4 beats depth-2 in ≥ 75% of 100 games.

## Acceptance (all must be true)

- [ ] All tactical tests pass
- [ ] UI stays at 60 fps while the bot thinks (worker)
- [ ] Self-play result included in the PR
- [ ] Search is deterministic for a given seed

## Pon's phone check

No new screen yet (that is P2-03); a debug 'vs bot' scenario lets you try it.
