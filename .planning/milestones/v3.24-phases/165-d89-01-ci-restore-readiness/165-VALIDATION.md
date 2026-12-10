---
phase: "165"
slug: "d89-01-ci-restore-readiness"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-08"
---

# Phase 165 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (Node v24.21.0 built-in runner) |
| **Config file** | none — CLI flags (`--test-concurrency=2 --test-timeout=120000`) |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | restore file ~60–120 s; full suite ~several minutes (whole-suite shape is itself the variable under test) |

---

## Sampling Rate

- **After every task commit:** Run quick command (restore seam file + any new unit tests for the 165 driver/classifier)
- **After every plan wave:** Run full suite (`npm test`) — the whole-suite shape on the local machine is the proximate red reproducer
- **Before `/gsd-verify-work`:** Full suite green locally AND the CI proof workflow recorded 20/20 first-attempt
- **Max feedback latency:** ~300 s locally; CI dispatch results are wave-boundary checks, not per-task

---

## Per-Task Verification Map

Reconciled against the four PLAN.md files (commit `aa52536e` + the revision that followed). Task IDs are `{plan}-{task}`; wave is the plan's `wave` frontmatter value.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 165-01-01 | 01 | 1 | ENV-01 | T-165-01, T-165-04 | observer inert-by-gate; zero product bytes | tracer (one real local slot) | `node …/diagnostics/driver.mjs reseal-manifest && … watch --slot D89-TRACER-01 && … audit capture --require-join --require-classified && … audit anchor` | ❌ W0 | ⬜ pending |
| 165-01-02 | 01 | 1 | ENV-01 | T-165-03 | controls fail their own gates, spawn-free | unit + controls | `node …/driver.mjs selftest classify && node --test …/diagnostics/driver.test.mjs && node …/driver.mjs controls && node …/driver.mjs audit contract` | ❌ W0 | ⬜ pending |
| 165-01-03 | 01 | 1 | ENV-01 | T-165-01, T-165-03 | budget declared once, unextendable | preflight + anchor seal | `node …/driver.mjs audit preflight && … audit budget --require-declaration … && … audit contract && … audit anchor` | ❌ W0 | ⬜ pending |
| 165-02-01 | 02 | 2 | ENV-01 | T-165-05, T-165-07 | ordinary `build` job stays uninstrumented | CI job + disclosure | `node …/driver.mjs audit ci --require-build-uninstrumented && npx prettier --check .github/workflows/ci.yml` (+ `capture ci` exit-2 outside CI) | ❌ W0 | ⬜ pending |
| 165-02-02 | 02 | 2 | ENV-01 | T-165-06, T-165-08, T-165-09 | proof matrix inert + observer-free | workflow contract | `node …/driver.mjs audit ci --require-proof-workflow-inert --require-proof-observer-free && npx prettier --check .github/workflows/d89-proof.yml` (+ `capture --proof` exit-2 with `GSD_165_TRACE=1`) | ❌ W0 | ⬜ pending |
| 165-02-03 | 02 | 2 | ENV-01 | T-165-07, T-165-21, T-165-22 | no DSN, no local row presented as CI | campaign (bounded) | `node …/driver.mjs audit budget --require-declaration && node …/driver.mjs audit capture --require-join --require-classified` (+ `qualify --stage red --require-venue ci-dispatch` **or** one `budget-exhausted` row) | ❌ W0 | ⬜ pending |
| 165-03-01 | 03 | 3 | ENV-01 | T-165-10, T-165-11 | sealed note is manifest line 1; SC1 basis mechanical | seal + audit | `node …/driver.mjs seal-diagnosis && node …/driver.mjs audit diagnosis … --require-mechanism-verdict --budget-check --require-full-bundle` | ✅ | ⬜ pending |
| 165-03-02 | 03 | 3 | ENV-01 | T-165-11, T-165-12 | contract preserved; no allowlist widening | correction (diagnosis-gated) | `node …/driver.mjs audit diagnosis … --require-full-bundle && … audit contract && … audit ci --require-build-uninstrumented` (+ the allowlist-deviation-before-provisioning jq gate) | ✅ | ⬜ pending |
| 165-03-03 | 03 | 3 | ENV-01 | T-165-13, T-165-14, T-165-15, T-165-24 | matched pair, arm-capped, no WAL, no DSN | A/B demonstration | `npx prettier --check .github/workflows/d89-ab.yml && node …/driver.mjs audit ab --require-matched-pair … --require-ab-observer-free` (+ arm/product/exclusion jq gates) | ❌ W0 | ⬜ pending |
| 165-04-01 | 04 | 4 | ENV-01 | — | engine budget + load shape confirmed before spend | **checkpoint:decision (blocking)** — no `<automated>` by design; outcome recorded as `engine-scope-decision` | n/a (human gate; recorded in the ledger) | ✅ | ⬜ pending |
| 165-04-02 | 04 | 4 | ENV-01 | T-165-17 | DSN env-only, never printed or persisted | preflight + seal + PG contrast | `node …/driver.mjs audit diagnosis --require-gated && … audit contract && … audit anchor && … seal-candidate` (+ contrast-row and DSN grep jq gates) | ❌ W0 | ⬜ pending |
| 165-04-03 | 04 | 4 | ENV-01 | T-165-16, T-165-18, T-165-19, T-165-20 | single candidateSha, observer-free, evidence-only retirement | proof batch + seal | `node …/driver.mjs qualify --stage proof && … qualify --stage guards && … audit proof --require-first-attempt … && … seal-proof` | ❌ W0 | ⬜ pending |
| 165-04-04 | 04 | 4 | ENV-01 | T-165-23 | release bump never a proof variable; post-candidate delta restricted | release sequencing | `jq` proof-seal + `release-sequencing` row checks, version parity across `package.json`/`package-lock.json`, annotated tag at HEAD, `git diff --name-only <candidateSha>..HEAD -- . ':(exclude).planning'` = the version pair | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/{driver.mjs,d89-preload.mjs,capacity.mjs,manifest.json}` — the 165 rig, built in 165-01 Tasks 1–3 (tracer, classifier fixtures/controls, sealed preflight)
- [ ] `diagnostics/driver.test.mjs` — classifier fixtures incl. the archived 47635835842 payload and the two widened `:716`/`:757` predicates
- [ ] `.github/workflows/d89-proof.yml` — dispatch-only 20-slot proof matrix (165-02 Task 2); inert on push/PR/tag
- [ ] `.github/workflows/d89-ab.yml` — dispatch-only, observer-free A/B venue (165-03 Task 3); lint-free by construction, declared by `gate-prerequisite` + `allowlist-deviation` rows

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Engine budget + "representative CI load" shape (165-04 Task 1) | ENV-01 | A cost/scope decision the owner must take before ~3 h of runner minutes is spent; it is a `checkpoint:decision` with `gate="blocking"`, not a test | Select `twenty-plus-contrast` / `twenty-per-engine` / `sqlite-only` and confirm the full-suite whole-suite shape; the outcome is recorded as an `engine-scope-decision` row |
| Matched A/B on real-runner provisioning (if causal) | ENV-01 | Requires GitHub Actions runner conditions; local tmpfs ≠ runner ext4 | Dispatch the `d89-ab.yml` arms (before/after) and read `audit ab`; an inconclusive baseline is a recorded non-pass |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 300 s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
