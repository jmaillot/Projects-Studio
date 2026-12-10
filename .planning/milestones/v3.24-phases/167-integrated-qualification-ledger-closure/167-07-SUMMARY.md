---
phase: 167-integrated-qualification-ledger-closure
plan: 07
subsystem: qualify
tags: [lane-runner, gate, requalification, skip-multiset, d06-attestation, argv-array-spawn]
requires: ["167-05 qualify.mjs verb map (lane → lane-runner.mjs, gate → gate.mjs)", "163 capture-lock.mjs CASE_LOCK (read-only import)", "164 diagnostics/upload-preload.mjs (reused via NODE_OPTIONS, unmodified)", "160 sealed skip-multiset-33.txt reference", "167-DECISION-Q2.md (Route A ratified)"]
provides: ["scripts/qualify/lane-runner.mjs — pinned CLI for 167-11/12 slot execution", "scripts/qualify/gate.mjs — pinned CLI for 167-10 ordinary gate", "proof-wal02/flk04/flk06.jsonl row vocabularies + proof/<lane>/ raw dirs", "evidence/gate-raw/ retention convention"]
affects: ["167-10 (runs gate.mjs after the seal)", "167-11 (runs lane-runner flk-04/flk-06 20/20)", "167-12 (runs lane-runner wal-02 four cohorts)", "167-14 (consumes gate row refrozen figures)"]
tech-stack:
  added: []
  patterns: ["argv-array-only child spawns (no shell strings)", "fixed per-lane default table (hyphen-less row files, hyphenated raw dirs)", "sealed-method byte-equivalence for the skip multiset (JS re-implementation, digest proven equal)", "named-allowance multiset reconciliation (verbatim names, exact +/- sums)", "separate EMPTY-only-if-supported D-06 attestation"]
key-files:
  created: ["scripts/qualify/lane-runner.mjs", "scripts/qualify/gate.mjs", "test/qualify-runner.test.mjs"]
  modified: []
decisions:
  - "Q2 Route A honored: the FLK-06 adapter reuses 164's upload-preload.mjs vehicle via NODE_OPTIONS=--import with GSD_164_TRACE* — no sealed file is edited; preload semantics were re-proven before the adapter was finalized (selftest probed in 164's driver)"
  - "scrubLaneEnv removes ambient POSTGRES_TEST_URL unconditionally — the pg WAL lane reads GSD_WAL_TRACE_PG_URL from the environment ONLY (D-25), verified against test/wal-visibility-trace.test.mjs:114"
  - "shell-free argv invariant implemented as: no shell program, no -c flag, no backticks, no $(); the sealed CASE_LOCK's ';' is argv DATA in one --test-name-pattern element (163's own driver does the same)"
  - "D-06 attestation is the gate's own claim, EMPTY only when the observed run shows zero failure/cancel marks — the 159 attestation-empty check shape at gate scope (the disposition ledger transcribes it in 167-14)"
  - "exit-code contract: no --run → 2, missing --allowance flag → 2, absent allowance FILE → 1, preflight refusal → 1 (allowance-file check ordered before candidate resolution so the pinned exit 1 is reachable pre-seal)"
requirements-completed: [QUAL-01]
coverage:
  - "16/16 unit tests green (test/qualify-runner.test.mjs): pinned default table, slugging, env scrubbing, all three adapters, shell-free argv, real temp-file TAP parse (1-case green, 2-case selector violation), executeSlot argv-array semantics, main() exit-code contract"
  - "Task 2 verify chain green: LANE_RUNNER_OK, help greps, source greps (proof-wal02/flk04/flk06.jsonl, proof/wal-02, wal-trace.jsonl), LANE_MAIN_OK, eslint all three files"
  - "Task 3 verify chain green: GATE_HELP_OK, GATE_TOOL_OK, GATE_MAIN_OK, eslint all three files"
  - "sealed-method byte equivalence proven: multisetDigest(33-name reference) === d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7 (the 161 sealed digest); JS extraction === shell pipeline on samples"
  - "gate CLI exit paths probed: no-args 2, help 0, verb-token 0, no --run 2, missing allowance flag 2, absent file 1, preflight refusal 1"
  - "gate pure helpers smoke-tested: substitution allowance (-1/+2 named) accepted, unnamed delta refused, exact-match passes with empty allowance, D-06 EMPTY/NOT EMPTY, preflight families, row shape (refrozen/skipMultisetDigest/digest), 167-GATE.md render"
metrics:
  duration: 47m (13:24:01Z → 14:10:36Z)
  completed: 2026-12-09T14:10:36Z
status: complete
actuals:
  tokens: 97000
  tasks: 3
  commits: 4
  plan_head_before: 0df9024821f454bf38f78d679dbddc3bb0e8e104
  plan_head_after: 82c3ae76b6dc040c89d924dc1ecd92b9be5d2678
---

# Phase 167 Plan 07: Lane Runner + Ordinary Gate Tooling Summary

Three-lane slot runner (wal-02/flk-04/flk-06) with argv-array-only spawns and honest-stop batching, plus the ordinary-gate assertion tool that digests the skip multiset against the sealed 33-name reference, reconciles named deltas, and claims D-06 EMPTY separately — both with the pinned CLIs that 167-10/11/12 invoke after the seal.

## Deliverables

- **scripts/qualify/lane-runner.mjs** (742 lines): fixed per-lane default table (`proof-wal02.jsonl`/`proof/wal-02/`, `proof-flk04.jsonl`/`proof/flk-04/`, `proof-flk06.jsonl`/`proof/flk-06/` under the phase evidence dir), cohort slugging (`SQLite/WAL-SEQ` → `SQLite-WAL-SEQ`), lane-scoped env scrubbing, PURE `buildSlotInvocation` (wal-02 seq/pair + PG variant; flk-04 anchored `--test-name-pattern` from 163's imported CASE_LOCK with `--test-reporter=tap`; flk-06 selector `uploadTooLarge 413` + 164's preload via `NODE_OPTIONS` with `GSD_164_TRACE=1/GSD_164_TRACE_JSONL/GSD_164_SHAPE`), single-case TAP parser, `executeSlot` (argv arrays only, raw `<label>-stdout.tap`/`-stderr.log`, SIGKILL timer), runLane with one-session/intent/outcome rows per lane vocabulary, `countsToward: "167 requalification (D-13) slot N/20"`, attest digests, zero retries (a red fails the batch and the raw row is retained), `main(argv)` dropping the `lane` token, `--mode` required for wal-02 and refused elsewhere.
- **scripts/qualify/gate.mjs** (493 lines): preflight refusal on any `MINIO_/VSFTPD_/SAMBATEST_/GSD_WAL_TRACE*/GSD_164_TRACE*` opt-in or ambient `DB_URL`/`POSTGRES_TEST_URL`; the four FIXED commands (`npm run lint`, `npm run format:check`, `npm run build`, `npm test`) as separate child processes with raw outputs retained under `evidence/gate-raw/` plus sha256 digests; native spec footer parse (incl. `suites`); sealed-method skip multiset extraction; named-allowance reconciliation (every added/removed name verbatim, +/- sums equal the diff exactly, any unnamed delta refuses); D-06 attestation EMPTY as a separate claim (claimed only when supported); gate row = 161 key set + `skipMultisetDigest`/`allowance`/`refrozen:{tests,pass,skip}` appended to `evidence/167-EVIDENCE-MANIFEST.jsonl`; `167-GATE.md` rendered with attempt receipt, skip reconciliation, hygiene table and D-06 EMPTY section; pinned CLI `--run --allowance <file> [--candidate <sha>] [--out <dir>]`.
- **test/qualify-runner.test.mjs** (290 lines, 16 tests): temp-dir-only, no real slot launches; the only child processes are tiny `node -e` probes and `node --test` runs on 1-case/2-case temp files.

## Decisions Made

1. **Q2 Route A honored** — the FLK-06 adapter reuses 164's `upload-preload.mjs` through `NODE_OPTIONS=--import`; no sealed byte is touched (verified: no modification to any file under the 163/164 phase dirs in the plan diff).
2. **Ambient `POSTGRES_TEST_URL` scrubbed unconditionally** — the pg WAL lane reads `GSD_WAL_TRACE_PG_URL` from the environment ONLY (confirmed at `test/wal-visibility-trace.test.mjs:114,452`).
3. **Shell-free invariant shape** — the sealed CASE_LOCK contains `;` and escaped `(){}+`; those are argv DATA inside one `--test-name-pattern` element, never shell-interpreted (163's driver passes the same element). The invariant bans shell programs, `-c` flags, backticks and `$( )` instead.
4. **D-06 attestation = the gate's own observed claim** — EMPTY only with zero failure/cancel marks in the gate run (159's attestation-empty check shape); 167-14's ledger transcribes the gate row's claim.
5. **Exit-code ordering** — the allowance-file check precedes candidate resolution so "absent allowance file → exit 1" is reachable before any seal exists (verified by probe).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `require()` in ESM** — `sqliteVersion()` initially called `require('node:child_process')`, undefined in an ES module. Fixed with a top-level `spawnSync` import. Found at first `node --check` of the module chain.

**2. [Rule 1 - Bug] `*/` inside a block comment** — the `scrubLaneEnv` doc comment contained `MINIO_*/VSFTPD_*`, whose `*/` terminated the comment early and broke the whole module ("Invalid regular expression: missing /" surfaced as a misattributed compile error). Comment reworded; greps confirm no other `_*/` sequence.

**3. [Rule 1 - Bug] TDZ self-reference in `d06AttestationFor`** — a `filter(m => ... || marks => true)` referenced `marks` inside its own initializer. Rewritten as a clean marks-accumulator.

**4. [Rule 3 - Blocking] Pinned structural check false positives** — the verify regex `/execSync|exec\(/` matched the module's own comment ("no exec/execSync") and `RegExp.prototype.exec()`. Comment reworded; parser switched to `String.prototype.match`. The pinned check now passes honestly (no shell execution primitive exists).

**5. [Rule 3 - Blocking] Gate help-structure check false positive** — the gate comment quoted the forbidden scoped-lint literal (`eslint server.js`); reworded without the literal (the tool never constructs one).

**6. [Rule 2 - Missing plan-required coverage]** — added the T-167-11 shell-free-argv invariant test and the real 1-case/2-case temp-file TAP proof the plan's Task 2 action names (commit `82c3ae76`).

**7. [Rule 1 - Bug] Nested `node --test` under the test runner** — inherited `NODE_TEST_CONTEXT` makes a grandchild `node --test` refuse to run files; the temp-file test spawns with a minimal child env (PATH/HOME only).

**8. [Rule 1 - Bug] `suites` missing from the gate footer parse** — the plan's footer contract includes `suites`; `parseTapSummary` (lane-runner) does not capture it. `parseSpecFooter` extends the base parser.

**9. [Deferred leg — Task 2 verify]** — the chain's `npx eslint … scripts/qualify/gate.mjs` leg could not run at Task 2 commit time (gate.mjs is Task 3's file). ESLint ran on the two existing files at Task 2; the full three-file chain ran green immediately after Task 3 (`ESLINT_ALL_OK`, then `TASK3_VERIFY_ALL_GREEN`).

None of the deviations touched a sealed instrument; the Q2 decision commit (`97073366`) was neither redone nor amended.

## Known Stubs

None. No placeholder values, no unwired data paths. `gate.mjs`'s real 4-command run is deliberately deferred to 167-10 by plan design (`<done>`: "exercised for real in 167-10"); its pure helpers and CLI refusal paths are proven here.

## Verification

- `node --test test/qualify-runner.test.mjs` — 16/16 green.
- `LANE_RUNNER_OK` (no `/execSync|exec\(/`, selector + PG variant present), `LANE_MAIN_OK`, `GATE_TOOL_OK`, `GATE_MAIN_OK`, `GATE_HELP_OK`.
- `npx eslint scripts/qualify/gate.mjs scripts/qualify/lane-runner.mjs test/qualify-runner.test.mjs` — clean.
- Sealed-method byte equivalence: JS extraction identical to the shell pipeline on samples; `multisetDigest(reference) === d5dc5eee…deda7`.
- Gate CLI exit probes: 2/0/0/2/2/1/1 exactly as pinned.
- Threat-register mitigations verified in code: T-167-11 (argv arrays, no shell), T-167-12 (fixed quadruple, named-allowance refusal, separate D-06, raw+digest retention), T-167-13 (DSN from env only, never argv, never echoed — recipe strings carry `<env-secret>`), T-167-SC (zero installs, node built-ins only).

## Commits

| Task | Commit | Content |
| ---- | ------ | ------- |
| 1 (pre-existing) | `97073366` | Q2 owner decision (Route A) |
| 2 | `c13577d2` | lane-runner.mjs + test/qualify-runner.test.mjs (982 insertions) |
| 3 | `e81ebf6d` | gate.mjs (493 insertions) |
| 2-coverage (Rule 2) | `82c3ae76` | shell-free argv invariant + real temp-file TAP tests (50 insertions) |

Measured: 4 commits from plan-head-before `0df90248` to `82c3ae76` (1557 insertions, 4 files, 0 deletions).

## Self-Check: PASSED

All created files verified on disk (lane-runner.mjs, gate.mjs, test/qualify-runner.test.mjs, this SUMMARY, 167-DECISION-Q2.md untouched from Task 1); all six commit hashes verified in git history (`97073366`, `c13577d2`, `e81ebf6d`, `82c3ae76`, `cb813d22`, `e6c576e5`); working tree clean after the metadata commit.
