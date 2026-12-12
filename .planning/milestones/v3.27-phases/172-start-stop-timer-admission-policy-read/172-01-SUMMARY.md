---
phase: 172
plan: "01"
subsystem: server/time-tracking
tags: [timer, time-entries, ddl, dual-engine, boot-sweep]
requires:
  - Phase 143 time-entry policy + scoped ack contract (time-entry-policy.js, pushTimeAckT)
  - db.tx scoped ops + partial unique index idiom (db-adapter.mjs, D-89-28 transition guards)
  - boot sweep idiom (sweepStaleRestoreRuns, 87 stale-sweep)
provides:
  - POST /api/workspaces/:slug/timer (start/stop/switch/keep/discard) — server-authoritative timer
  - time_timers dual-engine DDL + time_timers_one_open partial unique index (SC1 arbiter)
  - sweepAbandonedTimers boot pass (D-04 abandonment)
  - isUniqueViolation-based insert-race arbitration (never read-then-insert)
  - 5 locale catalogue codes (en/fr/de/es/nl) for the timer error surface
affects:
  - 172-02 SPA (timer tab, adoptRevision consumes the ack contract, locale copy refinement)
  - future PUT-funnel work (timer-blind proven by test (k))
tech-stack:
  added: []
  patterns:
    - INSERT-and-catch-unique-violation for at-most-one-open arbitration (SC1/T-172-02)
    - guarded status='open' UPDATE claims (D-89-28 idiom) for stop/discard/switch
    - caller-tx scoped doc writes via timerCommitDoc (never updateDoc, SC2)
    - boot-restart test seam (startServer({ dataDir })) for the abandonment sweep
key-files:
  created:
    - test/time-timer.test.mjs
  modified:
    - server.js
    - db-adapter.mjs
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/de.json
    - src/locales/es.json
    - src/locales/nl.json
decisions:
  - "Keep decision caps the entry at TIME_MAX_MINUTES (1440) — the full span would be silently dropped by healTimeEntriesForRead, so the cap is the only coherent keep; discard abandons with NO entry (D-04)."
  - "Switch A-stop when A's task has left the doc closes A with NO entry — the user is never stuck; the over-cap switch refuses like a stop (client resolves keep/discard first)."
  - "Stop/switch tx deliberately skips syncTaskFts and webhook diff — FTS indexes title/desc/subtask titles only and the webhook vocabulary has no time-entry events; both calls would be no-ops."
  - "Server-generated activity rows go to doc.data.activity (the canonical store the PUT funnel merges, redactDoc filters and dash reads; the only place TIME_ACT_VERBS_143 protects them) — not doc top-level."
  - "Responses whose tx mutated the doc carry the Phase 143 ack contract verbatim ({ revision, updatedAt, timeChanges }) so the SPA's adoptRevision prevents the next PUT's 409."
  - "Locale catalogue entries added in THIS plan (not deferred to 172-02) — the error-codes static parity test and the governance 5-locale err.* drift check enforce catalogue presence at every commit."
metrics:
  duration: 62 min
  completed: 2026-12-11T09:04Z
  tasks: 3
status: complete
actuals:
  tokens: 11700
  tasks: 3
  commits: 6
commits: 6
plan_head_before: d530cda8210b71d30e20c9ff73f30a91f3fd92d8
plan_head_after: 05a0554d7fe9a74d306999c776dae0fbb726e346
---

# Phase 172 Plan 01: Start/Stop Timer & Admission Policy Read Summary

Server-authoritative start/stop timer: `time_timers` dual-engine DDL with a partial unique index as the one-open arbiter, a keyed start/stop/switch/keep/discard route writing canonical entries through the Phase 143 funnel, and a boot sweep that abandons 24h-stale timers with no entry.

## What Was Built

- **Task 1 (tracer)** — `time_timers` table + `time_timers_one_open` partial unique index in server.js SCHEMA, mirrored verbatim in db-adapter.mjs SQLITE_SCHEMA (mirror-sync test holds); `POST /api/workspaces/:slug/timer` beside the export routes (requireWorkspace member+ → sameOrigin → strict keyed body → one db.tx per flow, scoped ops only); start INSERT-arbitrated by the index via `isUniqueViolation`; stop claims via guarded `status='open'` UPDATE, writes ONE canonical empty-note entry (minutes = max(1, round(span/60000)), date = started_at calendar day via localParts) + the D-12/D-13 activity row; boot `sweepAbandonedTimers` wired into main().
- **Task 2 (tdd)** — rounding pins (90s→2, sub-minute floors at 1); `timerOverCap` refusal preserving the row with the `decision: ['keep','discard']` surface; keep logs the capped 1440min entry, discard abandons with no entry and no doc write; the D-02 switch (A stopped with entry + B running in ONE tx, ack contract verbatim); over-cap switch refuses; idempotent same-task start; concurrent starts serialize (one open row, loser stopped WITH its entry); PUT-while-running non-interference (row byte-identical across a doc PUT, ack resumes the PUT-bumped revision chain); dual-engine source pins.
- **Task 3** — boot-restart tests: a 25h-open row is abandoned at reboot with zero entries and zero activity rows; a fresh open row survives verbatim (status + started_at) and still stops cleanly through the full contract.

## Verification

- `node --test test/time-timer.test.mjs test/db-adapter.test.mjs`: 46 tests / 45 pass / 1 pg-live skip / 0 fail (tracer gate re-run after each task).
- Full-suite gate: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` → **exit 0**, 3590 tests / 3556 pass / 34 skipped / 0 fail (baseline 3576 / 3542 / 34 + exactly the 14 new timer tests).
- Prettier clean on all touched files; readers (project-time.js, Time tab, task_time, workspace_time_report, xlsx) byte-untouched (`git status` on src/ export/ clean).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Activity rows written to doc top-level instead of doc.data.activity**
- **Found during:** Task 1 verify (test (b) failed)
- **Issue:** `timerWriteStopEntry` prepended the audit row to `doc.activity`; the canonical store is `doc.data.activity` (PUT funnel merge ~:2633, redactDoc :2040, dash :13818) — the only place the `TIME_ACT_VERBS_143` hold protects the row from client snapshots.
- **Fix:** write into `doc.data.activity`; server tests prove the row lands in `data.activity` and the entry in the ack.
- **Commit:** accff759 (fixed before Task-1 GREEN)

**2. [Rule 1 - Bug] Switch ack discarded timerCommitDoc's return**
- **Found during:** Task 2 GREEN (tests (g)/(j) failed)
- **Issue:** `if (ack) await timerCommitDoc(...)` awaited without capturing — `ack` stayed the raw `[change]` array, so `ack.revision/updatedAt/timeChanges` were `undefined` and JSON.stringify silently dropped them from the response.
- **Fix:** `if (ack) ack = await timerCommitDoc(...)`.
- **Commit:** cde4d6f5

**3. [Rule 1 - Bug] Stop response leaked the raw span instead of the capped minutes**
- **Found during:** Task 2 GREEN (test (e) failed)
- **Issue:** `timerWriteStopEntry` returned `minutes` (raw span) instead of `minutes: entryMinutes` — the entry itself was correctly capped but the response payload lied.
- **Fix:** return `minutes: entryMinutes`.
- **Commit:** cde4d6f5

**4. [Rule 1 - Bug] Discard response carried the stale pre-flip row status**
- **Found during:** Task 2 GREEN (test (f) failed)
- **Issue:** the discard branch returned the row object read BEFORE the status flip, so the wire answer said `open` while the DB said `abandoned`.
- **Fix:** return `{ ...open, status: 'abandoned' }`.
- **Commit:** cde4d6f5

**5. [Rule 3 - Blocking] New timer codes missing from locale catalogues (full-suite gate)**
- **Found during:** Task 3 gate (error-codes + governance-client suites failed)
- **Issue:** the error-codes static parity test requires every emitted code in en+fr catalogues; the governance test requires err.* parity across all 5 locales.
- **Fix:** 5 `err.timer*` entries added to en/fr/de/es/nl (planned for 172-02; pulled forward because the gate enforces catalogue presence per commit).
- **Commit:** 05a0554d

**6. [Rule 3 - Blocking] 'time-export' literal in the timer module header hijacked the export source-scan anchor**
- **Found during:** Task 3 gate (time-export suite failed)
- **Issue:** the test extracts the export route block via `src.indexOf('time-export')`; my header comment's mention of "the time-export routes" became the anchor, inflating the docForClient count to 4.
- **Fix:** reworded to "the export routes".
- **Commit:** 05a0554d

## Edge Decisions (documented per plan)

- **Missing-task switch:** starting B while A runs and A's task has left the doc closes A with NO entry (`timerWriteStopEntry` returns `{ change: null }`) — the user is never stuck by a deleted task's timer.
- **Over-cap switch:** refuses with `timerOverCap` exactly like a stop — switching away never silently truncates; the client resolves keep/discard first.

## Known Stubs

None — all surfaces are wired end-to-end (no placeholder payloads, no skipped tests, no unrun verifies).

## Self-Check: PASSED

- All 6 commits present in `git log d530cda..HEAD` (7648fae1, accff759, 2b19b513, cde4d6f5, f9ade4a7, 05a0554d).
- test/time-timer.test.mjs, server.js, db-adapter.mjs, 5 locale files exist with the changes described.
- Full suite exit 0 re-verified after the final fix commit.
