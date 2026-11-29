# Sweep-Fix Research: `failed` row in the sweep fire-loop catch (server.js:4141-4148)

**Milestone:** v3.13 "Sweep Fix & Picker Design"
**Researched:** 2026-11-29
**Mode:** Feasibility / implementation-shape (single carried backlog item)
**Overall confidence:** HIGH (every claim read directly from source; line anchors below)

## Executive Summary

The fix is small, zero-migration, and zero-locale-change. The `failed` status is **already first-class** in the `backup_runs` status CHECK on both engines (server.js:905 SQLite SCHEMA, server.js:1120 SQLite rebuild, db-adapter.mjs:479 Postgres variant), already rendered by both client surfaces (`RUN_STATUS_KEYS.failed` → `page.backup.statusFailed`, present in all 5 locales), and already an accepted value in the unified-history filter. No DDL, no locale keys, no pin shifts (635/94/64/86 untouched).

The one genuine design decision: a throw can land **before** the writer-seam `start` emit (the observed rows=0 case) but a throw-after-start would leave a stale `running` row — so the catch should UPDATE-then-INSERT (mark any `running` row for this task `failed`; if none, insert a fresh `failed` row). The parked test at :197 becomes deterministic-green under the fix, but its sibling assertion at **:198 must be widened** (`skipped_overlap` → `skipped_overlap` OR `failed`) or it will simply move the flake one line down. Risk surface is clean: retention/prune/GFS/checksum logic only ever reads `status='succeeded'` rows; no row-triggered notification watchers exist (emails fire from the writer seam only, which the catch does not route through — documented decision point).

## Q1 — Catch-block anatomy & row-shape contract

**The catch (server.js:4146-4148):** `logWarn(\`backup scheduler: task ${task.id}: ${err?.message || err}\`)` — server log only, zero DB writes. The `skipped_overlap` inserts happen only at :4126-4129 (restore-lock path, carries `error='restore_in_progress'`) and :4141-4144 (backupRunInProgress keyed-refusal path, no error column). A throw between them → no row of any kind → D-06 violated.

**Happy-path row shape:** the writer seam (server.js:3770-3835) inserts a `running` row at export start (:3772-3775) and updates to `succeeded`/`upload_failed`/`failed` (:3776-3833) with finished_at/duration_ms/size_bytes/sha256/filename/error. That lifecycle is owned by `runExport` (export/backup.js:728-737: synchronous `claimRun` → keyed refusal → `emitRunEvent start`). A throw that reaches the sweep catch is therefore one that escaped the seam-managed lifecycle — pre-claim or between claim and the `start` emit, or a throw in the sweep's own surrounding statements (`nextRunAt` at :4106, the `next_run_at` UPDATE at :4117, `restoreLockHeld()` at :4125). Both the 118 A/B evidence and this read agree: rows=0 means the throw preceded any history write.

**Fields honestly populated on the throw path** — copy the 8-param `skipped_overlap` template at :4126-4129:

| Field | Value | Rationale |
|---|---|---|
| `id` | `uid()` | PK precedent |
| `task_id` | `task.id` | scope attribution |
| `scope` | `task.scope` (raw stored JSON — same as :4128/:4143) | verbatim precedent |
| `trigger` | `'scheduled'` | CHECK enum :904 |
| `status` | `'failed'` | already in the CHECK (:905) — **no new enum value, no migration** |
| `error` | `String(err?.message \|\| err).slice(0, 500)` | honest reason; truncate (logWarn precedent :4094; error column is free text) |
| `started_at` / `created_at` | `nowMs` | same-instant precedent of :4126-4129 (the fire never started — one timestamp is honest) |

Do **not** set filename/sha256/size/duration — nothing was produced. A D-V4-style snapshot rule (row fields only carry observed truth) is satisfied.

## Q2 — Parked test re-enablement

- **:197** `assert.equal(rows.length, 1, 'exactly one row for the refused fire')` — under the fix, the race case produces exactly 1 `failed` row instead of 0 → **deterministically green**.
- **:198** `assert.equal(rows[0].status, 'skipped_overlap', ...)` — **must change**, else the ~9% race relocates here (`'failed' !== 'skipped_overlap'`). Widen to:
  `assert.ok(['skipped_overlap', 'failed'].includes(rows[0].status), 'refusal or honest failure recorded — never silent (D-06)')` with a comment: "the throw path now records an honest failed row (v3.13 sweep fix); both outcomes satisfy D-06".
  Optionally add: `if (rows[0].status === 'failed') assert.ok(rows[0].error, 'failed row carries the error')`.
- **:199** `trigger === 'scheduled'` — unchanged, both paths set it.
- **Park bookkeeping to close:** `.planning/WINDOWS.md:206` (F1-sweep entry), `.planning/PROJECT.md:23` (carried item), `.planning/phases/118-test-stability-polish/118-VERIFICATION.md` advisory (historical — annotate, don't rewrite), `118-01-SUMMARY.md:61` park record (annotate). The R-16 parks (backup-routes.test.mjs:48, governance, locale-registry-fixture) are a different family (runner serialization) — **untouched**.
- **Flake family:** closes. No other test asserts on this path; the restore-lock test at :439-475 is fully deterministic (lock planted directly) and unaffected.

## Q3 — Consumer impact

| Consumer | Where | Reads what | Safe with a `failed` row? |
|---|---|---|---|
| Per-task history card | src/pages/backup.js:138-146 | `RUN_STATUS_KEYS.failed → page.backup.statusFailed` | ✅ first-class label, red badge at :213 |
| Unified run history | backup.js:173 `HISTORY_FILTER_STATUSES` includes `'failed'`; server projection server.js:10676/10698 | status verbatim + `error` field | ✅ already filterable; error text renders via esc() |
| History endpoint | server.js:10676, 10698 | raw projection, no status whitelist | ✅ |
| GFS bucket-at-creation + rotation | server.js:3794, 4288, 4434, 4441 | `status='succeeded'` only | ✅ failed rows invisible |
| Retention/prune | server.js:4425, 4476, 4504 | `status in ('succeeded','deleted')` | ✅ |
| Checksum / upload / restore actions | server.js:10966, 11096, 11230, 11376, 11537… | row fetched by id on user action | ✅ no status assumption that a failed row breaks (restore/upload gate on succeeded) |
| Boot stale sweep | server.js:4156-4159 | `running → interrupted` only | ✅ |
| **Email notifications** | server.js:3809/3822/3832 (`handleBackupTaskOutcome`) | invoked **only from the writer seam**, never from row inserts | ⚠️ see decision point below |

**Decision point (owner call, 1 line):** the minimal fix records history but does **not** fire the 87-03 failure email (the catch doesn't route through `handleBackupTaskOutcome`). Recommendation: keep the minimal fix history-only — the logWarn already alerts operators in server logs, and wiring emails into a raw catch would change notification behavior (and `last_notified_state`) beyond the carried item's scope. Optional follow-up if the owner wants it: call `handleBackupTaskOutcome(task.id, runId, 'failed', msg)` after the insert — safe (transition-guarded, consecutive failures never re-email, D-15/D-16).

## Q4 — Dual-engine parity

- Postgres schema variant carries the identical CHECK **including `'failed'`** — db-adapter.mjs:479. No migration on either engine.
- The fix is a plain positional-`?` INSERT — exactly the statement shape of the two existing skipped_overlap inserts (:4126-4129 with `error`, :4141-4144 without), both already dual-engine. No `insert or ignore`, no engine-specific syntax.
- The UPDATE-first variant (`update backup_runs set status='failed', error=?, finished_at=? where task_id=? and status='running'`) is plain SQL, dual-engine safe.

## Q5 — Pins / locales

- `page.backup.statusFailed` exists in **all 5 locales** (en/es/de/fr/nl, all at line 2285). Zero new keys → **data-a 635 / data-v 94 / data-r 64 / verbs 86 pins unchanged**; i18n registry tests untouched.
- No server→client contract change: the status string `failed` already rides the history payloads today (writer-seam fail events).

## Q6 — Risk log (each checked)

| # | Risk | Verdict | Evidence / mitigation |
|---|---|---|---|
| 1 | Double row: throw lands AFTER the seam wrote a `running` row → catch inserts a second `failed` row | Real but narrow | Mitigate: UPDATE `running→failed` for this task first; INSERT only if `changes === 0`. Both rows are honest either way (boot sweep would have marked the running row `interrupted` at :4157). |
| 2 | The INSERT itself throws inside the catch (db lock, disk) → sweep crash | Must guard | Wrap the record step in its own try/catch, fall back to logWarn-only (T-87-04 discipline: one failure never starves the remaining due tasks at :4103-4149). |
| 3 | Unbounded/cyclic error text into `error` column | Trivial | `String(...).slice(0, 500)`. |
| 4 | Prune/rotation/checksum mis-behaving on failed rows | Cleared | All read `succeeded`/`deleted` only (server.js:4288, 4425, 4441, 4476, 4504). |
| 5 | Notification watchers triggering on new rows | None exist | `handleBackupTaskOutcome` is seam-invoked only (:3809/3822/3832); no triggers, no pollers on backup_runs inserts. Decision point recorded in Q3. |
| 6 | Dedup / unique constraint | None | `uid()` PK; no dedup logic on backup_runs. |
| 7 | Test assertion flip (:198) | Expected | Widen per Q2 — plan it as part of the same phase, not an afterthought. |
| 8 | The catch-up test at :213-234 (`no spurious overlap rows`, :228) | Safe | Healthy-fire path unchanged; the fix only adds writes on the throw path. |
| 9 | `fired` count semantics (`pass.fired`, :93/:320) | Unchanged | The fix adds no `continue`/`return`; `due.length` return at :4150 untouched. |

## Fix sketch

```js
} catch (err) {
  /* D-06 never-silent, throw-path half (v3.13): a fire that throws records
     history — mark any seam-started running row failed; if the throw preceded
     the start emit, insert a fresh failed row. The record step is itself
     guarded: a db failure here degrades to logWarn only (T-87-04). */
  const msg = String(err?.message || err).slice(0, 500);
  try {
    const marked = (await db.run(
      "update backup_runs set status = 'failed', error = ?, finished_at = ? where task_id = ? and status = 'running'",
      [msg, nowMs, task.id],
    ))?.changes || 0;
    if (!marked) {
      await db.run(
        'insert into backup_runs (id, task_id, scope, trigger, status, error, started_at, created_at) values (?,?,?,?,?,?,?,?)',
        [uid(), task.id, task.scope, 'scheduled', 'failed', msg, nowMs, nowMs],
      );
    }
  } catch (recErr) {
    logWarn(`backup scheduler: task ${task.id}: failed-row record skipped: ${recErr?.message || recErr}`);
  }
  logWarn(`backup scheduler: task ${task.id}: ${msg}`);
}
```

(If the owner prefers absolute minimalism, the INSERT-only variant also fixes the observed rows=0 signature — it just leaves a stale `running` row in the rarer throw-after-start case, cleaned up as `interrupted` at next boot. The UPDATE-first form costs 3 lines and is honest in both windows.)

## Phase-shape recommendation

Single small phase (or folded into the picker phase's first plan): (1) server.js catch fix + comment, (2) test :198 widening + comment, (3) park-bookkeeping annotations (WINDOWS.md/PROJECT.md), (4) verification = the overlap test isolated ×20 (expect 20/20 green) + full suite 2836/0. No locale, schema, UI, or pin work.

## Sources

- server.js:900-928 (SCHEMA + status CHECK), :1102-1137 (SQLite rebuild), :3760-3836 (writer seam), :4097-4151 (fire loop + catch), :4192-4208 (handleBackupTaskOutcome), :4283-4504 (rotation/prune reads)
- db-adapter.mjs:479 (Postgres variant CHECK)
- export/backup.js:161-166, 728-737 (claimRun / refusal / start emit)
- src/pages/backup.js:138-173, 213 (status keys, filter, badge); src/locales/*.json:2285 ×5
- test/backup-scheduler.test.mjs:79-120, 160-211 (:197/:198), 439-475
- .planning/phases/118-test-stability-polish/118-VERIFICATION.md (advisory + 20-run reproduction); .planning/WINDOWS.md:206; .planning/PROJECT.md:23
