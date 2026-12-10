# Phase 165: D89-01 CI Restore Readiness — Research

**Researched:** 2026-12-08
**Domain:** Node.js test-harness diagnostics · CI infrastructure / runner environment · SQLite restore pipeline (no product fix anticipated)
**Confidence:** MEDIUM-HIGH on the seam mechanics and tooling (read verbatim in-repo this session); LOW on the causal mechanism (correctly — this phase's job is to determine it, and two prior campaigns of 60+ eligible greens failed to reproduce)

## Summary

D89-01 has two historical reds and **zero qualifying captures**. Both reds occurred in the same place: the ordinary CI `build` job running `npm test` (the full 3384-test suite under `--test-concurrency=2`). The verified 2026-12-06 recurrence (`run 47635835842`, job `146038681600`, `Run npm test`, failed 8m38s in) carries a bundle that is *degraded but interpretable*: `errors: []` across **1492 ticks** (≈59.7 s at the 40 ms cadence, i.e. the poll loop ran the entire deadline at full cadence), `deadlineMs: 60000`, `predicate: "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'"`, and both fork-probe legs dead with `db.get is not a function` — the pre-shim defect that commit `40d7655a` later repaired. The repair is already in main and `test/restore-instance.test.mjs` is **byte-identical to the frozen candidate `7a6eb2a4…`** (`git rev-parse` of both refs = `291e6ec2…`), so the very next natural timeout at that seam will produce a `grade: 'full'`, `repairedSeamPass: true` bundle with no source edit at all. That is the whole SC1 opportunity: the instrument already exists; the phase needs the *venue* (a real runner) and the *load shape* (full suite) in which it has ever fired.

The second, larger finding is the load-shape lead. Every attempt at the *isolated* and *paired* shapes — Phase 150 (1 natural watch, 10 isolated, 3 concurrency-2) and Phase 158 (30/30 eligible natural greens across isolated + whole-routes + paired) — produced **zero** reds. Both real reds happened inside the full suite in CI. That makes *suite-wide load* (and/or the runner's storage class) the leading discriminator, and it directly dictates where the instrument must run: a dispatch-only `ci.yml` job that executes the named case **inside a full-suite load** on the real runner, plus a clean full-suite observation from the dispatched workflow's own `build` job (which runs on every dispatch anyway, unmodified).

**Primary recommendation:** Do not edit any source to instrument. Add one dispatch-only `ci.yml` job (clone of `flk06-diagnosis`) plus a phase-scoped `diagnostics/driver.mjs` + `--import` preload modeled on 163/164, capture capacity/DB/child-log evidence externally, and run the watch as *whole-suite-shaped* slots. Then gate the correction on a sealed diagnosis note exactly as 161/163/164 did.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**PG availability (resolves the 160-SIGNOFF owner-gated exception)**
- **D-01:** Real non-matrix PostgreSQL is acquired locally via Docker — `docker 29.9.3` with `postgres:16/17/18-alpine` images confirmed usable by the 160-04 inventory (availability row 6). Diagnosis and proof run on SQLite locally plus real PG under the 161 dual-engine discipline. This closes the `UNCONFIRMED — escalation: owner-gated` retained exception. — **Reversibility:** reversible — container lifecycle is local and disposable; the engine choice affects evidence joins, not shipped bytes.
- **D-02:** Engine scope for diagnosis and 20/20 proof slots: SQLite + real Docker PG (dual), following the Phase 161 fresh-reader dual-engine pattern. The restore-instance seam itself is `DatabaseSync`-based (SQLite); PG legs ride the adapter like 161-02/03 did. Never conflated with the WAL lane (SC3).

**Diagnosis venue**
- **D-03:** Local hunt + CI capture (the 164 D-09 pattern): the parameter-space hunt and PG legs run locally on CI-class conditions (Docker PG, controlled load); a dispatch-only instrumented CI job in `.github/workflows/ci.yml` captures terminal bundles on the actual runner. Both venues, joined evidence — SC1 "representative CI load" is judged on the real-runner capture, not on local simulation alone. — **Reversibility:** reversible — the CI job is dispatch-only and inert on push/PR/tag triggers, mirroring `flk06-diagnosis` (164-03 / D-09).
- **D-04:** The dispatch-only CI job is the watch instrument — it runs the restore-instance named case with the existing timeout-branch probe; the owner triggers dispatched runs during the campaign. Ordinary push/PR CI runs stay untouched and contribute no watch evidence — the ordinary gate the milestone promises to keep clean is never instrumented.

**TMPDIR / temp-storage policy**
- **D-05:** Evidence-first, defer the correction form: the diagnosis measures temp storage, quota, scratch bytes/inodes and runner capacity FIRST (SC1), and the correction shape — explicit TMPDIR env in the workflow, scratch-cleanup pre-step, or quota sizing — is chosen from evidence only if provisioning proves causal (SC2/SC3). No pre-committed policy form. The matched A/B (SC3) is then demonstrated in the actual CI job with the chosen form.

**Fail-first capture strategy**
- **D-06:** Watch + parallel hunt, in the sealed 158-ROUTE-D89 order: the dispatch-only CI watch runs first; the local Docker-PG parameter-space hunt runs in parallel; induced capture only at budget exhaustion, requiring explicit owner authorization. The consumed 158 induction (setup defect, C4) is not re-extended by this phase. — **Reversibility:** reversible — watch/hunt are diagnosis-side; the sealed budget bars are unchanged.
- **D-07:** Fail-first gating per 161-CONTEXT D-04: the qualifying discriminating bundle (identity-complete per 160-CONTRACTS §D89-01 D-12: bundle identity, restore-run coordinates, raw refs sha256-recorded, candidate `7a6eb2a4…` + HEAD pin) is captured BEFORE any correction lands; the diagnosis note gates the fix.

### the agent's Discretion
- The dispatch-only CI job's exact step composition, artifact names and redaction guards (following the `flk06-diagnosis` template), as long as it is inert on push/PR/tag and never a proof slot.
- Local CI-class load simulation parameters for the hunt (disk pressure, concurrency), as long as SC1 is judged on the real-runner capture (D-03).
- The PG container's exact version/image choice from the already-pulled `postgres:16/17/18-alpine` set, and its lifecycle management (compose vs ad-hoc).
- Which of the three poll sites (line 664, 715, 756 patterns in `test/restore-instance.test.mjs`) the discriminating bundle must join, per evidence.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope. WAL-02 (completed Phase 161) and FLK-05/FLK-04 guards remain separate lanes; no evidence conflation.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ENV-01 | D89-01 (restore-instance pollDb timeout under CI load) is fixed — diagnosis against the unchanged baseline first (v3.23 obtained no mechanism), measuring temp storage/quota conditions, then a correction at the identified cause (may touch CI infra or TMPDIR policy; `pollDb` deadlines and predicates are preserved, not relaxed) | §"Evidence already in hand" (the two reds, their venue and load shape, the bundle semantics and what each field discriminates); §Architecture Patterns 1–3 (CI job, preload observer, evidence ledger); §Environment Availability (measured runner-class deltas); §Common Pitfalls (the four ways this phase can silently fake its own evidence) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|-----------|-------------|----------------|-----------|
| Evidence capture at the timeout seam | Test harness (`test/restore-instance.test.mjs` `pollDb` + fork probe) | Diagnostics preload (`--import`, external) | The bundle already rides the rejection; the preload adds the external dimensions (capacity, server-side state) without touching sealed bytes |
| Capacity / quota / inode measurement | Diagnostics driver (phase-local `diagnostics/`) | CI job pre/post steps | Measured where the timeout happens (runner) and where the hunt runs (local), joined per-run |
| Load context (what else ran) | CI workflow (`npm test` job composition) | — | Only the workflow decides the load shape; the test cannot |
| Correction surface (if provisioning is causal) | CI infra (`.github/workflows/ci.yml`) | TMPDIR env / cleanup pre-step in the same job | D-05: form chosen from evidence, codified in the actual job with a matched A/B |
| Fix qualification & proof | Phase driver ledger (`qualify --stage red/green/proof/guards`) | CI dispatch matrix | The sealed gates (`FIX_RED_OK`, `PROOF_BATCH_OK 20/20`) are the only acceptable evidence shape |
| Seal / gate over the fix | `165-DIAGNOSIS.md` + manifest line-1 seal | — | 161/163/164 precedent: the note gates the correction |

## Standard Stack

**No new packages.** This phase is diagnostics + CI configuration. The 156/163/164 drivers are Node-built-ins-only by rule ("never installs packages (Node built-ins only)"), and the hypothesis space requires no instrumentation library.

### Core (already present — reuse, do not rebuild)

| Component | Version (verified this session) | Purpose | Why this one |
|-----------|-------------------------------|---------|--------------|
| Node | `v24.21.0` (`.nvmrc` = `24`) | Runner parity with the sealed 160-04 row 1 | Both reds fired on this class; changing it changes the experiment |
| `node:test` | built-in | Slot execution | `npm test` = `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — the exact historical shape |
| `node:sqlite` `DatabaseSync` | built-in | Probe legs, sidecar reads | Already the seam's engine |
| Docker | `29.9.3` | Real PG legs (D-01/D-02) | `postgres:17-alpine` → **PostgreSQL 17.11, `pg_isready` accepting** — started and torn down this session |
| `gh` CLI | `2.104.0`, authenticated as `jmaillot` | Dispatch + log/artifact retrieval | Needed for the dispatch-only watch and for reading the historical runs |
| 158 driver verbs (`audit-preflight`, `d89-watch`, `qualify`, `audit-d89`) | frozen at `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/diagnostics/driver.mjs` (1940 lines) | Gate vocabulary + classifier | `classifyD89Capture` is the sealed grade/`repairedSeamPass` semantics SC1 is written against |

### Supporting

| Component | Purpose | When to Use |
|-----------|---------|-------------|
| `flk06-diagnosis` job (`.github/workflows/ci.yml:174-198`) | The dispatch-only CI job template | Clone for the D89 watch job (D-03) |
| `reader-preload.mjs` (163 diagnostics) | `--import` role-tagged observer | Clone/extend for the D89 preload (`GSD_165_*` gate) |
| `164-03-PLAN.md` Task 2/3 | The CI-capture + sealed-diagnosis-note plan shape | Structural template for the 165 plans |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Dispatch-only job in `ci.yml` | A separate `d89-*.yml` workflow | Cleaner isolation, but D-03 names `ci.yml`; deviating needs an owner amendment. Note the cost issue below |
| `--import` preload observer | Editing `test/restore-instance.test.mjs` to dump `srv.output()` | The test file IS in the allowlist, but editing it breaks "diagnosis against the unchanged baseline" (SC1) and the protected-source sha256 seal. Only acceptable *after* the discriminating bundle exists |
| Full-suite-shaped proof slots | Paired-shape slots (`restore-instance` + `restore-routes`) | ~22 s vs ~8.6 min per slot; but the paired shape already produced 15/15 greens in 158 without reproducing — it does not test the shape the reds came from |

**Installation:** none (zero new dependencies; `npm ci` only, inside CI).

## Package Legitimacy Audit

**Not applicable — zero external packages are installed by this phase.** Driver and preload code is Node-built-ins-only (156/163/164 discipline); the CI jobs run the repository's existing `npm ci`. If any plan proposes a new dependency, that plan must run the Package Legitimacy Gate before it lands (`gsd-tools query package-legitimacy check`) — a new package inside an evidence campaign would also be a new experimental variable and should be refused on those grounds alone.

## Evidence already in hand (read this before designing the diagnosis)

### The two reds, verified this session

| # | Coordinates | Venue / shape | What the bundle says |
|---|-------------|---------------|----------------------|
| 1 | CI run `47521563470` | `build` job, `npm test` | `pollDb timeout` at the 60 s site, `89-05 DR route phrase matrix`; owner/stage/boot identity not recorded (never backfilled) |
| 2 | CI run `47635835842`, `headSha feefd23b…`, job `146038681600`, step `Run npm test` 09:58:00 → 10:06:38 (exit 1, suite `fail 1 / pass 3350 / 333 skipped / duration_ms 517895`) | `build` job, `npm test` — **full suite, concurrency 2** | `{"predicate":"restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'","errors":[],"writer":{"row":null,"error":{"message":"db.get is not a function"},…},"reader":{…same…},"dbPath":"/tmp/projects-studio-dr-route-88v1Sy/projects.db","deadlineMs":60000,"ticks":1492}` at `t=…449388` = **10:04:09Z** |

Key readings from #2 (retrieved by `gh run view --log --job 146038681600` this session, `/tmp/d89-run47635835842.log:3819`):

- **`ticks: 1492`** — at one tick per 40 ms that is 59.7 s, i.e. the poll loop ran the *whole* 60 s at full cadence in the test process. The *test* process was not starved; whatever stalled was on the other side (the spawned `server.js` child that owes the `snapshot_tag` update) or is a functional (not resource) stall.
- **`errors: []`** — every one of those ~1492 reads succeeded. The reader was healthy; the predicate never became true. The DB file was readable throughout; the restore did not progress.
- **Both legs `db.get is not a function`** — the pre-shim defect (fixed by `40d7655a`, already in main). This is why the worst historical bundle is `grade: 'degraded'` and can never pass the repaired-seam bar.
- **The poll started ≈10:03:09**; the suite was still running CPU-heavy files around it (the log shows a large OIDC/PSS-crypto burst at 10:02:35 and a pg-matrix file starting 10:02:57), and the suite continued for another ~2.5 min after the timeout. So the 60 s window overlapped *other* test files running concurrently on the same 4-vCPU runner.
- **The whole phase's load-shape lead:** isolated (10) + concurrency-2 paired (3 + 15) + whole-routes (5) = 33 predeclared greens at these shapes across Phases 150/158, **zero reds**. The two reds are both full-suite-in-CI. Whatever is causal is either runner-specific or suite-load-specific (or both) — and no local isolated/paired campaign has ever tested it.

### What the seam actually waits for

The predicate polls `restore_runs.snapshot_tag === 'pre_restore'`, which is written by `emitRestoreEvent({ kind: 'update', runId, snapshotRunId: snapshot.runId, snapshotTag: 'pre_restore' })` **only after** `runExport({ kind: 'instance' }, { trigger: 'manual', localOnly: true })` resolves ([VERIFIED: export/restore.js:2849] — `snapshot = await runExport({ kind: 'instance' }, { trigger: 'manual', localOnly: true });`, and [VERIFIED: export/restore.js:2859] — `await emitRestoreEvent({ kind: 'update', runId, snapshotRunId: snapshot.runId, snapshotTag: 'pre_restore' });`). So a 60 s wait with no read error means, precisely: **the instance pre-restore export had not completed in 60 s**, or **it failed and the failure branch was taken** (`failWith(keyed('restoreSnapshotFailed', …))` writes `status:'failed'` but never `snapshot_tag`).

The export's first act is a single-run claim ([VERIFIED: export/backup.js:172-178]):

```js
export function claimRun(scope) {
  if (
    currentRun &&
    (currentRun.stage === 'collecting' || currentRun.stage === 'archiving' || currentRun.stage === 'verifying' || currentRun.stage === 'uploading')
  ) {
    return null; // D-10: one export at a time — caller refuses with backupRunInProgress
  }
```

and its SQLite fence starts with a truncating checkpoint ([VERIFIED: export/backup.js:414-418]):

```js
  // SQLite fence: the codebase's established --backup idiom (server.js:3804 et al).
  await dbRun('pragma wal_checkpoint(truncate)');
  const snapshotPath = path.join(stagingDir, 'snapshot.db');
  fs.rmSync(snapshotPath, { force: true }); // VACUUM INTO refuses an existing target (A3, verified)
  await dbRun(`vacuum into '${snapshotPath.replace(/'/g, "''")}'`);
```

Both are inside the allowed hypothesis space. **They are candidates, not findings** — the phase explicitly forbids pre-committing a mechanism (D-05, ENV-01 "may touch …", SC1 "diagnosis first"). Document them so the instrument captures the discriminating fields.

### The discriminator table (design the instrument to separate these)

| Hypothesis class | Discriminating field(s) at timeout | Where the instrument gets it |
|---|---|---|
| H-A: export never claimed (`backupRunInProgress`) | `restore_runs.error` matches `restoreSnapshotFailed…backupRunInProgress`; `backup_runs` gains no row for the snapshot; server log `instance restore run …` failure line | server child log (harness keeps it in `srv.output()`), `restore_runs` row via the probe leg's `row`, `backup_runs` count |
| H-B: export claimed but stalled in the fence/VACUUM/hash/publish | `backup_runs` row for the snapshot exists with `stage` stuck (`collecting`/`archiving`/`verifying`) and no `finished_at`; fork-probe `checkpoint.busy/log` values; `journal_mode` | probe legs (`row`, `checkpoint`, `journal_mode` are **already in the bundle** post-shim), plus a `backup_runs` read |
| H-C: temp storage / inode / quota exhaustion (ENOSPC/EMFILE) | `fs.statfsSync` free bytes + `bavail` inodes at the timeout instant; `errors[]` would normally carry `ENOSPC`/`SQLITE_FULL`/`EMFILE` codes — **it was empty in the only real capture**, which weakens but does not exclude H-C (the failing call may be outside the polled read path) | driver pre/post + sampled capacity JSONL, joined by timestamp |
| H-D: runner CPU/cgroup starvation of the server child | `/proc/loadavg`, `cpu.stat` `throttled_usec`, `nproc`, wall-clock vs cadence in the server child; `ticks` in the test process stays ~1492 while server-side timers drift | preload in the server child (NODE_OPTIONS inherits through `startEnv`) + sampled capacity |
| H-E: sibling (`restore-routes`) contract leak | `deadlineMs: 20000` instead of `60000` → classifier returns `topology: 'sibling'`, `repairedSeamPass: false` | `classifyD89Capture` (already implements this) |
| H-F: early boot / route failure (row never created) | `restore_runs` row absent entirely (`row: null` at both legs) vs present with `snapshot_tag: null` (present-null is a *valid* observation, not a missing field) | probe legs `row` |

**The single most valuable addition over the existing bundle is `writer.row`/`reader.row` — and it is already wired.** `probeRow: db => db.get('select * from restore_runs where id = ?', ok.data.runId)` is passed at all three call sites, so after `40d7655a` the probe returns the actual row (or a genuine `null`). The 158 classifier explicitly treats a *present* `row: null` as full-grade ([VERIFIED: 158 diagnostics/driver.mjs:459-466]).

## Architecture Patterns

### System Architecture Diagram

```
                       ┌───────────────────────────────┐
  workflow_dispatch ──▶│ .github/workflows/ci.yml      │
                       │  build job (UNCHANGED)        │──▶ npm test (full suite)
                       │                               │      └─ the historical shape;
                       │                               │         a free, unmodified slot
                       │  d89-diagnosis job (NEW)      │
                       │   ├─ capacity pre-step        │──▶ df/df -i/TMPDIR/nproc/cgroup
                       │   ├─ npm ci                   │
                       │   ├─ node driver.mjs d89-watch│──▶ NODE_OPTIONS=--import
                       │   │     --slot <ID>           │      GSD_165_TRACE=1
                       │   │                           │      │
                       │   │                           │      ├─ test proc: poll ticks,
                       │   │                           │      │   bundle on reject
                       │   │                           │      └─ server child: restore/
                       │   │                           │          backup pipeline states
                       │   ├─ capacity post-step       │──▶ same metrics, delta
                       │   └─ upload artifacts         │──▶ bundle JSONL + capacity JSONL
                       └───────────────┬───────────────┘      (no DATA_DIR listing)
                                       │
                    ledger (append-only)  evidence/d89-165-attempts.jsonl
                                       │
                    ┌──────────────────▼───────────────────┐
                    │ classifyD89Capture                    │
                    │   full + repairedSeamPass  ──▶ SC1 met ──▶ sealed 165-DIAGNOSIS.md
                    │   degraded/sibling         ──▶ route out, gap explicit, NO fix
                    └──────────────────┬───────────────────┘
                                       │ (only with a qualifying red)
                       correction at the identified cause (CI infra / TMPDIR)
                                       │
                       matched A/B in the SAME CI job  ──▶ 20/20 proof, first attempt
```

### Pattern 1: Dispatch-only instrumented CI job (164 precedent, verbatim shape)

**What:** a job gated `if: github.event_name == 'workflow_dispatch'`, identical instrumentation, artifact upload, redaction guards. **When to use:** whenever the evidence must come from the real runner (D-03/D-04).

The template is [VERIFIED: .github/workflows/ci.yml:174-198]: `flk06-diagnosis:` / `if: github.event_name == 'workflow_dispatch'` / `runs-on: ubuntu-latest` / `timeout-minutes: 15` / checkout with `fetch-depth: 0` / `setup-node` with `node-version-file: .nvmrc` + `cache: npm` / `npm ci` / one driver step / `actions/upload-artifact@v7` with `if: always()` and `if-no-files-found: warn`.

`workflow_dispatch: {}` **already exists** at [VERIFIED: .github/workflows/ci.yml:11], so Phase 165 adds a job, not a trigger.

**Cost caveat the plan must decide:** `workflow_dispatch` runs the *entire* workflow. A dispatch therefore also runs `build` (≈8.6 min: the historical shape — useful, see below), `e2e`, `wiki-fence`, `docker-build`, **and the 164 `flk06-diagnosis` job** (which is only `event_name`-gated, not input-gated). Twenty proof dispatches would run twenty FLK-06 campaigns nobody asked for. Two clean options: **(a)** add a `workflow_dispatch.inputs.lane` choice and gate *both* diagnosis jobs on it (a disclosed deviation row on the 164 job's `if:`); **(b)** put the 20-slot proof matrix in its own workflow with only `workflow_dispatch` — zero triggers otherwise, inert by construction, and no edit to any existing job. Research recommends **(b)** for the proof matrix and **(a)** for the day-to-day watch, if the owner wants the 164 job quieted. Either way D-03's "the job lives in ci.yml" holds for the *diagnosis* job.

**Free observation the plan should not leave on the table:** every dispatch's unmodified `build` job is a real full-suite CI run at the candidate SHA — the exact venue and shape of both reds. That is a watch slot that costs nothing extra and must be *recorded* (run id, attempt, conclusion, and on failure the raw `pollDb timeout` line) in the ledger as a CI-shape observation. It is also, if it goes red, the fastest possible path to the identity-complete bundle.

### Pattern 2: `--import` preload observer, role-tagged (156/163 precedent)

**What:** a diagnostics-only module loaded via `NODE_OPTIONS=--import <file>`, inert unless its env gate is fully set, which observes without changing behaviour. Two facts make this the right instrument here:

1. **`NODE_OPTIONS` propagates into the server child.** `startServer` builds the child env as `{ ...process.env, ...BASE_ENV, PORT, DATA_DIR, ...env, DB_PATH }` ([VERIFIED: test/helpers/server.mjs:59] — `const finalEnv = { ...process.env, ...BASE_ENV, PORT: String(boundPort), DATA_DIR: dir, ...env, DB_PATH: path.join(dir, 'projects.db') };`), so a preload set on the slot process also runs **inside `server.js`**. That is how 163's preload observed "role `writer` (the fixture's spawned server.js child)" alongside "role `reader` (the node:test file worker)".
2. **The harness keeps the server's whole stdout/stderr** and exposes it (`output: () => output`, [VERIFIED: test/helpers/server.mjs:124]). The preload can tee the same stream to a JSONL file, which is how the phase gets the server-side `logWarn('instance restore run …')` line that the 2026-12-06 log never surfaced.

**When to use:** for every capture slot; never for proof slots (proof must run on the shipped bytes with no observer attached — the 164 D-08 "diagnosis only, never a proof slot" rule).

**Non-negotiable guardrails inside the preload** (each one is a documented in-repo hazard):
- Redaction: basenames + sha16 digests only; never a `DATA_DIR` tree listing, never a DSN, never file contents (T-164-07 precedent).
- The observer must never alter a return value or swallow a throw ("The receiver is always preserved; return values pass through unchanged and throws are recorded then rethrown" — 163 `reader-preload.mjs`).
- If the observer breaks, it must break *itself*, not the observed attempt ("a broken observer must never break the observed attempt").

### Pattern 3: Evidence ledger + sealed gates (158 driver precedent)

**What:** append-only JSONL ledger, intent-before-invocation, raw-outcome-before-interpretation, unique slot ids, refusal rows kept in the same ledger, `qualify` verbs that refuse to run on insufficient evidence.

The exact gate semantics SC1/SC4 are graded against, [VERIFIED: 158 diagnostics/driver.mjs:1680-1684]:

```js
  if (stage === 'red') {
    const qualifying = lane === 'd89'
      ? aRows.filter(r => (r.kind === 'watch-outcome' || r.kind === 'import-ci') && r.classification && r.classification.grade === 'full' && r.classification.repairedSeamPass === true)
```

and [VERIFIED: 158 diagnostics/driver.mjs:1704-1714]: proof requires a `fix-green` row, **exactly 20** `proof-slot` rows, all on the single `candidateSha` of the green, zero non-zero exits.

Bundle classification constants, [VERIFIED: 158 diagnostics/driver.mjs:101-105]:

```js
const POLL_DEADLINE_MS = 60000;
const SIBLING_DEADLINE_MS = 20000;
…
const D89_PREDICATE = "restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'";
```

**When to use:** always — this is the phase's ledger contract, not an option. The plan must decide **reuse vs copy**: the 158 driver is frozen with a sealed `manifest.json` (`anchorSha 91f0fc8f…`, `watchSlots`, `driverSha256`, `historicalSha256`, `protectedSourceIdentities`, `laneLedgers` pointing at the *v3.23* evidence paths). Phase 165 needs a **new** ledger (v3.23 evidence is append-only, never extended in place) and a **new** anchor/candidate — so a copied, resealed driver under `.planning/phases/165-…/diagnostics/` is the honest route (the 164 driver, 3330 lines, is the most recent example of exactly this copy-and-reseal). Importing the 158 module directly would drag its 158-scoped paths and seals.

### Pattern 4: Fail-first gate → sealed diagnosis note → correction → 20/20 proof

**What:** [VERIFIED: 163-DIAGNOSIS.md §GATE status: CLOSED] — "This note is the GATE over plans 163-02 and 163-03" — and 164-03's seal mechanic: manifest **line 1** carries `sealedKind:"diagnosis"` + the note's exact sha256; any later edit invalidates the seal and must be an append-only amendment.

**When to use:** before *any* byte of correction. For Phase 165 the correction is likely CI config, so the "unchanged product bytes" attestation is stronger than usual: the fix should require **zero** diff to `server.js`, `export/*.js` and every test file, which is exactly what the milestone's house standard calls an exact-SHA attestation.

### Recommended Project Structure

```
.planning/phases/165-d89-01-ci-restore-readiness/
├── 165-RESEARCH.md                     # this file
├── 165-CONTEXT.md                      # sealed input
├── 165-DIAGNOSIS.md                    # the gate (sealed, manifest line 1)
├── 165-0X-PLAN.md / -SUMMARY.md
├── diagnostics/
│   ├── driver.mjs                      # slots, classify, qualify, audits, capacity join
│   ├── d89-preload.mjs                 # --import observer (GSD_165_* gated, inert otherwise)
│   ├── capacity.mjs                    # df/df -i/statfs, nproc, cgroup, timing sampler
│   └── manifest.json                   # sealed recipes, budgets, protected-source sha256
└── evidence/
    ├── 165-EVIDENCE-MANIFEST.jsonl     # append-only, line 1 = diagnosis seal
    ├── d89-attempts.jsonl              # intent → raw → classification, one row per slot
    ├── qualification.jsonl             # qualify red/green/proof/guards rows
    └── raw/<SLOT-ID>/                  # stdout, stderr, preload JSONL, capacity JSONL
```

### Anti-Patterns to Avoid

- **Editing `test/restore-instance.test.mjs` to enrich the bundle before the baseline is captured.** It is in the allowlist, so it is legal — but it destroys the "unchanged baseline" premise (SC1) and the protected-source sha256 identity that makes the bundle anchor-attributable. The bundle is already sufficient post-shim.
- **Running the watch only at the shapes that have already been exhausted.** 33 greens at isolated/paired; 0 reds. A 31st isolated slot is not evidence.
- **Treating a dispatched `build`-job failure as a diagnosis.** It is a *capture opportunity*; it still needs identity fields (run id, attempt, job, SHA/ref/event, stage) before it enters the ledger.
- **Opening a `DatabaseSync` reader against the live DB and closing it.** See Pitfall 1 — that alone reproduces a WAL-visibility failure.
- **Conflating this lane with WAL.** Separate ledger, separate evidence files, separate proof batches (158's two-lane separation; SC3 of ENV-01's contract).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Grading a bundle (full / degraded / sibling / invalid) | A new regex or heuristic | `classifyD89Capture` from the 158 driver (copy + reseal) | It encodes three years of classification decisions: `deadlineMs` → topology, `error`-presence → leg completeness, present-`null` row ≠ missing field |
| Proof-batch bookkeeping | Ad-hoc counters | `qualify --stage red|green|proof|guards` | Enforces exactly-20, single-candidate, zero-red semantics; a hand-rolled counter will "pass" 19 |
| Capacity measurement | `df | awk` parsing in YAML | `fs.statfsSync` in the driver (already used by 158 `audit-preflight`, thresholds 2 GiB / 100 000 inodes) | Same numbers on Linux/macOS, no shell quoting, machine-readable JSONL, joinable by timestamp |
| CI artifact hygiene | A bespoke upload step | `actions/upload-artifact@v7` with explicit `path:` list + `if: always()` | Never `path: .` — that would ship a `DATA_DIR` tree (T-164-07) |
| Server-child log capture | `2>&1 | tee` in the YAML | preload teeing, or the harness's `output()` accessor | The YAML cannot see inside a spawned grandchild; both alternatives can |
| Release-identity / SHA bookkeeping | Manual notes | `git rev-parse <ref>:<path>` + `git diff --quiet <anchor> -- <path>` | This is how the 158 preflight proves byte identity; already written |

**Key insight:** every piece of this phase's machinery already exists somewhere in Phases 156/158/163/164. The phase's *new* work is composition (venue + shape + capacity join), not machinery. Any plan that writes a new classifier, a new ledger format, or a new upload convention has gone wrong.

## Common Pitfalls

### Pitfall 1: The diagnosis instrument triggers the failure it is diagnosing
**What goes wrong:** a sidecar opens `new DatabaseSync(dbPath)`, reads, closes. The close checkpoints and deletes the WAL while the server still believes it is the writer; subsequent server writes land in a deleted WAL and are invisible to every reader.
**Why:** documented verbatim in-repo — [VERIFIED: test/restore-instance.test.mjs:421-427]: "An external read connection that closes while the server holds the db checkpoints + REMOVES the WAL (the closer misreads itself as the last connection), and the server's subsequent writes land in the deleted WAL — invisible to every later reader (bisected 2026-11-22, probes 11-15)."
**How to avoid:** observe *inside* the processes (preload), or hold one connection for the whole slot and close it only after the server is down, or read a copy. Any probe connection must set `pragma busy_timeout = 5000` first and close in `finally` (the T-45 hazard).
**Warning signs:** a slot that goes red *only* when the sampler is attached.

### Pitfall 2: `workflow_dispatch` runs everything, and every dispatch is a billed full suite
**What goes wrong:** a 20-slot matrix in `ci.yml` bills 20 × (build + e2e + wiki-fence + docker-build + flk06-diagnosis) ≈ 20 × 12 min of runner time, and silently re-runs the 164 campaign 20 times.
**Why:** `if: github.event_name == 'workflow_dispatch'` is *inclusive*, not exclusive; only jobs with their own `if:` are spared, and the 164 job's `if:` is exactly that inclusive condition.
**How to avoid:** put the proof matrix in its own dispatch-only workflow (recommended), or add a `lane` input and gate both diagnosis jobs.
**Warning signs:** artifact bundles named `flk06-diagnosis-report` appearing in a D89 campaign.

### Pitfall 3: Recording a "green" that is not a slot
**What goes wrong:** a run where the named case was skipped, didn't match the filter, or where the suite crashed before it, gets logged as a negative.
**Why:** 158 codified this: "the selected case must actually execute (or the required whole-suite shape must be complete) — a skip, a no-match or a partial run is **not** a clean negative and is preserved as its own class".
**How to use in verify:** the slot's parser must assert the case executed (`named=true`) and the exit code, and must record the shape (`isolated` / `whole-routes` / `paired` / `full-suite`).
**Warning signs:** `ℹ fail 0 / skipped 33` counted as 33 successes, or a `--test-name-pattern` typo producing zero matches and exit 0.

### Pitfall 4: The `--test-timeout=120000` ceiling eats the 60 s deadline
**What goes wrong:** the phrase-matrix test boots **two** servers (Boot A near-misses, Boot B trigger) and then polls 60 s; on a loaded runner the boot+setup can approach 60 s, so the 60 s poll plus setup can cross `--test-timeout=120000` and the test dies with a *timeout* rather than a `pollDb` bundle.
**Why:** `npm test` pins `--test-timeout=120000` ([VERIFIED: package.json scripts.test]).
**How to avoid:** in the instrumented job, keep the outer timeout as the shipped one (changing it changes the experiment), and treat a test-level timeout as its own class (not a D89 observation) — the 158 eligibility rule already says "boot/setup/off-signature failures are classified as such".
**Warning signs:** a slot red whose message has no `pollDb timeout — ` prefix.

### Pitfall 5: tmpfs locally vs ext4 on the runner — a silent variable
**What goes wrong:** the local hunt runs `DATA_DIR` under `os.tmpdir()` = `/tmp`, which on this workstation is **tmpfs** (7.5 G, 3.8 G free, 890 907 free inodes measured this session); on `ubuntu-latest` `os.tmpdir()` = `/tmp` on the root **ext4** overlay. Storage-class differences (page cache, writeback, fsync cost, memory pressure) are exactly the dimensions H-C/H-D care about.
**How to avoid:** record the filesystem *type* alongside the numbers (`fs.statfsSync(tmpdir)` gives block counts; `df -T` / `/proc/mounts` gives the type) and never compare a tmpfs number to an ext4 number as if they were the same measurement. State the delta in the diagnosis note.
**Warning signs:** "4 GB free locally, so quota is not causal" — that sentence is invalid across filesystem classes.

### Pitfall 6: Pre-committing the mechanism
**What goes wrong:** the plan writes "the cause is TMPDIR" (or `wal_checkpoint(truncate)`, or `claimRun`) into a task action, the campaign then "confirms" it by construction.
**Why:** D-05 (evidence-first, defer the form) and ENV-01 ("may touch CI infra or TMPDIR policy") both forbid a fixed answer; SC2's fix must *land at* the identified cause, not manufacture it.
**How to avoid:** the diagnosis note must state, for each hypothesis, which field would have confirmed it and what was observed — including the honest "not distinguishable with this bundle".
**Warning signs:** a diagnosis note whose §mechanism was written before the capture.

### Pitfall 7: Proof slots that transfer across SHAs
**What goes wrong:** a fix is amended after a few proof slots ran; the remaining slots run on the new SHA and the batch is reported as 20/20.
**Why:** "a retry or transfer across SHAs voids the slot (P2; independent proofs do not transfer across SHAs)".
**How to avoid:** `qualify --stage proof` already refuses mixed SHAs; make the 20 slots' `candidateSha` a required field and let the audit fail the batch.
**Warning signs:** two SHAs in one `PROOF_BATCH_OK`.

### Pitfall 8: Sealed evidence mutated in place
**What goes wrong:** appending 165 observations to the v3.23 `d89-attempts.jsonl` (the natural instinct, since the format fits).
**Why:** v3.23 evidence is append-only and hash-sealed (`rawRefs` link `b9d08214…54cdf2`, receipt `6471a6e8…a1b851`); the 159 ledger explicitly keeps cohorts unblended.
**How to avoid:** a **new** ledger under `evidence/` in phase 165; new dispositions are appended to the *disposition ledger* at milestone close, never to the sealed campaign file.

## Code Examples

### The three instance-seam poll sites (which one the bundle must join)

```js
// Source: test/restore-instance.test.mjs (verbatim, this session)
// :664-675 — Boot B, the pre_restore readiness predicate (THE historical red site)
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
// :715-719 — E2E, run lands 'done'
const done = await pollDb(ro, db => db.get('select * from restore_runs where id = ? and status = ?', ok.data.runId, 'done') ?? null, {
  timeoutMs: 60000,
  predicate: "restore_runs row with status 'done'",
  probeRow: db => db.get('select * from restore_runs where id = ?', ok.data.runId),
});
// :756-760 — CR regression, run flips 'failed'
const failed = await pollDb(ro, db => db.get("select * from restore_runs where id = ? and status = 'failed'", res.data.runId) ?? null, {
  timeoutMs: 60000,
  predicate: "restore_runs row with status 'failed'",
  probeRow: db => db.get('select * from restore_runs where id = ?', res.data.runId),
});
```

`predicate` is carried into the bundle, and `classifyD89Capture` refuses any bundle whose `predicate` ≠ `D89_PREDICATE` (`invalid: 'predicate-mismatch'`). **A red at :715 or :756 is a real D89 red but classifies as `invalid` by the 158 classifier as written.** The plan must decide, explicitly and in writing, whether to (i) extend the predicate allowlist in the 165 driver (documented, three-predicate set) or (ii) restrict SC1 to the historical site. The historical red is at :664-675, so (ii) is the conservative default and (i) is the honest widening. Do not discover this at audit time.

### The protected poll contract (must not change)

```js
// Source: test/restore-instance.test.mjs:490 and :548 (verbatim)
const pollDb = (ro, read, { timeoutMs = 20000, predicate = 'caller-supplied predicate', probeRow = null } = {}) =>
…
      setTimeout(tick, 40);
```

Counts at HEAD today (must be re-measured by the driver before and after any edit): `timeoutMs: 60000` = **3 occurrences** (`:671, :716, :757`) in `test/restore-instance.test.mjs` and **0** in `test/restore-routes.test.mjs`; `setTimeout(tick, 40)` = **1** in `test/restore-instance.test.mjs` and **2** in `test/restore-routes.test.mjs` (`:454`, `:503`). This is the sealed "3/0" and "1/2" pair.

### The sibling topology (what SC1 must *not* capture)

```js
// Source: test/restore-routes.test.mjs:405-423 (verbatim excerpt)
const pollDb = (dbPath, read, { timeoutMs = 20000, … } = {}) =>
…
        v = withDb(dbPath, read);
```

Different default deadline (20 000), different reader strategy (fresh `withDb` per tick, no `asReaderApi`), different leg shape (both legs are independent `forkProbeLeg` calls). A bundle with `deadlineMs: 20000` is the sibling and routes immediately — it must never be counted toward SC1.

### Capacity + environment snapshot (what the CI job and the driver must record)

```js
// Pattern already in the repo — 158 driver audit-preflight (verbatim)
const st = fs.statfsSync(os.tmpdir());
const freeBytes = st.bavail * st.bsize;
if (freeBytes <= MIN_TMP_FREE_BYTES) problems.push(`tmp-free:${freeBytes}<${MIN_TMP_FREE_BYTES}`);
if (st.bavail <= MIN_TMP_FREE_INODES) problems.push(`tmp-inodes:${st.bavail}<${MIN_TMP_FREE_INODES}`);
// thresholds: MIN_TMP_FREE_BYTES = 2 * 1024 * 1024 * 1024 ; MIN_TMP_FREE_INODES = 100_000
```

Extend per-slot with: filesystem type (`/proc/mounts` or `statfsSync` + `df -T`), `os.tmpdir()` value, `process.env.TMPDIR ?? null`, `os.cpus().length`, `os.loadavg()`, `/sys/fs/cgroup/cpu.stat` (`nr_throttled`, `throttled_usec`) when readable, and the same numbers again *after* the slot (delta). Note: 100 000 inodes is a *floor*, but the `ext4` inode count on a GitHub runner is a different quantity from tmpfs's `bavail` — record both `f_files`/`f_ffree` and the type.

## Runtime State Inventory

Omitted — this is not a rename/refactor/migration phase. Phase 165 adds diagnostics files and, only if provisioning proves causal, a CI job/temp-policy change; no stored data, service registration, secret key or build artifact carries a renamed identifier.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | all slots | ✓ | `v24.21.0` (`.nvmrc` `24`) | — |
| `node:sqlite` (`DatabaseSync`) | probe legs | ✓ | bundled (`sqlite_version()` probe is part of the 158 preflight) | — |
| Docker | D-01/D-02 PG legs | ✓ | `29.9.3` | — |
| `postgres:17-alpine` image | PG legs | ✓ | **PostgreSQL 17.11** (container started, `pg_isready` accepting, torn down this session) | `postgres:16-alpine`, `postgres:18-alpine` both present |
| `gh` CLI, authenticated | dispatch + log retrieval | ✓ | `2.104.0` (`jmaillot`) | `curl` + token |
| `/tmp` free space | slots | ✓ | tmpfs, 7.5 G total / **3.8 G free**, 890 907 free inodes | — (but see Pitfall 5: tmpfs ≠ runner ext4) |
| `/tmp` free space vs 158 preflight floor | `audit-preflight` | ✓ barely | 3.8 G > 2 GiB floor; inodes 890 k > 100 k floor | prune `projects-*` leftovers before a long campaign |
| CPU | load simulation | ✓ | 6 vCPU locally; `ubuntu-latest` = 4 vCPU | — |
| `POSTGRES_TEST_URL` / `MINIO_TEST_URL` | `test/backup-restore-fullcycle-e2e.test.mjs` PG lane | ✗ (unset) | — | start the Docker container and export `POSTGRES_TEST_URL=postgres://postgres:postgres@127.0.0.1:5xxxx/postgres`; MinIO still needed for the S3 leg of that file |

**Missing dependencies with no fallback:** none for the SQLite lane.
**Missing dependencies with fallback:** the PG dual-engine lane needs a container DSN per slot (scriptable, disposable) and, if the fullcycle e2e is used, a MinIO endpoint (see Open Question 3).

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in), Node `v24.21.0` |
| Config file | none — argv-pinned in `package.json` |
| Quick run command | `node --test --test-name-pattern='89-05 DR route phrase matrix' test/restore-instance.test.mjs` |
| Paired run command | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs test/restore-routes.test.mjs` |
| Full suite command | `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| Baseline | 3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0 (frozen v3.24 reference; the 2026-12-06 CI run measured 3350 pass + 1 fail + 33 skipped on the same total) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command (runnable from repo root) | File Exists? |
|--------|----------|-----------|----------------------------------------------|--------------|
| ENV-01 (SC1) | A discriminating instance-seam bundle exists, classified `grade:'full'`, `repairedSeamPass:true`, identity-complete | evidence audit | `node .planning/phases/165-…/diagnostics/driver.mjs audit-d89 --stage capture --require-repaired-seam` (new verb; 158 shape) | ❌ Wave 0 |
| ENV-01 (SC1) | Capacity/quota/inode/capacity measured at each slot and joined to the bundle by timestamp | unit + audit | `node …/driver.mjs audit capacity --require-join` | ❌ Wave 0 |
| ENV-01 (SC1) | The capture is the instance seam, not the sibling, not a boot failure | unit | `node --test .planning/phases/165-…/diagnostics/driver.test.mjs` over `classifyD89Capture` fixtures (full / degraded / sibling-20000 / present-null-row / predicate-mismatch) | ❌ Wave 0 |
| ENV-01 (SC2) | `pollDb` deadlines and predicates preserved | shell audit | `node …/driver.mjs audit contract` → asserts `timeoutMs: 60000` = 3/0 and `setTimeout(tick, 40)` = 1/2 and protected-source sha256 unchanged | ❌ Wave 0 |
| ENV-01 (SC3) | Provisioning (if causal) codified in the real CI job with a matched A/B | evidence audit | `node …/driver.mjs audit ab --require-matched-pair --require-ci-coordinates` | ❌ Wave 0 |
| ENV-01 (SC4) | 20/20 first-attempt proof slots, single candidate SHA, zero reds | qualification | `node …/driver.mjs qualify --lane d89 --stage proof` (refuses ≠20 or mixed SHA) | ❌ Wave 0 |
| ENV-01 (regression) | The ordinary restore-family suites stay green at the fix candidate | integration | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs test/restore-routes.test.mjs` | ✅ |
| QUAL-01 (spillover) | No new flake signature introduced | full suite | `npm test` | ✅ |

### Sampling Rate
- **Per slot:** classification row appended + capacity row joined (the driver does both in one invocation).
- **Per wave merge:** `/tmp` and evidence-dir size check + ledger corruption check (`readRows` refuses duplicate slot ids / corrupt lines — 158 preflight already does this).
- **Phase gate:** 20/20 proof batch green **and** `audit contract` clean **and** zero protected-source drift, before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `diagnostics/driver.mjs` — copy the 158 driver's classifier + `qualify` semantics, reseal a 165 `manifest.json` (new anchor, new ledger paths, new slot/budget declarations).
- [ ] `diagnostics/d89-preload.mjs` — `GSD_165_TRACE` gated; inert unless fully set; redaction guard; role tag (`reader` | `writer`).
- [ ] `diagnostics/capacity.mjs` — statfs + inode + fs-type + cgroup + tmpdir sampler, JSONL, timestamp-joined.
- [ ] `diagnostics/driver.test.mjs` — fixture-driven unit tests for the classifier (this is the cheapest defence against a misgraded SC1).
- [ ] `.github/workflows/ci.yml` — the `d89-diagnosis` job (**and** an allowlist-deviation ledger row per 164-03 precedent).
- [ ] Proof-matrix workflow (separate file, if the owner prefers), or `workflow_dispatch.inputs.lane` gating.

## Security Domain

`security_enforcement` is absent from `.planning/config.json` → **enabled**.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No auth surface changes |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | Driver argv is fixed vocabulary only (`audit-preflight`, `d89-watch --slot <ID>`, `qualify --lane d89 --stage …`); recipes sealed in `manifest.json`, ad hoc argv rejected; never `eval` a log, TAP line or JSONL row (158 rule: "no eval of logs/TAP/JSONL (data, never code); fixed argv/env only") |
| V6 Cryptography | no (used, not built) | sha256 for evidence identity only; no new crypto |
| V7 Error/Logging | yes | Redaction guard: basenames + sha16 digests only; no `DATA_DIR` tree listings in artifacts or logs (T-164-07); DSNs never printed |
| V12 File/Resource | yes | Artifact `path:` is an explicit allowlist of files; never `.`; evidence files are secret-scanned before durable publication (T-158-03) |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| CI artifact leaks fixture data (user emails, ids) | Information Disclosure | Preload redaction (sha16), explicit artifact paths, no tree listings |
| DSN leakage in logs/artifacts (PG lane) | Information Disclosure | Env-only DSNs; never printed; grep-gate the artifact for the DSN before upload (161-04 precedent: "grep-verified absent from harness + artifacts") |
| Evidence tampering (post-hoc edits to a ledger or a note) | Tampering | Append-only JSONL + manifest line-1 sha256 seal over the diagnosis note; audits recompute |
| Scope growth (editing `ci.yml` / a helper outside the allowlist) | Tampering | Disclose every non-allowlisted edit as an `allowlist-deviation` ledger row *before* the edit (164-03 precedent) |
| A "watch" that quietly instruments the ordinary gate | Repudiation | The new job is `event_name`-gated on `workflow_dispatch` only; the ordinary `build` job stays byte-identical and a verify step asserts `git diff --quiet` on its block |
| Third-party action supply chain | Tampering | Only the actions already pinned in `ci.yml` (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`); zero new actions, zero new packages |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 60 s `pollDb` wait at `:664` is dominated by the pre-restore instance `runExport` (not by the route, not by the poll itself) | Evidence §"What the seam actually waits for" | Read from the code path this session; if the stall is in the route/emit path instead, the instrument's H-A/H-B discriminators still cover it, but the note's framing would need correction |
| A2 | "Representative CI load" (SC1) can be satisfied by full-suite-shaped dispatch slots on `ubuntu-latest` | Patterns 1, Open Question 1 | If the owner means the *ordinary* `build` job specifically, only the free per-dispatch `build` observation qualifies, and 20 slots means 20 dispatches |
| A3 | 20/20 proof slots are required **per engine** (40 total) because D-02 says "diagnosis and 20/20 proof slots: SQLite + real Docker PG (dual)" | Open Question 3 | If SQLite-only proof suffices (163's D-10 precedent), the phase is materially cheaper |
| A4 | A PG leg for the *instance* seam is structurally possible | Open Question 3 | The instance test opens `new DatabaseSync(srv.dbPath)` directly; there is no PG variant of it, so "PG legs" must mean the restore-family tests that support `DB_URL` |
| A5 | The 165 driver should be a copy-and-reseal rather than an import of the 158 module | Pattern 3 | Importing drags 158-scoped paths, anchor `91f0fc8f`, and sealed evidence paths that Phase 165 must not touch |
| A6 | The `predicate` allowlist can be widened to the `:715`/`:756` predicates if evidence demands it | Code Examples | The 158 classifier rejects non-`D89_PREDICATE` bundles as `invalid`; a red at those sites would be discarded unless the 165 driver widens it |

## Open Questions (RESOLVED)

All five are resolved into the plan set — each one has a scheduled venue, not a leftover. Where a question genuinely needed the owner, it is bound to a named **blocking** checkpoint instead of being left open.

1. **What exactly counts as "representative CI load" for a proof slot?** — **RESOLVED by scheduling.** The whole-suite shape is the watch AND proof shape (dispatch-only `d89-proof.yml`, one job per slot), recorded on every row (`shape`, `venue`). The owner's confirmation of that shape is the FIRST task of 165-04 — a `checkpoint:decision` with `gate="blocking"` whose outcome is recorded as an `engine-scope-decision` row carrying `shapeConfirmation`; no slot is dispatched before that row exists.
   - What we know: both historical reds fired in the ordinary `build` job's `npm test` (full suite, 4-vCPU runner); every isolated/paired campaign produced 0/33 reds.
   - Residual: if the owner names a different shape at the checkpoint, the plan records it on the row and spends the budget on that shape instead — the decision is taken, not deferred.

2. **Does the export `claimRun` gate deserve a dedicated discriminator?** — **RESOLVED by decision: no new probe.** 165-03 Task 1 requires the H-A row to state whether the bundle actually carries the `restore_runs.error` column and the timeout-instant `backup_runs` row set; where those reads are absent the cell is `partially` at most, and the note must say so rather than upgrade an absent field into a confirmation. Adding a new capture probe would be a new experimental variable on a diagnosis instrument, which the sealed contract bars.
   - What we know: `runExport` returns `{ ok: false, code: 'backupRunInProgress' }` if another export is mid-stage in the same server process; a failure there reproduces the observed signature (`errors: []`, predicate never true).
   - What's unclear: whether two exports can overlap inside one fresh `DATA_DIR` server.

3. **How do the PG legs attach to a seam that is `DatabaseSync`-only?** — **RESOLVED at the 165-04 Task 1 blocking checkpoint** (`checkpoint:decision`, `gate="blocking"`): the owner confirms twenty sealed SQLite CI proof slots plus a Docker-PG contrast batch on the restore family (option A), twenty per engine with a contract amendment (option B), or SQLite-only with an explicit deferral (option C). The adopted default is A; the outcome is recorded as `engine-scope-decision` and every downstream row is read against it.
   - What we know: the instance test opens the SQLite file directly; the restore family's PG surface is gated on `POSTGRES_TEST_URL` (**and** `MINIO_TEST_URL` for the full-cycle e2e file).
   - Consequence in the plans: the PostgreSQL contrast venue is `test/pg-matrix.test.mjs` + `test/copy-sqlite-to-pg.test.mjs` under `POSTGRES_TEST_URL`, and `named` on a contrast row is read in the venue's own terms (`namedCases`), because the DatabaseSync-only instance case cannot exist in a PG venue.

4. **Should the 164 `flk06-diagnosis` job be gated by a dispatch input?** — **RESOLVED: untouched.** The proof matrix lives in its own workflow (`d89-proof.yml`, 165-02 Task 2); the 164 job's `if:` is sealed and is not edited, and its cost on the handful of watch dispatches is declared in the plan instead. No deviation row for the 164 job is needed.

5. **Local induced capture at exhaustion: is it even reachable?** — **RESOLVED by D-06: not planned.** Induced capture happens only at budget exhaustion with explicit owner authorization; the plan's exhaustion path records one `budget-exhausted` row (SC1 OPEN) and escalates BLOCKED (165-02 Task 3), and never re-extends the consumed 158 C4 induction in the background — the predeclared induced *fix* stays dormant until an owner authorizes it.

## Sources

### Primary (HIGH confidence — read verbatim this session)
- `test/restore-instance.test.mjs:421-557, 599-778` — `pollDb`, `forkProbeLeg`, `asReaderApi`, three 60 s sites, predicate strings, `setTimeout(tick, 40)`
- `test/restore-routes.test.mjs:383-457` — the sibling `pollDb`, `timeoutMs = 20000`, `withDb` per tick
- `test/helpers/server.mjs:46-150` — `startServer` env inheritance (NODE_OPTIONS propagation), `output()`, readiness gate, `DB_URL` selection
- `export/restore.js:2748-2874` — `restoreInstanceUnit`, snapshot-first, `runExport({kind:'instance'})`, `emitRestoreEvent(snapshotTag)`
- `export/backup.js:166-225, 383-425, 765-874` — `claimRun`, `withSnapshotReads` (`pragma wal_checkpoint(truncate)`, `vacuum into`), `runExport`
- `.github/workflows/ci.yml:1-198` — triggers, `build` job, `flk06-diagnosis` template
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:101-105, 459-466, 479-516, 1673-1725, 1327-1336` — classifier, constants, `qualify`, capacity floors
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-D89.md:15-117` — sealed watch/stop/induction/trigger contract and terminal record
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/158-HISTORICAL.md:15-58` — both reds, the degraded recurrence, the shim provenance
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md:60-83` — §D89-01 sealed contract + Amendment 1 (owner-gated PG)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/{163-DIAGNOSIS.md, diagnostics/reader-preload.mjs, 163-CONTEXT.md:32}` — gate/note format, preload role/redaction discipline, SQLite-only precedent
- `.planning/phases/164-flk-06-upload-completion-cleanup/164-03-PLAN.md` — CI-capture task shape, allowlist-deviation row, seal-and-audit task shape

### Secondary (MEDIUM confidence — tool-retrieved, quoted)
- `gh run view 47635835842 --repo jmaillot/Projects-Studio --json …, --log --job 146038681600` — job/step timing, the verbatim bundle, suite tallies, and the co-running files visible in the timeline
- Local probes this session: `node --version` = v24.21.0; `docker --version` = 29.9.3; `docker run postgres:17-alpine` → PostgreSQL 17.11 `pg_isready` accepting (created + removed); `gh` 2.104.0 authenticated; `df -h/-i /tmp` = tmpfs 7.5 G / 3.8 G free / 890 907 free inodes; `nproc` = 6; `git rev-parse 7a6eb2a4:test/restore-instance.test.mjs` = `git rev-parse HEAD:…` = `291e6ec2c83557487e2984177ea5ae0099a78dae`

### Tertiary (LOW confidence — training knowledge, verify before relying)
- GitHub-hosted `ubuntu-latest` hardware specifics (4 vCPU / 16 GB / ext4 root): standard public runner class, not measured from this repo's logs. Do not put this number in the diagnosis note without measuring it in the dispatched job (the point of the capacity step).

## Metadata

**Confidence breakdown:**
- Standard stack / tooling: **HIGH** — every component verified by command this session; zero new dependencies.
- Seam mechanics (what the predicate waits for, what the bundle carries, what the classifier grades): **HIGH** — read verbatim from `export/restore.js`, `export/backup.js`, `test/*`, and the frozen 158 driver.
- Causal mechanism: **LOW by design** — two campaigns, 60+ eligible greens, two reds, zero qualifying captures. The phase exists to settle this; the research deliberately stops at the discriminator table.
- Load-shape lead (full suite vs isolated/paired): **MEDIUM** — strongly implied by the red/negative distribution, not proven. It is a hypothesis the campaign is designed to test, and it is *actionable* either way (it dictates the venue, not the conclusion).
- CI cost/composition constraints (`workflow_dispatch` inclusivity, 164 job coupling): **HIGH** — read from `ci.yml` verbatim.

**Research date:** 2026-12-08
**Valid until:** ~2027-01-07 for the seam and CI facts (stable, sealed files); re-verify immediately if `test/restore-instance.test.mjs`, `export/backup.js` or `ci.yml` change — those three files carry every load-bearing claim here.