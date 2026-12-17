---
phase: 183-restore-read-path-containment
fixed_at: 2026-12-15T00:00:00Z
review_path: .planning/phases/183-restore-read-path-containment/183-REVIEW.md
iteration: 1
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase 183: Code Review Fix Report

**Fixed at:** 2026-12-15
**Source review:** .planning/phases/183-restore-read-path-containment/183-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 2 (WR-01, WR-02 — IN-01..03 untouched per scope)
- Fixed: 2
- Skipped: 0

**Verification:** `node --test test/restore-containment.test.mjs` green after each commit — final: 12/12 pass, fail 0, NCALL pin intact at exactly 4 `blobRowShape(` occurrences (reuse of the repair-local alias; no new textual call site). Verification ran in an isolated review-fix worktree (`.claude/worktrees/`), fast-forwarded to `main` at cleanup.

## Fixed Issues

### WR-01: repairFromSnapshot filters flagged rows BEFORE the validator — the "fail-closed on hostile shape" invariant does not hold for flagged rows

**Files modified:** `export/restore.js`, `test/restore-containment.test.mjs`
**Commit:** 93960b7a (`fix(183-01): validate before flag-filter in repairFromSnapshot (WR-01)`)
**Applied fix:** Reordered the D-01 sequence in `repairFromSnapshot`: `snapShapes` is now built as `rows.map(f => blobShape(f)).filter((f, i) => !isFlaggedRow(rows[i]))` — every manifest row passes the validator FIRST, the flag filter runs SECOND, so a flagged row carrying a hostile shape/id throws the validator's keyed refusal (fail-closed) instead of being silently excluded. Pre-fix runtime behavior for well-formed flagged rows is preserved (flagged rows are still excluded from the copy lookup and `snapIds`, so their dest is merely unlinked). No new `blobRowShape(` textual call site — the fix reuses the repair-local alias, keeping the NCALL pin at exactly 4. The test cell "MED-01 (repair)" was extended with two assertions: a structural match on the map-then-filter ordering (`rows.map(f => blobShape(f)).filter(... !isFlaggedRow(rows[i]))`) proving the keyed refusal fires for flagged hostile-shape rows in the repair path, plus an index-order check that the validator consult precedes the first flag check in the slice.

### WR-02: DEPLOY §9 amend misattributes the extraction-path refusal mechanism (F4 closed with a new inaccuracy)

**Files modified:** `docs/DEPLOY.md`
**Commit:** 5884d48a (`docs(183-01): correct §9 refusal-channel attribution (WR-02)`)
**Applied fix:** Replaced the inaccurate clause ("the keyed failure the run row carries for the extraction-path channel is `restoreEntryRejected` (the extraction-completeness coupling refusal class)") with the REVIEW.md proposal verbatim: the keyed failure depends on where the hostile shape bites — a declared row the archive cannot carry (traversal path) refuses at extraction completeness with `restoreArchiveIncomplete` (:2835); an archive that physically carries a traversal-named entry is refused during verification with `restoreEntryRejected` (:443→:1059); extractable shape mismatches refuse at the blob-plan stage with `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`. Import-as-new inherits all three via those stages — no new refusal code was added, and import-as-new never synthesizes `restoreEntryRejected` like the overwrite branch (:2193) does. No code refusal behavior changed. Cross-checked: `grep -rn 'restoreEntryRejected|restoreArchiveIncomplete' docs/` shows only DEPLOY.md §9 references these codes (no error-codes catalogue or wiki mirror doc lists them), so no other doc needed reconciliation.

## Skipped Issues

None — all findings were skipped.

---

_Fixed: 2026-12-15_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
