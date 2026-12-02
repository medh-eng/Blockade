# P4-04 · Remote config, minimum version, maintenance banner

**Phase:** 4 · Launch · **Size:** S · **Difficulty:** easy · **Depends on:** P3-01

## Why

Change events, flags and messages without shipping an update, and force-update clients when the protocol changes.

## Read first

- docs/ARCHITECTURE.md §5

## Build

1. `GET /config` (Workers KV or D1, cached for 5 min) returns `{ minVersionCode, latestVersionCode, maintenance?: { message, until }, flags: {...}, arsenalEvent }`.
2. The client fetches it at start and on resume. Below `minVersionCode` → a blocking "Update required" screen with a Play link (offline play is still allowed). Maintenance → a banner, and online buttons are disabled with an honest message.
3. `tools/config.mjs` to update the config from a JSON file using the Cloudflare API (instructions for Pon).

## Acceptance (all must be true)

- [ ] Update-required flow tested
- [ ] Offline modes unaffected by a config fetch failure

## Pon's phone check

The agent sets a maintenance message, and you should see the banner within 5 minutes.
