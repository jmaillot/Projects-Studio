---
phase: "171"
slug: "carried-work-discharge-annotate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 171-01-01 | 01 | 1 | PROC-01 | — | N/A (docs) | doc+measurement | `grep -c "release tag" AGENTS.md` + full suite | ✅ | ⬜ pending |
| 171-01-02 | 01 | 1 | PROC-02 | — | N/A (records) | measurement | `npx eslint .` (exit 0) + `git log --oneline --grep eslint` | ✅ | ⬜ pending |
| 171-01-03 | 01 | 1 | PROC-03 | — | N/A (adjudication) | doc+pointer | `grep -n switcherTarget src/core/wiki-site.js test/wiki-i18n.test.mjs` | ✅ | ⬜ pending |
| 171-01-04 | 01 | 1 | ADM-01 | — | N/A (evidence walk) | doc+pointer | `npm test` green + door-map pointer spot-checks | ✅ | ⬜ pending |
| 171-01-05 | 01 | 1 | PROC-01 | — | Zero product bytes moved | measurement | `git diff main --stat -- server.js src/ export/ mcp.js` (empty) | ✅ | ⬜ pending |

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

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
