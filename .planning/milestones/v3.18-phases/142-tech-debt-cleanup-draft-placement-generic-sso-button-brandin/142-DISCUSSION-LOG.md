# Phase 142 Discussion Log

**Date:** 2026-12-03 · **Mode:** default (interactive) · **Areas selected:** 4 + 4 follow-up

## W1 — draft placement

| Question | Options presented | Decision |
|---|---|---|
| Where should the draft live? | Move to `.planning/` / triage in place / commit in docs keeping red | **Move to `.planning/`** (D-01) |
| Update references? | Move + note refs / move only, update tests | **Move + note refs** (D-02) |
| Continue? | — | Next area |

## W3 — button branding

| Question | Options presented | Decision |
|---|---|---|
| Approach | Per-provider aware (expose `oidcIdp`) / neutral for all / docs-only | **Per-provider aware** (D-03, D-04) |
| Label strategy | New i18n key `page.auth.continueGeneric` / icon-only swap | **New i18n key** (D-04) |
| Gates/docs | Pin + doc rule tweak (D-133-3 wording) / code-only | **Pin + doc rule tweak** (D-06) |
| Surfaces | Login card only / all call sites | **Login card only** (D-05) |

## W2 — groups-claim gate

| Question | Options presented | Decision |
|---|---|---|
| Gate style | Structural `idp === 'entra'` gate / test-only pin | **Structural gate** (D-08) |
| Test coverage | Both branches (refusal + Entra control) / refusal only | **Both branches** (D-09) |
| Docs | DEPLOY + wiki wording strengthened / no doc change | **Docs + pin** (D-10) |

## Nyquist backfill

| Question | Options presented | Decision |
|---|---|---|
| Scope | Backfill all four (138–141) / defer / 141 only | **Backfill all four in 142** (D-11) |
| Gap handling | Fix in-phase / flag only | **Fix in-phase** (D-12) |

## Follow-up areas (user chose "Explore more")

| Question | Options presented | Decision |
|---|---|---|
| Plan structure | One plan, 4 tasks / two plans | **One plan, 4 tasks** (D-13) |
| Screenshot impact | Keep + caption note / re-shoot both | **Keep + caption note** (D-07) |
| Baseline re-base | Re-base to 0 red / leave as-is | **Re-base to 0 red** (D-15) |
| Commit granularity | Per task / one commit | **Per task** (D-14) |

## Agent's discretion noted

Translation wording, neutral icon choice, exact `.planning/` subfolder, W2/W3 task order (W1 first).

## Deferred

None. (Generic group-to-workspace *mapping* remains the documented v3.19 candidate.)

## Canonical refs accumulated during discussion

- `.planning/v3.18-MILESTONE-AUDIT.md` (user-selected at phase creation)
- `test/wiki-validation-134.test.mjs`, `134-TRIAGE.md` (W1 gate mechanics, discovered via scout)
- `src/pages/auth.js:70-80`, 5 locale files, `/api/config` echo (W3 code sites, discovered via scout)
- `server.js:7044`, `groups.js` GUID_SHAPE, `test/groups-sso.test.mjs` (W2 code sites, discovered via scout)
