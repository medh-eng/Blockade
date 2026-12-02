# P4-01 · OBELISK Plus via RevenueCat, with an honest paywall

**Phase:** 4 · Launch · **Size:** M · **Difficulty:** medium · **Depends on:** P2-10

## Why

Sustainable revenue without hurting reviews (DECISIONS D-006).

## Read first

- docs/DECISIONS.md D-006
- docs/HUMAN_TASKS.md (RevenueCat, products)

## Build

1. `@revenuecat/purchases-capacitor`. Configure it with the public SDK key (from env at build time). Entitlement `plus`. Products `obelisk_plus_lifetime` (one-time) and `obelisk_plus_monthly`.
2. `entitlements.ts`: `isPlus()` with a cached state. Use the RevenueCat app user id = our playerId once online exists.
3. The paywall screen lists exactly what Plus gives (from D-006), shows both prices loaded from the store (never hard-coded), restore purchases, terms and privacy links, and a close button that is always visible. No countdown timers. No pre-selected subscription.
4. Gates: deep review beyond 1 per day (P4-02), the puzzle archive beyond the daily puzzle + 20 free, and a supporter badge. **Never gate ranked or core play.**
5. The server knows about Plus via a RevenueCat webhook → `players.plus` (for the badge on leaderboards).
6. On web, show the paywall as "available in the Android app" for now.

## Acceptance (all must be true)

- [ ] Purchase, restore and cancel tested with Play license testers (document the steps)
- [ ] Paywall copy reviewed against D-006 and literally true
- [ ] Free players can still play everything core

## Pon's phone check

With a license-tester account, buy Lifetime (you are not charged), reinstall, and Restore.
