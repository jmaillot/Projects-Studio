# Phase 132 — Plan Verification (goal-backward, pre-execution)

**Verified:** 2026-11-30
**Plans checked:** 3 (132-01, 132-02, 132-03)
**Verdict: CONCERNS** — 1 blocker, 1 warning, 2 info. Coverage and wiring are sound; the blocker is Nyquist mechanical (missing `<fails_when>`), fixable without restructuring.

---

## Coverage Summary

| Requirement | Plans | Tasks | Status |
|-------------|-------|-------|--------|
| OIDC-08 (PKCE S256 all modes, fresh per attempt) | 02 | 02-T1 (secret tracer), 02-T2 (pkce/cert + freshness helper) | COVERED |
| OIDC-11 (consume-once, restart mid-login, limitation documented) | 01, 03 | 01-T1 (checkpoint A1), 01-T2 (TTL row), 01-T3 (log+doc), 03-T1 (replay+IdP knob), 03-T2 (true restart) | COVERED |

## Success Criteria (ROADMAP SC1–SC4)

| SC | Evidence | Status |
|----|----------|--------|
| SC1 fresh S256 verifier in all 3 modes, IdP-verified | 132-02 mode rows (D-132-6/7 full depth: verifier regex, challenge recompute, S256 literal, freshness helper) | COVERED |
| SC2 consume-once every exit | 03-T1 replay row (no new token POST + cookie cleared, D-132-2/8) + 01-T2 TTL-expiry row (D-132-9) + IdP code-reuse 400 (D-132-3) | COVERED — "aborted login" arm covered indirectly only (see INFO-1) |
| SC3 restart mid-login → clean sso=error, limitation documented | 03-T2 TRUE restart row via `startServer({dataDir})` reboot (no simulated map-clear) + 01-T3 boot log + DEPLOY.md note (D-132-4a/b) | COVERED |
| SC4 mode matrix incl. S256-literal and aud byte assertions | 132-02 cert row aud segment-2 decode; pkce/secret rows byte-assert `redirect_uri` per pinned ruling A3 | COVERED |

## Decision compliance (D-132-1…10)

All ten decisions have implementing tasks; none contradicted. Scope reductions: none found —
"A2 pinned ruling" (S256 on authorize query, not token POST body) and "A3 pinned ruling"
(aud is cert-row-only) are flagged in plan actions as rulings with rationale, matching
RESEARCH.md Assumptions Log. A1 resolved via `checkpoint:decision` at the head of 132-01 as
expected. Deferred ideas: none listed; none implemented.

## Dependency graph

132-01 (wave 1, deps []) → 132-02 (wave 2, deps [01]) → 132-03 (wave 3, deps [01,02]). Acyclic, no forward refs, waves consistent. No same-wave pairs → Dim 3b N/A. Cross-plan data contract (02 lays `rejectCodeReuse`/`authorizeQueries` infrastructure, 03 consumes it) declared via depends_on + SUMMARY handoff — compatible.

## Scope sanity

| Plan | Tasks | Files | Wave | Estimate | Status |
|------|-------|-------|------|----------|--------|
| 01 | 3 | 3 | 1 | 60k tok (confidence: low) | Valid |
| 02 | 2 | 2 | 2 | 75k tok (confidence: low) | Valid |
| 03 | 2 | 1 | 3 | 60k tok (confidence: low) | Valid |

All within budget; tracer+TDD structure is correct. `confidence: low` on all three — no completed-phase actuals yet; figures are not calibrated, treat as indicative only.

## Dimension-by-dimension

- D1 Requirement coverage: PASS (see table; both roadmap reqs claimed in frontmatter `requirements`)
- D2 Task completeness: PASS structurally (all auto/tracer tasks have files/action/verify/done; checkpoint has decision/options/resume-signal)
- D3 Dependencies: PASS
- D4 Key links: PASS (clock env↔header↔skew; authorize capture↔challenge recompute; tokenBodies snapshot↔freshness; replay↔no-POST; restart↔new srv.base)
- D5 Scope: PASS
- D6 must_haves derivation: PASS (truths are observable behaviors, not install details)
- D7 Context compliance: PASS (10/10 decisions implemented; nothing from Deferred; discretion areas handled and their rulings stated inline)
- D7b Scope reduction: PASS (no v1/simplified/stub language; A2/A3 flagged as rulings, not silent reductions)
- D7c Tier compliance: PASS (seam + boot log in server.js per Responsibility Map; knob purely test-side; no auth logic in untrusted tier)
- D8 Nyquist: **FAIL** — see BLOCKER-1 and WARNING-1
- D9 Data contracts: PASS
- D10 AGENTS.md: PASS (no new packages; existing harness reused; no forbidden patterns)
- D11 Research resolution: PASS (open questions A1→checkpoint, A2/A3→pinned rulings in actions, A4→DEPLOY.md named, freshness/secondary-assertion discretion answered in plan actions)
- D12 Pattern compliance: PASS (analog files named in every task: internal-route precedents server.js:6715-6790, 131 cert-row template, seenJtis knob shape, segment-pin discipline)
- Verify format sanity: PASS (no `^`-anchor greps, no `2>/dev/null || echo` feeding comparisons; target files verified to exist incl. `test/oidc-assertion.test.mjs`)
- Verify path resolvability: PASS (all referenced files exist in-repo)

---

## Findings

### Blockers

**B-1. [nyquist_8f] Every runnable `<automated>` verify has a `<fails_when>` sibling naming what output constitutes failure**
- Plans: 132-01 (T2, T3), 132-02 (T1, T2), 132-03 (T1, T2) — all six `<automated>` blocks
- Evidence: none of the `<automated>` elements carries a `<fails_when>`; e.g. 132-01-T2 `<automated>node --test test/oidc-sso.test.mjs</automated>` has no sibling stating that a non-zero exit / failing row is the failure signal. Nyquist validation is enabled for this phase, so this is a gate, not a style note. (The `checkpoint:decision` task is exempt.)
- Example fix (non-binding): add `<fails_when>` to each, e.g. "fails when the test run exits non-zero or any existing row regresses".

### Warnings

**W-1. [nyquist_validation_gate] VALIDATION.md is a usable contract, not a stale template**
- File: 132-VALIDATION.md
- Evidence: still the seeded template — `{pytest 7.x / jest …}` placeholders, empty Per-Task Verification Map (`132-01-01 | REQ-{XX}` placeholder row), `status: draft`, `nyquist_compliant: false`, Approval `pending`. The research already contains everything needed (test map, commands `node --test test/oidc-sso.test.mjs`, `npm test`, ~132 s runtime) — the planner did not transfer it.
- Example fix (non-binding): fill the Test Infrastructure table from RESEARCH.md §Validation Architecture and the Per-Task Verification Map from the six verify blocks (incl. fails_when from B-1), then set status per the validate-phase lifecycle.

### Advisories (info)

**I-1. [verification_derivation] SC2's "aborted login" arm is proven indirectly only**
- Plans: 132-03
- Evidence: SC2 lists "a replayed callback, a second exchange, or an aborted login". The plan covers replay + second-exchange (IdP knob) explicitly; the aborted-login arm has no dedicated row — which is exactly what D-132-3's discretion ruling permits ("no dedicated aborted-login … rows"). No revision required; noted so the phase verifier does not count the arm as missing.

**I-2. [task_completeness] Plan 01-T3's doc-note verify is pass-by-default risk**
- Plan: 132-01, task 3
- Evidence: `grep -c "in-memory" docs/DEPLOY.md` succeeds if the word appears anywhere in the file (including pre-existing prose), and the count is not asserted to be ≥1 tied to the new note's phrasing.
- Example fix (non-binding): pin a phrase unique to the new note (e.g. `grep -c "single-process" docs/DEPLOY.md` with the note's wording) or assert count ≥ 1 on that phrase.

---

### Structured Issues

```yaml
issues:
  - dimension: nyquist_compliance
    severity: blocker
    required_property: "Every runnable <automated> verify has a <fails_when> sibling naming the failure output"
    description: "All six <automated> blocks across 132-01 (T2,T3), 132-02 (T1,T2), 132-03 (T1,T2) lack <fails_when>; Nyquist validation is enabled"
    fix_hint: "e.g. <fails_when>node --test exits non-zero or any pre-existing row fails</fails_when>"
  - dimension: nyquist_compliance
    severity: warning
    required_property: "VALIDATION.md is filled from research, not a stale seeded template"
    description: "Placeholders ({pytest…}, REQ-{XX}), empty per-task map, status: draft, nyquist_compliant: false despite RESEARCH.md carrying the full test map and commands"
    fix_hint: "Fill Test Infrastructure + Per-Task Verification Map from RESEARCH.md §Validation Architecture; set status/nyquist_compliant per lifecycle"
  - dimension: verification_derivation
    severity: info
    required_property: "SC2 arms are traceable to proof rows"
    description: "Aborted-login arm covered indirectly (replay row + IdP knob) per D-132-3 discretion ruling — acceptable, note for phase verifier"
  - dimension: task_completeness
    severity: info
    required_property: "Doc-note verify cannot pass vacuously"
    description: "grep -c 'in-memory' docs/DEPLOY.md can pass via pre-existing prose; no count/phrase pin on the new note"
    fix_hint: "grep for a phrase unique to the new note"
```

### Recommendation

1 blocker + 1 warning require a mechanical revision (add `<fails_when>` to the six verify blocks; fill VALIDATION.md). No restructuring needed — coverage, wiring, dependencies, and all ten locked decisions are sound. Returning to planner with feedback; re-verification should be fast.
