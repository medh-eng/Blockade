# P3-10 · Emotes, report and block, rate limits, Sentry

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P3-04

## Why

Keep it kind and keep it running. No free-text chat (DECISIONS), but players still want to say 'good game'.

## Read first

- docs/VISION.md
- docs/ARCHITECTURE.md §5

## Build

1. Emotes: 8 fixed ones (👋 Hi · 👍 Good move · 😮 Wow · 🤔 Hmm · 🙏 Thanks · 🔥 Nice wall · 😅 Oops · 🤝 GG), with a cooldown of 3 s and a mute-opponent toggle.
2. Report (reason list) and Block (never match again) from the post-game screen. Reports go to D1.
3. Rate limits per player for messages and challenge creation.
4. Sentry for the client (`@sentry/capacitor` + `@sentry/react`) and the Worker (`@sentry/cloudflare`), with DSNs from secrets and no personal data. Check whether the Sentry Android SDK adds native `.so` libraries (16 KB page-size compatibility); if it does, confirm they are aligned or drop native crash capture.
5. **Works before Publishing Day:** Sentry turns on only when `SENTRY_DSN_CLIENT` / `SENTRY_DSN_WORKER` exist; without them it is a silent no-op. Add the Sentry account steps to the Publishing Day list.

## Acceptance (all must be true)

- [ ] Emote spam is throttled
- [ ] A blocked player is never matched again (test)
- [ ] A deliberate test error reaches a mocked Sentry transport in tests (and real Sentry once the DSNs exist)

## Pon's phone check

Send emotes during an online game. After the game, try Block on a test account.
