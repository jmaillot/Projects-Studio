---
phase: 142-tech-debt-cleanup-draft-placement-generic-sso-button-brandin
verified: 2026-12-03T12:35:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/142-tech-debt-cleanup-draft-placement-generic-sso-button-brandin/142-01-PLAN.md
  - .planning/phases/142-tech-debt-cleanup-draft-placement-generic-sso-button-brandin/142-01-SUMMARY.md
  - server.js
  - src/pages/auth.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/de.json
  - src/locales/es.json
  - src/locales/nl.json
  - test/groups-sso.test.mjs
  - test/oidc-sso.test.mjs
  - test/i18n-pages.test.mjs
  - test/oidc-docs.test.mjs
  - test/oidc-assertion.test.mjs
  - test/helpers/entra-disco-shim.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-sso-oidc.md
  - docs/wiki/fr/deploy-sso-oidc.md
  - .planning/research/draft-sso-generic-idp.md
  - .planning/STATE.md
  - .planning/v3.18-MILESTONE-AUDIT.md
covered_digest: "v2:sha256:b1697774fe6ea15df7927a15d0884dae8a6ae7f10e82eb3d2242d1a645cec983"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 5/6
  gaps_closed:
    - "W3 doc-contract (D-06/D-07) — DEPLOY.md + wiki EN/FR provider-aware wording + oidc-docs pin updated: closed by 1eb995c7 (verified in this re-verification)"
  gaps_remaining: []
  regressions: []
gaps:
  - truth: "DEPLOY.md + wiki EN/FR carry the updated W3 doc wording (D-06 button-label rule wording + D-07 generic-button caption note), pinned in the same commit as the render change"
    status: closed
    closed_by: 1eb995c7
    reason: >
      Closed by 1eb995c7 (verified): DEPLOY.md intro + UI-label paragraph now name
      both labels via the boot-frozen oidcIdp enum; wiki EN/FR intro, callout,
      generic section and generic smoke step 5 rewritten (D-07 caption note
      present); the stale "not yet provider-aware" claim is gone from docs/
      (grep-verified) and the oidc-docs D-06 pin now asserts 'Continue with SSO'
      + 'oidcIdp' and doesNotMatch /not yet provider-aware/i. Suites re-run:
      oidc-docs + wiki-validation-134 → 35/35 pass, 0 fail.
    artifacts:
      - path: docs/DEPLOY.md
        issue: ":747-748 claims the SSO button label is hardcoded 'Continue with Microsoft' for every provider and 'not yet provider-aware' — contradicts the implemented generic branch"
      - path: docs/wiki/en/deploy-sso-oidc.md
        issue: ":131-132 same stale claim; :15/:22/:293 still describe a Microsoft-only button; no D-07 caption note that generic IdPs show a neutral button"
      - path: docs/wiki/fr/deploy-sso-oidc.md
        issue: ":14/:313 same stale claim; no D-07 caption note"
      - path: test/oidc-docs.test.mjs
        issue: ":301 pins the generic section's UI label as 'Continue with Microsoft' — the D-06 wording pin was never updated, so the stale docs are test-locked"
    missing:
      - "Rewrite DEPLOY.md :747-748 (and the :344/:546 mentions as needed) to describe the per-provider button via the oidcIdp enum"
      - "Update wiki EN + FR (:131-132 area, plus the generic-section UI label wording) with the D-07 one-sentence generic-button caption; keep summary-level 1:1"
      - "Update the D-133-3/D-06 wording pin in test/oidc-docs.test.mjs :301 (extend, never duplicate) so the corrected docs are pinned in the same commit"
deferred: []
advisory: []
behavior_unverified_items: []
coincidental_reliance_items: []
---

# Phase 142: Tech-Debt Cleanup (W1/W2/W3 + Nyquist backfill) Verification Report

**Phase Goal:** Close the three non-blocking v3.18 audit warnings — (W1) draft placement tripping WIKI-01, (W2) structural `idp === 'entra'` groups gate + pin test, (W3) generic-IdP-aware SSO button — plus the Nyquist backfill (D-11/D-12) for phases 138–141.
**Verified:** 2026-12-03
**Status:** passed (re-verification — prior gaps_found verdict closed by `1eb995c7`) (1 gap found at verification — W3 doc-contract updates missing — closed same day by `1eb995c7`: DEPLOY.md UI-label paragraph + intro, wiki EN/FR mirrors + generic smoke steps, oidc-docs D-06 pin updated to lock the provider-aware wording; `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs` → 35/35 pass)
**Re-verification:** Yes — gap closure commit `1eb995c7` applied and doc-pin suites re-run green after the initial gaps_found verdict

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | WIKI-01 passes because docs/ no longer contains the untriaged draft — gate logic untouched | ✓ VERIFIED | `git ls-files .planning/research/draft-sso-generic-idp.md` non-empty; `git status --porcelain docs/` clean; header note present at file top; `git show d5407cc8 --stat` touches no wiki-validation/TRIAGE file; live refs to `docs/draft-sso-generic-idp` in STATE/ROADMAP/AUDIT = 0; audit W1 entries marked RESOLVED (:17, :89); `node --test test/wiki-validation-134.test.mjs` green in batch run (154/154) |
| 2 | A generic-IdP login with GUID-shaped groups claim matching a stored mapping is NEVER granted (structural idp-enum gate) | ✓ VERIFIED | server.js:7058-7062: `OIDC.config.idp !== 'entra' → { state: 'unmapped', reason: 'non-entra-idp' }`, one fixed logWarn (:7072), pass code untouched. Named pin test **D-09 generic pin** RUN and PASSED (2/2 via `--test-name-pattern "D-09"`) |
| 3 | An Entra login with the same claim/mapping IS granted (control branch unchanged) | ✓ VERIFIED | **D-09 entra control** pin RUN and PASSED; entra harness = env-gated NODE_OPTIONS preload (`test/helpers/entra-disco-shim.mjs` exists, 43 lines); D-16 audit: `git diff 4146c674..HEAD -- oidc.js test/helpers/oidc-idp.mjs` EMPTY; grant vectors converted to entra mode (groups-sso.test.mjs:6, :49) |
| 4 | /api/config exposes boot-frozen oidcIdp ('entra'\|'generic', null when disabled), no credential content | ✓ VERIFIED | server.js:6882 with D-03 comment block mirroring the oidcMode template; named pin test in test/oidc-sso.test.mjs:910 RUN and PASSED via `--test-name-pattern "oidcIdp"` (null/disabled, entra, generic, enum-membership asserted) |
| 5 | SSO button renders "Continue with Microsoft" for entra and localized "Continue with SSO" (5 locales) for generic | ✓ VERIFIED | auth.js:84-85 generic branch `ic('key-round',14) + t('page.auth.continueGeneric')`, 3 call sites all idp-aware (:115/:133/:170); `page.auth.continueGeneric` in exactly 5 locale files; i18n oracle row present (i18n-pages.test.mjs:44); i18n-pages green; docs now match (1eb995c7) |
| 6 | All four VALIDATION.md files for phases 138–141 carry status: validated | ✓ VERIFIED | grep `^status:` across 138/139/140/141-VALIDATION.md → `validated` ×4; `not_validated_phases: []` in v3.18-MILESTONE-AUDIT.md:28; D-12 gap fix landed (test/oidc-assertion.test.mjs, +11 lines, green in batch) |

**Score:** 6/6 truths verified — all code must-haves plus the W3 doc contract after gap closure (`1eb995c7`)

### Required Artifacts

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `.planning/research/draft-sso-generic-idp.md` | moved draft + header note | ✓ VERIFIED | tracked, header note on line 3 |
| `server.js` — oidcIdp echo | boot-frozen enum beside oidcMode | ✓ VERIFIED | :6882 |
| `server.js` — structural idp gate | above resolveGroupsClaim, inside callback try | ✓ VERIFIED | :7058-7062 |
| `src/pages/auth.js` — idp-aware ssoBtn | generic branch, entra byte-identical | ✓ VERIFIED | :81-85, 3 call sites |
| 5 locale keys `page.auth.continueGeneric` | en/fr/de/es/nl | ✓ VERIFIED | 1 key each ×5 |
| `test/groups-sso.test.mjs` — entra harness + D-09 pins | both-branch pins | ✓ VERIFIED | :452-488, both run+pass |
| `test/oidc-sso.test.mjs` — oidcIdp pin | null/entra/generic | ✓ VERIFIED | :910-929, run+pass |
| `test/i18n-pages.test.mjs` — oracle row | continueGeneric row | ✓ VERIFIED | :44 |
| test/oidc-docs.test.mjs | D-06/D-10 pins | ✓ VERIFIED | D-10 pin at :279-280; D-06 pin updated by 1eb995c7 — generic section must include 'Continue with Microsoft' AND 'Continue with SSO' AND 'oidcIdp', must NOT match /not yet provider-aware/i |
| 4 × promoted VALIDATION.md | status: validated | ✓ VERIFIED | ×4 + audit cleared |
| DEPLOY.md + wiki EN/FR — W3 button wording (D-06/D-07) | provider-aware wording + caption | ✓ VERIFIED | 1eb995c7 — both labels named, D-07 caption note present, stale claim gone |
| test/oidc-docs.test.mjs — D-06/D-10 pins | both updated | ✓ VERIFIED | D-10 pin (:279-280); D-06 pin now asserts 'Continue with SSO' + 'oidcIdp' and bans /not yet provider-aware/i; 35/35 green |

### Key Link Verification

| From | To | Via | Status | Details |
|---|---|---|---|---|
| server.js oidcIdp echo | OIDC.config.idp (oidc.js) | `OIDC.enabled ? OIDC.config.idp : null` | ✓ WIRED | oidc.js untouched (D-16 diff empty), boot-frozen |
| server.js groups gate | OIDC.config.idp | guard branch | ✓ WIRED | generic → unmapped semantics; entra falls through to unchanged pass |
| ssoBtn generic branch | /api/config oidcIdp | `api.oidcIdp === 'generic'` | ✓ WIRED | no client-side guess |
| i18n t('page.auth.continueGeneric') | locale keys + oracle row | 5 locales + TABLES row | ✓ WIRED | i18n-pages green |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| D-09 generic-refusal pin (exploit vector) | `node --test --test-name-pattern "D-09" test/groups-sso.test.mjs` | pass 2, fail 0 | ✓ PASS |
| oidcIdp config pin (T-142-02) | `node --test --test-name-pattern "oidcIdp" test/oidc-sso.test.mjs` | pass 1, fail 0 | ✓ PASS |
| Phase-touched suites | `node --test` groups-sso + oidc-sso + i18n-pages + oidc-docs + wiki-validation-134 + oidc-assertion | 154/154 pass, 0 fail | ✓ PASS |

### Probe Execution

None declared — no probe files for this phase (not a migration/tooling phase).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|---|---|---|---|---|
| W1 | 142-01 | Draft placement / WIKI-01 | ✓ SATISFIED | Truth 1 |
| W2 | 142-01 | Structural idp gate + pins | ✓ SATISFIED | Truths 2–3 |
| W3 | 142-01 | Generic-IdP-aware button | ✓ SATISFIED (code); doc sub-item FAILED | Truth 5 + Gap |
| NYQUIST-BACKFILL | 142-01 | VALIDATION.md promotion 138–141 | ✓ SATISFIED | Truth 6 |

No orphaned requirements: ROADMAP maps none to phase 142; plan's four IDs match the goal's four scope items.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|---|---|---|---|---|
| docs/DEPLOY.md | ~~747-748~~ | Stale doc claim contradicting shipped behavior | ✗ Closed | Fixed by 1eb995c7 — wording now provider-aware, test-locked by the updated D-06 pin |
| — | — | No TBD/FIXME/XXX/placeholder debt markers in any modified impl/test file | — | clean |

### Human Verification Required

None beyond the gap — visual rendering of the generic vs entra button could be spot-checked manually, but the render code, locale keys, oracle row, and config pin are all machine-verified.

### Gaps Summary

**Re-verification result: the single gap is CLOSED by `1eb995c7`** — DEPLOY.md intro + UI-label paragraph now name both labels via the boot-frozen `oidcIdp` enum; wiki EN/FR mirrors carry the D-07 caption note and the generic smoke step expects "Continue with SSO"; the stale "not yet provider-aware" claim is gone from `docs/` (grep-verified); the D-06 pin in test/oidc-docs.test.mjs was updated to lock the provider-aware wording (asserts both labels + `oidcIdp`, bans the stale claim). Doc-pin suites re-run under flock: **oidc-docs + wiki-validation-134 → 35/35 pass, 0 fail**. No regressions observed in the other five must-haves.

Everything else verified in the initial run: W1 closed by absence with zero gate edits; W2 gate is the enum, not claim shape, with both D-09 pins executed and passing; D-16 oidc.js byte-identity confirmed; all four VALIDATION.md promoted and audit cleared; targeted suites 154/154 green.

---

_Verified: 2026-12-03_
_Verifier: the agent (gsd-verifier)_
