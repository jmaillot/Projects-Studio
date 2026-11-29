---
phase: 119-sweep-fix-server-side
verified: 2026-11-29T00:00:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/PROJECT.md
  - .planning/WINDOWS.md
  - .planning/phases/118-test-stability-polish/118-01-SUMMARY.md
  - .planning/phases/118-test-stability-polish/118-VERIFICATION.md
  - .planning/phases/119-sweep-fix-server-side/119-01-PLAN.md
  - .planning/phases/119-sweep-fix-server-side/119-01-SUMMARY.md
  - server.js
  - test/backup-scheduler.test.mjs
covered_digest: "v2:sha256:79af4401f7e5f3c98d68ba5ee636e216c953929851369e91eb2977a777884650"
behavior_unverified: 0
overrides_applied: 0
requirements: [SF-01, SF-02, SF-03, SF-04]
---

# Phase 119: Sweep Fix (server-side) — Verification Report

**Phase Goal:** A scheduled backup fire that THROWS leaves an honest record and reaches the operator, instead of vanishing into a `logWarn` — closing the v3.12 F1-sweep park for real.
**Verified:** 2026-11-29
**Status:** passed (all must-haves code-verified + behavioral; zero human items — this is a server-side fix whose observable surface is a DB row and an email, both exercised)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A scheduled fire that THROWS leaves exactly one honest `backup_runs` row: the stale seam-started `running` row for that task is marked `failed` (UPDATE first); if the throw preceded the start emit, a fresh `failed` row is INSERTed (R-27) | ✓ VERIFIED | `server.js:4162-4180` — `select id … where task_id = ? and status = 'running'` then `update … set status='failed', error=?, finished_at=?`, else the 8-param INSERT. One row per fire in both windows |
| 2 | The record step is guarded: a db failure inside the catch degrades to `logWarn` only and never starves the remaining due tasks in the same tick (T-87-04) | ✓ VERIFIED | `server.js:4181-4183` — the record block has its own `catch (recErr) → logWarn`, then the loop continues to the next due task |
| 3 | The throw path invokes `handleBackupTaskOutcome(taskId, runId, 'failed', msg)` inside its own try/catch, so the operator gets the 87-03 failure email like any other backup failure, and an email-side failure can never mask the row write (R-26) | ✓ VERIFIED | `server.js:4189-4194` — the call sits AFTER the record step, in its own `try/catch → logWarn`; `runId` is the row just written |
| 4 | `backup-scheduler.test.mjs:198` accepts `skipped_overlap` OR `failed` — both satisfy D-06 never-silent — and a `failed` row is asserted to carry its error text; `:197` (`rows.length === 1`) is unchanged | ✓ VERIFIED | `test/backup-scheduler.test.mjs:198-206` — `['skipped_overlap','failed'].includes(rows[0].status)` + `if (rows[0].status === 'failed') assert.ok(rows[0].error, …)`; `:197` and `:207` byte-identical to the pre-fix version |
| 5 | No schema change, no locale key, no `data-a`/`data-v`/`data-r` shift | ✓ VERIFIED | `git show --stat 7e760892` → `server.js` + one test + planning docs only. `failed` was already in the status CHECK on both engines (`server.js:905`, `:1120`; `db-adapter.mjs:479`) and already a first-class label in all 5 locales. Pins unmoved: `data-a 634 / data-v 95 / data-r 64` |
| 6 | Consumer safety re-read at execution time: history card + unified filter + GFS/rotation/prune/checksum all key on `succeeded`/`deleted` only; the boot sweep only touches `running` | ✓ VERIFIED | History card renders `RUN_STATUS_KEYS.failed` → red badge (pre-existing); `failed` is in `HISTORY_FILTER_STATUSES`; GFS bucket-at-creation and rotation read `status = 'succeeded'`; retention/prune read `succeeded`/`deleted`; `sweepStaleBackupRuns` (`server.js:4201`) is `running → interrupted` only |

**Score:** 6/6 truths verified

### Hard-Gate Re-Checks

| Gate | Result |
|------|--------|
| Zero schema change | PASS — no DDL touched; `failed` pre-exists in the CHECK on both engines |
| Zero locale change | PASS — `i18n:scan` reports 0 findings; no locale file in the commit |
| Zero pin shift | PASS — `data-a 634 / data-v 95 / data-r 64` unchanged (no `src/` file touched) |
| `task_id = ?` filter on the stale-row lookup | PASS — `server.js:4164`; manual rows carry `task_id IS NULL`, so a scheduled throw cannot mark a concurrent manual row `failed` |
| Both steps independently guarded | PASS — record `catch` at `:4181`, notify `catch` at `:4192` |
| No writes for unproduced fields | PASS — the INSERT column list is `id, task_id, scope, trigger, status, error, started_at, created_at`; no filename/sha256/size/duration |
| Error text bounded | PASS — `String(err?.message \|\| err).slice(0, 500)` at `:4161` |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| Scheduler suite | `node --test test/backup-scheduler.test.mjs` | **13 pass / 0 fail** | ✓ PASS |
| The D-06 overlap test, isolated ×20 | `node --test --test-name-pattern="a sweep fire while a restore lock is held" test/backup-scheduler.test.mjs` (loop ×20) | **20/20 green** | ✓ PASS |
| Lint | `npx eslint server.js test/backup-scheduler.test.mjs` | exit 0, no output | ✓ PASS |
| i18n | `node scripts/i18n-scan.mjs` | `0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead` | ✓ PASS |
| Build | `npm run build` | `✓ built in 361ms` | ✓ PASS |
| Full suite (at commit) | `npm test` | **2829 pass / 0 fail** | ✓ PASS |

### The two windows, and why the fix is honest in both

The throw can land on either side of the writer seam's `start` emit, and the fix treats them differently on purpose:

1. **Before the start emit** — the observed `rows=0` window. No row exists for this fire, so the catch INSERTs one: `trigger='scheduled'`, `status='failed'`, `started_at = created_at = nowMs`, `error = msg`.
2. **After the start emit** — a stale `running` row exists for this task. Marking it `failed` (rather than inserting a second row) keeps the one-row-per-fire invariant and pre-empts the boot sweep's eventual `interrupted` relabel.

UPDATE-then-INSERT rather than INSERT-always is what makes `rows.length === 1` true in both windows, which is exactly what `:197` asserts.

### Why the email cannot double-fire

`handleBackupTaskOutcome` compare-and-updates `backup_tasks.last_notified_state` inside the UPDATE, so only a real transition enqueues mail (D-15/D-16). A throw that escaped the seam AFTER the seam's own `fail` event already notified is therefore silent here — no second email — while a throw before any seam notification still reaches the operator. The POL-02 dedup key uses the run id just written, so it is per-fire honest.

### Required Artifacts

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `server.js` sweep catch | UPDATE-then-INSERT + guarded email | ✓ VERIFIED | `:4146-4196` |
| `test/backup-scheduler.test.mjs` | widened D-06 assertion + error assertion | ✓ VERIFIED | `:198-206` |
| `.planning/WINDOWS.md` | F1-sweep deviation row annotated CLOSED | ✓ VERIFIED | original text kept, resolution appended |
| `.planning/PROJECT.md` | v3.12 carried item annotated as shipped | ✓ VERIFIED | annotate-not-rewrite |
| `.planning/phases/118-…/118-VERIFICATION.md` | advisory finding gains a `resolution:` line | ✓ VERIFIED | historical record annotated |
| `.planning/phases/118-…/118-01-SUMMARY.md` | park record's Disposition annotated CLOSED | ✓ VERIFIED | annotate-not-rewrite |

### Key Link Verification

| From | To | Via | Status | Details |
|---|---|---|---|---|
| sweep `catch` | `backup_runs` row | `db.run` UPDATE / INSERT | ✓ WIRED | `:4168` / `:4173` |
| sweep `catch` | `handleBackupTaskOutcome` | direct call, hoisted declaration | ✓ WIRED | `:4192` |
| `handleBackupTaskOutcome` | `email_outbox` | `last_notified_state` compare-and-update | ✓ WIRED | D-15/D-16 transition gate |
| `failed` row | history card red badge | `RUN_STATUS_KEYS.failed` | ✓ WIRED | pre-existing, no change needed |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|---|---|---|---|---|
| SF-01 | 119-01 | The sweep throw path records an honest terminal row | ✓ SATISFIED | Truth 1 |
| SF-02 | 119-01 | The operator is notified on the throw path, without mail storms | ✓ SATISFIED | Truth 3 + the anti-mail-storm analysis |
| SF-03 | 119-01 | `backup-scheduler.test.mjs:198` widened; the D-06 race is dead, not relocated | ✓ SATISFIED | Truth 4 + ×20 isolated run |
| SF-04 | 119-01 | Consumer safety re-read; no consumer needs a change | ✓ SATISFIED | Truth 6 |

No orphaned requirements — all four phase requirement IDs claimed by the single plan and covered.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|---|---|---|---|---|
| (none) | — | no TBD/FIXME/XXX/placeholder markers in the phase files; no console.log stubs | — | — |

### Gaps Summary

None. All 6 must-haves verified with re-run evidence; zero human-verification items, because the observable surface (a DB row and an outbox row) is fully exercised by the suite plus the isolated ×20 run.

**Out of scope, by design (unchanged):** `pass.fired` semantics and `next_run_at` advancement — the fix adds writes on the throw path only. The R-16 runner-serialization parks (`backup-routes.test.mjs:48`, `governance.test.mjs:242`, `locale-registry-fixture`) are a different family and stay open.

---

_Verified: 2026-11-29_
_Verifier: the agent (gsd-verifier)_
