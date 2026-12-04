# P3-09 · Google sign-in to save progress (link the guest)

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P3-03

## Why

Players who invest time must not lose it when they change phones. Ask only after they're hooked (after the first win).

## Read first

- docs/HUMAN_TASKS.md (OAuth client)

## Build

1. A Capacitor Google sign-in plugin that uses Android Credential Manager (e.g. `@capgo/capacitor-social-login`; confirm Capacitor 8 support before choosing, and justify it in the PR). On web, use Google Identity Services.
2. `POST /auth/google { idToken }`: verify the token signature against Google's JWKS (cached) and the `aud` against our client ids. If the `google_sub` is new → attach it to the current guest. If it already belongs to another player → offer to switch to that account (and warn that the current guest progress stays on the old guest).
3. Show "Don't lose your progress: Continue with Google" once after the first win, and in Profile.
4. Sign out, and delete the account (P4-05 completes the deletion flow).
5. **Works before Publishing Day:** the Google client IDs come from build and Worker config (`GOOGLE_WEB_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`). While they are missing, the "Continue with Google" button is hidden and everything else works. Add the OAuth-client steps (including how to get the SHA-256 fingerprints from Play App Signing) to the Publishing Day list in `docs/HUMAN_TASKS.md`.

## Acceptance (all must be true)

- [ ] Server verification tested with fixture tokens
- [ ] Linking keeps the rating and history
- [ ] The prompt appears at most once automatically
- [ ] With no client IDs configured, the app shows no Google button and has no errors

## Pon's phone check

Win a game, tap Continue with Google, then install the app on a second phone and sign in. Your rating should be there.
