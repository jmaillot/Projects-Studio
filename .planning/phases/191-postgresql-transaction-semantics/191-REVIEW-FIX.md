---
phase: 191-postgresql-transaction-semantics
fixed_at: 2026-12-18T08:01:29Z
review_path: .planning/phases/191-postgresql-transaction-semantics/191-REVIEW.md
iteration: 1
findings_in_scope: 9
fixed: 9
skipped: 0
status: all_fixed
---

# Phase 191: Code Review Fix Report

**Fixed at:** 2026-12-18T08:01:29Z
**Source review:** `.planning/phases/191-postgresql-transaction-semantics/191-REVIEW.md`
**Iteration:** 1
**Scope:** all (fix_scope: all — Critical + Warning + Info)

**Summary:**
- Findings in scope: 9
- Fixed: 9
- Skipped: 0

**Environment:** `workflow.use_worktrees=false` — all edits, commits, and verification ran directly in the **main checkout** (`/home/jmaillot/Projects/Projects-Studio`, branch `main`); every commit passed the supplied-root pin guard (`#4254`). One atomic commit per finding plus 3 small style/fixup follow-ups owned by the finding they belong to.

## Fixed Issues

### CR-01: `pgTx` treats `COMMIT` of an aborted transaction as success (silent rollback + phantom 200)

**Status:** fixed (verified live — see below)
**Files modified:** `db-adapter.mjs`
**Commit:** `3982ba6a`
**Applied fix:** `pgTx` reworked to mirror `sqliteTx`'s WAL-02 discipline: the `COMMIT` result is verified and `commitRes.command === 'ROLLBACK'` (PostgreSQL resolves COMMIT of an aborted transaction WITHOUT raising) throws a fail-closed error — a swallowed statement error can never surface as a phantom success. Commit failure is structurally distinguished from body failure (separate catch blocks); rollback runs exactly once per failure mode; a rollback failure is logged with its SQLSTATE, sets a `broken` flag, and the client is released WITH an error so pg discards the poisoned connection instead of re-leasing it; the original error always propagates, never masked.

### CR-02: In-tx fail-absent catch blocks poison the pg transaction under NV1

**Status:** fixed (verified live — see below)
**Files modified:** `db-adapter.mjs`, `server.js`, `test/pg-tx-semantics.test.mjs`
**Commits:** `2f64890f` (+ fixups `08f335f9`, `282a5c38`)
**Applied fix:** a portable **savepoint seam**, used at every in-tx fail-absent site:
- `db-adapter.mjs`: `pgTx` scope gains `savepoint(fn)` (unique per-tx `SAVEPOINT` / `ROLLBACK TO SAVEPOINT` / `RELEASE SAVEPOINT`; the ORIGINAL error is rethrown after the rollback so existing fail-absent catches still see it; a savepoint-rollback failure poisons the client like any other). The same helper is exposed on the ambient handle so scope-less helpers can reach it. `sqliteTxScope` gains the identical async `savepoint` (SQLite accepts the same syntax) — portable, no backend branching at call sites. New export `inTxSavepoint(fn)`: savepoint-confined inside a pg tx (via the ambient store), plain call outside a tx or on SQLite (a statement error never aborts a SQLite tx).
- `server.js`: doc-PUT `enqueueWebhookDeliveries` and `queueNotifEmails` blocks now run through `scope.savepoint(...)`; `emitWebhookEvent` (covers BOTH call sites — doc-PUT and reminder-claim tx) wraps its whole emission in `db.inTxSavepoint` with claims counted inside the closure (a mid-loop failure never overstates claims); `resolveMentions`' expected-to-fail `aad_oid` lookup is savepoint-confined instead of bare-caught.
- **Live regression test** (`test/pg-tx-semantics.test.mjs`): renames `webhook_hooks` away so the helper's first query fails inside the doc-PUT tx, then asserts the PUT returns 200 **with the doc genuinely persisted** (stored doc contains the new task, revision R+1) and a follow-up tx commits cleanly (no poisoning). Unfixed tree: 200 over a silently rolled-back doc (CR-01 × CR-02). A dedicated CR-01 cell also proves `adapter.tx` with a swallowed statement error now REJECTS with the ROLLBACK-tag error and leaves the connection usable.

### WR-01: Ambient client outlives the connection lease for detached async work

**Files modified:** `db-adapter.mjs`, `test/static-db-audit.test.mjs`
**Commit:** `d61dee05`
**Applied fix:** the AsyncLocalStorage store now holds a guarded handle `{ client, released, savepoint }` instead of the raw pool client. `ambientQuery` throws `[db] ambient pg client used after transaction finished` when a detached continuation that inherited the store queries after `pgTx`'s finally; `handle.released` is flipped BEFORE `client.release(...)` so no query can start on a released lease. The static pin was updated to assert all three properties of the helper on its own slice (the old `?? pool` regex no longer matches the re-shaped helper).

### WR-02: `pgTx` masks the original error on rollback failure and does not discard a poisoned client explicitly

**Files modified:** `db-adapter.mjs`
**Commit:** `3982ba6a` (fixed by the same commit as CR-01 — the error-discipline rewrite is inseparable from commit verification; both were one atomic change to `pgTx`)
**Applied fix:** exactly the review's shape — rollback failures are logged with SQLSTATE and rethrow the ORIGINAL error; a `broken` flag releases the client with `new Error('pg tx connection poisoned')` so pg destroys it; rollback runs exactly once per failure mode (`rolledBack` flag), including after a failed commit.

### WR-03: Static pin for pg facade is weaker than claimed — `pgGet`/`pgAll` slices include each other

**Files modified:** `test/static-db-audit.test.mjs`
**Commit:** `29505ed2`
**Applied fix:** each of `pgGet`/`pgAll`/`pgRun` is now pinned on its OWN slice (bounded by the next declaration — verified each slice is the function's own 4-line body), asserting `ambientQuery(` present AND `pool.query(` absent per function, plus a whole-facade negative assertion that no pg facade function touches `pool.query(` directly.

### WR-04: NV6 static pin does not prove the conflict branch exits before side effects

**Files modified:** `test/static-db-audit.test.mjs`
**Commit:** `a0a84d7d`
**Applied fix:** the pin now anchors the exact block opener `if (upd.changes === 0)` and asserts the first `return null` after it lands BEFORE each of `syncTaskFts(`, `enqueueWebhookDeliveries(`, `queueNotifEmails(` — a conflict branch that reads the fresh revision and falls through into side effects can no longer satisfy the pin.

### WR-05: Readiness "bounded deadline" is not bounded if the pool connect hangs

**Files modified:** `test/helpers/pg-live.mjs`
**Commit:** `1026c368`
**Applied fix:** the readiness probe no longer rides `withPg`'s timeout-less pool. A dedicated `probePgOnce` constructs a pool with `connectionTimeoutMillis`, `query_timeout`, and `statement_timeout` all capped at `min(READINESS_INTERVAL_MS * 5, remaining-deadline)` — a TCP-accepting but wedged server cannot hang the harness past the readiness budget — and the pool is always closed in `finally`. The deadline-exhausted path also stops the container.

### IN-01: `after` import shadowed inside the retry test

**Files modified:** `test/pg-tx-semantics.test.mjs`
**Commit:** `bb731739`
**Applied fix:** the snapshot variables renamed to `beforeReplay`/`afterReplay` per the review; a same-pattern `after` in the new CR-02 cell (this fixer's own draft) was renamed to `afterHelper` in the same commit — zero `const after/before` shadows remain in the suite.

### IN-02: Dead pre-clean in `startLivePg`

**Files modified:** `test/helpers/pg-live.mjs`
**Commit:** `9ccac8cd`
**Applied fix:** the guaranteed-no-op `docker rm -f <fresh-random-name>` block removed (the name is generated with `randomBytes(4)` lines earlier). Removal was chosen over prefix-cleaning: a `ps-pg-live-*` sweep at boot could kill a CONCURRENT live run's active container; the runbook's manual cleanup stays for interrupted runs.

## Skipped Issues

None — all 9 findings were fixed.

## Verification (all run in the MAIN CHECKOUT — no worktree; `workflow.use_worktrees=false`)

| Check | Result |
|-------|--------|
| `npm run lint` | exit 0 (one `no-useless-assignment` introduced by the CR-02 closure restructure was fixed in `08f335f9`; behavior identical — the catch reassignment duplicated the initializer) |
| `npm run format:check` | exit 0 (prettier re-wrap of the CR-01 cell committed as `ef3c1238`) |
| `npm run build` | exit 0 |
| Quick default subset (`db-adapter`, `tx-scope-residual`, `static-db-audit`, `pg-tx-semantics`, no gate env) | 49 tests / 41 pass / 0 fail / 8 skipped (7 pg-gated live cells + 1 pre-existing pg-gated sibling) |
| `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` (live disposable `postgres:17-alpine`) | **7/7 pass** — 5 pre-existing NV1/NV6 cells green PLUS the two new CR-01/CR-02 regression cells; 0 leaked `ps-pg-live-*` containers (`docker ps` verified) |
| SQLite doc-PUT/webhook suites (`doc-put-merge-integrity`, `webhook-routes`) | 33/33 pass — exercises `scope.savepoint` on the SQLite path via every doc-PUT webhook enqueue |

**Out-of-scope note:** the pre-existing `test/release-identity.test.mjs` failure (CHANGELOG links broken by archive commit `b6cfeef4`, before this phase's base) was NOT touched — already documented in 191-01/191-02 summaries and queued in `deferred-items.md`.

**CR-01/CR-02 logic verification:** both transaction-semantics rewrites are proven against real PostgreSQL by dedicated live regression cells (not merely syntax-checked): the aborted-COMMIT fail-closed path, the savepoint-healed fail-absent path with persisted doc, and connection health after both failure modes.

## Commits (in order)

| Commit | Finding(s) |
|--------|-----------|
| `3982ba6a` | CR-01 + WR-02 (inseparable pgTx rewrite) + CR-01 live cell |
| `d61dee05` | WR-01 |
| `2f64890f` | CR-02 (seam + server.js call sites + live cell) |
| `29505ed2` | WR-03 |
| `a0a84d7d` | WR-04 |
| `1026c368` | WR-05 |
| `bb731739` | IN-01 |
| `9ccac8cd` | IN-02 |
| `08f335f9` | CR-02 lint fixup |
| `ef3c1238` | CR-01 prettier fixup |
| `282a5c38` | CR-02 test reference fixup |

Files touched: `db-adapter.mjs`, `server.js`, `test/pg-tx-semantics.test.mjs`, `test/static-db-audit.test.mjs`, `test/helpers/pg-live.mjs`. No new runtime dependencies; no STATE.md/ROADMAP.md/REQUIREMENTS.md changes; nothing pushed or tagged.

---

_Fixed: 2026-12-18T08:01:29Z_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
