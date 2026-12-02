# P1-09 · Themes: Obsidian and Sandstone

**Phase:** 1 · The duel feels amazing · **Size:** M · **Difficulty:** medium · **Depends on:** P1-02

## Why

A light theme for bright sunlight (common in India) plus a premium dark hero. The token system also lets future paid themes be pure data.

## Read first

- docs/ART_AND_AUDIO.md §1.1

## Build

1. A `Theme` type covering every board, UI and pawn colour plus small style flags (e.g. cell bevel strength). Two themes: `obsidian` (default) and `sandstone`.
2. The CSS custom properties are generated from the active theme at runtime, so the React UI and Pixi always match.
3. Switch live without reloading (Settings, from P1-11; until then a debug toggle). Default follows the OS colour scheme on the first run.
4. Check contrast: add `tools/contrast.mjs` that verifies text tokens meet WCAG AA against their backgrounds, and run it in `npm test`.
5. Screenshots for both themes (extend the shots script with `?theme=`).

## Acceptance (all must be true)

- [ ] Both themes look intentional in every scenario screenshot
- [ ] No colour literals outside theme files (grep check in the contrast script)
- [ ] Contrast check passes

## Pon's phone check

Switch to Sandstone and play outdoors in daylight. Is everything readable?
