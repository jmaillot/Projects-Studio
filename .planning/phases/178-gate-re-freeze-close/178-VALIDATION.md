---
phase: "178"
slug: "gate-re-freeze-close"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-13"
---

# Phase 178 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (built-in, Node 24), `--test-concurrency=2 --test-timeout=120000` |
| **Config file** | none — the runner is the `test` script in `package.json:21` |
| **Quick run command** | `node --test test/release-identity.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~1 s quick / ~576 s full (full suite runs exactly ONCE, inside the gate) |

---

## Sampling Rate

- **After every task commit:** Run the task's own `<automated>` verify
- **After every plan wave:** Run `node --test test/release-identity.test.mjs` (fast identity gate)
- **Before `/gsd-verify-work`:** Full suite must be green (the gate run itself is the once-per-close full suite)
- **Max feedback latency:** ~5 s (quick command)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 178-01-xx | 01 | 1 | QUAL-04 (SC1) | T-178-01 | tag placed only on measured tree; instrument refuses unnamed skip deltas | integration (instrument) | `node scripts/qualify/gate.mjs --run …` + manifest-row assertion (`exitCode===0 && allGreen && d06Attestation==="EMPTY" && quadruple == predicted`) | ✅ instrument exists; row assertions authored in plan | ⬜ pending |
| 178-01-xx | 01 | 1 | QUAL-04 (SC1) | — | prediction predates the run (authoredAt < observedAt) | smoke | `git log --diff-filter=A --format=%ct -- 178-PREDECLARATION.md` < manifest-row mtime | ✅ pattern proven in 176 | ⬜ pending |
| 178-02-xx | 02 | 1 | QUAL-04 (SC2) | — | 5 version surfaces agree at 3.28.0 (incl. `test/release-identity.test.mjs:36` literal) | unit | `node --test test/release-identity.test.mjs` | ✅ exists (literal edited in same commit) | ⬜ pending |
| 178-02-xx | 02 | 1 | QUAL-04 (SC2) | — | baseline rewritten in exactly 3 places (STATE.md, 178-GATE.md re-frozen line, ROADMAP row) | smoke | `grep -qF '3654 tests / 3620 pass / 0 fail / 34 skipped'` per surface (use OBSERVED figures, not assumed) | ❌ W0 — assertion authored in 178-02 | ⬜ pending |
| 178-03-xx | 03 | 1 | QUAL-04 (SC3) | T-178-02 | pre-tag chain (diff-empty vs candidate, tag unused, push-before-tag); verdict recorded verbatim | smoke | pre-tag chain + `gh run view <id> --json jobs` conclusion `success` | ✅ precedent 175-03 | ⬜ pending |
| 178-0x-xx | — | 1 | QUAL-04 (SC4) | — | audit-open structurally empty | smoke | grep/count over named ledgers + 177 disposition resolution | ❌ W0 — pending SC4 scope decision (Open Question 1) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Manifest-row assertion for the gate task (175-02 `<verify>` node snippet is the template — change expected quadruple + digest)
- [ ] `178-PREDECLARATION.md` — the prediction file itself (SC1 artifact)
- [ ] `evidence/skip-allowance.txt` — three ± lines + a 178-pointed header
- [ ] `178-GATE.md` receipt — **rendered by the instrument** via `--receipt`, not hand-written
- [ ] `v3.28-CLOSURE-RECORD.md` — D-23
- [ ] SC4 verification block (pending owner decision on Open Question 1)
- No framework install needed.

*Existing infrastructure covers the framework itself.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| docker-publish run conclusion | QUAL-04 (SC3) | CI result lives outside the repo | `gh run list --repo jmaillot/Projects-Studio --limit 1` → record verbatim |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < ~5 s (per-task)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
