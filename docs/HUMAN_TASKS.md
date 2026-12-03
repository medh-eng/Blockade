# Pon's checklist (things agents cannot do)

Tick these off in this file as you go. Each item says **when** it is needed, so nothing blocks the agents.

## Do this week (they take calendar time)

- [ ] **Choose the Play Console account type.** This decides whether the 14-day closed test is mandatory.
  - _Organization account_ (for example under **Medhaneeka Healthcare Pvt Ltd / Medhaneeka Games**): **exempt** from the 12-tester / 14-day closed-test rule, but it needs a D-U-N-S number and organization verification, which can take weeks. Start now if you choose this.
  - _New personal account_: you must run a closed test with **at least 12 testers opted in continuously for 14 days** before production access. Recruit 15–20 people so drop-outs don't reset the clock, and start the test as soon as Phase 2 ends (about Jan 26).
- [ ] **GitHub repo settings** (needed for P0-02): Settings → Pages → _Source: GitHub Actions_. Settings → Branches → protect `main` and require the "Prototype checks" workflow to pass.
- [ ] **Pick 3 phones for testing:** yours, one cheap or mid-range Android (around ₹10–15k), and one older (Android 11–12).

## Before Phase 1 ends (by about Jan 4)

- [ ] **Name and store title.** Keep OBELISK, or choose another. Suggested store title format: _"Obelisk: Wall Strategy Duel"_. Do not use "Quoridor".
- [ ] **Final Android app ID** (it can never change after the first upload), e.g. `com.medhaneeka.obelisk`. Tell the agent doing P1-12.
- [ ] **Music and SFX (optional):** the game ships with code-made sound. To use Pixabay tracks, download them into a Drive folder and list the file names in `docs/playtests/audio-picks.md`. An agent will wire them in.

## Before Phase 2 ends (by about Jan 25)

- [ ] **Upload keystore** (P2-11): run the command in the P2-11 task on your PC, store the `.jks` file and its passwords in **two** safe places (Drive + a password manager), then add the four GitHub secrets that the task lists. Turn on Play App Signing in Play Console.
- [ ] **Play Console app entry:** create the app, fill in content rating, target audience (13+, not for children), and a draft store listing.
- [ ] **Start the closed test** (personal account): upload the AAB to Closed testing, wait for Google's review, then send testers the opt-in link.

## Before Phase 3 (by about Jan 26)

- [ ] **Cloudflare account** (free). Create an API token with "Edit Workers" + "D1" permissions and add it as the GitHub secret `CLOUDFLARE_API_TOKEN`, plus `CLOUDFLARE_ACCOUNT_ID`.
- [ ] **Cloudflare D1 database.** Create a database named `obelisk` in that account and add its ID as the GitHub Actions variable `CLOUDFLARE_D1_DATABASE_ID`.
- [ ] **Domain** for the web app and friend links (e.g. `playobelisk.com`). Add it to Cloudflare.
- [ ] **Google Cloud OAuth client** (Android + Web) for "Continue with Google" (P3-09). The agent will tell you the SHA-256 fingerprint to register.
- [ ] **Sentry account** (free), create two projects (client, worker), and add the DSNs as secrets.

## Before Phase 4 (by about Feb 23)

- [ ] **RevenueCat account** (free tier). Connect your Play service account, and create the products `obelisk_plus_lifetime` (one-time) and `obelisk_plus_monthly` (subscription) in Play Console.
- [ ] **Prices** (suggested: Lifetime ₹399, Monthly ₹99).
- [ ] **Privacy policy:** the agent drafts it (P4-05). You review it and host it on the domain.
- [ ] **Data Safety form** in Play Console: the agent writes the answers in `docs/store/data-safety.md` and you copy them in.

## Launch week

- [ ] Final store listing: screenshots (generated in P4-06), a short description, a full description, the feature graphic.
- [ ] Production release → staged rollout at 20% → 100% after 48 h if crash-free.
- [ ] Post on your channels with friend-challenge links.

## Every week

- [ ] A 20-minute playtest with 2–3 people. Write what confused them or delighted them in `docs/playtests/YYYY-MM-DD.md`.
- [ ] Merge or comment on the agents' PRs. Play each one on your phone before merging.
