# Stack Research

**Domain:** Projects Studio v3.22 — two wiki UX gaps, TOTP T2 and D-89 flake stabilization, SQLite WAL visibility
**Researched:** 2026-12-05
**Confidence:** HIGH for stack fit and normal WAL semantics (official docs and local control); MEDIUM for the app's eventual WAL/D-89 fix until reproduced and isolated.

## Recommended Stack

**No new runtime or dev dependencies, DDL, or pin changes.** Node 24 exposes the SQLite controls needed via SQL; it does not expose a special switch that makes a stale reader see a new commit. Normal WAL readers do not need such a switch. Diagnose the anomalous connection behavior before choosing the adapter fix.

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| Node `node:sqlite` / `DatabaseSync` | Node 24.x (`.nvmrc`, CI; Docker `24-alpine`); verified locally on **24.21.0** / SQLite **3.53.4** | SQLite adapter configuration and WAL diagnostics | `exec()` runs PRAGMAs; `prepare(...).get()` captures results. Enough without native addons. CI/container patch levels may differ; capture `process.version` and `SELECT sqlite_version()` in red/green evidence. |
| Existing wiki shell, browser DOM and wiki CSS | In-repo | Localized no-results status and valid 404 breadcrumb | Plain HTML, DOM text nodes and existing CSS are sufficient. No SPA integration or index changes needed. |
| Node `node:test`, `node:child_process`, Node timers / monotonic clock | Node 24.x | Deterministic T2 setup, D-89 observations, multiprocess WAL control | Existing test runner and child-server harness support controlled inputs and process boundaries; scoped timing avoids another package or CI serialization. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---|---|---|---|
| Existing `totpAt(secret, timeSec)` (`totp.js`) | In-repo | Reuse accepted code or generate at an explicit timestamp | Generate once for the replay pair; use explicit times for boundary tests. Do not change verifier windows or replay policy. |
| Existing `@playwright/test` | **1.65.1** locked | Wiki HTTP/DOM regression coverage | Extend the existing wiki fence only; no new browser harness. |

### Development Tools

| Tool | Purpose | Notes |
|---|---|---|
| Existing Node test runner and `test/helpers/server.mjs` | Fail-first evidence and isolated repeats | Run targeted ×20 and integrated under normal concurrency; keep assertions and no-retry discipline. |
| Node filesystem metadata + two `DatabaseSync` processes | Establish whether reader and writer are actually sharing WAL state | Log realpaths and DB/`-wal`/`-shm` file identities (device/inode on Linux), mode, transaction state, and version; capture before and after handle lifecycle/snapshot events, with no checkpoint in the primary visibility assertion. |

## Installation

None. Keep manifests, lockfile, CI runtime policy and production auth policy unchanged.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|---|---|---|
| SQL PRAGMAs through `DatabaseSync` | `better-sqlite3` (registry `latest` checked: **13.2.0**); `db.pragma(...)` and constructor `timeout` (5,000 ms default) | Not in this milestone. Its PRAGMA helper is ergonomics over the same SQLite mechanism; changing bindings also changes the native build/deployment surface and may confound diagnosis by changing SQLite versions. |
| Keep WAL and fix the demonstrated adapter/lifecycle issue | `PRAGMA journal_mode=DELETE` | Useful as a control on a fresh/disposable DB, not a drop-in production fix. Changes reader/writer lock behavior and invalidates WAL-specific assumptions; adopting it requires explicit architecture approval and concurrency/backup evidence. |
| Exact TOTP code reuse and explicit test clock where needed | External fake timers or OTP SDK | No capability gap for this work. A fake clock still has to run in the process where verification happens. |

## What NOT to Use

| Avoid | Why | Use Instead |
|---|---|---|
| Blanket `wal_checkpoint(FULL/TRUNCATE)` on every write/commit, lower `wal_autocheckpoint` as a visibility fix, or a longer `busy_timeout` | Checkpoint and busy handling address backfill and contention, not normal read visibility. Synchronous waits delay the Node event loop; a failed checkpoint after commit cannot undo that commit. | Prove pathology and correct the offending connection/sidecar lifecycle; retain existing snapshot fences until independently verified. |
| Immutable readers, manual unlink/copy of live sidecars, disabling locks, or network filesystems for shared WAL | They can defeat the live DB/WAL identity or SQLite's interprocess coordination. | Same local DB and sidecars, supported VFS/locks, managed handle lifetime. Use existing snapshot mechanism for copies. |
| Timeout bumps/retries for D-89 or sleeps/acceptance changes for T2 | They hide the cause or weaken the contract. | Observe the actual terminal/readiness condition and preserve replay, snapshot, and session-revocation assertions. |
| Frontend library, index/schema changes, or introducing app-wide localization for two wiki strings | This is localized wiki behavior and shell markup, not a new search system. | Use current wiki EN/FR copy paths, existing CSS tokens and renderer. |

## Stack Patterns by Variant

**SQLite: keep commit visibility separate from checkpointing.** A fresh read transaction on the same properly shared WAL sees committed rows without waiting for backfill to the main DB. An active read snapshot stays old until ended, regardless of checkpoint requests. A local two-process control on Node 24.21.0 / SQLite 3.53.4 with `wal_autocheckpoint=0` confirmed this: held reader remained at 1, a newly spawned reader saw 2, and the original handle saw 2 after ending its read transaction, all before the first explicit checkpoint (`busy=0, log=4, checkpointed=4` afterwards). This establishes normal behavior, not a reproduction of Phase 147. Phase 147 observed a fresh external reader missing a server-visible row and disparate WAL frame counts until writer-side FULL; the READ/WRITE `withDb` helper opens and closes each time, while D-89 already holds a reader open. The observations do **not** yet prove the binding is defective, that the readers reached the same DB/sidecar inodes, or that D-89 has the same cause. Compare fresh versus held **connection** and fresh versus held **transaction** independently; verify autocommit/commit boundaries and statement/cursor completion as well as sidecar identity and checkpoint/close ordering. Repeat with the app's export overlap barrier; instrument before applying a fix. A reader-side PASSIVE probe can mutate checkpoint state and sequential probes can report different frames; don't use either as sole causal proof.

**SQLite controls in Node 24:**

- `PRAGMA journal_mode=WAL` returns the effective mode. `connectDb()` presently discards it with `exec()`; use `prepare(...).get()` if the mode must be verified, and decide explicitly how to handle a mismatch. Set only at SQLite writer initialization, not during request reads. Keep `synchronous=NORMAL`/foreign-key behavior unless the evidence warrants change.
- `PRAGMA busy_timeout=5000` is per connection and replaces its busy handler. `new DatabaseSync(path, { timeout: 5000 })` is the constructor equivalent (Node defaults to 0); do not assume writer settings carry over to readers. Current adapter sets the PRAGMA after setting journal mode; only move it earlier if startup contention is demonstrated. Waiting on an eligible lock is different from reading a stale or wrong snapshot.
- `prepare('PRAGMA main.wal_checkpoint(PASSIVE)').get()` exposes `{ busy, log, checkpointed }`; `exec()` or adapter `run()` does not expose these result columns. `PASSIVE` does not invoke the busy handler and may leave frames pending; `FULL` can wait for writers/readers, `RESTART` also waits for readers to stop using the WAL, and `TRUNCATE` additionally truncates it. Contention on the checkpoint lock itself can return immediately. Inspect `busy` **and** frame counts; successful execution alone is not proof of a completed checkpoint. Node has no separate `DatabaseSync.checkpoint()` or public WAL hook in the verified v24 API. `readOnly: true` is not an immutable snapshot; on live WAL, SQLite still needs usable sidecars/shared-memory access under the documented access conditions.
- Scope a proven fix to the SQLite branch of `db-adapter.mjs` (`connectDb`, transaction/statement or handle lifecycle as evidence warrants). Start with an adapter fail-first test reading across processes immediately post-commit on the same file, without a forced checkpoint, plus held-snapshot control. Recheck sweep outcome recording, manual/scheduled overlap, restore state and lock cleanup, and the SQLite snapshot path in `export/backup.js` (`wal_checkpoint(TRUNCATE)` → `VACUUM INTO` → read-only snapshot) and `server.js` CLI/local backup analogues. Preserve the `sqliteOnly`/`DB_URL` gate and PG repeatable-read export path. If the issue only reproduces on one SQLite patch/VFS, document it and seek runtime or deployment policy approval rather than shipping blind synchronous checkpointing.

**T2 replay test (`test/tfa-multi-factor.test.mjs`):** T1 and T2 currently calculate from separate `Date.now()` readings. Crossing the 30 s boundary can produce a new, legitimately accepted code, not a replay. Prefer an explicit pair: retain the exact accepted T1 payload or make T2 own successful first use followed by replay of that payload. For a deterministic boundary proof, use explicit times for code/verifier inputs; if verifying through HTTP, align test-side generation and the spawned server's clock using a **test-only** scoped seam (existing harness supports env and has a `NODE_OPTIONS=--import` shim precedent). `t.mock.timers.enable({ apis: ['Date'], now })` / `setTime(ms)` only affect their own process; applying them just in the parent does not freeze the HTTP server. Avoid freezing unrelated timers/auth lifecycle globally. Ensure a replay control is still within the permitted step window or otherwise proves the replay branch, not merely expiration; keep the original `400` / `invalidTfaCode` and accepted-first-use checks.

**D-89 restore poll:** The retained red in `test/restore-instance.test.mjs` was the phrase matrix polling `snapshot_tag === 'pre_restore'` for the returned run ID, already with a 60 s budget and held connection. `pollDb` currently catches all read errors. Keep the readiness predicate, trace the latest row/status and snapshot stage, last DB error (`code`/`errcode`) and child diagnostics; distinguish missing/failed restore work from committed-but-invisible data using writer-owned observation alongside the external reader. Use `performance.now()` and bounded timers if improving poll diagnostics; don't let a synchronous busy wait silently redefine the budget. Don't replace the external observation with a same-handle query and call it an adapter fix. Don't assume an authenticated polling route stays reachable after instance DR revokes sessions.

**Wiki:** In `src/wiki/search.js`, render localized, non-focusable no-results text only for the current nonblank query after successful index load and zero ranked hits. Guard pending results against newer input, clear/dismiss and teardown; blank, loading and fetch failure are not no-results. Use `createElement`/`textContent` and a polite status announcement if added, not `innerHTML` or a fake result link. In `src/core/wiki-site.js`, conditionally render a meaningful section breadcrumb and its separator only when the section is valid; keep the localized current 404 crumb, real HTTP 404, and the existing valid-page output/byte and document-contract fences. Extend `test/wiki-search.test.mjs`, `test/wiki-route.test.mjs` and the existing `e2e/wiki.spec.mjs` coverage as appropriate.

## Version Compatibility

| Package A | Compatible With | Notes |
|---|---|---|
| `DatabaseSync` | Node ≥24 project floor | Class added 22.5.0; `timeout` and `isTransaction` added 24.0.0. Avoid assuming newer point-release APIs: `StatementSync.close()` is documented as added 24.22.0 and absent on the tested 24.21.0. Use completed `get/all`, exhaust/close iterators, and end transactions. |
| SQLite PRAGMAs | Node-bundled SQLite | Check `sqlite_version()` in each target environment. No need for newer optional checkpoint modes or separate `sqlite3` CLI. |
| `node:test` MockTimers | Node 24.x | MockTimers stable since 23.1.0; Date-only mocks are sufficient for controlled in-process verifier coverage. |

## Sources

- Context7 `/websites/nodejs_latest-v24_x_api` (v24 docs index; separate `24` version parameter fell back to current docs in that index), cross-checked against [official v24 SQLite docs](https://nodejs.org/docs/latest-v24.x/api/sqlite.html) (served v24.23.0), [v24 test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) and local runtime.
- Context7 `/websites/sqlite_docs`, [SQLite isolation](https://sqlite.org/isolation.html), [WAL / sidecar constraints](https://sqlite.org/wal.html), [PRAGMAs](https://sqlite.org/pragma.html), [checkpoint mode semantics](https://sqlite.org/c3ref/wal_checkpoint_v2.html).
- Context7 `/wiselibs/better-sqlite3`, [upstream API](https://github.com/wiselibs/better-sqlite3/blob/master/docs/api.md), [npm latest metadata](https://registry.npmjs.org/better-sqlite3/latest).
- Local: `db-adapter.mjs`, `export/backup.js`, `test/helpers/server.mjs`, `test/restore-instance.test.mjs`, `test/tfa-multi-factor.test.mjs`, and [Phase 147 backup tracer](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md) / [retained D-89 red](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md).

---
*Stack research for: Projects Studio v3.22*
*Researched: 2026-12-05*
