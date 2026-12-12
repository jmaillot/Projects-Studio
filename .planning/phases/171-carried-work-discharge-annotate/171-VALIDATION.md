---
phase: "171"
slug: "carried-work-discharge-annotate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-10"
---

# Phase 171 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (native test runner), Playwright-style e2e scripts |
| **Config file** | package.json scripts (`npm test`, `npm run e2e:wiki`) |
| **Quick run command** | `node --test test/release-identity.test.mjs test/wiki-phase-gate.test.mjs` (the `npm test` script hard-codes `test/*.test.mjs`, so `npm test -- <files>` cannot narrow the suite) |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds (full suite); ~10 s for the two targeted gates |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/release-identity.test.mjs test/wiki-phase-gate.test.mjs` (never `npm test -- <files>` — the script's own `test/*.test.mjs` glob already claims the run, so extra args add cases instead of narrowing)
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 171-01-01 | 01 | 1 | PROC-01 | — | N/A (docs) | doc+measurement | `grep -c "release tag" AGENTS.md` + full suite | ✅ | ✅ green (VERIFICATION T1: 3-region AGENTS.md diff, rules 2-5 byte-identical; `test/release-identity.test.mjs` green — 50/50 combined run 2026-12-12) |
| 171-01-02 | 01 | 1 | PROC-02 | — | N/A (records) | measurement | `npx eslint .` (exit 0) + `git log --oneline --grep eslint` | ✅ | ✅ green (closure record :50 attests exit 0 at `a5c3b0aa…` pre-edit; trace `36afd1a6` accepted→repaired→current present) |
| 171-01-03 | 01 | 1 | PROC-03 | — | N/A (adjudication) | doc+pointer | `grep -n switcherTarget src/core/wiki-site.js test/wiki-i18n.test.mjs` | ✅ | ✅ green (`switcherTarget` live at `src/core/wiki-site.js:76`; pinned by `test/wiki-i18n.test.mjs:14,36+` + `test/wiki-phase-gate.test.mjs:35,220-221`) |
| 171-01-04 | 01 | 1 | ADM-01 | — | N/A (evidence walk) | doc+pointer | `npm test` green + door-map pointer spot-checks | ✅ | ✅ green (behavioral: `test/domain-admission.test.mjs` + `test/domain-admission-sso.test.mjs`, 50 cases; seed line 3 `status: implemented (verified v3.27)` confirmed 2026-12-12) |
| 171-01-05 | 01 | 1 | PROC-01 | — | Zero product bytes moved | measurement | `git diff main --stat -- server.js src/ export/ mcp.js` (empty) | ✅ | ✅ green (re-run 2026-12-12: `git diff --stat v3.26.1..v3.26.2 -- server.js src export mcp.js` empty; i18n pins 634/96/64 + verb triple green, 30/30) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- Existing infrastructure covers all phase requirements. This phase writes records and annotations only; the release-identity gate (`test/release-identity.test.mjs`) and the wiki-i18n pin (`test/wiki-i18n.test.mjs`) already exist and enforce the two code-adjacent invariants.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Release tag publish triggers docker-publish | PROC-01 | Requires `git push origin v*` and GitHub Actions run | After the phase's tag push, select the TAG run explicitly — `gh run list --limit 10 --json headBranch,conclusion,jobs`, take the entry whose `headBranch` is the tag name — and confirm its `docker-publish` job succeeded. `--limit 1` can return the `main`-push run for the same commit, whose conclusion says nothing about publishing |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated (Nyquist audit 2026-12-12)

---

## Validation Audit 2026-12-12

Audit of the Per-Task Verification Map against the existing suite, cross-referencing every requirement (PROC-01..03, ADM-01) and every task verify block. Sealed-milestone audit — no test files generated, read-only targeted runs only.

| Task | Requirement | Classification | Evidence (cited test/verify) | Gap Action |
|------|-------------|----------------|------------------------------|------------|
| 171-01-01 | PROC-01 | COVERED | `test/release-identity.test.mjs` (four-surface + link-sweep gate, green); VERIFICATION.md T1 (AGENTS.md 3-region diff, rules 2-5 byte-identical) | none |
| 171-01-02 | PROC-02 | COVERED | Closure record `## Measurement log` (:17) + attestation (:50) — eslint exit 0 at `a5c3b0aa…` pre-edit; trace table `36afd1a6` present; no automated test needed (records-only deliverable) | none |
| 171-01-03 | PROC-03 | COVERED | `test/wiki-i18n.test.mjs` (import :14, switcherTarget cases :36+) + `test/wiki-phase-gate.test.mjs` (import :35, assertions :220-221) — deleting the export breaks both suites; live re-verified | none |
| 171-01-04 | ADM-01 | COVERED | `test/domain-admission.test.mjs` + `test/domain-admission-sso.test.mjs` (50 behavioral cases per plan interfaces); seed line 3 discharge status confirmed live; VERIFICATION.md T6 | none |
| 171-01-05 | PROC-01 (zero bytes) | COVERED | `test/i18n-shell.test.mjs` + `test/i18n-toast.test.mjs` (634/96/64 pins + verb triple, green); targeted `git diff --stat v3.26.1..v3.26.2 -- server.js src export mcp.js` empty (re-run 2026-12-12) | none |

**Result:** 5/5 tasks COVERED, 0 PARTIAL, 0 MISSING, 0 ESCALATED. Targeted read-only runs on the sealed tree: `node --test test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` → 30 pass / 0 fail; `node --test test/release-identity.test.mjs test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/email-outbox.test.mjs` → 50 pass / 0 fail. `nyquist_compliant: true`.

**Note (post-seal drift):** `test/release-identity.test.mjs`'s forced literal has since moved to `'3.27.0'` (Phase 175 milestone close, sealed v3.27.0) but retains the appended `v3.26.2 carries the Phase 171 carried-work discharge …` clause — the Phase 171 attestation remains carried and the gate is green on the sealed tree. The docker-publish conclusion (run `48659835433`, success) is a manual-only verification already recorded in the closure record :116-118 and the Manual-Only table above.
