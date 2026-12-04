# Decision log

Short records of decisions that agents must not reopen without Pon's say-so. Add new entries at the bottom.

---

### D-001 · Keep TypeScript + PixiJS + React + Capacitor (2026-12-01, confirmed 2026-12-02)

The prototype already builds web and Android from one codebase, and AI agents are strongest in TypeScript. Godot and Flutter were considered and rejected for agent speed and single-codebase web friend links.

### D-002 · Online = Cloudflare Durable Objects + D1, not Colyseus + Supabase (2026-12-02)

- This is a **turn-based** game at roughly one message every few seconds per match, so a "room per match" object with strongly consistent storage and alarms (for clocks) fits it exactly.
- Colyseus needs an always-on Node server (hosting, scaling, region latency, restarts that drop matches). Supabase adds a second vendor and has no natural per-room authority or timers.
- Durable Objects (SQLite-backed) are available on the Workers Free plan, and the WebSocket Hibernation API means idle connections between moves cost almost nothing. One vendor covers the web app, the API, live matches and the database, deployed with one command from CI.
- _Revisit if_ we need features Cloudflare cannot provide, or the costs surprise us.

### D-003 · One ranked queue at launch: Classic rules, Blitz 3|2 (2026-12-02)

A new game has few concurrent players, and every extra queue makes the waits longer. Classic rules are what players who search for "blockade" expect. **Arsenal** launches in bots, puzzles, friend games and a weekend "Arsenal Event" ranked queue, and becomes a permanent ladder once there are enough players searching (a remote-config switch, P4-04).

### D-004 · Path Sight is on by default for everyone, including ranked (2026-12-02)

It shows information both players already have (the shortest route length), so it is fair. It lowers the skill floor without lowering the ceiling: strong play is about multi-move planning and wall economy, not counting squares. Players can turn it off. Revisit only with playtest evidence.

### D-005 · Bots are always honestly labelled (2026-12-02)

There are no disguised bots in ranked play. When a ranked search is slow, we _offer_ a clearly labelled bot game while the search continues. Bot games never change the rating.

### D-006 · Monetisation = Plus (Lifetime + Monthly), no ranked caps, no ads at launch (2026-12-02)

Free: all modes, unlimited ranked, daily puzzle, Race Graph review, both launch themes.
Plus: unlimited deep (bot) review, the full puzzle archive, future premium themes, pawn styles and audio packs, a supporter badge, and hosting custom tournaments (post-launch).
No ads at launch: they mean a simpler Data Safety form, better reviews and one less SDK. Rewarded ads can be revisited after launch.
Suggested India prices: Lifetime ₹399, Monthly ₹99, with Play's regional price templates elsewhere. Pon decides the final prices.

### D-007 · Art and audio are code-first, file-replaceable (2026-12-02)

Agents cannot paint or compose well, but they can write excellent procedural graphics and Web Audio. Every visual and audio asset therefore has a code version, and the theme and audio systems load files when they are present (Pixabay or commissioned assets dropped into `public/`).

### D-008 · Plain CSS, Zustand, no Tailwind (2026-12-02)

The prototype already uses plain CSS with custom properties. Theme tokens map naturally to CSS variables plus Pixi colours. Adding Tailwind would bloat diffs and give agents two styling systems.

### D-009 · Supersedes parts of the original blueprint (2026-12-02)

From the December 1 blueprint, these are **dropped or deferred**: Colyseus, Supabase, MCTS bots, four launch themes, 4-player and Collapse modes before launch, 9:16 video export before launch, Royale before launch, the Android home-screen widget before launch, and free-text chat. **Kept:** everything in VISION.md.

### D-010 · Publisher, account type, and "Publishing Day" (2026-12-04)

- The game is published by **Medhaneeka Healthcare Private Limited** under the developer name **Medhaneeka Games**, on a Play Console **organization** account (the D-U-N-S number is in process). Organization accounts are not subject to the 12-tester / 14-day closed-test rule, so the roadmap no longer waits on a closed test.
- Every human step (accounts, keys, store forms) happens in one sitting at the end, **Publishing Day**, listed in order in `docs/HUMAN_TASKS.md`.
- Consequence for agents: **no task may block on a key, account or human decision.** Build the feature so it is off, hidden or honestly "coming soon" while its config is missing, and switches on automatically once the secret or variable exists (the pattern already used by `server.yml`). Add the exact human step to the Publishing Day list.
- Defaults the agents use until Pon changes them: app ID `com.medhaneeka.obelisk`, name "Obelisk", developer name "Medhaneeka Games", prices ₹399 lifetime / ₹99 monthly.
