# Phase 191: PostgreSQL Transaction Semantics - Pattern Map

**Mapped:** 2026-12-18
**Files analyzed:** 5 primary (2 modified, 2 new, 1 optional config) + reused test helpers
**Analogs found:** 5 / 5 (two are partial/role-match) — no file lacks a usable analog

**Source truth:** All line numbers verified against the working tree at HEAD `3be94da0` (re-read before editing; anchors drift). Every analog path below is git-tracked source (verified via `git ls-files`); no gitignored mirrors are named.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `db-adapter.mjs` (modify) | adapter / data-access layer | CRUD / request-response + transaction scoping | itself: `pgTx` / `pgGet` / `pgAll` / `pgRun` (`db-adapter.mjs:653-664,733-753,769-786`) + `sqliteTx` mutex (`:682-729`) | exact (in-file) |
| `server.js` (modify: doc-PUT route `:14353-14505`) | route / controller handler | CRUD / request-response (optimistic-concurrency write) | sibling `for update` routes (`server.js:9213-9234`, `:14611-14634`); route's own refusal-sentinel + `fail()` shape | exact (in-file) |
| `test/helpers/pg-live.mjs` (new) | test helper / utility (process lifecycle) | process-spawn / readiness-poll | `test/helpers/server.mjs` (`freePort`, `withPg`, `dropPgSchema`, teardown discipline); `test/pg-matrix.test.mjs:1-9` runbook + gate; `test/compose-config.test.mjs:47-69` docker execFile + skip | role-match (partial: no existing container-boot helper) |
| `test/pg-tx-semantics.test.mjs` (new) | test / integration suite | request-response (HTTP) + CRUD (adapter) | `test/db-adapter.test.mjs` (tx rollback control `:75-119`), `test/pg-matrix.test.mjs` (gated live-pg HTTP harness `:28-101`), `test/doc-put-merge-integrity.test.mjs` (doc-PUT HTTP harness `:43-102`) | role-match (strong, composed) |
| `package.json` (optional / likely unchanged) | config | n/a | existing `scripts` block (`package.json:7-26`) | exact (if an npm script is added; not required — see Open Q1) |

**Not modified, used as-is / must stay green:** `test/helpers/server.mjs` (reuse `startServer`, `withPg`, `dropPgSchema`, `signup`, `login`, `client`, `freePort`), `test/tx-scope-residual.test.mjs` (static scope pins), `test/static-db-audit.test.mjs` (awaited facade calls + deps pin in `test/db-adapter.test.mjs:643-650`). `mcp.js` `writeDoc` (`mcp.js:451-497`) is affected implicitly by the adapter fix — **not** edited in this phase (scope: NV1/NV6; record as observation).

---

## Pattern Assignments

### `db-adapter.mjs` (adapter, CRUD + transaction scoping)

**Analog:** itself — the existing pg query facade and checked-out-client transaction.

**Import block** (`db-adapter.mjs:17-20`):
```js
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { foldForSearch } from './search-terms.mjs';
```
Add `import { AsyncLocalStorage } from 'node:async_hooks';` alongside these (Node built-in; zero new deps — enforced by `test/db-adapter.test.mjs:643-650`).

**pg facade — the exact call sites to route through the ambient client** (`db-adapter.mjs:653-664`):
```js
async function pgGet(sql, params) {
  const { rows } = await pool.query(pgRewrite(sql), params);
  return rows[0];
}
async function pgAll(sql, params) {
  const { rows } = await pool.query(pgRewrite(sql), params);
  return rows;
}
async function pgRun(sql, params) {
  const res = await pool.query(pgRewrite(sql), params);
  return { changes: res.rowCount }; // Pitfall 2: { changes } contract on BOTH backends
}
```
Note the `{ changes }` contract is pinned on both backends (`sqliteRun` at `:665-668` returns the same shape). Preserve `pgRewrite(sql)` in the shared helper; do not emit `?` placeholders to pg.

**Checked-out-client tx — the `AsyncLocalStorage.run` wrapper site** (`db-adapter.mjs:731-753`):
```js
/* Pattern 2 (RESEARCH): pg transactions run on a CHECKED-OUT pool client —
   never pool.query('BEGIN') (pg docs Alert). Release happens in finally. */
async function pgTx(fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    try {
      const scope = {
        get: async (sql, params) => (await client.query(pgRewrite(sql), params)).rows[0],
        all: async (sql, params) => (await client.query(pgRewrite(sql), params)).rows,
        run: async (sql, params) => ({ changes: (await client.query(pgRewrite(sql), params)).rowCount }),
      };
      const out = await fn(scope);
      await client.query('commit');
      return out;
    } catch (err) {
      await client.query('rollback');
      throw err;
    }
  } finally {
    client.release();
  }
}
```
Wrap `await fn(scope)` as `await txClient.run(client, () => fn(scope))` (store lives only for the callback; release stays in `finally`). Keep the scope's `get`/`all`/`run` on the same `client` — explicit `scope` callers (`syncTaskFts(scope,...)`, `updateDoc(..., { scope })`) are unaffected. Do **not** replace the checked-out client with `pool.query('BEGIN')`.

**Facade dispatch — backend branch stays untouched** (`db-adapter.mjs:768-786`):
```js
export async function get(sql, params = []) {
  return backendKind === 'pg' ? pgGet(sql, params) : sqliteRows(sqlite.prepare(sql).get(...params));
}
export async function all(sql, params = []) {
  return backendKind === 'pg'
    ? pgAll(sql, params)
    : sqlite.prepare(sql).all(...params).map(sqliteRows);
}
export async function run(sql, params = []) {
  return backendKind === 'pg' ? pgRun(sql, params) : sqliteRun(sql, params);
}
export async function tx(fn) {
  if (backendKind === 'pg') return pgTx(fn);
  return sqliteTx(() => sqliteTxScope(fn));
}
```
Shape to add (design recommendation from `191-RESEARCH.md:213-233`): one module-level `const txClient = new AsyncLocalStorage();`, one `ambientQuery(sql, params)` helper = `(txClient.getStore() ?? pool).query(pgRewrite(sql), params)`, and have `pgGet`/`pgAll`/`pgRun` call it. One seam; the SQLite path is unchanged (single synchronous connection already joins the open tx — Assumption A1).

**Error-handling / logging conventions** (`db-adapter.mjs:22-29`, `:693-718`): `logLine(level, msg)` ladder; errors surface `err.code ?? 'NOSQLSTATE'`; the data source comment forbids logging the DSN (`connectDb` `:1042-1071`).

**Testing anchor:** existing rollback control to mirror on pg — `test/db-adapter.test.mjs:100-119`:
```js
test('tx returns fn value and rolls back on throw', async () => {
  const dbPath = tmpDbPath();
  await adapter.connectDb({ dbPath });
  await adapter.run('create table r (id text primary key)');
  const out = await adapter.tx(async () => {
    await adapter.run('insert into r (id) values (?)', ['keep']);
    return 'value';
  });
  assert.equal(out, 'value');
  await assert.rejects(
    adapter.tx(async () => {
      await adapter.run('insert into r (id) values (?)', ['gone']);
      throw new Error('boom');
    }),
    /boom/,
  );
  const rows = await adapter.all('select id from r order by id');
  assert.deepEqual(rows, [{ id: 'keep' }], 'rollback must undo the failed tx body');
  fs.rmSync(path.dirname(dbPath), { recursive: true, force: true });
});
```

**Pitfall guardrails for this file:** no module-global "current client" variable (concurrent requests would cross-route); no detached fire-and-forget `db.*` inside a tx body (store leaks to a released client — RESEARCH Pitfall 1); nested `db.tx` is currently zero in tree — optional explicit guard only if verified (RESEARCH Pitfall 2, Assumption A2).

---

### `server.js` (route/controller, doc-PUT optimistic-concurrency write)

**Analog:** the doc-PUT route itself plus sibling routes that already use the pg row-lock convention.

**Current doc-PUT tx body — the exact region to change** (`server.js:14378-14439`; key lines):
```js
      outcome = await db.tx(async scope => {
        const row = await db.get('select * from workspaces where id = ?', [ctx.ws.id]);
        if (!row) {
          refusal.code = 'workspaceNotFound';
          return null;
        }
        if (row.revision !== revision) {
          refusal.code = 'workspaceChanged';
          refusal.revision = row.revision;
          return null;
        }
        const storedDoc = JSON.parse(row.doc);
        const next = await docFromClient(doc, storedDoc, row, ctx.membership.role, ctx.membership, createRefusals, timeAck);
        ...
        const t = now();
        await db.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [JSON.stringify(next), t, row.id]);
        ...
        await syncTaskFts(scope, row.id, storedDoc, next);
        ...
        webhookClaims = await enqueueWebhookDeliveries(row.id, next, diffWebhookEvents(storedDoc, next), { authorName: ctx.user?.name || null });
        ...
        if (MAILER.enabled && newNotifs.length) {
          try {
            emailClaims = await queueNotifEmails(row, next, newNotifs);
          } catch (err) {
            logWarn(`email outbox enqueue: ${err.message}`);
          }
        }
        return { row, storedDoc, next, storedFileIds, keptFileIds, newNotifs, t, webhookClaims, emailClaims };
      });
```
Change per `191-RESEARCH.md:262-276`: add `and revision = ?` to the UPDATE (params append `revision`), capture the result, branch `if (upd.changes === 0)` → fresh `select revision` → set `refusal.code`/`refusal.revision` → `return null` **before** `syncTaskFts`, webhook claims, and email claims so a loser performs no side effects (Pitfall 3).

**Refusal-sentinel + post-tx branch pattern (preserve exactly)** (`server.js:14368-14372`, `:14457-14459`):
```js
    const refusal = {};
    ...
    if (refusal.code === 'workspaceNotFound') return fail(res, 404, 'workspaceNotFound', 'Workspace not found');
    if (refusal.code === 'workspaceChanged') return fail(res, 409, 'workspaceChanged', 'Workspace changed elsewhere', { revision: refusal.revision });
    if (!outcome) return fail(res, 404, 'workspaceNotFound', 'Workspace not found');
```
`fail()` shape: `return json(res, status, { error: message, code, ...extra });` (`server.js:7566-7568`). The 409 carries `{ revision }` from the fresh read on the `changes === 0` path.

**Optional pg row-lock parity — copy the sibling convention** (`server.js:9215`, `:14613`):
```js
if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
```
```js
if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);
```
Also at `:14670`, `:14735` on `workspaces`. Apply only as the first statement inside the tx when `backendKind === 'pg'`; the revision predicate remains the authoritative guard on both backends. Because the ambient ALS fix lands first (or the read is routed through `scope`), the existing module-level `db.get`/`db.run` in this body will join the same tx client.

**Route preamble / auth + validation (unchanged — do not move)** (`server.js:14353-14363`):
```js
  if (wsMatch && method === 'PUT') {
    const ctx = await requireWorkspace(req, res, wsMatch[1], 'member');
    if (!ctx) return;
    if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');

    const body = await readJson(req);
    const revision = Number(body?.revision);
    const doc = body?.doc;
    if (!Number.isInteger(revision) || revision < 1) return fail(res, 400, 'missingRevision', 'Missing revision');
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return fail(res, 400, 'missingDocument', 'Missing workspace document');
    if (JSON.stringify(doc).length > MAX_BODY) return fail(res, 413, 'documentTooLarge', 'Workspace document is too large');
```

**Post-commit fan-out stays post-commit** (`server.js:14461-14480`): `runEmailDeliveryPass()`, `sendPushFor()`, `runWebhookDeliveryPass()` fire only on the winner path after the tx resolves.

**`syncTaskFts` signature / contract** (`db-adapter.mjs:883-939`): `export async function syncTaskFts(scope, wsId, storedDoc, next)` — pg branch writes `task_search_projection` via `scope.run`; SQLite writes `task_fts`. Once the doc write shares the tx client, both share commit/rollback (Pitfall 4).

---

### `test/helpers/pg-live.mjs` (test helper, disposable container lifecycle)

**Analog:** composed from `test/helpers/server.mjs` (port probe, pg pool helpers, teardown) + the runbook/gate idiom in `test/pg-matrix.test.mjs` + the docker `execFile` + skip pattern in `test/compose-config.test.mjs`. There is **no existing container-boot helper** — this file is new capability (partial role-match).

**Ephemeral loopback port — reuse verbatim** (`test/helpers/server.mjs:41-50`):
```js
export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}
```
Import it (`import { freePort, withPg, dropPgSchema } from './server.mjs';`) rather than reimplementing.

**pg open→fn→always-close pool discipline — reuse** (`test/helpers/server.mjs:267-281`):
```js
export async function withPg(url, fn) {
  const { Pool, types } = await import('pg');
  types.setTypeParser(20, v => (v === null || v === undefined ? v : Number(v)));
  const pool = new Pool({ connectionString: url, max: 2 });
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}
```
Use it (or a lazy `await import('pg')` `Client`) for the `select 1` readiness poll with a bounded deadline (~30 s, 200 ms interval) — never `sleep`-and-assume (RESEARCH "Don't Hand-Roll").

**Schema reset per test — reuse** (`test/helpers/server.mjs:304-308`):
```js
export async function dropPgSchema(url) {
  await withPg(url, async pool => {
    for (const table of PG_TABLES) await pool.query(`drop table if exists ${table} cascade`);
  });
}
```

**Env-gate idiom (must be resolved before any Docker spawn)** (`test/pg-matrix.test.mjs:35-37`):
```js
/* D-08 gate idiom — the whole matrix is opt-in. */
const url = process.env.POSTGRES_TEST_URL;
const maybe = url ? test : test.skip;
```
Support both `POSTGRES_TEST_URL` (existing idiom — use the supplied server, no Docker spawn) and `PG_LIVE=1` (boot a disposable `postgres:17-alpine` on loopback). When neither is set, tests skip and default `npm test` never touches Docker (RESEARCH Open Q1 / Pitfall 5).

**Docker invocation idiom — `execFile` with args array, no shell interpolation, skip on absence** (`test/compose-config.test.mjs:17,47-69`):
```js
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);
...
  try {
    await execFileAsync('docker', ['compose', 'config', '--quiet'], { env, cwd: ... });
  } catch (err) {
    if (err.code === 'ENOENT') return t.skip('docker compose unavailable');
    ...
  }
```
Use `docker run -d --rm --name <unique> -p 127.0.0.1:<port>:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=postgres postgres:17-alpine`, a unique name (`ps-pg-live-<pid>-<rand>`), best-effort `docker rm -f <name>` pre-clean, readiness poll, `stop()` idempotent `docker rm -f <name>` in `finally` + `--rm` backstop. Never print the connection string / DSN (see Shared Patterns).

**Existing runbook comment to mirror in the header** (`test/pg-matrix.test.mjs:1-9`):
```
docker run -d --name pg-matrix -p 127.0.0.1:5433:5432 \
  -e POSTGRES_PASSWORD=postgres postgres:17-alpine
POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres \
  node --test test/pg-matrix.test.mjs
```

**Return contract (design):** `startLivePg({ gate })` / `withLivePg(fn)` returning `{ url, stop() }`; lazy/gated so importing the module performs zero I/O and zero Docker calls. Reusable by phases 192–195 (`nv-postgres-harness` future requirement).

---

### `test/pg-tx-semantics.test.mjs` (integration test suite)

**Analog:** `test/db-adapter.test.mjs` (adapter-level tx assertions), `test/pg-matrix.test.mjs` (live-pg HTTP boot + gate), and `test/doc-put-merge-integrity.test.mjs` (doc-PUT HTTP fixture shape).

**Suite header + imports + gate** — start from the `pg-matrix` file header and gate (`test/pg-matrix.test.mjs:1-38`):
```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer, login, signup, withPg, dropPgSchema, ROOT } from './helpers/server.mjs';
import * as adapter from '../db-adapter.mjs';
import { searchTerms } from '../search-terms.mjs';

const url = process.env.POSTGRES_TEST_URL;
const maybe = url ? test : test.skip;
```
Extend the gate to the harness (`POSTGRES_TEST_URL` supplied OR `PG_LIVE=1` boots container via `./helpers/pg-live.mjs`); without either, skip with exit 0.

**Live-pg server boot helper — copy** (`test/pg-matrix.test.mjs:76-101`):
```js
async function bootPg(extraEnv = {}) {
  await dropPgSchema(url);
  return startServer({ env: { ...PG_ENV, ...extraEnv } });
}
```
`PG_ENV` pattern (`:42`): `{ DB_URL: url, MASTER_KEY: 'pg-matrix-master-key', REMINDER_TEST_TOKEN: TOKEN }`. `startServer` deletes `DB_PATH` when `DB_URL` is in `env` (`test/helpers/server.mjs:69-77`) so the pg backend is selected. Note `dropPgSchema`'s `PG_TABLES` covers the 14 server schema tables (`server.mjs:286-302`) — index/aux tables (`task_search_projection`, `task_fts`, `fts_meta`, etc.) are created on boot and dropped with the schema; confirm any new table is in the boot `runSchema`.

**HTTP account/workspace fixture — copy** (`test/pg-matrix.test.mjs:84-101` / `test/doc-put-merge-integrity.test.mjs:43-102`):
```js
async function makeOwner(srv, email) {
  const reg = await signup(srv.base, { name: 'Matrix', email, password: GOOD });
  assert.equal(reg.status, 201, `signup ${email}`);
  const { client: c, status } = await login(srv.base, email, GOOD);
  assert.equal(status, 200, `login ${email}`);
  return { c, email };
}
```
Doc-PUT helper shape (`test/doc-put-merge-integrity.test.mjs:71-78`):
```js
async function putDoc(cl, slug, mutate) {
  const read = await cl.get(`/api/workspaces/${slug}`);
  assert.equal(read.status, 200, `doc read ${read.status}`);
  const doc = read.data.doc;
  mutate(doc);
  return cl.put(`/api/workspaces/${slug}`, { revision: read.data.revision, doc });
}
```
For NV6 concurrency: two `putDoc`/direct `PUT /api/workspaces/<slug>` with the **same** revision via `Promise.all`; assert exactly one 200 and one 409 with `code: 'workspaceChanged'` and fresh revision `R+1`; read stored doc/revision via `withPg(url, pool => pool.query('select doc, revision ...'))`. Prefer slicing assertions with literal anchors (the tx-scope-residual discipline) and keep test-only hooks out of `server.js` (RESEARCH Open Q4).

**Adapter-level rollback control (NV1 / rollback consistency) — copy the shape** (`test/db-adapter.test.mjs:100-119`): connect via `adapter.connectDb({ dbUrl: url })`, run a `db.tx` that writes through **module-level** `adapter.run` then throws, assert the row is absent after rejection; mirror the SQLite control "keep" row. For concurrent-tx proof, use a deterministic barrier/deferred between two open txs (RESEARCH Pitfall 6) rather than scheduler luck. For rollback-consistency: `adapter.tx(async scope => { adapter.run(doc update...); adapter.syncTaskFts(scope, ...); throw })` → assert `workspaces.doc` unchanged and `task_search_projection` has zero rows for the workspace.

**Existing SQLite control + gated pg sibling in the same file (idiom)** (`test/db-adapter.test.mjs:634-641`):
```js
const PG_URL = process.env.POSTGRES_TEST_URL;
const pgMaybe = PG_URL ? test : test.skip;
pgMaybe('FTS parity on pg: same scenario, same results as SQLite (SEARCH-03/04, D-12 folded projection)', async () => {
  await ftsParityScenario('pg', { dbUrl: PG_URL });
});
```

**Named red-first cases (per ROADMAP criteria 2–4):** (1) mid-tx throw rolls back module-level-facade write on live pg (row absent; matches SQLite control); (2) concurrent tx bodies do not interleave / open-tx writes invisible until commit; (3) concurrent same-revision doc PUTs → one 200 + one 409 `workspaceChanged`, no lost update, no stale-snapshot deletion, stored revision `R+1`; (4) stale writer affects 0 rows, fresh revision in 409, no `syncTaskFts`/webhook/email side effects; (5) rollback consistency doc+index. All must be named and fail on the unfixed tree (record red output before fixes).

**Teardown:** `after(async () => { await server?.stop(); await stopLivePg?.(); })` matching `test/doc-put-merge-integrity.test.mjs:58-60`; container stop in `finally` per suite (Pitfall 5).

---

### `package.json` (config — optional)

**Analog:** `package.json:7-26` `scripts` block (`"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`). No change is required: `test/*.test.mjs` auto-discovers the new test file and it skips cleanly without the gate. An optional `"test:pg-live"` script is allowed but not mandated (RESEARCH Open Q1). **Do not touch `dependencies`** — pinned to exactly `{ @office-kit/xlsx, pg, web-push }` by `test/db-adapter.test.mjs:643-650`. `engines.node >=24` already covers `node:async_hooks`.

---

## Shared Patterns

### Zero new dependencies
**Source:** `test/db-adapter.test.mjs:643-650`
**Apply to:** all files (no package installs in this phase)
```js
test('package.json runtime dependencies are exactly { pg, @office-kit/xlsx, web-push } ...', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies, ...);
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@office-kit/xlsx', 'pg', 'web-push']);
  assert.equal(pkg.dependencies['@office-kit/xlsx'], '0.27.0');
  assert.equal(pkg.dependencies['web-push'], '4.0.0');
  assert.match(pkg.dependencies.pg, /^\^8\./);
});
```
Use Node built-ins (`node:async_hooks`, `node:test`, `node:child_process`) + existing `pg`.

### `{ changes }` result contract on both backends
**Source:** `db-adapter.mjs:657-668`
**Apply to:** `db-adapter.mjs` (`pgRun`), `server.js` (doc-PUT checks `upd.changes === 0`), `test/pg-tx-semantics.test.mjs` (assert `changes`)
```js
async function pgRun(sql, params) {
  const res = await pool.query(pgRewrite(sql), params);
  return { changes: res.rowCount }; // Pitfall 2: { changes } contract on BOTH backends
}
```
Never assert on raw `rowCount` from the facade; always `upd.changes`.

### pg-only row-lock convention
**Source:** `server.js:9215`, `server.js:14613` (also `:14670`, `:14735`)
**Apply to:** `server.js` doc-PUT (optional parity) — always inside the tx via `scope.get`, guarded by `backendKind === 'pg'`
```js
if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);
```

### Env-gated live-pg test idiom (D-08)
**Source:** `test/pg-matrix.test.mjs:35-37`, `test/copy-sqlite-to-pg.test.mjs:29-30`, `test/backup-s3-e2e.test.mjs:28-30`, `test/db-adapter.test.mjs:637-638`
**Apply to:** `test/pg-tx-semantics.test.mjs`, `test/helpers/pg-live.mjs`
```js
/* D-08 gate idiom — the whole matrix is opt-in. */
const url = process.env.POSTGRES_TEST_URL;
const maybe = url ? test : test.skip;
```
Default `npm test` must skip with exit 0 and never spawn Docker (Pitfall 5). Gate resolved before any container spawn; lazy dynamic import of `pg`.

### Secret hygiene — never print DSNs
**Source:** `test/pg-matrix.test.mjs:18-20`, `test/db-adapter.test.mjs:521-533`
**Apply to:** `test/helpers/pg-live.mjs`, `test/pg-tx-semantics.test.mjs`, `db-adapter.mjs` error paths
```js
const dsn = 'postgres://secret-user:secret-password@127.0.0.1:59999/closeddb';
...
assert.equal(output.includes(dsn), false, 'the DSN must NEVER appear in boot-failure output (T-45-02)');
```
Dummy loopback password only; never log `DB_URL`/`POSTGRES_TEST_URL` values.

### Disposable-resource teardown discipline
**Source:** `test/helpers/server.mjs:167-179` (`stop()`), `test/doc-put-merge-integrity.test.mjs:58-60` (`after`), `test/helpers/server.mjs:275-280` (`withPg` `finally`)
**Apply to:** `test/helpers/pg-live.mjs` (`stop()` idempotent in `finally`, `--rm` backstop, unique name pre-clean), `test/pg-tx-semantics.test.mjs` (`after` stops server + container)
```js
async stop() {
  if (child.exitCode === null) {
    ...
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5_000))]);
    if (child.exitCode === null) child.kill('SIGKILL');
    await exited;
  }
  if (owned) fs.rmSync(dir, { recursive: true, force: true });
}
```

### Test-tooling static pins that must stay green
**Source:** `test/static-db-audit.test.mjs:22-75`, `test/tx-scope-residual.test.mjs:27-189`
**Apply to:** `server.js` / `db-adapter.mjs` edits
- Every `db.get/all/run/tx` call in `server.js` must stay awaited or returned (`static-db-audit:27-40`) — the new `const upd = await db.run(...)` and `await db.get(...)` satisfy this.
- `db.prepare`/`db.exec` count = 0; `collate nocase` count frozen at 8; `rowid` only in the gated invites backfill.
- `tx-scope-residual` slices blocks by literal anchors and asserts no `await db.run(` inside the pinned tx bodies — **do not** change those bodies' scope threading; the ALS adapter fix leaves them green. Consider an optional new static pin that `pgGet`/`pgAll`/`pgRun` consult the ambient client and the doc-PUT UPDATE carries `and revision = ?` (RESEARCH Wave 0 optional).

### No nested `db.tx`; no detached DB work inside tx
**Source:** `191-RESEARCH.md` Pitfalls 1–2 / Assumptions A2–A3 (AST scan: 0 nested in 57 bodies)
**Apply to:** `db-adapter.mjs` (`pgTx` store lifetime), `server.js` doc-PUT (post-commit fan-outs stay after the tx)
An optional `if (txClient.getStore()) throw ...` guard is allowed only after verifying no call site nests.

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `test/helpers/pg-live.mjs` (container-boot portion only) | test helper | process-spawn / readiness-poll | No existing test helper boots a Docker container. Closest partial analogs: `test/helpers/server.mjs` (`freePort`, `withPg`, `dropPgSchema`, teardown), `test/pg-matrix.test.mjs:1-9` (docker runbook + gate idiom), `test/compose-config.test.mjs:47-69` (docker `execFile` + `ENOENT` skip). Planner should follow the RESEARCH Pattern 3 design (`191-RESEARCH.md:286-303`). |

---

## Metadata

**Analog search scope:** repo root (`db-adapter.mjs`, `server.js`, `mcp.js`), `test/` and `test/helpers/`
**Files scanned:** `db-adapter.mjs`, `server.js` (doc-PUT + `for update` siblings), `mcp.js` (read-only ref), `test/helpers/server.mjs`, `test/pg-matrix.test.mjs`, `test/db-adapter.test.mjs`, `test/tx-scope-residual.test.mjs`, `test/static-db-audit.test.mjs`, `test/doc-put-merge-integrity.test.mjs`, `test/copy-sqlite-to-pg.test.mjs`, `test/backup-s3-e2e.test.mjs`, `test/compose-config.test.mjs`, `package.json`
**Tracked-source gate:** `git ls-files` confirmed every named analog is tracked source (no gitignored mirrors)
**Pattern extraction date:** 2026-12-18
