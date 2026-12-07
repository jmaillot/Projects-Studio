# Phase 158: D-89 & WAL Dispositions — Pattern Map

- **Mapped:** 2026-12-06
- **Files classified:** 15 paths or artifact families
- **Analogs found:** 15/15 (11 close, 4 partial)

## File Classification

Phase-local paths are relative to this directory. The driver, history and routes are named in D-09/D-10; other artifact filenames are suggestions, not locked decisions. Keep validators and synthetic controls in the driver; no new WAL instrument or test runner is required.

| New/modified file | Role | Data flow | Tracked analog | Match |
|---|---|---|---|---|
| `diagnostics/driver.mjs` — create | Utility / CLI controller | Batch orchestration, file I/O, transform | [157 driver][driver] | Close |
| `diagnostics/d89-induce.patch` — optional; may be embedded | Test overlay / config | Transform one detached fixture source hunk | [157 capture.patch][patch] | Close artifact shape |
| `158-HISTORICAL.md` — create | Provenance record | Archives → indexed reference | [156-HISTORICAL.md][history] | Close |
| `158-ROUTE-D89.md` — create/append | Decision record | Evidence → owner request/response → disposition | [155-ROUTE.md][route] | Close structure, not timer |
| `158-ROUTE-WAL.md` — create/append | Decision record | Batch results → disposition | [155-ROUTE.md][route] + [151 watch][watch] | Partial |
| `evidence/d89-attempts.jsonl` — generate | Evidence store | Append-only intent → raw → interpretation | [157 attempts][attempts] | Close |
| `evidence/wal-attempts.jsonl` — generate | Evidence store | Invocation → raw-file link → per-row classification | [157 attempts][attempts] | Partial: one invocation has many rows |
| `evidence/d89/raw/<id>/…` — generate | Raw artifact store | Test stdout/stderr and timeout bundle → immutable bytes and links | [157 driver][driver]:773–784,884–903; [153 §6d][red] | Partial: 158 needs durable evidence |
| `evidence/wal-trace-runs.jsonl` — generate | Raw artifact store | Sequential invocation → append per run | [151 sequential trace][seq] | Close |
| `evidence/wal-trace-runs-concurrency2.jsonl` — generate | Raw artifact store | Paired launch → append per run | [151 paired trace][paired] | Close |
| `evidence/calibration.jsonl` — if controls persisted | Control store | Synthetic fixtures → validator outcomes | [157 calibration][cal] | Close |
| `evidence/{d89,wal}-qualification.jsonl` — if separate from lane ledgers | Evidence store | Verdict → proof or non-fix closure | [157 qualification][qual] | Close |
| `158-<plan>-SUMMARY.md` — create | Handoff report | Sealed results → Phase 159 | [157-03-SUMMARY.md][summary] | Close |
| `test/restore-instance.test.mjs` — conditional modification | Integration test | Restore API → async readiness read → timeout evidence | [restore-instance test][instance] (in place) | Close |
| Runtime WAL call site — conditional modification, target TBD | Runtime service | Scheduled execution → persisted history → API witness | [server.js][server]:4606–4622 | Partial: witness, not fix site |

## Pattern Assignments

### Driver and both attempt ledgers

**Analog:** [157 driver][driver]:37–57 (ESM built-ins and phase-relative paths), :703–725 (manifest-gated dependency derivation), :732–784 (manifest, immutable slots, scratch), :841–851,884–903 (evidence write order). Copy the architecture, not chase-specific preload, full-suite recipes or classification. Do not import or change the frozen drivers.

```js
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
```

The actual 157 reservation and raw row guard (excerpts, abbreviated below):

```js
const { consumed } = slotAccounting(rows);
if (consumed.has(slotId)) {
  console.error(`FATAL: slot ${slotId} already consumed (immutable, no rerun)`);
  process.exit(1);
}
// ... append the intent before spawning; capture exit and attest teardown ...
appendLedgerRow(ATTEMPTS, {
  kind: `${spec.kind === 'loaded' ? 'diagnosis-loaded' : 'diagnosis-isolated'}-outcome-raw`,
  slot: slotId, cycle: spec.cycle,
  exitCode: exit.code, signal: exit.signal, durationMs,
  stdoutSha256: fileDigest(stdoutFile), stderrSha256: fileDigest(stderrFile),
  // ...
});
const stdout = fs.readFileSync(stdoutFile, 'utf8');
const tap = parseNamedTap(stdout, { code: exit.code, signal: exit.signal });
```

- **D-89 ledger:** Freeze two cycles/30 watch slots with precise suite, selector and eligibility. Stop on matching natural red; otherwise permit one induced capture only after valid exhaustion. Retain no-match, setup/off-signature failure and incomplete slots without counting them as clean observations. Natural/induced and diagnosis/proof are separate labels.
- **WAL ledger:** Freeze two launch IDs/recipes; link each exact output hash and row position/run to its launch ID. Record signal/exit and raw outputs before any verdict; classify header/test execution and row evidence separately. An invocation with 20 rows is not 20 isolated proof processes. Abort/partial/invalid records are not replaceable or qualifying. Use serial campaigns and read-only sealed audits rejecting missing intents, duplicate IDs, hash/recipe drift, off-budget slots and proof borrowing.
- **Identity:** Work from detached `91f0fc8f17d33a61ff33d4a0232fbc09da882537` (includes `40d7655a`), not assumed-equivalent HEAD. Copy manifest check + refusal without install from 157; separate driver/recipe/overlay hashes from executable identity, attest teardown, and record correction-only candidate separately from later composition. 157 raw scratch was expressly non-durable; preserve reviewed Phase 158 evidence durably, not only hashes of temporary files.

### Induced overlay and D-89 raw artifact

**Analog:** [157 capture.patch][patch]:1–18 and [157 driver][driver]:824–827,872–881 show the scoped overlay, private-tree apply, reverse/clean verification. 157's patch was passive; Phase 158's intentionally induced one-hunk overlay changes only the readiness callback result to never resolve, after retaining the real read. The exact hunk anchor in [restore-instance test][instance]:664–674:

```js
const row = await pollDb(
  ro2,
  db => {
    const r = db.get("select * from restore_runs where id = ? and trigger = 'instance'", ok.data.runId) ?? null;
    return r?.snapshot_tag === 'pre_restore' ? r : null;
  },
  {
    timeoutMs: 60000,
    predicate: "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'",
    probeRow: db => db.get('select * from restore_runs where id = ?', ok.data.runId),
  },
);
```

Hash and attest the private hunk; do not commit it into the test, alter `probeRow`, fake the clock or reduce the 60 s budget. Give the outer watchdog time for setup, the full deadline, probes and teardown. A forced timeout validates capture shape only.

**Raw format:** [157 driver][driver]:773–784,884–903 captures distinct private stdout/stderr paths + hashes; [153 §6d][red]:650–655 retains verbatim error material. For 158 preserve the exact reviewed payload and evidence identity before interpreting it. Match the selected failure, not a stray prefix in stdout. [Restore-instance test][instance]:533–544 emits:

```js
'pollDb timeout — ' +
  JSON.stringify({
    predicate,
    errors,
    writer: fork,
    reader,
    dbPath: ro?.dbPath ?? null,
    deadlineMs: timeoutMs,
    ticks,
  }),
```

Require both legs' `row`, `checkpoint`, `journal_mode` and `t` with no leg `error` for a full bundle; a recorded null row is distinct from a missing key. The nominal writer leg is a fresh **test-process** connection, not the writer API; it reads/checkpoints/closes before the persistent reader leg. Quote both legs and the bounded error ring without inferring exact tick error frequency or simultaneous observations. A natural sibling-only or degraded red goes to the immediate checkpoint with origin, reported deadline and limits; surface the repaired-seam criterion gap rather than silently running induction after the natural stop.

### WAL raw files and external validator

**Analogs:** [151 sequential trace][seq], [151 paired trace][paired] and [151 finding][finding]:117–138. Use two unique nonexistent absolute destinations for the local 20+20 workloads. Run the second command at concurrency 2 paired with `test/group-mappings-api.test.mjs`; prove the sibling ran, not 20/20 overlap unless independently measured. The unchanged [WAL harness][wal]:452–458,474 writes/summarizes like this:

```js
const reproductions = [];
for (let run = 1; run <= N; run++) {
  const record = await runOnce(run);
  /* Crash-safe per-run persistence (Pitfall 6) — append before anything
     else can fail; never accumulate all N runs in memory. */
  fs.appendFileSync(ARTIFACT, JSON.stringify(record) + '
');
  if (!record.freshReaderSawCommittedRow) reproductions.push(run);
  // ...
}
// ...
assert.ok(parsed.length >= N, `artifact has ${parsed.length} records, expected >= ${N}`);
```

**Do not adopt those permissive checks as closure logic.** Validate exact unique rows per recipe and recompute from writer API confirmation/count, fresh count/DB identity, rollback marker counts, held transaction baseline/reread/after-end, timing order and terminal checkpoint fields (RESEARCH §3; harness :344–425). Valid controls + fresh count 0 reproduces even on green TAP; valid controls + count 1 qualifies as normal. Writer-unconfirmed, malformed/partial rows or control problems are indeterminate. No checkpoint in the observation window or as remedy; the historical PASSIVE log:0 vs FULL log:4 numbers are provenance, not required values of the terminal-only probe.

### History and routes

**`158-HISTORICAL.md` analog:** [156-HISTORICAL.md][history]:3–9,14–23,42–53 separates evidence by boundary and keeps missing coordinates explicitly `not recorded in cited archive`. For D-89 cite [frozen evidence][d89] (1 natural watch + 10 isolated + 3 concurrency-2 greens at `fd73aee2`) and [150 deferred-items][d89defer] (original red `47521563470` and post-shim induced smoke). Quote [153 §6c/§6d][red] verbatim including archived ellipses for degraded `47635835842` / build job `146038681600`, main, attempt 1, SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. None is new isolation or qualification evidence. For WAL index the first four sequential rows as controls, the last 20 as qualifying, and 20 qualifying paired rows by file, line and invocation (run numbers reset). Distinguish **40 historical qualifying + 4 historical controls** from all new results.

**`158-ROUTE-D89.md` analog:** [155-ROUTE.md][route]:17–66,109–137 provides the actual record shape:

```markdown
## Predeclaration (recorded before the first invocation, 2026-12-06 15:32Z)
## Attempt ledger (append-only: evidence/attempts.jsonl, DIAGNOSIS_AUDIT_OK)
| Attempt | Kind | Command/conditions | Result | Coverage |
## Counts (separate counters; unknown ≠ zero)
## What remains unknown
## Proposed reopening trigger
## Owner decision (task 155-02-02) — RECORDED
```

Predeclare both outcomes: fixed only with named mechanism, comparable red/green and ×20 proof; otherwise environment-class **NOT fixed**. Link the full attempt ledger, quote unaltered legs and ring, and record actual presentation UTC, +60 s cutoff, response/expiry, decision ID and provenance from the immediate @jmaillot checkpoint. Only verified expiry permits `owner-deadline-applied`, never owner affirmation. Trigger verbatim: **“the next discriminating bundle from either restore family reopens the record”**. Use Phase 155 for the record form, not its silence policy; Phase 158 D-04 controls the deadline outcome.

**`158-ROUTE-WAL.md` analog:** same table/unknowns structure, with the actual [151 watch][watch]:18–24 decision model:

> **Watch condition:** if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed".

Predeclare both recipes and the full D-07 bar. Join separate launch/trace identities, show counts by cohort and explicit final decision. Only 40 qualifying new non-reproductions support the bounded permanent non-fix disposition. A qualifying miss routes to runtime mechanism isolation; partial/invalid evidence cannot close a clean negative. Keep the watch active; do not reopen STO-02 or borrow D-89's expiry rule.

### Calibration, qualification and handoff

**Calibration analog:** [157 calibration][cal]:1 uses `"kind":"control"` with entries such as `{"name":"C10: genuine exact-case pass accepted","pass":true}`. [157 summary][summary]:67–74 records zero real spawns/attempt rows. Use pure synthetic fixtures for both real validators: degraded/natural/induced provenance, invalid owner timing, valid WAL miss despite green TAP, bad held/rollback observations, misordered timing, duplicate/stale/partial records. Never credit controls as evidence.

**Qualification analog:** [157 qualification][qual]:1–2 distinguishes `route-blocked` and `closure-record`, including `"disposition":"not-fixed"`, `"proofCredit":"none"` and `"candidateSha":null`. Copy explicit accounting, not the prior case's keep-open decision. Fix branches keep P1 comparable contrast, P2 ×20 isolated no-retry, and D-12 guards separate; qualify WAL with the external validator asserting the *same* row-level condition before and after and in every isolated slot. Audit from the linked records/diffs, not summary status text.

**SUMMARY analog:** [157-03-SUMMARY.md][summary]:6–20,36–41,60–75. Use its requires/provides/affects metadata and exact-SHA handoff, independently for each case: measured anchor/bytes, correction-only SHA or none, disposition/cause/confidence, conditions, immutable paths and counts, decision timestamps, trigger verbatim, protected-path attestation and limits. Phase 159 owns the integrated ordinary gate and P9 archive preflight; no borrowing it from history or scoped Phase 158 runs.

### Conditional source changes and read-only guards

**D-89 self-analog:** [restore-instance test][instance]:449–453 bridges raw handles without changing caller APIs:

```js
const asReaderApi = conn => ({
  prepare: (sql, ...params) => conn.prepare(sql, ...params),
  get: (sql, ...params) => conn.prepare(sql).get(...params),
  all: (sql, ...params) => conn.prepare(sql).all(...params),
});
```

Use :467–488 and :490–550 for first terminal reject, close-in-finally, deduped bounded errors and 40 ms cadence. Only a genuine comparable P1 failure or mechanism-mapped discriminator justifies an edit in this poll copy or immediate call site. Preserve same run ID, readiness semantics and counts `3/0` for `timeoutMs: 60000` and `1/2` for `setTimeout(tick, 40)` across the two restore files. [Sibling restore test][sibling]:375–453 is a distinct probe/connection contract and is not modified or unified. Requalify both with a boot-heavy sample such as [server boot][boot].

**WAL runtime witness:** [server.js][server]:4606–4622 persists refusal history:

```js
const result = await runExport(scope, { taskId: task.id, trigger: 'scheduled', taskName: task.name });
if (!result.ok && result.code === 'backupRunInProgress') {
  await db.run('insert into backup_runs (id, task_id, scope, trigger, status, started_at, created_at) values (?,?,?,?,?,?,?)', [
    uid(),
    task.id,
    task.scope,
    'scheduled',
    'skipped_overlap',
    nowMs,
    nowMs,
  ]);
}
```

This is a search starting point, not a prescribed fix. The WAL harness :344–363 confirms the row through writer API history before its fresh read. If reproduced, isolate a runtime-only cause; preserve the adapter, pg/schema, the standing harness, and its named default-off skip. Run the unchanged harness, [backup scheduler][scheduler] and actual instance coverage in [backup routes][backup]:111–153. There is no tracked `test/backup-instance.test.mjs`.

## Shared Patterns

- **Proof and failures:** Cite `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` in PLAN canonical refs and fix tasks. P1–P3 require comparable failure, fresh no-retry proof and no masking. P4–P7 establish immutable first outcomes, bounded runs, immediate owner routing and honest negatives; P8/P9 govern the handoff. Never count unknown/invalid as green or induction as P1.
- **Authority and I/O:** Private owned scratch, fixed argv/settings and restricted output paths; logs are data, not shell input. Retain exact reviewed evidence and hashes without publishing full environments, credentials or disposable DB files. Only the interactive checkpoint establishes owner attribution. Do not change protected files or archives.

## No Analog Found

No tracked analog was established for a **60 s interactive expiry-and-resume controller**. It is a preflight dependency, not a new file authorized by scope. Prove real presentation/expiry/resume or escalate before attempting D-89; a timestamp checked after a blocked question returns, transport failure, or unavailable channel does not prove expiry. No WAL fix implementation file can be selected before a qualifying miss and mechanism isolation.

## Metadata

Tracked analogs checked with `git ls-files`. Search scope: phase diagnostics/evidence/handoffs from 150–157, restore/WAL/backup integration tests and the scheduler witness (22 linked source files plus the canonical protocol). No diagnostic campaign or qualification was executed. Only this mapping document was written.

[driver]: ../157-upload-413-chase-isolation-verdict/diagnostics/driver.mjs
[patch]: ../157-upload-413-chase-isolation-verdict/diagnostics/capture.patch
[history]: ../156-restore-lock-outbox-chase-two-independent-proofs/156-HISTORICAL.md
[route]: ../155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md
[attempts]: ../157-upload-413-chase-isolation-verdict/evidence/attempts.jsonl
[cal]: ../157-upload-413-chase-isolation-verdict/evidence/calibration.jsonl
[qual]: ../157-upload-413-chase-isolation-verdict/evidence/qualification.jsonl
[summary]: ../157-upload-413-chase-isolation-verdict/157-03-SUMMARY.md
[watch]: ../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md
[finding]: ../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md
[seq]: ../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl
[paired]: ../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs-concurrency2.jsonl
[red]: ../../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md
[d89]: ../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md
[d89defer]: ../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md
[instance]: ../../../test/restore-instance.test.mjs
[sibling]: ../../../test/restore-routes.test.mjs
[wal]: ../../../test/wal-visibility-trace.test.mjs
[boot]: ../../../test/server-boot.test.mjs
[scheduler]: ../../../test/backup-scheduler.test.mjs
[backup]: ../../../test/backup-routes.test.mjs
[server]: ../../../server.js
