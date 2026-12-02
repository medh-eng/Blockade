# P2-05 · Puzzle format and puzzle player

**Phase:** 2 · Single-player loop + closed test · **Size:** M · **Difficulty:** medium · **Depends on:** P0-05, P1-02

## Why

Puzzles teach tactics and power the daily habit loop.

## Read first

- docs/RULES.md §6 (notation)

## Build

1. Puzzle JSON format: `{ id, ruleSet, setup: MatchRecord-like (start position as an action list or an explicit position), sideToMove, goal: "trap" | "winIn" | "maxDetour", n, solution: string[] (your moves and the forced replies), alternatives?: string[][], rating, coachLine }`.
2. `engine/puzzles.ts`: `checkPuzzleMove(puzzle, history, action) → correct | wrong | solved` (correct also returns the scripted reply). For `maxDetour`, any wall reaching the required delta counts as correct.
3. Puzzle screen: a coach avatar with a speech bubble ("Move 1 of 2: find the wall that traps the rival" style, original wording), the board, Hint (highlights the region or piece type), Solution (plays it, and the puzzle counts as failed), and Next.
4. Wrong move: a gentle shake, "Not quite", one more try, then show the hint.
5. Ship 10 hand-made puzzles in `packages/content/puzzles/starter.json`, each verified by a test that replays the solution.

## Acceptance (all must be true)

- [ ] All 10 starter puzzles verified by tests
- [ ] Hint/Solution/Next work
- [ ] Progress stored locally

## Pon's phone check

Home → Puzzles. Solve a few, then try Hint and Solution.
