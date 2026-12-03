# P3-01 · Server scaffold: Worker, Durable Objects, D1, CI deploy

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P0-05

## Why

The foundation for every online feature, on a single vendor (DECISIONS D-002).

## Read first

- docs/ARCHITECTURE.md §5–6
- docs/DECISIONS.md D-002
- docs/HUMAN_TASKS.md (Cloudflare secrets)

## Build

1. `packages/server` with `wrangler.toml`: one Worker, Durable Object classes `MatchRoom` and `Matchmaker` (SQLite-backed, `new_sqlite_classes` migration), and a D1 binding `DB`. Use the current Wrangler 4.x and `@cloudflare/workers-types`.
2. `migrations/0001_init.sql` from the ARCHITECTURE D1 schema.
3. Routes stub: `GET /health`, and `POST /auth/guest`, `GET /match/:id` (WebSocket upgrade) and `POST /queue` returning 501 for now.
4. Vitest + `@cloudflare/vitest-pool-workers` for server tests; a `/health` test. Wire into `npm run check` (skip gracefully if the pool can't run offline, and say so).
5. `.github/workflows/server.yml`: on push to `main` touching `packages/server/**` or `packages/engine/**`, apply D1 migrations, then `wrangler deploy` using the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
6. `docs/SERVER.md`: how to run locally (`npx wrangler dev`) and the environment and secret names.

## Acceptance (all must be true)

- [x] `wrangler dev` serves /health locally
- [x] The server imports the engine via `@obelisk/engine` and bundles fine
- [ ] Deploy workflow succeeds once Pon adds the secrets

The local D1 migration and Worker bundle are verified. The deployment check requires the Cloudflare settings in [SERVER.md](../docs/SERVER.md).

## Pon's phone check

After you add the Cloudflare secrets, open the /health URL the PR gives you. It should say ok.
