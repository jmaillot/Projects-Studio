---
phase: "142"
plan: "01"
subsystem: docs+oidc-security+ui
tags: [tech-debt, oidc, groups-gate, sso-button, i18n, nyquist, docs]
requires: [phases 138-141 shipped, v3.18 milestone audit W1-W3]
provides:
  - WIKI-01 fence closed (draft moved to .planning/research; WIKI-01 green by absence)
  - structural idp-enum gate on the SSO groups pass (D-08) + entra-mode test harness
  - oidcIdp boot-frozen /api/config enum + generic-IdP-aware SSO button (5 locales)
  - phases 138-141 VALIDATION.md promoted (nyquist backfill, D-11/D-12)
affects: [server.js, src/pages/auth.js, locales, test/groups-sso.test.mjs, test harnesses]
requirements-completed: [W1, W2, W3, NYQUIST-BACKFILL]
tech-stack:
  added: [test/helpers/entra-disco-shim.mjs (test-only NODE_OPTIONS --import fetch shim)]
  patterns: [child-process fetch interception via env-gated preload, forced-unmapped guard form, idp-aware shared render]
key-files:
  created: [test/helpers/entra-disco-shim.mjs, .planning/research/draft-sso-generic-idp.md (moved)]
  modified: [server.js, src/pages/auth.js, src/locales/{en,fr,de,es,nl}.json, test/groups-sso.test.mjs, test/oidc-sso.test.mjs, test/oidc-assertion.test.mjs, test/oidc-docs.test.mjs, test/i18n-pages.test.mjs, docs/DEPLOY.md, docs/wiki/{en,fr}/deploy-sso-oidc.md, .planning/{STATE,ROADMAP}.md, .planning/v3.18-MILESTONE-AUDIT.md, VALIDATION.md ×4 (138-141)]
decisions:
  - "D-08 realized as a forced-unmapped guard form (claim state coerced to unmapped when OIDC.config.idp !== 'entra') — zero indentation moves in the reconcile pass, pass code byte-untouched"
  - "Entra test harness delivered as an env-gated NODE_OPTIONS --import preload in the spawned server child (the plan's in-process globalThis.fetch interception cannot reach a child process; same test-only mechanism, correct process — Rule 3)"
  - "Shim disco URL is `<tenant>/v2.0/.well-known/openid-configuration` (ensureDisco appends to the issuer verbatim), not the plan's `<tenant>/.well-known/...` sketch"
  - "141-VALIDATION manual-only VERIFY-02 rows kept manual by design; the owner real-IdP run is COMPLETE (141-SMOKE.md verdict: PASS)"
metrics:
  duration: ~45 min
  completed: 2026-12-03
status: complete
actuals:
  tokens: 170000  # chars/4 over the realized diff (680 insertions / 125 deletions + moved draft ~263 lines)
  tasks: 4
  commits: 4
plan_head_before: 4146c6748f55782646bb1af0cda060692f25e41f
plan_head_after: b8ef7e39
commits: 4
---

# Phase 142 Plan 01: Tech-Debt Cleanup (W1–W3 + Nyquist backfill) Summary

Structural Entra-only gate on the SSO groups pass, generic-IdP-aware SSO button, draft placement cleanup, and Nyquist backfill for phases 138–141 — closing all three v3.18 milestone-audit warnings.

## What was built

- **W1 (Task 1, `d5407cc8`):** moved the untracked design draft `docs/draft-sso-generic-idp.md` → `.planning/research/` (plain mv + git add — file was untracked, no history to preserve) with a header note; reference sweep across STATE/ROADMAP/milestone-audit/141 artifacts (leaving 140-* and 141-PLAN-CHECK as historical record); suite baseline re-based to **3174 pass / 0 fail / 32 skipped** — the accepted WIKI-01 red is closed **by absence** (test/wiki-validation-134.test.mjs untouched, 134-TRIAGE.md untouched).
- **W2 (Task 2, `6d4f259e`):** structural idp-enum gate in server.js — when `OIDC.config.idp !== 'entra'` the claim state is forced to the documented unmapped semantics (SC5/D-82-4) with ONE fixed logWarn; the reconcile pass below is untouched (D-16). Entra-mode test harness: `test/helpers/entra-disco-shim.mjs` (env-gated `NODE_OPTIONS=--import` preload intercepting exactly the entra discovery fetch in the server child) + `idp.issuer` swap in runFlow (try/finally); 27 grant-exercising vectors converted to entra mode, refusal vectors stay generic; two D-09 pin vectors (generic-refusal / entra-control, byte-identical claim+mapping). Docs (D-10): DEPLOY.md + wiki EN/FR now state the gate is the idp enum, never claim shape; oidc-docs pins extended.
- **W3 (Task 3, `ad773058`):** `/api/config` carries the boot-frozen `oidcIdp` enum (`'entra'|'generic'|null`, mirrors oidcMode); `ssoBtn()` render branch — entra markup byte-identical, generic renders `ic('key-round', 14)` + `page.auth.continueGeneric` across all 3 existing call sites (D-05 resolution); 5 locale keys + en-oracle row + oidc-sso oidcIdp pin test.
- **Nyquist backfill (Task 4, `b8ef7e39`):** validate-phase (State A) executed for phases 138–141 — all four VALIDATION.md promoted to `status: validated` / `nyquist_compliant: true` with audit tables; the one found gap (138's Manual-Only grep gate) fixed in-phase as an automated pin in test/oidc-assertion.test.mjs (D-12); v3.18-MILESTONE-AUDIT `not_validated_phases` cleared.

## Verification

- Task-level: WIKI-01 green by absence (14/14); groups-sso 35/35; oidc-docs 21/21; oidc-sso 56/56; i18n-pages 17/17; oidc-assertion 11/11.
- Full serial suite after each task (`flock /tmp/gr8r-test.lock npm test`): **3210 tests / 3178 pass / 0 fail / 32 skipped** — zero reds, no flakes.
- Structural pins: `resolveGroupsClaim` count in server.js unchanged (2 = import + single call); `ssoBtn` = 1 definition + 3 call sites; `page.auth.continueGeneric` in exactly 5 locales.
- **D-16 audit:** `git diff 4146c674..HEAD -- oidc.js` is EMPTY — oidc.js byte-identical; entra contracts untouched.

## Deviations from Plan

**Planned (echoed from plan/CONTEXT, PLANNED):**
1. Task 1 used `mv` + `git add` instead of `git mv` (draft file untracked; `git mv` fatals) — per D-01 as written in the plan.
2. Task 3: `ssoBtn()` made idp-aware at all 3 existing call sites (PATTERNS D-05 letter deviation, pre-resolved by the plan).

**Auto-fixed (Rule 3 — blocking, mechanism corrections):**
3. **[Rule 3] Entra harness moved into the server child via `NODE_OPTIONS=--import` preload.** The plan's mechanism grounding assumed per-file in-process fetch interception reaches the OIDC server — but `startServer` spawns `node server.js` as a child process, so the suite's in-process `globalThis.fetch` patch is unreachable from it. Same test-only interception, no source change, no issuer override, no dependency — delivered as the env-gated preload `test/helpers/entra-disco-shim.mjs` (`GR8R_ENTRA_DISCO_SHIM=1`, only entra servers load it). Additionally, the shim's discovery URL is `<tenant>/v2.0/.well-known/openid-configuration` (ensureDisco appends to the issuer verbatim — the real Microsoft shape), not the plan's `<tenant>/.well-known/...` sketch.
4. **[Rule 3] Task 4 auditor executed inline.** Nested `gsd-nyquist-auditor` subagent dispatch is blocked (subagent depth limit in this session); the validate-phase State-A workflow (read → cross-reference → classify → fix gaps → promote VALIDATION.md) was executed directly by the executor with the same contract.
5. **[Rule 3] Task 2's verify `grep -c resolveGroupsClaim = "1"` was un-satisfiable as written** (the import line makes the count 2 at baseline). Verified as: count stays exactly 2 (import + single call site) — no duplication, no movement.

## Auth Gates

None.

## Known Stubs

None — no placeholder data paths, no unwired components.

## Threat Flags

None — no new network endpoints, auth paths, or trust-boundary surfaces beyond the plan's threat model (the D-08 gate itself implements T-142-01's mitigation).

## Self-Check: PASSED

- Commits verified: d5407cc8, 6d4f259e, ad773058, b8ef7e39 (all present in git log; measured 4 vs ledger 4146c674..b8ef7e39).
- Files verified on disk: test/helpers/entra-disco-shim.mjs; .planning/research/draft-sso-generic-idp.md; 4 promoted VALIDATION.md (grep status: validated ×4).
- Full suite green at plan_head_after: 3210/3178/0/32.
