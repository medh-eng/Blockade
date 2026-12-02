# P0-02 · Deploy main to GitHub Pages so Pon can play on his phone

**Phase:** 0 · Groundwork · **Size:** S · **Difficulty:** easy · **Depends on:** P0-01

## Why

Pon must be able to open one link on his phone and play the latest version. That link is the heartbeat of the project.

## Read first

- AGENTS.md
- docs/ARCHITECTURE.md §6
- packages/client/vite.config.ts (base is already './')

## Build

1. Add `.github/workflows/pages.yml`: on push to `main` (and `workflow_dispatch`), run `npm ci`, `npm run build`, then upload `packages/client/dist` with `actions/upload-pages-artifact` and deploy with `actions/deploy-pages`. Use pinned action SHAs, as `check.yml` does. Permissions: `pages: write`, `id-token: write`.
2. Make sure asset paths work under `/Blockade/` (the repository path is case-sensitive).
3. Show a tiny build stamp (short commit SHA + date) in a corner of the app, injected at build time through Vite `define` (`__BUILD__`). This tells Pon which version he is looking at.
4. In README.md, add a "Play the latest build" link at `https://medh-eng.github.io/Blockade/`.

## Acceptance (all must be true)

- [ ] The workflow succeeds on `main` (Pon must first set Pages source = GitHub Actions; see HUMAN_TASKS)
- [ ] The site loads on a phone with no console errors
- [x] The build stamp is visible and matches the commit used for the build

The build and stamp were verified in Chromium at 412 × 915 under `/Blockade/`. The live deployment and physical phone check follow the switch to GitHub Actions.

## Notes for the agent

If the deploy fails with a permissions or Pages-not-enabled error, say so clearly in the PR. That is Pon's settings step, not a code bug.

## Pon's phone check

Open https://medh-eng.github.io/Blockade/ on your phone. You should see the game and a small version code in the corner that matches the latest commit.
