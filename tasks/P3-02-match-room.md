# P3-02 · MatchRoom: authoritative rules, server clocks, alarms, settle once

**Phase:** 3 · Online · **Size:** L · **Difficulty:** hard · **Depends on:** P3-01

## Why

Fair, cheat-proof, lag-tolerant matches are the promise rivals break ('Reconnecting…'). This is the core of that promise.

## Read first

- docs/ARCHITECTURE.md §5 (all)
- docs/RULES.md §7–8

## Build

1. `protocol.ts` in the engine package (shared types only): the message unions from ARCHITECTURE §5 with `v: 1`, plus runtime validators (hand-written, no dependency).
2. `MatchRoom` DO using the **WebSocket Hibernation API** (`ctx.acceptWebSocket`, `webSocketMessage`, `webSocketClose`). Persist state in DO storage: record, clocks, seq, players, `settled`.
3. `act`: verify the sender is the side to move and `seq === lastSeq + 1`, apply via the engine, update clocks (subtract elapsed server time, add the increment), broadcast `applied`. Duplicate `seq` → resend the last `applied` (idempotent). Invalid → `reject`.
4. Clocks: a DO alarm set for the active player's flag time. On firing, re-check the clock and end by timeout if it really ran out.
5. Abort if the first player makes no move within 30 s of start (no rating). `resign`, `rematch` (both must agree → a new room id, colours swapped).
6. Settlement exactly once: write the match row + call the rating hook (P3-07 fills it in) in one D1 batch, guarded by `settled`.
7. Tests: two simulated clients play a full game; out-of-order and duplicate seq; a timeout via a mocked alarm; reconnect mid-turn gets a full `state`; settlement runs once even if `end` triggers twice.

## Acceptance (all must be true)

- [ ] All the listed tests pass
- [ ] Server never trusts client clocks
- [ ] Hibernation used (no setInterval keeping the DO awake)
- [ ] Protocol types shared with the client from the engine package

## Pon's phone check

No visible change yet; P3-04 connects the app.
