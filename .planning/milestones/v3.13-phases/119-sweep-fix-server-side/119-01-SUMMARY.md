# Phase 119 — 119-01 SUMMARY

**Completed:** 2026-11-29
**Requirements:** SF-01, SF-02, SF-03, SF-04

## What changed

| File | Change |
|---|---|
| `server.js` | `runBackupSchedulerPass` per-task `catch` is no longer a logWarn-only swallow. It now: (1) `select`s the task's stale `running` row, (2) UPDATEs it to `failed` with the error text + `finished_at`, or INSERTs the honest 8-param `failed` row when the throw preceded the seam's start emit, (3) fires `handleBackupTaskOutcome(task.id, failedRunId, 'failed', msg)`. Both the record step and the notification step carry their own try/catch → logWarn fallback (T-87-04). Error text truncated to 500 chars. Nothing written for filename/sha256/size/duration (nothing was produced) |
| `test/backup-scheduler.test.mjs` | the D-06 overlap test's status assertion widened from `=== 'skipped_overlap'` to `['skipped_overlap','failed'].includes(...)`, plus a `failed` row must carry its `error`. `rows.length === 1` and `trigger === 'scheduled'` unchanged |
| `.planning/WINDOWS.md` | the F1-sweep deviation row annotated CLOSED (original text kept, resolution appended) |
| `.planning/PROJECT.md` | the v3.12 shipped bullet's "next milestone carries…" annotated with the v3.13 closure |
| `.planning/phases/118-…/118-VERIFICATION.md` | the advisory finding gains a `resolution:` line (historical record annotated, not rewritten) |
| `.planning/phases/118-…/118-01-SUMMARY.md` | the park record's Disposition line annotated CLOSED |

No schema change, no migration, no locale key, no client file, no pin shift.

## The two windows the fix has to be honest in

The throw can land on either side of the writer seam's `start` emit:

1. **Before the start emit** (the observed rows=0 window): no row exists for this
   fire, so the catch INSERTs one — `trigger='scheduled'`, `status='failed'`,
   `started_at = created_at = nowMs`, `error=msg`.
2. **After the start emit**: a stale `running` row exists for this task. Marking it
   `failed` (rather than inserting a second row) keeps the one-row-per-fire invariant
   and beats the boot sweep's eventual `interrupted` relabel.

The `task_id = ?` filter is what keeps the manual run safe: manual rows carry
`task_id IS NULL` (`event.taskId ?? null` at the seam), so a scheduled fire that
collides with a manual export can never mark the manual row failed. That is exactly
the race the overlap test exercises.

## Why the email cannot double-fire

`handleBackupTaskOutcome` compare-and-updates `backup_tasks.last_notified_state`
inside the UPDATE, so only a real transition enqueues mail (D-15/D-16). A throw that
escaped the seam AFTER the seam's own `fail` event already notified is therefore
silent here — no second email — while a throw before any seam notification still
reaches the operator. The POL-02 dedup key uses the run id we just wrote, so it is
per-fire honest.

## Consumer safety (SF-04, re-read at execution)

| Consumer | Read | Verdict |
|---|---|---|
| Per-task history card | raw projection `select … from backup_runs`; `RUN_STATUS_KEYS.failed` → `page.backup.statusFailed` (red badge) | ✅ first-class already |
| Unified `?all=1` history | `failed` is in `HISTORY_FILTER_STATUSES` client-side; server projection has no status whitelist | ✅ filterable |
| GFS bucket-at-creation + rotation | `status = 'succeeded'` only (server.js:3794, 4335, 4481, 4523) | ✅ failed rows invisible |
| Retention / prune | `status in ('succeeded','deleted')` (4472) / `status = 'succeeded'` (4488) | ✅ |
| Checksum / upload / restore actions | row fetched by id, gated on `succeeded` | ✅ |
| Boot stale sweep | `running → interrupted` only | ✅ |

## Verification

- `node --test test/backup-scheduler.test.mjs` → **13/13**.
- The D-06 overlap test isolated **×20** (`--test-name-pattern`) → **20/20 green** —
  the ~9% race is dead, not relocated one assertion down.
- `npx eslint server.js test/backup-scheduler.test.mjs` → clean.
- `node scripts/i18n-scan.mjs` → `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead` (no key touched).
- `npm run build` → ok.
- `npm test` → see the commit body for the run log; baseline **2829 / 0** documented
  failures, known transients reported honestly when they appear.
  *(Correction 2026-11-29, at verification: an earlier draft of this line read 2836.
  The committed run — and the suite count after Phase 120's key retirements — is 2829.)*

## Not done (out of scope, by design)

- The `fired` count semantics (`pass.fired`) and `next_run_at` advancement are
  untouched — the fix adds writes on the throw path only.
- The R-16 parks (`backup-routes.test.mjs:48`, `governance.test.mjs:242`,
  `locale-registry-fixture`) are a different family (runner serialization) and stay
  open, as recorded.
