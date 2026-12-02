# P3-03 · Guest identity and profile API

**Phase:** 3 · Online · **Size:** S · **Difficulty:** medium · **Depends on:** P3-01

## Why

Zero-friction start: play online in seconds with no sign-up. Progress is saved by linking Google later (P3-09).

## Read first

- docs/ARCHITECTURE.md §5 (identity)

## Build

1. `POST /auth/guest` → create the player row (generated name "Player-XXXX", country from the `request.cf.country` header) and return `{ playerId, token }`. The token is HMAC-SHA256 signed (secret `AUTH_SECRET`), containing `playerId` and an issued-at time.
2. Middleware that verifies the token on every route and WebSocket hello.
3. `GET /me`, `PATCH /me` (name: 3–16 chars, letters, numbers and `_`, with a basic bad-word filter list in `content/`; country override), `POST /me/streak` (sync stub from P2-07).
4. Client: create a guest on the first online action, and store the token with Preferences.
5. Rate-limit guest creation per IP (a simple DO or D1 counter).

## Acceptance (all must be true)

- [ ] Token tamper test fails verification
- [ ] Name validation tests
- [ ] Client survives a server restart (token still valid)

## Pon's phone check

Tap Play Online once: you get a player name you can change in Profile.
