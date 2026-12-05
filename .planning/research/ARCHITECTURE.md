# Architecture Research — Projects Studio v3.22

**Domain:** SQLite write visibility, public wiki UX, and test stabilization in the existing monolith

**Researched:** 2026-12-05

**Confidence:** HIGH for repository integration points and the Phase 147 observation; MEDIUM for a checkpoint mitigation pending replay; D-89's cause is unconfirmed.

## Standard Architecture

### System Overview

```text
Scheduler pass / export-emitter / restore-emitter ──> db-adapter.mjs
                                                      ├─ SQLite: one process-owned writer/reader handle (WAL)
                                                      │           └─ independent test/operator connections
                                                      └─ Postgres: existing pool; transaction-local client
Wiki HTTP route ──> renderPage (public shell and breadcrumbs)
                └─> per-language index ──> search.js (ranking and result states)
T2 test ──> password challenge ──> TFA login ──> totp.js + per-factor replay guard
D-89 test ──> instance-restore trigger ──> pre-restore export / restore history ──> pollDb
```

### Component Responsibilities

| Item | Modified component | New elements (if any) | Boundary retained |
|---|---|---|---|
| WAL visibility | `db-adapter.mjs` SQLite connection/commit policy **if reproduced**; `test/db-adapter.test.mjs` and/or dedicated integration test | Independent-process regression; private checkpoint helper only if proved necessary | Adapter API (`get/all/run/tx`, `{changes}`), PostgreSQL pool, snapshot and transport contracts |
| Search empty state | `src/wiki/search.js`, optional `src/wiki/wiki.css`; extend `test/wiki-search.test.mjs` / `e2e/wiki.spec.mjs` | Localized DOM status for a successful zero-hit search | Existing HTML shell, `data-lang`, CSP, lazy per-language fetch, ranked index and JSON format |
| 404 breadcrumb | `src/core/wiki-site.js::renderPage`; extend `test/wiki-site.test.mjs`, `test/wiki-route.test.mjs` / `e2e/wiki.spec.mjs` | Narrow server-rendered branch for the sectionless synthetic page | `server.js::wikiNotFoundPage` still passes `section: null, slug: ''`; status, routing, EN/FR, and switcher behavior unchanged |
| T2 | `test/tfa-multi-factor.test.mjs`; optional test-harness clock for child server if needed | Deterministic accepted-code replay and boundary control | `totp.js`, factor lookup/decryption/replay guard, errors, and OIDC untouched |
| D-89 | `test/restore-instance.test.mjs::openReader/pollDb` and phrase-matrix workflow | Trace/control comparing same-handle route history with raw SQLite | Exact confirmation, throttle/lock, pre-restore snapshot link and post-commit revocation remain enforced |

## Recommended Project Structure

```text
db-adapter.mjs                SQLite boot / actual commit boundary; no new DB layer
server.js                     existing wiki routing, auth, and backup/restore orchestration
export/{backup,restore}.js    existing snapshot/staging/transport flow, regression targets
src/core/wiki-site.js          pure server shell; only synthetic 404 crumbs change
src/wiki/{search.js,wiki.css} browser-side feedback; no new endpoint
test/                         cross-process visibility + existing unit/route fences
e2e/wiki.spec.mjs              extend existing dedicated HTTP/browser fence
```

**Structure rationale:** Keep SQLite mechanics with the owning handle, preserve server-driven wiki markup where it must work without JS, and keep test synchronization at the exercised boundary rather than spreading changes across production routes. No new runtime component, dependency, DDL, CLI/public option, API, or pin move is recommended.

## Architectural Patterns

### 1. Prove fresh-reader visibility first; pick the smallest writer-side change that passes

Phase 147's Task 2 **supersedes the induced `SQLITE_FULL` hypothesis**. With a held loopback S3 PUT, the scheduled overlap INSERT succeeded and was visible on the writer; an external reader saw no new history row (`PASSIVE log=0`), while writer `FULL` saw and checkpointed four frames before fresh readers saw the row. This proves an observed divergence and a recovery, not that checkpointing is required for ordinary WAL visibility, nor that `FULL` specifically is required. SQLite readers normally see committed WAL frames before backfill when a new read transaction starts; an already-open read transaction should keep its old snapshot.

1. **Recreate before changing policy.** Replay the held-upload case plus a minimal two-process adapter fixture using explicit synchronization and unique row markers. Assert writer visibility and independently verify autocommit `run`, outer `tx` commit, rollback/nonpublication, and fresh versus deliberately held read snapshots. Capture Node/SQLite versions, path/device/inode for DB/WAL/SHM, journal/locking modes, `-wal`/`-shm` lifetime, process/handle close order, reader type and explicit transaction state. Compare fresh-per-probe, independently opened persistent and separately launched readers; compare matched local filesystem and CI fixture mount. A diagnostic checkpoint may alter the outcome: sample files/reader state first and use separate control runs. The restore test's comment about transient close unlinking a WAL is a useful lead, not proof that this is the Phase 147 or D-89 root cause. Investigate split sidecars/path aliasing, incompatible locking, reader lifetime, and runtime/version before selecting a checkpoint policy. Fix a proven file/handle-lifecycle fault at its source rather than hiding it with backfill.
2. **Keep the existing connection topology.** `connectDb` selects SQLite and sets WAL, foreign-key, busy timeout and synchronous pragmas; `sqliteTx` serializes outer `BEGIN IMMEDIATE` transactions via a promise tail. A pool or connection per HTTP request cannot repair cross-process WAL coordination, and extra open/close can amplify the observed failure mode. The Postgres branch must never receive SQLite pragmas.
3. **Prefer an empirically verified connection policy over per-write SQL interception.** `wal_autocheckpoint=N` belongs at SQLite `connectDb`, not after every transaction. Its threshold is per connection (normally 1000 pages); the automatic checkpoint is PASSIVE and runs on commits, including implicit writes. Compare a temporarily lowered threshold (including `1` as a diagnostic) against unchanged defaults and explicit writer PASSIVE versus FULL in the failing case. A threshold above the reproduced frame count cannot address the four-frame case by itself; PASSIVE may be incomplete. Only adopt a lower threshold if it reliably repairs this anomaly and latency, throughput, and competing readers hold up. Do not claim it guarantees arbitrary external-reader visibility.
4. **If only explicit checkpointing works, use a private, SQLite-only writer hook with an evidence-backed scope.** Place it after successful real commit, not in `sqliteRun` or transaction-scoped `run` (both can execute inside an open transaction), a read path, or a failed/rolled-back transaction. Cover autocommit writes (Phase 147 used `db.run`), the queued `sqliteTx` commit, and audit raw transaction sequences such as `ftsSweep`'s `BEGIN/COMMIT` through `run`, plus boot/direct SQLite writes. Do not infer an autocommit boundary merely from the public `run` call or `changes`. Keep a hook outside rollback/error handling for the committed transaction; never turn post-commit checkpoint trouble into a retriable failed write. Use the checkpoint result (`busy/log/checkpointed`) and bounded diagnostics; start with PASSIVE. FULL can block writer/reader coordination and the synchronous SQLite handle shares the server event loop (`busy_timeout=5000`); TRUNCATE stays with existing snapshot/maintenance paths. If the only reliable workaround is blocking checkpointing under contention or depends on repairing a split WAL, escalate the scope/latency trade-off rather than silently shipping it globally. An opt-in operations boundary, if ultimately approved, must be narrow and is not a general adapter visibility fix.

### 2. Render the wiki at the right boundary

- **Empty search:** `initSearch` already owns `{input, results, lang}`, caches the index promise and uses `createElement/textContent`. On successful, nonblank, current queries only, render a bilingual non-link status (e.g. an accessible polite status region managed client-side). Blank input, loading/error, outside dismissal and teardown must not announce zero hits. Guard promise completion with a request/invalidation token (including clear, outside dismissal and destroy) so a late fetch cannot repopulate the dismissed panel. Keep query text unreflected unless inserted via `textContent`; prefer wiki-local EN/FR strings in the search module rather than adding attributes to every page or coupling to SPA locales. Preserve the ranker and fetch path.
- **404 crumb:** `renderPage` unconditionally emits a section anchor around `sectionLabel`; `wikiNotFoundPage` supplies no section by design. Render localized Home (`labels.home`, `/wiki/{lang}/`) plus escaped current title for that synthetic path, or render just the current title without a dangling separator if that is the accepted UX. Prefer a narrow `section: null`/empty-slug branch, preserving all successful route bytes; do not assign fake section metadata or use client JS to hide the anchor. Public, viewer-independent HTML, same status/ETag semantics, entry links, nav/pager, language-switch disabling and response headers survive. An ETag derived from changed 404 bytes should change, without moving any stored pin.
- **Fence precision:** Phase 145's historical 66-route replay required equality for a refactor (64 successes + two styled 404s), not perpetual equality with the known-bad breadcrumb. Keep the original baseline and require 64/64 success equality plus a scoped breadcrumb-only delta on both real 404 responses, retaining status/cache invariants. If a later gate really pins exact bad 404 bytes, explicitly adjudicate that conflict; no silent rebaseline. Keep EN/FR corpus, `buildSearchIndex` entry shape, screenshots, route/auth/CSP contracts, existing inventory pins, and Phase 146 OIDC byte-pin/doc-contract suites unchanged. Extend the dedicated Playwright fence: exact index-response wait armed before input, hit→miss→clear and localized status, both localized 404s with no empty focusable crumb; run retries=0.

### 3. Keep the flake proof at the existing seam

- **T2:** It currently calls `totpAt(plainSecret, Date.now()/1000)` again after T1. At a 30-second step crossing that can submit a fresh code, so the server is correct to accept it. Capture the code T1 actually authenticated with and submit exactly that string in T2 (or prove acceptance then replay in one scenario with an isolated baseline). `test/helpers/server.mjs::loginTfa` performs a fresh password challenge before the second factor; keep that end-to-end path and its `400`/`invalidTfaCode` assertions. For causal proof, compare a controlled adjacent-step red (old recompute) with the replay of the accepted, still-in-window code across the same boundary. Keep the control clock scoped to the fixture/child where needed; a parent-only `Date` mock cannot control the spawned server. Also verify the guard via fixed-time `verifyTotpCode`/factor state as needed so expiry alone cannot turn the replay test green. This is `totp.js` plus `server.js::verifyTotpAgainstFactors`, not `oidc.js`; do not widen the window, tweak replay counters between acceptance and replay, or add a production auth bypass.
- **D-89:** The retained main CI red is the **exact-phrase Boot B** case, not the throttle test. It waits for `restore_runs.snapshot_tag === 'pre_restore'` for the returned run ID; HTTP 200 only acknowledges the trigger. `openReader` already keeps one persistent handle per test, so swapping open/close for persistence is not a fix for this red. `pollDb` swallows all read exceptions and throws a bare timeout. Keep the bound; make the predicate's run ID, last status/stage/tag/link/error, last SQLite error code and elapsed time visible, fail on unexpected reads, and distinguish terminal failure before the desired state. Compare that raw view with server-owned history (`GET /api/backup/restore/runs`, exact returned ID) and sanitized writer traces through pre-snapshot export, snapshot emit, terminal emit, and lock release. Account for session revocation after successful commit: a late 401 is not a missing run, and `/current` only sees running rows. Use history as a dual-observer diagnostic first, not as blanket replacement for raw lock and database assertions. If only product-observable readiness moves to history after proving a visibility issue, keep independent storage assertions where the test's intent is storage and keep separate cross-process regression coverage. If the writer never publishes, investigate actual export/fixture/restore failure instead of patching the poll. If neither reproduces, retain the CI evidence and document the unresolved cause; no larger deadlines, retries, serialization or skip.

## Data Flow and Blast Radius

| Surface | Flow and risk | Verification target |
|---|---|---|
| Sweep & run history | `runBackupSchedulerPass` advances schedule and writes standalone `skipped_overlap`; export emitter writes start/stage/finish and fallback failed recorder is load-bearing. Timing/false errors after commit can affect one-row-per-fire and notification behavior. | Preserve Phase 147 API assertions and held-upload barrier; add separate raw reader proof while the upload is held. Test both active export overlap and distinct restore-lock refusal, scheduler failure recorder and next-run advance. |
| Export snapshots / sinks | `export/backup.js` already distinguishes SQLite `wal_checkpoint(TRUNCATE)` → `VACUUM INTO` → read-only **different snapshot file** from PG collection. Local/S3/FTP/SMB archive delivery follows collection; S3 held PUT exposes the timing, not a transport defect. | Exercise SQLite snapshot/CLI maintenance and backup-export, then success/failure/checksum/read-back and recorded upload truth for existing enabled sinks, plus PG parity. Do not touch transport, archive, retention, or checksum rules. |
| Restore, including D-89 | `POST /api/backup/restore/instance` claims persisted lock, awaits start row, then runs asynchronously. `restoreInstanceUnit` exports `pre_restore` and persists the snapshot link before bulk `db.tx`; commit precedes session revocation, terminal status and release/cleanup. | Preserve mid-restore live reads, no precommit revocation, exact phrase/three-attempt throttle, stage/link, failed-source and lock-release checks. A post-commit diagnostic must not send restore into a false rollback/repair path. |
| General writer hot paths | Lower thresholds or synchronous per-commit checkpoints affect all SQLite writes (sessions, documents/FTS, audit, boot/CLI), not just backups. | Compare mixed writer latency, event-loop responsiveness, WAL growth and busy/incomplete counts with active readers and after release. No new PG logging or queries. |

## Scaling Considerations and Anti-Patterns

The relevant scale is commits per second, size of restore/export transactions, and oldest active snapshot—not number of users. Avoid a full checkpoint per statement, reader-side polling checkpoints, retrying already committed writes, and reopening raw readers on every tick. Avoid putting dynamic search state in the HTTP cache or fixing server HTML with CSS. Keep Phase 147 and D-89 evidence separate until an A/B ties them together.

## Integration Points and Build Order

1. **WAL + D-89 diagnosis first:** add a deterministic, independent-observer WAL fixture and run D-89's named Boot B trace in parallel as a baseline. Capture platform/runtime and contention controls.
2. **Land the evidence-backed adapter/lifecycle fix before or in the same phase as D-89.** Verify sweep/export/restore and PG parity, then rerun D-89 under the same pressure and apply only the remaining test or production correction the trace proves. Record red/green and repeated isolated plus representative concurrent runs without masking; keep instrumentation out of shipping code.
3. **Wiki UX and T2 can proceed in parallel.** Both wiki changes share route/browser coverage, so co-plan their fences. T2 is test-local; if trace work needs temporary `server.js` edits, isolate them from other work. Preserve Phase 145/146 gates and remove any temporary clock/trace plumbing not approved as test infrastructure.
4. **Close the combined gate:** zero new runtime dependencies, zero DDL and pin moves; full baseline 3371 tests / 3339 pass / 0 fail / 32 skipped or better (new tests additive), plus existing lint/format and dedicated wiki/CI gates. A passing suite alone is not causal proof for either flake.

## Sources

- `.planning/PROJECT.md`; Phase 147 `147-BACKUP-EVIDENCE.md` Task 2 addendum and `147-EVIDENCE.md` retained CI failure; Phase 145 `145-VERIFICATION.md` 66-route replay; Phase 146 verification and OIDC fences.
- `db-adapter.mjs` (`sqliteRun`, `sqliteTx`, `ftsSweep`, `sqliteOnly`, `connectDb`), `server.js` (`runBackupSchedulerPass`, restore trigger/history, `wikiNotFoundPage`, `verifyTotpAgainstFactors`), `export/backup.js`, `export/restore.js`, `src/core/wiki-site.js`, `src/wiki/search.js`, and the test files above (repository inspection; no new runtime replay performed in this research).
- SQLite official references (via Context7): [WAL and concurrency](https://www.sqlite.org/wal.html), [auto-checkpoint](https://www.sqlite.org/c3ref/wal_autocheckpoint.html), [checkpoint modes](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html), [PRAGMA reference](https://www.sqlite.org/pragma.html#pragma_wal_checkpoint).

---
*Architecture research for Projects Studio v3.22 • 2026-12-05*
