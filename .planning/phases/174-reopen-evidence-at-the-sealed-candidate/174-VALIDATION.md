---
phase: "174"
slug: "reopen-evidence-at-the-sealed-candidate"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-12"
---

# Phase 174 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in) — project baseline `npm test` is `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` |
| **Config file** | none (harness is the CLI) |
| **Quick run command** | `git status --porcelain .planning/milestones/` (archive-untouched — must be empty) |
| **Full suite command** | `npm test` (only if the **fix route** lands a new regression case; otherwise not run in 174 — it belongs to Phase 175's gate) |
| **Estimated runtime** | ~5 seconds (quick); full suite per baseline if the fix route fires |

---

## Sampling Rate

- **After every task commit:** Run `git status --porcelain .planning/milestones/` (must stay empty) + the phase-local ledger audit (once `hunt.jsonl` exists)
- **After every plan wave:** Full manifest integrity check — intent count = outcome count = budget count; no retry markers; unique `(cohort, slot)`
- **Before `/gsd-verify-work`:** Both dispositions written; `git status .planning/milestones/` empty; `GSD_QUALIFY_EVIDENCE_ROOT` set on every recorded invocation; no product/test-byte diff
- **Max feedback latency:** ~10 seconds (quick checks)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 174-01-01 | 01 | 1 | QUAL-02 | — | Predeclaration timestamped before first launch | artifact/assertion | `test -f 174-PREDECLARATION.md` + manifest order inspection | ❌ W0 | ⬜ pending |
| 174-0x-0x | 0x | 1 | QUAL-02 | — | Every slot recorded; no retry markers; no dup `(cohort,slot)`; no dropped column | assertion over `hunt.jsonl` | `node -e '…parse hunt.jsonl; assert(no retry); assert(unique (cohort,slot)); assert(all columns)'` | ❌ W0 | ⬜ pending |
| 174-0x-0x | 0x | 2 | QUAL-02 | — | Exactly one verdict, valid honest-outcome enum | artifact | grep disposition doc for exactly one `Verdict:` line | ❌ W0 | ⬜ pending |
| 174-0x-0x | 0x | 2 | QUAL-02 | — | Trigger §5 preserved verbatim (negative route) / named regression case (fix route) | textual identity | `diff` quoted block against `162-DISPOSITION.md:79-85` (identical) | ❌ W0 | ⬜ pending |
| 174-0x-0x | 0x | 2 | QUAL-03 | — | D89-01 record cites 2026-12-10 decision + `faad086c…` + no attempt | textual | `grep -F 'faad086c' 174-D89-01-DISPOSITION.md && grep -F 'reopen NOT authorized' …` | ❌ W0 | ⬜ pending |
| 174-0x-0x | 0x | 3 | SC-5 | — | Archive untouched; no `--allow-archive-write` | git-status + grep | `git status --porcelain .planning/milestones/` empty AND `! grep -rn allow-archive-write <plan+evidence>` | ✅ command exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `174-PREDECLARATION.md` — timestamped budget + admissibility (Task 1, before any launch)
- [ ] `174-OWNER-AUTH.md` — owner authorization record (Task 1, blocking-human)
- [ ] `174-PREFLIGHT.md` — env inventory + pre-run `git status` snapshot
- [ ] `evidence/hunt.jsonl` + optional `diagnostics/audit.mjs` (phase-local audit under `diagnostics/`, never `test/`) — covers QUAL-02 slot recording
- [ ] `174-FLK03-DISPOSITION.md` — covers QUAL-02 verdict
- [ ] `174-D89-01-DISPOSITION.md` — covers QUAL-03

*Phase 174 is evidence-only (zero byte movement): the "tests" are assertion-shell checks that the evidence discipline held, not product unit tests.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| FLK-03 verdict outcome | QUAL-02 | Inherently a coin-flip — the plan must accept either honest outcome; the process is automated, the outcome is evidence | Confirm the disposition states exactly one verdict and which of the two honest outcomes it is |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < ~10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
