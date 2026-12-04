# P4-05 · Privacy policy, in-app account deletion, legal pages

**Phase:** 4 · Launch · **Size:** S · **Difficulty:** easy · **Depends on:** P3-03

## Why

Google Play requires a privacy policy, a working account-deletion path (in the app and on the web) and an accurate Data Safety form.

## Read first

- docs/ARCHITECTURE.md §5 (what data we store)

## Build

1. `docs/store/privacy-policy.md` (draft for Pon's review). The data controller is **Medhaneeka Healthcare Private Limited**, publishing as **Medhaneeka Games** (DECISIONS D-010); leave the registered address and contact email as clearly marked blanks for Pon to fill in. Cover: what we collect (player id, name, country, game records, ratings; crash reports via Sentry; purchases via Google/RevenueCat), why, retention, deletion, and contact. No ads, no selling of data. Publish it at `/privacy` on the web app.
2. In-app: Profile → Delete account (confirm twice) → `DELETE /me` removes the personal data and anonymises past match rows. Also a web page at `/delete-account` for Play's requirement.
3. `docs/store/data-safety.md`: the answers for each Play Console Data Safety question, derived from the code (list the SDKs).
4. Licences screen (open-source notices) generated at build time.

## Acceptance (all must be true)

- [ ] Deletion test: the player row is gone and matches are anonymised
- [ ] Policy covers every SDK in package.json
- [ ] Pages reachable on the web domain

## Pon's phone check

Read docs/store/privacy-policy.md and data-safety.md; correct anything that isn't true for your company.
