# Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 2 (both MODIFIED, test-only; zero product diff per phase contract)
**Analogs found:** 2 / 2 (self-instrumentation + one cross-suite diagnostic analog)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/restore-instance.test.mjs` (pollDb :445-460, timeout sites :573-580/:620/:657) | test (poll helper instrumentation) | event-driven (setTimeout tick chain → DB poll) | itself — the function being instrumented; timeout-shape analog: `test/restore-routes.test.mjs:424-437` `pollRestoreCurrent` | exact |
| `test/restore-routes.test.mjs` (pollDb :373-388) | test (poll helper instrumentation) | event-driven (same tick chain, dbPath-based) | `test/restore-instance.test.mjs:445-460` (twin copy) | exact |

**No new files.** D-04 locks the shapes: both `pollDb` copies are instrumented in place, no signature unification, no `test/helpers/` extraction. The three additions (D-01 error ring, D-02 timeout bundle, D-03 dual-connection fork probe) all live inside the timeout branch of each copy.

## Pattern Assignments

### `test/restore-instance.test.mjs` pollDb (connection-based copy) — (test, event-driven)

**Analog:** `test/restore-routes.test.mjs:424-437` (`pollRestoreCurrent` — the ONLY poll in the suite whose timeout rejection already carries structured state; copy its "attach the evidence to the rejection message" shape)

**Core pattern — the function being instrumented, byte-untouched signatures** (test/restore-instance.test.mjs:445-460):
```javascript
const pollDb = (ro, read, { timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      let v = null;
      try {
        v = read(ro);
      } catch {
        /* transient read trouble — keep polling */
      }
      if (v) return resolve(v);
      if (Date.now() > deadline) return reject(new Error('pollDb timeout'));
      setTimeout(tick, 40);
    };
    tick();
  });
```
Instrumentation points (map decisions → lines):
- **D-01 error ring** → replace the swallowing `catch { /* transient */ }` at :452-454 with `catch (e)` that pushes `{ t: Date.now(), message: sanitized(e), code: e?.code }` into a bounded ring (agent discretion on N; distinct errors only — dedupe on message+code). Sanitize: message + code ONLY, no SQL payloads (D-01).
- **D-02 timeout bundle** → replace `reject(new Error('pollDb timeout'))` at :456 with a rejection whose message embeds the structured bundle (writer row, reader error ring, timestamps, the read predicate identity). Copy the embed-into-message shape from `pollRestoreCurrent` (below).
- **D-03 fork probe** → in the timeout branch, before rejecting, run the dual-connection probe (see Shared Pattern: WAL fork) using `ro` as the reader side and a fresh `withDb(srv.dbPath, …)` (or `new DatabaseSync` + `busy_timeout` pragma) as the writer side. Keep it failure-path-only: zero work on resolve (D-06).

**Structured-timeout rejection pattern** (test/restore-routes.test.mjs:424-437 — copy this evidence-in-rejection shape):
```javascript
const pollRestoreCurrent = (op, { until = null, timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const seen = [];
    const tick = async () => {
      const res = await op.get('/api/backup/restore/current');
      assert.equal(res.status, 200, `restore/current poll: ${JSON.stringify(res.data)}`);
      seen.push(res.data);
      if (until ? until(res.data) : true) return resolve({ last: res.data, seen });
      if (Date.now() > deadline) return reject(new Error(`restore/current poll timeout — seen: ${JSON.stringify(seen)}`));
      setTimeout(tick, 40);
    };
    tick();
  });
```
Key traits to copy: (a) a `seen` accumulator that rides the whole poll, (b) the timeout rejection embeds the accumulated evidence via `JSON.stringify` into the error message — one object, one place to read (D-02's stated shape), (c) strict evidence-only failure path — no logging on the happy path.

**Unhandled-rejection discipline** (test/restore-instance.test.mjs:478-492 `pollBackupCurrent` — do NOT regress this):
```javascript
/* Plain awaited loop — a self-scheduling tick chain leaves later ticks'
   rejections unhandled (an unhandledRejection fails the whole test even
   when the poll itself would have recovered). */
```
pollDb already uses the tick-chain form (unlike this awaited loop); instrumentation must not add async work outside the rejection path. Any async probe (D-03 fork) runs strictly between `deadline exceeded` and `reject(...)` — awaited, in the single tick, so no dangling rejections.

**The D-89 timeout site — contract pinned, do NOT touch its ceiling** (test/restore-instance.test.mjs:620):
```javascript
const done = await pollDb(ro, db => db.get('select * from restore_runs where id = ? and status = ?', ok.data.runId, 'done') ?? null, { timeoutMs: 60000 });
```
Constraint (ROADMAP Phase 150 criterion 3): no timeout extension, no retries, no observer switch. `60s` stays; the read predicate stays; only the failure path gains diagnostics. The :573-580 pre_restore poll (same 60s ceiling) and :657 failed-poll are the other instrumented-coverage sites via the shared helper.

**Reader-side connection pattern** (test/restore-instance.test.mjs:428-437 — the `ro` handle IS the reader leg of the D-03 fork):
```javascript
import { DatabaseSync } from 'node:sqlite';
const openReader = srv => {
  const ro = new DatabaseSync(srv.dbPath);
  ro.exec('pragma busy_timeout = 5000');
  return {
    get: (sql, ...params) => ro.prepare(sql).get(...params),
    all: (sql, ...params) => ro.prepare(sql).all(...params),
    close: () => ro.close(),
  };
};
```
The two-connection topology comment at :421-427 is the reason the fork probe is natural — quote it in the probe's diagnostic comment.

---

### `test/restore-routes.test.mjs` pollDb (dbPath-based copy) — (test, event-driven)

**Analog:** the twin copy in `test/restore-instance.test.mjs:445-460` — apply the IDENTICAL D-01/D-02/D-03 instrumentation, adapted to the connectionless signature.

**Core pattern being instrumented** (test/restore-routes.test.mjs:373-388):
```javascript
const pollDb = (dbPath, read, { timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      let v = null;
      try {
        v = withDb(dbPath, read);
      } catch {
        /* transient read trouble — keep polling */
      }
      if (v) return resolve(v);
      if (Date.now() > deadline) return reject(new Error('pollDb timeout'));
      setTimeout(tick, 40);
    };
    tick();
  });
```
Deltas vs the connection-based copy:
- Each read tick opens/closes a fresh `withDb` connection (test/helpers/server.mjs:211-219) — reader "connection state" in the D-02 bundle should note `withDb`'s open-per-tick topology (there is no persistent reader handle here).
- The D-03 fork probe needs BOTH legs opened explicitly in the timeout branch: one persistent `new DatabaseSync(dbPath)` + `busy_timeout` pragma (reader leg, mirroring `openReader`), one writer leg via a second independent `DatabaseSync`. Close both in a `finally` after the bundle is built — never leak handles into later ticks (the open/close-mid-test WAL-removal hazard is documented at restore-instance.test.mjs:421-427; the probe only runs inside the terminal timeout branch, then rejects, so it cannot linger).
- Error ring: same shape; errors here surface from `withDb` (fresh handle) — the distinct-error dedupe key matters more here (transient "database is locked" vs persistence).

---

## Shared Patterns

### The 147 dual-connection WAL fork probe (D-03)
**Source:** `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` — "Task 2 addendum", traced chain steps 3–5
**Apply to:** the timeout branch of both pollDb copies.

The exact fork this phase packages (from 147-BACKUP-EVIDENCE.md:99-103):
```text
3.  same-connection (writer) select count(*)  → 2
4.  cross-process reader (withDb, fresh)      → 1   ← for the whole held window
5.  reader  pragma wal_checkpoint(PASSIVE)    → { log: 0 }
    writer  pragma wal_checkpoint(FULL)       → { log: 4, checkpointed: 4 }
    → after which every reader sees the row immediately
```
Decision table to encode in the probe (D-03):
- writer-sees-row + reader-doesn't + diverging log counts ⇒ WAL invisibility proven
- neither sees it ⇒ producer failure (query the writer leg for the run row by id)
Probe reads: run row by the poll's own `runId` on both legs; `pragma wal_checkpoint(PASSIVE)` on reader, `pragma wal_checkpoint(FULL)` on writer (read-only diagnostic — checkpoint counts are returned as rows, no data mutation of product tables beyond WAL housekeeping); optionally `pragma journal_mode` to confirm WAL (per 150-CONTEXT.md code_context).
Bundle fields include both legs' results, timestamped, sanitized.

### withDb — independent DB access in tests
**Source:** `test/helpers/server.mjs:211-219`
**Apply to:** the D-03 writer leg in the connection-based copy; the reader leg legs in the dbPath copy.
```javascript
export function withDb(dbPath, fn) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('pragma busy_timeout = 5000');
    return fn(db);
  } finally {
    db.close();
  }
}
```
The 5s busy_timeout is mandatory (T-45: raw handles intermittently throw "database is locked" under `--test-concurrency=2` — server.mjs:207-210 comment). Any `new DatabaseSync` opened in the fork probe must set the same pragma.

### Writer-side surface (producer side of the fork — read-only this phase)
**Source:** `server.js:4294-4323` — the restore-run writer seam (`insert into restore_runs …` at :4294; stage/tag updates at :4307; fail/finish at :4316/:4323). The D-02 bundle's writer side reads the run row via the writer leg; cite these line refs in the bundle comment so the executor knows which seam produced the row. NO edits to server.js (phase contract: zero product diff).

### Evidence-in-rejection only — no logging
**Source:** `test/restore-routes.test.mjs:433` + 147-BACKUP-EVIDENCE.md discipline (throwaway trace removed; residue grep = 0)
**Apply to:** all three additions. Zero stderr/log output on green runs (D-02/D-06); all evidence travels in the rejection message. Sanitization per D-01: message + code only, no SQL payloads, no raw fixture data.

## No Analog Found

| File/Concern | Role | Data Flow | Reason |
|------|------|-----------|--------|
| ×N stress loop (D-07, step 2) | test harness | batch | No prior in-repo stress-loop precedent with this shape; v3.13 ×20 record exists only as narrative (119-VERIFICATION.md). Planner should use the D-07 trigger condition (natural occurrence absent) from CONTEXT.md; only if needed. |

## Metadata

**Analog search scope:** `test/`, `test/helpers/`, `server.js` (grep only), `.planning/milestones/v3.21-phases/147-*/`
**Files scanned:** 6 (restore-instance.test.mjs, restore-routes.test.mjs, helpers/server.mjs, server.js, 147-BACKUP-EVIDENCE.md, 147 deferred-items.md)
**Tracked-source gate:** all named analogs verified git-tracked (`git ls-files` non-empty for server.js, test/helpers/server.mjs, test/restore-instance.test.mjs, test/restore-routes.test.mjs)
**Pattern extraction date:** 2026-12-05
