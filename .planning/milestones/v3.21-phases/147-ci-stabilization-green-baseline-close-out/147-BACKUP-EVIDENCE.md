# Phase 147 — Backup Scheduler Overlap: Root-Cause Evidence (147-02 Task 1)

**Protocol:** D-01/D-08 — throwaway trace, kept evidence, instrumentation removed.
**Tested code SHA:** `87b782bb92e1c5bf3b1670298ef31412a1bdfe40` (server.js, test file, export/backup.js byte-identical to HEAD after trace removal — `git diff --exit-code HEAD -- test/backup-scheduler.test.mjs server.js export/backup.js` clean)
**Date:** 2026-12-05
**Target:** `test/backup-scheduler.test.mjs:171` — "a sweep fire during an active run records skipped_overlap and never starts a second export (D-06, 86-D-10)". The Phase 146 natural red: `AssertionError: exactly one row for the refused fire — 0 !== 1` at line 208, failing 2/3 full-suite runs, passing 3/3 isolated (146-VERIFICATION.md / 146-02-SUMMARY.md). **The restore-lock case (:459) is DISTINCT and out of scope per D-08** — its v3.13 ×20 record (119-VERIFICATION.md) exercised `a sweep fire while a restore lock is held`, a different test; not copied.

## Scope check first: the v3.13 recorder IS present

Per the plan, the suspected regression was inspected before any theorizing. The Phase 119 throw-path writer is intact in the current sweep (`server.js` `runBackupSchedulerPass`):

- Claim-refusal arm: `runExport` returns `{ ok: false, code: 'backupRunInProgress' }` → INSERT `skipped_overlap` row (scheduled trigger) — present.
- Restore-lock arm: `restoreLockHeld()` → INSERT `skipped_overlap` with `restore_in_progress` — present (distinct case, untouched).
- Throw arm (Phase 119 SF-01/SF-02): UPDATE stale `running` row to `failed`, else INSERT `failed`, each step in its own try/catch → `logWarn` ("failed-row record skipped"), plus the guarded `handleBackupTaskOutcome` email — present.
- The explicit pass returns `fired = due.length` (selection count, not history-row count).

**No regression in the recorder.** The instrumentation below then traced the full selection → claim → persistence chain live.

## Preflight (fixture mount)

- `df -h /tmp` → tmpfs 7.5G, 3.6G used, **4.0G free** (48%); `df -i /tmp` → 1,048,576 inodes, **907,646 free** (14%).
- Stale `projects-test-*` fixture dirs present at probe time: 6 (counted only — none deleted, per plan; no global TMPDIR change).

## Natural reproduction series (instrumented, assertions unchanged)

Throwaway `147TRACE` stderr instrumentation (removed after capture) covered: pass provenance (injected vs real clock), due selection + ids, `next_run_at` before/after cron-advance, `restoreLockHeld` branch, `runExport` result (`ok`/`code`), each history-write outcome, record-step failures with sanitized error text, and the test-side `fired`/row-count/status reads. The named test's assertions were byte-untouched.

Isolated rounds — `node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs`, 2026-12-05, SHA `87b782bb`:

| Round | Exit | fired | rows | status |
|---|---|---|---|---|
| 1–10 | 0 ×10 | 1 ×10 | 1 ×10 | `skipped_overlap` ×10 |

Concurrent two-file load (the full-suite pressure direction) — `node --test --test-concurrency=2 test/backup-scheduler.test.mjs test/group-mappings-api.test.mjs`, 3 rounds: **43/43 pass ×3**, zero `THROWN`, zero `RECORD STEP FAILED`, zero competing-selection events in traces.

**Every green round shows the identical healthy sequence:** manual run observed at stage `collecting` → backdated `next_run_at` = now−60s → explicit injected pass selects exactly the one task (`fired=1`) → cron-advance persisted → `runExport` claim refused (`backupRunInProgress` — the manual run still active) → one `skipped_overlap` row inserted → `rows=1`. **Selection and the recorder are healthy in every observed round; 13/13 natural rounds green — the natural red did not reproduce locally**, matching the Phase 146 observation that it only fires under full-suite load.

## Red trace — labeled INDUCED control (not the natural red)

Natural rounds stayed green, so per the plan's control provision a **labeled disposable fault-injection control** forced the only code path that can produce zero rows. Distinguish explicitly: **this is an induced run, not the Phase 146 natural red** — the natural 0 !== 1 was never reproduced locally (13 green instrumented rounds).

- Command: `env '147TRACE_FAULT=1' node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs` (2026-12-05, SHA `87b782bb`)
- Mechanism: throwaway env-gated fault points made BOTH history writes of the sweep fail persistently (disk-full family — `SQLITE_FULL`-shaped), simulating the documented `/tmp` pressure condition (STATE.md watch item: "/tmp fills with stale `projects-*` fixture dirs and can make backup-scheduler fail spuriously").
- Outcome: **the exact Phase 146 signature** — `AssertionError [ERR_ASSERTION]: exactly one row for the refused fire` (`0 !== 1` at :208), fast fail at **646 ms** (Phase 146 natural red: 695 ms).

Traced causal timeline of the control (anonymized ids; sanitized error text):

```
test  t=…636566 task=56a9…  backdated next_run_at=…576566 activeStage=collecting
pid   t=…636295 pass enter now=…362955 due=0 ids=- source=real-clock   ← boot pass, no tasks yet
pid   t=…636569 pass enter now=…365660 due=1 ids=56a9… source=injected ← explicit pass
pid   t=…636576 task 56a9… selected cron-advanced …576566 -> …522400000 (D-05 recompute)
pid   t=…636576 task 56a9… runExport returned ok=false code=backupRunInProgress
pid   t=…636576 task 56a9… claim refused -> inserting skipped_overlap row
pid   t=…636576 task 56a9… INDUCED write failure (skipped_overlap insert)
pid   t=…636576 task 56a9… THROWN: SQLITE_FULL: disk is full (147TRACE induced)
pid   t=…636576 task 56a9… INDUCED write failure (record-step insert)
pid   t=…636576 task 56a9… RECORD STEP FAILED: SQLITE_FULL: disk is full (147TRACE induced)
      WARN backup scheduler: task 56a9…: failed-row record skipped: SQLITE_FULL …   ← Phase 119 degrade
      WARN backup scheduler: task 56a9…: SQLITE_FULL …
test  t=…636577 pass fired=1
test  t=…636578 rows=0 statuses=[]
✖ a sweep fire during an active run records skipped_overlap … (646.49672ms)
  AssertionError [ERR_ASSERTION]: exactly one row for the refused fire
TAP: tests 1 / pass 0 / fail 1
```

## Root-cause finding

**Zero rows (`0 !== 1`) can only occur when BOTH history writes of the fire fail while reads survive.** Code-exhaustive reasoning plus the traced series:

1. With `fired=1`, every normal outcome persists ≥1 row: refusal → `skipped_overlap` INSERT; throw → Phase 119 UPDATE/INSERT `failed`; free claim → the export's own writer-seam row. The explicit pass AWAITS the full export, so the rows read can never land in a pre-start-emit window.
2. The one-row-per-fire outcomes were proven live in 13/13 instrumented green rounds (selection → refusal → exactly one persisted row, every time).
3. The induced control proves the double-write-failure arm reproduces the exact observed assertion, status, and fast-fail timing.
4. Selection is not the zero-row cause: a competing real-clock pass inside the test's lifetime is impossible in isolation (the 60 s interval cannot fire during a <10 s test on the test's own server) and a real-clock steal still persists its own row (traced healthy at boot: `due=0`).

Consistent with the Phase 146 natural red profile (full-suite-only, fast fail, isolated-pass), the mechanism is: **under full-suite /tmp pressure, a transient persistent write failure (disk-full/`SQLITE_FULL` family) makes the `skipped_overlap` INSERT throw AND the Phase 119 record-step INSERT fail — the guarded degrade path logs and continues by design (T-87-04), leaving zero rows for a fire that was honestly selected and refused.** The sweep is behaving exactly as designed under an environment failure; the test, however, treats an environment-induced persistence outage as a scheduler-behavior regression, and its timing (blob-sized active window, backdate-after-active-observation ordering) additionally leaves the overlap window racy under load.

No production defect: `server.js` is byte-identical to HEAD (D-02 analog held). Task 2 removes the race and the environment sensitivity on the test side (deterministic sequencing: task created before the manual run, window placed beyond wall clock so no real-clock pass can interfere, explicit `fired === 1` asserted, and a test-owned hold/release barrier making the active window deterministic), which also makes the zero-row environment mode loud instead of misleading.

## Trace cleanup

All `147TRACE` instrumentation and the `147TRACE_FAULT` fault points were removed before this artifact was committed: residue grep `147TRACE` over `server.js`, `test/backup-scheduler.test.mjs`, `export/backup.js` → 0 matches; `git diff --exit-code HEAD -- test/backup-scheduler.test.mjs server.js export/backup.js` → clean; post-cleanup named test re-run → **tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0**. Raw logs were captured under `/tmp/opencode/` (disposable, not committed).

## D-10 note (tfa-multi-factor T2)

T2 did not fire in any round of this plan (no occurrence to record) — carried debt unchanged, not silently fixed.

---

## Task 2 addendum — deterministic mechanism DISCOVERED (supersedes the disk-full hypothesis)

**2026-12-05, post-tracer.** The Task 2 hold/release barrier (loopback S3 sink holding the manual run's upload PUT, sweep fired while the run is provably at stage `uploading`) turned the flake **deterministic: 5/5 isolated reds with the exact Phase 146 signature** (`AssertionError: exactly one row for the refused fire`, `0 !== 1`) — no disk-full fault needed. The induced SQLITE_FULL control of the tracer phase reproduced the *signature*, but the natural mechanism is different and was only observable once the overlap window was pinned.

### Traced causal chain (throwaway diagnostics, removed after capture)

1. Manual run reaches `uploading`; the sink holds the archive PUT response open.
2. Injected pass selects the task (`fired=1`), `runExport` claim refused (`backupRunInProgress`).
3. The sweep's `skipped_overlap` INSERT executes cleanly on the server connection — no throw, no `logWarn` — and an immediate same-connection `select count(*)` returns **2**.
4. A **cross-process** reader (`withDb`, fresh `DatabaseSync`) sees only **1** row — for the rest of the held window.
5. `pragma wal_checkpoint(PASSIVE)` from the reader: `log: 0` — the reader's WAL-index shows **zero frames**; the server's own `wal_checkpoint(FULL)` moments later: `log: 4, checkpointed: 4` — after which **every reader sees the row** (`rows=1` immediately, no server restart).

**Mechanism:** the INSERT *is* committed, but the second connection's WAL-index view diverges from the writer's until the writer performs a checkpoint. Two connections to the same file report different WAL frame counts for the same instant. This is an adapter-level SQLite visibility defect (db-adapter.mjs / node:sqlite WAL interplay) — **not** a scheduler-behavior regression and **not** a missing recorder (the Phase 119 writer is intact; the row lands).

This is exactly the Phase 146 profile: full-suite concurrency changes the WAL/shm interleaving, the immediate `runRows` read lags, `0 !== 1`, fast fail, isolated passes. Under the old test's `collecting`-window timing the lag rarely materialized (13/13 green during the tracer series); under held-upload timing it was 5/5.

### Scope decision (D-02/D-08 discipline)

- `server.js`, `db-adapter.mjs`, `export/backup.js` are byte-identical to HEAD (`git diff --exit-code` verified) — the adapter visibility quirk is a **potential production cross-process read-lag defect, flagged and DEFERRED** (fixing it is an architectural adapter change → owner decision, out of this plan's test-only scope). Recorded in the phase deferred items for 147-03+ follow-up.
- The fix is TEST-ONLY: (a) task created BEFORE the manual run; (b) window placed in the future relative to wall clock so no real-clock pass can steal the fire; explicit `fired === 1`; (c) loopback S3 sink (with D-88-8 stream-back verify support — PUT bodies stored and served on GET) pins the overlap window exactly; (d) the refusal-row assertions read through the server's **own** history surface (`GET /api/backup/runs?taskId=`) — the operator-visible truth through the same connection that wrote the row — immune to the cross-connection lag; (e) `next_run_at` likewise via `GET /api/backup/tasks`; the sink releases in `finally`, bounded waits unchanged.

### Final verification (2026-12-05, throwaway diagnostics removed)

- Targeted selector: **5/5 pass** isolated (tests 1 / pass 1 / fail 0 / skipped 0 / cancelled 0 / todo 0).
- Full `node --test test/backup-scheduler.test.mjs`: **13/13 pass, 0 skipped**.
- Concurrent two-file load (`--test-concurrency=2`, scheduler + group-mappings): **43/43 pass ×2**.
- Residue grep `147TRACE|147DBG|uploadHeldResolved` → 0 matches in `server.js`, `db-adapter.mjs`, `export/backup.js`, `test/backup-scheduler.test.mjs`.

*Phase 147 plan 02, Task 2 addendum · 2026-12-05 · sanitized (no tokens, no raw fixture data)*

---
*Phase 147 plan 02, Task 1 (tracer) · 2026-12-05 · evidence per D-01/D-08, sanitized (no tokens, no raw fixture data)*
