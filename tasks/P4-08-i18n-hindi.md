# P4-08 · i18n infrastructure and Hindi

**Phase:** 4 · Launch · **Size:** M · **Difficulty:** medium · **Depends on:** P2-10

## Why

Our home market reads Hindi, and translated listings convert better. With the infrastructure in place, more languages later are cheap.

## Read first

- AGENTS.md

## Build

1. A tiny i18n module (no heavy library): `t(key, params)`, JSON catalogues `en.json` and `hi.json`, the language from the device with an override in Settings.
2. Extract every user-facing string. Bot lines and puzzle coach lines are translated too.
3. A Hindi translation by the agent, marked `needs review`. Pon or a native speaker reviews it.
4. Fonts: add Noto Sans Devanagari (via @fontsource), loaded only when Hindi is active. Check layouts at 360 px (Hindi strings are longer).

## Acceptance (all must be true)

- [ ] No hard-coded UI strings left (a lint script checks)
- [ ] Hindi screenshots of the main screens attached
- [ ] Switching language is live

## Pon's phone check

Switch the language to Hindi and read the main screens. Mark anything that sounds unnatural.
