---
phase: 133-docs-settings-surface-security-review
verified: 2026-11-30T23:59:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/133-docs-settings-surface-security-review/133-01-PLAN.md
  - .planning/phases/133-docs-settings-surface-security-review/133-01-SUMMARY.md
  - .planning/phases/133-docs-settings-surface-security-review/133-02-PLAN.md
  - .planning/phases/133-docs-settings-surface-security-review/133-02-SUMMARY.md
  - .planning/phases/133-docs-settings-surface-security-review/133-03-PLAN.md
  - .planning/phases/133-docs-settings-surface-security-review/133-03-SUMMARY.md
  - .planning/phases/133-docs-settings-surface-security-review/133-CONTEXT.md
  - .planning/phases/133-docs-settings-surface-security-review/133-VALIDATION.md
  - .planning/seeds/SEED-261130-oidc-token-auth-modes.md
  - docs/DEPLOY.md
  - .env.example
  - test/oidc-docs.test.mjs
  - test/oidc-gates.test.mjs
  - test/oidc-sso.test.mjs
  - server.js
  - src/core/api.js
  - src/pages/auth.js
  - src/locales/en.json
  - src/locales/fr.json
  - src/locales/de.json
  - src/locales/es.json
  - src/locales/nl.json
covered_digest: "v2:4df68e7347a4e66cb54cb3fb92b2052aeed3662241983968c9ef8880b93c67b2"
behavior_unverified: 2
behavior_unverified_items:
  - truth: "Mode-aware sign-in hint renders on the live sign-in surfaces with the boot-resolved mode (SC surface of 133-01)"
    test: "Boot the server with OIDC pkce config, open /login, /join and /signup"
    expected: "The PKCE hint line ('no secret configured, nothing to rotate') appears under the Microsoft button on all three surfaces; in secret/cert mode the DEPLOY.md-pointer hint appears instead"
    why_human: "Rendered copy + locale interpolation is DOM behavior; spawn-based test only proves the /api/config payload, not the rendered page"
  - truth: "AADSTS table semantics and rotation runbook match a live Entra tenant's actual behavior (SC2/SC3 operator value)"
    test: "Milestone-end real-Entra UAT per D-133-9: trigger one real failed exchange (e.g. wrong secret value) and confirm the table's symptom→cause→fix row matches; walk one secret-rotation cycle"
    expected: "The observed AADSTS code matches the table row and the fix resolves it; rotation is zero-downtime as documented"
    why_human: "Requires a real tenant; docs semantics were verified against Microsoft Learn on 2026-11-30 but gr8r-side operator guidance is UAT territory by owner ruling (D-133-9, deferred to milestone end)"
overrides_applied: 0
re_verification:
  previous_status: none
  previous_score: n/a
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 133: Docs, Settings Surface & Security Review Verification Report

**Phase Goal:** Self-hosters and operators can pick, configure, diagnose and rotate each of the three modes without reading source — and the credential-leak and oracle invariants are review-gated
**Verified:** 2026-11-30T23:59:00Z
**Status:** human_needed (all 5 automated criteria VERIFIED; human UAT deferred to milestone end by owner ruling)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | DEPLOY.md carries a setup checklist per mode, an env-var matrix, and the PKCE-always rationale | ✓ VERIFIED | docs/DEPLOY.md:294-326 (choosing-a-mode + activation + boot-validation), :337-353 (per-mode Entra steps: public-client flows = Yes / secret value / cert public part with x5t#S256), :355-369 (10-var matrix incl. all `OIDC_*` + `_FILE` variants + 0600 rule + TEST-ONLY issuer override), :371-377 ("Why PKCE always" — RFC 9700/OAuth 2.1). Pinned by 9 tests in test/oidc-docs.test.mjs (14/14 green) |
| 2 | Operator can diagnose a failed exchange from the AADSTS symptom table without reading code | ✓ VERIFIED | DEPLOY.md:415-434 — no-UI-disclosure statement, boot→exchange→linking ordering, six verified rows (7000215/7000218/7000222/700025/700027/50148) with research-corrected semantics, email_verified rows absorbed, `login.microsoftonline.com/error?code=` lookup pointer. 9002327 verified absent (Microsoft Learn, fetched 2026-11-30) and pinned absent via `doesNotMatch` (test/oidc-docs.test.mjs:185) |
| 3 | Credential rotation is a runbook: secret and cert rotation each documented step-by-step | ✓ VERIFIED | DEPLOY.md:436-450 — zero-downtime ordering (Entra overlap + boot-frozen discipline), secret rotation 3-step, cert rotation 3-step incl. boot-validation safety note, pkce "nothing to rotate" row. Pinned by test/oidc-docs.test.mjs rotation runbook test |
| 4 | SEED-261130 post-implementation TODO discharged item by item | ✓ VERIFIED | .planning/seeds/SEED-261130-oidc-token-auth-modes.md:77-100 — `## Post-implementation discharge (Phase 133)` section materialized, 7/7 `[x]` ticked, 0 unticked, each with a landing pointer. Discharge map cross-checked in 133-03-SUMMARY.md (all 7 items map to verified DEPLOY.md/133-01 landing targets) |
| 5 | Static review gates hold the invariants (no credential in log sinks, no `===` on credential contents, D-02 no-oracle funnel intact), permanent npm-test member | ✓ VERIFIED | test/oidc-gates.test.mjs — 3 gates (a)(b)(c) with vacuousness guards, whole-call-body sink scanning incl. oidc.js injected `log` sink, whitelist comment mandating timing-safe wrappers; `package.json` test script is the glob `test/*.test.mjs` → gates permanently in `npm test` |

**Score:** 5/5 truths verified (0 present-but-behavior-unverified; 2 UAT-deferred items routed to human verification below)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `docs/DEPLOY.md` | Three-mode operator surface | ✓ VERIFIED | Substantive (six rework parts all present), wired (referenced by sign-in hint copy and smoke checklist); D-132-4 single-process limitation note preserved (:379-386) |
| `.env.example` | Refreshed, consistent with matrix | ✓ VERIFIED | Activation comment corrected (secret not required), CERT/KEY + all `_FILE` variants present (:160-201) |
| `test/oidc-docs.test.mjs` | 9 new pins incl. 9002327-pinned-absent | ✓ VERIFIED | 14 tests total; :181-191 verified-code rows; :185 doesNotMatch pin; stale "complete variable set" framing banned |
| `test/oidc-gates.test.mjs` | Gates (a)/(b)/(c), permanent suite member | ✓ VERIFIED | 166-line fs-scan suite; permanent via `npm test` glob `test/*.test.mjs` (package.json:19) — no allowlist edit needed |
| `server.js` /api/config `oidcMode` | Boot-frozen enum, null when disabled, no credential content | ✓ VERIFIED | server.js:6860 `oidcMode: OIDC.enabled ? OIDC.config.mode : null`; no credential-shaped fields in handler |
| `src/core/api.js` | Strict-gate ingest, tampering degrades to null | ✓ VERIFIED | :34 default, :165-166 getter, :241 `typeof` strict-gate ingest |
| `src/pages/auth.js` | Mode-aware `ssoModeHint()` at 3 surfaces | ✓ VERIFIED | :80-88 helper; rendered at login (:114), join (:131), signup (:168) — display only, no config editing |
| 5 locale files | 3 new keys ×5 locales | ✓ VERIFIED | en/fr/de/es/nl each carry `ssoModeHintPkce/Secret/Cert` |
| SEED-261130 | Discharged 7/7 | ✓ VERIFIED | Ticks + landing pointers, 0 unticked |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| server.js /api/config | oidc.js mode resolver | `OIDC.config.mode` boot-frozen read | WIRED | server.js:6860 reads the Phase 130 resolver state, never per-request env |
| src/pages/auth.js | /api/config oidcMode | api.js strict-gate ingest → `api.oidcMode` | WIRED | api.js:241 ingest gates render path; auth.js:114/131/168 consume |
| sign-in hint copy | docs/DEPLOY.md rotation section | locale strings naming docs/DEPLOY.md | WIRED | All 5 locales point operators at DEPLOY.md |
| test/oidc-gates.test.mjs | npm test | glob `test/*.test.mjs` | WIRED | Permanent member, no package.json edit required |
| SEED checklist | landing targets | pointers to DEPLOY.md/133-01 artifacts | WIRED | All 7 pointers resolve to verified artifacts |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| /api/config `oidcMode` | `OIDC.config.mode` | oidc.js `readConfig()` boot resolution | Yes (boot-resolved from actual env) | ✓ FLOWING |
| sign-in hint | `api.oidcMode` | live /api/config response, strict-gated | Yes | ✓ FLOWING |
| DEPLOY.md matrix defaults | — | verified against `oidc.js readConfig()` | Yes (docs ground-truthed) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Targeted suites (docs pins + gates + sso) | `node --test test/oidc-docs.test.mjs test/oidc-gates.test.mjs test/oidc-sso.test.mjs` | 75 pass / 0 fail | ✓ PASS |
| Full suite (gates permanently included) | `npm test` | 2972 tests, 2940 pass / 0 fail / 32 skipped | ✓ PASS |
| SEED two-armed verify | grep unticked `[ ]` = 0; ticked `[x]` = 7 | both arms pass | ✓ PASS |
| Debt-marker sweep on phase files | grep TBD/FIXME/XXX/PLACEHOLDER | no matches | ✓ PASS |
| Working tree clean at d4cbc69a | `git status` | clean | ✓ PASS |

### Probe Execution

None required — no probe-based verification declared for this phase.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| OIDC-12 | 133-03 | Operator docs: three-mode docs, env-var matrix, AADSTS diagnosis, rotation runbooks | ✓ SATISFIED | SC1+SC2+SC3 verified in DEPLOY.md with regex pins |
| OIDC-13 | 133-01, 133-02 | Settings/validation surface + security review gates | ✓ SATISFIED | oidcMode on /api/config + ssoModeHint copy; gates (a)/(b)/(c) permanent in npm test |

No orphaned requirements — ROADMAP maps exactly OIDC-12, OIDC-13 to Phase 133; both claimed.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | — | — | — | Debt-marker and stub sweeps clean on all phase-touched files |

### Deviations Reviewed and Accepted

1. **133-02 — gate (a) also scans oidc.js's injected `log` sink**: Rule 2 completeness of the no-leak invariant, zero false positives (mode-enum template passes). Accepted.
2. **133-03 — OQ2 branch B, 9002327 pinned absent**: evidence-cited (Microsoft Learn reference-error-codes page, 0 hits, fetched 2026-11-30); public-client coverage carried by verified 7000218/700025; absence enforced by `doesNotMatch`. Accepted — this satisfies SC2's verify-or-deviate branch.
3. **One flaky unrelated backup-scheduler failure** observed once during execution; passed in isolation twice and full suite green on the authoritative re-run (2940/0/32, reproduced in this verification). Out of scope, not a gap.

## Human Verification Required

Milestone-end real-Entra UAT per D-133-9 (owner ruling — deferred alongside phases 131/132):

### 1. Mode-aware sign-in hint rendering

**Test:** Boot with pkce config; open /login, /join, /signup; repeat with secret or cert config.
**Result (2026-12-01, milestone-end UAT, real deployment):** PASS both halves. Cert-mode half: user observed exact cert-mode copy ("Signing in with Microsoft (certificate mode). Certificate rotation steps live in docs/DEPLOY.md.") on /login and /signup (cert boot, `oidc: mode=cert`). pkce-mode half: exact pkce copy ("Signing in with Microsoft (public client, PKCE) — no secret configured, nothing to rotate.") on /login and /signup after removing cert env + restart (`oidc: mode=pkce` at 09:00Z). /join N/A both halves — no pending invite (same shared ssoModeHint() render hook, coverage by code-path identity). Both mode derivations confirmed by boot logs; copy switches with boot-frozen mode as designed.
**Expected:** PKCE hint ("no secret configured, nothing to rotate") under the Microsoft button on all three surfaces in pkce mode; DEPLOY.md-pointer hints in secret/cert mode.
**Why human:** Rendered DOM + locale interpolation; automated tests cover only the /api/config payload.

### 2. AADSTS table + rotation runbook against a live tenant

**Test:** Trigger one real failed exchange (e.g. wrong secret value) and confirm the table's symptom→cause→fix row matches; walk one secret-rotation cycle.
**Result (2026-12-01, milestone-end UAT, real tenant):** PASS both parts.
- **AADSTS walk:** corrupt secret value → UI generic error only (no-oracle held); container log carried `AADSTS7000215 (invalid_client)` — matching DEPLOY.md's "wrong secret value" row; the documented fix (copy the secret VALUE) restored sign-in. Bonus finding discharged first: the AADSTS code was only log-visible after `1caf1432` (sanitized code surfaced on fetch failure — the diagnosis flow DEPLOY.md presumes now actually works; committed as a phase follow-up). A second live finding: pkce mode on this tenant refuses redemption with AADSTS7000218 despite public-client toggle = Yes (Web-platform redirect forces confidential redemption) — environment-side, documented in DEPLOY.md (`298c952e`); pkce truth remains the mock-IdP e2e + byte pins.
- **Rotation walk:** second secret created in Entra → swapped into `.env` → restart → sign-in OK → first secret expired → sign-in OK. Zero-downtime ordering as documented.

**Test:** Trigger one real failed exchange (e.g. wrong secret value → expect 7000215 row) and walk one secret-rotation cycle per the runbook.
**Expected:** Observed code matches the table's symptom→cause→fix and the fix resolves it; rotation is zero-downtime as documented.
**Why human:** Requires a real Entra tenant; docs semantics were verified against Microsoft Learn but gr8r-side operator guidance is UAT territory per D-133-9.

## Gaps Summary

None. All 5 success criteria are VERIFIED against the codebase: DEPLOY.md carries the per-mode checklists, env-var matrix and PKCE rationale (SC1); the AADSTS table is operator-usable with research-corrected verified semantics and 9002327 pinned absent (SC2); both rotation runbooks are documented step-by-step (SC3); SEED-261130 is discharged 7/7 with landing pointers and a SUMMARY discharge map (SC4); the static gates exist, are substantive (vacuousness guards, whole-call-body scan, timing-safe whitelist comment), and are permanent `npm test` members via the glob (SC5). Status is human_needed solely because behavior-visible items (sign-in copy rendering, live-tenant AADSTS/rotation checks) are deferred to milestone-end UAT by owner ruling — not because any automated criterion failed.

---

_Verified: 2026-11-30T23:59:00Z_
_Verifier: the agent (gsd-verifier)_
