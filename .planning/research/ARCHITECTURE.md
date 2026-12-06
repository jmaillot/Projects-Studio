# Architecture Research — Projects Studio v3.23

**Domain:** Suite stabilization and diagnostic evidence in the existing Node/SQLite/Postgres application

**Researched:** 2026-12-06

**Confidence:** HIGH for repository seams, CI integration, and the restore ordering; MEDIUM for proposed proof design; historical causes are not confirmed by static inspection or by green reruns.

## Standard Architecture

### System Overview

```text
Standard gate (npm test / CI build)     Opt-in investigation (one case/process)
                  └───────────────┬────────────────┘
                                  v
 Named node:test case → test/helpers/server.mjs → owned server.js child
                                  |                └→ db-adapter.mjs → fixture DB
                                  └→ HTTP, child output, independent DB reader
                                      └→ terminal diagnostics / WAL JSONL
                                          └→ phase evidence → owner disposition
```

The proposed flow adds **test-side observations and proof**, not a new production path. Checkout correction: the adapter is root `db-adapter.mjs`, not `src/core/db-adapter.js`; `GSD_WAL_TRACE` gates `test/wal-visibility-trace.test.mjs`, not the adapter. The shipped WAL harness and repaired D-89 seam already exist and require no build-out.

### Component Responsibilities

| Track | Existing seam and discriminator | Proposed changes / classification |
|---|---|---|
| Port collision (`groups-config-api` historical :195) | `startServer` probes an ephemeral port, releases it, then spawns the real server. Its owned-listen-output + successful `/api/config` gate prevents adopting a foreign responder; it does **not** eliminate the probe-to-bind race. Capture initial boot vs reboot, child output/exit, chosen port and preceding shutdown completion to distinguish a foreign bind from a surviving prior child. | **Test-only candidate:** `test/helpers/server.mjs` and `test/harness.test.mjs` if the mechanism is shared; case-local if proven reboot-specific. Use existing explicit-port seam to exercise deliberate contention and preserve the foreign-responder rejection. Do not turn bind errors into hidden startup retries or alter `server.js` listen semantics without a separate decision. |
| Restore lock (`restore-overwrite` historical :882) | Test waits for exact-run `done` then reads `restore_lock` once. `export/restore.js` emits `finish`, cleans up, then awaits lock release. `done` is therefore not a lock-release barrier; a late lock release and a leaked lock are distinct outcomes. Capture terminal run/lock timing and child output. | **Test-only candidate:** bounded wait on the actual lock-release milestone, then original null assertion and unchanged document/trigger checks. If the lock never clears, investigate the producer instead of accepting that state. |
| Restore outbox (`restore-overwrite` historical :1003) | `server.js:4324+` updates `restore_runs` to `done` before awaiting the guarded outcome handler; a cross-process reader can see `done` before enqueue. Follow the exact `restore-alert:<runId>:` rows and outcome logs; distinguish late claims from gate/write failure. One isolated red was already logged. | **Test-only candidate:** independent bounded claim milestone for the run; preserve exact count, recipient set, kind and context, including duplicate detection. Do not wait for SMTP delivery, reorder product writes, or merge this test's disposition with the lock's. |
| `uploadTooLarge` 413 | Existing raw-body case in `test/upload.test.mjs:36`; keep the fixture cap, request and assertion order. First establish whether it reproduces alone, then distinguish fetch/body failure, status/error-code mismatch, leftover partial file, and liveness failure using test-side stage/output capture. Main red vs tag green at `55e62896` is provenance, not isolation or a proven cause. | **New evidence** plus optional **test-only** instrumentation in `test/upload.test.mjs`; classification of any remediation depends on the captured failure. Keep 413, keyed error, cleanup and liveness guarantees. A proven defect in the server stream/cleanup path would be a product change, not test stabilization by relabeling. |
| D-89 timeout | `test/restore-instance.test.mjs` has `asReaderApi` repair (`40d7655a`) and a terminal fork probe; separate `restore-routes` probe uses prepare-style callables. Natural CI capture was degraded; induced smoke proves diagnostic shape, not causality. | **Reuse unchanged**; new adjudication evidence routed to `@jmaillot`. Retain 60 s site and poll-contract counts (3/0 + 1/2). No helper unification or product edits needed for capture. |
| Phase 147 WAL watch | Existing opt-in replay of held upload, writer API commit witness, rollback negative control, fresh and held cross-process readers, post-hoc checkpoint. Historical 40 replays did not reproduce app-level divergence. | **Reuse unchanged**; new JSONL and watch decision. Normal held-transaction staleness does not reopen STO-01/STO-02. A fresh reader missing a writer-API-confirmed commit reopens investigation on that machine/runner, not automatic adapter remediation. |

## Recommended Project Structure

```text
test/
├── helpers/server.mjs                 # Existing; touch only for proven shared harness fix
├── harness.test.mjs                    # Existing; possible ownership/lifecycle regression
├── groups-config-api.test.mjs          # Existing; port/reboot capture if needed
├── restore-overwrite.test.mjs          # Existing; two distinct corrective seams / proofs
├── upload.test.mjs                     # Existing; isolate first, then evidence-led edits
├── restore-instance.test.mjs           # Existing repaired D-89 seam; reuse as-is
└── wal-visibility-trace.test.mjs       # Existing opt-in WAL probe; reuse as-is
.planning/phases/<new-phase>/
├── <phase>-EVIDENCE.md                 # New: per-case proof + dispositions or links
└── <case>-runs.*                       # New if useful: bounded, sanitized logs / JSONL
```

### Structure Rationale

- Default to the named existing tests for regression coverage. Use a scratch runner or, if reproducibility warrants it, a small explicitly invoked proof runner outside `test/*.test.mjs`. The ×20 loop is an experiment, not a new default suite test, skip, or CI retry. Keep each case's results separately countable.
- Link archived 149/150/151 `deferred-items.md` records from new phase evidence; add dated dispositions/forward links rather than rewriting prior observations. Reuse upload isolation artifacts for the fourth flake; isolation answers a narrower question than root cause.
- Freeze the entry SHA and record byte/diff baselines for `server.js`, `db-adapter.mjs`, PG init/DDL and sensitive pin/contract files; use a changed-path allowlist and compare bytes for files with explicit byte pins. Keep zero DDL, runtime dependencies, and pin movement; use actual assertions (Phase 153 verified 634/96/64/86), not stale plan prose. Product code is read-only by default. If a capture proves a product defect, stop for owner review of scope and byte pins; only an authorized, minimal correction can enter the plan, with unchanged schema and relevant SQLite/PG contract coverage. No adapter change is justified by current evidence.

## Architectural Patterns

### Pattern 1: Capture → discriminate → replay → prove

Preserve the first red (exact assertion/stack, SHA, command/selector, runtime, runner/load/concurrency, exit, duration, fixture and child identity). Reproduce the relevant event ordering at the smallest test seam before changing it. Distinguish injected harness/diagnostic smoke from a natural occurrence. For a shipped correction, retain a fail-first witness against the unfixed behavior and ×20 isolated fresh invocations after correction, with retries=0 and unchanged contract; then run the unchanged concurrency-2 suite. If the bounded chase stays green, record settings, counts and caveats as non-reproduction, not remediation.

### Pattern 2: Wait for the event actually asserted

Use a bounded deadline and run-specific state; keep the original assertion on the sampled milestone. A terminal restore row, release of the global lock, and durable enqueue are different milestones. If a needed transition never happens or the rows are wrong, the test must still fail with last observed state. For outbox readiness do not filter away unexpected recipients or silently accept extra claims. Prefer local waits to broad polling-helper refactors.

## Data Flow

1. **D-89:** trigger response `runId` plus `srv.dbPath` → poll with bounded sanitized error ring → only on terminal timeout, capture the fresh writer-*side* test connection and persistent reader through `asReaderApi` → rejection JSON (`predicate`, path, deadline, ticks, errors, both rows/journal mode/checkpoint/timestamps) → local TAP or CI job log → owner. The `writer` label is a probe of the writer's DB path, **not** a direct in-process writer commit witness. Compare producer delay/failure, observer errors, wrong run/DB identity, and visibility using row/stage, identity, and timing together. Prior `errors: []` over 1,492 ticks argues against persistent poll errors only. Terminal `PASSIVE` probes can mutate checkpoint state and are sequential; checkpoint skew alone cannot establish visibility. Without a discriminating natural bundle, finalize the owner-approved environment-class disposition as retained/not fixed.
2. **Upload isolation:** run the exact named 413 case in fresh processes on an unchanged baseline (e.g. `node --test --test-name-pattern='^uploadTooLarge 413:' test/upload.test.mjs`), record actual matched count/status and raw evidence. If none reproduce, record *non-reproducing in isolation under these conditions*, optionally contrast file-only and CI-load runs. A reproduced isolated red supplies evidence for the fourth flake's chase, not automatically a remedy.
3. **WAL:** set `GSD_WAL_TRACE=1`, `GSD_WAL_TRACE_RUNS=20` and an explicit unique `GSD_WAL_TRACE_OUT` (default points into the old Phase 151 tree). Run `node --test test/wal-visibility-trace.test.mjs` and the prior load shape `node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs` to separate outputs. The server API witnesses the commit while upload is held; fresh/held reader observations and rollback control precede checkpointing. Preserve each run and compare to Phase 151 traces; no checkpoint or writer shutdown before the visibility observation. Positive watch evidence warrants same-runner recheck before any adapter decision; a negative bounded replay closes the requested review without asserting universal absence.

## Scaling Considerations

The scaling concern is runner contention, not product traffic. Run isolated proofs one at a time in fresh fixtures, never concurrently with WAL runs or unrelated load on the same host; add the documented load shape as a separate controlled contrast. Keep port/child identities and output paths per attempt and clean only owned processes/fixtures. Preserve CI's ordinary suite concurrency rather than globally serializing it to eliminate evidence of contention.

## Anti-Patterns

- **Retry until green, extend ceilings, or weaken assertions:** this hides the exact failure the milestone is meant to measure. Use explicit predicates and preserve red results.
- **Treat a same-SHA green tag, induced probe smoke, or held-reader snapshot as proof of a fix:** these establish divergent conditions, diagnostic capability, or a negative control respectively.
- **Add a checkpoint, new runtime hook, or schema patch as a test convenience:** first capture the unmodified behavior; terminal checkpoint metadata is not a remediation.

## Integration Points

| Boundary | Integration |
|---|---|
| Test → child | Shared real server helper, per-fixture directory/DB, owned readiness/teardown. Reboot only reuses the directory intentionally. Preserve the explicit-port ownership regression when touching the helper. |
| Test → persistence | HTTP run ID/commit witness, then run-scoped SQL rows through existing independent readers. SQLite diagnostic machinery does not enter the PG path. |
| GitHub Actions → evidence | `.github/workflows/ci.yml` `build` runs lint, format check, build and `npm test` (concurrency 2; 120 s test timeout); capture named failures from job output. Existing Playwright `e2e` / `wiki-fence` and Docker build/publish stay unchanged. Compare main/tag results with SHA, event and run ID recorded; no default workflow changes, no retries and no release effects from diagnosis. |
| Evidence → final gate | Per-item disposition, raw evidence links and final integrated run counts/skip identities. Historical qualifying baseline: 3384/3351/0/33; the intentional default-off WAL skip is already included. New evidence does not silently add or change a skip. |

### Suggested Build Order

1. **Freeze the baseline and start evidence collection first.** Inventory the four archived reds and phase byte pins. Start the D-89 watch immediately using the already-repaired seam; no dependency on a new harness. Capture baseline upload isolation before changing upload or shared server code. WAL evaluation can run on this same baseline independently, on a separate time slot/runner so it cannot contaminate isolation.
2. **Resolve the harness boundary before proving downstream cases.** Chase the port path and put any common helper correction and ownership regression first. Baseline captures for the restore cases can proceed off the frozen SHA, but final ×20 proofs should use the final shared helper if it changes.
3. **Chase lock and claims as distinct cases, then upload remedy only if evidenced.** The two overwrite cases edit one test file, so serialize edits or consolidate them into one plan with independent red/green witnesses. Upload isolation feeds upload root-cause work; it does not wait on solving D-89 or WAL. If any chase lacks a discriminator at cap, report the honest disposition rather than inventing a correction.
4. **Integrate and adjudicate.** Complete each applicable ×20 proof, standard local/CI gates, path/byte/pin audit, then close the new ledger with explicit D-89 owner and WAL watch decisions. No source/DDL/pin exception is implied by the roadmap.

## Sources

- `.planning/PROJECT.md` (v3.23 scope, locked protocol, baseline); `.planning/milestones/v3.22-phases/`: 149/150/151 `deferred-items.md`, `D89-EVIDENCE.md`, `151-WAL-TRACE-FINDING.md`, `152-DISPOSITION.md` and `153-EVIDENCE.md`.
- `test/helpers/server.mjs:32+`, `test/harness.test.mjs`, the named test files above, `server.js:4292+`, `export/restore.js:2461+`, `package.json`, `.github/workflows/ci.yml`; checkout inspected at `7da3673a`.
- [Node.js v24 test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) (selection and process isolation); [SQLite WAL](https://www.sqlite.org/wal.html) and [checkpoint API](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html) (snapshot and checkpoint effects), checked through Context7.

---
*Architecture research for: Projects Studio v3.23 leftovers sweep*

*Researched: 2026-12-06*
