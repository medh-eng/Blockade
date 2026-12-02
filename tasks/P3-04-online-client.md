# P3-04 · Client net layer, OnlineMatch, reconnect

**Phase:** 3 · Online · **Size:** L · **Difficulty:** hard · **Depends on:** P3-02, P3-03, P1-01

## Why

This connects the app to the server and makes reconnects invisible.

## Read first

- docs/ARCHITECTURE.md §4–5
- packages/client/src/app/match/MatchSource.ts

## Build

1. `net/socket.ts`: a WebSocket wrapper with exponential backoff (250 ms → 4 s, with jitter), a heartbeat ping every 10 s, and online/offline and app pause/resume handling (reconnect immediately on resume or on a network change).
2. `OnlineMatch` implements MatchSource. Submitting sends `act` with the next seq and shows the move as _pending_ (a ghost at 60% alpha) until `applied`. A `reject` snaps back with the invalid feedback.
3. The clock display interpolates locally from the last server clock snapshot.
4. Connection indicator: a small dot (green, amber or red) on the bars. Only after **3 s** of disconnection show "Reconnecting…" (no flashing on short blips). Show the opponent's status ("Opponent reconnecting…").
5. A test harness (`tools/net-sim.mjs`) that runs a local wrangler dev server + two headless clients, with random disconnects, verifying both clients end with identical records.

## Acceptance (all must be true)

- [ ] The net-sim test passes with 20% random disconnects
- [ ] A Wi-Fi → mobile-data switch on a real phone resumes within 3 s (Pon verifies)
- [ ] No duplicate actions ever applied

## Pon's phone check

Play a friend online, and in the middle turn Wi-Fi off and on. The game should carry on without drama.
