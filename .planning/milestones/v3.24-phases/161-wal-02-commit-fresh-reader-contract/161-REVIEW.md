---
phase: 161-wal-02-commit-fresh-reader-contract
reviewed: 2026-12-07T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - db-adapter.mjs
  - test/wal-visibility-trace.test.mjs
  - test/release-identity.test.mjs
  - eslint.config.js
  - CHANGELOG.md
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
status: issues_found
---

# Phase 161: Code Review Report

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Phase 161 hardens the SQLite tx commit boundary in `db-adapter.mjs`, adds a pg
engine-parameterized branch to the WAL trace harness, and syncs release
identity to 3.22.2. The commit-boundary design is sound in its main paths:
commit success is verified via `sqlite.isTransaction` (confirmed to exist on
the runtime Node v24.21.0), ambiguous completion fails closed without a
rollback, and body-failure rollback stays wrapped so it cannot mask the
original error. Frozen constraints verified: the four connect-time pragmas
(db-adapter.mjs:1054-1057) are byte-identical to baseline (untouched in the
diff); `run`/`get`/`all` changes/error semantics unchanged; no broad tx
wrapping introduced; the `GSD_WAL_TRACE === '1' ? test : test.skip` gate
appears exactly once (wal-visibility-trace.test.mjs:96). ESLint passes clean
on all reviewed files.

One genuine defect: the commit-failure path attempts rollback twice,
contradicting the change's own documented "exactly once per failure mode"
contract. Remaining findings are harness-level robustness notes.

## Warnings

### WR-01: Rollback attempted twice on commit failure — contradicts the documented "exactly once per failure mode" contract

**File:** `db-adapter.mjs:662-689`
**Issue:** When `sqlite.exec('commit')` throws, the inner catch performs a
rollback and rethrows `commitErr`. The outer `catch (err)` then checks
`if (!committed)` — `committed` is still `false` (it is only set after the
commit block succeeds) — so it rolls back a second time. On the common
failure mode (commit threw while the tx is still active, e.g. SQLITE_BUSY),
the inner rollback succeeds and the outer rollback throws
"cannot rollback - no transaction is active", producing a spurious
`[db] sqlite tx rollback failed` **error**-level log on every commit failure.
This violates the change's own sealed comment: "rollback is attempted exactly
once per failure mode" (db-adapter.mjs:650-652). The double attempt is caught
so no crash results, but the failure-mode telemetry lies: operators see two
errors where one rollback succeeded.

**Fix:** Track rollback explicitly so each failure mode rolls back at most once:

```js
let committed = false;
let rolledBack = false;
try {
  const out = await fn();
  try {
    sqlite.exec('commit');
  } catch (commitErr) {
    logLine('error', `[db] sqlite tx commit failed (code=${commitErr.code ?? 'NOSQLSTATE'}): ${commitErr.message}`);
    try {
      sqlite.exec('rollback');
      rolledBack = true;
    } catch (rbErr) { /* log as today */ }
    throw commitErr;
  }
  committed = true;
  // ... ambiguous-completion check unchanged (committed=true skips outer rollback)
} catch (err) {
  if (!committed && !rolledBack) {
    try { sqlite.exec('rollback'); } catch (rbErr) { /* log as today */ }
  }
  throw err;
}
```

## Info

### IN-01: Unrecoverable open-transaction state after failed rollback is logged but not escalated

**File:** `db-adapter.mjs:664-668, 686-688`
**Issue:** If rollback itself fails after a failed commit, the connection
keeps an open transaction; every subsequently queued tx in the
`sqliteTxTail` chain then fails at `begin immediate` forever. This is
fail-closed (good), but the two error logs give no indication that the
process is now permanently degraded — there is no "adapter requires restart"
signal, and `pgTx` has no analogous ambiguity handling (unchanged this phase,
pre-existing).

**Fix:** Consider a one-time log escalation (or health flag) when
rollback-after-failed-commit fails, stating the adapter cannot accept further
transactions on this connection.

### IN-02: Held-reader `stdin.write('go\n')` can throw EPIPE if the child died between READY and the write

**File:** `test/wal-visibility-trace.test.mjs:671`
**Issue:** The parent checks `heldChild.exitCode === null` in the wait loop
(line 674) but not immediately before `heldChild.stdin.write('go\n')`. If the
child exits in that window, the write emits an `'error'` event on `stdin`
with no listener — an uncaught exception in the gated harness run. Low
likelihood, diagnostic-only surface.

**Fix:** Attach `heldChild.stdin.on('error', () => {})` after spawn, or
re-check `exitCode === null` before writing.

### IN-03: pg facet expectations (0→0→1 held sequence, `markerCount === 0`) silently mislabel on a reused disposable database

**File:** `test/wal-visibility-trace.test.mjs:365-390, 704-705`
**Issue:** `pgFacetExpectations()` hardcodes `baseline: 0` and
`freshReaderMarkerCount: 0`, valid only for a pristine `backup_runs` table.
The pg branch targets one DSN for all N runs; if the disposable database is
reused without truncation, previous runs' `skipped_overlap` rows make
`baseline > 0` (heldSnapshot facet reports `drifted`) and any leftover
marker row makes `rollbackControlClean` false — degrading facet verdicts
without any real visibility defect. The fresh-visibility bar itself is safe
(`count >= writerConfirmed` is the lenient direction), so outcomes are not
falsely reported as `reproduced`.

**Fix:** Either document/truncate the disposable database per invocation, or
compare deltas (baseline-relative sequence and marker count relative to
pre-step-B baseline).

### IN-04: Redundant duplicate assertion in verdict-parity Test 5

**File:** `test/wal-visibility-trace.test.mjs:830`
**Issue:** `assert.equal(classifyTraceRecord(complete, 'pg'), 'normal')`
repeats the assertion at line 823 verbatim. The comment ("identity complete
survives re-check") suggests it guards against stateful mutation in the
classifier, but the function is pure — the check adds nothing.

**Fix:** Drop the duplicate or, if mutation-guard intent matters, assert the
classifier is side-effect-free differently (e.g. deep-equal the record after
classification).

## Constraint compliance (frozen)

- **Pragmas byte-identical (D-03 freeze):** PASS — `pragma journal_mode/wal`,
  `foreign_keys`, `busy_timeout`, `synchronous` untouched (db-adapter.mjs:1054-1057).
- **run/get/all changes/error semantics preserved:** PASS — facade branches
  and `{ changes }` synthesis unchanged.
- **No broad tx wrapping:** PASS — only `sqliteTx` internals changed;
  intentional in-transaction callers (`syncTaskFts` via scope) untouched.
- **Env gate exactly once:** PASS — line 96, single occurrence.
- **`sqlite.isTransaction` availability:** PASS — verified live on Node
  v24.21.0 (`false` outside tx, `true` inside, `false` after rollback).
- **Release identity 3.22.2:** PASS — package.json, package-lock root and
  `packages[""]`, CHANGELOG first heading, and the test pin all agree.

---

_Reviewed: 2026-12-07_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
