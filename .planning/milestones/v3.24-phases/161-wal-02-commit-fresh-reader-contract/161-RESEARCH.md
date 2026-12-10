# Phase 161: WAL-02 Commit & Fresh-Reader Contract — Research

**Researched:** 2026-12-07
**Domain:** SQLite WAL, PostgreSQL transaction isolation, exact-SHA evidence
**Confidence:** HIGH on inspected source and gates; MEDIUM on documented cross-engine patterns; cause unresolved.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
<!-- DATA_7d60aad0_START -->
### Fix mechanism at the seam
- **D-01:** Diagnose-then-fix posture — the researcher first measures why a committed row is invisible (fsync/sync timing, reader cache, WAL flush ordering), then the adapter change targets the measured cause. Honors root-cause-not-mask.
- **D-02:** Pragma change allowed if diagnosis identifies the pragma set as the cause — flagged at plan-phase per roadmap (honest fix, not masking).
- **D-03:** The four connect-time pragmas (`journal_mode = wal`, `foreign_keys = on`, `busy_timeout = 5000`, `synchronous = normal`, db-adapter.mjs connectDb) frozen at current values; any change is a logged append-only contract amendment (160 D-11 pattern), never a silent edit. — **Reversibility:** one-way — the freeze predeclares the operating conditions the fail-first evidence and proof slots run under; changing values mid-phase would invalidate the matched-evidence property the whole lane audits against.
- **D-04:** Written diagnosis note gates the fix — measured cause, evidence rows, why the change targets it — committed as phase evidence before the fix merges; the fix is credited only against that note.
- **D-05:** Same-machine discipline — diagnosis/proof runs execute where the miss occurred (local machine first, CI runner if needed), matching the standing-watch wording ("same machine/CI runner before any adapter change").
- **D-06:** Harness extension allowed for deeper instrumentation (WAL file state, fsync timings, connection identity traces) — env-gated, skipped-by-default discipline preserved; product bytes stay limited to the allowlisted seam.
- **D-07:** Harness Step A–E controls immutable — writer-evidence-first ordering, rollback negative control, held-reader reported separately, checkpoint post-hoc only — preserved verbatim through the fix; they guard against masking.

### Fail-first evidence strategy
- **D-08:** Parameter-space hunt using the harness's existing tunables (`GSD_WAL_TRACE_HOLD_MS` held-window factor, `--test-concurrency=2` H-D full-suite shape, `GSD_WAL_TRACE_HELD_MODE` conn/tx) — reproduction is evidence to be captured, not a prerequisite to be skipped. With zero reproductions in 120 attempts, the hunt varies conditions instead of repeating them.
- **D-09:** Predeclared hunt budget — runs budget, machines, tunable ranges written into the 161 contract addendum before the hunt starts (160 D-12 predeclaration pattern); no ad-hoc budget extension.
- **D-10:** Hunt runs on both machines — local and CI runner (both CONFIRMED for WAL-02 per 160 Amendment 1) — maximizing condition diversity for a reproduction-sensitive quirk.
- **D-11:** Qualification by the sealed bar verbatim — a hit qualifies as the SC1 miss only with `freshReader.count === 0` after writer-API-confirmed commit, held-snapshot + rollback controls green, identity-complete fields; any stop-bar hit invalidates the run, never counted.

### PostgreSQL side of the contract
- **D-12:** One harness, two backends — extend the existing trace harness with a pg backend mode (same Step A–E discipline, engine-parameterized) so proof slots run identically on both engines.
- **D-13:** Full 4-facet parity on pg — transaction-local read-your-writes, fresh visibility, held snapshots, rollback — each verified separately per engine, exactly as SC2 reads.
- **D-14:** Real non-matrix PostgreSQL (160 D-14 bar: engine/version recorded) for pg proof slots; if still unreachable, escalate per D-15/D-16 rather than substitute matrix PG. — **Reversibility:** reversible — a later-acquired real PG can run the same slots without redoing SQLite work.
- **D-15:** Same 20/20 no-retry bar on pg as on SQLite; slot split across engines at planner discretion.

### Proof slot & watch retirement
- **D-16:** WAL-SEQ and WAL-PAIR as separate named slots, 158 harness output naming — 20/20 first-attempt, zero retries — so the Phase 167 ledger closure is mechanical.
- **D-17:** Watch retirement recorded in 161 phase artifacts (route/ledger note) with exact-SHA proof and the watch trigger quoted verbatim; Phase 167's ledger closure marks WAL-02 `fixed` and retires the watch by consuming that record — append-only, nothing rewritten.
- **D-18:** Cohort discipline preserved — fresh qualifying normals from the fix proof reported separately from the historical 40+4 and Phase 158's 40 (158-ROUTE-WAL:74).
- **D-19:** Phase 154 protocol adopted wholesale by reference (as Phase 160 did) — no new protocol doc.

### Contract amendment mechanics
- **D-20:** One `161-CONTRACT-ADDENDUM.md` (160 Amendment 1 pattern) captures 161's new decisions (pg backends, hunt budget, sealed-bar confirmation) as append-only rows with content hashes; sealed lane text in `160-CONTRACTS.md` untouched.
- **D-21:** The addendum is sealed at write time like 160 (content sha256 recorded in the evidence manifest); later changes are logged amendments.
- **D-22:** Joint owner sign-off receipt at phase end covering the addendum + evidence (160 D-19 freeze sign-off pattern).

### Evidence storage & pg artifacts
- **D-23:** `evidence/` subfolder under the 161 phase dir, per-item hash-linked dirs (158/160 pattern), with pg run artifacts in engine-tagged sibling dirs (`pg/` vs `sqlite/`) so cohorts and engines never mix.
- **D-24:** One evidence manifest (161-EVIDENCE-style) with engine, machine, cohort and sha256 per row — hunt hits, diagnosis rows and proof slots are all append-only rows in the same file.
- **D-25:** Identity-complete strict bar (160 D-08) — a run without full identity fields (engine, version, machine, coordinates, digests) is invalid, not accepted; no honest-gap captures.

### Gate & attestation scope
- **D-26:** Full ordinary gate on the phase candidate — 3384/3351/0/33 baseline held, exit 0, exact skip-multiset check, lint/format/build green, D-06 attestation EMPTY — same bar as every fix lane in this milestone.
- **D-27:** Exact-SHA product-byte attestation AND the sealed allowlist both enforced (db-adapter.mjs seam + trace harness only).
- **D-28:** pg proof runs count toward phase qualification (per-engine 20/20), distinct from the SQLite-backed ordinary suite gate.

### PG unavailability path
- **D-29:** Stop-and-escalate per 160 D-15/D-16 — if real PG remains unreachable when pg slots are due: record the escalation, close the phase honestly with the pg facet of SC2 marked UNMET (not hidden); owner decides acquisition. SQLite side may complete.
- **D-30:** Early plan-phase availability check — PG availability re-checked and escalated at plan-phase, not discovered mid-execution (matches 160 D-15 precondition gating).
- **D-31:** SQLite-side split permitted — the SQLite fix and proof proceed to completion (the WAL defect's home); pg parity rows stay honestly open and are consumed by the Phase 167 ledger with the escalation recorded.

### the agent's Discretion
- Exact tunable ranges and run counts inside the predeclared hunt budget (D-09) — values chosen from diagnosis knowledge, as long as predeclared before the hunt.
- Internal layout of the pg backend mode inside the trace harness, as long as Step A–E discipline and engine-parameterization are preserved (D-12/D-13).
- WAL-SEQ/WAL-PAIR slot-to-engine distribution (D-15) and evidence dir naming details under the engine-tagged pattern (D-23).

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
<!-- DATA_7d60aad0_END -->
</user_constraints>

## Summary

**Do not plan a predetermined patch.** Phase 160's WAL witness is a capture-only copy of a green Phase 158 launch, not a qualifying old miss. Live hashes of the contract and witness stdout matched their sealed values. Phase 158 had 40 qualifying normals and no fix; its results and the historical 40+4 must stay separate from Phase 161. [VERIFIED: 160-EVIDENCE.md:125-149; 160 evidence/wal-02/witness.jsonl:1; 158-ROUTE-WAL.md:124-144; live `sha256sum`]

Start with three gates: **resolve the phase-entry release-identity mismatch, escalate real PG access now, and seal a bounded local/CI hunt before any launch.** The live SQLite write in the original replay is a direct awaited adapter `run`, not an explicit `tx` call. A green dual-engine transaction test alone would not show that this writer path was fixed. [VERIFIED: `server.js:4620-4635`; [CI run 47844737585](https://github.com/jmaillot/Projects-Studio/actions/runs/47844737585), failing test inspected; availability probes below]

**Primary recommendation:** split into preflight/seal → fail-first hunt/diagnosis → diagnosis-gated fix/matched contrast → proof + ordinary gate + receipt. If no qualifying miss or no named mechanism, stop and escalate, without code correction or retirement; if only PG is unavailable, keep the independently qualified SQLite disposition separate and leave dual-engine retirement open.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Planning consequence |
|---|---|---|---|
| Resolve a write only after actual commit | Adapter (`run` and `tx` ownership) | Native DB/driver | Diagnose the live path; preserve return/error semantics and transaction-local scope. |
| Read committed state vs a held snapshot | Database engine and reader session | Harness | Prove independent same-database sessions, and pin held snapshots separately. |
| Reconstruct original trigger | Test harness using real backend writer/API | Backup scheduler and loopback upload fixture (read-only production source) | Keep the held-upload replay; a direct adapter tracer supplements it, never substitutes for SC1. |
| Publish a standalone SQLite file | File publication boundary | SQLite-only adapter capability | No new checkpoint for SQL visibility; publication changes only if demonstrated and in scope. |
| Certify evidence and retire watch | Phase evidence + owner | Phase 167 ledger | No runtime action or archived ledger rewrite. |

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| ENV-02 | WAL-02 (db-adapter WAL-visibility quirk) is fixed at the adapter seam — fresh independent post-commit reads proven on SQLite AND PostgreSQL (transaction-local read-your-writes, fresh visibility, held snapshots, rollback verified separately per engine); no checkpoint-as-barrier; checkpointing only at a physical file publication boundary if evidence demands it; zero-DDL relaxation only if honestly required and flagged at plan-phase | SC1 matched hunt and diagnosis gates, SC2 four-facet proof, SC3 publication boundary, SC4 named batches and Phase 167 handoff. [VERIFIED: `.planning/REQUIREMENTS.md:15-16`; `.planning/ROADMAP.md:40-48`] |

</phase_requirements>

## Project Constraints (from AGENTS.md)

- No push/tag/publish in this research. A session that pushes to `main` owes one new release tag for the pushed commit. Derive it from the latest `v*` tag; patch for fixes/docs, minor for features; never reuse/move tags. Keep `package.json` version in sync, verify `docker-publish` succeeded, and report failure without deleting/retagging unless asked. Keep publication separate from qualification and do not bypass the lane allowlist for release bookkeeping. [VERIFIED: `AGENTS.md:3-39`]
- Project skill directories `.claude/skills`, `.agents/skills`, `.opencode/skills` were probed locally; none present. No `agent_skills` mapping in project config. [VERIFIED: local directory probes; `.planning/config.json:1-24`]

## Environment Availability

| Dependency | Evidence in this session | Verdict / planning path |
|---|---|---|
| Local SQLite | `node -v` → `v24.21.0`; npm `11.19.0`; `sqlite_version()` → `3.53.4`; `/tmp` 4.1G free; harness requires >2 GiB | Ready for preflight, not a run approval. Capture filesystem/mount identity for each run. [VERIFIED: local probes; `test/wal-visibility-trace.test.mjs:447-450`] |
| CI-class GitHub runner | Phase 160 Amendment 1 confirms class. CI runs `47844727370` success and `47844737585` completed with suite failure; build on `ubuntu-latest`, configured via `.nvmrc`. Existing workflow triggers on main/tag push and pull requests; no Phase 161 recipe in the shown ordinary build. | Class accessible; **preflight authorized way to run the exact diagnostic recipe and upload raw logs**. Standard `npm test` workflow or workflow rerun is not the campaign. Don't modify the CI workflow within this lane's product allowlist. [VERIFIED: `160-CONTRACTS.md:73-83`; `.github/workflows/ci.yml:3-26`; `gh run view` results] |
| Real PostgreSQL, non-matrix | No endpoint supplied; `POSTGRES_TEST_URL`, `DATABASE_URL`, `GSD_WAL_TRACE_PG_URL` unset; localhost probes returned `ECONNREFUSED 127.0.0.1 5432`, `ECONNREFUSED 127.0.0.1 5433`, `ECONNREFUSED 127.0.0.1 5434`; no running PG image observed. Docker 29.9.3 and local Postgres 16/17/18 Alpine images are available, not a service receipt. | **D-30 escalation now to @jmaillot**: authorize a dedicated disposable real PG instance (local Docker is a possible vehicle if owner approves it as non-matrix), or provide a dedicated endpoint privately. Then authenticate, verify writer and independent readers are on the same primary, and record engine/version. No acquisition performed. No matrix/mock substitute. If still unavailable at slots, SC2 PG and PG-dependent SC4/retirement remain unmet; use D-29/D-31 SQLite-only route if qualified. [VERIFIED: local TCP/Docker/env probes; `160-EVIDENCE.md:110-131`; `161-CONTEXT.md:31-35,58-61`] |

### Phase-entry mismatch: separate gate blocker, not WAL evidence

- Research HEAD `be5812a2c4aa22cbfb23ffa78309304cceba3201`: `git diff --name-only 7a6eb2a4… HEAD -- . ':!.planning'` returns `package.json` only (version `3.22.1` → `3.22.2`, introduced at `5ac80a28`); adapter/harness match the frozen coordinate. `git status --short` already showed ` M package-lock.json`; its local delta bumps both version fields to `3.22.2`. This delta is not committed, not authorized by the lane, and is not evidence of a clean candidate. Do not touch it. [VERIFIED: local `git rev-parse`, `git diff`, `git status`; `package.json:1-5`; `160-EVIDENCE.md:144-149` describes the earlier exact freeze, not live HEAD.]
- CI `47844737585` at release SHA `5ac80a28…` passed lint/format/build but failed `npm test` on `release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree`; predecessor `60405a5d…`'s CI `47844727370` succeeded. The assertion hardcodes `'3.22.1'` and checks both lockfile versions and the CHANGELOG first heading; the unstaged lockfile alone cannot restore green. This is a pre-existing **candidate gating** issue outside WAL's allowlist. Do not carry the release mismatch into D-06 EMPTY or copy the dirty lockfile into evidence. [VERIFIED: `gh run view … --json jobs` and `--log-failed`; `test/release-identity.test.mjs:29-55`; `160-CONTRACTS.md:49-55`]
- Prefer a clean detached baseline checkout at full frozen SHA `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` for fail-first, joined to Phase 160's signed clean equivalent planning pin for evidence. **Before reserving post-fix slots, obtain owner-approved integration/attestation route**: either separately resolve the upstream release identity, proving byte correspondence with the WAL baseline after explicitly accounting for administrative deltas, or use a separately qualified allowlisted-only fix candidate atop the frozen coordinates and report current-main integration blocked until its own clean gate. Do not rebaseline, hide the mismatch, alter release files in Phase 161, or transfer proof across SHAs. [VERIFIED: `160-CONTRACTS.md:10-12,49-55`; `PROTOCOL.md:19-28,59-64`; `161-CONTEXT.md:53-56`]

## Standard Stack

| Component | Baseline | Use |
|---|---|---|
| Node native `node:sqlite` and `node:test` | Node 24.21.0 / SQLite 3.53.4 observed; `"node": ">=24"` in manifest | Keep raw independent handles and permanent opt-in test; use existing process boundaries. [VERIFIED: local probes; `package.json:20,27-29`; `test/wal-visibility-trace.test.mjs:72-93,132-152`] |
| node-postgres `pg` | Installed 8.23.1; manifest `"pg": "^8.23.1"`; server version not measured | Use existing adapter for writer and dedicated clients for independent readers. [VERIFIED: `node -p 'require("pg/package.json").version'`; `package.json:39-43`; `db-adapter.mjs:973-1007`] |
| Phase 158 recipes/classifier and native evidence tools | Archived; use as read-only reference | Port operand checks into a phase-local auditor or harness mode, not edits to the archived driver. [VERIFIED: `158-ROUTE-WAL.md:13-41`; Phase 158 `diagnostics/driver.mjs:579-694`] |

No new packages, upgrades, migrations, or audit dependency. Preserve zero product DDL in the plan; add an explicit owner decision checkpoint if diagnosis honestly demands DDL or proof would otherwise cross the allowlist. Fixture-only setup in a disposable database is not a deployed schema change; predeclare the setup and its cleanup. [VERIFIED: `.planning/REQUIREMENTS.md:41-46`; `161-CONTEXT.md:6-10,16-23`]

## Architecture Patterns

```text
held reader: open distinct session → pin snapshot/READY ─────────→ re-read → end tx → re-read
writer: held upload → scheduler → adapter await → writer API confirms unique row
                                └→ separate tx probe tests scope own-write + rollback
                                                  └→ fresh process/session → count once
                                                                           └→ terminal capture
```

### Preserve the old reproducer; investigate the actual writer seam

- `server.js:4620-4635` directly awaits `db.run` to write `'skipped_overlap'` on an overlap refusal. `run` dispatches to `sqlite.prepare(sql).run(...params)` or `pool.query`; it does not establish independent ownership when invoked inside a transaction. SQLite uses a module-global handle and promise-serializes `tx(fn)` calls, not arbitrary `run/get/all`; SQLite `tx` already does `sqlite.exec('commit')` before success. PG `tx` already uses a checked-out client, `await fn(scope)`, `await client.query('commit')`, release in `finally`. Investigate accidental joining of an in-flight SQLite transaction through the shared handle or misattributed success; do not assume these occur in the replay. If found, preserve intentional in-transaction callers, document scope/ownership, and verify no deadlock, interleaving regressions or swallowed rollback failures; don't broadly wrap every write in a new transaction. [VERIFIED: `server.js:4620-4635`; `db-adapter.mjs:625-720`]
- Guard against over-attribution: Step B already takes a separate writer lock (`begin immediate`) before Step C. A successfully completed Step B argues against the original writer merely remaining open past the fresh probe on the same database. Trace both boundaries; if instrumentation refutes an actual commit before C, don't silently relabel a phantom acknowledgement as the sealed post-commit miss. Separately, server code uses `await db.tx(async () => { … await db.get(…) })` on a SQLite-specific path, so enqueuing all facade calls unconditionally can self-deadlock. [VERIFIED: `test/wal-visibility-trace.test.mjs:341-392`; `server.js:5825-5850`] [CITED: https://www.sqlite.org/isolation.html]
- Possible PG hardening is not itself the WAL fix: a caught failed statement may leave a PG transaction aborted; PG can return `ROLLBACK` rather than `COMMIT` as its command tag. If the measured seam warrants explicit commit-success handling, validate tags and rollback cleanup with evidence; don't use this semantic difference as SQLite SC1. [CITED: https://www.postgresql.org/docs/current/sql-commit.html; https://node-postgres.com/features/transactions]
- SQLite WAL publish and durability are different. A read pins the last valid WAL commit end mark as it starts; a held read keeps that end mark. Checkpoint copies already committed WAL pages into the main database file, and NORMAL vs FULL principally changes crash/power-loss durability. An observed correlation with checkpoint, `data_version`, or `fsync` is not causation. Keep the `pragma main.wal_checkpoint(FULL)` diagnostic after C/D; no early checkpoint, passive probe, reopen/re-read, timing wait, or global `synchronous` bump to force green. [CITED: https://www.sqlite.org/wal.html; https://www.sqlite.org/pragma.html; https://www.sqlite.org/c3ref/wal_checkpoint_v2.html] [VERIFIED: `test/wal-visibility-trace.test.mjs:197-208,395-417`; four frozen `pragma journal_mode = wal`, `pragma foreign_keys = on`, `pragma busy_timeout = 5000`, `pragma synchronous = normal` at `db-adapter.mjs:1016-1023`]

### Bounded hunt and discriminators (SC1)

1. **Seal before invocation.** Write/hash `161-CONTRACT-ADDENDUM.md` containing exact SHA/ref, runtime and machine identities, copied sealed hit/stop bar, launch order/recipes, cell and session caps, watchdog, acquisition status, and reserves for cause isolation within P6. Suggested starting budget: two session-cycles (local then CI), per cycle 12 fresh `RUNS=1` launches: `tx` at hold 0/25 ms × SEQ/PAIR × two, plus `conn` at hold 0/25 ms × SEQ/PAIR × one. Predeclare up to six remaining single attempts as a cause-isolation reserve only, inside two cycles and ≤30 attempts total; counts include failed setup, no replacements. If red early, preserve it and prioritize named discrimination on that machine without exceeding the seal; document how the both-machine hunt requirement is fulfilled or owner-resolved if an immediate stop prevents it. The 25 ms value is a proposed experimental factor, **never** a remediation/proof delay. The 600 s historical outer watchdog is per launch ceiling, not a request to increase existing test deadlines. [VERIFIED: `161-CONTEXT.md:25-29`; `PROTOCOL.md:38-46`; `158-ROUTE-WAL.md:15-26`; `test/wal-visibility-trace.test.mjs:90-93,379-386`]
2. **`conn` is a comparison cohort, never SC1.** The sealed held-snapshot validator explicitly requires `'tx'` on parent and child; `conn` does not pin a transaction. Predeclare it as a diagnostic control that must meet its own valid expectations (baseline 0, new statement after commit sees 1). Count its launches against budget but never score them as SC1 or proof normals. A miss with wrong identity, partial evidence, dirty marker, writer unconfirmed or broken controls is invalid; preserve it and stop/surface per 158. Clarify in the addendum that green TAP is only instrument transport: consistent operands showing an actual miss qualify; green TAP with operands inconsistent with the claimed classification or missing controls is invalid, never normal. [VERIFIED: Phase 158 `diagnostics/driver.mjs:596-656`; `158-ROUTE-WAL.md:28-41,49-54`; `160-CONTRACTS.md:49-58`; `test/wal-visibility-trace.test.mjs:155-186,482-494`]
3. **Join actual commit, path, and row identity.** Prespecify unique run/row IDs (old harness's API filters by task while raw SQL counts status across a fresh DB), exact assertions, writer PID/handle and commit frontier, fresh/held distinct PIDs, actual paths/mount namespace and `dev:ino` for DB/WAL/SHM, journal mode, clean rollback and timings; preserve the old operands and augment, don't replace them. Record writer-side state read-only and minimally invasive (trace/log/optional scoped syscall capture of writes/sync/locks where permitted, no SQL checkpoint, no polling the target row). Compare parent and child logs via explicit causal markers/clock domains, not wall timestamps alone. A different inode/replica or held read is not a same-DB fresh miss. Existing harness records reader-side identity; a manifest can attach external identity without modifying baseline bytes. Keep any instrumentation overlay limited to the harness, separately hashed and frozen before affected runs; report it as a deliberate difference from anchor, and obtain matched same-instrument comparisons. Prefer untouched harness with out-of-band capture first. [VERIFIED: `test/wal-visibility-trace.test.mjs:132-193,270-295,317-425`; Phase 158 `diagnostics/driver.mjs:610-643`; `PROTOCOL.md:10-17`]
4. **Diagnosis note before correction.** Partition hypotheses: writer success before actual commit / misplaced scope; same-path wrong bytes or role; same file and completed commit but anomalous WAL-index or IO ordering; held-snapshot expected behavior. Require a causal discriminator tied to retained raw operands, P7 cause class and confidence, and a smallest allowlisted correction. Green negatives or unsupported runtime/filesystem causes do not grant an adapter fix. If the scoped fix is unsupported, or none is found by the stop, stop immediately for owner checkpoint; no fabricated rollbacks, replay credits, or timing workaround. [VERIFIED: `161-CONTEXT.md:16-29`; `PROTOCOL.md:42-57`; `160-CONTRACTS.md:49-58`]

### Two engines, four independent assertions (SC2)

| Facet | SQLite | PostgreSQL |
|---|---|---|
| Transaction-local read-your-writes | Writer uses adapter `tx` scope to insert and SELECT same unique marker before resolving callback; avoid false positives from module-global `get`. | Same, on one checked-out client; do not do in-tx work through `pool.query`. |
| Fresh post-commit | Await confirmed adapter commit, then a new `DatabaseSync` in a separate process opens the same path and immediately reads exact row; historic API writer/replay remains a separate check of autocommit/scoped-write behavior. | After `await tx`, start a new client in a separate process against the same dedicated primary/database/schema, using default or explicit Read Committed on this session; one SELECT sees exact marker. Prove distinct backend PIDs plus redacted target identity and primary status. |
| Held snapshot | Open independent connection before commit; `BEGIN` **and first SELECT** before READY; count `0 → 0 → 1` after END in separate evidence. | On independent client use `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY` and SELECT before READY; default Read Committed would refresh between statements. Keep held PID constant through end/read; do not change global isolation. |
| Rollback | Use distinct marker, prove writer insert/own-read then intentionally reject adapter tx; new independent read returns 0. Keep legacy raw Step B control for original reproducer. | Same on scoped writer; require a specific rollback sentinel, not any error; distinct fresh reader must return 0. |

[VERIFIED: `db-adapter.mjs:641-720`; `test/wal-visibility-trace.test.mjs:130-208,341-417`] [CITED: https://www.sqlite.org/isolation.html; https://www.postgresql.org/docs/current/transaction-iso.html; https://node-postgres.com/features/transactions]

- PG Step E records **not applicable** with no command, never SQL `CHECKPOINT` or a fake SQLite row. Keep Step A explicit commit/adapter acknowledgment before independent probes; Step B negative control, Step C one fresh acquisition, Step D held reported independently, Step E terminal only. Use one gated registration, retaining the exact default skipped name at `N=20`. For actual PostgreSQL held-upload parity consider existing `startServer({ env })` routing with `DB_URL`, and replace SQLite-specific raw fixture helpers (`withDb`, sqlite marker and child scripts) in the PG branch only. Do not invoke matrix schema cleanup, share a live application database, or change `server.js`; confirm full replay feasibility against an owned database in a tracer. If PG uses adapter-only fixtures for the four facets, label the difference explicitly; it cannot replace a matched SQLite load contrast. [VERIFIED: `test/wal-visibility-trace.test.mjs:81-93,97-104,274-295,333-386,444-450`; `test/helpers/server.mjs:207-243`; `db-adapter.mjs:957-965,973-1014`]
- Use explicit subprocess lifecycle/READY messaging and bounded failure waits, not a sleep to make visibility true. Existing SQLite child files run from temp directories; bare `pg` module resolution must be anchored in the repository (repo-resolved module URL or entrypoint reused inside the allowlisted harness). Pass DSN only as a child environment secret, never in argv, script text, tracked artifacts, or raw public output. Record redacted connection/engine identifiers and validate unique fixture resource before destructive setup or teardown. [VERIFIED: `test/wal-visibility-trace.test.mjs:211-230,317-331,383-403,427-439`; `db-adapter.mjs:973-1007`]

### Proof accounting, byte attestations and ledger

- **Predeclare four disjoint batches**, 20 separately launched `RUNS=1` processes each: SQLite/WAL-SEQ, SQLite/WAL-PAIR, PG/WAL-SEQ, PG/WAL-PAIR. This conservative split meets both per-engine and per-name 20/20 without assuming that 20 JSONL rows in one process are P2 proof. Define WAL-PAIR as the named WAL test plus the exact sibling launch shape; that cell proves behavior with that sibling, not fully isolated proof. Score P2 from WAL-SEQ per engine; additionally require 20/20 on both WAL-PAIR batches for SC4. A separate same-machine **matched load contrast** repeats the exact red recipe (including diagnostic hold, if applicable) at the corrected SHA; no extra scoring. Preserve all first attempts; a red fails its batch. Pair isolation means no other campaign/gates concurrently, not absence of the deliberately named sibling. Verify sibling completion from actual test identities/footer, not archived heuristic and not an inferred overlap claim. [VERIFIED: `PROTOCOL.md:10-28,34-46`; `158-ROUTE-WAL.md:17-26,38-41,111-118`; `161-CONTEXT.md:31-40`]
- **Require manifest before analysis and exact-SHA gates.** Fresh absolute initially nonexistent output paths; immutable raw stdout/stderr, JSONL, trace pieces and hashes under `evidence/sqlite/…` or `evidence/pg/…`; a manifest row records engine/version, machine or CI image/job/run URL+attempt/ref/event, SHA, command/selector, environment/hash, role/connection and database identities, timings and controls, first attempt classification, raw paths/digests. Preserve partial traces and tag invalid; validate exactly one row for single-run slots, selectors executed, distinct fixtures and source SHA/candidate hashes before and after. Keep investigation, matched contrast, proof, and ordinary gate cohorts separate. Review the assertion-preserving diff. `git diff --name-only` from agreed pin must equal the allowlist subset and actual working tree (including relevant untracked files) must match measured source. [VERIFIED: `PROTOCOL.md:30-46,59-64`; `160-CONTRACTS.md:10-12,49-58`; `161-CONTEXT.md:43-56`; `158-ROUTE-WAL.md:15-41`]
- **Ordinary gate**: same candidate, undisturbed, `npm test` → `3384 / 3351 / 0 / 33` exit 0 and exact `LC_ALL=C` sorted 33-name multiset digest `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`; all service opt-ins and WAL vars off, including any new PG/backend/trace selectors and ambient `DB_URL`. Run `npm run lint`, `npm run format:check`, `npm run build`; attest D-06 EMPTY from actual first attempt signatures, not totals. Don't reuse a green from a neighboring commit or substitute a narrow unit gate. [VERIFIED: `.planning/STATE.md:42`; `159-LEDGER.md:175-209`; `160-EVIDENCE.md:135-149`; `package.json:9-12,19-25`; `161-CONTEXT.md:53-56`]
- **Joint sign-off / Phase 167 handoff:** append the exact fix/candidate SHA, cause class/confidence, engine-disjoint proof/gate digests, and explicit retirement or unmet status; get attributable owner receipt covering addendum and evidence. Don't change the 158/159 archive. Quote the watch trigger exactly in the future route note (full local recurrence separately remains actionable until retirement). [VERIFIED: `159-LEDGER.md:91-99`; `160-EVIDENCE.md:151-156`; `161-CONTEXT.md:37-50,58-61`]

<!-- DATA_954ebe0a_START -->
> if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"
<!-- DATA_954ebe0a_END -->

## Don't Hand-Roll

| Problem | Don't build | Use instead |
|---|---|---|
| Fresh visibility | A JavaScript WAL cache-flush/barrier or retried SELECT | Await actual commit, then use the native engine's fresh snapshot. [CITED: https://www.sqlite.org/wal.html; https://www.postgresql.org/docs/current/transaction-iso.html] |
| PG transactions | Pool-wide `BEGIN`/`COMMIT`, fake pg client or borrowed matrix green | Checked-out client in existing adapter, dedicated real server, independent reader clients. [CITED: https://node-postgres.com/features/transactions] |
| Historical evidence | Rewrite 158 classifier or reseal 160 to handle Phase 161 | Read-only reference and additive 161 classifier/manifest; cite `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` verbatim in plans and every fix task. [VERIFIED: `PROTOCOL.md:59-68`; `160-CONTRACTS.md:3-12`; `161-CONTEXT.md:39-50`] |

## Common Pitfalls

- **TAP green ≠ no miss; N rows ≠ N invocations.** Require independent operand classification, exact rows, explicit invalid cases, and separate process invocations. [VERIFIED: `test/wal-visibility-trace.test.mjs:452-494`; Phase 158 `diagnostics/driver.mjs:579-694`; `PROTOCOL.md:19-28`]
- **`pg` same DSN text ≠ same DB session; PG default transaction ≠ held snapshot.** Verify server/database/schema and distinct backend PIDs; force Repeatable Read in the held control alone. [CITED: https://www.postgresql.org/docs/current/transaction-iso.html; https://node-postgres.com/features/transactions]
- **Physical file publication ≠ opening another live SQL handle.** No new checkpoint planned; do not edit unrelated pre-migration `pragma wal_checkpoint(truncate)` / `vacuum into` paths that publish backups. [VERIFIED: `server.js:5818-5834`; `.planning/REQUIREMENTS.md:15-16`]
- **A suite skip rename counts as baseline drift.** Keep registration gated by exact `GSD_WAL_TRACE === '1'` string semantics (implementation `process.env.GSD_WAL_TRACE === '1' ? test : test.skip`), with one named default-off test, regardless of PG opt-in. [VERIFIED: `test/wal-visibility-trace.test.mjs:83-93,442-450`; `159-LEDGER.md:139-146,198-201`]

## Code Examples

### Held PostgreSQL session (SQL contract; execute each statement on the same independent client)

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT count(*) FROM wal_fixture WHERE id = $1; -- pins snapshot before READY
-- Signal READY; await writer commit and the fresh reader's first result.
SELECT count(*) FROM wal_fixture WHERE id = $1; -- still 0
COMMIT;
SELECT count(*) FROM wal_fixture WHERE id = $1; -- new snapshot, 1
```

`wal_fixture` is an illustrative test-only name, not a current schema identifier or authorization to change schema. Use parameterized unique markers; keep the fresh reader outside this lifecycle. [CITED: https://www.postgresql.org/docs/current/transaction-iso.html; https://www.postgresql.org/docs/current/sql-set-transaction.html; https://node-postgres.com/features/transactions]

## Validation Architecture

**Framework:** existing Node 24 native `node:test`; CLI test config in `package.json:20` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`). Quick non-campaign check: `node --test test/wal-visibility-trace.test.mjs` with opt-ins unset should show exactly one named skip and no fixture writes. No existing framework installation needed. [VERIFIED: `package.json:19-23`; `test/wal-visibility-trace.test.mjs:83-93,444-457`]

| Requirement | Test/evidence | Command shape or audit | Current coverage |
|---|---|---|---|
| ENV-02 SC1 | Natural miss + diagnosis, integration | Frozen recipe `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<fresh absolute path> node --test test/wal-visibility-trace.test.mjs`, predeclared matrix overrides + operand audit | Historical harness exists; strict external availability/identity audit, actual red, and diagnosis pending. |
| ENV-02 SC2 | Four separate facet verdicts per engine | Opt-in single-case fresh subprocess, explicit per-engine backend mode to add; don't score baseline smoke | Harness needs adapter own-write/rollback facet and PG branch before proof. |
| ENV-02 SC3 | No masking/publication fence | Reviewed allowable diff, only post-hoc Step E command in trace, owner gate for any pragma/DDL proposal | Existing seam/use sites inspected; candidate evidence pending. |
| ENV-02 SC4 | 20/20 per required batch, first attempt + ledger | WAL-SEQ as above; WAL-PAIR adds `--test-concurrency=2` and `test/group-mappings-api.test.mjs`; exact-SHA auditor, ordinary suite/hygiene + owner receipt | Ready to plan, not run; PG endpoint and clean integrated candidate unconfirmed. |

[VERIFIED: `158-ROUTE-WAL.md:13-41`; `test/wal-visibility-trace.test.mjs:47-60,83-93,341-494`; `161-CONTEXT.md:31-61`]

**Sampling:** use static diff/byte/hash and default-off test check while implementing the harness. Run a single labeled development tracer only when authorized and distinct from proof, never spend it as candidate credit. Full undisturbed suite, lint, format, build only at phase qualification after contrast and proofs; preserve failures and resolve upstream/scope issues without retry. **Wave 0 gaps:** clean matching checkout, authorized matching-class CI launcher and retention, addendum + manifest predeclaration, red/invalid/normal auditor controls without starting a campaign, dedicated PG availability receipt or escalation. Do not add a new default suite registration to close validation gaps.

## Security Domain

| ASVS concern | Applies | Control |
|---|---|---|
| Authentication/authorization | Yes for PG and CI acquisition; no app auth changes | Dedicated limited credential/role and isolated primary; approved runner access; never use production data. |
| Session management | DB session ownership only; no browser change | Pin per-role session, close/rollback in `finally`, prove distinction from pools/replicas. |
| Input validation | Yes | Strict backend/mode/count allowlist, explicit output path creation under controlled scratch, bound watchdogs, parameterized values. |
| Cryptography | No new crypto | Use SHA-256 only for evidence integrity; restricted raw evidence access, no credential material in committed files. |

| Threat | STRIDE | Mitigation |
|---|---|---|
| DSN disclosure through child failure or evidence capture | Information disclosure | Secret-only environment, sanitized diagnostics before publication, restricted raw provenance; do not interpolate URL into child source/argv. |
| Fixture cleanup on the wrong database; wrong file joined as evidence | Tampering | Verify unique owned DB/schema and per-run identity before destructive commands; keep engine/machine cohorts separate. |
| SQL interpolation or forced reused run output | Tampering / repudiation | Bound values, only generated/validated fixture identifiers, exclusive new output path and hash-linked immutable rows. |

## Open Questions and Assumptions Log (RESOLVED)

Each question below records its resolution ROUTE assigned at plan-phase. Resolutions name *where* the answer is decided, not the answer itself — the diagnosis (Q4/D-04) is deliberately not preanswered.

1. **Real PG acquisition:** owner authorization/endpoint is needed now; no version recorded. Full server replay feasibility on the selected disposable PG is untested. If parity cannot execute, retain UNMET rather than changing the claim. — **RESOLVED (route): owner gate** — Plan 01 Task 3 re-checks availability at plan-phase and records the decision/escalation row; if unreachable, the D-29/D-31 SQLite-only route is predeclared with the pg facet of SC2 honestly UNMET.
2. **CI exact recipe:** existing workflow and logs establish runner class, not an approved, pinned recipe on a particular runner. Confirm how to launch non-publishing first-attempt jobs and how to return to equivalent runner identity for a CI-only miss. Do not push/tag as a workaround. — **RESOLVED (route): owner gate** — Plan 01 Task 3 confirms the authorized launch path (or records a denial/deviation row); Plan 02 Task 2 executes the CI cycle only through that authorized path.
3. **Release identity:** owner/orchestrator must resolve separate release mismatch and choose exact qualification coordinates. A dirty lockfile is not a candidate. — **RESOLVED (route): owner gate** — Plan 01 Task 3 gate 3 decides between upstream resolution and a separately qualified allowlisted-only candidate; no post-fix proof slot is reserved before this decision is recorded.
4. **Root cause:** no Phase 161 run was launched in this research; shared-handle transaction ownership and WAL timing are investigation hypotheses only. Keep pragma/DDL freeze; only measured evidence can justify amendment. No route note should claim a fix, retirement or joint consent yet. — **RESOLVED (route): diagnosis deliverable** — Plan 02 Task 1-2 execute the sealed hunt; a qualifying miss produces `161-DIAGNOSIS.md` (Plan 02 Task 3, Branch A) which is the sole credit basis for the fix (D-04). The cause is NOT predetermined; green negatives stop-and-escalate (Branch B).

| ID | Assumption to verify | Risk if wrong |
|---|---|---|
| A1 | `[ASSUMED]` The full existing held-upload server fixture can run on the selected dedicated PG target with test-harness-only changes. Confirm with the authorized tracer; do not assume production topology is equivalent. — **RESOLVED (route): labeled tracer** — Plan 04 Task 1 runs ONE pg-mode development run end-to-end as a labeled dev run (never spent as proof credit), confirming A1 before Plan 05 proof slots; failure surfaces an owner disposition before slots. | PG proof may need a separately disclosed fixture recipe and owner disposition before slots. |

## Sources and Metadata

- Primary local: `161-CONTEXT.md`, `.planning/ROADMAP.md:40-49`, `.planning/REQUIREMENTS.md:15-16,41-46`, `.planning/STATE.md:42,68-79`, `160-CONTRACTS.md:49-58,73-83`, `160-EVIDENCE.md:109-156`, sealed witness and Phase 158/159 route/ledger plus exact Phase 154 protocol path above. Current code/CI and probes are cited beside observations. **HIGH** for source inspection and probe results.
- Official (Context7 `/websites/sqlite_docs`, `/websites/postgresql`, `/websites/node-postgres`): [SQLite WAL](https://www.sqlite.org/wal.html), [Isolation](https://www.sqlite.org/isolation.html), [PRAGMAs](https://www.sqlite.org/pragma.html), [PG isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [PG COMMIT](https://www.postgresql.org/docs/current/sql-commit.html), [pg transactions](https://node-postgres.com/features/transactions). Context7 served current docs when exact versions weren't indexed. **MEDIUM** for applicability (GSD `classify-confidence --provider context7 --verified`); refresh availability and coordinates at execution.
- **Unresolved** for cause/fix fit. Research performed only source/evidence/docs and availability reads, no ordinary suite, diagnostic campaign, PG acquisition, or product edits.
