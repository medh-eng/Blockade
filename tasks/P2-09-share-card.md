# P2-09 · Share card image

**Phase:** 2 · Single-player loop + closed test · **Size:** S · **Difficulty:** medium · **Depends on:** P2-08

## Why

Every game creates one shareable highlight, so the game spreads through WhatsApp.

## Read first

- docs/ART_AND_AUDIO.md §1

## Build

1. Render a 1080×1350 PNG offscreen (Pixi `extract` or canvas): the final board, the result line, a mini Race Graph, the biggest Key Wall ("+7 detour!"), the OBELISK wordmark and the web link.
2. Share via `@capacitor/share` on Android, Web Share API (files) on the web, or download as a fallback.
3. A Share button on the result card and on the review screen.

## Acceptance (all must be true)

- [ ] The image looks right in both themes (attach examples)
- [ ] Share sheet opens on Android
- [ ] Web fallback downloads the image

## Pon's phone check

Win a game, tap Share, and send it to yourself on WhatsApp.
