# Architecture Research — Projects Studio v3.24

**Domain:** Correctness and test reliability in the existing Node/SQLite/Postgres monolith

**Researched:** 2026-12-07

**Confidence:** HIGH for code locations and prior dispositions; MEDIUM for proposed designs. Historical FLK-03/04/06 causes and the WAL-02/D89-01 mechanisms are not established by the sealed evidence.

## Standard Architecture

### System Overview

```text
node:test / standard gate ── test boot helper ── child-owned loopback listener
         │                                      │
         │                 SPA/HTTP ─────────── server.js
         │                                      ├── upload stream → filesystem
         │                                      └── restore lifecycle → export/restore.js
         │                                                           │
         └── independent DB observation                    db-adapter.mjs
                 │                                           ├── SQLite / WAL
                 └──── same backing store, separate reader ──┴── Postgres primary
```

No new service, runtime dependency, public route, or general rewrite. Keep the standard gate, existing Playwright server/base URL contract, and Docker production listener unchanged unless a concrete affected consumer is identified. Keep test diagnostics on the test side.

### Component Responsibilities

| Item | Existing component to modify | New components / preserved contracts |
|---|---|---|
| FLK-03 | `test/helpers/server.mjs` `startServer` owns boot policy, child identity, readiness, and teardown. `server.js` listen callback reports the actual bound port. | Possibly a small child-ready parser in the helper; no port broker. Preserve explicit occupied-port refusal, fixed production port, and helper return shape. Inventory direct `freePort()` callers; migrate only affected probe-then-spawn paths. |
| FLK-04 | `server.js` owns durable acquisition/release at the existing `restore_lock` CAS; `export/restore.js` participates in lifecycle completion. | At most one shared restore ownership/finalization function. No worker-local lock. Keep global exclusion, manual/scheduled backup refusal, start response, and stale boot sweep. |
| FLK-06 | `server.js` `uploadBinary` owns the complete partial-file lifetime and stable overflow result; `test/upload.test.mjs` observes real HTTP, directory state, and health. | At most local single-settlement cleanup helper. No new cap, upload API, or buffered body. |
| WAL-02 | `db-adapter.mjs` owns commit semantics; the affected read boundary owns the actual reader lifetime. `test/wal-visibility-trace.test.mjs` remains the independent witness. | Default to no new facade method: use awaited commit and a fresh snapshot. Add a narrow semantic method only if cause and consuming handoff require it. |
| D89-01 | `test/restore-instance.test.mjs` and `test/restore-routes.test.mjs` own predicate and evidence topology; CI or fixture setup owns scratch and resource budgets. | Optional shared deadline/diagnostics plumbing in `test/helpers/` only once both old topologies have parity tests. No retries or DB product changes for a demonstrated environment issue. |
| Hardening | `server.js`, mailer/deploy docs and tests, current SPA contract, planning evidence and seed metadata. | Independent changes from flake fixes; see below. |

## Recommended Project Structure

```text
server.js                  # bound address, restore ownership, upload, existing token gates
db-adapter.mjs             # commit/read boundary; proven engine-specific behavior stays here
export/restore.js           # run completion/cleanup; no process-local lock authority
test/helpers/server.mjs    # owned boot and child teardown
test/{db-adapter,wal-visibility-trace,restore-*,upload}.test.mjs
.github/workflows/ci.yml   # only an evidence-backed test-job resource change
mailer.js / docs/DEPLOY.md / .env.example / docker-compose.yml
src/core/api.js           # confirm client getter already gone; preserve config API
.planning/                # new evidence lane, old manifests and raw bytes retained
```

### Structure Rationale

- **Runtime invariants belong where the resource is owned:** the listener reports its address, the DB row arbitrates cross-process restore access, the uploader owns stream cleanup, and the adapter owns what commit completion means. Harnesses observe these invariants rather than compensate for violations.
- **Tests own fixture topology and environment:** endpoint discovery, independent reader roles, deadlines, scratch capacity, and evidence retention are not public application features.

## Architectural Patterns

### 1. FLK-03: the test chooses an ephemeral port policy; the child binds it

`startServer` currently reserves via `freePort()` and releases the temporary listener before spawning. That leaves a real TOCTOU gap; Phase 155 did not attribute the historical `:35055` to that gap (or to a stale child, sibling, or external holder). Remove the gap as a mechanism without claiming historical identity from a synthetic collision. `server.js` already parses the string `'0'` as zero; the minimal change is to advertise `server.address().port` after the successful listen, retaining the fixed-port log behavior. Feed the actual port from **that child's** output (complete lines, handle chunk splits, not a guess from health) to the test helper, then check health/config on that socket and child liveness. Strip or normalize conflicting `env.PORT`/`HOST` overrides after a caller census; preserve explicit fixed-port use where needed. On error/exit/time budget, diagnose and fail once; await child termination before deleting an owned fixture. Keep the existing decoy test a negative control; add successful overlapping child boots with distinct port/fixture identities. If only eliminating the code-level race is proved, do not relabel the historical raw record.

### 2. FLK-04: one lock owner per restore attempt, not merely per operator

The route currently claims before the asynchronous start emit; `export/restore.js` gets a release callback and several paths publish terminal status before the release. Some paths treat release as best effort. These are concrete ordering/ownership risks, not yet an attribution of `restore-overwrite`'s historical `:882` failure. Use Phase 156's joined release CAS / actual read / holder generation discriminator first: late, leaked, different owner, or visibility indeterminate. Route owns the claim-to-handoff interval, so a failed `start` emit/launch cannot strand a claim. Thereafter a single lifecycle finalizer owns release after the last restore mutation/cleanup, with an observable failed release and a checked CAS; don't manage it independently in both route and worker.

If **late visibility of release** is proved, make terminal row publication and lock clear one adapter transaction at the existing terminal event seam, after work is complete (without leaving an unlocked interval while mutation is in progress). Join the existing `scope` for run/outbox updates so Phase 156 FLK-05 tx-join behavior stays intact; do not nest a second adapter transaction or move delivery before commit. If **stale/wrong owner** is proved, require a per-claim identity or fencing value in release, including same-user different-run tests. Reuse current fields only if uniqueness and current `claimed_by` semantics are demonstrably preserved; millisecond `claimed_at` alone is not a unique fence. If a new field is essential, require owner-approved dual-engine migration. Boot sweep remains crash recovery, not normal cleanup; test only supported topology and don't assume a second live server's boot sweep is safe against a live holder. Check concurrent exclusion, injected pre-handoff/finalize error, and applicable import/overwrite/DR paths; keep the original lock assertion and FLK-05 isolation proof observable separately.

### 3. WAL-02: establish a fresh-committed-read contract, not a checkpoint policy

The baseline adapter's `sqliteTx` awaits the body, executes `COMMIT`, and only then returns; `pgTx` awaits `COMMIT` on its checked-out client. SQLite's held read transaction is expected to be stale; a normal fresh reader on the same DB and WAL/SHM should not require copying frames to the main file. Postgres primary's fresh statement likewise sees commits that precede the statement (don't require PG's `READ COMMITTED` transaction to behave like a held SQLite snapshot; use the equivalent snapshot isolation in the control). The qualifying miss is **committed writer marker observed, independent fresh cross-process read = 0, held-snapshot and rollback controls valid**. A writer-side read may see its own uncommitted writes, so prove the commit actually completed and not merely a scoped read; specifically check top-level `get/run` ownership versus an in-flight SQLite `tx`, which shares the handle. Do not assume this is what happened in WAL-02.

| Option | Decision |
|---|---|
| **Commit + fresh read** | **Preferred.** Make the adapter's completion contract explicit and verify with actual independent connections/processes, same storage identity, awaited commit, no stale reader transaction/statement, rollback negative. Repair the narrow cause: escaped/unawaited write or shared-connection transaction ownership at the adapter/handoff; stale reader lifecycle at its boundary; unsupported filesystem/runtime topology where proved. No API or DDL unless required. A local promise/barrier cannot fix an independent reader using the wrong DB, stale snapshot, or bad filesystem. |
| **Explicit checkpoint / physical publication barrier** | Only if the proved consumer needs a *self-contained file*, not a logical read of a live DB. Prefer the existing snapshot/export boundary for that need; otherwise name a narrow adapter operation for the proven artifact handoff and validate busy/incomplete status. SQLite `PASSIVE` can be incomplete; stronger modes can block on writers/readers. Do not put `wal_checkpoint` on `run`, `tx`, route acceptance, or poll ticks. PG has no equivalent SQLite file handoff; preserve logical read contract using commit and a fresh primary statement, rather than treating a PG no-op as equivalent artifact publication. A checkpoint must not be used to force old snapshots to see new rows or mark already committed writes as failed. |
| **Read-your-writes wrapper** | Only useful to transport an explicit commit/fresh-read relationship, if this cannot be expressed with existing calls. A same-connection read or writer fallback can turn the independent fresh-reader failure into a false green. Keep the independent observer; no global wrapper, cache, retries, or sticky DB session for ordinary calls. |
| **Engine-specific docs only** | Document held snapshots, local WAL sidecar ownership and caller expectations either way. Documentation cannot close a qualifying fresh-reader miss. If a runtime upgrade or supported filesystem change is necessary, it is that tested intervention—not the docs—that fixes the mechanism. |

First capture ordered writer commit, return, reader open/start/read, DB/WAL identity and runtime/filesystem on the matching runner, preserving the existing post-hoc checkpoint telemetry (no pre-read checkpoint). Establish a regression that fails at that boundary. If the valid miss still cannot be reproduced, the milestone's closure goal is blocked on evidence; do not reopen closed STO-02 by assumption or count additional 20+20 normals as proof of repair. v3.24 can authorize an adapter fix if supported, but that does not change what the old route observed. Qualify logical visibility plus rollback, proper snapshot control, competing operations and backup/restore guards on SQLite and actual PG (no skip/mocked PG parity); preserve diagnostic WAL cohorts separately.

### 4. D89-01: correct resource conditions or the producer, not the assertion

Phase 158 observed 30 eligible natural greens; the single induced attempt was consumed before the intended Boot B deadline path, and SC1 stayed unmet. The historical timeout's `db.get is not a function` is a failed diagnostic leg, not a storage diagnosis. CI load, tmp quota, reader visibility, and producer not reaching `pre_restore` are candidates, not equivalent. Obtain a named-case natural red with both independent legs and an unfiltered row probe for the expected run, keeping the persistent `asReaderApi` topology in `restore-instance` and actual open/read topology in `restore-routes` distinct. Correlate writer stage/commit, reader view, deadline/tick lag, test fixture volume/free space/inodes/actual quota, and CPU/IO pressure by runner/job. Terminal probes never rescue a timeout into a pass.

- If constrained IO/space is causal, bound and clean fixtures or provision a per-job scratch path with verified headroom (`TMPDIR` scoped to the test job/fixture, not production data; `df` alone does not show all user quotas). Preserve a matched constrained baseline vs provisioned candidate with the same workload, concurrency, assertions and budgets; do not assume a RAM-backed path has headroom. Treat any CI topology/resource-policy change as explicit review. Fix a product stage stall or stale-reader bug in its own lane if the evidence instead points there.
- `pollDb` should use one monotonic wall-time budget and only repeat nonmatching observations (and genuinely classified transient reads), never a boot, request, assertion, or restore. Keep 60 s DR and 20 s sibling budgets for comparison; no sweeping timeout bump, extending deadline under load, or parallel poll stacking. Cap scheduling by remaining budget and don't start or accept an observation past the deadline. Fail immediately on invariant/persistent errors, retaining first error code and stage; bound terminal diagnostics and retain a discriminating `pollDb timeout — ` bundle with leg errors distinguished from missing rows. Changes to timing or payload are a separately versioned regression/observer if sealed consumers depended on the old bytes or shape.
- Validate legitimate delayed progress, hung producer, predicate/reader error, and scratch exhaustion as distinct outcomes; no widening predicate or accepting "row exists" instead of `pre_restore`/terminal state. Test harness controls validate the detector but are not natural D89-01 fix credit.

### 5. FLK-06: one stream lifecycle owns both cleanup and overflow result

Phase 157's historical red reached the leftover-file assertion, with no joined unlink/writer chronology. `uploadBinary` currently destroys the writer and calls fire-and-forget `unlink`; request `end` can reject 413 without waiting for file cleanup. Capture and classify pending cleanup, failed cleanup, or callback-before-read with a leftover (writer/open ordering), and distinguish a transport/status divergence from filesystem cleanup. For a cleanup cause, stop writes at the cap, keep draining as required for a stable 413, settle writer closure before unlink, and coordinate bounded cleanup completion with the response. Preserve unrelated files and the existing `{code: 'uploadTooLarge'}` contract; log/classify genuine cleanup errors rather than report silent success. Use one finalization path for request abort, write error and over-cap with consistent ownership; preserve bounded streaming/backpressure and no new quota exemption. Assert key, status, immediate partial-file absence and subsequent health; don't poll until the directory is clear. Keep UPL-01's transport scenario and finding distinct.

### 6. Hardening: change the smallest current seam, or verify it is already discharged

| Item | Integration and qualification |
|---|---|
| IN-01 | `SERVER_PATCH_TEMPLATE` and its `void` are in the archived Phase 156 driver. Preserve historical bytes and old validators; if still actively used, remove dead code in a versioned successor, with a pointer/digest to the original and equivalent replay/validator checks. Do not retrofit the historical seal for lint aesthetics. |
| IN-02 | `server.js` restore-failure outbox handler: assignment is currently made in both branches. Use a total boolean expression or an early-return catch with the same warning/fail state. Preserve one tx, gated enqueue, and delivery only after commit; rerun FLK-05 proof after this change. |
| Internal token gates | Replace direct comparisons only on `reminder-pass`, `webhook-pass`, `email-pass`, `backup-scheduler-pass` and `backup-rotation-pass`. Reuse the existing constant-time helper if its input contract fits; retain missing/empty/type guards and indistinguishable `404` on disabled/incorrect tokens. Test valid/invalid/absent and Unicode byte-length cases without logging token material. Do not change route verbs, bodies, success or existing hardened routes. |
| `MAIL_REPLY_TO` | Current `mailer.js` already validates the setting and emits `Reply-To` in seven builders, and `.env.example` and Compose already forward it. Keep the supported feature, verify the live configured/default paths and representative outbound header behavior (including no header when unset and invalid-address refusal), then sync `docs/DEPLOY.md`. Do not add separate config reads per route or change SMTP envelope semantics. |
| `api.oidcMode` / `SEED-261130` | `src/core/api.js` documents Phase 146's removal of client state/getter; verify the no-consumer contract and keep the boot-frozen `/api/config` enum or null and existing auth semantics. Record shipped seed status against actual Phase 130–133/146 evidence; do not revive the getter to close a stale task. |
| Compose image | Current sample pins `3.18`. Keep the fixed deployment port, update the image to the selected version backed by the tag/publish job (check actual GHCR tag mapping), and keep `package.json`, release tag, and deploy docs aligned. Publishing requires the authorized release step; planning does not move a historical tag. |

## Data Flow

```text
test boot policy → child bind(:0) → child's bound-port announcement
                 → test helper validates owned address and HTTP readiness → requests

route CAS claim → validated handoff → restore work + cleanup
                → terminal transaction (event/outbox + release if late release proved)
                → commit → independent observer / post-commit effects

writer records marker → adapter commit resolves → orchestrator releases read gate
                      → independent fresh snapshot reads same DB identity
                      → compare marker and held/rollback controls
```

Ownership remains scoped to the bound child socket, the durable restore row, or the specific transaction/connection. No new SPA state, generic poll API, or new background service. A D89 terminal probe is an observation, not a second chance for the run.

## Scaling Considerations

| Pressure | Guard |
|---|---|
| Overlapping test workers | Fix binding at the point of ownership; maintain ordinary concurrency and isolate diagnostic campaigns from each other for attributable load. |
| Restore contention and WAL traffic | Prefer narrow transactions and release when restore work truly ends; preserve SQLite/PG behavior rather than paying a checkpoint or global writer lock on ordinary commits. |
| CI fixture IO | Track peak scratch consumption, cleanup and per-runner capacity; only provision extra space or change runtime after matched causality evidence. |

## Anti-Patterns

- **Green means fixed:** existing no-repro cohorts, skip-only cases, synthetic controls, and ordinary green gates are not matched proof of a historical repair. Keep unknowns separate; retain failing evidence rather than retry it away.
- **Observer becomes the remedy:** no stale-snapshot refresh by checkpoint, no fallback to the writer, no softer lock/file assertion, no post-deadline success, and no reuse of occupied-port tests as natural reds.
- **One wide reliability commit:** moving listener/test/CI/topology/DB semantics together breaks causal attribution and can invalidate the sealed recipes.

## Integration Points and Build Order

| Order | Lane / independent integration boundary | Gate before moving on |
|---|---|---|
| 0 | **Evidence intake** — immutable v3.23 baseline refs, Phase 154 protocol, 155–158 routes/manifests/raw artifacts, 159 ledger/skip reference. Write new v3.24 lane manifests, root-cause stop bars and source allowlists before launch. | Record v3.24 owner reopening separately from old triggers/dispositions. Use exact SHA + matching environment + observer hash. Keep old literal paths/phase coordinates in records: use checkout of the original commit or an external path map after archive relocation, not historical edits. |
| 1 | **WAL-02 feasibility first** — fresh reader on same storage; compare reported commit against independent visibility on the matching runner, disambiguate snapshot/shared-handle/device/runtime causes. Begin before port, restore, poll, tmp or runtime changes can perturb this evidence. | Select a production seam only on mechanism evidence. Escalate required infra/DDL/runtime exception or no eligible witness rather than promising a checkpoint. Qualify narrow fix separately on both engines with adapter/backup/restore guards. |
| 2 | **FLK-03 harness isolation** — can be prepared independently after port baseline evidence is captured on untouched source and merged as a small listener/helper patch. | Test deliberate refusal, concurrent successful handoff, cleanup and a standard gate. Reattest load siblings that boot through this helper; when interpreting historical WAL-PAIR (also boots a sibling), don't call altered load identical without evidence. |
| 3 | **FLK-04 and FLK-06 separate changes** — both touch `server.js` but disjoint logic; use focused candidates and independent proof. FLK-04 lands after WAL adapter contract if both touch DB transaction ownership. | Capture original lock identity/read and upload chronology on baseline before fixes. Compare red/green with matched inputs and requalify regression contracts; keep FLK-05 and UPL-01 guard evidence separate. |
| 4 | **D89-01 environment or producer fix** — capture the original CI/runner boundary early on baseline, before changing IO/concurrency or either restore family. Implement/qualify after commit and restore contracts stabilize, keeping any material runner change a separate comparison. | Demonstrate discriminating old failure and resolution under matched stress; timeout guard and resource tests independent. A changed topology resolving failure is valid only if the topology change is the proved intervention. |
| 5 | **Hardening / deploy housekeeping** — independent reviews and small commits; IN-02 after FLK-04 and FLK-05 guard. | Negative auth gate tests, outbox parity, mail/header + stale-getter verification, Compose contract and image smoke. |
| 6 | **Integrated qualification** — normal gate at final frozen SHA and named proof lanes, plus existing lint/format/build/E2E/Docker and actual PG validation. | Preserve exact skip-name multiset; prior baseline 3384/3351/0/33 is context, so account explicitly for added passing tests, no new skips or D-06 signatures. Use Phase 154 red→green→20 isolated plus gate where applicable. Only retire a watch with the matching proof, not by repointing older evidence. |

Use predeclared isolated and loaded cohorts, append intents and first raw results, and never mix v3.23 qualification, synthetic controls or old WAL normals with new proof credit. If changing protected reader/helper/adapter bytes, run historical manifests against their own sealed anchor and issue a successor manifest on candidate bytes with an explicit before/after relation and reviewed schema if needed. Scheduling on shared runners should remain serial per diagnostic campaign even if code/research tasks are parallel.

## Sources

- Repository: `.planning/PROJECT.md`; `.planning/milestones/v3.23-phases/154-*/evidence/PROTOCOL.md`, `155-*/155-ROUTE.md`, `156-*/156-ROUTE.md`, `157-*/157-HISTORICAL.md` and route, `158-*/158-ROUTE-{D89,WAL}.md` and `158-HISTORICAL.md`, `159-*/159-LEDGER.md` and `159-REVIEW.md` in the same archive. Repository state at milestone start inspected, no campaigns launched.
- Runtime/harness: `server.js` (listener, CAS, restore routes, `uploadBinary`, outbox and token routes), `db-adapter.mjs` (`sqliteTx`, `pgTx`, `sqliteOnly`), `export/restore.js`, `test/helpers/server.mjs`, `test/wal-visibility-trace.test.mjs`, `test/restore-{instance,routes}.test.mjs`, `.github/workflows/ci.yml`.
- Official docs via Context7: [Node v24 net listener/address](https://nodejs.org/docs/latest-v24.x/api/net.html), [SQLite isolation](https://www.sqlite.org/isolation.html), [SQLite WAL](https://www.sqlite.org/wal.html), [checkpoint modes](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html), [Postgres transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html).

---
*Architecture research for Projects Studio v3.24 — Close Everything by Fixing*

*Researched: 2026-12-07*
