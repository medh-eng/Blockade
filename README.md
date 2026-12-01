# OBELISK

OBELISK is an original abstract strategy game for Android and the web. In Arsenal Duel, two players race to opposite edges while changing each other’s routes with permanent barriers, temporary barriers, and single-use gates.

## Play the first prototype

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Two people share one device. Ember starts at the bottom and aims north. Tide starts at the top and aims south. Move to a highlighted tile, or choose a wall and orientation and place it along a groove. A match ends when a player reaches the far side. Rematches alternate who goes first.

## Check and build

```sh
npm run typecheck
npm test
npm run build
npm run android:sync
```

The production web files go to `packages/client/dist`. For an Android debug APK, use JDK 21 and the Android 36 SDK, sync the web build, then run the Gradle wrapper from `packages/client/android`.

```sh
./gradlew assembleDebug
```

The GitHub Actions workflow checks the TypeScript engine and builds web and Android artifacts. The Android package ID is a playtest identifier.

## Project layout

- `packages/engine` contains deterministic rules and tests for moves, walls, path safety, and replays.
- `packages/client` contains the React UI, PixiJS board, Web Audio cues, and Capacitor Android project.
- [Product review and milestones](docs/product-review.md) records what we learned from the blueprint and rival games, the provisional Arsenal rules, and the order of upcoming playtests.
