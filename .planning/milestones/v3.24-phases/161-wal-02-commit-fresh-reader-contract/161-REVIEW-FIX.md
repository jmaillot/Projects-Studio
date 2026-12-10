---
phase: 161-wal-02-commit-fresh-reader-contract
fixed_at: 2026-12-07T00:00:00Z
review_path: .planning/phases/161-wal-02-commit-fresh-reader-contract/161-REVIEW.md
iteration: 1
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase 161: Code Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** .planning/phases/161-wal-02-commit-fresh-reader-contract/161-REVIEW.md
**Iteration:** 1
**Fix scope:** critical_warning (Info findings IN-01..IN-04 remain open)

**Summary:**
- Findings in scope: 1
- Fixed: 1
- Skipped: 0

## Fixed Issues

### WR-01: Rollback attempted twice on commit failure — contradicts the documented "exactly once per failure mode" contract

**Files modified:** `db-adapter.mjs`
**Commit:** d4f7b835 (`fix(161): WR-01 track rolledBack so commit failure rolls back exactly once`)
**Applied fix:** Added a `rolledBack` flag in `sqliteTx` (db-adapter.mjs:658). The inner commit-failure catch sets `rolledBack = true` after a successful rollback (line 667); the outer catch's rollback guard is now `if (!committed && !rolledBack)` (line 685). Minimal change — 3 insertions, 1 deletion. Failure-mode semantics preserved exactly:

- Commit failure with successful inner rollback → outer catch no longer re-rolls-back (no more spurious "no transaction is active" error log).
- Commit failure where the inner rollback itself failed → `rolledBack` stays false; the outer catch still attempts rollback and logs its failure (same as before).
- Body failure → unchanged path (`committed=false`, `rolledBack=false` → one rollback).
- Ambiguous-completion fail-closed path unchanged: `committed=true` skips the outer rollback, and the ambiguous path can only be entered after a successful commit (never via the rollback flag).
- Original commit error still propagates unmasked (`throw commitErr`).

## Skipped Issues

None — the only in-scope finding (WR-01) was fixed. IN-01 through IN-04 are out of scope (`fix_scope: critical_warning`) and remain open.

## Constraint compliance (phase contract, verified post-fix)

- **Four connect-time pragmas byte-identical (D-03 freeze):** PASS — `diff` of all `pragma ` lines between pre-fix and post-fix files is empty (now at db-adapter.mjs:1056-1059, shifted 2 lines by the fix; content unchanged).
- **run/get/all semantics unchanged, no broad tx wrapping:** PASS — fix confined to `sqliteTx` internals; no facade or wrapping changes.
- **Fail-closed ambiguous-completion path preserved:** PASS — unchanged code, verified by re-read.
- **Original commit error never masked:** PASS — `throw commitErr` unchanged.
- **Comment contract alignment:** the sealed comment "rollback is attempted exactly once per failure mode" (db-adapter.mjs:651) now matches behavior.

## Verification

- **Where verification ran:** in the isolated worktree (`.claude/worktrees/rf-161-3128729-1796675850`, with `node_modules` symlinked from the main checkout). All commits were then fast-forwarded to `main`; the worktree was removed after verification.
- **Tier 1 (re-read):** fix present at db-adapter.mjs:658/667/685, surrounding code intact.
- **Tier 2 (syntax):** `node --check db-adapter.mjs` — OK.
- **Tier 3 (tests, targeted — not the full npm suite):**
  - `node --test test/wal-visibility-trace.test.mjs` (default gate): 6 tests, 5 pass, 1 named skip, fail 0, exit 0 — matches contract.
  - `GSD_WAL_TRACE=1 node --test test/wal-visibility-trace.test.mjs` (gated harness): 6/6 pass, exit 0; 20/20 runs outcome=normal.
  - `node --test test/db-adapter.test.mjs`: 34 tests, 33 pass, 1 skip, fail 0.

**Status note:** WR-01's fix is a logic-flow change (failure-mode flag). Syntax and all targeted tests pass; flagged for the orchestrator's digest re-verification (db-adapter.mjs digest is now intentionally stale, as expected).

---

_Fixed: 2026-12-07_
_Fixer: the agent (gsd-code-fixer, executed inline — subagent depth limit prevented dispatch)_
_Iteration: 1_
