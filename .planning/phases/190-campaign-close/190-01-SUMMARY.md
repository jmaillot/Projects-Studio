---
phase: 190-campaign-close
plan: 01
subsystem: planning-artifacts
tags: [v3.30, milestone-audit, disposition-ledger, bookkeeping-reconciliation, campaign-close]
requires: []
provides:
  - "20-row disposition ledger at .planning/v3.30-MILESTONE-AUDIT.md (authoritative campaign index)"
  - "Corrected-severity mapping note in ledger + REQUIREMENTS.md (10 audit-medium + 10 audit-low)"
  - "Truthful REQUIREMENTS.md bookkeeping (MED-05 checked, SEC-07 Complete)"
  - "Truthful ROADMAP.md milestone count (10 medium + 10 low) + Phase 186 checkboxes"
affects: ["190-02 (fills F15 row)", "190-03 (fills F17 row)", "190-05 (finalizes F15/F17 rows)", "190-06 (fills semgrep evidence)", "190-07 (fills traceability/gate/release/tag facts)"]
tech-stack:
  added: []
  patterns: ["disposition-ledger-as-single-source-of-truth", "in-place bookkeeping fix (not annotate-only)", "red-first verify for doc edits"]
key-files:
  created:
    - .planning/v3.30-MILESTONE-AUDIT.md
  modified:
    - .planning/REQUIREMENTS.md
    - .planning/ROADMAP.md
decisions:
  - "Ledger is the single authoritative index: 20 rows in fixed order MED-01..09, LOW-01..09, F15, F17; audit severity recorded per row (MED-08 low, LOW-04 medium, F15 medium, F17 low) with IDs never renumbered"
  - "F15/F17 rows carry honest `open — fix scheduled in 190-02/190-03` status with `pending 190-02/190-03` commit cells — never claimed fixed before their fix plans land"
  - "Bookkeeping fixed in place, not annotation-only: MED-05 checkbox, SEC-07 traceability cell, ROADMAP blurb count and 186 plan checkboxes edited directly"
  - "Campaign close traceability row and Phase 190 ROADMAP entry left untouched (flip only at close, plans 190-07/190-08)"
metrics:
  duration: 4 min
  completed: 2026-12-17
status: complete
actuals:
  tokens: 3042
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 557b7328cfa626236e27bf4897c249ccdffd65b4
plan_head_after: 23de8f18
---

# Phase 190 Plan 01: 20-Row Disposition Ledger + Bookkeeping Reconciliation Summary

**One-liner:** Created the authoritative 20-row v3.30 disposition ledger (18 fixed rows with verified fix commits + named regression tests, F15/F17 honestly open against plans 190-02/190-03) and corrected the stale bookkeeping in REQUIREMENTS.md (MED-05 `[x]`, SEC-07 Complete, mapping note) and ROADMAP.md (10 medium + 10 low, five 186 checkboxes `[x]`) — all red-first verified.

## What Was Built

### Task 1 — `.planning/v3.30-MILESTONE-AUDIT.md` (tracer, commit `780ef8fe`)

Frontmatter (`milestone: v3.30`, `audited: 2026-12-16`, `status: in_progress`, `ledger_rows: 20`), a state note naming which later plan fills each pending section, and the `## Disposition Ledger` with exactly 20 rows in the fixed order MED-01..MED-09, LOW-01..LOW-09, F15, F17. Each of the 18 campaign rows carries its phase, exact fix commit SHA(s), named regression test file + cell names, and status `fixed`. F15 (fingerprint `server.js:wsLeaveMatch.owner-count-toctou`) carries `pending 190-02` / `open — fix scheduled in 190-02`; F17 (`backup-runs-visible-predicate-omitted-on-non-list-readers`) carries `pending 190-03` / `open — fix scheduled in 190-03`. The corrected-severity mapping note states 20 rows = 10 audit-medium + 10 audit-low, MED-08 low, LOW-04 medium, F15 medium, F17 low, IDs not renumbered. Placeholder sections (headings + `_Pending:_` lines): Requirements Traceability, Semgrep Re-sweep Evidence, Integrated Gate, Release & Tag Facts, Publish Record.

### Task 2 — `.planning/REQUIREMENTS.md` (tdd, commit `61f628d9`)

MED-05 checkbox flipped `[ ]` → `[x]` (finding ID, fingerprint, requirement text preserved); SEC-07 traceability row `Not started` → `Complete` (phase column 186 unchanged); bolded `**Ledger mapping note (phase 190, 20 rows = 10 audit-medium + 10 audit-low):**` paragraph added directly after the traceability table (IDs stable/not renumbered, MED-08 audit low, LOW-04 audit medium, F15/F17 in the 190 ledger). Campaign close row and all other rows untouched.

### Task 3 — `.planning/ROADMAP.md` (commit `23de8f18`)

v3.30 milestone blurb corrected `9 medium + 11 low` → `10 medium + 10 low` with a parenthetical naming the audit-severity correction and the ledger path; all five Phase 186 plan checkboxes (186-01..186-05) ticked `[x]` with descriptions intact. Phase 190's entry, plan list (190-01..190-08), success criteria, and phase-list checkbox untouched.

## Red-First Observations (required by plan output)

- **Task 2 (tdd) RED:** before the edit, the verify command failed on all three assertions — `grep -q '- [x] **MED-05**'` (RED: line 26 read `- [ ] **MED-05**`), SEC-07 traceability `Complete` (RED: cell read `Not started`), and the ledger mapping note (RED: absent). After the edits the same command ran GREEN.
- **Task 3 RED:** before the edit, the verify command failed on `10 medium + 10 low` absent, stale `9 medium + 11 low` present, and `186-01-PLAN.md` checkbox unchecked. After the edits the same command ran GREEN.
- Note: the Task 2 grep assertions were re-run with fixed-string matching (`grep -F`) for the `**MED-05**`/`**` patterns — BRE interpretation of unescaped `**` made the literal-pattern variant unreliable, not the file content.

## Verified Commit/Test Citations (measured, not copied)

All 28 distinct fix commit SHAs cited in the ledger resolve via `git rev-parse --verify <sha>^{commit}`: `4f78e024`, `ed34479d`, `fc42e7c6`, `f2477033`, `f8f91ee1`, `0f54a584`, `b89dd1e1`, `fdae9072`, `9301393a`, `dbdd44e4`, `30135c86`, `18ed67ce`, `7d08a210`, `b0c9cd17`, `b1a7d5b7`, `3ee2ca10`, `7fa253b3`, `48d741fc`, `70837cf8`, `a6bd2470`, `1a54d97e`, `3803a050`, `d8e99b98`, `d5eb2687`, `c7a424f5`, `b489ca64`, `2432d7ca`, `278efa17`.

All named regression test cells were grep-verified present in the cited test files (e.g. `Red-MED-01 [T-185-01]`, `Red-MED-02a..d`, `Red-MED-03a/b` in `test/mcp-residual-gates.test.mjs`; `Red-MED-04`, `Red-MED-04b`, `Red-LOW-01/01b`, `Red-LOW-02/02g`, `Red-LOW-03/03b/03c` in `test/doc-put-merge-integrity.test.mjs`; `MED-05a` + `MAJ-01..04` in `test/login-throttle.test.mjs`; `MED-06a/b/c` in `test/bootstrap-stamp.test.mjs`; `MED-07 D-01/D-03/D-02-D-13`, `MED-08 D-05/D-06 pin`, `LOW-05 D-07` + `LOW-05 CR-01`, `LOW-06 D-04`, `LOW-07 D-08/D-09` + `LOW-07 WR-02`, `LOW-08 lease` in `test/push-email-hygiene.test.mjs`; D-05/D-06 in `test/recovery-hash.test.mjs`; `med09` cells in `test/upload-retention.test.mjs`; `low09` cells in `test/time-timer.test.mjs`). `test/webhook-ssrf.test.mjs`, `test/membership.test.mjs`, `test/backup-checksum.test.mjs`, `test/mcp-ops.test.mjs` all exist; F15/F17 cells themselves are created by plans 190-02/190-03 per the plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Verify command grep pattern needed fixed-string matching**
- **Found during:** Task 2 green re-run
- **Issue:** the plan's literal grep pattern `- [x] **MED-05**` fails under BRE because `**` after a character class is interpreted as a repetition operator, returning a false negative on a correct file
- **Fix:** re-ran the identical assertions with `grep -F` (fixed-string) — every assertion then passed; no file content change needed
- **Files modified:** none (verification-command adaptation only)

No other deviations — plan executed as written.

## Known Stubs

None. The five placeholder sections in the audit file (`Requirements Traceability`, `Semgrep Re-sweep Evidence`, `Integrated Gate`, `Release & Tag Facts`, `Publish Record`) are **intentional per-plan scaffolding** — the plan explicitly requires them as `_Pending:_` headings filled by plans 190-02/03/05/06/07, not dropped data. F15/F17 `open` statuses are the plan's designed honest states, finalized by plan 190-05.

## Threat Model Notes

T-190-01/T-190-02 mitigations landed as planned (ledger verified against phase records; REQUIREMENTS/ROADMAP kept in lockstep with grep assertions). T-190-SC: zero package installs, zero dependency changes — supply-chain surface unchanged.

## Next Steps

- Plan 190-02: F15 red-first in-transaction last-owner guards → flip the F15 ledger row.
- Plan 190-03: F17 red-first shared fail-closed backup visibility predicate → flip the F17 ledger row.
- Plans 190-05/06/07: finalize F15/F17 rows, semgrep evidence, integrated gate, release/tag facts, publish record.

## Self-Check: PASSED

- `.planning/v3.30-MILESTONE-AUDIT.md` exists (created, committed `780ef8fe`) — FOUND
- Commit `61f628d9` (REQUIREMENTS) — FOUND in `git log`
- Commit `23de8f18` (ROADMAP) — FOUND in `git log`
- Ledger: 20 rows / 18 `fixed` / exactly 2 open rows (F15→190-02, F17→190-03) — measured via awk
- All 28 cited fix SHAs resolve in git; all named test cells present in cited files
