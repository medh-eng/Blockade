# OBELISK — Roadmap v2 (replaces the 34-week plan)

**Goal:** a polished public launch on Google Play by **late March – April 2027**, with the same build live on the web.
**How:** about 48 PR-sized tasks run by coding agents (Claude Sonnet/Opus in Claude Code, or OpenAI Codex). Pon reviews each PR on his phone. The status of every task lives in [`tasks/README.md`](../tasks/README.md).

Why the plan is shorter than the original 34 weeks: agents write code quickly. The real limits are (a) Pon's time to playtest and approve, and (b) Google's account verification and app review. The plan therefore does the offline game first (no server risk), puts every account and store step into one **Publishing Day** at the end (DECISIONS D-010), and leaves everything that doesn't affect week-one retention until after launch.

**Progress (Dec 4, 2026):** all of Phase 0, P1-01 → P1-03, P2-01 and P3-01 are merged, and six Phase 1 PRs are in review. That is about four weeks ahead of the dates below, which are now worst-case. The publisher is Medhaneeka Healthcare Private Limited (Medhaneeka Games) on an organization account, so no 14-day closed test is needed. The earliest launch depends on the D-U-N-S number, Play account verification and Google's review of the app.

---

## Phase 0 · Groundwork — week of Dec 2

Make the repo agent-proof: one check command, a playable link on the phone, screenshots on every PR, and a clean engine with both rule sets.

| ID    | Task                                                                  | Depends on |
| ----- | --------------------------------------------------------------------- | ---------- |
| P0-01 | `npm run check`, engine barrel, formatting                            | —          |
| P0-02 | Deploy `main` to GitHub Pages (playable on the phone)                 | P0-01      |
| P0-03 | Scenario mode + phone screenshot harness                              | P0-01      |
| P0-04 | Engine: split modules + Classic / Arsenal rule sets                   | P0-01      |
| P0-05 | Engine: notation, match records, replay, repetition draw, forced pass | P0-04      |
| P0-06 | Engine: shortest path, wall preview, wall enumeration (+ perf test)   | P0-04      |

**Exit gate:** Pon opens the Pages link on his phone and plays a Classic duel. Each PR shows phone screenshots. `npm run check` is green.

## Phase 1 · The duel feels amazing — Dec 9 → Jan 4

The single most important phase. A 15-second screen recording should look and sound better than any rival.

| ID    | Task                                                                | Depends on   |
| ----- | ------------------------------------------------------------------- | ------------ |
| P1-01 | App shell: screens, store, MatchSource, full-screen match layout    | P0-03, P0-04 |
| P1-02 | Board renderer v2 (layered scene, responsive, theme tokens, ticker) | P1-01        |
| P1-03 | Wall drag from the tray, magnetic snap, rotate, confirm option      | P1-02, P0-06 |
| P1-04 | Path Sight: route threads, race meter, drag preview "+N"            | P1-03        |
| P1-05 | Motion & FX pack                                                    | P1-02        |
| P1-06 | AudioEngine v2: buses, cue registry, file override                  | P1-01        |
| P1-07 | Adaptive three-layer music                                          | P1-06        |
| P1-08 | Haptics                                                             | P1-01        |
| P1-09 | Themes: Obsidian + Sandstone                                        | P1-02        |
| P1-10 | Clocks, Pass & Play polish, resign, result card, rematch            | P1-01        |
| P1-11 | Settings screen + storage                                           | P1-01        |
| P1-12 | Android shell polish (id, icon, splash, back button, keep awake)    | P1-01        |

**Exit gate (Pon's playtest):** five people each play a Pass & Play match on Pon's phone without being taught. Nobody drops a wall by accident or misses a legal move, and at least three ask for a rematch.

## Phase 2 · Single-player loop — Jan 5 → Jan 25

Everything a player needs to come back tomorrow, with no server yet.

| ID    | Task                                              | Depends on   |
| ----- | ------------------------------------------------- | ------------ |
| P2-01 | Fast engine for search + fuzz cross-check         | P0-05        |
| P2-02 | Bot search (iterative alpha-beta) in a Web Worker | P2-01        |
| P2-03 | Bot personas + ladder screen                      | P2-02, P1-01 |
| P2-04 | First-run tutorial (≤ 90 s)                       | P1-04, P2-03 |
| P2-05 | Puzzle format + puzzle player                     | P0-05, P1-02 |
| P2-06 | Puzzle mining tool + 200 verified puzzles         | P2-02, P2-05 |
| P2-07 | Daily puzzle + streak + weekly freeze             | P2-05        |
| P2-08 | Race Graph review + replay scrubber               | P0-05, P1-01 |
| P2-09 | Share card image                                  | P2-08        |
| P2-10 | Home screen + local profile & stats               | P2-03, P2-07 |
| P2-11 | Signed release AAB workflow                       | P1-12        |

**Exit gate:** the release workflow builds an installable APK and an AAB (signed automatically once the keystore secrets exist on Publishing Day). Pon and his playtesters can play bots, puzzles and Pass & Play fully offline from the APK.

## Phase 3 · Online — Jan 26 → Feb 22

| ID    | Task                                                               | Depends on          |
| ----- | ------------------------------------------------------------------ | ------------------- |
| P3-01 | Server scaffold: Worker + Durable Objects + D1 + CI deploy         | P0-05               |
| P3-02 | MatchRoom: authoritative rules, server clocks, alarms, settle once | P3-01               |
| P3-03 | Guest identity + profile API                                       | P3-01               |
| P3-04 | Client net layer + OnlineMatch + reconnect                         | P3-02, P3-03, P1-01 |
| P3-05 | Friend challenge links (web join) + rematch                        | P3-04               |
| P3-06 | Ranked matchmaker + honest bot offer while waiting                 | P3-04, P2-03        |
| P3-07 | Glicko-2 ratings + tiers + settlement                              | P3-02               |
| P3-08 | Leaderboards (global / country / played-with)                      | P3-07               |
| P3-09 | Google sign-in to save progress (link guest)                       | P3-03               |
| P3-10 | Emotes, report/block, rate limits, Sentry                          | P3-04               |

**Exit gate:** the automated two-client simulations (with random disconnects) pass: no result is ever settled twice, ratings update correctly, and reconnects resume within 3 s. Real-phone online testing happens as soon as Cloudflare is set up (Publishing Day step 1, or earlier if Pon chooses).

## Phase 4 · Launch — Feb 23 → Mar 22

| ID    | Task                                                 | Depends on   |
| ----- | ---------------------------------------------------- | ------------ |
| P4-01 | OBELISK Plus via RevenueCat + honest paywall         | P2-10        |
| P4-02 | Deep review (bot analysis per move)                  | P2-02, P2-08 |
| P4-03 | Arsenal intro cards + weekend Arsenal event queue    | P3-06, P4-04 |
| P4-04 | Remote config, minimum version, maintenance banner   | P3-01        |
| P4-05 | Privacy policy, in-app account deletion, legal pages | P3-03        |
| P4-06 | Store screenshots + trailer capture from scenarios   | P0-03, P1-05 |
| P4-07 | Performance pass, low-end mode, device QA script     | P1-05, P1-07 |
| P4-08 | i18n infrastructure + Hindi                          | P2-10        |
| P4-09 | Release candidate checklist & go/no-go               | all          |

**Exit gate (agents):** every task merged, `docs/HUMAN_TASKS.md` Publishing Day list complete, and the release-candidate tag builds.

## Publishing Day · Pon (about one working day)

Follow the ordered list in `docs/HUMAN_TASKS.md`: Cloudflare → domain → keystore → Play Console app + internal test → Google sign-in → Sentry → Plus products + RevenueCat → final QA on 3 phones → listing → content forms → production release (20% staged).

**Launch gate:** Google approves the app, the public web app is live on the custom domain, and internal testing on Pon's phones shows no crashes.

## Phase 5 · After launch (backlog, ordered by expected impact)

1. **Rivals:** "add as rival" after a match, head-to-head record, one-tap rematch invite.
2. **Async "Letters" games** with friends (a move a day, with push notifications). This also helps while the player base is small.
3. **Daily Royale:** a scheduled knockout bracket (the rivals' biggest retention event).
4. **Seasons:** monthly ladder resets with tier rewards (cosmetic only).
5. **Bullseye 4P** (casual first), then **Collapse** (its own ruleset section in RULES.md first).
6. **Watch** tab for top-rated live games (once matches are frequent enough).
7. **9:16 replay video clips** (the share card already exists; video is the upgrade).
8. Premium themes, pawn styles and audio packs (Plus).
9. Android home-screen widget for the daily puzzle and streak.
10. iOS (same Capacitor project), Steam (an Electron or Tauri wrapper).

## Rhythm

- **Daily:** an agent takes the next unblocked task and opens a PR with screenshots. Pon plays the preview or APK and either merges or comments.
- **Weekly:** a 20-minute playtest with 2–3 people. Write notes in `docs/playtests/YYYY-MM-DD.md`, which agents read before UI tasks.
- **At each exit gate:** tag `v0.N`, and update this roadmap if reality differs.
