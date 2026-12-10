---
phase: 168-qualify-instrument-review-fixes
reviewed: 2026-12-10T11:24:12Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - scripts/qualify/gate.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/lane-runner.mjs
  - test/qualify-gate-tools.test.mjs
findings:
  critical: 1
  warning: 9
  info: 12
  total: 22
status: issues_found
---

# Phase 168: Code Review Report (round 2, incremental since `59e49f55`)

**Reviewed:** 2026-12-10T11:24:12Z
**Depth:** standard
**Files Reviewed:** 4
**Scope:** full current content of the four files, focused on the 12 fix commits
`86fcc3c5..ee156e71` that answered round 1 (`59e49f55` = the commit that wrote the previous
`168-REVIEW.md`). Every round-1 finding was re-verified against the current bytes; all
still-open Info findings are carried forward.
**Status:** issues_found

## Summary

All twelve in-scope fixes are present and do what they claim at the level they claim it.
I re-ran every round-1 reproduction: the sign-swapped allowance is now refused
(`gate.mjs:281-292`), the gate row carries `allGreen` + `commandExitCodes` before it is
persisted (`gate.mjs:610-627`, `441-464`), `pg-contrast` returns 1 for a red/timed-out
observed run (`pg-contrast.mjs:442-549`), the lane payload and rows carry
`timedOut`/`timeoutMs` (`lane-runner.mjs:360-376`, `838-843`, `962-965`), the two
`parseArgs` refuse a `--flag` as a value (`gate.mjs:158`, `lane-runner.mjs:171`),
`timedOut` is `ETIMEDOUT`-only in both bounded helpers (`gate.mjs:349`,
`pg-contrast.mjs:271`), the archived phase roots resolve (`gate.mjs:76-92`,
`lane-runner.mjs:72-85`, `pg-contrast.mjs:69`), and the flk-04 join key is hoisted
(`lane-runner.mjs:719`, `764`, `905`). The suite is green: `node --test
test/qualify-gate-tools.test.mjs` → **71 tests / 71 pass / 0 fail, wall 4.22 s**, and the
two test-side fixes measurably landed (the 2.5 s timer leak is gone).

What the round did **not** settle is where the fixes now write, and how far a few of them
actually reach:

1. **The CR-02 root fix points every write target into the archived milestone.** Read paths
   *should* resolve into `.planning/milestones/v3.24-phases/`; write paths now do too. A gate
   run truncates the eight committed `evidence/gate-raw/*.txt` files, rewrites the committed
   `167-GATE.md`, and appends to the committed `167-EVIDENCE-MANIFEST.jsonl`; lane runs
   append to the committed `proof-*.jsonl`. `--out` only redirects the raw dir — the manifest
   and the receipt are unreachable by any flag. The fix report's own incident note records
   this happening once already (tracked archive files overwritten, restored by
   `git checkout --`). This project preserves superseded evidence (`167-SEAL-superseded-*.json`);
   the instrument now destroys it in place. **CR-03.**
2. **Three fixes reach their named case but stop one step short.** The preflight refuses
   `--import`/`--require`/`-r` yet still accepts an ESM loader hook (WR-11); the allowance
   grammar accepts `[+-]<count>` but a count > 1 cannot cover that many equal deltas (WR-12);
   the lane payload records `timedOut` but no lane verdict consults it, and nothing downstream
   reads it (WR-13). Two more round-1 defects are half-addressed: WR-07's durable half
   (dangling `proof-intent`) and CR-02's throw→refusal conversion (residual throw sites).
3. **Ten of the twelve fixes ship with no regression case**, against a phase whose own test
   header states "one regression section per fix … so the fix→case mapping is auditable from
   the suite output alone" (WR-18).

Nine warnings, twelve info items (ten carried forward, two new) follow. `IN-06` from round 1
is **resolved** by the WR-06 fix (no fabricated `SIGKILL` fallback survives) and is not
re-listed.

## Critical Issues

### CR-03: The CR-02 root fix points the instruments' **write** targets into the archived milestone — committed evidence is truncated in place and cannot be redirected

**Files:** `scripts/qualify/gate.mjs:76-92` (`resolvePhaseDir`, `PHASE_DIR`, `EVIDENCE_DIR`, `MANIFEST_PATH`, `GATE_MD_PATH`, `RAW_DIR_DEFAULT`), write sites `:381`, `:387-388`, `:630`, `:639`; `scripts/qualify/lane-runner.mjs:72-85` (`PHASE_DIR`, `EVIDENCE_DIR`), `:89-93` (`LANE_DEFAULTS`), `:188-194` (`resolveLaneTargets`), `:412-416` (`appendRows`)

**Issue.** Round 1 (CR-02) asked for the phase roots to resolve against "the layout that
actually exists". The fix applies that resolution to *every* constant, including the ones the
instruments **write** to. Since `167-*` and `160-*` live under
`.planning/milestones/v3.24-phases/`, the instruments now write into a `git`-tracked archive:

* `runGateCommands` does `fs.mkdirSync(RAW_DIR_DEFAULT, {recursive:true})` then
  `fs.writeFileSync(stdoutPath, …)` / `writeFileSync(stderrPath, …)`
  (`gate.mjs:381-388`) — `writeFileSync` **truncates**. The eight files
  `…/167-…/evidence/gate-raw/{lint,formatCheck,build,test}-{stdout,stderr}.txt` are tracked
  and currently on disk; a re-run at a different candidate destroys the raw evidence recorded
  for the previous candidate.
* `fs.writeFileSync(GATE_MD_PATH, md)` (`:639`) **overwrites** the committed
  `…/167-…/167-GATE.md` receipt; `fs.appendFileSync(MANIFEST_PATH, …)` (`:630`) appends to
  the committed `167-EVIDENCE-MANIFEST.jsonl`.
* `runGateCommands`' `--out` override reaches only `rawDir` (`:577`); `MANIFEST_PATH` and
  `GATE_MD_PATH` are module constants with no flag. So an operator **cannot** run the gate
  without mutating the archive.
* `lane-runner` is the same class: `resolveLaneTargets` defaults `rowsAbs`/`outAbs` under the
  archived `EVIDENCE_DIR` (`:191-192`), so a default lane run appends to the committed
  `evidence/proof-{wal02,flk04,flk06}.jsonl` and writes raw logs under
  `evidence/proof/<lane>/…`.

This is not hypothetical. The fix report's own incident note
(`168-REVIEW-FIX.md:132`) states that a live CR-02 probe "briefly overwrote and then (during
cleanup) deleted **tracked** archived evidence files (`…/167-…/evidence/gate-raw/*`)".

```text
$ git ls-files .planning/milestones/v3.24-phases/167-*/evidence/gate-raw/ \
                .planning/milestones/v3.24-phases/167-*/167-GATE.md \
                .planning/milestones/v3.24-phases/167-*/evidence/167-EVIDENCE-MANIFEST.jsonl \
                .planning/milestones/v3.24-phases/167-*/evidence/proof-wal02.jsonl
…/evidence/gate-raw/build-stderr.txt      …  (eight tracked raw files)
…/167-GATE.md
…/evidence/167-EVIDENCE-MANIFEST.jsonl
…/evidence/proof-wal02.jsonl
```

The project's convention for superseded evidence is preservation, not overwrite
(`167-SEAL-superseded-06436207.json` … `-f2178433.json`, ten of them). A re-run must be
additive-per-candidate, not destructive-in-place.

**Fix.** Separate the **read** root from the **write** root, and make every write
redirectable:

```js
/* reads: the archived milestone is the source of truth for sealed references */
const SKIP_REFERENCE_PATH = path.join(resolvePhaseDir('160-…'), 'evidence', 'skip-reference', 'skip-multiset-33.txt');

/* writes: never into milestones/*; default to the calling phase, overridable */
const WRITE_ROOT = process.env.GSD_QUALIFY_EVIDENCE_ROOT
  ? path.resolve(process.env.GSD_QUALIFY_EVIDENCE_ROOT)
  : resolvePhaseDir('168-qualify-instrument-review-fixes');   // or require --evidence-root
const EVIDENCE_OUT = path.join(WRITE_ROOT, 'evidence');
```

and extend `--out` semantics so a caller can redirect **all** write targets
(`--out` → raw dir; add `--manifest <file>` / `--receipt <file>`, or derive both from a single
`--evidence-out <dir>`). At minimum, refuse (exit 2) when a write target resolves inside
`.planning/milestones/` unless an explicit `--allow-archive-write` is passed, and write raw
outputs under a per-candidate subdirectory (`gate-raw/<candidateSha>/…`) so a re-run never
truncates a prior candidate's evidence. Do the same for `lane-runner`'s
`rowsAbs`/`outAbs` defaults.

## Warnings

### WR-11: CR-01's preflight still accepts an ESM **loader** hook — the "uninstrumented" gate remains falsifiable with one env var

**File:** `scripts/qualify/gate.mjs:174-183` (regex at `:181`)

**Issue.** Round 1 (CR-01) was raised because `NODE_OPTIONS` is this repo's instrumentation
vehicle and preflight ignored it. The fix refuses `--import` / `--require` / `-r` only. Node
also honours a **custom module loader** in `NODE_OPTIONS`, which is the more powerful
instrumentation vehicle (it can rewrite, stub or wrap any imported module, including the
suite under measurement). Both spellings are accepted on the runtime this repo pins:

```text
$ node --version
v24.21.0
$ node --loader ./nonexistent.mjs -e 1        → ERR_MODULE_NOT_FOUND ./nonexistent.mjs
$ node --experimental-loader ./nonexistent.mjs -e 1 → ERR_MODULE_NOT_FOUND ./nonexistent.mjs
$ node --input-type=module -e "import('./scripts/qualify/gate.mjs').then(m=>console.log(
    m.preflightProblems({NODE_OPTIONS:'--loader ./instrument.mjs'}),
    m.preflightProblems({NODE_OPTIONS:'--experimental-loader ./instrument.mjs'})))"
[] []                                          # both instrumented shapes are accepted
```

(`--import`/`--require=…`/`-r ./x.js` are correctly refused; benign
`--max-old-space-size=4096` is correctly allowed.) Because `runBoundedCommand` passes no
`env`, the loader is inherited by all four gate children — so a sealed `gate` row can still
attest "uninstrumented" over a suite whose modules were loaded through an instrumenting
loader. Same consequence class as CR-01, narrower vehicle.

**Fix.** Extend the pattern to the loader family (and keep it in sync with a single
`INSTRUMENTATION_FLAGS` list shared with `scrubLaneEnv`):

```js
const PRELOAD_FLAGS = /(^|\s)(--import|--require|-r|--loader|--experimental-loader)(\s|=|$)/;
if (env.NODE_OPTIONS && PRELOAD_FLAGS.test(env.NODE_OPTIONS)) bad.push('NODE_OPTIONS');
```

### WR-12: The allowance grammar's `<count>` field is unusable for multiplicity > 1 — `+2 <name>` cannot cover two equal deltas, and `+0` padding is accepted

**File:** `scripts/qualify/gate.mjs:247-257` (`parseAllowance`), `:269-297` (`reconcileWithAllowance`, `coverDelta` at `:281-286`, sums at `:274-275`, padding guard at `:295`)

**Issue.** The file format is documented as `[+-]<count> <text>`, but `coverDelta` splices the
whole entry for a single delta, so an entry declaring a count of 2 covers only one of the two
deltas it counts for. The +/- sums then match, and the refusal names the wrong problem:

```text
$ node --input-type=module -e "import('./scripts/qualify/gate.mjs').then(m=>{
    console.log(JSON.stringify(m.reconcileWithAllowance({referenceNames:[],observedNames:['x','x'],allowanceText:'+2 x\n'})));
    console.log(JSON.stringify(m.reconcileWithAllowance({referenceNames:[],observedNames:['x','x'],allowanceText:'+1 x\n+1 x\n'})));})"
{"ok":false,…,"plusSum":2,"problems":["added skip is not named verbatim as a positive delta in the allowance: \"x\""]}
{"ok":true,…,"plusSum":2,"problems":[]}
```

`+2 x` is a faithful, verbatim, owner-ratified allowance for two equal skip names, and it is
refused with a message asserting the name is *not* named verbatim — the opposite of the truth.
Fail-closed, so no false green; but the checker cannot express what its own grammar declares,
and the diagnostic misstates the defect. Related, in the same helper: `+0 <text>` entries are
accepted as padding (`parseAllowance` admits `+0`), contradicting the header's "no delta line
may be padding beyond the observed diff":

```text
$ … reconcileWithAllowance({referenceNames:['a'],observedNames:['a'],allowanceText:'+0 padding\n'})
{"ok":true,…,"problems":[]}
```

**Fix.** Decrement the entry's remaining count instead of splicing it, and reject a zero
count:

```js
const coverDelta = (name, wantPositive) => {
  const e = entries.find(e => e.text === name && (wantPositive ? e.delta > 0 : e.delta < 0) && e.remaining > 0);
  if (!e) return false;
  e.remaining -= 1;
  return true;
};
// parseAllowance: entries.push({ delta, text: m[2], remaining: Math.abs(delta) });
// and: if (Number(m[1]) === 0) return { error: `allowance line declares a zero delta: "${t}"` };
```

### WR-13: The lane verdict never consults `timedOut` — a `timedOut:true` slot with exit 0 is counted green, and nothing downstream reads the field

**Files:** `scripts/qualify/lane-runner.mjs:360-376` (`killedByBound` latch, payload), `:838-843` (wal-02 row), `:859-867` (wal-02 problems), `:879-885` (flk-04 problems), `:988-995` (flk-06 problems)

**Issue.** Round 1 (WR-04) added `timedOut`/`timeoutMs` to the payload and to every lane row.
No verdict uses it: all three problem lists test `r.code !== 0` and `r.signal` only, and
`grep -n "timedOut" scripts/qualify/proof-gate.mjs scripts/qualify/audit-sc1.mjs` returns
nothing — so the field is decorative end to end.

That matters because the timer races the exit handler. If the child exits at the bound and
the timer phase runs before the pending `exit` callback, `child.kill('SIGKILL')` is a no-op on
an already-reaped child, `killedByBound` is already `true`, and the exit handler settles
`{ code: 0, signal: null, timedOut: true }`. That slot's row records `timedOut: true,
exitCode: 0` while the batch logs `slot N green` — the exact "a timeout must never be
indistinguishable from an ordinary exit" property the round was fixing, now failing in the
green direction. The gate side hardened precisely this shape (`gateExitCode` forces -1;
`gateAllGreen` requires `timedOut !== true`); the lane side applies the marker without the
rule.

**Fix.** Make the lane verdict timeout-authoritative, mirroring the gate:

```js
const slotExit = r => (r.timedOut === true ? -1 : (r.code ?? -1));   // one place
…
exitCode: slotExit(r),                                    // rows
…
r.timedOut === true ? `killed at the ${r.timeoutMs}ms slot bound` : null,   // problems[]
```

and record `exitCode: slotExit(r)` so a row can never say `timedOut: true, exitCode: 0`.

### WR-14: The "a consumed slot is never relaunched" guard is vacuous for flk-04 — a rerun truncates the raw TAP a prior row's `rawSha256` references

**File:** `scripts/qualify/lane-runner.mjs:736-743` (guard), `:312-316` (`executeSlot` opens `${label}-stdout.tap` with `'w'`), `:270` (flk-04 invocation sets no trace env)

**Issue.** The guard refuses a slot whose directory already holds `wal-trace.jsonl` or
`events-proof.jsonl`. flk-04's adapter returns `env: scrubLaneEnv(parentEnv)` and an argv with
no trace flags (`:269-270`), and `scrubLaneEnv` deletes every `GSD_WAL_TRACE*` /
`GSD_164_TRACE*` / `GSD_156_TRACE*` — so **neither** guard file is ever created for that lane.
The guard can never fire for flk-04 (nor for a wal-02/flk-06 slot that died before writing its
trace). A rerun of the same `cohort`/`slot` therefore proceeds, `executeSlot` re-opens
`attempt-stdout.tap` with `'w'` and truncates it, and the previous outcome row's
`rawPath`/`rawSha256` now point at different bytes. `proof-gate` catches that as "does not
re-match" at aggregate time, so the failure is loud — but only after the evidence was
destroyed and the slot re-executed, which is exactly what the guard exists to prevent.

**Fix.** Use the artifacts the lane actually produces, e.g. any pre-existing file in the slot
dir, independent of the track kind:

```js
const consumed = fs.existsSync(slotDir) && fs.readdirSync(slotDir).length > 0;
if (consumed) { console.error(`lane-runner: refusing slot ${slot} — ${slotDir} already holds artifacts (a consumed slot is never relaunched)`); return 1; }
```

### WR-15: CR-02's throw→refusal conversion is incomplete — five mid-run throw sites still escape `main` as unhandled rejections

**Files:** `scripts/qualify/lane-runner.mjs:439-447` (`readLastTraceRecord`), `:824` (call site, uncaught), `:551` (`await freePort()` outside the try), `:780-782` / `:943-945` / `:1011-1013` (`fileDigest` on product files), `:1116-1121` (`main`'s caller has no `.catch`)

**Issue.** CR-02's fix wrapped exactly two sites (`getCaseLock`, `buildSlotInvocation`). Every
other throw inside `runLane` still rejects `main`'s promise, and the CLI entry point swallows
nothing:

```js
main(process.argv.slice(2)).then(code => { process.exitCode = Number(code) || 0; });   // no .catch
```

Reachable paths, all inside a normal run:

* `readLastTraceRecord(traceFile, 1)` throws on an empty trace (`trace file is empty`), a
  record-count mismatch, and on `JSON.parse` of a partially written final line. The caller
  only checks `existsSync` (`:815`), so a trace the adapter opened and crashed on takes this
  branch on every run.
* `await freePort()` (`:551`) rejects on `listen` failure, before `runFlk06LoadLiveness`'s
  try block — the load row is never written and the batch dies with a stack trace.
* `fileDigest(...)` (`:780-782`, `:943-945`, `:1011-1013`) throws `ENOENT` if a product file
  is absent.

The documented contract is "0 green batch, 1 honest red/refusal, 2 usage problem"
(`lane-runner.mjs:1037-1039`). A rejected `main` happens to exit 1 under Node's default
unhandled-rejection handling, so the exit *code* looks right while the operator gets a stack
trace, no `lane-runner:`-prefixed reason, and — for the load path — no row.

**Fix.** One boundary catch, which is the contract the module already publishes:

```js
export async function main(argv) {
  try { return await mainInner(argv); }
  catch (err) { console.error(`lane-runner: refused — ${err?.message ?? err}`); return 1; }
}
```

### WR-16: `pg-contrast`'s `harnessEnv` scrubs only the WAL/DSN families — `NODE_OPTIONS` and the 164/156 trace variables leak into the contrast harness

**File:** `scripts/qualify/pg-contrast.mjs:232-239` (`harnessEnv`), `:290-299` (child env)

**Issue.** `harnessEnv` copies `process.env` and drops `POSTGRES_TEST_URL`, `DB_URL` and
`GSD_WAL_TRACE*` only. Everything else is inherited by the harness child — including
`NODE_OPTIONS` (the preload/loader vehicle CR-01 is about) and `GSD_164_TRACE*` /
`GSD_156_TRACE*`. So exporting the FLK preload in the shell that also runs the qualification
attaches it to `node --test test/wal-visibility-trace.test.mjs`; `GSD_164_TRACE_JSONL` would
even make that child write a trace artifact into a path chosen for a different lane. The WAL
contrast cell is timing-sensitive (`GSD_WAL_TRACE_HOLD_MS=0`, `tx` hold mode), so extra
instrumentation can perturb the measurement the row claims to record. `lane-runner.mjs`'s
`scrubLaneEnv` (`:201-215`) already implements the full scrub; the two instruments disagree
about what "clean environment" means in the same tree — the same asymmetry CR-01 fixed on the
gate.

**Fix.** Reuse the lane scrub instead of a third partial copy:

```js
// lane-runner.mjs already does exactly this and can export it
import { scrubLaneEnv } from './lane-runner.mjs';
const env = { ...scrubLaneEnv(), GSD_WAL_TRACE: '1', … };
```

### WR-17: WR-07's fix is disclosure-only — the trace-missing branch still leaves a dangling `proof-intent` row and no durable reference to the retained raw TAP

**File:** `scripts/qualify/lane-runner.mjs:777-802` (intent row appended), `:813-823` (wal-02 honest stop), `:921-930` (flk-06 honest stop)

**Issue.** Round 1 (WR-07) reported two halves: (a) the honest-stop message swallowed
`spawnError` and the raw TAP path, (b) the slot left an intent row with no outcome row, so the
ledger's stated invariant ("the raw outcome row is retained") was broken. The round-2 fix
lands (a) only; the fix report says so explicitly (`168-REVIEW-FIX.md:94-99`, "reviewer's 'at
minimum' variant — honest disclosure; no new row shape").

(b) still stands. For flk-06 the ledger receives `kind:'proof-intent', slotConsumed:false`
followed by nothing; the only pointer to the retained `attempt-stdout.tap` is a line on
stderr, which is not an artifact. `grep` of the rows file after such a stop shows an intent
with no partner — precisely the dangling state `proof-gate`'s ledger-separation bar exists to
detect, and the raw bytes that would let an operator reconstruct it are unreferenced.

**Fix.** Keep the pinned `proof-outcome` shape but let the trace-derived fields be honest
empties, which is already a red row for `proof-gate` (missing stages):

```js
if (!fs.existsSync(traceFile)) {
  const row = { kind:'proof-outcome', attemptId, slot, attempt:1, boundary:'FLK-06',
    wall:r.startedWall, selector:FLK06_SELECTOR, stage:'167-requal-proof', slotConsumed:true,
    cohort:usedCohort, candidateSha, exitCode:r.code, signal:r.signal ?? null,
    timedOut:r.timedOut === true, timeoutMs:r.timeoutMs ?? null, durationMs:r.durationMs,
    tap:{ tests:tap.tests, pass:tap.pass, fail:tap.fail, skipped:tap.skipped ?? 0, cancelled:tap.cancelled ?? 0 },
    rawPath, rawSha256:rawSha, stdoutSha256:rawSha, stderrSha256:stderrSha,
    instrumented:true, seamStages:[], missingStages:[...FLK06_NEED_STAGES],
    droppedObserverRows:null, fixContractOrderHolds:false, attest, spawnError:r.spawnError ?? null,
    note:'trace never written — seam unobservable' };
  if (appendRedacted(rowsAbs, row) === 1) return 1;
  console.error(`lane-runner: honest stop at slot ${slot} — the preload trace was never written …`);
  return 1;
}
```

At the very least, add `spawnError`/`rawPath` to the intent row so the raw artifact is
reachable from the durable ledger.

### WR-18: Ten of the twelve fixes ship with no regression case, against the phase's own fix→case convention

**File:** `test/qualify-gate-tools.test.mjs` (whole file)

**Issue.** The file header states the convention: "one regression section per fix … each test
named `REVIEW-0x: …` so the fix→case mapping is auditable from the suite output alone"
(`:11-15`). The `REVIEW-0x` sections map round-1 findings; the twelve round-2 fixes have
cases only for WR-09 and WR-10 (which *are* test fixes). Repo-wide grep:

```text
preflightProblems : 0 hits in test/          # CR-01
NODE_OPTIONS      : 0 hits in test/          # CR-01
resolvePhaseDir   : 0 hits in test/          # CR-02
commandExitCodes  : 0 hits in test/          # WR-02 (row shape)
allObservedClean  : 0 hits in test/          # WR-03 (exit 1 on red)
sessionId         : 0 assertions in test/    # WR-08 (join key)
"requires a value": only the audit-sc1 case  # WR-05 (gate/lane parseArgs)
```

No case asserts that a `+1`/`-1` swap is refused (WR-01 — the WR-02 hardening case covers
comment/multiplicity/near-miss text, not sign), that an externally SIGKILLed harness is
`timedOut:false` (WR-06's new rule), or that a lane row carries `signal`/`timedOut`/`timeoutMs`
(WR-04). Every one of these is an exported helper or a CLI surface that the suite already
drives elsewhere, so the missing cases are cheap; without them a revert of any of the ten
re-opens the defect silently — which is exactly how round 1 happened.

**Fix.** Add one negative case per fix, following the file's own `REVIEW-0x` naming (use
`FIX-168-…` ids to avoid colliding with the round-1 ids), e.g.:
`preflightProblems({NODE_OPTIONS:'--import x.mjs'})` → `['NODE_OPTIONS']`;
`reconcileWithAllowance` sign-swap → `ok:false`;
`gateAllGreen([{exitCode:1,timedOut:false}])` → `false` **and** a `buildGateRow` assertion on
`allGreen`/`commandExitCodes`;
`executeSlot` with a 250 ms bound → `timedOut:true` (already probed in the fix report, not in
the suite);
`laneMain(['--cohort','--mode',…])` → exit 2 with `--cohort requires a value`.

### WR-19: The `parseArgs` hardening is incomplete for the short `-h` flag — `--allowance -h` / `--cohort -h` still consumes a flag as data

**Files:** `scripts/qualify/gate.mjs:145-165` (BOOL_FLAGS `['--run','--help','-h']`, value check at `:158`), `scripts/qualify/lane-runner.mjs:157-178` (`:171`)

**Issue.** Both parsers now refuse a value beginning with `--`, so the round-1 repros are
fixed. The `-h` token is a known flag in the same parsers, but a single dash does not match
`startsWith('--')`, so it is swallowed as data:

```text
$ node --input-type=module -e "import('./scripts/qualify/gate.mjs').then(m=>m.main(['--allowance','-h','--run','--candidate','a'.repeat(40)]))"
gate: the allowance file is absent: -h
gate exit = 1                     # should be: gate: --allowance requires a value (exit 2)
```

The operator is told a file named `-h` is missing; the real mistake (`--allowance -h`, e.g. a
transposed help flag) is invisible. Same class as the ratified D-06/T-168-13 rule, and the
same shape in `lane-runner` (`--cohort -h` sets the cohort label to `-h` and the batch runs
with the wrong cohort slug, which is durable evidence corruption rather than a usage error).

**Fix.** Refuse any token already known as a flag, not just `--`-prefixed ones:

```js
if (v === undefined || v.startsWith('--') || BOOL_FLAGS.includes(v)) return { error: `${arg} requires a value` };
```

## Info

### IN-01: `runHarness` still returns two fields no caller reads

**File:** `scripts/qualify/pg-contrast.mjs:321-330`

`exitCode` (`:322`) and `timeoutMs` (`:326`) are computed and returned; both call sites pass
`status`/`timedOut` and let `contrastRunFields` recompute them. Carried from round 1
(disposal IN-07 round-2 numbering) — still dead.

### IN-02: `runBoundedNode` still omits `maxBuffer` (1 MiB default)

**File:** `scripts/qualify/pg-contrast.mjs:255-264`

The gate helper bounds stdout at 64 MiB (`gate.mjs:338`); the harness helper does not, so a
verbose TAP run truncates the stdio artifact at 1 MiB (`ENOBUFS`). Carried from round 1. Folding
both normalizations into one shared helper also closes IN-01.

### IN-03: `GATE_CMD_TIMEOUT_MS`'s contract comment still says "SIGTERMed"

**File:** `scripts/qualify/gate.mjs:104-110`

"A child still running at this bound is **SIGTERMed** by spawnSync" — thirteen lines above
`killSignal = 'SIGKILL'` (`:339`) and the SIGKILL-aware hygiene rendering. Carried from round 1
(disposal IN-09). The doc and the shipped default disagree; the doc is the one an auditor reads.

### IN-04: `err` still shadows the stderr descriptor inside `executeSlot`

**File:** `scripts/qualify/lane-runner.mjs:327` (`const err = fs.openSync(stderrFile, 'w')`) vs `:378` (`child.once('error', err => …)`)

No live bug (the handler never touches the fd); a future edit inside that handler would.
Carried from round 1 (disposal IN-12). Rename the parameter to `spawnErr`.

### IN-05: `gateAllGreen([])` is still `true`

**File:** `scripts/qualify/gate.mjs:368-370`

```text
$ node --input-type=module -e "import('./scripts/qualify/gate.mjs').then(m=>console.log(m.gateAllGreen([])))"
true
```

Unreachable from `main` (fixed four-command list), but it is an exported helper and the vacuous
case is untested. Carried from round 1 (disposal IN-13). Add `results.length > 0 &&`.

### IN-06 — **resolved** by the round-2 WR-06 fix

`commandHygiene` and `contrastRunFields` no longer fabricate a `SIGKILL` when no signal was
observed (`gate.mjs:415-424`, `pg-contrast.mjs:365-376`; verified live). Not re-listed.
Numbering is preserved so the disposition ledger keeps its history.

### IN-07: An unreachable branch remains in the reconciliation

**File:** `scripts/qualify/gate.mjs:295`

`if (parsed.entries.length === 0 && (added.length > 0 || removed.length > 0))` can never add a
problem: with no entries, `coverDelta` has already reported every delta name. Carried from
round 1. Dead code in a checker whose value is a short auditable rule set.

### IN-08: `buildGateRow` still stores the same digest under two keys

**File:** `scripts/qualify/gate.mjs:456` (`digest,`) and `:459` (`skipMultisetDigest: digest`)

Harmless, but a consumer cannot tell which is canonical. Carried from round 1; keep
`skipMultisetDigest`, drop `digest`, or document the alias.

### IN-09: `sqliteVersion()` still spawns without a bound

**Files:** `scripts/qualify/gate.mjs:427-434`; `scripts/qualify/lane-runner.mjs:686-693`

`spawnSync(process.execPath, ['-p', …])` has no `timeout`, so a wedged child blocks row
construction indefinitely — the one spawn in either file the D-04 policy does not cover.
Carried from round 1. Add `{ timeout: 5000 }` and fall back to `'unknown'` on `timedOut`.
(The probe itself works on this runtime: `3.53.4`.)

### IN-10: The load-liveness probe still leaks its temp data dir and does not await the SIGKILL

**File:** `scripts/qualify/lane-runner.mjs:550` (`mkdtempSync`), `:627-633` (kill without a final await)

No `rmSync` anywhere in the module, so every flk-06 batch leaves a data dir with the workspace,
upload dir and sqlite DB behind. After the final `child.kill('SIGKILL')` (`:631`) the function
returns without awaiting `exited`, so the row can be written while the child is still alive.
Carried from round 1.

### IN-11: Test names and messages still say SIGTERM while asserting SIGKILL

**File:** `test/qualify-gate-tools.test.mjs:1267`, `:1300`

`'…is bounded at the slot timeout and records SIGTERM honestly'` and `'a SIGTERM outcome is
marked timedOut'` misdescribe their assertions (SIGKILL since 168-05). Carried from round 1
(disposal IN-14). The gate case name at `:1207` is plan-pinned and may stay.

### IN-12: The redaction audit's summary line names a directory that does not exist

**File:** `scripts/qualify/pg-contrast.mjs:574`, `:598`

With no `--out`, `defaultAuditDir()` correctly resolves the archived tree, but the printed
summary still uses the legacy display glob:

```text
$ node scripts/qualify/pg-contrast.mjs --audit-redaction
… 390 file(s) scanned under .planning/phases/167-*/evidence/ — 717 hit(s)
```

`ls .planning/phases/` holds only `168-…`, so the receipt names a path that is not the one
scanned. Print the resolved target (`target`) as well as (or instead of) the legacy glob —
this instrument's product is a traceable receipt.

### IN-13: `--slot-start` is validated alone, so `slotStart + slots - 1` can exceed the 20-slot cap

**File:** `scripts/qualify/lane-runner.mjs:1076-1090` (validation), `:736` (loop)

`--slots` is bounded `1..PROOF_CAP` and `--slot-start` is bounded `>= 1`, but their sum is not:
`--slot-start 10 --slots 20` runs slots 10..29 and writes outcome rows for slots 21..29, which
the proof budget never allowed. `proof-gate` refuses them at aggregate time (slot outside
1..20), so it fails closed — after nine slots of real execution were spent on slots that can
never count. Add `if (slotStart + slots - 1 > PROOF_CAP) return 2;`.

## Fix verification (round-1 findings, re-verified against the current bytes)

| Round-1 finding | Where the fix lives | Verdict |
| --- | --- | --- |
| CR-01 NODE_OPTIONS / GSD_156_TRACE blind | `gate.mjs:117`, `:174-183` | **Landed** for `--import`/`--require`/`-r` + `GSD_156_TRACE` (probed). Residual loader vector → WR-11 |
| CR-02 pre-archive roots + uncaught throws | `gate.mjs:76-92`; `lane-runner.mjs:72-85`, `:704-712`, `:748-754`; `pg-contrast.mjs:69`, `:555-565` | **Landed** (probed: `getCaseLock()` resolves, flk-06 preload path resolves, audit default dir resolves, gate passes the skip-reference check). New write-target consequence → **CR-03**; residual throws → WR-15 |
| WR-01 sign-blind reconciliation | `gate.mjs:281-292` | **Landed** (swap refused, correct signs pass) |
| WR-02 row cannot express the aggregate verdict | `gate.mjs:441-464`, `:606-627` | **Landed** (`allGreen` + `commandExitCodes` computed before persist) |
| WR-03 `pg-contrast` exits 0 on red/timeout | `pg-contrast.mjs:442`, `:497-499`, `:548-549` | **Landed** |
| WR-04 lane drops signal/timeout | `lane-runner.mjs:360-376`, `:838-843`, `:899`, `:962-965` | **Landed** (payload + all three rows). Verdict never consults it → WR-13 |
| WR-05 flag consumed as value | `gate.mjs:158`; `lane-runner.mjs:171` | **Landed** for `--`-prefixed tokens; `-h` residual → WR-19 |
| WR-06 `timedOut` inferred from SIGKILL | `gate.mjs:349`; `pg-contrast.mjs:271`, `:365-376` | **Landed** (ETIMEDOUT-only; external kill keeps the verdict red and is named as *not* a bound; no fabricated signal) |
| WR-07 dangling intent / swallowed `spawnError` | `lane-runner.mjs:813-823`, `:921-930` | **Partial** (documented): disclosure landed, durable half open → WR-17 |
| WR-08 orphan `sessionId` | `lane-runner.mjs:719`, `:733`, `:764`, `:905` | **Landed** (one hoisted value on session/intent/outcome) |
| WR-09 leaked 2.5 s timer | `test…:1606-1618` | **Landed** (measured: suite wall 5.09 s → 4.22 s; case settles in ~2 ms) |
| WR-10 200 ms startup race | `test…:1465-1473`, `:1548-1554` | **Landed** (1000 ms bound + `setInterval` keepalive) |

## Verification performed

| Check | Result |
| --- | --- |
| `node --test test/qualify-gate-tools.test.mjs` | 71 tests / 71 pass / 0 fail, exit 0, wall 4.22 s |
| `preflightProblems({NODE_OPTIONS:'--import …'})` / `{GSD_156_TRACE:'1'}` | `['NODE_OPTIONS']` / `['GSD_156_TRACE']` — landed |
| `preflightProblems({NODE_OPTIONS:'--loader ./x.mjs'})` / `'--experimental-loader …'` | `[]` / `[]` — WR-11 |
| `node --loader ./nonexistent.mjs -e 1` on v24.21.0 | loader honoured (ERR_MODULE_NOT_FOUND from the loader) — WR-11 premise |
| `reconcileWithAllowance` sign swap / correct signs | `ok:false` (two sign problems) / `ok:true` — WR-01 landed |
| `reconcileWithAllowance` `+2 x` for two added `x` | `ok:false`, message "not named verbatim" — WR-12 |
| `reconcileWithAllowance` `+0 padding` (no delta) | `ok:true` — WR-12 (padding) |
| `gateAllGreen([])` | `true` — IN-05 |
| `commandHygiene` timed-out, no signal | `exit -1 (killed at the 900000ms timeout bound)` — IN-06 resolved |
| `contrastRunFields({status:null,signal:'SIGKILL',timedOut:false})` | `exitCode:-1`, `timedOut:false`, reason "external signal, not a bound timeout" — WR-06 landed |
| `getCaseLock()` / flk-06 `buildSlotInvocation` / `pg-contrast --audit-redaction` | archived 163 module, archived 164 preload, 390 files scanned — CR-02 landed |
| `gate.main(['--allowance','-h','--run',…])` | `exit 1`, "the allowance file is absent: -h" — WR-19 |
| `sha256sum` of the sealed skip reference vs `multisetDigest(referenceNames)` | `d5dc5eee…deda7` both — the byte-identical claim holds |
| `git ls-files .planning/milestones/v3.24-phases/167-*/{evidence/gate-raw,167-GATE.md,evidence/proof-*.jsonl}` | all tracked — CR-03 premise |
| `grep -n timedOut scripts/qualify/{proof-gate,audit-sc1}.mjs` | no hits — WR-13 |
| `grep` of `test/` for `preflightProblems`, `resolvePhaseDir`, `commandExitCodes`, `allObservedClean`, sign assertions | no hits — WR-18 |

No source file was modified by this review; the only artifact written is this report.

---

_Reviewed: 2026-12-10T11:24:12Z_
_Reviewer: gsd-code-reviewer (standard, wave-scoped since `59e49f55`)_
_Depth: standard_