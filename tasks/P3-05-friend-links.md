# P3-05 · Friend challenge links (web join) and rematch

**Phase:** 3 · Online · **Size:** M · **Difficulty:** medium · **Depends on:** P3-04

## Why

The cheapest growth engine: a WhatsApp link that opens straight into a game, even without installing the app.

## Read first

- docs/VISION.md (cold-start)
- docs/ARCHITECTURE.md §5

## Build

1. "Challenge a friend" → `POST /challenge` creates a 6-character code + room, then shares `https://<domain>/c/<code>` with a message ("I challenge you to OBELISK, Blitz 3|2: <link>").
2. The web build handles `/c/<code>`: it joins as a guest instantly and plays in the mobile browser. After the game: "Get the app" (Play link) + Rematch.
3. Android App Links: `assetlinks.json` served by the Worker, and an intent filter, so links open in the app when it is installed.
4. "Play with a Code": type a code to join.
5. Rematch: both press it → a new room, colours swapped. The existing room tells the other player "Rematch requested".
6. Links expire after 24 h or after one game is played.
7. The link origin is config (`PUBLIC_WEB_ORIGIN`). Until the custom domain exists (Publishing Day), it uses the deployed web build's URL, so nothing waits on the domain.

## Acceptance (all must be true)

- [ ] Link opens in a phone browser and plays a full game against the app
- [ ] App Links verified on the debug APK (document how)
- [ ] Expired codes show a friendly message

## Pon's phone check

Send yourself a challenge link on WhatsApp and open it on a second phone without the app. Then rematch.
