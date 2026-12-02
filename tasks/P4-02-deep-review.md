# P4-02 · Deep review: bot analysis per move

**Phase:** 4 · Launch · **Size:** M · **Difficulty:** hard · **Depends on:** P2-02, P2-08

## Why

Serious players want to know their mistakes. It is a Plus driver that runs on the device, so it costs nothing to serve.

## Read first

- tasks/P2-02 (rootScores)
- tasks/P2-08

## Build

1. Analyse a record in the bot worker: for each of the player's moves, run a search with a budget (≈300 ms × moves, with progress shown), comparing the played move with the best.
2. Classify each move: Brilliant (only good move + a big gain), Great, Good, Inaccuracy, Mistake, Blunder (by score loss thresholds, tuned with self-play). Show an accuracy % per player.
3. The review screen gets an evaluation bar, move badges, and "Show best move" (a ghost arrow or wall).
4. Free: 1 deep review per day; Plus: unlimited. Cache results per match.

## Acceptance (all must be true)

- [ ] Analysis of a 60-ply game finishes in < 25 s on a mid-range phone, with a progress bar
- [ ] Classification thresholds documented
- [ ] Deterministic per match

## Pon's phone check

After a game, tap Deep Review. Check whether the 'Blunder' tags make sense to you.
