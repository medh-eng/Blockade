# Pon's checklist (things agents cannot do)

**How we work (decided Dec 4, 2026, see DECISIONS D-010):** the agents finish all the building first. Pon does every account, key and store step in one sitting, **Publishing Day**, using the ordered list below. No agent task waits for Pon: anything that needs a key or account is built to switch itself on once the key exists, as `server.yml` already does for Cloudflare.

**Publisher:** Medhaneeka Healthcare Private Limited, shown on Google Play as **Medhaneeka Games**, on a Play Console **organization** account. That means no 12-tester / 14-day closed test is required.

---

## While the agents build

- [x] D-U-N-S number requested (in process). Dun & Bradstreet can take up to 30 days. Play Console cannot create the organization account until it arrives.
- [ ] **One thing worth doing the day the D-U-N-S number arrives (≈ 30 min):** create the Play Console organization account (one-time US$25 fee) and start verification. Google checks the legal name, address and D-U-N-S number, which can take several days, and the game doesn't need to be finished for it. You'll need: the company's legal name and registered address exactly as on the D-U-N-S record, a phone number, a private contact email, and an **organization website**. If Medhaneeka has no website, an agent can make a one-page Medhaneeka Games site (task P4-06 already includes it, and it can be pulled forward).
- [ ] _(Optional)_ weekly playtests: give the phone to 2–3 people and write what confused or delighted them in `docs/playtests/YYYY-MM-DD.md`. Agents read these.
- [ ] _(Optional, but it makes online testing real)_ the **Cloudflare** step (step 1 below, 15 min). Until it is done, online play is tested only by the agents' automated two-player simulations. After it is done, you can play online on real phones before launch. You can do it any time.

## Defaults the agents use (change any of them before Publishing Day)

| Decision                                              | Default                                   |
| ----------------------------------------------------- | ----------------------------------------- |
| Game name / store title                               | Obelisk · _"Obelisk: Wall Strategy Duel"_ |
| Android app ID (fixed forever after the first upload) | `com.medhaneeka.obelisk`                  |
| Developer name on Google Play                         | Medhaneeka Games                          |
| Prices                                                | Plus Lifetime ₹399 · Plus Monthly ₹99     |
| Audience                                              | 13+, not designed for children            |
| Ads                                                   | none                                      |

---

## Publishing Day: the ordered list

About one working day of your time. After it, Google still needs a few days to review a new app. Do the steps in order; each one says what it unlocks. **Agents keep this list complete:** every task that adds a key or account adds its step here.

| #   | Step                                                                                                                                                                                                                                                                                                                                                                               | Time   | Unlocks                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------- |
| 1   | **Cloudflare** (free account): create a D1 database named `obelisk`; create an API token with Workers + D1 edit rights. GitHub → Settings → Secrets and variables → Actions: secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variable `CLOUDFLARE_D1_DATABASE_ID`. Re-run the "Deploy the OBELISK server" workflow and open `/health`. (Details: `docs/SERVER.md`.)       | 15 min | online play                            |
| 2   | **Domain**: buy it (e.g. `playobelisk.com`), add it to Cloudflare, and point it at the web app as `docs/SERVER.md` says. Set the variable `PUBLIC_WEB_ORIGIN`.                                                                                                                                                                                                                     | 20 min | friend links, privacy and studio pages |
| 3   | **Upload keystore**: follow `docs/RELEASING.md` (one `keytool` command), save the `.jks` file and its passwords in **two** safe places, and add the four `ANDROID_*` secrets.                                                                                                                                                                                                      | 20 min | signed AAB                             |
| 4   | Ask an agent to push the release tag. Download the signed AAB from the GitHub Release.                                                                                                                                                                                                                                                                                             | 10 min | the file to upload                     |
| 5   | **Play Console → Create app**: name, default language, game, free. Turn on Play App Signing. Upload the AAB to **Internal testing** and add your own email(s) as testers.                                                                                                                                                                                                          | 30 min | install from Play; billing setup       |
| 6   | **Google Cloud OAuth clients** (Web + Android, using the SHA-256 fingerprints from Play Console → App signing). Add `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`.                                                                                                                                                                                                            | 30 min | "Continue with Google"                 |
| 7   | **Sentry** (free): two projects; add `SENTRY_DSN_CLIENT`, `SENTRY_DSN_WORKER`.                                                                                                                                                                                                                                                                                                     | 15 min | crash reports                          |
| 8   | **Plus products** in Play Console (only possible after step 5): `obelisk_plus_lifetime` (one-time) and `obelisk_plus_monthly` (subscription), with prices. **RevenueCat** (free): connect the Play service account, create the entitlement `plus`, and add `REVENUECAT_ANDROID_KEY`. Google service-account access can take a while to start working, so do this early in the day. | 45 min | purchases                              |
| 9   | Ask an agent to push a new release tag (now with every key), and upload it to Internal testing. Install it on your 3 test phones from the Play link and run `docs/QA.md`, including a license-tester purchase and restore.                                                                                                                                                         | 1 h    | confidence                             |
| 10  | **Store listing**: texts from `docs/store/listing.md`, screenshots and the feature graphic from the P4-06 artifacts, the icon, the privacy policy URL, the account-deletion URL.                                                                                                                                                                                                   | 45 min | listing                                |
| 11  | **App content forms**: content rating questionnaire, target audience (13+), ads = no, Data Safety (copy the answers from `docs/store/data-safety.md`), app access (no login needed), and the government/financial/health declarations (all "no").                                                                                                                                  | 45 min | review submission                      |
| 12  | **Production release**: countries, 20% staged rollout, then **Send for review**. Afterwards: when it is approved, check crashes for 48 h and go to 100%.                                                                                                                                                                                                                           | 15 min | 🚀                                     |

Before step 5, re-check that the app targets the Android API level Google requires on that date (API 36 since Aug 31, 2026; Google usually raises it each August). Task P4-09 verifies this.
