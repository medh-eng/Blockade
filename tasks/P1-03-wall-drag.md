# P1-03 · Wall drag from the tray, magnetic snap, rotate, confirm option

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** hard · **Depends on:** P1-02, P0-06

## Why

Placing walls is the core physical act of this game. It must be fast, precise and impossible to fumble. Rivals' biggest feel problem is misplaced walls.

## Read first

- docs/ART_AND_AUDIO.md §2 (wall drag rows), §5
- docs/RULES.md §4.2

## Build

1. Drag a wall out of the tray (one tray slot per wall kind with its stock count; Classic shows only Stone). While dragging, the ghost wall floats **48 px above the finger**.
2. Snap: find the nearest anchor within 0.6 cell of the ghost's centre for the current axis. If it is legal (via `previewWall`), snap and glow. If none is legal nearby, show the ghost red at the finger. Crossing to a new groove fires a `grooveTick` event (audio and haptics hook into it later).
3. Rotate: a rotate button in the action row, **or** a two-finger twist, **or** a quick drag-reversal flick. At least the button is required. The axis persists between drags.
4. Release on a legal groove places it. Release elsewhere or on an illegal groove returns the wall to the tray with the invalid animation and the refusal reason as a small toast ("Both players need a route", "Walls can't cross"…).
5. **Tap-to-place mode** (accessibility, and for players who dislike dragging): tap a tray item, then tap a groove to show the ghost, then tap again to confirm.
6. Setting `confirmPlacement` (off by default): when on, a dropped wall waits in place with ✓ / ✕ buttons.
7. Tap your pawn, or a highlighted cell, to move. Valid-move dots show by default, and the tap target is the whole cell.
8. Unit-test the pure snapping logic (`board/snap.ts`) without Pixi.

## Acceptance (all must be true)

- [x] Drag, snap and drop works with mouse and touch (Playwright drag test on the `opening` scenario)
- [x] No wall is ever placed on a groove that wasn't highlighted
- [x] Tap-to-place works with no drag at all
- [x] Refusal toasts use the RULES refusal reasons
- [x] Snap logic has unit tests

## Pon's phone check

Drag a wall from the bottom tray onto the board. It should float above your finger, click into grooves, and refuse to go where it's illegal. Try the rotate button.
