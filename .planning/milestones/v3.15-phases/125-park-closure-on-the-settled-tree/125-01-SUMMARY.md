---
phase: 125-park-closure-on-the-settled-tree
plan: 01
subsystem: docs-evidence
tags: [park-closure, annotate-not-rewrite, coordinate-verification, format-2-transcript]
requires: [PARK-02]
provides: [three name-keyed CLOSED header annotations, 125-01 coordinate transcript (D-125-2 evidence), D-125-1 family coordinates for 125-02]
affects: [125-02 (WINDOWS.md rows + ×3 verdicts build on this transcript and these headers)]
tech-stack:
  added: []
  patterns: [annotate-not-rewrite, name-keying (D-125-3b), record-don't-rewrite (D-125-4), Format 2 transcript]
key-files:
  created:
    - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-01-coordinates.txt
  modified:
    - test/governance.test.mjs
    - test/backup-routes.test.mjs
    - test/locale-registry-fixture.test.mjs
decisions:
  - Evidence-tier placeholder replaced with "see WINDOWS.md" per D-125-3b binding (no verdict text in headers — verdict lands in 125-02 after ×3 evidence)
  - tail-1 verify substitution (equivalent-intent) per the unsatisfiable-verify deviation precedent
metrics:
  duration: ~35 min
  completed: 2026-11-29
status: complete
commits: 3
plan_head_before: 502b9dc6d82ef57d896186f290ef67b3d2272fa6
plan_head_after: afa5b026
actuals:
  tokens: 18000
  tasks: 3
  commits: 3
---

# Phase 125 Plan 01: Coordinate Re-verification + Park Header Closures Summary

**One-liner:** All three R-16 park headers closed docs-only with name-keyed CLOSED (125, PARK-02/03/04) annotations whose every coordinate was grep-confirmed on closing commit 502b9dc6, recorded in a Format-2 transcript that also carries the D-125-4 actuals supersession, green criterion-5 anchors, and the D-125-1 family coordinates for 125-02.

## What Was Done

### Task 1 (tracer) — governance park closed end-to-end (281eb0c7)
- Re-measured every governance coordinate by `grep -n` on closing HEAD 502b9dc6: test :211, member_released :269-270, misattributed members test :282, operatorWsDeleteMatch :9218-9219, db.tx :9284 (region reads confirm :9284-9336 + 200 at :9337), db-adapter sqliteTx :646-658 / pgTx :667-686. **Zero mismatches with the 125-RESEARCH table** — the expected sha drift (54b4e9bf → 502b9dc6) changed nothing.
- Appended the CLOSED (125, PARK-02/03/04) annotation after line 16 (VERDICT tail end) — pure comment append, annotate-not-rewrite.
- Opened `.planning/phases/125-.../notes/125-01-coordinates.txt` in Format 2 house style (sha, prettier 3.10.1, .prettierrc.json byte-identical to b4774cb1, verbatim greps).
- Gates: prettier clean, governance quick run 17/17 fail 0, CLOSED count exactly 1.

### Task 2 — backup-routes + locale-registry-fixture headers (c5b79f82)
- backup-routes: CLOSED annotation appended after line 53 (VERDICT tail), before `import assert` — keyed on "restore upload: …" (:602; :539/:534 demoted to hints), cause re-verified (route :11335, catch :11376-11386, keyed 400/413/500, logWarn :11384), "WINDOWS.md row is authoritative".
- locale-registry-fixture: CLOSED annotation appended after line 15 — keyed on "the i18n scan gate …" (:162; :165 = the assertion line inside), cause i18n-scan.mjs main() :1638, exit contract :1705-1707, deterministic.
- Both greps matched the RESEARCH table exactly. Gates: prettier clean on both, quick park-host run (3 files) 38 tests / fail 0, skip census still 3.

### Task 3 — transcript closed (afa5b026)
- D-125-4 actuals supersession recorded: criterion 4's "2829/0" superseded by **2832/2801/31/0** — record-don't-rewrite, ROADMAP untouched.
- Criterion-5 anchors green on 502b9dc6: `--test-concurrency=2` count 1; skip census 3; `git diff b4774cb1 -- package.json` = version line only; playwright config diff empty.
- D-125-1 family coordinates quoted for 125-02: backup-scheduler D-06 skipped_overlap test :171 (assert :213), restore-overwrite "lock released" :882 — keyed on NAME/content.
- Coverage check: all nine appended coordinate claims backed by quoted `grep -n` output on the closing commit (PATTERNS Pattern 5 verbatim-quote convention).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking verify] `tail -1 | grep -q "fail 0"` unsatisfiable — equivalent-intent substitution**
- **Found during:** Task 1 (tracer verify)
- **Issue:** node:test's spec reporter always ends output with `ℹ duration_ms` — `tail -1` can never match "fail 0" on this tree (measured: `node --test test/governance.test.mjs 2>&1 | tail -1` → duration line). The verify command as written fails on any green run.
- **Fix:** Substituted `node --test … 2>&1 | grep -q "fail 0"` (the fail-count line is present in the summary block and reads exactly `fail 0`). Applied to Task 1, Task 2, and the plan-level verification. Recorded in the transcript's DEVIATION ANNOTATION section.
- **Files modified:** none (verify-side only)
- **Commit:** n/a (gates re-run green under the substituted check)

**2. [A1 wording discretion] Evidence-tier placeholder replaced with "see WINDOWS.md"**
- **Found during:** Task 2 (backup-routes spec text)
- **Issue:** RESEARCH's backup-routes spec carried the placeholder `<Tier-1 ×3 green | documented contention — see WINDOWS.md>`, but the phase direction (D-125-3b binding) is that headers carry NO verdict text — the ×3 verdict lands in 125-02 after the evidence exists.
- **Fix:** Header says `Evidence tier: see WINDOWS.md` in all three annotations (matching governance/locale spec text).
- **Files modified:** test/backup-routes.test.mjs (annotation wording only)
- **Commit:** c5b79f82

## Known Stubs

None. The headers intentionally defer the evidence tier to WINDOWS.md ("see WINDOWS.md") — that is the phase design, not a stub; the WINDOWS closure rows + verdicts land in 125-02.

## Threat Flags

None — no new security surface; the plan's two threats (T-125-01 coordinate integrity, T-125-02 docs-only tampering) were both mitigated as planned (every cite grep-quoted before landing; prettier + quick-run + skip-census gates after each edit).

## Verification Results

- `grep -c "CLOSED (125, PARK-02/03/04)"` → 1 / 1 / 1 across the three test files
- `npx prettier --check` on all three → clean
- Quick park-host run: 38 tests / pass 37 / fail 0 / skipped 1 (pre-existing documented skip, unchanged)
- Task 3 verify (transcript ≥10 grep quotes, actuals line, family coordinates, criterion-5 anchors) → pass
- Commits measured from ledger: 3 (502b9dc6..afa5b026)

## Self-Check: PASSED

- All three header annotations exist (count 1 each) ✓
- Commits 281eb0c7, c5b79f82, afa5b026 exist in git log ✓
- Transcript file exists with sha + verbatim greps ✓
