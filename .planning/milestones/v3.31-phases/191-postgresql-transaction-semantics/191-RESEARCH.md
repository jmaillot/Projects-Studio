# Phase 191: PostgreSQL Transaction Semantics - Research

**Researched:** 2026-12-18
**Domain:** PostgreSQL transaction scoping, optimistic-concurrency doc writes, disposable-container live-PG test harness (Node ESM dual-backend adapter)
**Confidence:** HIGH (repo facts verified by reading current files at HEAD `3be94da0`; design recommendation grounded in PostgreSQL 17 docs + a live Node 24 AsyncLocalStorage probe)

## Summary

Phase 191 gives terminal verdicts on two audit leads that only reproduce on a live PostgreSQL backend: **NV1** (`db-adapter.mjs:pgTx.scope-bypass` — module-level `db.get`/`db.run`/`db.all` inside a `db.tx` callback ride a *different* pool client and autocommit outside the transaction) and **NV6** (`server.js:db.tx.put-revision-guard-nonatomic` — the doc-PUT revision guard is an in-process JS compare followed by an unguarded `update ... where id = ?`, so concurrent same-revision PUTs both write and the stale snapshot deletes the winner's creations). Both are verified as **present in the current tree** (line numbers have drifted from the audit base `bbcac375`; current doc-PUT tx is `server.js:14378-14439`, not `:13485`).

The codebase has already been tightened since the audit snapshot: an acorn AST scan of the current tree found **56 `db.tx` bodies in `server.js` + 1 in `mcp.js`**, of which **39 bodies (38 + `mcp.js` `writeDoc`) still make module-level facade calls inside the tx callback**, 12 are scope-only, 6 make no direct db calls, and 0 use nested `db.tx`. Crucially, helper trees called from those bodies (`teamsOfMember`, `syncProfiles`, `queueNotifEmails`, `enqueueWebhookDeliveries`, `enqueueWebhookDelivery`, `emitWebhookEvent`, `logSecurity`, `getStoredNotifPrefs`) also call module-level `db.*`, so rewriting only direct calls would not make the transactions atomic.

**Primary recommendation:** fix at the adapter seam — add a `node:async_hooks` `AsyncLocalStorage` ambient transaction client in `db-adapter.mjs` (entered by `pgTx(client)`; consulted by `pgGet`/`pgAll`/`pgRun` before falling back to `pool.query`) so every module-level facade call inside a pg `db.tx` joins the checked-out client, then add an **authoritative `and revision = ?` predicate** to the doc-PUT update (check `changes === 0` → 409 with the fresh revision), backed by a new opt-in live-PG harness (`test/helpers/pg-live.mjs`, `test/pg-tx-semantics.test.mjs`) using a disposable `postgres:17-alpine` container on loopback, gated off in default `npm test`. This is a **fix**, not an accepted-risk candidate: the defects are deterministic, the fixes are small and portable, and Docker plus the `postgres:17-alpine` image are available on this machine.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|-----------|-------------|----------------|-----------|
| Transaction client checkout / begin / commit / rollback | Database / Storage (`db-adapter.mjs`) | — | `pgTx` already owns the checked-out pool client; ambient tx lookup belongs here so all backends keep one semantic surface (adapter header doctrine). |
| Making module-level `db.*` calls join the tx | Database / Storage (`db-adapter.mjs`) | — | A single adapter branch (`pgGet`/`pgAll`/`pgRun` consulting the ambient client) covers all 39 bodies and helper call trees; per-call-site rewrites are the alternative. |
| Doc-PUT revision concurrency guard | API / Backend (`server.js` doc-PUT route) | Database / Storage (row-level conditional UPDATE) | Route owns the optimistic-concurrency contract/409 response; the DB enforces atomicity via the `where revision = ?` predicate (or `for update` row lock). |
| FTS index consistency with doc write | Database / Storage (`syncTaskFts`, same tx scope) | API / Backend (doc-PUT funnel) | `syncTaskFts` already runs on the tx scope; once the doc write joins the same client, both share commit/rollback. |
| Disposable live-PG container lifecycle | Test infrastructure (`test/helpers/pg-live.mjs`) | — | Dev/CI-only tooling; boots `postgres:17-alpine` on loopback, probes readiness via `pg`, tears down in `finally`; never imported eagerly by default suite. |
| Live-PG verdict tests | Test infrastructure (`test/pg-tx-semantics.test.mjs`) | — | Opt-in gated (`PG_LIVE=1` / `POSTGRES_TEST_URL`), skip cleanly in default `npm test`. |

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NV1 | PostgreSQL mode makes first-party `db.tx` bodies atomic — module-level `db.get`/`db.run`/`db.all` inside a `db.tx` callback join the checked-out client (or all affected bodies use the tx scope). Verdict backed by live local PG observation: mid-tx throw rolls back every write; concurrent tx bodies do not interleave. Fixed with named red-first test, or accepted-risk with observed rationale. | Root cause confirmed in `db-adapter.mjs:653-664` + `769-786` vs `733-753`; 39 module-level-only tx bodies counted at HEAD; deep helper trees also use module-level `db.*`; recommendation: `AsyncLocalStorage` ambient client in the adapter, one branch site. Live test design + red-first names in `## Validation Architecture`. |
| NV6 | On PostgreSQL, concurrent same-revision doc PUTs commit exactly one winner — no lost update, no stale-snapshot wholesale deletion, search index/doc consistent on rollback. Verdict backed by live local PG concurrent test; fixed with revision predicate or row lock plus named red-first test, or accepted-risk with observed rationale. | Current doc-PUT body verified at `server.js:14378-14439` (module-level read/compare/update, no revision predicate); conditional UPDATE semantics verified against PostgreSQL 17 docs (`[CITED: postgresql.org/docs/17/transaction-iso.html]`); existing `for update` sibling pattern at `server.js:9215`, `14613`; rollback consistency test design included. |

**Requirements text source** `[VERIFIED: .planning/REQUIREMENTS.md:13-14]`:
> `- [ ] **NV1** (`db-adapter.mjs:pgTx.scope-bypass`): PostgreSQL mode makes first-party `db.tx` bodies atomic — module-level `db.get`/`db.run`/`db.all` calls inside a `db.tx` callback join the checked-out transaction client (or all affected bodies use the tx scope). Verdict backed by a live local PostgreSQL observation: a mid-tx throw rolls back every write, and concurrent tx bodies do not interleave. Fixed with a named regression test failing without the fix, or accepted-risk with observed rationale.`
> `- [ ] **NV6** (`server.js:db.tx.put-revision-guard-nonatomic`): On PostgreSQL, concurrent same-revision doc PUTs commit exactly one winner — no lost update and no stale-snapshot wholesale deletion of concurrent creations, and search index/doc stay consistent on rollback. Verdict backed by a live local PostgreSQL concurrent test; fixed with a revision predicate or row lock plus a named regression test failing without the fix, or accepted-risk with observed rationale.`

**Phase success criteria source** `[VERIFIED: .planning/ROADMAP.md:49-59]`:
> `**Goal**: On the PostgreSQL backend, first-party db.tx bodies are genuinely atomic — module-level db.get/db.run/db.all calls inside a db.tx callback join the checked-out transaction client (or every affected body uses the tx scope), a mid-transaction throw rolls back every write, and concurrent same-revision doc PUTs commit exactly one winner with no lost update and no stale-snapshot wholesale deletion — validated against a live local PostgreSQL container.`
> Criteria 1–5 include the reusable harness (`postgres:17-alpine` on loopback via Docker, `connectDb({ dbUrl })`, clean teardown, default `npm test` zero live-PG dependency), named red-first regression tests failing without the fix, and `npm test` / `npm run lint` / `npm run format:check` / `npm run build` exit 0.

## Project Constraints (from AGENTS.md)

- **Release tagging (mandatory for code-bearing pushes):** any change outside `.planning/` requires a new tag on the pushed `main` commit before the session ends; determine next version from `git tag --list 'v*' --sort=-v:refname | head -1`; bugfix/docs/small tweaks bump patch (tags have no patch component, e.g. `v3.18` → `v3.18.1`), new feature/phase bumps minor; always tag by explicit commit SHA (never `HEAD~1`); keep `package.json` `version` in sync; confirm publish with `gh run list --repo jmaillot/Projects-Studio --limit 1`. (Phase 191 is code-bearing: `db-adapter.mjs`, `server.js`, tests.)
- **Definition of done (global AGENTS):** task is finished only if build/tests/lint pass or the failure is documented with cause; verification commands must be cited with results; update project docs at phase end; no opportunistic fixes outside scope (note observations instead); don't present invented APIs as fact — verify against source/docs.
- **Zero new dependencies (repo invariant):** runtime deps are pinned to exactly `{ pg, @office-kit/xlsx, web-push }` by `test/db-adapter.test.mjs:643-650`; do not add testcontainers or any other package. Use Node built-ins (`node:async_hooks`, `node:test`, `node:child_process`) + existing `pg`.
- **Test command shape:** `npm test` = `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (`[VERIFIED: package.json:21]`); any new `test/*.test.mjs` file is auto-discovered, so its live-PG tests must skip cleanly when opt-in env is absent.
- **Existing opt-in live-PG idiom (D-08):** gate on env and use `maybe = url ? test : test.skip`; never print `DB_URL` / `POSTGRES_TEST_URL` values (secret hygiene, `[VERIFIED: test/pg-matrix.test.mjs:18-20,35-42]`).
- **Worktree/execution mode:** `.planning/config.json` sets `workflow.use_worktrees: false` (sequential on `main`), `workflow.code_review: true`; `nyquist_validation` key absent → treat validation as enabled.

## Standard Stack

### Core
| Library / Tool | Version | Purpose | Why Standard |
|----------------|---------|---------|--------------|
| `node:async_hooks` `AsyncLocalStorage` | Node built-in (Node v24.21.0, `engines.node >=24`) | Carry the checked-out pg tx client through async call chains so module-level facade calls resolve to it | Zero dependency; per-async-context isolation verified by probe this session; standard Node pattern for request/transaction-scoped clients. |
| `pg` | `^8.23.1` (existing runtime dependency) | Pool + checked-out client (`pool.connect`, `client.query`) and test-side readiness probes | Already the app's only DB driver; already dynamic-imported for pg backend. |
| `node:test` + `node:assert/strict` | Node built-in | Live-PG verdict suites and static pins | Existing test framework; no config file. |
| Docker CLI + `postgres:17-alpine` image | Docker `29.10.2`; image cached locally (`3540c0362c80`) | Disposable loopback PostgreSQL for NV1/NV6 observations | Required by ROADMAP success criterion 1; image already on this machine. |

**Version verification** `[VERIFIED: package.json:21,28-30,41-45]`:
> `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs",`
> `"engines": { "node": ">=24" }`
> `"dependencies": { "@office-kit/xlsx": "0.27.0", "pg": "^8.23.1", "web-push": "4.0.0" }`

Environment probes this session: `node --version` → `v24.21.0`; `npm --version` → `11.19.0`; `docker --version` → `Docker version 29.10.2, build 57d3ebd`; `docker image ls postgres` includes `postgres:17-alpine`; `docker ps` succeeded with zero running containers; `docker manifest inspect postgres:17-alpine` reachable (`[VERIFIED: shell probes this session]`).

### Supporting
| Library / Tool | Version | Purpose | When to Use |
|----------------|---------|---------|-------------|
| `test/helpers/server.mjs` (`startServer`, `withPg`, `dropPgSchema`, `signup`, `login`, `client`, `freePort`) | repo | Boot server on pg (`DB_URL` env selects pg and strips `DB_PATH`), shared pool helper, schema drop | NV6 HTTP-level tests and harness readiness probes |
| `db-adapter.mjs` exports (`connectDb`, `runSchema`, `tx`, `get/all/run`, `syncTaskFts`, `searchTasks`, `close`) | repo | Adapter-level NV1/NV6 tests and rollback-consistency fixture | Live-PG adapter tests |
| `acorn` | `^8.19.0` (dev dependency) | Optional AST static audit of tx bodies / pin count | Only if planner wants a static pin alongside live tests |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `AsyncLocalStorage` ambient client in adapter | Rewrite all 39 module-level-only tx bodies to thread `scope` | Far larger diff; still incomplete unless every helper (`teamsOfMember`, `syncProfiles`, `queueNotifEmails`, `enqueueWebhookDeliveries`, `enqueueWebhookDelivery`, `emitWebhookEvent`, `logSecurity`, `getStoredNotifPrefs`, etc.) is threaded too. Keep `scope` explicit for `syncTaskFts`; ALS covers the rest. |
| `AsyncLocalStorage` ambient client | Module-global `activeTxClient` variable | Unsafe: concurrent requests share the variable and cross-route statements onto the wrong client/tx. Per-async-context isolation is required. |
| Conditional `where revision = ?` predicate | `select ... for update` row lock only (pg branch) | Row lock is pg-only and still requires tx-scoped read/write; predicate is portable to SQLite and is the authoritative guard (0 rows affected on stale revision). Best: predicate primary + optional pg row lock for parity/wasted-work avoidance (see Pattern 2). |
| `testcontainers`-style library | Direct `docker run` via `node:child_process` | Adding a package trips the runtime-deps pin and violates zero-new-deps; direct Docker CLI + `pg` probe is sufficient and matches existing runbooks (`test/pg-matrix.test.mjs:5-9`). |
| New test framework | `node:test` | Already in use; no install; `test/*.test.mjs` auto-discovery. |

**Installation:** none. No new packages are installed in this phase.

## Package Legitimacy Audit

No external packages are installed in this phase — zero changes to `package.json` dependencies (`test/db-adapter.test.mjs:643-650` pins the exact dependency set). Existing `pg` and all test tooling are already vetted in the repository. Package Legitimacy Gate: not applicable.

## Architecture Patterns

### System Architecture Diagram

```
HTTP / MCP / timer request
        │
        ▼
db.tx(async scope => { ... })                    [outer call: no ambient client]
        │
        ▼
pgTx(fn)  [db-adapter.mjs:733-753]
  ├─ client = await pool.connect()               checked-out dedicated client
  ├─ client.query('begin')
  ├─ AsyncLocalStorage.run(client, () => fn(scope))
  │        │
  │        ├─ explicit scope.get/all/run ────────► client.query(...)   (same client)
  │        ├─ module-level db.get/all/run ───────► pgGet/pgAll/pgRun check ALS store
  │        │                                        ├─ store present ──► client.query(...)
  │        │                                        └─ no store ──────► pool.query(...)
  │        ├─ helpers (docFromClient, syncProfiles,
  │        │  queueNotifEmails, enqueueWebhookDeliveries,
  │        │  logSecurity, ...) via db.* ────────► same ambient client
  │        └─ syncTaskFts(scope, ...) ────────────► same client
  ├─ fn throws ──► client.query('rollback') ─────► every write rolled back
  └─ fn resolves ─► client.query('commit') ──────► all writes commit together
        │
        └─ finally: client.release()
```

**NV6 doc-PUT write path (target design):**
```
PUT /api/workspaces/:slug  (server.js:14353)
  └─ db.tx(async scope => {
       row   = db.get('select * from workspaces where id = ?')     [tx client; see Pattern 2]
       if row.revision !== revision → refusal workspaceChanged   (fast path)
       next  = docFromClient(...)                                  [reads join same tx]
       upd   = db.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?')
               ├─ changes === 1 ──► winner: syncTaskFts(scope,...) ; webhooks/email claims ; return payload
               └─ changes === 0 ──► conflict: read fresh revision → return null with refusal workspaceChanged → 409
     })
  └─ post-commit: email/push/webhook delivery passes, file unlink, 200 { revision: R+1, updatedAt, ... }
```

### Recommended Project Structure
```
db-adapter.mjs                       # add AsyncLocalStorage ambient client in pgGet/pgAll/pgRun + pgTx
server.js                            # doc-PUT tx: revision predicate on UPDATE (+ fresh revision on conflict)
test/
├── helpers/
│   ├── server.mjs                   # existing (reuse withPg, dropPgSchema, startServer, seed helpers)
│   └── pg-live.mjs                  # NEW: disposable postgres:17-alpine container harness (opt-in, lazy)
├── pg-tx-semantics.test.mjs         # NEW: NV1 + NV6 live-PG verdict tests (skip by default)
├── pg-matrix.test.mjs               # existing opt-in matrix (runbook + gate idiom reference)
├── db-adapter.test.mjs              # existing SQLite controls; deps pin; pg FTS parity (gated)
├── tx-scope-residual.test.mjs       # existing static scope pins (must stay green)
└── static-db-audit.test.mjs         # existing server.js static audit (awaited facade calls)
```

### Pattern 1: Ambient Transaction Client via `AsyncLocalStorage` (NV1 recommendation)

**What:** In `db-adapter.mjs`, create one module-level `AsyncLocalStorage` (`txClient = new AsyncLocalStorage()`). `pgTx` runs the callback inside `txClient.run(client, () => fn(scope))`. `pgGet`, `pgAll`, `pgRun` first read `txClient.getStore()`; if a client is present they query that client, otherwise `pool.query`. SQLite path unchanged (single `DatabaseSync` connection already means module-level calls inside `sqliteTx` join the open transaction).

**Why it works / verified isolation:** Node probe this session confirmed per-async-context isolation: two concurrent `als.run('clientA'...)` / `als.run('clientB'...)` async tasks each read only their own store after awaits, and store is `undefined` afterwards (`[VERIFIED: node --input-type=module probe this session]`).

**Exact code touchpoints to change** `[VERIFIED: db-adapter.mjs:653-664,733-753,769-786]` (verbatim current code):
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
```js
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
```js
export async function get(sql, params = []) {
  return backendKind === 'pg' ? pgGet(sql, params) : sqliteRows(sqlite.prepare(sql).get(...params));
}
export async function all(sql, params = []) {
  return backendKind === 'pg'
    ? pgAll(sql, params)
    : sqlite
        .prepare(sql)
        .all(...params)
        .map(sqliteRows);
}
export async function run(sql, params = []) {
  return backendKind === 'pg' ? pgRun(sql, params) : sqliteRun(sql, params);
}
export async function tx(fn) {
  if (backendKind === 'pg') return pgTx(fn);
  return sqliteTx(() => sqliteTxScope(fn));
}
```

**Proposed shape (design, not yet in tree):**
```js
import { AsyncLocalStorage } from 'node:async_hooks';
const txClient = new AsyncLocalStorage();

async function ambientQuery(sql, params) {
  const client = txClient.getStore();
  return (client ?? pool).query(pgRewrite(sql), params);
}
async function pgGet(sql, params) {
  return (await ambientQuery(sql, params)).rows[0];
}
async function pgAll(sql, params) {
  return (await ambientQuery(sql, params)).rows;
}
async function pgRun(sql, params) {
  const res = await ambientQuery(sql, params);
  return { changes: res.rowCount };
}
// in pgTx, inside the try after 'begin':
const out = await txClient.run(client, () => fn(scope));
```
Keep `scope` methods on the same `client` (explicit callers like `syncTaskFts(scope, ...)` and `updateDoc(..., { scope })` are unaffected; both resolve to the same check-out client). `pool.query` remains the outside-tx path. Do **not** replace the checked-out-client pattern with `pool.query('BEGIN')` — the existing comment forbids it (`db-adapter.mjs:731-732`).

**Coverage proof (current tree, AST scan this session):** 56 `db.tx` bodies in `server.js` — 38 module-level-only, 12 scope-only, 6 no direct db calls, 0 both, 0 nested — plus 1 module-level-only body in `mcp.js` (`writeDoc`, `[VERIFIED: mcp.js:455-497]`). The 38 module-level-only ranges in `server.js` include: `3765-3786, 3841-3864, 6527-6547, 6605-6619, 6683-6709, 6895-6926, 6986-7001, 7097-7129, 7267-7315, 7356-7365, 7475-7497, 8419-8424, 8471-8489, 8613-8631, 8663-8681, 8697-8715, 9511-9519, 9602-9629, 9654-9685, 9721-9748, 9854-9882, 9926-9946, 9977-10046, 10602-10626, 10660-10680, 10749-10768, 10879-10931, 10999-11018, 11035-11055, 11230-11251, 11347-11375, 11534-11559, 11582-11601, 14378-14439, 14550-14557, 14834-14851, 15543-15567, 15715-15745` (`[VERIFIED: acorn AST scan of server.js/mcp.js this session]`). Note the drift vs. NEEDS-VALIDATION's "47 bodies / 55 total" (audit base `bbcac375`): phases 186–190 converted several bodies to explicit `scope` calls (`test/tx-scope-residual.test.mjs` is the static contract for those). Also note that deep helper functions called from tx bodies use module-level `db.*` — e.g. `teamsOfMember` `[VERIFIED: server.js:1799-1805]`, `syncProfiles` `[VERIFIED: server.js:6199-6206]`, `queueNotifEmails` `[VERIFIED: server.js:3379-3388]`, `enqueueWebhookDelivery`/`enqueueWebhookDeliveries` `[VERIFIED: server.js:4017-4030,4067-4069]`, `logSecurity` `[VERIFIED: server.js:7960-7962]` — which is why the adapter-level fix is preferred over call-site rewrites.

### Pattern 2: Authoritative Revision Predicate on Doc-PUT (NV6 recommendation)

**Current code** `[VERIFIED: server.js:14378-14406,14458]` (verbatim):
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
        ...
        const t = now();
        await db.run('update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ?', [JSON.stringify(next), t, row.id]);
```
> `if (refusal.code === 'workspaceChanged') return fail(res, 409, 'workspaceChanged', 'Workspace changed elsewhere', { revision: refusal.revision });`

Both `db.get` and `db.run` here are module-level (pool outside tx today), the compare is in JS, and the UPDATE has no revision predicate. `syncTaskFts(scope, row.id, storedDoc, next)` at `:14413` uses the tx scope, so today the index and the doc live in different commit domains. The same split exists in `mcp.js` `writeDoc` `[VERIFIED: mcp.js:494-495]` (`db.run(... revision = revision + 1 ... where id = ?)` followed by `syncTaskFts(scope, ...)`).

**Recommended minimal fix (portable, both backends):**
```js
// keep fast-path JS compare for a cheap 409, then make the write authoritative
const upd = await db.run(
  'update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?',
  [JSON.stringify(next), t, row.id, revision],
);
if (upd.changes === 0) {
  const fresh = await db.get('select revision from workspaces where id = ?', [row.id]);
  refusal.code = fresh ? 'workspaceChanged' : 'workspaceNotFound';
  refusal.revision = fresh?.revision ?? undefined;
  return null; // no writes performed (syncTaskFts / claims must run only on the winner path)
}
```
Place this UPDATE **before** `syncTaskFts`, `enqueueWebhookDeliveries`, and `queueNotifEmails`, and bail out on `changes === 0` so a loser never writes index rows, webhook claims, or email claims. `db.run` returns `{ changes }` on both backends `[VERIFIED: db-adapter.mjs:661-667]`.

**Why the predicate is sufficient on PostgreSQL (verified against PG 17 docs):** `[CITED: https://www.postgresql.org/docs/17/transaction-iso.html]`
> "if a target row might have already been updated ... by another concurrent transaction ... the would-be updater will wait for the first updating transaction to commit or roll back ... If the first updater commits, the second updater will ... attempt to apply its operation to the updated version of the row. The search condition of the command (the WHERE clause) is re-evaluated to see if the updated version of the row still matches the search condition."
Under default READ COMMITTED, two concurrent `where id = ? and revision = R` updates serialize on the row: first commits `revision = R+1`; second re-evaluates the predicate against `R+1`, matches 0 rows (`changes === 0`), so exactly one winner. The fresh `select revision` after the 0-row update sees the committed winner's value (each statement in READ COMMITTED starts a new snapshot per the same doc). On SQLite, `sqliteTx` already serializes writers via `begin immediate` + the `sqliteTxTail` mutex `[VERIFIED: db-adapter.mjs:682-729]`, so the predicate is a portable second line of defense.

**Optional pg row-lock parity:** sibling routes already take `select ... for update` on pg before read-modify-write — `[VERIFIED: server.js:9215]` `if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);` and `[VERIFIED: server.js:14613]` `if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);` (also `:14670`, `:14735`). The doc-PUT can add the same `select id from workspaces where id = ? for update` before the read when `backendKind === 'pg'` (and must read via the tx client — ALS makes the existing `db.get` join it). This avoids running `docFromClient` on a doomed merge and matches route conventions; the predicate should still remain as the authoritative write guard. If both are added, the loser blocks on the lock, then reads the fresh revision at the early check and returns `workspaceChanged` without needing the predicate path; keep the predicate anyway for defense-in-depth if the lock is ever removed.

**Do not** rely on the JS `row.revision !== revision` alone; **do not** use `update ... where id = ?` without the predicate.

### Pattern 3: Reusable Disposable Live-PG Harness

**What:** `test/helpers/pg-live.mjs` exporting a lazy harness (e.g. `withLivePg(fn)` / `startLivePgContainer()`):
1. Gate before any Docker spawn — e.g. `PG_LIVE=1` or an existing `POSTGRES_TEST_URL`; when absent, tests skip (`test.skip`), so default `npm test` never touches Docker/network.
2. Pick an ephemeral loopback port with `freePort()` (from `./server.mjs:41-50`).
3. `docker run -d --rm --name <unique> -p 127.0.0.1:<port>:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=postgres postgres:17-alpine` via `child_process.execFile`/`spawn` (args array, no shell interpolation; unique name e.g. `ps-pg-live-<pid>-<rand>`; best-effort `docker rm -f <name>` first to clear a stale container).
4. Readiness: poll with a `pg` `Client`/`Pool` (`select 1`) until success, bounded deadline (e.g. 30s, 200ms interval); do not sleep-then-assume and do not print the connection string.
5. Return `{ url: 'postgres://postgres:postgres@127.0.0.1:<port>/postgres', stop() }`; `stop()` runs `docker rm -f <name>` idempotently (teardown in `finally`; also clean up on `process` exit / `t.after` where possible).
6. Reuse `withPg`/`dropPgSchema` from `test/helpers/server.mjs` for per-test schema reset (`[VERIFIED: test/helpers/server.mjs:263-281,304-308]`).

**Reuse evidence:** the existing opt-in pg matrix documents the container runbook and gate idiom `[VERIFIED: test/pg-matrix.test.mjs:1-9,35-42]`:
> `docker run -d --name pg-matrix -p 127.0.0.1:5433:5432 \`
> `  -e POSTGRES_PASSWORD=postgres postgres:17-alpine`
> `const url = process.env.POSTGRES_TEST_URL;`
> `const maybe = url ? test : test.skip;`
and `startServer` already selects the pg backend when `DB_URL` is in env (deletes `DB_PATH`, skips SQLite operator seeding) `[VERIFIED: test/helpers/server.mjs:69-73,140]`.

**Harness reuse beyond 191:** phases 192–195 are independent units but future CI/other pg validation (`.planning/REQUIREMENTS.md` future requirement `nv-postgres-harness`) can consume the same helper.

### Anti-Patterns to Avoid
- **JS-only read-compare-write guard:** non-atomic under READ COMMITTED and when reads/writes ride separate pool clients; always guard the write (`where ... and revision = ?`) or lock the row.
- **Rewriting only direct `db.*` calls in the 39 tx bodies:** helper call trees still escape the tx (see helper list above); atomicity requires either full scope threading through helpers or the adapter-level ambient client.
- **Module-global "current tx client" variable:** concurrent requests would clobber each other's client; use `AsyncLocalStorage`.
- **`pool.query('BEGIN')` instead of checked-out client:** explicitly forbidden by the adapter's own comment (`db-adapter.mjs:731-732`) — `BEGIN` on a pooled connection is not bound to subsequent queries.
- **Booting Docker at module import or when env gate is absent:** breaks default `npm test` zero-live-PG requirement and offline CI.
- **Asserting on `rowCount` from the facade:** facade returns `{ changes }` on both backends; use `upd.changes`.
- **Logging DSNs:** never print `DB_URL` / `POSTGRES_TEST_URL` / connection strings (existing secret-hygiene tests, `test/pg-matrix.test.mjs:18-20,169`).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Propagating tx client to module-level facade calls | Per-call-site scope threading / custom request context | `node:async_hooks` `AsyncLocalStorage` in `db-adapter.mjs` | Built-in per-async-context store; one adapter seam covers 39 bodies + helper trees; zero deps. |
| Atomic revision concurrency | In-process mutex/map of workspace revisions, retry loops in JS | SQL conditional UPDATE `and revision = ?` (plus optional pg `for update` row lock) | Correct across multiple server processes/instances; PG READ COMMITTED re-evaluates the WHERE on the updated row. |
| Container readiness wait | `sleep 2000` guesses | Poll `pg` client `select 1` with deadline | Container start time varies; existing harness uses readiness loops with deadlines. |
| Ephemeral port selection | Hard-coded `5433` | `freePort()` from `test/helpers/server.mjs:41-50` | `--test-concurrency=2` can run test files in parallel; hard-coded ports collide. |
| Schema reset for live tests | Custom truncate list | `dropPgSchema(url)` from `test/helpers/server.mjs:304-308` | Existing reverse-dependency table drop list; avoids FK cascade issues. |
| SQL dialect translation | New SQL variants in route tests | Existing `toPgSql` rewrite layer / portable common SQL | Adapter owns dialect (`db-adapter.mjs` header); route SQL stays portable. |

## Common Pitfalls

### Pitfall 1: `AsyncLocalStorage` store leaks into detached fire-and-forget promises
**What goes wrong:** A promise created inside `db.tx` but not awaited can outlive `commit`/`rollback`; when it later calls `db.*`, ALS returns the released client, and `client.query` throws (or worse, races on a client returned to the pool).
**Why it happens:** Async resources inherit the store at creation time; `client.release()` in `finally` returns the connection while the detached chain still holds it.
**How to avoid:** Audit tx bodies for unawaited calls before enabling ALS (current bodies are awaited straight-line; post-commit fan-outs like `runEmailDeliveryPass()`, `runWebhookDeliveryPass()`, `sendPushFor()` are invoked after the `db.tx` resolves, `[VERIFIED: server.js:14467-14480]`). Do not introduce new fire-and-forget calls inside tx bodies; optionally clear/guard by checking store ownership or keep a test covering post-commit hooks.
**Warning signs:** `Client was closed` / `Cannot use a pool after calling end` errors on pg after the fix; works on SQLite only.

### Pitfall 2: Nested `db.tx` creates a second connection/transaction
**What goes wrong:** Calling `db.tx` inside a tx callback checks out a second client and starts a separate transaction (no savepoints); inner commit is independent of outer rollback.
**Why it happens:** `pgTx` doesn't inspect the ambient store.
**How to avoid:** Current tree has **zero** nested `db.tx` (AST scan). Document the constraint and consider an explicit guard: `if (txClient.getStore()) throw new Error('nested db.tx is not supported on pg')` (verify no tests/scripts rely on nesting before adding).
**Warning signs:** pool starvation / deadlocks under load; partial commits on nested error.

### Pitfall 3: Conditional UPDATE conflict path returns stale revision / performs side effects
**What goes wrong:** On `changes === 0`, the code still runs `syncTaskFts`, `enqueueWebhookDeliveries`, or `queueNotifEmails`, or returns the stale `row.revision` in the 409 body.
**Why it happens:** Returning early from inside the tx callback without `return null` + `refusal` wiring; reusing the pre-update `row.revision`.
**How to avoid:** Check `upd.changes === 0` immediately after the UPDATE; set `refusal.code = 'workspaceChanged'` with a **fresh** `select revision`; `return null` so nothing else in the tx body runs; post-tx sentinel handling at `server.js:14457-14459` produces the 409 `{ error, code: 'workspaceChanged', revision }` (verified `fail()` shape `[VERIFIED: server.js:7566-7568]`: `return json(res, status, { error: message, code, ...extra });`).
**Warning signs:** 409 response carries old revision; loser's task appears in search index or webhook deliveries despite 409.

### Pitfall 4: Doc write and `syncTaskFts` split commit domains
**What goes wrong:** Fixing only the revision predicate but leaving `db.run` as a pool query (or only moving `db.run` to scope while helpers stay on pool) keeps the doc write outside the tx; a later throw leaves search index rolled back while doc committed.
**Why it happens:** Doc-PUT mixes module-level `db.get`/`db.run` with `syncTaskFts(scope,...)` (`server.js:14379,14406,14413`; `mcp.js:456,494,495`).
**How to avoid:** Land the ambient client change first (or route both doc read/write through `scope` in doc-PUT), verify both backends; add a rollback-consistency test (doc unchanged + `task_search_projection` empty after forced failure).
**Warning signs:** Live-PG rollback test shows doc updated but search empty (or vice versa).

### Pitfall 5: Default `npm test` accidentally starts Docker or fails when no Docker/PG
**What goes wrong:** New `test/pg-tx-semantics.test.mjs` is auto-discovered by `test/*.test.mjs`; if it boots a container unconditionally, default `npm test` slows down, fails offline/CI, or leaks containers.
**Why it happens:** Top-level harness invocation or missing `test.skip` gate.
**How to avoid:** Resolve gate before any spawn (`const maybe = gate ? test : test.skip`); lazy dynamic import of `pg`; container only when `PG_LIVE=1` (or `POSTGRES_TEST_URL` set); teardown in `finally` + stale-name `docker rm -f` best-effort; never log DSN.
**Warning signs:** `npm test` runtime jump, error `docker: not found` in CI, leftover `ps-pg-live-*` containers.

### Pitfall 6: Concurrency test is timing-flaky (green/red unreliable)
**What goes wrong:** Two `Promise.all` HTTP PUTs might serialize by scheduler luck so the buggy tree sometimes passes, or the fixed tree sometimes sees sequential requests.
**Why it happens:** Lost-update window is between the guard SELECT and the UPDATE; without a barrier both requests may not overlap on every run.
**How to avoid:** Pair the HTTP test with a deterministic adapter-level concurrency test (barrier/deferred between read and write / between two open txs) so red-first proof is deterministic; in the HTTP test send both requests simultaneously with identical revision and assert `[200, 409]` and stored winner state + revision `R+1`; optionally repeat a few iterations. Record red output on current tree before the fix.
**Warning signs:** Test passes on unfixed tree; intermittent failures under `--test-concurrency=2`.

### Pitfall 7: `pool` query vs `client` query parameter/result differences
**What goes wrong:** Ambient helper returns `rows`/`rowCount` shape inconsistently or forgets `pgRewrite`.
**Why it happens:** Duplicating query code instead of one shared helper.
**How to avoid:** One helper (`ambientQuery`) calling `(txClient.getStore() ?? pool).query(pgRewrite(sql), params)`; keep `{ changes: res.rowCount }` exact contract; `pgGet` returns `rows[0]`.
**Warning signs:** `undefined` row fields, `changes` missing, SQL `?` placeholders sent to pg.

### Pitfall 8: Row lock + conditional predicate both applied incorrectly
**What goes wrong:** Using `select ... for update` only on pg while reading through pool (outside tx) or only on SQLite branch causes inconsistent behavior across backends; or taking lock in a different tx than the write.
**Why it happens:** Mirroring the `for update` sibling pattern without the tx-client fix.
**How to avoid:** Apply lock only after the ambient tx fix (or via `scope.get`), keep the revision predicate portable on both backends, and test on live pg + existing SQLite suites.
**Warning signs:** pg requests block/timeout; SQLite behavior diverges from pg.

## Code Examples

### Existing adapter tx scope (reference) — `[VERIFIED: db-adapter.mjs:733-753]`
```js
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

### Existing SQLite tx serialization + rollback control — `[VERIFIED: db-adapter.mjs:682-729]`
`sqliteTxTail` promise-chain mutex serializes one tx at a time (`let sqliteTxTail = Promise.resolve();`), with `begin immediate`, verified commit, rollback-once semantics. Existing SQLite rollback pin `[VERIFIED: test/db-adapter.test.mjs:100-119]`:
> `test('tx returns fn value and rolls back on throw', async () => { ... await assert.rejects(adapter.tx(async () => { await adapter.run('insert into r (id) values (?)', ['gone']); throw new Error('boom'); }), /boom/); ... assert.deepEqual(rows, [{ id: 'keep' }], 'rollback must undo the failed tx body'); });`

### Existing `for update` convention on pg — `[VERIFIED: server.js:9215]`, `[VERIFIED: server.js:14613]`
```js
if (backendKind === 'pg') await scope.get('select 1 from users where id = ? for update', [user.id]);
if (backendKind === 'pg') await scope.get('select id from workspaces where id = ? for update', [ctx.ws.id]);
```

### Proposed NV1 ambient client (design recommendation, not yet in tree)
```js
import { AsyncLocalStorage } from 'node:async_hooks';
const txClient = new AsyncLocalStorage();
const ambientQuery = (sql, params) => (txClient.getStore() ?? pool).query(pgRewrite(sql), params);
// pgGet/pgAll/pgRun use ambientQuery; pgTx wraps `await txClient.run(client, () => fn(scope))`
```

### Proposed NV6 predicate (design recommendation, not yet in tree)
```js
const upd = await db.run(
  'update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?',
  [JSON.stringify(next), t, row.id, revision],
);
if (upd.changes === 0) {
  const fresh = await db.get('select revision from workspaces where id = ?', [row.id]);
  refusal.code = fresh ? 'workspaceChanged' : 'workspaceNotFound';
  refusal.revision = fresh?.revision;
  return null;
}
```

### Existing gated pg test idiom — `[VERIFIED: test/pg-matrix.test.mjs:35-42]`
```js
const url = process.env.POSTGRES_TEST_URL;
const maybe = url ? test : test.skip;
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| All calls sync over `node:sqlite` (Phase <45) | Async dual-backend facade `get/all/run/tx` with pg rewrite layer (`db-adapter.mjs`, Phase 45) | Phase 45 | pg backend added; module-level calls inside tx became a possible bypass because pg uses per-client transactions and `pool.query` for facade. |
| Explicit scope threading fixes for high-risk tx bodies | 12 scope-only bodies (incl. membership/leave/project routes) + static pins in `test/tx-scope-residual.test.mjs` | Phases 186–190 | Reduced module-level-only count from 47 (audit base) to 39 at HEAD; remaining 39 need the adapter-level fix or exhaustive threading. |
| SQLite tx mutex (`sqliteTxTail`) protected doc-PUT concurrency | SQLite still serializes; pg has no serialization → NV6 | always | Revision guard is atomic on SQLite by accident of serialization, not on pg; fix must be a DB-level predicate/row lock. |
| Opt-in `POSTGRES_TEST_URL` matrix (`test/pg-matrix.test.mjs`) with manual `docker run` runbook | Add reusable auto-booting disposable container harness (Phase 191) | this phase | Live-PG verdicts become one-command reproducible; default suite stays zero-live-PG. |

**Deprecated/outdated:**
- NEEDS-VALIDATION line numbers (audit base `bbcac375`): use current tree numbers in plans (`server.js:14378-14439` doc-PUT; workspace delete `:14550-14557`; session revoke `:15543-15567`; `mcp.js:455-497` writeDoc).
- The audit's "47 bodies / 55 total" count is stale (current AST: 56 bodies in `server.js`, 38 module-level-only + 1 in `mcp.js`).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | SQLite behavior is unaffected by an ALS only in the pg branch: module-level facade calls inside `sqliteTx` already run on the single synchronous `sqlite` connection and join the open transaction. | Architecture Patterns / NV1 | If wrong, SQLite tx atomicity could already be broken in a different way; existing rollback test (`test/db-adapter.test.mjs:100-119`) passes, so low risk — verify with existing suite. |
| A2 | No hidden nested `db.tx` exists outside `server.js`/`mcp.js` (scanned repo non-test files found none; AST scan found 0 nested in the 57 bodies). | Pattern 1 / Pitfall 2 | Nested tx guard could break an untested script; omit hard throw or verify all call sites. |
| A3 | No currently-running tx body spawns unawaited fire-and-forget DB work that would outlive the release under ALS. | Pitfall 1 | Hidden detached promise could query a released client on pg; test suite / grep should confirm before merge. |
| A4 | Choosing a DB-level `where revision = ?` predicate (plus optional pg `for update`) is the accepted design; no product-side retry loop is desired (client already handles 409 `workspaceChanged`). | Pattern 2 | If clients expect auto-merge/retry, a server retry could change semantics; existing API contract returns 409 with latest revision, so no retry expected. |
| A5 | Adding a new `test/pg-tx-semantics.test.mjs` file is acceptable and default `npm test` should include it as skipped (consistent with `test/pg-matrix.test.mjs`). | Validation Architecture | Alternative is excluding via script glob; repo idiom is discovery + skip gate. |
| A6 | Env gate name `PG_LIVE=1` (auto-boot container) with `POSTGRES_TEST_URL` override is acceptable; no requirement fixes the variable name. Open for planner/user choice. | Standard Stack / Open Questions | If operator expects existing `POSTGRES_TEST_URL` only, document both; harness can accept both. |
| A7 | Accepted-risk verdict is a fallback only if live-PG validation cannot be run (Docker missing in execution environment), not because the fix is hard. | Summary / Open Questions | If user wants accepted-risk regardless, planner should still run harness where available; here Docker/image verified. |
| A8 | The `postgres:17-alpine` image stays available locally/cached during execution; if removed, `docker run` pulls via network (registry probe verified reachable). | Environment Availability | Slow first pull could hit test timeout; harness should allow generous readiness deadline / pre-pull step. |
| A9 | The fix should not add new runtime dependencies or change `package.json` `dependencies` (pinned by test); no package legitimacy audit needed. | Standard Stack / Package Legitimacy Audit | Adding a dep would fail `test/db-adapter.test.mjs:643-650` and violate project constraint. |

## Open Questions (RESOLVED)

1. **Env gate + command surface for the new harness** — RESOLVED: implemented in 191-01 Task 1 and 191-02 Task 3 as `PG_LIVE=1` (auto-boot disposable container) or `POSTGRES_TEST_URL` (supplied server, no Docker), skip when neither is set, runbook in the test file header; no npm script added.
   - What we know: existing suite uses `POSTGRES_TEST_URL` + `maybe = url ? test : test.skip`; default `npm test` must have zero live-PG dependency; Docker is available locally and image cached.
   - What's unclear: whether the new harness should auto-boot on `PG_LIVE=1` only, or also provide an npm script (e.g. `test:pg-live`) and/or use `POSTGRES_TEST_URL` when supplied.
   - Recommendation: support both — `POSTGRES_TEST_URL` uses that server (existing idiom, no Docker spawn); otherwise `PG_LIVE=1` boots the disposable container; without either, tests skip. Optional npm script not required; document runbook in test header. Confirm with user/planner before locking the name.

2. **NV1 fix mechanism: adapter ALS vs. exhaustive scope threading** — RESOLVED: 191-01 Task 1 implements `AsyncLocalStorage` in `db-adapter.mjs` (pg branch), keeping existing explicit-scope static pins untouched.
   - What we know: 39 module-level-only bodies + helper trees use module-level `db.*`; ALS gives a one-seam fix with verified Node isolation; rewriting bodies is large and still leaks through helpers unless every helper is threaded.
   - What's unclear: whether project doctrine prefers explicit `scope` everywhere (some static tests in `test/tx-scope-residual.test.mjs` pin specific bodies to `scope.run`/`updateDoc(..., {scope})`).
   - Recommendation: implement ALS in `db-adapter.mjs` (pg branch); keep existing explicit-scope static pins untouched (they remain green); add a small adapter unit test or live test proving ambient routing. Do not weaken the existing static pins.

3. **NV6 guard shape: predicate only vs. predicate + pg row lock** — RESOLVED: 191-02 Task 1 implements the authoritative `where id = ? and revision = ?` predicate only (no pg-only `for update` lock added), keeping the diff portable and minimal.
   - What we know: `where id = ? and revision = ?` is portable and sufficient on PG READ COMMITTED per docs; sibling routes use `for update`; `for update` avoids wasted merge/claims on doomed requests.
   - What's unclear: whether the plan should include the optional `for update` read lock as part of the fix or leave it out to keep the diff minimal.
   - Recommendation: predicate is mandatory; add `if (backendKind === 'pg')` row lock before the initial read only if the plan wants parity with sibling routes (and ensure the read is on the tx client via ALS/scope). Both satisfy NV6; red-first test should assert `[200, 409]` and stored state regardless.

4. **Deterministic concurrency test implementation** — RESOLVED: no production test hook added; 191-01 Task 2 adds the adapter-level deterministic deferred-barrier cell and 191-02 Task 1 adds the HTTP-level concurrent same-revision PUT cell.
   - What we know: HTTP-level concurrent PUTs prove end-to-end behavior but can be timing-sensitive; adapter-level barrier test deterministically reproduces the race.
   - What's unclear: whether the planner should add a test-only hook in `server.js` (no existing generic delay seam found for doc-PUT) or keep HTTP test simultaneous plus adapter-level deterministic test.
   - Recommendation: do not add production test hooks for this; include an adapter-level deterministic barrier test replicating the doc-PUT read-compare-update (red on current tree, green after fix) and an HTTP-level concurrent PUT test against the booted server for NV6 acceptance. Record both red and green outputs.

5. **Adjacent write paths (out of NV1/NV6 scope?)** — RESOLVED: 191-02 keeps the fix scoped to the doc-PUT route and records the `mcp.js writeDoc` / `server.js updateDoc` observation in the phase summary for the Phase 196 close ledger.
   - What we know: `mcp.js writeDoc` and `server.js updateDoc` (used by routes/reminders) also do read-modify-write without a revision predicate; NV1's ALS fix makes their statements tx-scoped on pg, but concurrent cross-writer lost updates (e.g., MCP write racing a REST doc-PUT) are not prevented by NV6's doc-PUT predicate alone.
   - What's unclear: whether the campaign wants only NV1/NV6 verdicts or also a note/observation for Phase 196 ledger/close.
   - Recommendation: keep NV6 fix scoped to the doc-PUT route (requirement wording); record the MCP/`updateDoc` observation in the phase summary / open items for the close ledger, do not expand scope silently.

6. **Container teardown on interrupted runs** — RESOLVED: 191-01 Task 1 uses a unique per-run name, best-effort pre-clean, idempotent `stop()` in `after`/`finally`, `--rm` on `docker run`, and documents manual `docker rm -f ps-pg-live-*` cleanup in the header.
   - What we know: `finally` teardown handles normal test failures; a SIGKILL/crash can leave a named container.
   - What's unclear: whether to add a process-exit cleanup hook or rely on unique names + stale-name `docker rm -f` on next run.
   - Recommendation: unique name per run + pre-clean best-effort + `docker rm -f` in `finally` (and `--rm` on `docker run` as a backstop for clean exits) is sufficient; document manual cleanup in test header.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Docker daemon / CLI | Disposable `postgres:17-alpine` container (harness, SG-1) | ✓ | 29.10.2, daemon responding (`docker ps` succeeded) | If Docker unavailable at execution time: run against supplied `POSTGRES_TEST_URL`; otherwise record harness blocked and use accepted-risk only with observed rationale (not recommended — Docker is present here). |
| `postgres:17-alpine` image | Container boot | ✓ (local cache) | image ID `3540c0362c80` (424MB / 118MB) | `docker run` pulls from registry if absent; registry manifest reachable (`docker manifest inspect` succeeded). |
| Node.js | Runtime, `node:test`, `node:async_hooks` | ✓ | v24.21.0 (`engines.node >=24`) | — |
| npm | `npm test` / lint / build | ✓ | 11.19.0 | — |
| `pg` driver | Adapter + harness readiness probes + `withPg` | ✓ | `^8.23.1` in `package.json` (installed in `node_modules`) | — |
| `acorn` (optional) | Optional AST static audit | ✓ | 8.19.0 dev dependency | Not needed for runtime fix; shell/AST scan only for research evidence. |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

`workflow.nyquist_validation` is absent from `.planning/config.json` → treat validation as enabled (`[VERIFIED: .planning/config.json]` has no `workflow.nyquist_validation` key; workflow block contains only `use_worktrees`, `_auto_chain_active`, `code_review`, `test_gate_timeout`).

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| Config file | none — CLI flags in `package.json` script |
| Quick run command | `node --test test/db-adapter.test.mjs` (default SQLite controls; pg test inside skips without `POSTGRES_TEST_URL`); live-PG: `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| NV1 | Mid-tx throw rolls back every module-level facade write on live pg (row absent after rejection; matches SQLite control) | integration (live PG, adapter) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | ❌ Wave 0 (`test/pg-tx-semantics.test.mjs`, `test/helpers/pg-live.mjs`) |
| NV1 | Concurrent tx bodies do not interleave/leak: write via module-level `db.run` inside an open tx is invisible to another connection until commit, and rolled back on throw | integration (live PG, adapter, barrier) | same command | ❌ Wave 0 |
| NV6 | Concurrent same-revision doc PUTs on live pg: exactly one 200 winner + one 409 `workspaceChanged`; no lost update; no stale-snapshot deletion of winner's task; stored revision = R+1 | integration (live PG, HTTP via `startServer({env:{DB_URL}})` + two clients) | same command | ❌ Wave 0 |
| NV6 | Stale revision predicate: stale writer affects 0 rows, 409 returns fresh revision; `syncTaskFts`/webhooks/email claims skipped for loser | integration (live PG, HTTP/DB assertions) | same command | ❌ Wave 0 |
| NV6 | Rollback consistency: doc update + `syncTaskFts(scope, ...)` in one tx, forced throw → `workspaces.doc` unchanged and `task_search_projection` has no rows for the workspace | integration (live PG, adapter) | same command | ❌ Wave 0 |
| Regression (existing) | SQLite tx serialization + rollback control | unit | `node --test test/db-adapter.test.mjs` | ✅ `test/db-adapter.test.mjs:75-119` |
| Regression (existing) | Static tx-scope pins (IN-03/IN-06) and server.js static audit (awaited facade calls, deps pin) | static | `node --test test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs test/db-adapter.test.mjs` | ✅ |
| Regression (existing) | Existing opt-in pg matrix smoke (optional on same live container) | integration (live PG, opt-in) | `POSTGRES_TEST_URL=... node --test test/pg-matrix.test.mjs` | ✅ `test/pg-matrix.test.mjs` |

### Sampling Rate
- **Per task commit:** `node --test test/db-adapter.test.mjs test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs` (fast default suite; no Docker).
- **Per wave merge:** `npm test` (must stay green and skip live-PG cleanly) **and** `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` (live container boots/tears down).
- **Phase gate:** `npm test && npm run lint && npm run format:check && npm run build` exit 0; live-PG NV1/NV6 suite green with red-first evidence captured before the fix (red output recorded, then green).

### Wave 0 Gaps
- [ ] `test/helpers/pg-live.mjs` — disposable `postgres:17-alpine` container boot on loopback via Docker, `pg` readiness probe with deadline, unique name, `finally` teardown; lazy/gated, zero Docker activity on import or when env gate absent; reuse `freePort()` and `dropPgSchema()`.
- [ ] `test/pg-tx-semantics.test.mjs` — NV1/NV6 live-PG tests listed in the map, each behind `maybe = gate ? test : test.skip` (default `npm test` skips with exit 0); named red-first test cases; never print DSNs.
- [ ] Red-first evidence capture workflow: run the new live suite against the **unfixed** tree and record failing output for NV1 and NV6 (e.g. phase summary/log) before applying the `db-adapter.mjs` ALS change and `server.js` predicate; rerun green after.
- [ ] Optional static regression pin if planner wants: a source check that `pgGet`/`pgAll`/`pgRun` consult the ambient client and/or that the doc-PUT UPDATE carries `and revision = ?` (the live tests are the primary red-first proof; avoid over-constraining exact code strings unless helpful).

## Security Domain

Security enforcement is enabled (no explicit `security_enforcement: false`; `.planning/config.json` has no such key).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (unchanged) | Existing session/MFA/OIDC routes untouched; doc-PUT still requires `requireWorkspace(..., 'member')` and `sameOrigin`. |
| V3 Session Management | no (unchanged) | Session revocation tx (`server.js:15543-15567`) becomes atomic via NV1 fix; no session semantics changed. |
| V4 Access Control | yes (preserve) | Doc-PUT authorization (`requireWorkspace` member rank, `sameOrigin`) stays before the tx (`server.js:14353-14356`); conflict path must not leak another workspace's doc/revision (revision for own workspace only). |
| V5 Input Validation | yes (preserve/extend) | Existing `revision` integer ≥1 check (`server.js:14359-14363`); parameterized SQL only; `and revision = ?` parameterized; no string interpolation of user values. |
| V6 Cryptography | no (unchanged) | No new crypto; hashes unaffected. |

### Known Threat Patterns for Node + PostgreSQL stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Lost update / stale-snapshot overwrite on concurrent doc PUT (TOCTOU) | Tampering | Conditional `update ... where id = ? and revision = ?` + check `changes`; optional pg `for update` lock; 409 with fresh revision. |
| Partial commit / phantom writes on mid-tx error (tx scope bypass) | Tampering | Ambient tx client via `AsyncLocalStorage` (checked-out client in `pgTx`), rollback on throw, `syncTaskFts` same client. |
| Cross-request statement routing onto wrong tx client | Tampering / Information disclosure | Per-async-context store (ALS), never module-global client; checked-out client per tx. |
| SQL injection via revision/doc payload | Tampering | Parameterized queries (`?` → `$n` rewrite only; values never concatenated); existing test `toPgSql` pins; keep new SQL parameterized. |
| DSN / credential leakage in test logs or errors | Information disclosure | Never log `DB_URL`/`POSTGRES_TEST_URL`; dummy loopback password; existing secret-hygiene assertions pattern. |
| Pool/client exhaustion or idle-in-transaction from leaked/detached tx work | Denial of Service | `client.release()` in `finally`; no detached DB work inside tx; short tx bodies; `pool` max 10 existing. |
| Concurrent test container name/port collision under parallel test files | Denial of Service (test infra) | `freePort()` + unique container names + `--rm`/best-effort cleanup. |

## Sources

### Primary (HIGH confidence)
- Current repo files read this session (verbatim quotes cited inline with line ranges):
  - `db-adapter.mjs` (header/adapter doctrine, `pgGet/pgAll/pgRun` 653-664, `sqliteTx` 682-729, `pgTx` 731-753, facade 769-786, `connectDb` 1039-1090, `close` 1111-1120, `syncTaskFts` 883-945)
  - `server.js` doc-PUT route (`14353-14502`), `updateDoc` (`6290-6309`), `for update` siblings (`9215`, `14613`, `14670`, `14735`), workspace delete (`14550-14557`), session revocation (`15543-15567`), helper db calls (`1799-1805`, `3062-3066`, `3379-3388`, `4017-4030`, `4067-4069`, `6199-6206`, `7960-7962`), `fail()` (`7566-7568`), `db-adapter` import (`server.js:162-178`)
  - `mcp.js` `writeDoc` (`451-497`)
  - `test/db-adapter.test.mjs` (`75-119`, `530-650`), `test/pg-matrix.test.mjs` (`1-42`, `115-587`), `test/tx-scope-residual.test.mjs` (`1-189`), `test/static-db-audit.test.mjs` (`19-75`), `test/helpers/server.mjs` (`1-316`)
  - `package.json` (`1-46`), `.planning/REQUIREMENTS.md` (`NV1`, `NV6` lines 13-14), `.planning/ROADMAP.md` (`49-59`), `.planning/config.json`
  - `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (`NV1` 7-39, `NV6` 201-235)
- PostgreSQL 17 Documentation — Chapter 13.2 Transaction Isolation (READ COMMITTED re-evaluation of WHERE on concurrent UPDATE, SELECT FOR UPDATE): `https://www.postgresql.org/docs/17/transaction-iso.html`
- Session shell probes: `node --version` (`v24.21.0`), `npm --version` (`11.19.0`), `docker --version` (`29.10.2`), `docker ps`, `docker image ls postgres` (`postgres:17-alpine` cached), `docker manifest inspect postgres:17-alpine` (reachable), acorn AST scan of `server.js`/`mcp.js`, Node `AsyncLocalStorage` isolation probe.

### Secondary (MEDIUM confidence)
- None beyond the above; treatment of `acorn` AST counts and line numbers reflects the working tree at HEAD `3be94da0`.

### Tertiary (LOW confidence)
- None tagged `[ASSUMED]` for core factual claims; design recommendations (ALS shape, predicate snippet, harness gate names) are proposals, not claims about current source and are listed in the Assumptions Log where they encode a choice.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Node 24 `AsyncLocalStorage` API verified by probe; existing `pg` dependency + Docker/image verified by shell probes; no new packages.
- Architecture: HIGH — Current code read line-by-line at HEAD; root causes and call-site inventory confirmed by AST scan; PostgreSQL concurrency semantics cited from official PG 17 docs.
- Pitfalls: MEDIUM-HIGH — Derived from verified code structure + documented PG/ALS behavior; concurrency-test determinism and harness env naming remain open choices (see Open Questions/Assumptions).

**Research date:** 2026-12-18
**Valid until:** 2027-01-17 (30 days; stable Node/PostgreSQL APIs, but repo line numbers shift with each phase — re-read anchors before editing).
