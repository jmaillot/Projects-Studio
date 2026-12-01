---
phase: 132-flow-state-integrity-mock-idp-e2e
plan: 02
status: complete
subsystem: auth-oidc-testing
tags: [oidc, pkce, s256, mock-idp, e2e, byte-assertions]
requires: [132-01 (clock seam; rejectCodeReuse knob depends on tokenBodies reset discipline)]
provides:
  - idp.authorizeQueries capture (drive-by GET of the authorize Location recorded per login)
  - tokenConfig.rejectCodeReuse knob + idp.seenCodes Set (infrastructure ready for Plan 03, inactive by default)
  - shared freshVerifierLogin / assertFreshVerifierPerLogin helpers + runFreshVerifierRow per-mode row driver
  - three per-mode matrix rows (pkce/secret/cert) with full D-132-7 byte assertions + freshness proof
affects: [plan-132-03 (rejectCodeReuse rows)]
tech-stack:
  added: []
  patterns:
    - IdP-side challenge recompute (sha256(verifier) vs captured authorize code_challenge)
    - per-login capture snapshot discipline (Pitfall 6) — reset authorizeQueries/seenCodes, snapshot tokenBodies.length
key-files:
  created: []
  modified:
    - test/helpers/oidc-idp.mjs
    - test/oidc-sso.test.mjs
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
key-decisions:
  - "freshness proven via ONE shared helper (assertFreshVerifierPerLogin) used by all three rows, per the plan's discretion ruling — not inline-per-row"
  - "S256 literal asserted ONLY on the captured authorize query (ruling A2); redirect_uri byte-assert for pkce/secret, aud segment-2 byte-assert for cert (ruling A3)"
  - "err.badRequest catalogued in all 5 locales as a Rule 3 blocking fix — 132-01's clock route emitted it uncatalogued, breaking the npm test gate this plan's verification requires"
requirements-completed: [OIDC-08]
metrics:
  duration: 21 min
  completed: 2026-11-30
actuals:
  tokens: 8600
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 4f1593b58182a31676de2f2dd49e55e161c3bb1c
plan_head_after: 49a529d0a0b4d535e454e473311a55572d6e4b24
coverage:
  - deliverable: secret-mode row — fresh 64-char S256 verifier byte-proven end-to-end (D-132-6/7)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 secret-mode row
        status: pass
    human_judgment: false
  - deliverable: pkce-mode row — same assertion set (D-132-6/7)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 pkce-mode row
        status: pass
    human_judgment: false
  - deliverable: cert-mode row — same set PLUS aud segment-2 byte equality (ruling A3)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#Phase 132 cert-mode row
        status: pass
    human_judgment: false
  - deliverable: freshness proof — two logins per mode produce different verifiers (T-132-04)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs#assertFreshVerifierPerLogin (assert.notEqual verifier1/verifier2 inside each row)
        status: pass
    human_judgment: false
  - deliverable: IdP authorize capture (Pitfall 2) + rejectCodeReuse knob present but inactive for existing rows (T-132-06)
    verification:
      - kind: tests
        ref: test/oidc-sso.test.mjs (all 69 sso/byte-pin/assertion tests pass with the knob unset)
        status: pass
    human_judgment: false
  - deliverable: full suite green at plan close (npm test)
    verification:
      - kind: command
        ref: "npm test → 2924 pass / 0 fail"
        status: pass
    human_judgment: false
---

# Phase 132 Plan 02: Per-Mode Fresh-S256-Verifier Rows + Mock-IdP Authorize Capture Summary

All three OIDC modes (pkce/secret/cert) now carry byte-proven fresh S256 PKCE per login — verifier regex, IdP-side challenge recompute, S256-on-authorize-query (ruling A2), redirect_uri/aud byte equality (ruling A3) and a two-login freshness proof — powered by the new idp.authorizeQueries capture and the knob-gated rejectCodeReuse Set Plan 03 will exercise.

## Accomplishments
- **IdP authorize capture (Pitfall 2):** the mock IdP now records `{code_challenge, code_challenge_method, state, nonce, client_id, redirect_uri}` from a drive-by GET of `/oauth2/v2.0/authorize` into `idp.authorizeQueries` (harmless 200, reset per login).
- **rejectCodeReuse knob (D-132-3):** `tokenConfig.rejectCodeReuse` gates the `idp.seenCodes` Set — ONLY accepted token POSTs record `${code}|${code_verifier}`, repeat key → 400 invalid_grant (same shape as the existing branch). Inactive by default; all pre-existing rows unaffected (Pitfall 4 / T-132-06).
- **Secret-mode tracer row:** full D-132-7 byte assertions on a real login + inline second-login freshness. Committed and verified before expansion (tracer gate: automated verify re-run, 58/58 pass).
- **pkce + cert rows (TDD):** tracer body extracted into `freshVerifierLogin` + `assertFreshVerifierPerLogin` + parameterized `runFreshVerifierRow`; pkce row boots secret-less env with `secret: null` IdP knob; cert row boots the committed fixtures with ASSERTION_KNOBS and adds the aud segment-2 byte assertion against ASSERTION_AUD. Each row boots a fresh server (fresh throttle map).
- **Catalogue fix (Rule 3):** `err.badRequest` (emitted by 132-01's clock route) catalogued in en/fr/es/de/nl — unblocked the `npm test` gate.

## Deviations from Plan

**1. [Rule 3 - Blocking] err.badRequest missing from all 5 locales**
- **Found during:** Task 2 verification (`npm test`)
- **Issue:** `error-codes.test.mjs` failed — "en missing err.badRequest" — because Plan 132-01's `/api/internal/oidc-clock` route (server.js:7536) emits `fail(res, 400, 'badRequest', ...)` without a catalogue entry; the parity gate in governance-client also failed on en↔nl drift once en was patched.
- **Fix:** added `err.badRequest` to all five locale files (en "Bad request", fr "Requête invalide", es "Solicitud no válida", de "Ungültige Anfrage", nl "Ongeldig verzoek"). No server.js change.
- **Files modified:** src/locales/{en,fr,es,de,nl}.json
- **Commit:** e779394c
- **Verification:** npm test → 2924 pass / 0 fail.

**2. [Process note] TDD RED phase not committed as a separate commit**
- **Found during:** Task 2
- **Issue:** the task's `<files>` is test-only; the RED state (3 mode rows calling the not-yet-defined `runFreshVerifierRow` → 3 failures, captured) would have landed a knowingly-failing test on `main`, breaking bisect.
- **Fix:** RED demonstrated and logged (3 failing runs), then GREEN implemented; both phases folded into the single test(132-02) commit 49a529d0.
- **Files modified:** test/oidc-sso.test.mjs

**3. [Rule 1 - Bug] FSV_ENV froze idp.issuer at module load**
- **Found during:** Task 2 first GREEN run
- **Issue:** a module-level `OIDC_ISSUER_OVERRIDE: idp.issuer` constant captured `null` (the mock IdP starts in `before()`), so `/start` 500ed with "Invalid URL" in all three rows.
- **Fix:** FSV_ENV reduced to the mode-agnostic vars; `OIDC_ISSUER_OVERRIDE: idp.issuer` resolved at row-call time inside `runFreshVerifierRow`.
- **Files modified:** test/oidc-sso.test.mjs
- **Commit:** 49a529d0

**Total deviations:** 2 auto-fixed (Rule 3 blocking catalogue gap; Rule 1 module-load ordering bug) + 1 process note (RED not committed). **Impact:** none on plan scope — all must_haves delivered and verified.

## Verification Results
- `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs` (Task 1 gate) → 58/58 pass
- `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs` (Task 2 gate) → 69/69 pass
- `npm test` (plan verification) → 2924 pass / 0 fail

## Known Stubs

None — rejectCodeReuse is intentionally knob-gated infrastructure for Plan 03 (per plan task 1: "knob present but inactive for existing rows"), not a stub.

## Threat Flags

None — T-132-04 (freshness) and T-132-05 (challenge/verifier pairing) are mitigated and test-proven; T-132-06 (literal-code collision) mitigated by the knob-gated Set; no new surface beyond the plan's threat model (the authorize capture route is test-memory-only and returns a static 200).

## Self-Check: PASSED
- test/helpers/oidc-idp.mjs, test/oidc-sso.test.mjs, 5 locale files modified — FOUND on disk
- Commits cb8bee7b, e779394c, 49a529d0 — FOUND on HEAD (49a529d0)
- Plan verification commands re-run at close — all green
