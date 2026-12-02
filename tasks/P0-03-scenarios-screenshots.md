# P0-03 · Scenario mode and phone screenshot harness

**Phase:** 0 · Groundwork · **Size:** M · **Difficulty:** medium · **Depends on:** P0-01

## Why

Agents can't hold a phone. Deterministic screenshots let an agent check its own visual work, let Pon review PRs without installing anything, and later produce the store screenshots.

## Read first

- AGENTS.md
- docs/ARCHITECTURE.md §4 (scenario mode)
- packages/client/src/main.tsx

## Build

1. `packages/client/src/scenarios/index.ts`: a registry of named scenarios. Each is `{ name, description, build(): { game, ui } }` and uses only engine calls to build positions. Start with: `opening`, `midgame-walls` (6–8 walls, both pawns mid-board), `jump-available`, `arsenal-phantom` (a Phantom with 1 turn left), `arsenal-gate`, `near-win` (a pawn 1 step from goal), `victory`.
2. On load, if `?scenario=<name>` is present, start the match screen in that state, with animations disabled and the build stamp hidden. Unknown names show a list of the valid ones.
3. `tools/shots.mjs` (Playwright, Chromium): start `vite preview`, visit every scenario at 412×915 @2x (plus 360×800 and 1280×800 for `opening`), wait for a `data-ready="true"` attribute that the board sets after its first render, and save to `artifacts/shots/<scenario>-<w>x<h>.png`.
4. Root script `shots`. Playwright goes in devDependencies. Document `npx playwright install chromium` in AGENTS.md if it is needed.
5. CI: add a `shots` job to `check.yml` (after build) that uploads `artifacts/shots` as the artifact `phone-screenshots`.

## Acceptance (all must be true)

- [x] `npm run shots` produces at least 9 PNGs locally
- [x] Screenshots are identical across two runs (no animation or time differences)
- [x] CI uploads the `phone-screenshots` artifact
- [x] Every scenario builds through engine calls only (no hand-made illegal states)

## Out of scope

Visual redesign. Screenshots show the current prototype UI for now.

## Pon's phone check

Open the PR, go to Checks → Artifacts → `phone-screenshots`, download, and look at the pictures. On your phone, try …/Blockade/?scenario=near-win.
