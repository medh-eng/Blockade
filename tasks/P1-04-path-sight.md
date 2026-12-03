# P1-04 · Path Sight: route threads, race meter, drag preview

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-03

## Why

Our signature readability feature (VISION #1, DECISIONS D-004). It makes the strategy visible.

## Read first

- docs/VISION.md
- docs/DECISIONS.md D-004
- docs/ART_AND_AUDIO.md §1.1, §2

## Build

1. `paths` layer: each pawn's `shortestPath` drawn as a soft thread of small glowing dots in its side's colour (rival 35% alpha, yours 55%). Animate the dots flowing toward the goal (slowly; static when motion is reduced).
2. Race meter under the rival bar: `You 6 · 8 Rival` with a tug-of-war bar. It animates when values change, and the colour leans toward whoever is ahead.
3. While dragging a legal wall: draw the rival's _new_ route as a ghost thread, plus a floating badge `+N` (or `+0`; green ≥ +2, gold ≥ +4). Show `You +N` too if the wall lengthens your own route.
4. Fire a `keyWall` event when an accepted wall adds ≥ 4 to the rival's route (audio, haptics and FX subscribe later; for now the wall shimmers).
5. Setting `pathSight` (default on): when off, hide the threads and the preview badge but keep the race meter numbers.

## Acceptance (all must be true)

- [x] The preview badge matches `previewWall` deltas exactly (unit test on a scenario)
- [ ] No frame drops while dragging (preview cached per anchor, recomputed only on groove change)
- [x] Off switch works
- [x] Screenshot scenario `drag-preview` added

## Pon's phone check

Drag a wall near your rival's path: you'll see their new route and a +number. Place a big one (+4 or more) and the wall shimmers.
