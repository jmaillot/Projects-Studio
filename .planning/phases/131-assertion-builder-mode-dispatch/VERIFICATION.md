# Phase 131 Plan Verification — Assertion Builder & Mode Dispatch

**Verified:** 2026-11-30 (goal-backward, pre-execution)
**Plans checked:** 3 (131-01, 131-02, 131-03)
**Verdict:** **CONCERNS** — 0 blockers, 4 warnings, 2 info. Plans are structurally sound and cover the phase goal; warnings should be fixed before execution but do not invalidate the design.

---

## Requirement Coverage

| Requirement | Plans | Covering tasks | Status |
|-------------|-------|----------------|--------|
| OIDC-03 (private_key_jwt, PS256, x5t#S256, aud, jti/exp) | 01, 02, 03 | 01-T1/T2 (builder, x5t), 02-T1 (boot x5t), 03-T1 (dispatch, CERT_GOLDEN), 03-T3 (e2e) | COVERED |
| OIDC-09 (node:crypto-only builder, golden-proven standalone before wiring) | 01, 03 | 01-T1/T2 (standalone goldens, green on unchanged exchangeCode), 03-T1 (wiring after) | COVERED |
| OIDC-10 (`\n`-escape tolerance + boot-time validation, no lazy failure) | 02, 03 | 02-T1/T2/T3 (validation pipeline, refusal matrix, parity), 03-T3 (e2e cert row) | COVERED |

ROADMAP success criteria 1–4 all trace to tasks: SC1 → 03-T3 cert e2e row; SC2 → 01-T1/T2 goldens committed green before dispatch (03 depends_on 01); SC3 → 02-T1/T2 boot refusal matrix; SC4 → 02-T3 parity tests + zero-install plans + `dependencies.test.mjs` referenced in verification.

## Context Compliance (D-131-*)

- All 34 locked decisions mapped: D-131-1..6 → 02-T1/T2; D-131-7..13 → 01-T1/T2; D-131-14..19 → 03-T1/02-T1; D-131-20..23 → 02-T3; D-131-24/25/26 → 02; D-131-27..30 → 01/03; D-131-31 → 02-T2; D-131-34 → 03-T2 explicitly excludes JWKS path. No contradictions found.
- Deferred ideas correctly excluded: no RS256/x5t code (01-T2 explicitly asserts NO legacy `x5t` header), no flow-cookie hygiene, no dedicated error marker (03-T3 asserts the EXISTING generic marker).
- No scope-reduction language found in any task action.
- Research open questions (A1 aud derivation, A2 clock seam, CERT_GOLDEN location, fixture commands) — each is explicitly resolved in a plan (01-T1 for A1+fixtures, 03-T1 for A2 + byte-pin location). See Warning 3.

## Dependency & Scope

| Plan | Wave | depends_on | Tasks | Files | Estimate | Valid |
|------|------|-----------|-------|-------|----------|-------|
| 131-01 | 1 | [] | 2 | 5 | 66k (med) | Yes |
| 131-02 | 2 | [131-01] | 3 | 2 | 78k (med) | Yes |
| 131-03 | 3 | [131-01, 131-02] | 3 | 4 | 84k (med) | Yes |

Acyclic, no forward references, waves consistent with max(deps)+1. Green-before-wiring sequencing (owner-mandated) is enforced by plan structure: 01 commits goldens green against unchanged `exchangeCode`, 03 (wave 3) is the only plan that touches dispatch. No same-wave pairs, no undeclared temporal coupling.

## Findings

### Warnings

**W1. [nyquist_compliance] Every runnable `<automated>` verify needs a stated failing direction**
- Plans: 01, 02, 03 (all `<automated>` blocks)
- Evidence: no `<fails_when>` sibling exists in any plan (grep: 0 matches across all three). All verifiers are bare `node --test …` commands — they fail loudly on red suites, but the plan never states what output constitutes failure vs. pass, weakening the Nyquist gate.
- Example fix (non-binding): add `<fails_when>` to each automated verify, e.g. "any test file reports `fail 1` / non-zero exit".

**W2. [nyquist_compliance] VALIDATION.md is still the seeded template**
- Plan: phase-level
- Evidence: `131-VALIDATION.md` is `status: draft`, `nyquist_compliant: false`, with placeholder `{command}` / `REQ-{XX}` cells and an empty per-task verification map — despite the research already containing a complete Phase Requirements → Test Map (§Validation Architecture) that could populate it.
- Example fix (non-binding): populate the per-task map and sampling commands from the RESEARCH.md test map, and set the frontmatter during plan finalization so execution sampling is contract-bound.

**W3. [research_resolution] RESEARCH.md Open Questions are resolved in plans but not marked in RESEARCH.md**
- File: 131-RESEARCH.md
- Evidence: `## Open Questions` has no `(RESOLVED)` suffix and questions 1–3 carry no inline RESOLVED marker, yet all three are decided in plan content (A1 → 01-T1 static tenantId aud derivation; A2 + byte-pin location → 03-T1 createOidc clock/jti seam; fixture commands → 01-T1). Downstream re-reads of RESEARCH.md would still see them as open.
- Example fix (non-binding): mark the section `## Open Questions (RESOLVED)` with one-line pointers to the deciding plan/task.

**W4. [verify_command_format] Invalid composite verify command in 131-03 Task 3**
- Plan: 131-03, Task 3
- Evidence: `<automated>node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs test/oidc-assertion.test.mjs test/oidc-config.test.mjs npm test</automated>` — `npm test` appears inside the `node --test` argument list, so node treats `npm` and `test` as test-file globs (not found / wrong semantics) instead of running the full suite.
- Example fix (non-binding): separate with `&&` as 131-02 Task 3 already does correctly (`node --test … && npm test`).

### Info

**I1. [verification_derivation] aud derivation hardcodes the Entra host from tenantId (research A1)**
- Plan: 131-01, Task 1
- Evidence: builder derives aud as `https://login.microsoftonline.com/<tenantId>/oauth2/v2.0/token` rather than from config.issuer. For real Entra tenants this is exactly the required token endpoint; the mock-IdP expectation knob (131-03) makes the test path configurable. Risk is confined to non-Entra issuer bases, which are out of scope. Recorded here so the golden pins this rule explicitly (it does, via 01-T1).

**I2. [task_completeness] 131-01 truths are builder-contract truths, not end-user observable**
- Plan: 131-01
- Evidence: truths like "buildClientAssertion returns a signed PS256 JWT string" are implementation-level — acceptable for a standalone-builder plan whose entire purpose is a code contract; the user-observable outcome lands in 131-03's truths. No action required.

---

## Verdict

**CONCERNS.** The plan set will achieve the phase goal: all three requirements are fully covered, the owner-mandated green-before-wiring sequencing is structurally enforced via wave ordering, all locked D-131 decisions are implemented, no deferred scope leaks in, and dependency/scope budgets are healthy. Fix the four warnings (cheap edits: `<fails_when>` siblings, VALIDATION.md population, RESEARCH.md resolution markers, one broken verify command) before dispatching execution; none require replanning.

**Recommendation:** Return warnings to planner for a light revision pass; no structural replanning needed. After revision, proceed to `/gsd-execute-phase 131`.
