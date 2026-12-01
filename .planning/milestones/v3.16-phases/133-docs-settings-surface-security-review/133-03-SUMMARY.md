---
phase: 133-docs-settings-surface-security-review
plan: 03
subsystem: oidc-operator-docs
tags: [oidc, docs, entra, aadsts, pkce, rotation-runbook, docs-pinning]
requires: [oidc.js readConfig/mode resolver ground truth (Phase 130-132), DEPLOY.md docs-pinning discipline (test/oidc-docs.test.mjs, Phase 105), Wave-1 oidcMode surface (133-01), grep gates (133-02)]
provides: [three-mode operator surface in docs/DEPLOY.md (checklists, env-var matrix, AADSTS table, rotation runbooks), refreshed .env.example OIDC block, extended docs pins, discharged SEED-261130]
affects: [future DEPLOY.md OIDC edits (pins go red), milestone-end real-Entra UAT, SEED tracker]
tech-stack:
  added: []
  patterns: [docs-pinning (regex-over-fs) extended to every new section; Microsoft-Learn-verified AADSTS semantics over stale ROADMAP mapping]
key-files:
  created: []
  modified:
    - docs/DEPLOY.md
    - .env.example
    - test/oidc-docs.test.mjs
    - .planning/seeds/SEED-261130-oidc-token-auth-modes.md
key-decisions:
  - "OQ2 branch B: AADSTS9002327 verified ABSENT on learn.microsoft.com/entra/identity-platform/reference-error-codes (page updated 2026-11-06, fetched 2026-11-30) — excluded from the table and pinned ABSENT by a doesNotMatch pin; D-133-2's '9002327-family' public-client coverage is carried by the verified 7000218/700025 pair instead"
  - "AADSTS table built exclusively from Microsoft-Learn-verified semantics (research corrections applied: 50148 = PKCE verifier/challenge mismatch, 7000215 = invalid secret value — ROADMAP's mapping overridden)"
  - "No pre-existing docs pins tripped or were loosened — the rework was written so the Phase 105 / CARRY-04 pins stayed green throughout (verified after every edit)"
patterns-established:
  - "Pin-absence: a verified-absent error code is pinned with doesNotMatch so it cannot be silently reintroduced"
requirements-completed: [OIDC-12, OIDC-13]
coverage:
  - id: D1
    description: "Per-mode Entra setup checklists + env-var matrix + PKCE-always rationale in DEPLOY.md (SC1)"
    requirement: OIDC-12
    verification:
      - kind: unit
        ref: "test/oidc-docs.test.mjs#DEPLOY.md per-mode Entra setup checklists: pkce public-client flows, secret value, cert upload"
        status: pass
      - kind: unit
        ref: "test/oidc-docs.test.mjs#DEPLOY.md env-var matrix: every operator OIDC_* var with mode/default/effect"
        status: pass
      - kind: unit
        ref: "test/oidc-docs.test.mjs#DEPLOY.md \"Why PKCE always\" rationale: verifier in every mode, fresh per attempt, RFC 9700/OAuth 2.1"
        status: pass
    human_judgment: false
  - id: D2
    description: "Operator-diagnosable AADSTS table with verified semantics (SC2)"
    requirement: OIDC-12
    verification:
      - kind: unit
        ref: "test/oidc-docs.test.mjs#DEPLOY.md merged AADSTS diagnosis table: verified rows, no-UI-disclosure, boot-first ordering"
        status: pass
    human_judgment: true
    rationale: "Row semantics verified against Microsoft Learn on 2026-11-30, but gr8r-side mappings (which fix applies to which symptom) are operator guidance — real-Entra UAT per D-133-9 is the authoritative check"
  - id: D3
    description: "Secret and cert credential-rotation runbooks with zero-downtime notes (SC3)"
    requirement: OIDC-12
    verification:
      - kind: unit
        ref: "test/oidc-docs.test.mjs#DEPLOY.md credential rotation runbook: secret and cert procedures with zero-downtime overlap"
        status: pass
    human_judgment: true
    rationale: "Rotation order and Entra overlap behavior are operator prose derived from boot-frozen config discipline; live-tenant rotation itself is UAT territory per D-133-9"
  - id: D4
    description: "SEED-261130 discharged item by item with dual evidence — ticks+pointers in the seed, mapping in this SUMMARY (SC4, D-133-7)"
    requirement: OIDC-13
    verification:
      - kind: unit
        ref: "command: grep -v '^#' .planning/seeds/SEED-261130-oidc-token-auth-modes.md | grep -c '\\- \\[ \\]' == 0 AND grep -c '\\- \\[x\\]' == 7"
        status: pass
      - kind: unit
        ref: "test/oidc-docs.test.mjs (14 pins green — the landing targets all exist)"
        status: pass
    human_judgment: false
metrics:
  duration: ~35 min
  completed: 2026-11-30
status: complete
actuals:
  tokens: 7084
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 195675e9ab1a10b5f7f333a87be2b38841dc2d76
plan_head_after: 472fbf8fc7dc71e36838abf4dce3f8959d06b866
---

# Phase 133 Plan 03: Three-Mode Operator Docs + SEED Discharge Summary

**DEPLOY.md's OIDC section reworked into the single three-mode operator surface — mode-choice framing, per-mode Entra checklists, one env-var matrix, PKCE-always rationale, the merged AADSTS diagnosis table (verified Microsoft-Learn semantics, 9002327 pinned absent), secret/cert rotation runbooks — every claim regex-pinned, and SEED-261130 discharged item by item.**

## Performance

- **Duration:** ~35 min
- **Started:** ~2026-11-30T22:00Z
- **Completed:** 2026-11-30T22:31:45Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- DEPLOY.md OIDC section rework (six parts, D-133-1/2/6/8): choosing-a-mode framing with boot-throw validation surface; activation-rule rewrite (enabled = `OIDC_ENABLED=true` + tenant + clientId — secret explicitly excluded, stale "complete variable set" rule gone); per-mode Entra checklists (pkce → "Allow public client flows" = Yes + redirect-URI allowlisting as primary boundary; secret → secret **value**; cert → public-part upload with x5t#S256 = SHA-256 of cert DER, RSA ≥2048); one env-var matrix covering all ten operator `OIDC_*` vars + `_FILE` variants + the 0600 key rule + TEST-ONLY issuer override (clock token excluded); "Why PKCE always" rationale; secret/cert rotation runbooks with zero-downtime overlap notes and a pkce "nothing to rotate" row.
- Merged AADSTS diagnosis table (D-133-2): boot → exchange → linking ordering, six verified rows (7000215/7000218/7000222/700025/700027/50148) with research-corrected semantics, the four email_verified rows absorbed, and the no-UI-disclosure statement (generic `/login?sso=error`, lookup pointer to `login.microsoftonline.com/error?code=`).
- Docs pins extended: 9 new tests in `test/oidc-docs.test.mjs` (14 total, green) — deleting any matrix row, checklist step, AADSTS row, or rotation step now trips a pin; AADSTS9002327 is pinned **ABSENT** (doesNotMatch).
- .env.example OIDC block refreshed: stale secret-required activation comment corrected, CERT/KEY + `_FILE` variants added (matrix remains a superset).
- SEED-261130 discharged (D-133-7): checklist materialized (`## Post-implementation discharge (Phase 133)`), 7/7 ticked with landing pointers, unticked count 0.

## D-133-7 SEED Discharge Mapping (audit evidence)

| SEED item | Landed in |
|-----------|-----------|
| Three-mode env-var alternatives / validation message | DEPLOY.md "Choosing a mode" + env-var matrix + "Boot-time validation (fail-closed)" ambiguity list |
| PKCE always sent, modes additive | DEPLOY.md "Why PKCE always" rationale |
| PKCE = documented default for self-hosters, nothing to rotate | DEPLOY.md choosing-a-mode framing + rotation runbook pkce row |
| Entra setup: PKCE mode "Allow public client flows" = Yes + redirect-URI allowlisting | DEPLOY.md per-mode checklist, pkce branch |
| Entra setup: cert mode = upload cert public part | DEPLOY.md per-mode checklist, cert branch (x5t#S256 note) |
| Settings/validation messaging | `oidcMode` on /api/config + ssoModeHint() copy (133-01) |
| Fail-closed rules | DEPLOY.md activation rewrite + merged AADSTS table; enforced by test/oidc-gates.test.mjs (133-02), pinned by test/oidc-docs.test.mjs (133-03) |

## OQ2 Ruling Outcome — AADSTS9002327 (branch B)

Explicit deviation from D-133-2's "9002327-family" wording, evidence-cited: the live official reference page (learn.microsoft.com/entra/identity-platform/reference-error-codes, ms.date 2025-02-03 / updated_at 2026-11-06) was fetched fresh this session — **AADSTS9002327 does not appear anywhere on the page** (0 hits). All six verified codes were re-confirmed on the same fetch (7000215 "Invalid client secret is provided", 7000218 "must contain client_assertion or client_secret", 7000222 "expired keys", 700025 "public client … neither credential", 700027 "assertion failed signature validation", 50148 "code_verifier doesn't match code_challenge"). Branch B taken: 9002327 excluded from the table AND pinned absent by a `doesNotMatch` pin. Real-Entra UAT (D-133-9) catches any residual drift.

## Verification Results

- `node --test test/oidc-docs.test.mjs` — **14 pass / 0 fail** (5 pre-existing untouched + 9 new)
- `node --test test/oidc-gates.test.mjs` — **3 pass / 0 fail**
- `node --test test/oidc-gates.test.mjs test/oidc-docs.test.mjs` — 8 pass / 0 fail
- `npm test` (full suite) — **2972 tests, 2940 pass / 0 fail / 32 skipped** (up from 2931 pass: the 9 new pins)
- SEED two-armed verify — unticked `0` (arm 1 pass), ticked `7` (arm 2 pass)
- Stale-framing sweep: no "complete variable set … OIDC_CLIENT_SECRET" activation text remains in DEPLOY.md or .env.example (pinned by doesNotMatch)

## Task Commits

1. **Task 1: DEPLOY.md OIDC section rework + .env.example refresh** — `ec44a208` (docs)
2. **Task 2: Extend docs pins for the new sections** — `e89f0d84` (test)
3. **Task 3: Discharge SEED-261130 checklist (D-133-7)** — `472fbf8f` (chore)

## Files Created/Modified

- `docs/DEPLOY.md` — the three-mode operator surface (six rework parts + refreshed smoke checklist)
- `.env.example` — corrected activation comment + CERT/KEY + `_FILE` variants
- `test/oidc-docs.test.mjs` — 9 new pins (+1 pin-absence guard), +144 lines
- `.planning/seeds/SEED-261130-oidc-token-auth-modes.md` — checklist materialized and discharged

## Decisions Made

- OQ2 branch B (9002327 excluded, evidence cited above; deviation from D-133-2 wording recorded here per the plan's explicit two-branch instruction).
- Pre-existing pins were kept green by construction (no pin updates needed) — the rework deliberately preserved the exact fragments the Phase 105 / CARRY-04 pins match, verified after every edit; no pin was loosened.

## Deviations from Plan

1. **[Explicit plan instruction — OQ2 branch B] AADSTS9002327 excluded from the table**
   - **Found during:** Task 1 (pre-write verification fetch)
   - **Issue:** D-133-2 named "9002327-family public-client/PKCE rows"; the code is absent from the official reference page.
   - **Fix:** excluded the row, sourced public-client coverage from verified 7000218/700025, pinned the absence.
   - **Files modified:** docs/DEPLOY.md, test/oidc-docs.test.mjs
   - **Committed in:** ec44a208 / e89f0d84
2. **[Rule 1 — Bug] Two new pins had regex typos (stray backticks, wrong `_FILE` row shape)**
   - **Found during:** Task 2 (first pin run: 12/14)
   - **Fix:** corrected the pin regexes to the actual DEPLOY.md wording — docs were correct; pins were wrong.
   - **Files modified:** test/oidc-docs.test.mjs
   - **Verification:** 14/14 green
   - **Committed in:** e89f0d84 (same task commit)

**Total deviations:** 2 (1 evidence-cited OQ2 branch, 1 auto-fixed pin bug). **Impact on plan:** none — both were inside the plan's own contingencies.

## Issues Encountered

- One flaky full-suite failure during verification: `test/backup-scheduler.test.mjs` "a sweep fire during an active run records skipped_overlap…" (timing-based, unrelated to this plan's docs-only changes; passes 13/13 in isolation twice; full suite green on the authoritative re-run: 2940 pass / 0 fail / 32 skipped). Out of scope per the scope-boundary rule — not fixed, not modified.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 133's last plan complete; DEPLOY.md is the finished operator surface for the v3.16 milestone's OIDC work.
- Milestone-end real-Entra UAT (D-133-9) is the remaining validation: spot-check the AADSTS table semantics and rotation runbook against a live tenant; any drift is a small follow-up fix.

---
*Phase: 133-docs-settings-surface-security-review*
*Completed: 2026-11-30*
