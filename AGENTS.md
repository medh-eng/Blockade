# AGENTS.md — rules for coding agents working on OBELISK

You are building **OBELISK**, a wall-and-race strategy duel for Android and the web (TypeScript + PixiJS + React + Capacitor). The project owner, **Pon**, directs the work but is not a programmer. He tests every PR on his phone. Write PR descriptions he can follow.

## 1. Read before you code

1. `docs/VISION.md`: what we are building and why. When a task is ambiguous, follow the vision.
2. The **task file** you were given (`tasks/Px-yy-*.md`). It is your spec and your definition of done.
3. Any docs that the task's "Read first" section lists: usually `docs/RULES.md` (game rules, normative), `docs/ART_AND_AUDIO.md` (look, motion, sound), `docs/ARCHITECTURE.md` (structure), `docs/DECISIONS.md` (decisions you must not reopen).
4. The latest notes in `docs/playtests/`, if any exist and the task touches UI.

## 2. Workflow for every task

1. Check `tasks/README.md`. Your task's dependencies must be `done`. (The Status column is updated automatically by the "Update task board" workflow; if it looks stale, a task counts as done when `main` contains a merge of its `task/<ID>-…` branch.) If a dependency isn't done, stop and say so.
2. Create the branch `task/<ID>-<short-name>` (e.g. `task/P1-03-wall-drag`).
3. Implement **only** what the task asks. Put anything extra you notice in the PR under "Follow-ups"; don't build it.
4. Run the checks (§4) until they are green. Add or extend tests as the task requires.
5. For UI work, take phone screenshots (`npm run shots` once P0-03 exists), look at them yourself, and attach them to the PR, or describe exactly how to view them.
6. Tick the boxes in your task file. **Do not edit `tasks/README.md`**: its Status column is updated automatically, and edits to that shared table from parallel PRs cause merge conflicts.
7. Just before opening the PR, merge the latest `main` into your branch and re-run the checks, so the PR starts conflict-free.
8. Open one PR per task. Title it `<ID>: <task title>`, and fill in `.github/pull_request_template.md`.
9. If Pon asks you to fix conflicts on an existing PR: merge `main` into the branch, resolve every conflict keeping **both** features working (never drop the other task's code), re-run `npm run check` and `npm run shots`, and push.

## 3. Hard rules

- **Engine purity.** `packages/engine` has zero runtime dependencies and no DOM, `Date`, `Math.random`, network or file access. Randomness comes from a seeded PRNG that is passed in as a parameter.
- **Rules are law.** Any behaviour change in the engine requires matching edits to `docs/RULES.md` and tests, and a `RULES_VERSION` bump if recorded games would replay differently.
- **One import path.** Other packages import from `@obelisk/engine` only, never from deep paths.
- **No colour, size or timing literals in board or UI code.** Use theme tokens (`packages/client/src/theme`) and the motion constants file. Values come from `docs/ART_AND_AUDIO.md`.
- **Never block input.** Animations are interruptible; the engine state updates immediately.
- **Honesty.** Bots are always labelled as bots. Show no fake player counts, fake timers or dark patterns. Paywall text must be literally true.
- **Accessibility.** Pawns are distinguishable by shape, not just colour. Every button has a label. Respect `prefers-reduced-motion` and the in-app motion setting. Touch targets are at least 44 px.
- **Dependencies.** Don't add a runtime dependency unless the task names it. If you truly need another one, justify it in the PR and keep it small. Pin the major version.
- **TypeScript strict.** No `any`, no `@ts-ignore`. Prefer small pure functions. Keep files under about 400 lines; split them by responsibility.
- **Don't touch generated Android files** (`packages/client/android/**`) unless the task says to. Use `npx cap sync` rather than hand-editing.
- **Secrets** never go in code. Use GitHub secrets and environment variables, and document their names in the task or PR.
- **Never use the trademarked name of the classic board game this is inspired by** (see docs/VISION.md, "Naming and legal") in code, UI, store text or marketing. Never copy rivals' assets or copy.
- **Keep `main` playable.** If the old prototype UI is being replaced, the new path must work before the old one is deleted.

## 4. Commands

```sh
npm ci                 # install (Node ≥ 22.12; see .nvmrc)
npm run check          # typecheck + tests + web build  (added in P0-01; before that run the three below)
npm run typecheck
npm test               # engine unit tests (node --test with TS type stripping)
npm run build          # production web build → packages/client/dist
npm run dev            # local dev server
npx playwright install --only-shell chromium  # once, for phone screenshots
npm run shots          # phone screenshots of scenarios → artifacts/shots
npm run android:sync   # build + copy web assets into the Android project
```

Android debug APK: CI builds it on every push (the "Prototype checks" workflow → artifact `obelisk-android-debug`). Locally: JDK 21 + Android SDK 36, then `cd packages/client/android && ./gradlew assembleDebug`.

If your sandbox has no internet access, don't add steps that need downloads at test time. Playwright screenshots may be unavailable there; if so, say so in the PR and CI will produce them.

## 5. Definition of done (every task)

- [ ] Every acceptance item in the task file is met.
- [ ] `npm run check` passes locally, and CI is green.
- [ ] New logic has tests; engine changes have edge-case tests.
- [ ] UI changes have 412×915 phone screenshots in the PR (light and dark theme if themes exist).
- [ ] No console errors or warnings in dev.
- [ ] Docs are updated where behaviour or values changed.
- [ ] The PR description has a **"How Pon tests this on his phone"** section in plain English (which link or APK, what to tap, what he should see).

## 6. Keys, accounts and human decisions: never wait for them

Pon does all account, key and store work in one sitting at the end ("Publishing Day", DECISIONS D-010). So:

- If a feature needs a secret, account, domain or key (Cloudflare, signing keystore, Google OAuth, Sentry, RevenueCat…), build it so that **without the config it is safely off** (hidden, a silent no-op, or an honest "coming soon") and **turns on by itself** once the secret or variable exists. `.github/workflows/server.yml` is the model to copy. Test both states (mock the service in tests).
- Add the exact human step (where to click, which secret or variable name, how long it takes) to the **Publishing Day** table in `docs/HUMAN_TASKS.md`, in the right order.
- For naming, IDs and prices, use the defaults in `docs/HUMAN_TASKS.md` and keep each one in a single config place so it is easy to change.
- Phone checks that need the live server: if the server is not deployed yet, verify with `wrangler dev` and the automated two-client tests, and say in the PR that the real-phone check moves to Publishing Day.

## 7. When you are stuck

If a task conflicts with RULES.md, VISION.md or DECISIONS.md, write the question in the PR or as a comment in the task file, and do as much as you can that does not depend on the answer. Don't stop for anything §6 covers.
