# P4-09 · Release candidate checklist and go/no-go

**Phase:** 4 · Launch · **Size:** S · **Difficulty:** easy · **Depends on:** all

## Why

One calm, explicit gate before going public.

## Read first

- docs/ROADMAP.md Phase 4 exit gate
- docs/HUMAN_TASKS.md launch week
- docs/QA.md

## Build

1. `docs/LAUNCH_CHECKLIST.md`: technical items (targetSdk 36 or whatever Play requires on that date; re-check the official page), signed AAB, version codes, crash-free rate, Sentry quiet, server health, config min version, backups (D1 export), store listing complete, Data Safety, content rating, privacy URL live, account deletion works, prices set, staged rollout plan, rollback plan.
2. Verify each item yourself where you can and mark it. List the items only Pon can verify.
3. Tag `v1.0.0-rc1` → release workflow → AAB ready for production upload.
4. Make sure the Publishing Day list in `docs/HUMAN_TASKS.md` is complete, in order, and has a time estimate for each step. It is Pon's single script for the day the agents finish.

## Acceptance (all must be true)

- [ ] Checklist complete with evidence links
- [ ] RC AAB built from the tag

## Pon's phone check

Go through LAUNCH_CHECKLIST.md with the agent's notes, then press Publish in Play Console with a 20% staged rollout.
