# P0-04 · Engine: split into modules and add Classic and Arsenal rule sets

**Phase:** 0 · Groundwork · **Size:** M · **Difficulty:** medium · **Depends on:** P0-01

## Why

Ranked launches with Classic rules (DECISIONS D-003). The prototype engine only knows Arsenal. Splitting it now keeps every later engine task small.

## Read first

- docs/RULES.md §1–5
- docs/ARCHITECTURE.md §2–3
- packages/engine/src/arsenal.ts + arsenal.test.ts

## Build

1. Split `arsenal.ts` into `types.ts`, `geometry.ts`, `paths.ts` (route length) and `rules.ts`, re-exported from `index.ts`. Delete `arsenal.ts` once everything is moved. Move the tests into matching `*.test.ts` files.
2. Add `RuleSet = { id: "classic" | "arsenal"; stock: Record<WallType, number> }` and `RULE_SETS`, then make the constructor `createGame({ ruleSet = "classic", first = 0 } = {})`. Store `ruleSet` on `Game`.
3. Placing a wall kind whose stock in this rule set is 0 is refused as `stock` (already true via stock counts; add explicit tests for classic + phantom).
4. Add tests for Classic: a 10-stone inventory, 10 placements then `stock`, all the existing movement tests run under both rule sets (parameterise them), and a full scripted Classic game to a win.
5. Update the client to start Classic by default, with a temporary rule-set toggle in the existing UI (the toggle will move to the new shell in P1-01).

## Acceptance (all must be true)

- [ ] Every test from the prototype still passes (moved, not weakened)
- [ ] Classic and Arsenal both covered; at least 25 tests in total
- [ ] Public API documented with TSDoc on every export in `index.ts`
- [ ] No behaviour change for Arsenal

## Out of scope

Notation, hashing and previews (P0-05, P0-06).

## Pon's phone check

On the Pages link, switch between Classic and Arsenal. Classic shows 10 plain walls; Arsenal shows 8 + Phantom + Gate.
