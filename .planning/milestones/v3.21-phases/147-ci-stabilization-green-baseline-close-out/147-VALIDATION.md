---
phase: "147"
slug: "ci-stabilization-green-baseline-close-out"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-05"
---

# Phase 147 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Native `node:test` on Node 24, configured by `package.json` scripts |
| **Config file** | `package.json` (test scripts; no dedicated runner config) |
| **Quick run command** | `node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs` (and the scheduler selector for the second surface) |
| **Full suite command** | `npm test` (undisturbed close-out gate at default `--test-concurrency=2`) |
| **Estimated runtime** | Targeted case ~0.7–4 s; ×20 proofs minutes; full suite per baseline |

---

## Sampling Rate

- **After every task commit:** Run the targeted case (exact `--test-name-pattern` selector) plus its sibling/file
- **After both fixes land (diagnostics removed):** Each stabilized test ×20 serially (40 outcomes recorded) + joint two-file sanity check at concurrency=2
- **Before `/gsd-verify-work`:** Full `npm test` once undisturbed on final code — ≥3368 tests, 0 fail, ≤32 skips with no hidden skip/reclassification, 0 cancelled/todo; capture footer and npm exit
- **Max feedback latency:** targeted case seconds; full gate only at close-out

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 147-01-01 | 01 | 1 | CI-01 | T-147-01, T-147-02 | Correlate fixture ownership without recording secrets | trace | PATCH selector under finite reproduction budget; clean post-trace source diff | ✅ | ✅ green |
| 147-01-02 | 01 | 1 | CI-01 | T-147-03 | Guard order and budget remain intact | integration | `node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs`; sibling `^PATCH throttle-before-gate:` and complete file | ✅ | ✅ green |
| 147-02-01 | 02 | 1 | CI-01 | T-147-04, T-147-05 | Attribute selection and history writes | trace | `node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs`; clean post-trace source diff | ✅ | ✅ green |
| 147-02-02 | 02 | 1 | CI-01 | T-147-04, T-147-06 | Deterministic manual overlap and bounded cleanup | integration | manual-overlap selector plus `node --test test/backup-scheduler.test.mjs` | ✅ | ✅ green |
| 147-03-01 | 03 | 2 | CI-01, HYG-01 | T-147-08 | Consistent candidate version | contract | `node --test test/release-identity.test.mjs` | ✅ | ✅ green |
| 147-03-02 | 03 | 2 | CI-01 | T-147-07 | Correct cases on one merged candidate | repeat + integration | exact selectors ×20 each, serial; both complete files together at concurrency=2 | ✅ | ✅ green |
| 147-03-03 | 03 | 2 | HYG-01 | T-147-09 | Green gates and historical debt records preserved | gates + doc review | `npm run lint`; `npx prettier --check .`; `git diff` of PROJECT/MILESTONES | ✅ | ✅ green |
| 147-04-01 | 04 | 3 | CI-01, HYG-01 | T-147-10 | Undisturbed green baseline | integrated gate | `npm test` (footer captured), candidate diff and post-documentation format check | ✅ | ✅ green |
| 147-04-02 | 04 | 3 | CI-01 | T-147-11 | Authorized exact-SHA publication | checkpoint | `git ls-remote origin refs/heads/main 'refs/tags/v*'` plus explicit owner decision | ✅ | ✅ green |
| 147-04-03 | 04 | 3 | CI-01, HYG-01 | T-147-12 | Exact-SHA independent CI, smoke, and publish | remote gate | `gh run list --repo jmaillot/Projects-Studio --workflow ci.yml --commit "$final_sha"`; individual jobs and smoke log | ✅ | ✅ green |

*Status: ✅ green · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] Throwaway instrumentation for the PATCH-ladder trace — added and removed (commit 1ffae853 evidence-only; residue grep 0 matches)
- [x] Throwaway instrumentation for the backup-scheduler overlap trace — added and removed (commit 878f5ee6 evidence-only; diff clean)

*Existing infrastructure covers all phase requirements. The Wave 0 trace prerequisites are implemented as the first tracer tasks in the two isolated Wave 1 plans; neither fix starts before its own trace and diagnostic cleanup.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Historical text preservation in discharge annotations | HYG-01 | Doc review, not a runtime test | Review `git diff` of PROJECT.md/MILESTONES.md — originals intact, discharge notes appended |

*All runtime behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency: targeted cases seconds; full gate only at close-out
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-05 — validate-phase audit at close-out: every automated command re-checked against live state (release-identity 2/2 green; PROJECT/MILESTONES diff vs cc6deb05 = append-only +7/-1 with originals intact; ls-remote main d0cf1eb1 + tag f11d1f12→v3.21.5; tag CI run 47521561058 completed/success 5/5 jobs; UAT rows 13/13 pass incl. close-out footer 3371/0/32). No gaps; nyquist_compliant: true.
