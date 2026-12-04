# Task board

Every task is one PR. Agents never wait for Pon's accounts or keys (AGENTS.md §6). An agent takes the **first row with status `todo` whose dependencies are all `done`**. Statuses: `todo` → `review` (PR open) → `done` (merged). **The Status column updates itself** (workflow "Update task board"); PRs must not edit this file.

## How Pon starts a task (copy-paste)

**Claude Code (Sonnet or Opus), on the web or in the terminal, with this repo open:**

```
Read AGENTS.md, then do task tasks/P0-01-check-script.md exactly as written.
Work on a new branch, run the checks, and open a pull request when done.
```

**OpenAI Codex (cloud task on medh-eng/blockade):**

```
Follow AGENTS.md. Implement tasks/P0-01-check-script.md. Meet every acceptance item,
run `npm run check`, update tasks/README.md status to `review`, and open a PR.
```

Replace the file name with the task you want. For tasks marked **hard**, use the strongest model (Claude Opus or Codex on high reasoning), or ask a second agent to review the PR before you merge:

```
Review PR #<n> against tasks/<file>.md and AGENTS.md. List any acceptance item that
is not met and any bug you find. Do not change code; comment only.
```

## Tasks that can run in parallel

Two agents may work at once when neither task depends on the other and they touch different areas:

- Phase 0: P0-02 and P0-03 and P0-04 can run in parallel after P0-01.
- Phase 1: the UI tasks all touch the same central files (the match screen, the app store, board events, styles, the screenshot tool), so **run at most two at a time** and merge each before starting the next. P1-12 (Android shell) and the P2 engine tasks are safe to run beside them.
- Phase 2: P2-01→P2-02→P2-03 is the critical lane. P2-05, P2-08 and P2-11 can run alongside it.
- Phase 3: P3-01 first, then P3-02 and P3-03 in parallel.

## When GitHub says a PR "has conflicts"

This happens when two PRs changed the same lines. Merge PRs **one at a time**, in task-number order, and play the Pages link after each one. If the next PR then shows "This branch has conflicts", paste this to an agent (Claude Code or Codex):

```
PR #<n> has merge conflicts with main. Follow AGENTS.md §2 step 9: merge main into the
branch, resolve every conflict keeping both features working, re-run npm run check and
npm run shots, push, and tell me what you had to combine.
```

Then wait for the green check and merge it.

## Status board

| ID    | Task                                                                                                     | Depends on          | Size | Difficulty | Status |
| ----- | -------------------------------------------------------------------------------------------------------- | ------------------- | ---- | ---------- | ------ |
| P0-01 | [One check command, engine barrel, formatting](P0-01-check-script.md)                                    | —                   | S    | easy       | done   |
| P0-02 | [Deploy main to GitHub Pages so Pon can play on his phone](P0-02-pages-deploy.md)                        | P0-01               | S    | easy       | done   |
| P0-03 | [Scenario mode and phone screenshot harness](P0-03-scenarios-screenshots.md)                             | P0-01               | M    | medium     | done   |
| P0-04 | [Engine: split into modules and add Classic and Arsenal rule sets](P0-04-engine-rulesets.md)             | P0-01               | M    | medium     | done   |
| P0-05 | [Engine: notation, match records, replay, repetition draw, forced pass](P0-05-engine-notation.md)        | P0-04               | M    | medium     | done   |
| P0-06 | [Engine: shortest path, wall preview and wall enumeration](P0-06-engine-paths-preview.md)                | P0-04               | M    | medium     | done   |
| P1-01 | [App shell: screens, store, MatchSource and a full-screen match layout](P1-01-app-shell.md)              | P0-03, P0-04        | L    | medium     | done   |
| P1-02 | [Board renderer v2: layered scene, responsive, theme tokens, animation loop](P1-02-board-renderer-v2.md) | P1-01               | L    | **hard**   | done   |
| P1-03 | [Wall drag from the tray, magnetic snap, rotate, confirm option](P1-03-wall-drag.md)                     | P1-02, P0-06        | M    | **hard**   | done   |
| P1-04 | [Path Sight: route threads, race meter, drag preview](P1-04-path-sight.md)                               | P1-03               | M    | medium     | todo   |
| P1-05 | [Motion and FX pack](P1-05-motion-fx.md)                                                                 | P1-02               | M    | medium     | todo   |
| P1-06 | [AudioEngine v2: buses, cue registry, file override](P1-06-audio-engine.md)                              | P1-01               | M    | medium     | todo   |
| P1-07 | [Adaptive three-layer music](P1-07-adaptive-music.md)                                                    | P1-06               | M    | medium     | todo   |
| P1-08 | [Haptics](P1-08-haptics.md)                                                                              | P1-01               | S    | easy       | todo   |
| P1-09 | [Themes: Obsidian and Sandstone](P1-09-themes.md)                                                        | P1-02               | M    | medium     | todo   |
| P1-10 | [Clocks, Pass & Play polish, resign, result card, rematch](P1-10-clocks-result.md)                       | P1-01               | M    | medium     | todo   |
| P1-11 | [Settings screen and storage](P1-11-settings.md)                                                         | P1-01               | S    | easy       | todo   |
| P1-12 | [Android shell polish: app id, icon, splash, back button, keep awake](P1-12-android-shell.md)            | P1-01               | M    | medium     | todo   |
| P2-01 | [Fast engine for search, with a fuzz cross-check](P2-01-fast-engine.md)                                  | P0-05               | L    | **hard**   | done   |
| P2-02 | [Bot search (iterative alpha-beta) in a Web Worker](P2-02-bot-search.md)                                 | P2-01               | L    | **hard**   | todo   |
| P2-03 | [Bot personas and the ladder screen](P2-03-bot-personas.md)                                              | P2-02, P1-01        | M    | medium     | todo   |
| P2-04 | [First-run tutorial (90 seconds or less)](P2-04-tutorial.md)                                             | P1-04, P2-03        | M    | medium     | todo   |
| P2-05 | [Puzzle format and puzzle player](P2-05-puzzle-player.md)                                                | P0-05, P1-02        | M    | medium     | todo   |
| P2-06 | [Puzzle mining tool and 200 verified puzzles](P2-06-puzzle-mining.md)                                    | P2-02, P2-05        | M    | **hard**   | todo   |
| P2-07 | [Daily puzzle, streak and weekly freeze](P2-07-daily-streak.md)                                          | P2-05               | S    | easy       | todo   |
| P2-08 | [Race Graph review and replay scrubber](P2-08-race-graph-review.md)                                      | P0-05, P1-01        | M    | medium     | todo   |
| P2-09 | [Share card image](P2-09-share-card.md)                                                                  | P2-08               | S    | medium     | todo   |
| P2-10 | [Home screen and local profile and stats](P2-10-home-profile.md)                                         | P2-03, P2-07        | M    | medium     | todo   |
| P2-11 | [Signed release AAB workflow](P2-11-release-aab.md)                                                      | P1-12               | S    | medium     | todo   |
| P3-01 | [Server scaffold: Worker, Durable Objects, D1, CI deploy](P3-01-server-scaffold.md)                      | P0-05               | M    | medium     | done   |
| P3-02 | [MatchRoom: authoritative rules, server clocks, alarms, settle once](P3-02-match-room.md)                | P3-01               | L    | **hard**   | todo   |
| P3-03 | [Guest identity and profile API](P3-03-guest-identity.md)                                                | P3-01               | S    | medium     | todo   |
| P3-04 | [Client net layer, OnlineMatch, reconnect](P3-04-online-client.md)                                       | P3-02, P3-03, P1-01 | L    | **hard**   | todo   |
| P3-05 | [Friend challenge links (web join) and rematch](P3-05-friend-links.md)                                   | P3-04               | M    | medium     | todo   |
| P3-06 | [Ranked matchmaker with an honest bot offer while waiting](P3-06-matchmaking.md)                         | P3-04, P2-03        | M    | **hard**   | todo   |
| P3-07 | [Glicko-2 ratings, tiers, settlement](P3-07-ratings.md)                                                  | P3-02               | M    | medium     | todo   |
| P3-08 | [Leaderboards: global, country, played-with](P3-08-leaderboards.md)                                      | P3-07               | M    | medium     | todo   |
| P3-09 | [Google sign-in to save progress (link the guest)](P3-09-google-signin.md)                               | P3-03               | M    | medium     | todo   |
| P3-10 | [Emotes, report and block, rate limits, Sentry](P3-10-abuse-ops.md)                                      | P3-04               | M    | medium     | todo   |
| P4-01 | [OBELISK Plus via RevenueCat, with an honest paywall](P4-01-plus-revenuecat.md)                          | P2-10               | M    | medium     | todo   |
| P4-02 | [Deep review: bot analysis per move](P4-02-deep-review.md)                                               | P2-02, P2-08        | M    | **hard**   | todo   |
| P4-03 | [Arsenal intro cards and the weekend Arsenal event queue](P4-03-arsenal-event.md)                        | P3-06, P4-04        | S    | medium     | todo   |
| P4-04 | [Remote config, minimum version, maintenance banner](P4-04-remote-config.md)                             | P3-01               | S    | easy       | todo   |
| P4-05 | [Privacy policy, in-app account deletion, legal pages](P4-05-privacy-legal.md)                           | P3-03               | S    | easy       | todo   |
| P4-06 | [Store screenshots and trailer capture from scenarios](P4-06-store-assets.md)                            | P0-03, P1-05        | M    | medium     | todo   |
| P4-07 | [Performance pass, low-end mode, device QA script](P4-07-performance-qa.md)                              | P1-05, P1-07        | M    | medium     | todo   |
| P4-08 | [i18n infrastructure and Hindi](P4-08-i18n-hindi.md)                                                     | P2-10               | M    | medium     | todo   |
| P4-09 | [Release candidate checklist and go/no-go](P4-09-release-candidate.md)                                   | all                 | S    | easy       | todo   |

Sizes: **S** ≈ under 2 hours of agent work · **M** ≈ half a day · **L** ≈ a day, possibly split across two sessions.

Post-launch work (Phase 5) is listed in `docs/ROADMAP.md`. Task files for it will be written after launch, based on what players do.
