# Phase 131 Plan Verification — Assertion Builder & Mode Dispatch

**Verified:** 2026-11-30 (goal-backward, pre-execution — REVISION ITERATION 2, re-check of commit 94c40625)
**Plans checked:** 3 (131-01, 131-02, 131-03)
**Verdict:** **PASS** — 0 blockers, 0 warnings, 2 info (carried from iteration 1, advisory only — no revision required).

---

## Previous Findings — Resolution Check (4/4 fixed)

| # | Previous finding | Status | Evidence |
|---|------------------|--------|----------|
| W1 | Missing `<fails_when>` on `<automated>` verifies | **FIXED** | All 8 automated verify blocks now carry a `<fails_when>` sibling: 01-T1 ("non-zero exit, or a 0 pass / tests 0 count…"), 01-T2, 02-T1, 02-T2 ("any refusal row missing from the test output"), 02-T3, 03-T1 ("CERT_GOLDEN/GOLDEN/PKCE_GOLDEN missing a pass"), 03-T2, 03-T3. Each states a concrete failing condition, not a bare exit-code restatement. |
| W2 | 131-VALIDATION.md was the seeded template | **FIXED** | Now carries real infrastructure (node:test, quick/full commands, <30s latency), a sampling-rate section, an 8-row per-task verification map (131-01-01 → 131-03-03, each with requirement, threat ref, automated command, file-exists flag), a Wave 0 fixture list, a manual-only openssl corroboration row, and a filled sign-off checklist. Remaining unchecked frontmatter flag (`nyquist_compliant: false`) is correctly reserved for validate-phase §6 per the file's own lifecycle comment. |
| W3 | RESEARCH.md Open Questions unmarked | **FIXED** | Each of the 3 open questions now carries an inline `**(RESOLVED → …)**` marker pointing at the deciding plan task: Q1/A2 clock-jti seam → 131-03 Task 1; Q2 CERT_GOLDEN location → 131-03 Task 1 (byte-pin file); Q3 fixture generation commands → 131-01 Task 1. Downstream readers no longer see them as open. |
| W4 | 131-03 Task 3 embedded `npm test` inside the `node --test` arg list | **FIXED** | The verify now reads `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs test/oidc-config.test.mjs && npm test` — properly `&&`-separated, matching 131-02 Task 3's correct form. |

---

## Full Goal-Backward Re-Check

### Requirement Coverage

| Requirement | Plans | Covering tasks | Status |
|-------------|-------|----------------|--------|
| OIDC-03 (private_key_jwt, PS256, x5t#S256, aud, jti/exp) | 01, 02, 03 | 01-T1/T2, 02-T1, 03-T1/T2/T3 | COVERED |
| OIDC-09 (node:crypto-only builder, golden-proven standalone before wiring) | 01, 03 | 01-T1/T2 (green on unchanged exchangeCode), 03-T1 (wiring after) | COVERED |
| OIDC-10 (`\n`-escape tolerance + boot-time validation, no lazy failure) | 02, 03 | 02-T1/T2/T3, 03-T3 | COVERED |

ROADMAP success criteria still trace: SC1 → 03-T3 cert e2e row; SC2 → 01-T1/T2 goldens green before dispatch (wave ordering enforces this); SC3 → 02-T1/T2 refusal matrix; SC4 → 02-T3 parity + zero-install plans + dependencies.test.mjs.

### Context Compliance (D-131-*)

All 34 locked decisions remain mapped as in iteration 1; the revision did not alter any task action semantics — only verify/VALIDATION/RESEARCH bookkeeping changed. Deferred ideas still excluded (no legacy `x5t` code, no flow-cookie hygiene, no dedicated error marker). No scope-reduction language.

### Dependencies & Scope

| Plan | Wave | depends_on | Tasks | Files | Status |
|------|------|-----------|-------|-------|--------|
| 131-01 | 1 | [] | 2 | 5 | Valid |
| 131-02 | 2 | [131-01] | 3 | 2 | Valid |
| 131-03 | 3 | [131-01, 131-02] | 3 | 4 | Valid |

Acyclic, waves consistent, green-before-wiring sequencing intact. Same-wave coupling: none (all plans in distinct waves). Estimates 66k/78k/84k — within budget.

### Nyquist Compliance

- 8a presence: all runnable automated verifies have `<fails_when>` ✓
- VALIDATION.md gate: populated and signed off ✓
- Sampling continuity: every task's verify is an automated command; no 3-task gap ✓
- No watch-mode flags; feedback latency <30s ✓

### Verify Command Format Sanity

- No `^`-anchored package-manager grep, no `2>/dev/null || echo` feeding comparisons, no hard-coded count assertions in any `<automated>` block ✓
- Composite commands use `&&` correctly in both 02-T3 and 03-T3 ✓

---

## Carried Info (advisory only, no action required)

**I1. [verification_derivation]** 131-01 Task 1 derives aud as the static `https://login.microsoftonline.com/<tenantId>/oauth2/v2.0/token` (research A1). Correct for the target Entra case; the mock-IdP expectation knob in 131-03 keeps the test path configurable. The golden pins this rule explicitly — recorded for the record.

**I2. [task_completeness]** 131-01 truths are builder-contract truths rather than end-user observable outcomes. Acceptable for a standalone-builder plan; the user-observable outcome lives in 131-03's truths.

---

## Verdict

**PASS.** All four iteration-1 warnings are confirmed fixed. All three requirements covered, locked decisions implemented, deferred scope excluded, dependency/wave structure sound, Nyquist contract complete, verify commands well-formed. The two carried infos are observational and require no revision.

**Recommendation:** Proceed to `/gsd-execute-phase 131`.

---

# Phase 131 Goal Verification (post-execution)

---
phase: 131-assertion-builder-mode-dispatch
verified: 2026-11-30T18:18:31Z
status: human_needed
score: 6/7 must-haves verified
behavior_unverified: 1
behavior_unverified_items:
  - truth: "A self-hoster configured with cert+key PEM completes SSO login end-to-end against the REAL Entra tenant (mock-IdP e2e row is verified)"
    test: "Configure real cert+key PEM from an Entra app registration, run a real SSO login"
    expected: "Entra accepts the client assertion and issues tokens; user lands signed-in"
    why_human: "Requires a real Entra tenant, credentials and browser login — cannot be exercised in the automated suite"
coincidental_reliance_items: []
gaps: []
deferred: []
---

**Phase Goal:** Certificate-mode self-hosters authenticate with per-exchange signed JWT client assertions built on node:crypto, proven standalone before touching the token path
**Verified:** 2026-11-30T18:18:31Z
**Status:** human_needed (1 item: real-Entra e2e) — all automated truths VERIFIED

## Goal Achievement

### Observable Truths (SC1–SC4)

| # | Truth (SC) | Status | Evidence |
|---|------------|--------|----------|
| 1 | SC1 — cert+key self-hoster completes SSO e2e, IdP accepts assertion and issues tokens | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED (real Entra) / ✓ VERIFIED (mock IdP) | `test/oidc-sso.test.mjs:447` cert happy-path row passed in live run: start → authorize → callback → token POST with PS256-verified assertion → session. Real-Entra path routed to human verification. |
| 2 | SC2 — golden-vector contract tests pass standalone (PS256, x5t#S256, aud, fresh jti, exp ≤ 10 min) before wiring into exchangeCode | ✓ VERIFIED | `test/oidc-assertion.test.mjs` + `test/oidc-byte-pin.test.mjs` green on unchanged exchangeCode (commit 9a064b7b / 131-01 history); strict-PSS signature verify with PKCS1v1.5 negative control; exp pinned at now+600. Wiring landed after goldens (875f2072). |
| 3 | SC3 — cert+key pair parsed and pair-validated at boot; mismatched/unparseable refused at boot, never lazily | ✓ VERIFIED | `oidc.js` readConfig pipeline (CERT_PREFIX `oidc: cert config — `), timingSafeEqual DER pairing, ≥2048 modulus gate, x5tS256 cached at boot; full refusal matrix green in `test/oidc-config.test.mjs`. |
| 4 | SC4 — inline PEM works raw and `\n`-escaped; node:crypto only, zero new npm deps | ✓ VERIFIED | `oidc.js:111–119` un-escape for CERT/KEY keyed on raw content pre-trim; parity tests green; package.json dependencies unchanged (@office-kit/xlsx, pg, web-push — all stdlib crypto in oidc.js). |

### Plan-level must_haves (131-01/02/03)

| Truth | Status | Evidence |
|-------|--------|----------|
| Pure buildClientAssertion returns signed PS256 JWT (D-131-8/10/11/12) | ✓ VERIFIED | oidc.js:278–283; two builds differ in jti only; sign failures throw. Suite green. |
| Golden tests byte-exact vs fixtures, green-before-wiring (D-131-13) | ✓ VERIFIED | Segment-pin contract (PSS salt randomization documented as plan deviation, header/payload pinned byte-exact, signature verified under strict PSS). |
| Valid pair boots; every invalid shape boot-throws with prefix | ✓ VERIFIED | oidc-config refusal rows + prefix pin green. |
| `\n`-escaped vs raw PEM boot identically (same SPKI digest, same mode) | ✓ VERIFIED | Parity tests green. |
| SECRET/pkce paths byte-identical to phase 130 | ✓ VERIFIED | GOLDEN + PKCE_GOLDEN byte-pins green in the run. |
| Cert mode appends assertion fields after pkce body shape; pkce/secret bodies byte-frozen (D-131-14/15) | ✓ VERIFIED | CERT_GOLDEN segment-pin (byte-pin.test.mjs:103–122) green; PKCE_GOLDEN untouched. |
| Fresh assertion per exchange — no caching (D-131-16) | ✓ VERIFIED | oidc.js:483–484 builds now/jti inline in exchangeCode; replay row (oidc-sso.test.mjs:495) proves a second login with fresh jti succeeds after a replay is 400ed. |
| Mock IdP verifies PS256 signature, aud/iss/exp, rejects replayed jti with 400 (D-131-28/29) | ✓ VERIFIED | oidc-idp.mjs strict-PSS verify + seenJtis Set (lines 22–70); replay row passed. |
| Cert-mode rejection lands on existing generic error marker (D-131-17) | ✓ VERIFIED | SSO gating matrix row green. |
| getJwks/id_token verification untouched (D-131-34) | ✓ VERIFIED | Mode-agnostic path unchanged; all existing id_token rows green. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| OIDC suites (assertion, byte-pin, config, sso) | `node --test test/oidc-assertion.test.mjs test/oidc-byte-pin.test.mjs test/oidc-config.test.mjs test/oidc-sso.test.mjs` | 112 pass / 0 fail / 0 skip | ✓ PASS |

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| OIDC-03 | ✓ SATISFIED | PS256, x5t#S256 = base64url(SHA-256(DER)), exact tenant aud, per-exchange jti, exp = now+600 — all pinned by goldens + IdP checks. |
| OIDC-09 | ✓ SATISFIED | node:crypto-only builder proven standalone with golden vectors before wiring (commit order: 9a064b7b goldens → 875f2072 dispatch). |
| OIDC-10 | ✓ SATISFIED | `\n`-escape + raw parity tests; boot-time pair validation with named refusals — no lazy failure. |

No orphaned requirements — REQUIREMENTS.md maps exactly OIDC-03/09/10 to Phase 131, all claimed by plans.

### Anti-Patterns Found

None. No TBD/FIXME/TODO/placeholder markers in oidc.js or the four test files; no stubs introduced (grep clean).

### Notes

- ROADMAP.md checkbox for 131-03 and the "Plans: 2/3 executed" line are stale bookkeeping — 131-03 commits (875f2072, c7d57215, 96d38be3) and 131-03-SUMMARY.md exist and all its tests pass. Recommend ticking the checkbox.
- Plan-level deviations documented in SUMMARYs (PSS salt segment-pin, Node 24 asymmetricKeyDetails gate, IdP secret-knob fix) are sound and evidence-backed.

### Human Verification Required

1. **Real-Entra cert-mode SSO login**
   - **Test:** Configure a real Entra app registration cert+key PEM (raw or `\n`-escaped), run a full SSO login.
   - **Expected:** Entra accepts the client assertion and issues tokens; user lands signed-in.
   - **Why human:** Requires a real tenant, credentials and browser login — outside the automated suite.

---
_Goal verification appended by gsd-verifier, 2026-11-30T18:18:31Z_
