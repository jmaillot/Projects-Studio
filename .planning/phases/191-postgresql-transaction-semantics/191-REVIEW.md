---
phase: 191-postgresql-transaction-semantics
reviewed: 2026-12-18T07:37:23Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - db-adapter.mjs
  - server.js
  - test/helpers/pg-live.mjs
  - test/pg-tx-semantics.test.mjs
  - test/static-db-audit.test.mjs
findings:
  critical: 2
  warning: 5
  info: 2
  total: 9
status: issues_found
---

# Phase 191: Code Review Report

**Reviewed:** 2026-12-18T07:37:23Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Reviewed the Phase 191 changes: the `AsyncLocalStorage` ambient transaction client in `db-adapter.mjs` (NV1), the doc-PUT revision predicate in `server.js` (NV6), the live-PostgreSQL test harness, the new live-PG suite, and the added static-audit pins.

The core NV1 and NV6 mechanics are sound: `txClient.run(client, ...)` scopes module-level pg facade calls to the checked-out client, the conditional `UPDATE ... AND revision = ?` is a correct authoritative guard under READ COMMITTED, and the conflict branch returns before index/webhook/email side effects. However, NV1 changes the failure semantics of every module-level query inside a transaction: helper queries that previously ran on the pool (autocommit) now run on the transaction client, and the existing fail-absent `try/catch` blocks inside transaction bodies are not safe on PostgreSQL (a failed statement aborts the whole transaction). Combined with `pgTx` not checking whether `COMMIT` actually committed (PostgreSQL returns a `ROLLBACK` command tag without throwing for an aborted transaction), this can produce a 200 response with a silently rolled-back doc write. There are also correctness/robustness gaps in `pgTx` error handling and in the new static pins.

## Critical Issues

### CR-01: `pgTx` treats `COMMIT` of an aborted transaction as success (silent rollback + phantom 200)

**File:** `db-adapter.mjs:755` (with `server.js:14439-14455`, `server.js:4034-4053`, `server.js:4081-4090`)
**Issue:**
`await client.query('commit')` does not verify the commit result. On PostgreSQL, issuing `COMMIT` in an aborted transaction does **not** raise an error — the server returns command tag `ROLLBACK` (`result.command === 'ROLLBACK'`) and node-postgres resolves normally. `pgTx` therefore returns `out` as if the transaction committed.

This becomes reachable because of NV1: module-level `db.get/all/run` calls inside a tx body now execute on the checked-out transaction client (`ambientQuery`, `db-adapter.mjs:662`), so any statement error captured by an existing fail-absent `try/catch` inside a tx body leaves the transaction aborted:

- `server.js:14439-14445` — `enqueueWebhookDeliveries` is wrapped in `try/catch` inside the doc-PUT tx.
- `server.js:14450-14456` — `queueNotifEmails` is wrapped in `try/catch` inside the doc-PUT tx.
- `server.js:4051-4053` (`emitWebhookEvent`) and `server.js:4081-4090` (`resolveMentions`, which explicitly expects its query may fail on older schemas without `users.aad_oid`) swallow query errors internally.

If any of those queries fail, the catch logs and the tx continues in an aborted state. If no further query runs before `COMMIT` (e.g. `syncTaskFts` is a no-op because no task changed, and there are no other claims), `COMMIT` silently rolls back the doc update, `pgTx` returns the outcome object, and the route responds `200` with `revision + 1` and executes post-commit side effects (webhook/email/push passes, file unlink at `server.js:14503-14512`) even though nothing was persisted. If a later query does run, it fails with `25P02 current transaction is aborted`, turning a fail-absent helper into a 500.

Note `sqliteTx` is explicit about the commit boundary (WAL-02: verified commit, ambiguous-completion fail-closed), whereas `pgTx` has no equivalent verification.

**Fix:**
1. Verify the commit result in `pgTx` and fail closed:

```js
const commitRes = await client.query('commit');
if (commitRes.command === 'ROLLBACK') {
  throw new Error('[db] pg tx COMMIT resulted in ROLLBACK (transaction was aborted before commit)');
}
return out;
```

2. In `server.js` (doc-PUT and any other in-tx fail-absent blocks), make the fail-absent pattern safe on pg by wrapping the optional block in a savepoint and rolling back to it on error (or let the error propagate and fail the request cleanly instead of ignoring it). A savepoint helper on the tx scope (`scope.savepoint(fn)` → `SAVEPOINT` / `ROLLBACK TO SAVEPOINT` / `RELEASE SAVEPOINT`) would keep the fail-absent contract on both engines.

### CR-02: In-tx fail-absent catch blocks poison the pg transaction under NV1

**File:** `server.js:14439-14455` (also `server.js:4034-4053`, `server.js:4081-4090`)
**Issue:**
The doc-PUT transaction intentionally swallows errors from `enqueueWebhookDeliveries` and `queueNotifEmails` ("fail-absent: a webhook/email error must never fail the PUT"). This was written when those helpers' `db.*` calls ran on the pool (autocommit): a failed helper statement did not affect the doc write. With NV1, those helpers' queries run on the checked-out transaction client. On PostgreSQL, **any** statement error aborts the entire transaction; catching the JS error does not un-abort it. Consequences:

- If a later statement runs in the same tx (`syncTaskFts(scope, ...)` or subsequent inserts), it fails with `25P02`, turning the fail-absent path into a request failure/rollback.
- If no later statement runs, the transaction reaches `COMMIT` aborted and silently rolls back (see CR-01), returning 200 with an unpersisted doc write.

`resolveMentions` (`server.js:4081-4090`) is an especially clear hazard: its comment states the query is expected to fail until the additive `aad_oid` column exists, and it catches the error. On a pg DB where that query fails, the doc-PUT transaction is now aborted by a "best-effort" mention lookup.

**Fix:**
Do not catch-and-continue around queries that execute on a pg transaction client without a savepoint. Either:

```js
let webhookClaims = 0;
try {
  await scope.run('savepoint webhook_claims');
  webhookClaims = await enqueueWebhookDeliveries(...);
  await scope.run('release savepoint webhook_claims');
} catch (err) {
  logWarn(`webhook enqueue: ${err.message}`);
  await scope.run('rollback to savepoint webhook_claims');
}
```

(SQLite supports the same `SAVEPOINT` / `ROLLBACK TO` / `RELEASE` syntax, so the scope helper stays portable), or move these helpers back out of the critical path / let errors propagate and abort the request. At minimum, add a live-PG test where a helper query fails inside the doc-PUT tx and assert the request does not return 200 with a rolled-back doc.

## Warnings

### WR-01: Ambient client outlives the connection lease for detached async work

**File:** `db-adapter.mjs:754` (and `db-adapter.mjs:661-662`, `db-adapter.mjs:761-762`)
**Issue:**
`txClient.run(client, () => fn(scope))` binds the raw pool `client` in the AsyncLocalStorage store for the callback and every async resource created from it. Any un-awaited promise/timer spawned inside a tx body (fire-and-forget `.catch(...)`, `setTimeout`, an event handler) retains that store after the tx returns and `client.release()` runs in `finally`. When that detached continuation later calls module-level `db.get/all/run`, `ambientQuery` will call `client.query(...)` on a released `PoolClient` — a connection that may be idle or, worse, checked out by another request's transaction. That can execute statements on another request's transaction/connection or throw opaque pool errors.

The codebase frequently uses fire-and-forget patterns (e.g. post-commit passes), so this is a realistic maintenance hazard as new tx bodies are written.

**Fix:**
Store a guarded handle rather than the raw client:

```js
// keep the existing single AsyncLocalStorage, but store a handle:
// inside pgTx:
const handle = { client, released: false };
try {
  const out = await txClient.run(handle, () => fn(scope));
  ...
} finally {
  handle.released = true;
  client.release();
}
// ambientQuery:
const store = txClient.getStore();
if (store) {
  if (store.released) throw new Error('[db] ambient pg client used after transaction finished');
  return store.client.query(pgRewrite(sql), params);
}
return pool.query(pgRewrite(sql), params);
```

### WR-02: `pgTx` masks the original error on rollback failure and does not discard a poisoned client explicitly

**File:** `db-adapter.mjs:757-763`
**Issue:**
`catch (err) { await client.query('rollback'); throw err; }` — if the rollback query itself throws (broken connection, server gone), the rollback error propagates instead of `err`, masking the original failure. Compare `sqliteTx` (`db-adapter.mjs:703-733`), which deliberately logs rollback failures and always rethrows the original error. Likewise, a `commit` failure is not distinguished from a body failure (unlike `sqliteTx`'s `committed` flag) and a failed commit falls into the catch path and attempts a rollback. In `finally`, `client.release()` is called without an error argument; pg only discards the client based on its internal `_queryable/_ending` flags, so a client left in an unexpected state by a failed rollback is not explicitly destroyed.

**Fix:**

```js
} catch (err) {
  try {
    await client.query('rollback');
  } catch (rbErr) {
    logLine('error', `[db] pg tx rollback failed (code=${rbErr.code ?? 'NOSQLSTATE'}): ${rbErr.message}`);
    client.__txBroken = true;
  }
  throw err;
} finally {
  client.release(client.__txBroken ? new Error('pg tx connection poisoned') : undefined);
}
```

(Or track a local `broken` flag alongside the client handle from WR-01.)

### WR-03: Static pin for pg facade is weaker than claimed — `pgGet`/`pgAll` slices include each other

**File:** `test/static-db-audit.test.mjs:71-74`
**Issue:**
```js
for (const fn of ['pgGet', 'pgAll', 'pgRun']) {
  const body = adapterSrc.slice(adapterSrc.indexOf(`async function ${fn}(`), facadeEnd);
  assert.ok(body.includes('ambientQuery('), `pg ${fn} must query through the ambient client`);
}
```
The slice for `pgGet` runs from `pgGet` all the way to `function sqliteRun(` — it includes `ambientQuery` itself, `pgGet`, `pgAll`, and `pgRun`. The slice for `pgAll` includes `pgAll` and `pgRun`. So if `pgGet` (or `pgAll`) regressed to `pool.query(...)` while any later function still called `ambientQuery(`, the test would still pass. The comment on lines 62-63 ("none queries a pool directly") is not enforced by any assertion — there is no check that `pool.query` is absent from the facade.

**Fix:**
Slice each function to its own end (e.g. from `async function ${fn}(` to the next `\nasync function ` / `\nfunction `), and add a negative assertion that the pg facade functions do not reference `pool.query(`.

### WR-04: NV6 static pin does not prove the conflict branch exits before side effects

**File:** `test/static-db-audit.test.mjs:41-53`
**Issue:**
The test asserts `conflictIdx < helperIdx` where `conflictIdx = docPutSlice.indexOf('changes === 0')` and `helperIdx = docPutSlice.indexOf('syncTaskFts(')` etc. That only proves the substring `changes === 0` textually appears before the helper calls. It would still pass if the conflict branch logged or read the fresh revision and then fell through to `syncTaskFts`/webhook/email calls (i.e. no `return null`), or if the first `changes === 0` occurrence were in a comment/other statement. The live NV6 race test partially covers this (projection rows checked), but webhook/email claim rows are not asserted, so the static pin is the only gate for those and it does not actually pin the control flow.

**Fix:**
Pin the exact conflict block shape, e.g. regex requiring `if (upd.changes === 0) {` followed within the block by `return null;` before `syncTaskFts(`, or assert that `docPutSlice.indexOf('return null', conflictIdx)` is greater than `conflictIdx` and less than each `helperIdx`.

### WR-05: Readiness "bounded deadline" is not bounded if the pool connect hangs

**File:** `test/helpers/pg-live.mjs:101-114`
**Issue:**
The loop claims "poll `select 1` with a bounded deadline — never sleep-and-assume", but it calls `withPg(url, pool => pool.query('select 1'))`, and `withPg` (`test/helpers/server.mjs:275`) constructs `new Pool({ connectionString: url, max: 2 })` with no `connectionTimeoutMillis` (pg default: wait indefinitely). If the container port accepts TCP but the server never becomes query-ready (e.g. wedged `docker run`, half-open proxy), `pool.query` can hang past the 30 s deadline indefinitely and there is no outer timeout on the probe. Each failed poll also constructs/tears down a fresh Pool.

**Fix:**
Bound each probe explicitly, e.g. create the Pool with `connectionTimeoutMillis` / `query_timeout` capped at the remaining deadline, or race the probe against a timer using `AbortSignal.timeout(Math.min(READINESS_INTERVAL_MS * 5, deadline - Date.now()))` (node-postgres Pool supports `connectionTimeoutMillis` and `query_timeout`).

## Info

### IN-01: `after` import shadowed inside the retry test

**File:** `test/pg-tx-semantics.test.mjs:78`
**Issue:** `const after = await snapshot();` shadows the imported `after` hook from `node:test` inside the test callback (lines 67 and 78 use `before`/`after`). It is legal and currently harmless, but confusing and fragile if the callback ever needs the hook.
**Fix:** Rename to `afterReplay` / `beforeReplay`.

### IN-02: Dead pre-clean in `startLivePg`

**File:** `test/helpers/pg-live.mjs:67-72`
**Issue:** The "best-effort pre-clean of a stale container under the same name" runs `docker rm -f <name>` for a name generated 8 lines earlier with `randomBytes(4)` — no container can exist under that name, so the call is a guaranteed no-op (and an extra docker spawn).
**Fix:** Remove the pre-clean block, or if stale containers are a concern, clean by the `ps-pg-live-*` prefix (matching the runbook) rather than the fresh unique name.

---

_Reviewed: 2026-12-18T07:37:23Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
