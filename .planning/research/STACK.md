# Stack Research

**Domain:** Projects Studio v3.24 — deterministic integration tests, restore reliability, and internal-route hardening

**Researched:** 2026-12-07

**Confidence:** MEDIUM — current API/engine semantics verified; the archived failure signatures do not establish every root cause.

## Recommended Stack

**Add no runtime or dev packages.** Use Node 24 built-ins and the current database/mailer seams. The new capabilities are ownership of test resources, explicit completion and read boundaries, and a controlled CI environment. No Node major upgrade, driver replacement, or schema change is indicated by stack research; flag any measured need for infrastructure or schema changes at plan phase.

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|---|---|---|---|
| `node:http`/`node:net` + child readiness | Node 24.x | FLK-03: bind the real test server to loopback port `0` and publish its assigned address after `listening` | The OS owns allocation and the child holds the socket until teardown. This eliminates the probe-close-to-bind race, rather than narrowing it. Deterministic **ownership**, not a deterministic port number. |
| `node:test` + `node:fs`/`node:os` | Node 24.x | FLK-04: per-case database/child ownership, ordered teardown, explicit completion and contention controls | File isolation alone does not isolate a shared database or order async work. Use `mkdtemp`, fixture cleanup and deterministic barriers in the existing runner, retaining the ordinary concurrency of 2. |
| `node:http`/`node:fs` + existing CI | Node 24.x | FLK-06: local upload fixture, exact CI replay, and a joined writer/cleanup lifecycle | The historical red was a leftover-file assertion, not evidence that the 413 status was wrong. Replaying equivalent source and runtime plus classifying the cleanup chronology is more useful than changing HTTP clients. |
| `node:sqlite` + `db-adapter.mjs`; existing `pg` | SQLite 3.53.4 on observed Node v24.21.0; `pg` 8.23.1 locked | WAL-02: enforce post-commit fresh reads on both adapters | SQLite WAL reads committed frames without copying them to the main DB. PG needs the same commit-before-observation contract, not a checkpoint analogue. |
| `node:crypto` | Node 24.x (`timingSafeEqual` since 6.6.0) | Shared token comparison for five pre-existing internal routes | Compare equal-length digest `Buffer`s for variable-length tokens and keep the existing fail-closed route contract. No crypto library or route middleware required. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---|---|---|---|
| `node:diagnostics_channel` / `node:perf_hooks` | Node 24.x built-ins | Optional targeted lifecycle events or elapsed-time evidence | Prefer the archived structured capture and narrow explicit events. Add channels only for an actual consumer and keep them default-off and secret-free. Measure event-loop delay only to distinguish runner scheduling from storage/logic failures; use monotonic timestamps for same-process durations, not to order unrelated processes. |
| `node:async_hooks` (`AsyncLocalStorage` only if needed) | Node 24.x built-in | Optional correlation across async calls within a process | Begin with explicit test/run IDs and child/parent joins. Do not add global async tracing, and do not use async context to imply commit, socket ownership, or cross-process synchronization. |

### Development Tools

| Tool | Purpose | Notes |
|---|---|---|
| Existing `node:test` scripts and Phase 155–158 archived drivers | Fail-first/contrast and proof at production test concurrency | Preserve unfiltered suite and first-attempt results. Named tests are diagnostic controls, not equivalent to the unfiltered CI job. No retries or globally longer waits. |
| Existing GitHub Actions unit job + Node `os.tmpdir()`/`fs.statfs` | D89-01 scratch placement and resource diagnostics | Set `TMPDIR` before the test process starts so parent/child helpers agree. Inspect actual mount, writable path, bytes/inodes and effective quota; filesystem free space is not proof of per-user quota. |

## Installation

None. Keep normal lockfile-based installs; no new npm package, sidecar service, or Docker image layer. Exact runtime/image versions can be pinned for **diagnostic replay** without changing the normal supported Node major.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|---|---|---|
| Real child binds `0`, reports actual endpoint | Parent binds and transfers a live listener handle over child IPC | Only when another fixture must learn the port before the child boots. Keep ownership continuous through handoff; extra IPC/platform complexity is unnecessary here. |
| Separate DB/data dirs per case; explicit lock barrier when testing contention | Shared fixture with serial tests | Only for a deliberate same-instance lifecycle scenario, such as reboot; join the old child and close reader handles before reusing its directory. |
| Await commit, then use fresh read scope | Read through writer/adapter or reopen a SQLite reader | Use a writer-side query as a diagnostic witness, not as a replacement for an independent reader assertion. Reopen only where replacing DB identity or a known pinned snapshot requires it. |
| Verified disk-backed fixture scratch | Raise existing runner quota or bounded RAM-backed `/dev/shm` | Use a quota change if CI proves quota exhaustion and path relocation is unsuitable. Use `/dev/shm` chiefly as a Linux diagnostic contrast, or only with measured tmpfs/cgroup headroom; it is not a portable default. |

## What NOT to Use

| Avoid | Why | Use Instead |
|---|---|---|
| `get-port`-style number discovery, fixed per-worker ports, bind retries | A released number isn't a lease; per-worker ranges don't cover other jobs/processes | Bind the real listener to `0`, keep it bound, join owned readiness. |
| Suite serialization, longer poll budgets, arbitrary sleeps | Masks the original overlap and splits proof from ordinary CI | Per-fixture ownership, explicit lifecycle boundaries and matched fault/control evidence. |
| `wal_checkpoint(TRUNCATE)` or `busy_timeout` as a visibility barrier, journal-mode changes, `read_uncommitted`, a new SQLite driver | Checkpoints transfer frames, not reader snapshots; busy waits address contention, not freshness | End the old snapshot and read the same DB after the writer commits. |
| Timing-safe packages, custom JS byte loops, secret-length-based refusal branches | No added value over the native primitive; a byte loop or early length check does not provide the desired comparison property | Compare fixed-size native digests; preserve a single public refusal shape. |

## Stack Patterns by Variant

**FLK-03 — replace the default `freePort()` in `test/helpers/server.mjs`, not just the case in `groups-config-api.test.mjs`.** `server.js` already parses `PORT='0'` as numeric zero but the listen log interpolates configured `PORT`. Publish the actual bound address/port in an opt-in structured child message (IPC or dedicated stdout with a fixture identity), then check health against that endpoint. The child must identify its own listen before a health response counts; handle child spawn error, exit and bind error as startup rejection, and await child teardown before disposing its directory. Preserve fixed-port callers, the occupied-port negative control, and default production bind/env behavior. Audit `env.PORT` precedence and existing log consumers before modifying the helper. Prove two simultaneous default starts get distinct owned endpoints and the explicit-port path still rejects a foreign responder. Ports chosen by probing for unrelated mocks need not all migrate, but can still race if they release the socket before actual use.

**FLK-04 — isolate actors, then order completion.** The `:882` test already uses a fresh directory and child; adding `mkdtemp` again is not a fix. Join the exact `runId`, child, DB identity and lock claimant. Use distinct fixture directories for unrelated work and a controlled same-instance contention case with a held claim, competing request, explicit release and verification of the original 409/no-mutation contract. A fresh observation of `done` followed by a claimed lock could be late release, a leak, or a different claim; compare committed lifecycle transitions with fresh-reader evidence before selecting the fix. If `done` is the public completion boundary, don't weaken the assertion to expect eventual unlock: order terminal publication with completed release, potentially in one adapter transaction where legal, and preserve global exclusion throughout the destructive work. Do not relax the lock or clear a foreign claim. Close test-owned readers before stopping the child/removing its directory; PG fixtures also require distinct databases or supported namespace isolation, not just distinct local directories.

**FLK-06 — reproduce the leftover-file signature rather than infer it from a green same-SHA run.** Retain the phase 157 evidence and record the runtime/image digest, Node patch, kernel, mount/filesystem, libuv/threadpool settings if relevant, CI event, lockfile hash, test order/concurrency and load companion. Same commit is not same environment; first match the recorded CI command/runtime, then change one variable at a time. Trace response end, writer open/close, unlink result, and test directory read, joined by fixture ID and filename, not by comparing uncalibrated process clocks. For deterministic regression, use a small test seam with explicit writer/cleanup barriers, rather than generating load until the historical schedule happens. `server.js:uploadBinary` currently starts unlink without awaiting it after `out.destroy()`; the likely repair surface is to preserve draining, await writer closure and completed cleanup before sending the keyed 413, and surface real filesystem errors instead of silently treating them as clean deletion. Revalidate partial cleanup, server liveness and unchanged limits. The old logs did not distinguish pending unlink, failed unlink, or stream-open ordering.

**D89-01 — change a measured environmental bottleneck, not the deadline.** Match the exact `restore-instance.test.mjs:pollDb` predicate and repaired reader shape before running an A/B under the original CI load. Compare the existing `/tmp` against a private disk-backed `TMPDIR` (e.g. a fresh subdirectory under `RUNNER_TEMP` **if** it is in a different or adequately provisioned storage/quota domain). Check writable bytes/inodes, path identity, actual quota and `ENOSPC`/`EDQUOT` evidence; capture restore stage and writer/read diagnostics before treating quota as causal. Verify archive/extraction scratch and DB paths independently; `TMPDIR` does not move explicitly configured paths and a redirected path must preserve any same-filesystem rename requirements. Run cleanup on success and failure. If unmodified and relocated runs share the same failure or no natural failure is captured, do not claim quota is the cause. Infrastructure changes need explicit planning approval.

**WAL-02 — define visibility at the DB seam, not by a tunable.** For an ordinary independent read of the same local SQLite database, a read transaction opened after a successful commit sees the latest committed state, including pages still in `-wal`; an existing read transaction retains its end mark. A checkpoint neither invalidates that snapshot nor makes an uncommitted event visible. Use short autocommit reads or explicit, fully completed read scopes; do not hold an outstanding iterator/statement or open read transaction across polling ticks. Distinguish same file identity and sidecars from a copied main DB, a replacement/reopen restore flow, or a different file. SQLite WAL requires participating processes on the same host with compatible local filesystem locking/shared memory. At the project seam, use `db.tx` with scoped writes, await the outermost commit and start a new independent read after acknowledgment; test old snapshot **and** fresh read without forcing a checkpoint. In PG, use the existing transaction client for the writes, await `COMMIT`, then issue a fresh query to the same primary/database. Default Read Committed takes a snapshot per statement; Repeatable Read/Serializable need a new transaction for freshness, and replicas aren't covered. Put this contract in the adapter/test reader seam (`asReaderApi` for DR), not a production diagnostic route or a fallback that silently prefers writer results. If a fresh same-file SQLite reader still disagrees after a proven commit, retain versions, identities, WAL/SHM observations and exact scope state before attributing it to the engine. The archived WAL campaign did not reproduce that contradiction.

**Timing-safe guard — preserve the five-route scope.** Wire a shared predicate to reminder-pass, webhook-pass, email-pass, backup-scheduler-pass, and backup-rotation-pass in `server.js` (two backup routes share one token). With no configured nonempty token the route remains absent; reject non-string, malformed and duplicate credential headers as applicable without normalization or permissive decoding. For variable-length string tokens compare SHA-256 digests of the exact UTF-8 bytes with `timingSafeEqual`; a fixed public format can instead compare equal-length raw bytes after format validation. Do not log tokens/digests, change existing env read lifetime without reason, expose different refusal payloads, or claim that hashing makes the full handler constant-time. Use functional contract tests covering configured match, unset/empty, missing, wrong same/different length and malformed credentials; don't use timing benchmarks as the correctness gate. **Scope check:** live source also has a plain comparison on `restore-probe`; it is distinct from the named five and warrants explicit owner scoping. `oidc-clock` already uses `timingSafeEqual`.

**Other cleanup — confirm current code before planning work.** `mailer.js` already reads and validates `MAIL_REPLY_TO` and emits `Reply-To`; `.env.example` and Compose already pass it. Verify current supported send paths and documented behavior (e.g. `docs/DEPLOY.md`) rather than introducing another parsing path. `src/core/api.js` already removed the inert OIDC client getter/state in Phase 146; retain the server `/api/config` contract unless separately scoped. `IN-01`: preserve sealed archived evidence while retiring the unused binding/suppression in any maintained driver. `IN-02`: use a fail-closed boolean/total assignment on the existing claims paths and preserve eligibility behavior. None of these items needs a library.

## Version Compatibility

| Package A | Compatible With | Notes |
|---|---|---|
| Node 24.x | `.nvmrc` 24, GitHub Actions `setup-node`, `node:24-alpine` | Local research observed Node v24.21.0 + SQLite 3.53.4; major tags/selectors float. Record `process.version`, `process.versions.sqlite`, SQLite SQL version if needed, and the exact CI image/runner. Don't assume historical CI or Alpine used the local patch. |
| `pg` 8.23.1 (current lock) | Existing adapter and `POSTGRES_TEST_URL` test path | Keep installed version and server target unchanged; log server version/isolation for parity evidence. The documented statement-snapshot rule is not a proposal to move to PostgreSQL 19. |

## Sources

- Context7 `/websites/nodejs_latest-v24_x_api` — [Node 24 `net`](https://nodejs.org/docs/latest-v24.x/api/net.html#serverlistenport-host-backlog-callback): kernel binding of port `0` and address after listening; [Node 24 `crypto`](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptotimingsafeequala-b): equal-byte-length operands and surrounding-code caveat. The index returned its current v24 docs, not a point-release-specific snapshot.
- Context7 `/websites/sqlite_docs` — [WAL concurrency](https://www.sqlite.org/wal.html#concurrency), [transaction isolation](https://www.sqlite.org/isolation.html), [checkpoint modes](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html): reader end marks, shared WAL and distinction between checkpointing and visibility.
- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) — verified default Read Committed statement visibility and Repeatable Read snapshot boundaries.
- Repository: `.planning/PROJECT.md`; archived v3.23 Phases 155–159 (particularly `156-HISTORICAL.md`, `157-HISTORICAL.md`, and the `158-ROUTE-*` files); current `test/helpers/server.mjs`, restore/upload tests, `server.js`, `db-adapter.mjs`, `mailer.js`, `src/core/api.js`, `.nvmrc`, `Dockerfile`, `.github/workflows/ci.yml` and `package-lock.json`.

---
*Stack research for Projects Studio v3.24 — Close Everything by Fixing. Research only; no production changes or suite execution.*
