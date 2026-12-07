# Phase 161: WAL-02 Commit & Fresh-Reader Contract - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 2 product-allowlist code files (+ 4 planning/evidence artifacts)
**Analogs found:** 4 / 2 code files (each modified file IS its own analog — the lane allowlist permits only the seam + harness; patterns extracted from the exact regions to be touched)

**Allowlist note (D-27 / 160-CONTRACTS):** product bytes are confined to `db-adapter.mjs` seam + `test/wal-visibility-trace.test.mjs`. Both are git-tracked (`git ls-files` verified). Every other deliverable is a planning/evidence artifact under `.planning/phases/161-*/`, following Phase 158/160 doc patterns — no code analog needed.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `db-adapter.mjs` (modify — connectDb pragma seam, ~1016–1024; diagnosis-gated, D-01/D-02) | service (DB adapter seam) | request-response / CRUD | `db-adapter.mjs` itself: `connectDb` 973–1024, `pgTx` 665–687, `sqliteTx` 641–663, `sqliteOnly` 957–966 | exact (self-analog) |
| `test/wal-visibility-trace.test.mjs` (modify — add pg backend mode, D-12; deeper instrumentation, D-06) | test (env-gated diagnostic harness) | event-driven / batch (N-run driver, JSONL append) | self: full Step A–E body 1–494; plus `test/helpers/server.mjs:225–239` (`withPg`) as pg-client pattern | exact (self-analog) + role-match for pg client |
| `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTRACT-ADDENDUM.md` (new, D-20/D-21) | config/planning doc | append-only | `160-CONTRACTS.md` Amendment 1 pattern; `160-CONTEXT.md` D-11/D-12/D-19 | doc-pattern |
| `.planning/phases/161-*/evidence/` dirs + `161-EVIDENCE` manifest (new, D-23/D-24) | evidence artifacts | append-only JSONL | Phase 158 `evidence/` hash-linked dirs; `160-EVIDENCE.md:125–149` manifest rows | doc-pattern |
| Diagnosis note (new, D-04 — gates the fix) | evidence doc | — | no analog (first written diagnosis note in this lane) | none — use PROTOCOL P7 cause-class fields |
| Route/ledger retirement note (new, D-17) | planning doc | append-only | `158-ROUTE-WAL.md:124–144` terminal-record wording | doc-pattern |

## Pattern Assignments

### `db-adapter.mjs` (service seam, CRUD/request-response)

**Analog:** itself — the regions the fix may touch (diagnosis-gated; NO predetermined patch per RESEARCH).

**Connect-time pragma seam — the four FROZEN pragmas (D-03), lines 1016–1024:**
```js
fs.mkdirSync(path.dirname(sqlitePath(opts)), { recursive: true });
sqlite = new DatabaseSync(sqlitePath(opts));
// The four pragmas move here from server.js openDb() (server.js:365–368).
sqlite.exec('pragma journal_mode = wal');
sqlite.exec('pragma foreign_keys = on');
sqlite.exec('pragma busy_timeout = 5000');
sqlite.exec('pragma synchronous = normal');
backendKind = 'sqlite';
```
> D-03: values frozen; any change is an append-only contract amendment row, never a silent edit. D-02: a pragma change is allowed only if the diagnosis note names the pragma set as the measured cause.

**PG connect branch — how a second backend enters the adapter (lines 973–1008):** conditional dynamic `import('pg')`, `Pool({ connectionString: dbUrl, max: 10, ... })`, `pool.on('error', ...)` logging, `await pool.query('select 1')` boot probe, fail-closed `process.exit(1)` WITHOUT ever printing the DSN (`err.code` only). The trace harness's PG mode must follow the same DSN-hygiene: secret via env only, redacted identifiers in evidence (D-25, Security Domain table).

**pg tx pattern — checked-out client, commit/rollback, release in finally (lines 665–687):**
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
> In-tx work MUST go through `scope.*` / the checked-out client — never `pool.query` inside a tx body (Pitfall 2). The PG fresh-visibility facet (SC2) uses this same client discipline; a new independent reader gets a NEW connection/process, not a pooled one.

**sqlite tx pattern — promise-queue mutex, begin immediate / commit / rollback (lines 641–663):**
```js
let sqliteTxTail = Promise.resolve();
function sqliteTx(fn) {
  const run = sqliteTxTail.then(async () => {
    sqlite.exec('begin immediate');
    try {
      const out = await fn();
      sqlite.exec('commit');
      return out;
    } catch (err) {
      sqlite.exec('rollback');
      throw err;
    }
  });
  sqliteTxTail = run.then(() => {}, () => {}); // settled, never poisoned
  return run;
}
```
> Step B rollback negative control mirrors this shape. Note the RESEARCH warning: module-global handle + promise-serialized `tx` — investigate whether a bare `run` can join an in-flight tx through the shared handle (hypothesis only, not a conclusion).

**Capability gate — `sqliteOnly` (lines 957–966):**
```js
export async function sqliteOnly(fn, label, kind) {
  const effective = kind ?? backendKind;
  if (effective !== 'pg') return fn();
  logLine('info', `[db] sqlite-only op skipped (pg): ${label}`);
  return undefined;
}
```
> The `kind` parameter is the existing dependency-injection seam for tests without a real pg server. Any new SQLite-only inspection/fix code should route through this gate, and pg facet probes must record "not applicable" rather than fake SQLite rows (Step E rule for PG).

**Error/log style throughout the file:** `logLine('info'|'error', '[db] ...')`, `console.error('[db] Postgres unreachable (code=...)')` with `err.code ?? 'NOSQLSTATE'` — copy this exact prefix/formatting for any new diagnostic logging at the seam.

---

### `test/wal-visibility-trace.test.mjs` (test harness, batch/event-driven)

**Analog:** itself (494 lines — the permanent env-gated harness to extend with pg mode, D-12) + `test/helpers/server.mjs:225–239` for pg client pattern.

**Env gate — value-checked, skipped-by-default (lines 83–93) — MUST be preserved verbatim (D-07; skip-rename = baseline drift):**
```js
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;
const ARTIFACT = process.env.GSD_WAL_TRACE_OUT || path.join(ROOT, '.planning/phases/151-.../wal-trace-runs.jsonl');
const N = Number(process.env.GSD_WAL_TRACE_RUNS || 20);
const EXTRA_HOLD_MS = Number(process.env.GSD_WAL_TRACE_HOLD_MS || 0);
const HELD_MODE = process.env.GSD_WAL_TRACE_HELD_MODE === 'conn' ? 'conn' : 'tx';
```
> New pg/backend knobs follow the same `GSD_WAL_TRACE_*` naming; the default registration stays ONE named default-off test with this exact skip shape (159-LEDGER:139–146).

**Step ordering contract (header comment lines 11–29 + body) — immutable through the fix (D-07):**
- **Step A** (lines 341–363): writer-side commit evidence FIRST — poll the server's own history API until the committed `skipped_overlap` row is returned; failure → `record.outcome = 'writer-unconfirmed'`, JSONL append, abort. Qualification (D-11) requires `writerApiConfirmedRow === true` before any reader verdict.
- **Step B** (lines 365–377): rollback negative control — writer-class `DatabaseSync`, `begin immediate`, insert marker, `rollback`, close; fresh reader must report `markerCount === 0`.
- **Step C** (lines 383–393): fresh reader in a SEPARATE process via `spawnSync(process.execPath, [childScript], { cwd: ROOT, env, encoding: 'utf8', timeout: 20000 })`.
- **Step D** (lines 317–331, 395–403): held reader spawned BEFORE the sweep, READY/FINAL lines over stdio + stdin "go" handshake; results in their own record fields, NEVER in the fresh-visibility verdict.
- **Step E** (lines 409–417): POST-HOC ONLY `pragma main.wal_checkpoint(FULL)` diagnostic child; records `{busy, log, checkpointed}` as terminal evidence.

**Verdict shape (lines 419–424) — the sealed bar verbatim (D-11):**
```js
record.rollbackControl.freshReaderCount = record.freshReader.markerCount;
record.rollbackControlClean = record.freshReader.markerCount === 0;
record.outcome = record.writerApiConfirmedRow && record.rollbackControlClean && !record.freshReaderSawCommittedRow ? 'reproduced' : 'normal';
```

**Child-probe script pattern — self-contained generated .mjs, JSON on stdout (lines 132–153, 155–195):** scripts are generated strings with `JSON.stringify(dbPath)` interpolation, print one JSON line (`process.stdout.write(JSON.stringify({...}))` or `READY {..}`/`FINAL {..}` handshake lines), collect full identity: counts, `journal_mode`, `data_version`, sqlite version, `files: { db/wal/shm: { ino, dev, size, mtimeMs } }`, `fs.statfsSync` type/bsize/free, `process.resourceUsage()`. The PG branch replaces SQLite-specific raw fixtures (freshReaderScript/heldReaderScript/checkpointProbeScript bodies) with pg equivalents: independent `pg` Client per reader, `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` + first SELECT before READY for the held facet, distinct backend PIDs recorded (`select pg_backend_pid()`), no `CHECKPOINT` (record "not applicable" for Step E on pg).

**JSONL driver pattern (lines 444–474):** per-run `runOnce(run)` → append one JSON line to ARTIFACT immediately (crash-safe, line 457) → log one summary line `[wal-trace] run i/N: outcome=... freshCount=... writerConfirmed=... heldReRead=... afterTxEnd=... totalMs=...` → final artifact integrity check (every record has required fields). Any pg mode reuses this driver shape unchanged — engine parameterization enters inside `runOnce`, not the driver.

**Teardown discipline (lines 427–439):** `finally` releases held upload, `server.stop()`, closes sink + connections, SIGKILLs a stuck held child, `fs.rmSync` both temp dirs. Copy this ordering for the pg branch (end pool/clients, never leak a held tx).

**pg client helper analog — `test/helpers/server.mjs:225–239`:**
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
> Pattern for independent pg readers in the harness: dynamic `import('pg')` (SQLite-default suite never loads the module), int8 setTypeParser mirror, pool/end in finally. For fresh readers use a dedicated Client/process, not the adapter's shared pool. `withDb` (server.mjs:211–219) is the SQLite raw-handle analog with the same open→fn→always-close discipline and busy_timeout.

**Held-mode tx pin (SQLite, lines 160–166) — the shape the pg held facet must mirror:** `db.exec('begin')` + first SELECT pins the snapshot; `READY {baseline, pinned}` → wait "go" → re-read → `commit` → final read. pg equivalent: `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` + SELECT before READY; default Read Committed would refresh between statements.

---

### Planning/evidence artifacts (no code analog — doc patterns)

| Artifact | Pattern source | Key discipline |
|----------|---------------|----------------|
| `161-CONTRACT-ADDENDUM.md` | 160 Amendment 1 / 160-CONTEXT D-11/D-12 | append-only rows with content hashes; sealed at write time (sha256 in evidence manifest, D-21); contains hunt budget, machines, tunable ranges BEFORE the hunt (D-09), copied sealed hit/stop bar verbatim |
| `evidence/` + manifest | Phase 158 hash-linked dirs; `160-EVIDENCE.md:125–149` | engine-tagged sibling dirs (`pg/`, `sqlite/`); one manifest, rows carry engine, version, machine, cohort, sha256, first-attempt classification (D-24); identity-complete strict bar (D-25); append-only |
| Diagnosis note | PROTOCOL P7 fields; no prior analog | measured cause, evidence rows, causal discriminator, P7 cause class + confidence, smallest allowlisted correction — committed BEFORE the fix merges (D-04) |
| Retirement note | `158-ROUTE-WAL.md:124–144` | exact-SHA proof + watch trigger quoted verbatim (already quoted in 161-RESEARCH.md blockquote); append-only, consumed by Phase 167 |

## Shared Patterns

### Env-gated, skipped-by-default test discipline
**Source:** `test/wal-visibility-trace.test.mjs:83–93`
**Apply to:** all harness extensions (pg mode, new instrumentation)
```js
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;
```
Value-checked equality; no new default suite registration (158/159 rule).

### Identity-complete record fields
**Source:** `test/wal-visibility-trace.test.mjs:132–193` (child scripts), PROTOCOL P7
**Apply to:** every JSONL row — engine/version, machine, run coordinates, digests, `dev:ino` of db/wal/shm (SQLite) or distinct backend PIDs (pg). Missing fields = invalid run, not accepted (D-25).

### DSN/secret hygiene
**Source:** `db-adapter.mjs:1000–1004` (err.code only, never DSN); `test/helpers/server.mjs:225–232`
**Apply to:** all pg harness code — DSN via child env only, never argv/script text/tracked artifacts; redacted identifiers in evidence.

### Branch-per-backend with one seam site
**Source:** `db-adapter.mjs` (`ensureColumn` 1029–1041, `runSchema` 607–614, `tx` 717–720)
**Apply to:** any adapter change — one branch site, both backends keep identical `{ changes }` contract, `backendKind` selects.

### Two-process reader contract
**Source:** `test/wal-visibility-trace.test.mjs:130, 320–331, 384–390`
**Apply to:** fresh AND held readers on both engines — separate spawned process, READY/FINAL or stdout-JSON protocol, bounded deadline waits (never sleeps to make visibility true).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Diagnosis note (161 evidence) | evidence doc | — | First written measured-cause record in the WAL lane; structure comes from PROTOCOL P7 (cause class, confidence, discriminator), not existing code |
| PG held-upload replay branch | harness pg mode | event-driven | No existing pg-mode trace harness exists; SQLite-side Step A–E body is the template, pg raw-fixture helpers (withDb/DatabaseSync children) are replaced per RESEARCH |

## Metadata

**Analog search scope:** repo root (`db-adapter.mjs`), `test/` (trace harness, `test/helpers/server.mjs`), allowlist cross-checked against `160-CONTRACTS.md` + 161-CONTEXT D-27
**Files scanned:** 3 source files (all git-tracked, verified via `git ls-files`)
**Pattern extraction date:** 2026-12-07

**Hard constraints carried into planning (from the analogs themselves):**
1. No predetermined patch — the fix is credited only against the diagnosis note (D-04); excerpts above describe the CURRENT seam, the baseline any diff is measured against.
2. Step A–E ordering, gate expression, and verdict operands preserved verbatim (D-07, D-11).
3. The four pragmas at `db-adapter.mjs:1019–1022` are frozen values; change = append-only amendment (D-03).
4. Ordinary gate cohort runs with all WAL vars unset — harness stays default-skip with exactly one named test (D-26).
