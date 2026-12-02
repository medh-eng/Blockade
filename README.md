# OBELISK

OBELISK is an original abstract strategy game for Android and the web. Two players race to opposite edges while changing each other’s routes. Classic gives each player ten Stone walls. Arsenal gives each player eight Stone walls, one Phantom, and one Phase Gate.

## Start here

| If you are…                    | Read                                                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pon (project owner)            | [Roadmap](docs/ROADMAP.md) · [Your checklist](docs/HUMAN_TASKS.md) · [Task board](tasks/README.md)                                                               |
| A coding agent (Claude, Codex) | [AGENTS.md](AGENTS.md), then the task file you were given                                                                                                        |
| Anyone new                     | [Vision](docs/VISION.md) · [Rules](docs/RULES.md) · [Art & audio](docs/ART_AND_AUDIO.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) |

## Play the first prototype

[Play the latest build](https://medh-eng.github.io/Blockade/)

To run the prototype locally, use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Two people share one device. Ember starts at the bottom and aims north. Tide starts at the top and aims south. Move to a highlighted tile, or choose a wall and orientation and place it along a groove. A match ends when a player reaches the far side. Rematches alternate who goes first.

## Check and build

```sh
npm run check
npm run format:check
npm run android:sync
```

`npm run check` runs TypeScript checks, tests, and the web build. Use `npm run format` to apply the repository's formatting.

The production web files go to `packages/client/dist`. For an Android debug APK, use JDK 21 and the Android 36 SDK, sync the web build, then run the Gradle wrapper from `packages/client/android`.

```sh
./gradlew assembleDebug
```

The GitHub Actions workflow checks the TypeScript engine and builds web and Android artifacts. The Android package ID is a playtest identifier.

## Project layout

- `packages/engine` contains deterministic rules and tests for moves, walls, path safety, and replays.
- `packages/client` contains the React UI, PixiJS board, Web Audio cues, and Capacitor Android project.
- `packages/server` contains the Cloudflare Worker and D1 schema. [Server setup](docs/SERVER.md)
- [Product review](docs/product-review.md) records the first analysis of the blueprint and rival games. Where it differs from [DECISIONS.md](docs/DECISIONS.md) (for example the online stack), DECISIONS.md wins.
- `docs/` holds the plan, and `tasks/` holds one file per PR-sized task.
