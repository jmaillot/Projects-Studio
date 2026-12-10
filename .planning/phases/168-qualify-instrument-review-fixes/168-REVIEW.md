---
phase: 168-qualify-instrument-review-fixes
reviewed: 2026-12-10T10:51:56Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - scripts/qualify/gate.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/lane-runner.mjs
  - test/qualify-gate-tools.test.mjs
findings:
  critical: 2
  warning: 10
  info: 11
  total: 23
status: issues_found
---

# Phase 168: Code Review Report (wave 168-05, incremental)

**Reviewed:** 2026-12-10T10:51:56Z
**Depth:** standard
**Files Reviewed:** 4
**Scope:** full current content of the four files, focused on the changes since `a27f072`
(`15582688`, `b9d2d3ec`, `7e429cd2` — the 168-05 gap closure)
**Status:** issues_found

## Summary

The four 168-05 fixes do land the defects they name, and they land them correctly:
`gateExitCode`/`gateAllGreen` make a timeout authoritative over the child's own
status (`gate.mjs:333-340`, wired at `:362` and `:599`); `runHarness` now returns
`timedOut` and both `kind:'contrast'` sites forward it (`pg-contrast.mjs:439`,
`:483`); `executeSlot` settles an error-shaped payload on a spawn failure behind a
single-settle latch and an idempotent `closeHandles` (`lane-runner.mjs:330-379`);
and the `killSignal: 'SIGKILL'` default is a test seam only — no flag or env
surface. I verified each of those live (a SIGTERM-catching child yields
`{status: 0, timedOut: true}` → `exitCode -1`, `allGreen false`), and the suite is
green: `node --test test/qualify-gate-tools.test.mjs` → **71 tests / 71 pass / 0 fail**.

What the wave did **not** do is verify the surrounding contract that these helpers
serve, and that is where the defects are:

1. **The ordinary gate can claim "uninstrumented" while instrumented.** Preflight
   (`gate.mjs:105-106`) enumerates MINIO_/VSFTPD_/SAMBATEST_/GSD_WAL_TRACE*/
   GSD_164_TRACE* plus DB_URL/POSTGRES_TEST_URL, and the gate's children inherit
   `process.env` untouched (`runBoundedCommand` passes no `env`). `NODE_OPTIONS` —
   the repo's own FLK instrumentation vehicle (`lane-runner.mjs:264` sets
   `--import .../upload-preload.mjs`, and `scrubLaneEnv` deletes it precisely
   because of that) — is not checked. Proven: `preflightProblems({NODE_OPTIONS:
   '--import .../upload-preload.mjs'})` → `[]`. Same for `GSD_156_TRACE`, which
   `scrubLaneEnv` also scrubs (`lane-runner.mjs:196`).
2. **Two of the three lanes and the gate itself cannot run against the current
   tree.** `lane-runner.mjs` and `gate.mjs` hardcode `.planning/phases/160-167/...`
   roots that the v3.24 archive moved to `.planning/milestones/v3.24-phases/`
   (only `168-*` remains under `.planning/phases/`). The flk-04 lane dies on
   `ERR_MODULE_NOT_FOUND`, the flk-06 lane on a thrown "preload vehicle is
   missing", and both escape `main` as unhandled rejections — a stack trace, not
   the documented exit-1 honest refusal. The gate refuses at
   "the sealed skip reference is missing". The green suite exercises none of this.

Two more honesty gaps sit in the same family the wave was fixing: the gate's
durable row cannot express its aggregate verdict (a lint-red/test-green run writes
a green-looking row), and `pg-contrast` still exits 0 for a red or timed-out
observed run. Ten warnings and eleven info items follow, several of which carry
forward findings already logged in `168-REVIEW-DISPOSITION.md` round 2 — they are
re-listed here because this report is the per-phase artifact and must be
self-contained, and because each was re-verified against the current bytes.

## Critical Issues

### CR-01: Gate preflight is blind to `NODE_OPTIONS` (and `GSD_156_TRACE`) — the "uninstrumented" gate can run instrumented

**File:** `scripts/qualify/gate.mjs:105-106` (`PREFLIGHT_PREFIXES` / `PREFLIGHT_NAMES`), `:154-160` (`preflightProblems`), `:312` (spawn inherits `process.env`)

**Issue.** The module header states the refusal contract verbatim: "refuse to run
unless every optional-backend opt-in … and every WAL/FLK instrumentation variable
(`GSD_WAL_TRACE*`, `GSD_164_TRACE*`) is UNSET. The ordinary gate is uninstrumented
by definition; an instrumented environment can never attest anything."
That contract is not enforced for `NODE_OPTIONS`, which is *this repository's*
instrumentation vehicle: `lane-runner.mjs:264` attaches 164's preload with
`env.NODE_OPTIONS = \`--import ${PRELOAD_PATH}\`` and `scrubLaneEnv`
(`lane-runner.mjs:197`) deletes ambient `NODE_OPTIONS` for exactly that reason.
`preflightProblems` only enumerates a prefix list, so an exported
`NODE_OPTIONS=--import .planning/.../164-.../upload-preload.mjs` — or any
`--require` hook — passes preflight and is inherited by all four `npm` children
(`runBoundedCommand` passes no `env`, so spawnSync inherits the parent env).

`GSD_156_TRACE*` has the same problem: `scrubLaneEnv` treats it as an
instrumentation variable (`lane-runner.mjs:196`), the gate's preflight does not,
so the gate and the lane runner disagree about what "instrumented" means in the
same tree.

**Reproduction (shipped code, no gate run):**

```text
$ node -e "import('./scripts/qualify/gate.mjs').then(m=>console.log(m.preflightProblems({NODE_OPTIONS:'--import /repo/.planning/phases/164-x/diagnostics/upload-preload.mjs', GSD_156_TRACE:'1'})))"
[]                     # both instrumented shapes are accepted
```

Consequence: a sealed `gate` row can attest "freeze / preflight clean, every
opt-in unset" while the test suite it measured was preloaded. The verdict is then
not the ordinary gate's — the single claim the receipt exists to make.

**Fix.** Refuse the preload vectors, and keep the list in sync with
`scrubLaneEnv`'s instrumentation set:

```js
const PREFLIGHT_PREFIXES = [/^MINIO_/, /^VSFTPD_/, /^SAMBATEST_/, /^GSD_WAL_TRACE/, /^GSD_164_TRACE/, /^GSD_156_TRACE/];
const PREFLIGHT_NAMES = ['DB_URL', 'POSTGRES_TEST_URL'];

export function preflightProblems(env = process.env) {
  const bad = [];
  for (const key of Object.keys(env)) {
    if (PREFLIGHT_PREFIXES.some(re => re.test(key)) || PREFLIGHT_NAMES.includes(key)) bad.push(key);
  }
  /* NODE_OPTIONS can attach a preload hook (164's FLK vehicle is exactly this) —
     an ordinary gate cannot attest anything under it. */
  if (env.NODE_OPTIONS && /(^|\s)(--import|-r|--require)(\s|=)/.test(env.NODE_OPTIONS)) bad.push('NODE_OPTIONS');
  return bad.sort();
}
```

### CR-02: Pre-archive `.planning/phases/...` roots — two lanes and the gate cannot run, and the failure is an uncaught throw instead of an honest refusal

**Files:** `scripts/qualify/lane-runner.mjs:66-74` (`PHASE_DIR`, `EVIDENCE_DIR`, `SEAL_PATH`, `PRELOAD_PATH`, `CAPTURE_LOCK_PATH`), `:78-82` (`LANE_DEFAULTS`), `:205-213` (`getCaseLock`); `scripts/qualify/gate.mjs:69-83` (`PHASE_DIR` … `SKIP_REFERENCE_PATH`), `:532-535`; `scripts/qualify/pg-contrast.mjs:64` (`DEFAULT_AUDIT_GLOB`)

**Issue.** Only `168-qualify-instrument-review-fixes` remains under
`.planning/phases/`; phases 160–167 live under `.planning/milestones/v3.24-phases/`
(the archive at `ca9edfd3`). Every hardcoded root in these three files still
points at the pre-archive layout:

* `lane-runner.mjs` `CAPTURE_LOCK_PATH` → `.planning/phases/163-.../diagnostics/capture-lock.mjs` **absent**;
  `PRELOAD_PATH` → `.planning/phases/164-.../diagnostics/upload-preload.mjs` **absent**;
  `EVIDENCE_DIR`/`SEAL_PATH` → `.planning/phases/167-.../evidence` **absent**.
* `gate.mjs` `SKIP_REFERENCE_PATH` → `.planning/phases/160-.../skip-multiset-33.txt` **absent**
  (the file exists at `.planning/milestones/v3.24-phases/160-.../evidence/skip-reference/skip-multiset-33.txt`).
* `pg-contrast.mjs` `DEFAULT_AUDIT_GLOB = '.planning/phases/167-*/evidence'` matches nothing,
  so `--audit-redaction` without `--out` always refuses.

Because neither `runLane` nor `main` wraps its body, the lane failures escape as
unhandled rejections: the module's documented contract is "0 green batch, 1 honest
red/refusal, 2 usage problem", but the operator gets a stack trace and no row.

**Reproduction (shipped code, nothing written):**

```text
$ node -e "import('./scripts/qualify/lane-runner.mjs').then(async m=>{try{await m.main(['--lane','flk-04','--slots','1','--cohort','probe','--candidate','a'.repeat(40)])}catch(e){console.log('THREW',e.code,e.message.split('\n')[0])}})"
THREW ERR_MODULE_NOT_FOUND Cannot find module '.../.planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/capture-lock.mjs'

$ node -e "… main(['--lane','flk-06',…])"
THREW buildSlotInvocation: the 164 preload vehicle is missing (.../.planning/phases/164-…/upload-preload.mjs)

$ node -e "import('./scripts/qualify/gate.mjs').then(m=>m.main(['--run','--allowance','/tmp/a.txt','--candidate','a'.repeat(40)]))"
gate: the sealed skip reference is missing: .../.planning/phases/160-…/skip-multiset-33.txt
gate exit = 1
```

`wal-02` is not crash-prone but writes its default rows/raw dirs under the dead
`EVIDENCE_DIR`; `appendRows`/`executeSlot` `mkdirSync(…, {recursive:true})` will
silently **resurrect** `.planning/phases/167-…/evidence/…`, i.e. create a phantom
evidence tree beside the real archived one.

Round 1 logged the audit-sc1/retire subset of this family as IN-05/IN-06 and
168-03 defers the `PHASE_DIR` constants to Phase 170. This is raised at Critical
because the lane runner does not merely audit not-ok — it cannot execute two of
its three lanes at all, and it fails outside its own exit-code contract.

**Fix.** Resolve the phase root once, from the layout that actually exists, and
convert internal throw sites into the documented refusal:

```js
function resolvePhaseDir(slug) {
  const archived = path.join(REPO_ROOT, '.planning', 'milestones', 'v3.24-phases', slug);
  const legacy = path.join(REPO_ROOT, '.planning', 'phases', slug);
  return fs.existsSync(archived) ? archived : legacy;
}
const PHASE_DIR = resolvePhaseDir('167-integrated-qualification-ledger-closure');
```

and in `runLane`, wrap the pre-spawn setup so a missing prerequisite is an exit-1
refusal with a named reason (never an unhandled rejection):

```js
let invocation;
try {
  invocation = buildSlotInvocation(lane, slot, { cohort, mode, slotDir, caseLock });
} catch (err) {
  console.error(`lane-runner: refused slot ${slot} — ${err.message}`);
  return 1;
}
```

## Warnings

### WR-01: Skip reconciliation is sign-blind — a `+1`/`-1` pair covers deltas of the opposite direction

**File:** `scripts/qualify/gate.mjs:246-270` (`reconcileWithAllowance`, `coverDelta` at `:254-259`)

**Issue.** `coverDelta` matches on `e.text === name` only; it never checks that the
entry's sign agrees with the direction of the delta. The +/- **sums** are compared
to the observed counts, so a wholesale sign swap passes every check whenever the
added and removed counts happen to be equal.

**Reproduction (shipped code):**

```text
$ node -e "import('./scripts/qualify/gate.mjs').then(m=>console.log(JSON.stringify(m.reconcileWithAllowance({referenceNames:['a'],observedNames:['b'],allowanceText:'+1 a\n-1 b\n'}))))"
{"ok":true,"added":["b"],"removed":["a"],"plusSum":1,"minusSum":1,"problems":[]}
```

`b` was **added** and `a` was **removed**, yet the allowance says the opposite and
is accepted. The refusal contract ("EVERY delta (added or removed name…) must be
named verbatim; ANY unnamed delta is a refusal — the gate never stretches the
wording") is therefore only half-enforced: the ratification file can record a
delta direction that did not occur, and the `allowance` field in the gate row
(`added`/`removed` counts) will corroborate it.

**Fix.**

```js
const coverDelta = (name, wantPositive) => {
  const idx = entries.findIndex(e => e.text === name && (wantPositive ? e.delta > 0 : e.delta < 0));
  if (idx === -1) return false;
  entries.splice(idx, 1);
  return true;
};
for (const name of added) if (!coverDelta(name, true)) problems.push(…);
for (const name of removed) if (!coverDelta(name, false)) problems.push(…);
```

### WR-02: The durable `gate` row cannot express the aggregate verdict — a lint/format/build red writes a green-looking row

**File:** `scripts/qualify/gate.mjs:407-428` (`buildGateRow`), `:571-597` (row built, appended and rendered), `:599` (`allGreen` computed **after**)

**Issue.** `row.exitCode` is the **test** command's exit code (`testExitCode`,
`:419`) and `row.tests/pass/fail/skip` come from the test footer only. `allGreen`
is computed after the row has already been appended, and no field carries it. So a
run where `npm run lint`, `npm run format:check` or `npm run build` fails while
`npm test` is green appends a `gate` row that reads green in every top-level field
(`exitCode: 0`, `fail: 0`, `d06Attestation: 'EMPTY'`) and only differs inside the
free-text `hygiene` map. The process exit code is 1, but the ledger is the durable
artifact that 167-10 judges, and nothing in the repo parses `hygiene`
(`grep -rn hygiene --include=*.mjs scripts/` → only `retire.mjs`'s kind allowlist).

The rendered `167-GATE.md` *does* show all four exit codes, so the human receipt is
honest; the machine row is not.

**Fix.** Compute the verdict first, then persist it:

```js
const allGreen = gateAllGreen(results);
const row = buildGateRow({ …, allGreen, commandExitCodes: Object.fromEntries(results.map(r => [r.name, r.exitCode])) });
```

and add `allGreen: false` / `commandExitCodes` to the row in `buildGateRow`.

### WR-03: `pg-contrast` exits 0 for a red or timed-out observed run

**File:** `scripts/qualify/pg-contrast.mjs:459-500` (observed branch), `:520` (`return 0`)

**Issue.** `runBatch` returns 0 unconditionally once the declaration parses. An
observed run whose harness crashed (`exitCode 1`), or one killed at
`HARNESS_TIMEOUT_MS` (now honestly marked `timedOut:true, exitCode:-1` by MAJ-03's
fix), still exits 0. The summary row records `observed: 1, notExercisable: 0`, so
a wrapper that trusts the exit status cannot distinguish "one contrast cell proven"
from "one contrast cell timed out". This is the same false-comfort class the wave
removed from the row, left intact in the process status.

**Fix.** Return 1 when any observed row is not clean, after appending the summary
(the rows stay honest; only the exit code changes):

```js
const allObservedClean = observedRows.every(r => r.exitCode === 0 && r.timedOut !== true && !r.reason);
…
return allObservedClean ? 0 : 1;
```

### WR-04: `lane-runner` durably drops the slot signal and timeout — the MAJ-03 class, lane side

**File:** `scripts/qualify/lane-runner.mjs:297-380` (`executeSlot` payload), `:773-797` (wal-02 row), `:885-919` (flk-06 row)

**Issue.** `executeSlot`'s settled payload has `code` and `signal` but no
`timedOut`/`timeoutMs`, and the timer at `:341` is an unmarked
`setTimeout(() => child.kill('SIGKILL'), timeoutMs)`. The wal-02 outcome row
records `exitCode: r.code` with **no `signal` field at all**
(`lane-runner.mjs:783`), and the flk-06 row likewise records only `exitCode` and
`durationMs` (`:898`). A slot killed at `SLOT_TIMEOUT_MS` is therefore persisted as
`exitCode: null` with no explanation; only the stderr line names the signal. flk-04
is the only lane that keeps it (`exit: { code, signal, … }`, `:839`).

Given that the same wave added `timedOut`/`timeoutMs` to both other instruments
precisely so "a timeout must never be indistinguishable from an ordinary non-zero
exit", the lane runner is the remaining hole.

**Fix.** Thread the bound through `executeSlot` and record it additively:

```js
const timer = setTimeout(() => { killedByBound = true; child.kill('SIGKILL'); }, timeoutMs).unref();
…
settle({ …, timedOut: killedByBound, timeoutMs, signal: signal ?? null });
```

then add `signal: r.signal, timedOut: r.timedOut, timeoutMs: r.timeoutMs` to the
wal-02 and flk-06 outcome rows (additive keys do not disturb the pinned shapes).

### WR-05: `--flag` is still consumed as a value by `gate.mjs` and `lane-runner.mjs` `parseArgs`

**File:** `scripts/qualify/gate.mjs:133-150`, `scripts/qualify/lane-runner.mjs:146-163`

**Issue.** Both parsers accept the token after a value flag unconditionally:
`const v = argv[++i]; if (v === undefined) return { error: … }`. This is the exact
defect class phase 168 ratified as D-06/T-168-13 ("a flag is never data") and fixed
in `audit-sc1.mjs` (REVIEW-06) and already present in `pg-contrast.mjs:170-176`
(`if (!value || value.startsWith('--'))`). The hardening was not applied to two of
the phase's four instruments.

**Reproduction (shipped code, no child spawned — the parse error precedes it):**

```text
$ node -e "…gateMain(['--run','--allowance','--out','/tmp/x','--candidate','a'.repeat(40)])"
gate: unknown argument "/tmp/x"          # should say: --allowance requires a value

$ node -e "…laneMain(['--lane','wal-02','--slots','20','--cohort','--mode','seq','--candidate','a'.repeat(40)])"
lane-runner: unknown argument "seq"      # should say: --cohort requires a value
```

The operator is told the wrong token is at fault, and the actual mistake
(`--allowance --out` / `--cohort --mode`) is invisible.

**Fix.** Mirror `pg-contrast.mjs:170-176` in both parsers:

```js
const v = argv[++i];
if (v === undefined || v.startsWith('--')) return { error: `${arg} requires a value` };
```

### WR-06: `timedOut` is inferred from `signal === 'SIGKILL'`, so an externally killed child is reported as a bound timeout

**File:** `scripts/qualify/gate.mjs:319`, `scripts/qualify/pg-contrast.mjs:264`, `:356-358`

**Issue.** Both helpers OR in `r.signal === 'SIGKILL'`. Since SIGKILL is also what
the OOM killer, a container supervisor, or `spawnSync`'s own `ENOBUFS` abort send,
any such kill is recorded as `killed by SIGKILL after 900000ms / 240000ms timeout` —
naming a bound that was never reached. The authoritative marker is
`error.code === 'ETIMEDOUT'`, which the live probes already assert. The verdict
stays red (so this is not a false green), but the receipt states a cause that did
not happen, in a phase whose product is causal honesty. (Carried from
`168-REVIEW-DISPOSITION.md` MAJ-06; re-verified against the current bytes.)

**Fix.** Keep the signal checks as a *secondary* marker but distinguish the cause:

```js
const etimedout = r.error?.code === 'ETIMEDOUT';
timedOut: etimedout,
killedBy: r.signal ?? null,     // render "killed by SIGKILL (not a bound)" when !etimedout
```

### WR-07: A spawn failure on wal-02/flk-06 appends an intent row but no outcome row, and `spawnError` is never recorded

**File:** `scripts/qualify/lane-runner.mjs:354-379` (payload), `:761-766` and `:862-866` (trace-file guards), `:725-750` (intent rows)

**Issue.** MAJ-01's fix settles the promise with `spawnError` "so the caller writes
an honest red row instead of hanging", but for wal-02 and flk-06 the very next
check is `if (!fs.existsSync(traceFile)) { … return 1; }` — **before** any outcome
row is appended. A slot that dies before writing its trace (spawn failure,
immediate crash) therefore leaves a `proof-intent` row with no `proof-outcome`, and
the raw TAP that *does* exist (`r.stdoutFile`) is never referenced anywhere. Only
flk-04 appends its outcome row first (`:826-850`). `spawnError` itself is consumed
nowhere in the module; `runLane` reports `exit code null, not 0` and drops the
`ENOENT`. This breaks the module's stated invariant ("the raw outcome row is
retained") and leaves the ledger with a dangling intent. (Carried in part from
`168-REVIEW-DISPOSITION.md` IN-10; the missing-outcome half is new.)

**Fix.** Append an honest outcome row (or at minimum reference the raw TAP and the
`spawnError`) in the trace-file-missing branch, and include
`spawnError: r.spawnError ?? null` in the red message:

```js
if (!fs.existsSync(traceFile)) {
  console.error(`lane-runner: honest stop at slot ${slot} — the trace was never written (${traceFile})${r.spawnError ? `; spawn failed: ${r.spawnError}` : ''}`);
  return 1;
}
```

### WR-08: flk-04 intent/outcome rows reference a `sessionId` that no session row carries

**File:** `scripts/qualify/lane-runner.mjs:681` (session row) vs `:712` (intent row) and `:829` (outcome row)

**Issue.** The per-batch session row is written with
``sessionId = `167-flk04-${cohortSlug}-${Date.now()}` ``, while every intent and
outcome row in that same batch carries ``sessionId: `167-flk04-${cohortSlug}` ``.
The join key never matches: the session row is orphaned and the intent/outcome rows
point at a session that was never written. Nothing enforces this today (proof-gate
keys on lane/cohort/slot), so the defect is silent and permanent in the evidence.

**Fix.** Hoist one value per batch and use it everywhere:

```js
const sessionId = `167-flk04-${cohortSlug}-${Date.now()}`;   // already at :681
… sessionId,                                                  // at :712 and :829
```

### WR-09: Test — the spawn-failure case leaks a 2.5 s timer (dead `raceTimer`, live un-`unref`'d race)

**File:** `test/qualify-gate-tools.test.mjs:1595-1606`

**Issue.** `raceTimer` is created, `unref()`'d **and never used**, while the timer
that actually wins the race (`new Promise(resolve => setTimeout(() => resolve('TIMEOUT'), 2500))`)
is **not** unref'd. The case settles in ~6-9 ms but the process is held open for
the full 2.5 s, and the comment "the race timer is unref'd so it can never stall
the runner" describes the dead one.

**Measured on this tree:**

```text
node --test test/qualify-gate-tools.test.mjs                 → wall 5.09 s (duration_ms 5052)
node --test --test-force-exit test/qualify-gate-tools.test.mjs → wall 2.59 s (duration_ms 2555)
```

**Fix.** Drop `raceTimer` and unref the real one:

```js
raceTimer = setTimeout(() => 'TIMEOUT', 2500);
raceTimer.unref();
const r = await Promise.race([executeSlot({…}), new Promise(resolve => { const t = setTimeout(() => resolve('TIMEOUT'), 2500); t.unref(); })]);
```

### WR-10: Test — the CR-01 reproduction cases race node startup against a 200 ms bound (flake)

**File:** `test/qualify-gate-tools.test.mjs:1465-1471`, `:1544-1549`

**Issue.** Both cases spawn
`node -e 'process.on("SIGTERM", () => process.exit(0)); setInterval(…)'` with
`timeoutMs: 200` and then assert `status === 0`. That assertion only holds if the
child installed its handler before the kill lands; on a loaded runner the default
SIGTERM action wins, `status` is `null`, and the regression guard fails as a false
alarm — for the very defect it exists to guard. Boot here measured 30-40 ms, i.e.
~5x margin locally and little of it under parallel CI load.

**Fix.** Have the child announce readiness instead of racing a fixed bound — e.g.
write a marker file, or use a longer bound (1000 ms) with a `setInterval` keepalive,
so the assertion tests the verdict logic rather than node's cold-start time.

## Info

### IN-01: `runHarness` returns two fields no caller reads

**File:** `scripts/qualify/pg-contrast.mjs:314-323`

`exitCode` and `timeoutMs` are computed and returned; both call sites
(`:439`, `:483`) pass `status`/`timedOut` and let `contrastRunFields` recompute
both. Dead after the refactor (carried from disposal IN-07). Either drop them or
have `contrastRunFields` consume `exitCode`.

### IN-02: `runBoundedNode` still omits `maxBuffer` (1 MiB default)

**File:** `scripts/qualify/pg-contrast.mjs:248-257`

The gate helper bounds stdout at 64 MiB (`gate.mjs:308`); the harness helper does
not, so a verbose TAP run truncates the stdio artifact at 1 MiB (and `ENOBUFS`
then feeds the SIGKILL misclassification of WR-06). Carried from disposal IN-01 —
the two duplicated normalizations keep drifting; folding them into one shared
helper closes this item and IN-01 (the dead `runHarness` fields) together.

### IN-03: `GATE_CMD_TIMEOUT_MS`'s contract comment contradicts the shipped `killSignal`

**File:** `scripts/qualify/gate.mjs:95-101`

"A child still running at this bound is **SIGTERMed** by spawnSync" — twelve lines
above `killSignal = 'SIGKILL'` (`:309`) and `SIGKILL` hygiene rendering (`:389`).
Carried from disposal IN-09.

### IN-04: `err` shadows the stderr descriptor inside `executeSlot`

**File:** `scripts/qualify/lane-runner.mjs:312` (`const err = fs.openSync(…)`) vs `:354` (`child.once('error', err => …)`)

In a function whose subject *is* descriptors, the handler parameter reuses the
name of the fd that `closeHandles` closes over. No live bug (the handler never
touches the fd), but a future edit inside that handler would. Rename to
`spawnErr`. Carried from disposal IN-12.

### IN-05: `gateAllGreen([])` is `true`

**File:** `scripts/qualify/gate.mjs:338-340`

`[].every(…)` is `true`, so an empty result list is a green verdict. Unreachable
from `main` (fixed 4-command list), but it is an exported helper and the vacuous
case is untested. Carried from disposal IN-13; add `results.length > 0 &&`.

### IN-06: `commandHygiene` fabricates a signal when `signal` is null

**File:** `scripts/qualify/gate.mjs:389`; `scripts/qualify/pg-contrast.mjs:358`

`r.signal ?? 'SIGKILL'` (and the harness's `${signal ?? 'SIGKILL'}`) prints a
signal name even when the spawn reported none (possible on an ETIMEDOUT that
already exited). Carried from round-1 IN-02 — the value changed, the fabrication
did not: render `r.signal ?? 'signal unavailable'`.

### IN-07: An unreachable branch in the reconciliation

**File:** `scripts/qualify/gate.mjs:268`

`if (parsed.entries.length === 0 && (added.length > 0 || removed.length > 0))` can
never add a problem: with no entries `coverDelta` already reported every delta
name. Dead code in a checker whose whole value is a short, auditable rule set.

### IN-08: `buildGateRow` stores the same digest under two keys

**File:** `scripts/qualify/gate.mjs:420` and `:423`

`digest` and `skipMultisetDigest` are the same value (the multiset digest); the
row carries it twice. Harmless, but a consumer cannot tell which is canonical —
keep `skipMultisetDigest` and drop `digest`, or document that `digest` is the
multiset digest.

### IN-09: `sqliteVersion()` spawns without a bound

**File:** `scripts/qualify/gate.mjs:396-403`; `scripts/qualify/lane-runner.mjs:660-667`

`spawnSync(process.execPath, ['-p', …])` has no `timeout`, so a wedged child blocks
row construction indefinitely — the one spawn in either file that the D-04 policy
does not cover. Add `{ timeout: 5000 }` and fall back to `'unknown'` on
`timedOut`.

### IN-10: The load-liveness probe leaks its temp data dir and does not await the SIGKILL

**File:** `scripts/qualify/lane-runner.mjs:524`, `:601-607`

`fs.mkdtempSync(path.join(os.tmpdir(), 'projects-167-proof-load-'))` is never
removed (no `rmSync` anywhere in the module), so every flk-06 batch leaves a data
dir with the workspace, the upload dir and the sqlite DB behind. And after the
final `child.kill('SIGKILL')` the function returns without awaiting `exited`, so
the child can still be alive while the row is written.

### IN-11: Test names and messages still say SIGTERM while asserting SIGKILL

**File:** `test/qualify-gate-tools.test.mjs:1267`, `:1300`

`'…is bounded at the slot timeout and records SIGTERM honestly'` and
`'a SIGTERM outcome is marked timedOut'` now misdescribe their assertions (SIGKILL
since 168-05). The gate case name (`:1207`) is plan-pinned and may stay; these two
are free to be corrected. Carried from disposal IN-14.

---

## Verification performed

| Check | Result |
| --- | --- |
| `node --test test/qualify-gate-tools.test.mjs` | 71 tests / 71 pass / 0 fail, exit 0 |
| `node --test --test-force-exit …` | pass, 2.59 s vs 5.09 s — WR-09 measured |
| `preflightProblems({NODE_OPTIONS:'--import …upload-preload.mjs', GSD_156_TRACE:'1'})` | `[]` — CR-01 |
| `reconcileWithAllowance` with swapped signs | `ok: true` — WR-01 |
| `laneRunner.main(['--lane','flk-04', …])` / `['--lane','flk-06', …]` | both throw (ERR_MODULE_NOT_FOUND / missing preload) — CR-02 |
| `gate.main(['--run','--allowance',<file>,'--candidate',<40-hex>])` | exit 1, "the sealed skip reference is missing" — CR-02 |
| `gate.main(['--run','--allowance','--out','/tmp/x', …])` | exit 2, "unknown argument \"/tmp/x\"" — WR-05 |
| `ls .planning/phases/` | only `168-qualify-instrument-review-fixes` — CR-02 premise |

No source file was modified by this review; the only artifact written is this report.

---

_Reviewed: 2026-12-10T10:51:56Z_
_Reviewer: gsd-code-reviewer (standard, wave-scoped since a27f072)_
_Depth: standard_