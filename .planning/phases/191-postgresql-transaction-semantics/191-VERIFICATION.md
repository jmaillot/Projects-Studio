---
phase: 191-postgresql-transaction-semantics
verified: 2026-12-18T08:08:22Z
status: human_needed
score: 13/18 must-haves verified
covered_files:
  - .planning/phases/191-postgresql-transaction-semantics/191-01-PLAN.md
  - .planning/phases/191-postgresql-transaction-semantics/191-01-SUMMARY.md
  - .planning/phases/191-postgresql-transaction-semantics/191-02-PLAN.md
  - .planning/phases/191-postgresql-transaction-semantics/191-02-SUMMARY.md
  - db-adapter.mjs
  - server.js
  - test/helpers/pg-live.mjs
  - test/pg-tx-semantics.test.mjs
  - test/static-db-audit.test.mjs
covered_digest: "v2:sha256:9d5b0ebc6b5e6ab1f56d21a47d5450fccaf13bbf6ff0f9cd36609e2ffe4a2d9a"
behavior_unverified: 5
overrides_applied: 0
behavior_unverified_items:
  - truth: "NV1 adjacency edge (flagged backstop): an adjacent transaction started immediately after a committed or rolled-back transaction sees only the committed state — no uncommitted row leaks across the boundary, and a continuation from the previous transaction's async context cannot query the next transaction's client."
    test: "Run a rolled-back transaction, then immediately a fresh transaction from a separate async context; also fire a detached (un-awaited) continuation from inside a finished transaction that calls module-level db.get/run."
    expected: "The new transaction sees only committed rows, and the detached continuation fails loudly with the released-handle guard instead of querying another transaction's client or a released lease."
    why_human: "Backstop predicate with no dedicated live cell. Post-rollback cleanliness and connection reuse are partially observed by the NV1 rollback and CR-01 cells, and the released-handle guard exists in ambientQuery, but no test exercises a detached continuation after pgTx's finally."
  - truth: "NV1 empty edge (flagged backstop): a db.tx callback that performs zero writes commits and returns its callback value cleanly, and an empty result set read through the module-level facade inside a tx returns undefined for get and [] for all without leaving a client checked out."
    test: "Inside a live pg db.tx, call module-level get on a query returning no rows, module-level all on a query returning no rows, and run a zero-write tx returning a sentinel value; then run a following tx."
    expected: "get returns undefined, all returns [], the zero-write tx commits and returns the sentinel, and the pool has no leaked checked-out clients."
    why_human: "Backstop predicate with no dedicated live cell; zero-write commit is only indirectly exercised by the stale-retry route fast path, and empty result-set shapes through the ambient facade inside a tx are not asserted."
  - truth: "NV1 ordering edge (flagged backstop): module-level facade statements inside one tx execute in call order on the single checked-out client and become visible to other connections only after commit, with no statement escaping before the commit boundary."
    test: "Inside one live pg db.tx, issue several module-level facade writes with a barrier between them while an external connection checks visibility, then commit and re-check."
    expected: "Statements apply in call order on the same client, remain invisible externally at every step before commit, and all become visible together after commit."
    why_human: "Backstop predicate; the concurrent-tx cell proves external invisibility before commit for one write per tx, but call-order serialization of multiple module-level statements inside a single tx is not separately exercised."
  - truth: "NV6 idempotency edge (flagged backstop): a client retrying the exact losing payload or replaying an already-committed revision is refused 409 workspaceChanged with the current revision on every retry, applying zero duplicate webhook, email, or index side effects."
    test: "Replay the same stale PUT payload several times in a row and inspect webhook_deliveries / notification/email outbox claim rows as well as task_search_projection."
    expected: "Every retry returns 409 workspaceChanged with the current revision; stored doc/revision, projection rows, and webhook/email claim rows remain unchanged."
    why_human: "Backstop predicate; the stale-retry cell observes one replay and compares doc/revision/projection, but does not assert repeated retries or webhook/email claim-row tables."
  - truth: "NV6 concurrency edge (flagged backstop): beyond the two-request race pinned by the live cell, three or more same-revision concurrent PUTs still elect exactly one 200 winner and N-1 409 conflicts without partial doc interleaving."
    test: "Hold the workspace row lock from an external connection, fire three or more same-revision PUTs concurrently, release the lock, and assert one 200 plus N-1 409s and a doc containing exactly the winner's changes."
    expected: "Exactly one 200 winner, N-1 409 workspaceChanged conflicts with the fresh revision, stored revision R+1, and no partial doc interleaving."
    why_human: "Backstop predicate; the live NV6 race cell pins the two-request case only. The 3+ writer case follows from the same per-row predicate but has no dedicated test."
human_verification:
  - test: "NV1 adjacency edge — adjacent tx after commit/rollback and detached-continuation ambient query"
    expected: "Adjacent tx sees only committed state; detached continuation after tx finish throws the released-handle error instead of querying a released/re-leased client"
    why_human: "Backstop predicate with no dedicated live cell; released-handle guard is present and statically pinned but not runtime-exercised."
  - test: "NV1 empty edge — zero-write tx commits/returns value; empty get/all inside tx return undefined/[] with no leased client left"
    expected: "Zero-write tx resolves with its callback value; module-level get returns undefined and all returns [] inside a pg tx; no leak"
    why_human: "Backstop predicate with no dedicated live cell."
  - test: "NV1 ordering edge — module-level facade statements inside one tx execute in call order and are invisible externally until commit"
    expected: "All statements apply sequentially on the single checked-out client and become visible together only after commit"
    why_human: "Backstop predicate; only single-write external invisibility is observed by the concurrent-tx cell."
  - test: "NV6 idempotency edge — repeated stale replays and webhook/email/claim-row side effects"
    expected: "Every replay returns 409 workspaceChanged with the current revision; doc/revision/projection/webhook/email rows unchanged"
    why_human: "Backstop predicate; live cell covers one replay and doc/revision/projection only."
  - test: "NV6 concurrency edge — 3+ same-revision concurrent doc PUTs"
    expected: "Exactly one 200 and N-1 409 workspaceChanged with fresh revision R+1; no partial interleaving"
    why_human: "Backstop predicate; live cell pins only the two-request race."
---

# Phase 191: PostgreSQL Transaction Semantics Verification Report

**Phase Goal:** live-local-Postgres verdicts for NV1 (db.tx facade-bypass atomicity) and NV6 (doc-PUT revision-guard atomicity) with a reusable disposable-container harness; NV1 and NV6 each reach a terminal verdict (fixed with a named red-first regression test failing without the fix, or accepted-risk with observed rationale).
**Verified:** 2026-12-18T08:08:22Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1 | Reusable live-PG harness boots a disposable `postgres:17-alpine` container on a free loopback port via `docker execFile` when `PG_LIVE=1`, uses a supplied `POSTGRES_TEST_URL` without Docker, tears down in `finally` via idempotent `docker rm -f`, never logs a DSN, and does zero I/O/Docker work at import or with neither gate set | ✓ VERIFIED | `test/helpers/pg-live.mjs` implements `livePgGate()` (35-40), `startLivePg()` (68-139), `withLivePg()` (142-149), unique `ps-pg-live-<pid>-<rand>` name, `freePort()` loopback port, bounded readiness probe with `connectionTimeoutMillis`/`query_timeout`/`statement_timeout` (48-62, 119-136), DSN-safe errors with `{ cause }`; only Node built-ins + `freePort` imported; live run booted and tore down (`docker ps -a --filter name=ps-pg-live-` returned 0 containers); no-gate run created none |
| 2 | Default suite isolation: without `PG_LIVE=1` or `POSTGRES_TEST_URL`, every live cell registers via `test.skip` and `npm test` runs no Docker and exits 0 | ✓ VERIFIED | `test/pg-tx-semantics.test.mjs:23-24` resolves `gate.enabled ? test : test.skip` at import; no-gate `node --test test/pg-tx-semantics.test.mjs` → 7 skipped / 0 fail / exit 0; `pg-live.mjs` has no top-level I/O |
| 3 | NV1 rollback + isolation: module-level `db.get`/`db.run`/`db.all` inside a live pg `db.tx` join the checked-out client via `AsyncLocalStorage`; mid-tx throw rolls back every module-level write; concurrent tx bodies do not interleave or cross-route; fixed with named red-first regression tests | ✓ VERIFIED | `db-adapter.mjs:661-675` (`txClient`, `ambientQuery` resolving guarded store client or pool), `:677-688` (`pgGet`/`pgAll`/`pgRun` via `ambientQuery`), `:810` (`txClient.run(handle, () => fn(scope))`); live cells `NV1: mid-tx throw rolls back every module-level facade write on live pg` and `NV1: concurrent tx bodies do not interleave` both pass in `PG_LIVE=1` run (7/7); RED commit `19e6368a` (test only, `['gone','keep']`) precedes GREEN fix `d1ef1b8a` |
| 4 | NV6 concurrent winner election: on live PostgreSQL, two same-revision doc PUTs produce exactly one 200 and one 409 `workspaceChanged` with fresh revision R+1; stored revision R+1; stored doc contains exactly the winner's task; projection matches stored doc; fixed with a revision predicate + named red-first test | ✓ VERIFIED | `server.js:14431-14445` conditional `update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?`; `upd.changes === 0` reads fresh revision (`select revision from workspaces where id = ?`) and returns null before side effects; live cell `NV6: concurrent same-revision doc PUTs elect one winner` passes; RED commit `c211c1d8` (test only, `[200, 200]`, R+2) precedes GREEN fix `3ba51cd2` |
| 5 | NV6 stale-writer side effects: losing same-revision writer changes no stored doc row, writes no projection rows for its task, and returns before webhook/email claims; 409 carries fresh revision | ✓ VERIFIED | Conflict branch `server.js:14437-14445` returns `null` before `syncTaskFts` (`:14452`), webhook savepoint (`:14469`), email savepoint (`:14483`); live race cell asserts the absent racer task is not in stored doc nor `task_search_projection`; static pin `doc-PUT update carries the revision predicate before index writes (NV6)` pins `conflictIdx < helperIdx` AND `return null` before all three helpers; passes |
| 6 | NV6 rollback consistency: a tx updating doc through module-level facade and calling `syncTaskFts(scope, ...)` then throwing leaves doc/revision unchanged and zero projection rows; non-throwing twin commits both and `searchTasks` finds the new task | ✓ VERIFIED | Live cell `NV1/NV6: rollback keeps workspaces doc and task_search_projection consistent` asserts unchanged doc/revision and 0 projection rows after forced rollback, then revision 2, exactly `['t-new']` in projection and search hit after commit; passes |
| 7 | NV6 immediate stale retry: replaying a committed PUT payload at revision R returns 409 `workspaceChanged` with fresh revision R+1 and changes no stored doc, revision, or projection rows | ✓ VERIFIED | Live cell `NV6: retrying a stale revision is refused idempotently without side effects` snapshots doc string/revision/projection task ids before/after replay and asserts byte-identical; passes |
| 8 | Every fixed lead (NV1, NV6) ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary | ✓ VERIFIED | Git history confirms test-only RED commits `19e6368a` (NV1) and `c211c1d8` (NV6) precede fix commits `d1ef1b8a` and `3ba51cd2`; summaries record RED output and `RED_EVIDENCE_OK`; test files contain the named cells; live run executes all 7 cells on real PostgreSQL |
| 9 | Static regression pins pin the doc-PUT predicate ordering (conflict branch exits before index/webhook/email) and the pg ambient facade (each of pgGet/pgAll/pgRun via ambientQuery, no pool.query, pgTx enters txClient.run, released-handle guard) | ✓ VERIFIED | `test/static-db-audit.test.mjs:31-110`; both tests pass in `node --test test/static-db-audit.test.mjs` (6 pass / 0 fail); WR-03 per-function slices + negative `pool.query` assertion and WR-04 `return null` ordering assertion are present in the code read |
| 10 | Review CR-01 + WR-02 fixed in code: `pgTx` verifies COMMIT command tag and fails closed on aborted transaction (`ROLLBACK`), commit/body failures separated, rollback once per failure mode, original error propagates, poisoned client released with error | ✓ VERIFIED | `db-adapter.mjs:766-854`: body catch rolls back once and rethrows original; commit has its own catch, logs + rollback once; `commitRes.command === 'ROLLBACK'` throws fail-closed error (`:839-848`); `broken && client.release(new Error('pg tx connection poisoned'))` (`:852`); live cell `CR-01: COMMIT of an aborted transaction fails closed` rejects with `/ROLLBACK/`, leaves no residue, and next tx commits cleanly; passes |
| 11 | Review CR-02 fixed in code: in-tx fail-absent blocks are savepoint-confined (portable `scope.savepoint` + `db.inTxSavepoint`), original error rethrown after rollback, SQLite parity, call sites updated in `server.js` | ✓ VERIFIED | `db-adapter.mjs:783-809` (`savepoint` with unique `ps_sp_N`, rollback+release on error, original error rethrown, broken flag on rollback failure), `:808` scope.savepoint, `:866-888` SQLite parity, `:921-928` `inTxSavepoint`; `server.js:14469-14483` doc-PUT webhook/email savepoints, `:4046` `emitWebhookEvent`, `:4100` `resolveMentions`; live cell `CR-02: a failing optional helper inside the doc-PUT tx cannot silently roll back the doc` passes (200 with persisted doc + healthy follow-up PUT) |
| 12 | Review WR-01/WR-05/IN-01/IN-02 fixes: ambient client is a guarded handle with `released` flipped before release; readiness probe connect/query bounded; `after` shadow removed; dead pre-clean removed | ✓ VERIFIED | `db-adapter.mjs:668-675` throws on `store.released`; `:768` handle; `:851-852` flips before release; `pg-live.mjs:48-62` bounded `Pool` probe with `connectionTimeoutMillis`/`query_timeout`/`statement_timeout` and `:130-135` deadline path calls `stop()`; `pg-tx-semantics.test.mjs:67,78` uses `beforeReplay`/`afterReplay`; `pg-live.mjs` has no pre-clean block; lint/format pass |
| 13 | Phase gates: `npm run lint`, `npm run format:check`, `npm run build` exit 0 on settled tree; phase-relevant suites green; no lead remains `needs-validation` | ✓ VERIFIED (phase scope) | `npm run lint` exit 0; `npm run format:check` exit 0; `p191-build.log` shows `✓ built` exit path (build log from executor); quick default subset 68 pass / 0 fail / 1 skipped; live suite 7/7 pass; REQUIREMENTS.md marks NV1/NV6 `[x]`. **Note:** default `npm test` still exits 1 due to 1 pre-existing, phase-unrelated failure at `test/release-identity.test.mjs:89` (3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` moved by archive commit `b6cfeef4` before phase base `ddfea806`) — documented in `deferred-items.md`, zero phase-attributable failures |
| 14 | NV1 adjacency edge (flagged `verification: backstop`) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Backstop predicate; post-rollback cleanliness / connection reuse partially observed (NV1 rollback + CR-01 cells), released-handle guard present and statically pinned, but no test exercises a detached continuation querying after tx finish — see Human Verification #1 |
| 15 | NV1 empty edge (flagged `verification: backstop`) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Backstop predicate; no dedicated cell for zero-write tx return value or empty `get`→`undefined` / `all`→`[]` inside a pg tx — see Human Verification #2 |
| 16 | NV1 ordering edge (flagged `verification: backstop`) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Backstop predicate; external invisibility before commit observed for one write per concurrent tx, but call-order serialization of multiple module-level statements in one tx is not separately exercised — see Human Verification #3 |
| 17 | NV6 idempotency edge (flagged `verification: backstop`) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Backstop predicate; single replay verified (doc/revision/projection unchanged) but repeated retries and webhook/email claim-row tables not asserted — see Human Verification #4 |
| 18 | NV6 concurrency edge (flagged `verification: backstop`) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Backstop predicate; two-request race pinned; 3+ concurrent PUTs have no dedicated cell — see Human Verification #5 |

**Score:** 13/18 truths verified (5 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `db-adapter.mjs` | `AsyncLocalStorage` ambient tx client, `ambientQuery` guarded handle, `pgGet`/`pgAll`/`pgRun` routed, `pgTx` commit verification + savepoint + rollback discipline, `inTxSavepoint`, SQLite parity | ✓ VERIFIED | All present at lines 661-928; wired and live-exercised; no stubs/debt markers |
| `server.js` | doc-PUT conditional revision update, conflict branch before side effects, savepoint-confined fail-absent blocks, `db.inTxSavepoint` facade | ✓ VERIFIED | `:14431-14445` predicate + conflict exit; `:14469-14483`, `:4046`, `:4100` savepoints; `:1121` facade wiring; live NV6/CR-02 cells pass |
| `test/helpers/pg-live.mjs` | `livePgGate`, `startLivePg`, `withLivePg`, disposable container lifecycle, DSN-safe errors | ✓ VERIFIED | 149 lines; bounded readiness probe; idempotent teardown; zero import I/O; live run leaves 0 containers |
| `test/pg-tx-semantics.test.mjs` | Gated live suite with NV1 rollback/isolation, NV6 race/stale-retry, doc+FTS rollback, CR-01/CR-02 cells | ✓ VERIFIED | 7 named cells; skips cleanly without gate; all 7 pass under `PG_LIVE=1` |
| `test/static-db-audit.test.mjs` | Static pins for doc-PUT predicate ordering and ambient pg facade | ✓ VERIFIED | Two new tests, both pass; per-function slices + `return null` ordering pin present |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| `pgTx` | ambient client for module-level facade | `txClient.run(handle, () => fn(scope))` → `ambientQuery` reads `txClient.getStore()` | WIRED | `db-adapter.mjs:668-675, 810`; live NV1 rollback/isolation cells prove behavior |
| `PUT /api/workspaces/:slug` | conditional revision update | `db.tx` → `db.get` → `docFromClient` → `db.run(... where id = ? and revision = ?)` | WIRED | `server.js:14398-14436`; live NV6 race cell proves `[200, 409]`, R+1 |
| `upd.changes === 0` | 409 `workspaceChanged` with fresh revision | fresh `db.get('select revision from workspaces where id = ?')` → `refusal.code/revision` → post-tx sentinel | WIRED | `server.js:14437-14445, 14508`; static pin pins exit before side effects; live race/stale-retry cells pass |
| doc-PUT winner path | `syncTaskFts(scope, ...)` + webhook/email claims | same checked-out tx client; claims savepoint-confined | WIRED | `server.js:14452, 14469-14483`; live doc+FTS rollback cell + CR-02 cell pass |
| `test/pg-tx-semantics.test.mjs` gate | `livePgGate()` → lazy `startLivePg()` → `connectDb({ dbUrl })` / `startServer({ env: { DB_URL } })` | D-08 gate at import, lazy singleton, top-level `after` stop | WIRED | `pg-tx-semantics.test.mjs:23-38, 89-94, 333-336`; live run boots+tears down container |
| `emitWebhookEvent` / `resolveMentions` | ambient tx client fail-absent safety | `db.inTxSavepoint` → ambient store `savepoint` | WIRED | `server.js:4046, 4100`; `db-adapter.mjs:921-928`; live CR-02 cell exercises failing `webhook_hooks` query |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `db-adapter.mjs` pg facade | rows / `{ changes }` | `ambientQuery` → checked-out pool client (in tx) or `pool.query` (outside) — real SQL through `pgRewrite` | Yes | ✓ FLOWING |
| `server.js` doc-PUT route | `row`, `upd.changes`, `fresh.revision`, `next` | real `select * from workspaces`, conditional UPDATE, fresh revision SELECT, `docFromClient` | Yes | ✓ FLOWING |
| `test/pg-tx-semantics.test.mjs` assertions | stored doc/revision/projection rows | external `withPg` live PostgreSQL queries + HTTP responses | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| No-gate suite isolation | `node --test test/static-db-audit.test.mjs test/pg-tx-semantics.test.mjs` | 13 tests: 6 pass, 7 skipped, 0 fail, exit 0 | ✓ PASS |
| Live PostgreSQL suite (disposable container) | `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | 7 tests, 7 pass, 0 skipped, 0 fail, exit 0 (~11.4s); 0 `ps-pg-live-*` containers left | ✓ PASS |
| Quick default regression subset | `node --test test/db-adapter.test.mjs test/tx-scope-residual.test.mjs test/doc-put-merge-integrity.test.mjs test/webhook-routes.test.mjs` | 69 tests: 68 pass, 1 skipped, 0 fail, exit 0 | ✓ PASS |
| Lint | `npm run lint` | exit 0 | ✓ PASS |
| Format | `npm run format:check` | exit 0, all matched files Prettier-clean | ✓ PASS |
| Red-first commit ordering | `git show --stat 19e6368a d1ef1b8a c211c1d8 3ba51cd2` | test-only RED commits precede their fixes (NV1: `19e6368a`→`d1ef1b8a`; NV6: `c211c1d8`→`3ba51cd2`) | ✓ PASS |
| Debt-marker scan | `grep -nE "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER\|placeholder" db-adapter.mjs server.js test/helpers/pg-live.mjs test/pg-tx-semantics.test.mjs test/static-db-audit.test.mjs` | 0 matches | ✓ PASS |
| Leaked container check | `docker ps -aq --filter name=ps-pg-live- \| wc -l` | 0 | ✓ PASS |

### Probe Execution

No probe scripts declared for this phase — Step 7c SKIPPED (live test suite + static pins serve as deterministic evidence).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| NV1 | 191-01, 191-02 | PostgreSQL `db.tx` bodies atomic: module-level `db.get/run/all` join checked-out tx client; mid-tx throw rolls back every write; concurrent tx bodies do not interleave; fixed with named red-first regression test | ✓ SATISFIED | Ambient client `db-adapter.mjs:661-810`; named live cells pass; RED→GREEN commits `19e6368a`→`d1ef1b8a`; REQUIREMENTS.md `[x]` |
| NV6 | 191-02, 191-01 | Concurrent same-revision doc PUTs on PostgreSQL commit one winner (no lost update/stale deletion), search index/doc consistency on rollback; revision predicate + named red-first test | ✓ SATISFIED | Conditional predicate `server.js:14431-14445`; live race/stale-retry/doc+FTS cells pass; RED→GREEN commits `c211c1d8`→`3ba51cd2`; REQUIREMENTS.md `[x]` |

No orphaned phase requirements: both NV1 and NV6 appear in plan frontmatter and are marked complete in REQUIREMENTS.md.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `test/pg-tx-semantics.test.mjs` | 393 | `setTimeout(resolve, 500)` in NV6 race cell | ℹ️ Info | Deliberate deterministic row-lock hold so both PUTs park at their UPDATE; documented deviation from the planned plain `Promise.all`; live run passed. Slight timing assumption on very slow hosts (could theoretically release before both PUTs reach their UPDATE) — not a phase blocker |
| phase-touched files | — | no TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER markers | — | none |

### Review Fix Verification

All 9 review findings (2 Critical, 5 Warning, 2 Info) were checked against the actual tree:

- **CR-01** — `pgTx` verifies the COMMIT command tag and throws fail-closed on `ROLLBACK` (`db-adapter.mjs:823-848`); live `CR-01` cell rejects with `/ROLLBACK/`, leaves no residue, and the connection remains usable.
- **CR-02** — savepoint seam on both backends (`db-adapter.mjs:783-809`, `:866-888`), scope-less `inTxSavepoint` (`:921-928`), wired into doc-PUT webhook/email blocks and `emitWebhookEvent`/`resolveMentions` in `server.js`; live `CR-02` cell proves a failing helper leaves the doc persisted with a healthy follow-up PUT.
- **WR-01** — guarded ambient handle with `released` flipped before release (`db-adapter.mjs:668-675, 768, 851-852`); static pin asserts `store.released`. Runtime detached-continuation behavior remains a human/backstop item (see #14).
- **WR-02** — rollback failure logged with SQLSTATE, original error rethrown, `broken` release error (`db-adapter.mjs:811-853`); verified by code read.
- **WR-03** — static pin now slices each pg facade function individually and asserts `pool.query(` absent (`test/static-db-audit.test.mjs:88-103`).
- **WR-04** — static pin asserts `return null` after `if (upd.changes === 0)` precedes each helper call (`test/static-db-audit.test.mjs:44-53`).
- **WR-05** — bounded `probePgOnce` with `connectionTimeoutMillis`/`query_timeout`/`statement_timeout` and pool close (`test/helpers/pg-live.mjs:48-62, 119-136`); deadline path stops the container.
- **IN-01** — `beforeReplay`/`afterReplay` rename (`test/pg-tx-semantics.test.mjs:67, 78`); no `after` shadow remains.
- **IN-02** — dead pre-clean removed from `startLivePg` (`test/helpers/pg-live.mjs:76-112`).

### Human Verification Required

1. **NV1 adjacency edge (backstop)** — Run a rolled-back tx then an adjacent fresh tx; ensure only committed state is seen. Also fire a detached continuation from inside a finished tx that calls module-level `db.get/run`; it must throw the released-handle error (`[db] ambient pg client used after transaction finished`) rather than query a released/re-leased client.
   - Expected: adjacent tx sees only committed rows; detached continuation rejects via the guard.
   - Why human: no dedicated live cell exercises detached async continuations or the adjacency boundary beyond partial observations in the rollback/CR-01 cells.

2. **NV1 empty edge (backstop)** — Inside a live pg `db.tx`: read an empty result set through module-level `get` (expect `undefined`) and `all` (expect `[]`); run a zero-write tx returning a sentinel (expect the sentinel); run a following tx to confirm no client was left checked out.
   - Expected: `undefined` / `[]` / sentinel returned; subsequent tx succeeds.
   - Why human: backstop predicate with no dedicated cell.

3. **NV1 ordering edge (backstop)** — Inside one live pg `db.tx`, issue multiple module-level facade writes with barriers; observe from an external connection that nothing is visible until commit, and confirm call order on the single checked-out client.
   - Expected: ordered execution, single-client visibility only after commit.
   - Why human: only one-write-per-tx external invisibility is observed by the concurrent-tx cell.

4. **NV6 idempotency edge (backstop)** — Replay the stale PUT payload repeatedly and inspect `webhook_deliveries` and email claim/outbox rows alongside `task_search_projection`.
   - Expected: every replay 409 `workspaceChanged` with current revision; doc/revision/projection/webhook/email rows unchanged.
   - Why human: live cell covers one replay and doc/revision/projection only; claim tables not asserted.

5. **NV6 concurrency edge (backstop)** — Fire 3+ same-revision PUTs concurrently under the external row lock; assert one 200, N-1 409 `workspaceChanged`, revision R+1, and no partial doc interleaving.
   - Expected: exactly one winner, N-1 conflicts, consistent stored doc/projection.
   - Why human: live cell pins only the two-request race.

### Gaps Summary

No phase-attributable gaps found. All roadmap success criteria for the phase's own deliverables are met: the reusable disposable-container harness boots and tears down cleanly; NV1 and NV6 are fixed with named red-first regression tests that pass on live PostgreSQL (7/7 cells); static pins enforce the predicate ordering and ambient facade; lint/format/build are clean and quick default subsets are green.

Two non-blocking items are surfaced for the orchestrator/human:
1. Five flagged `verification: backstop` edge predicates from the PLAN must-haves have no dedicated cells (the summaries themselves marked them `human_judgment: true`) — routed to Human Verification above (`status: human_needed`). They do not undermine the core NV1/NV6 verdicts already proven live.
2. Pre-existing default `npm test` failure at `test/release-identity.test.mjs:89` (3 CHANGELOG links to `.planning/v3.30-MILESTONE-AUDIT.md` moved by archive commit `b6cfeef4`, which predates phase base `ddfea806`) is unrelated to phase 191 and already queued in `deferred-items.md`; it was not caused by and should not be charged to this phase. All phase-relevant suites pass.

---

_Verified: 2026-12-18T08:08:22Z_
_Verifier: the agent (gsd-verifier)_
