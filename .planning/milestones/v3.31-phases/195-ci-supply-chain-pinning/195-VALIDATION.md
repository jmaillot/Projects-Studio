---
phase: "195"
slug: "ci-supply-chain-pinning"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-19"
---

# Phase 195 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` test script (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Quick run command** | `node --test test/ci-action-pinning.test.mjs` |
| **Full suite command** | `npm test`, then `npm run lint && npm run format:check` |
| **Estimated runtime** | ~180s default `npm test`; <5s targeted guard run |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/ci-action-pinning.test.mjs` and `npx prettier --check .github/workflows/*.yml`.
- **After every plan wave:** Run `npm test` (recording the known pre-existing `test/release-identity.test.mjs` CHANGELOG-link failure if unchanged), `npm run lint`, `npm run format:check`.
- **Before `/gsd-verify-work`:** Full suite green except the documented pre-existing `release-identity` failure carve-out; lint and format:check exit 0; archived triage byte-identical.
- **Max feedback latency:** 180 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 195-01-T1 | 195-01 | 1 | CI-01, CI-02 | T-195-01 | Guard test enumerates `.github/workflows/*.yml` and rejects every mutable `uses: owner/action@vN` reference; red-first against pre-fix tree | unit | `node --test test/ci-action-pinning.test.mjs` | ✅ | ✅ green |
| 195-01-T2 | 195-01 | 1 | CI-01 | T-195-01 | All 26 workflow `uses:` lines pinned in place to 40-hex commit SHAs with `# vX.Y.Z` comments; expected-SHA map matches; workflows Prettier/YAML valid | unit + format | `node --test test/ci-action-pinning.test.mjs && npm run format:check` | ✅ | ✅ green |
| 195-01-T3 | 195-01 | 1 | CI-02 | T-195-03 | `195-SEMGREP-CLOSURE.md` records rows 1–26 closed with pinned-SHA evidence; archived v3.30 triage untouched; `v*` tag trigger and `docker-publish` gate unchanged | structural + doc | `git diff --exit-code -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md && node --test test/ci-action-pinning.test.mjs && npm run lint && npm run format:check` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/ci-action-pinning.test.mjs` — covers CI-01 (40-hex SHA + version comment + expected-SHA allowlist), CI-02 (mutable-reference rejection; red-first), and SC4 (`v*` trigger / `docker-publish` gate unchanged).
- [x] `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` — additive closure companion for semgrep accepted-risk rows 1–26 (documentation artifact; archived triage never rewritten).
- [x] No framework install needed — `node:test` is built in; zero new dependencies.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Archived v3.30 triage remains byte-identical | CI-02 | Immutability is a repository-history property, not a runtime behavior | `git diff --exit-code -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` returns 0 (no output) |
| Closure companion cites all 26 rows with pinned-SHA evidence | CI-02 | Documentation completeness is reviewed against the archived triage | Compare rows 1–26 of `semgrep-triage.md` against the 26 rows in `195-SEMGREP-CLOSURE.md`; each row names workflow:line, pinned SHA, version comment, guard test |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-19

## Validation Audit 2026-12-19
| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 2 manual-only |
