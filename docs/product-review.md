# OBELISK product review

> Written Dec 1, 2026 for the first prototype. The plan has since been refined in [VISION.md](VISION.md), [ROADMAP.md](ROADMAP.md) and [DECISIONS.md](DECISIONS.md); where they differ (for example Colyseus → Cloudflare Durable Objects, D-002), those files win.

The 2027 blueprint makes its strongest case when it describes the choice between moving, buying exactly two turns with a Phantom, or setting up a one-use Phase Gate. Keep that choice at the center of the pitch and the first playtest. The wall types make players account for time and ownership as well as distance. Animating the consequences helps players understand those decisions and gives the game an identity that carries into puzzles, reviews, and clips.

## What the screenshots show

| Reference | What to learn from it | Implication for OBELISK |
| --- | --- | --- |
| Blocade’s opening board, live match, and clocks | Legal targets, wall inventory, and the active clock all read quickly on a phone. | Give the board most of the screen. Distinguish wall types and pawns by shape and marks as well as color. Keep audio optional. |
| Blocade’s puzzle, history, leaderboard, and streak | Teaching, playing, and reviewing reinforce each other. Leagues and streaks give the habit somewhere to go. | Build one guided puzzle and one post-match explanation from the same engine before committing to a large content catalog. |
| Blocade’s rematch, open lobbies, match intro, and reconnect indicator | A familiar opponent and a quick rematch reduce the time between games. One screenshot shows a reconnect during the match intro. | Prioritize clean recovery from network changes and an immediate rematch. The screenshot does not establish the cause or frequency of reconnects. |
| Blocade’s mode and time menus, guest prompt, and Plus | The product uses several time controls and modes, offers guest onboarding, and sells learning and play features. | Keep the first interaction a playable duel. Run one public queue while there are few players. Test paid cosmetics and deep analysis after the free play and improvement loop is working. |
| Barricade’s web app and Premium offer | A web link can bring friends into a duel, while puzzles, spectating, and review serve experienced players. | Build direct friend links early in online play. Add a public watch experience when enough real matches exist to make it useful. |
| Play Store search capture | Similar names and board motifs are crowded together. The screenshot is a point-in-time view of discovery. | Keep OBELISK as the working name and validate the public name closer to release. Show Phantom expiry and Gate lock in the trailer before showing feature menus. |

The screenshots and official pages establish comparable features. Download totals, revenue estimates, and claims about how frequently rivals disconnect should stay out of planning assumptions until independently verified. [Blocade on Google Play](https://play.google.com/store/apps/details?id=com.francis.blocade) · [Barricade](https://barricade.gg/) · [Gigamic’s rules for Quoridor](https://en.gigamic.com/modern-classics/107-quoridor.html)

## First playable rules

- Each player gets eight Stone walls, one Phantom, and one Phase Gate. All three occupy the same two-edge footprint.
- A Phantom obstructs the rival for two accepted rival turns. The owner can cross during that time. An invalid input and an owner’s turn leave its timer unchanged.
- A Phase Gate allows its owner one crossing, including as part of a legal jump. The gate becomes solid for both sides after the crossing.
- Both players must retain a path even when all current walls are treated as solid. The same check rules out entering an isolated pocket through a special wall.
- Shortest open routes ignore pawn occupancy and treat all walls as solid. The Detour Chime uses the net change after resolving the turn and sounds when a wall adds at least four steps to the rival’s open route.

Treat these details as playtest rules. Watch whether players correctly predict when a Phantom disappears, whether the Gate changes an actual decision, and whether either starting side repeatedly wins when comparable players alternate sides. Add a replay rule version before persisting or sharing matches across releases.

## Recommended build order

1. **Prove the duel on phones.** Play full local matches on mid-range Android devices. Observe the first unassisted wall placement, accidental drops, visibility in bright light, and whether players request a rematch. Use a single polished board theme and let testers mute cues.
2. **Teach the signature moves.** Add a short offline bot match, one tactical puzzle, and a basic turn-by-turn replay that explains the decisive detour. Collect feedback before scaling bot personas, themes, or puzzle volume.
3. **Make online play dependable.** Move the same deterministic rules into authoritative Colyseus rooms. Start with guest friend links. Verify server-owned clocks, action order, reconnect and replay recovery, and single settlement of match results before adding ratings. Then try one short ranked queue, with additional clocks and modes gated on enough players to avoid long waits.
4. **Expand the competitive game.** Add seasonal ladders and shareable replays once regular matches exist. Playtest four-player scoring and the collapsing board away from ranked play before adding either to a competitive queue. Tune the plain-English wall rules before committing to tournaments or paid features.
5. **Prepare the 2027 release.** Test the signed AAB, billing, restore behavior, performance, and Android safe areas on physical devices. Check Play Console against the requirements in effect at submission. The published general target at review is API 36 for new phone apps and updates. Google calls out 16 KB page size support and a February 1, 2027 update enforcement date. The 12-tester, 14-day rule applies to newer personal accounts. [Target API requirements](https://developer.android.com/google/play/requirements/target-sdk) · [16 KB page sizes](https://developer.android.com/guide/practices/page-sizes) · [Closed testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)
