# P1-02 · Board renderer v2: layered scene, responsive, theme tokens, animation loop

**Phase:** 1 · The duel feels amazing · **Size:** L · **Difficulty:** hard · **Depends on:** P1-01

## Why

The prototype clears and redraws everything each time, at a fixed size. Animation, effects and themes need persistent objects on layers, and crisp rendering at any size.

## Read first

- docs/ART_AND_AUDIO.md §1–2
- docs/ARCHITECTURE.md §4
- packages/client/src/Board.tsx (current)

## Build

1. `board/` folder: `BoardView.ts` (owns the Pixi Application), `layers.ts`, `geometry.ts` (cell↔pixel, groove hit-testing), `objects/Pawn.ts`, `objects/WallPiece.ts`, `objects/Cell.ts`, and a `BoardCanvas.tsx` React wrapper.
2. Layers bottom→top: `slab`, `cells`, `goalTint`, `grooveHighlights`, `paths`, `walls`, `moveDots`, `pawns`, `fx`, `dragGhost`.
3. Persistent display objects with keyed reconciliation: on every state change, diff walls and pawns and tween only what changed. The static board is drawn once and cached as a texture.
4. Resize with the container (ResizeObserver). Resolution = min(devicePixelRatio, 2). Re-layout without recreating the app.
5. `theme/tokens.ts` with the Obsidian tokens from ART_AND_AUDIO §1.1. **No colour literals in board code.** `motion.ts` holds every duration and easing constant.
6. A tiny tween helper on the Pixi ticker (no new dependency) for position, scale and alpha, with easeOutBack and easeOutCubic, interruptible.
7. Keep the keyboard and screen-reader support from the prototype (`role=group`, an aria-live cursor).
8. Set `data-ready="true"` after the first frame (used by the screenshots).

## Acceptance (all must be true)

- [ ] Moving a pawn tweens it; placing a wall animates in (simple versions; the full juice is P1-05)
- [ ] No full redraw per state change (verified by a counter or comment in code)
- [ ] Board stays crisp at 360 px and 1280 px wide
- [ ] Keyboard play still works
- [ ] Screenshots for all scenarios updated

## Out of scope

Drag interaction (P1-03), particles (P1-05), the Sandstone theme (P1-09).

## Pon's phone check

Pawns now glide instead of jumping instantly. Rotate the phone: the board stays sharp and fits.
