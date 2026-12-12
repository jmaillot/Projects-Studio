---
phase: "175"
slug: "integrated-gate-re-freeze-release"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: false
created: "2026-12-12"
---

# Phase 175 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Ported from `175-RESEARCH.md` §Validation Architecture (checker warning 4 fix).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` (built-in), Node v24.21.0 |
| **Config file** | none — glob and flags live in `package.json:21` |
| **Quick run command** | `node --test test/qualify-gate-tools.test.mjs` (84 cases, ~4 s) |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Gate command** | `node scripts/qualify/gate.mjs --run --allowance … --candidate … --out … --manifest … --receipt …` |
| **Estimated runtime** | quick ~4 s · full ~576 s (measured 576,282 ms this milestone) |

---

## Sampling Rate

- **After every task commit:** `node --test test/qualify-gate-tools.test.mjs` for any task touching the instrument or evidence parsing; `npx prettier --check <touched files>` for prose/JSON artifacts outside `.planning` (`.planning` is prettier-ignored; `CHANGELOG.md` is not)
- **After every plan wave:** row-judge probe + `node --test test/release-identity.test.mjs` (after the bump, before the gate)
- **Phase gate:** one `gate.mjs --run` (the phase's single measured run — D-01/D-14 forbid retries), then the row judge, then `cmp` on the sealed listings, then the pre-tag check block, then the publish poll
- **Max feedback latency:** the single ~10-minute gate run is the deliverable itself, not a sampling loop (Nyquist 8b advisory; recorded so a slow run is not read as a hang)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 175-01-01 | 01 | 1 | QUAL-01 | T-175-01 | identity surfaces consistent (bump 3.26.3 → 3.27.0) | unit | `node --test test/release-identity.test.mjs` | ✅ | ✅ green |
| 175-01-02 | 01 | 1 | QUAL-01 | T-175-03 | no untracked non-`.planning` tree leakage (`.claude/` ignored) | integration | four `git status --porcelain` probes + `git ls-files --error-unmatch` | ✅ | ✅ green |
| 175-01-03 | 01 | 1 | QUAL-01 | T-175-04 | prediction timestamped before the run; allowance byte-identical to frozen reference | artifact | `diff` vs archived allowance + `wc -l == 1273` + aggregate digest `1bfb3fbc…` | ✅ | ✅ green |
| 175-02-01 | 02 | 2 | QUAL-01 | T-175-05/06/07 | row schema 14 fields; D-06 claimed only if EMPTY; skip multiset reconciled (`ok: true, +2/−1`) | integration | `node scripts/qualify/gate.mjs --run …` + row judge | ✅ | ✅ green |
| 175-02-02 | 02 | 2 | QUAL-01 | T-175-06 | observed == predicted quadruple (3648/3614/0/34); sealed tree byte-identical (`cmp` silent) | integration | row judge + `cmp` + 1,273-line listings | ✅ | ✅ green |
| 175-03-01 | 03 | 3 | QUAL-01 | T-175-05 | seal records complete; REQUIREMENTS untouched (D-18) | artifact | MILESTONES/STATE/ROADMAP content greps + candidate SHA | ✅ | ✅ green (note 1) |
| 175-03-02 | 03 | 3 | QUAL-01 | T-175-08/09 | tag `v3.27.0` on measured candidate's `.planning`-only descendant, annotated, pushed | integration | ancestor + empty non-`.planning` diff + `git tag -v` checks + `ls-remote` | ✅ | ✅ green |
| 175-03-03 | 03 | 3 | QUAL-01 | T-175-10/11 | publish conclusion recorded verbatim from `gh`; version/tag in sync | integration | `gh run view … --json jobs` (`docker-publish` conclusion) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `175-PREDICTION.md` — D-12 prediction artifact, timestamped before the run (plan 01 task 3)
- [ ] `evidence/skip-allowance.txt` — byte-identical copy-forward of the frozen +2/−1 allowance (sha `2e72f23a…`, 3 `±` lines); must exist before `--run` or the instrument exits 2
- [ ] `evidence/sealed-evidence.sha256` — pre-run listing (1,273 lines)
- [ ] `evidence/sealed-evidence.post.sha256` — post-run listing
- [ ] `evidence/175-EVIDENCE-MANIFEST.jsonl` + `evidence/gate-raw/<candidate>/` — created by the instrument
- No framework install needed — `node:test` is built in

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | All phase behaviors have automated verification | — |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [ ] Feedback latency < 175s — **excepted**: the single ~10-min gate run is the deliverable (Nyquist 8b advisory recorded)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated (set by validate-phase §6)

---

## Validation Audit 2026-12-12

**Scope:** adversarial audit of the Per-Task Verification Map (sealed milestone — no test generation; each row audited by re-running its cited judge/instrument command **read-only** against the append-only evidence; gate NEVER re-run).

| Task | Classification | Re-run command result |
|------|----------------|----------------------|
| 175-01-01 | COVERED | Four-surface judge → `{pkg,lockRoot,lockEmpty,changelog} all "3.27.0"`; `node --test test/release-identity.test.mjs` 2/2 pass; pin greps (`'3.27.0'`, `v3.27.0 closes`) present |
| 175-01-02 | COVERED | `.claude/` in `.gitignore`; `git status --porcelain` (full, non-`.planning`, `.planning/milestones/`) all empty; 175-RESEARCH.md tracked |
| 175-01-03 | COVERED | `diff` of `±` lines vs archived 170 allowance empty; pre listing 1,273 lines, aggregate `1bfb3fbc…`; prediction has `Status: PREDICTED` + 3648 |
| 175-02-01 | COVERED | Row judge → exactly 1 gate row at candidate `da66fe9e…`, `GATE_ROW_OK 3648 3614 0 34 7b68e6aa`; exitCode 0, allGreen, D-06 EMPTY, allowance +2/−1, refrozen match, 8 rawDigests, hygiene all `exit 0`; 4+4 raw captures; 175-GATE.md rendered |
| 175-02-02 | COVERED | `predicted == observed: yes` in 175-PREDICTION.md; `cmp` pre/post sealed listings silent at 1,273 lines |
| 175-03-01 | COVERED (note 1) | MILESTONES/STATE/ROADMAP greps all pass (v3.27 entry, `predicted == observed`, digest `7b68e6aa…`, `1bfb3fbc…`, 1,273, candidate SHA, baseline line 3648/3614/0/34, `[x] Phase 175`) |
| 175-03-02 | COVERED | `v3.27.0` annotated (`cat-file -t` → tag), ancestor of candidate `da66fe9e…` with empty non-`.planning` diff; tagged `package.json` = 3.27.0; `ls-remote` carries `refs/tags/v3.27.0`; RELEASE.md has `## Pre-tag checks` |
| 175-03-03 | COVERED | RELEASE.md `## Publish confirmation` with `docker-publish`, run id, conclusion; MILESTONES carries verdict; `git rev-list origin/main..HEAD` empty; tag commit ancestor of HEAD |

**Note 1 (WARNING):** the 175-03-01 verify's `REQUIREMENTS.md unchanged` assertion no longer holds at HEAD — `.planning/REQUIREMENTS.md` differs from the candidate by the QUAL-01 checkbox flip (commit `e55addb5` "docs(phase-175): complete phase execution", 14:21, after the 13:11 verification). This is the **documented `/gsd-complete-milestone` handoff**, not a phase-175 violation: plan 03 task 1 explicitly states the flip "is written by `/gsd-complete-milestone`, not this phase", and the phase-time run recorded `TASK1_VERIFY_OK` with REQUIREMENTS unchanged. Post-phase, authorized, append-friendly — no escalation.

**Result:** 8/8 COVERED · 0 PARTIAL · 0 MISSING · `nyquist_compliant: true` (feedback-latency exception unchanged). No gaps eligible for test generation (post-seal byte freeze). No instrument re-run performed.
