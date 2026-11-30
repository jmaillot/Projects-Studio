---
phase: 125-park-closure-on-the-settled-tree
plan: 02
subsystem: test-infrastructure
tags: [park-closure, windows-ledger, contention-flakes, documented-closure]
requires: [125-01 (name keys + coordinate re-verification)]
provides: [three WINDOWS.md closure rows (PARK-04), criterion-5 immutability proof (PARK-05), documented-closure verdicts (PARK-03)]
affects: []
tech-stack:
  added: []
  patterns: [F1-shape deviation-table closure rows, owner-directed documented closure]
key-files:
  created:
    - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-02-closeout.txt
  modified:
    - .planning/WINDOWS.md
    - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-02-tier1-run4.txt
    - .planning/REQUIREMENTS.md
    - .planning/STATE.md
decisions:
  - Owner-directed documented closure at the second checkpoint: all three parks closed as "documented, cause identified, unfixed" — no further suite runs
  - The two burst transcripts (run1 18e47a38, run4 bd542015) adopted as the contention evidence
  - Park records closed, not rewritten; WINDOWS frontmatter counters untouched
metrics:
  duration: one session
  completed: 2026-11-30
status: complete
plan_head_before: ff09d49f
plan_head_after: (see commits below)
commits: (see commits below)
---

# Phase 125 Plan 02: Park Closure on the Settled Tree — Evidence Window & WINDOWS Rows Summary

**All three parks closed as "documented, cause identified, unfixed" per the owner's binding second-checkpoint decision — the attempted Tier-1 ×3 window stopped twice on two DIFFERENT singleton victims (workspace-logo D-09/A4 on 18e47a38; backup-ftp-client T10 on bd542015), which is the parks' documented cause (full-suite load contention on varying victims, no deterministic path) demonstrating itself; three F1-shape closure rows landed name-keyed in WINDOWS.md with the D-125-2-verified causes, and all criterion-5 runner-immutability anchors are green.**

## Deviations from Plan

### Terminal deviation (D-125-1-terminal, owner-directed — second checkpoint)

**Owner decision (binding, supersedes the blocked STATE):** close all three parks as
"documented, cause identified, unfixed" NOW — criterion 2's other honest outcome path. No further
suite runs.

- **Evidence (the two burst transcripts):**
  - Run 1 (sha 18e47a38): `test/workspace-logo.test.mjs:251` D-09/A4 orphan red — fourth-party
    singleton, transcript notes/125-02-tier1-run1.txt.
  - Run 4 (run 1 of the restarted window, sha bd542015): `test/backup-ftp-client.test.mjs:636/657`
    T10 forced-426 fresh-channel red (actual 1 fresh data channel, expected 2), transcript
    notes/125-02-tier1-run4.txt, STATE blocker recorded ff09d49f.
- **Classification (same-session probes, neither reproduced):** workspace-logo isolated 13/13 ×3
  green + contention pairings green; backup-ftp-client isolated 17/17 ×2 green + contention pairing
  (backup-ftp-wiring + workspace-logo) 57/57 green. Neither appeared in 124's formal green gate.
- **Pattern:** full-suite load contention on a varying victim — the parks' documented cause
  (121's code-path reads: no deterministic path) demonstrated itself across two consecutive window
  stops on two different singleton tests.
- **The ×3 Tier-1 window:** ATTEMPTED, documented as unachievable-by-this-evidence (2 stops / 2
  distinct victims). Per criterion 2 the parks still close honestly with the cause named.

### Auto-fixed / equivalent-intent substitutions (all recorded in notes/125-02-closeout.txt)

**1. [Deviation] Task 2 verify — run-sha substitution**
- **Issue:** the plan greps `$(git rev-parse HEAD)`, but HEAD moved by docs-only commits
  (8032a9c1, ff09d49f) after the runs.
- **Fix:** substituted the recorded run sha (bd542015…); zero code drift verified
  (`git diff bd542015 ff09d49f --stat` = planning docs only). Task 2 verify PASSES on the
  documented-closure branch, verbatim otherwise.
- **Commit:** within the terminal bookkeeping append (see commits).

**2. [Deviation] Plan's pkg-diff grep matches diff headers on any non-empty diff**
- **Issue:** `git diff b4774cb1 -- package.json | grep -E '^[+-]' | grep -v '"version"'` matches the
  diff's own `--- a/` / `+++ b/` header lines — can never pass.
- **Fix:** diff-body-only check (headers excluded). The body is exactly
  `-  "version": "3.12.0"` / `+  "version": "3.13.0"`. Same equivalent-intent category as 125-01's
  `tail -1` substitution (recorded precedent).
- **Commit:** proof recorded in notes/125-02-closeout.txt.

**3. [Deviation] Task 1 verify unsatisfiable on a red run**
- **Issue:** `grep -q "fail 0"` can never match a failed run.
- **Fix:** not forced green — its `fails_when` branch ("non-family red halts the phase per
  D-125-1") is the branch taken, recorded in the run1 transcript.
- **Commit:** n/a (already recorded in 18e47a38-era transcript).

**4. [Deviation] Path substitution** — plan's `notes/` refers to the phase-notes dir
(.planning/phases/125-park-closure-on-the-settled-tree/notes/), as in run1/run4.

## What Landed

- **Task 2 (verify, documented path): PASS.** Terminal outcome bookkeeping appended (append-only)
  to notes/125-02-tier1-run4.txt: the verdict "closed as documented, cause identified, unfixed"
  naming each park's D-125-2-verified cause — backup-routes = keyed honest catch
  server.js:11376-11386 (logWarn :11384, keyed 500 :11385); governance = purge+audit one db.tx
  server.js:9284-9336, rollback pinned at db-adapter :646-686; locale-registry = deterministic
  i18n-scan main() :1638, exit contract :1705-1707.
- **Task 3 (WINDOWS rows): 3 rows appended immediately after line 206** (the F1 row's column
  shape), name-keyed (the name keys landed in 125-01's headers), line as hint (602 / 211 / 162),
  each carrying: the D-125-2-verified cause cites, the evidence tier (attempted Tier-1 ×3 window —
  2 stops on 2 distinct singleton victims; isolated + contention probes green ×3 each), the verdict
  "closed as documented, cause identified, unfixed", and the clause "Park record closed, not
  rewritten." Frontmatter counters untouched; diff = 3 appended lines only.
- **Criterion-5 immutability proof (all green, quoted verbatim in notes/125-02-closeout.txt):**
  - `grep -c -- '--test-concurrency=2' package.json` = **1**
  - `git diff b4774cb1 -- package.json` = **version line only** (3.12.0 → 3.13.0)
  - `git diff --stat b4774cb1 -- e2e/playwright.config.mjs` = **empty** (byte-identical)
  - `grep -rn '\.skip(' test/ | wc -l` = **3**; `git diff b4774cb1 -- test/ | grep -c '\.skip('` = **0**
  - pins still read **data-a 634 / data-v 95 / data-r 64** (i18n-shell :349-351)
- **STATE:** blocker cleared with the resolution note; **REQUIREMENTS:** PARK-03/04/05 marked
  complete.

## Known Stubs

None. No code changed in this plan; the parks close as documented-and-unfixed, which is the
criterion-2 honest outcome, not a stub.

## Self-Check: PASSED

- notes/125-02-closeout.txt exists (found).
- WINDOWS.md carries exactly 3 "CLOSED 2026-11-29 by 125" rows + the "Park record closed, not
  rewritten" clause (found); counters untouched (verified).
- Commits (see below) exist in git log (found).
