# P2-11 · Signed release AAB workflow

**Phase:** 2 · Single-player loop · **Size:** S · **Difficulty:** medium · **Depends on:** P1-12

## Why

Play Store needs a signed AAB. CI should build it from a git tag, so nobody needs Android Studio.

## Read first

- docs/HUMAN_TASKS.md (keystore)
- docs/ARCHITECTURE.md §6

## Build

1. `.github/workflows/release.yml` runs on tags `v*`: build web, cap sync, decode the keystore from the secret `ANDROID_KEYSTORE_BASE64`, then `./gradlew bundleRelease assembleRelease` with the secrets `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Upload the `.aab` + `.apk` as artifacts and attach them to a GitHub Release. **If the secrets are not set yet** (they arrive on Publishing Day, DECISIONS D-010), still build the release AAB unsigned and the APK debug-signed, print a clear "waiting for signing secrets" notice, and succeed, in the same style as `server.yml`.
2. Gradle signing config reads environment variables (never committed). `versionCode` = the CI run number; `versionName` = the tag without `v`.
3. Enable R8/minify only if the build stays green and the app runs; otherwise leave it off and note why.
4. A `docs/RELEASING.md` step-by-step for Pon, including the exact `keytool` command to create the upload keystore and how to base64 it on Windows (`certutil -encode`).
5. Check 16 KB page-size compatibility (Play requirement for apps targeting Android 15+): list any `.so` files in the AAB (`unzip -l`). Capacitor core ships none, but plugins might.

## Acceptance (all must be true)

- [ ] Tag `v0.2.0-rc1` produces an unsigned AAB + installable APK today, and a signed AAB automatically once the four secrets exist (the signing path tested with a throwaway keystore generated inside the test job)
- [ ] The keystore steps are added to the Publishing Day list in `docs/HUMAN_TASKS.md`
- [ ] RELEASING.md tested by following it
- [ ] Native-library check reported in the PR

## Pon's phone check

Nothing to do now. On Publishing Day, follow docs/RELEASING.md to create the keystore and add the secrets, then ask an agent to push a release tag.
