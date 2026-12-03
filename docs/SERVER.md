# OBELISK server

The Worker exposes a health check and declares SQLite-backed MatchRoom and Matchmaker Durable Object bindings. Guest sign-in, matchmaking, and match connections return HTTP 501 while those features are under development.

## Local development

```sh
npm ci
npm run dev -w @obelisk/server
```

Open `/health` on the local URL printed by Wrangler. The response includes `ok: true` and the shared engine rules version.

Run `npx --no-install wrangler d1 migrations apply DB --local` from `packages/server` to apply the D1 schema to the local database. The all-zero ID in `wrangler.toml` is a placeholder for the local emulator.

`npm run check` includes the Worker tests. They use Cloudflare’s Vitest plugin, the maintained successor to the Workers test pool, and run in the local Workers runtime after dependencies are installed.

## Deployment configuration

| GitHub setting                               | Value                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| Actions secret `CLOUDFLARE_API_TOKEN`        | Token with Cloudflare Workers and D1 write permissions for the deployment account |
| Actions secret `CLOUDFLARE_ACCOUNT_ID`       | Cloudflare account ID                                                             |
| Actions variable `CLOUDFLARE_D1_DATABASE_ID` | ID of the Cloudflare D1 database named `obelisk`                                  |

The server workflow builds its production configuration, applies pending migrations to that database, and deploys the Worker from `main`. Open `/health` on the Worker URL shown in the deployment log.
