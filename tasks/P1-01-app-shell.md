# P1-01 · App shell: screens, store, MatchSource and a full-screen match layout

**Phase:** 1 · The duel feels amazing · **Size:** L · **Difficulty:** medium · **Depends on:** P0-03, P0-04

## Why

The prototype is a scrolling web page. A game needs screens, and a match screen where the board fills the phone with nothing scrolling.

## Read first

- docs/VISION.md
- docs/ART_AND_AUDIO.md §1.3 (layout diagram)
- docs/ARCHITECTURE.md §4
- packages/client/src/main.tsx

## Build

1. Add `zustand`. Create `app/store.ts` (current screen, settings stub, active match) and a minimal screen router: `home`, `match`, `settings` (placeholder), with a hardware/browser back that returns home.
2. `app/match/MatchSource.ts` interface: `state()`, `subscribe(fn)`, `submit(action)`, `resign()`, `rematch()`. Implement `LocalMatch` (Pass & Play) on top of the engine.
3. Match screen exactly as in the ART_AND_AUDIO §1.3 diagram: rival bar, a race-meter placeholder, the square board (width = viewport − 16 px, limited by the available height), your bar, the wall tray (buttons for now), the action row (rotate, menu, resign). Use `100dvh` with safe-area insets, and **no scrolling at 360×640 and above**.
4. Home screen (simple for now): logo, "Pass & Play" with a rule-set choice (Classic or Arsenal), and Settings. The old marketing heading and side panels go away; move the "How to play" text into a sheet opened from the menu.
5. Landscape and desktop: the board on the left, the panels on the right.
6. Move the scenario mode (P0-03) onto the new match screen.

## Acceptance (all must be true)

- [x] Match screen has no scrollbars at 360×640, 412×915 and 1280×800 (shots prove it)
- [ ] Board side ≥ 60% of the viewport height on 412×915
- [x] Pass & Play works end to end for both rule sets, with rematch
- [x] Old prototype layout removed only after the new one works

At 412×915 the required square board has a maximum side of 396 px after margins. The 60% target would require 549 px of width. The verified layout uses the full available width.

## Out of scope

New board graphics (P1-02), drag (P1-03), clocks (P1-10).

## Pon's phone check

Open the link, then Pass & Play → Classic. The board should fill most of the screen and nothing should scroll. Play a full game with a friend.
