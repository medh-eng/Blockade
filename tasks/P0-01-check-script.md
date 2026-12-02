# P0-01 · One check command, engine barrel, formatting

**Phase:** 0 · Groundwork · **Size:** S · **Difficulty:** easy · **Depends on:** —

## Why

Every later task ends with 'run the checks'. One command means agents and CI always run the same thing.

## Read first

- AGENTS.md
- package.json, packages/engine/package.json, .github/workflows/check.yml

## Build

1. Add the root script `check` = `npm run typecheck && npm test && npm run build`.
2. Create `packages/engine/src/index.ts`, which re-exports the public API of `arsenal.ts`. Point `packages/engine/package.json` `exports` at `./src/index.ts`. Update the client imports if needed (they already use `@obelisk/engine`).
3. Change the `test` script to pick up `packages/*/src/**/*.test.ts` (engine now, other packages later) while staying on `node --test` with type stripping.
4. Add Prettier (dev dependency) with `.prettierrc` (`printWidth 110`, double quotes, trailing commas "all") and the scripts `format` / `format:check`. Format the repo once in a **separate commit** titled `chore: format`.
5. Update `.github/workflows/check.yml` to run `npm run format:check` and `npm run check` instead of the individual steps (keep the Android steps).
6. Add `artifacts/` to `.gitignore`.

## Acceptance (all must be true)

- [x] `npm run check` runs typecheck, tests and build, and exits 0
- [x] CI uses `npm run check` and `format:check`
- [x] Engine imported only through `src/index.ts`
- [x] All 15 existing tests still pass

## Out of scope

Changing any game behaviour.

## Pon's phone check

Nothing visible changes. The PR's green tick in GitHub is the check.
