---
phase: 168-qualify-instrument-review-fixes
fixed_at: 2026-12-10T12:06:51Z
review_path: .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
iteration: 2
findings_in_scope: 22
fixed: 22
skipped: 0
status: all_fixed
---

# Phase 168: Code Review Fix Report (Round 2)

**Fixed at:** 2026-12-10T12:06:51Z
**Source review:** .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
**Iteration:** 2 (round-1 fixes are commits 86fcc3c5..ee156e71, reported by the iteration-1 report)

**Summary:**
- Findings in scope: 22 (CR-03, WR-11..WR-19, IN-01..IN-05, IN-07..IN-13)
- Fixed: 22 — one atomic `fix(168): <ID> …` commit per finding
- Skipped: 0
- Already resolved, not a fix target: 1 (IN-06 — see section below)

All fixes were applied and committed inside the isolated review-fix worktree
(`.claude/worktrees/rf-168-615368-1796901767`, branch `gsd-reviewfix/168-615368`)
started from `main` @ c1041057; the branch was fast-forwarded onto `main` at
cleanup. Verification ran **in the worktree**, so the suite numbers below are
reproducible from the tree at commit `a5b3a95a`, not from the main checkout's
post-teardown state.

## Fixed Issues

### CR-03: gate/lane-runner write targets resolve into the archived milestone

**Files modified:** `scripts/qualify/gate.mjs`, `scripts/qualify/lane-runner.mjs`, `test/qualify-runner.test.mjs`
**Commit:** d7025d3c
**Applied fix:** Reads and writes are SEPARATE roots. The archived 167 milestone
(`READ_PHASE_DIR`/`SEAL_PATH`) stays read-only; every write target
(`MANIFEST_OUT`, `GATE_MD_OUT`, `RAW_DIR_DEFAULT`) resolves under `WRITE_ROOT`
= `GSD_QUALIFY_EVIDENCE_ROOT` when set, else the calling phase
(168-qualify-instrument-review-fixes). New flags `--manifest`, `--receipt`,
`--allow-archive-write` (both CLIs). An `insideArchive()` guard refuses any
write target inside `.planning/milestones/` with exit 2 **before any child
process spawns** — the gate after candidate validation, the lane after
`resolveLaneTargets`. The gate's default raw dir is per-candidate
(`gate-raw/<candidateSha>/`) so a re-run can never truncate a prior
candidate's evidence. The stale `resolveLaneTargets` legacy-path pin in
`test/qualify-runner.test.mjs` was updated in the same commit (it pinned
exactly what CR-03 changes).
**Verification:** functional — gate archive `--manifest` → exit 2 with the
refusal line and zero child spawns; lane archive `--rows` → exit 2; suite:
runner pins green.

### WR-18: round-2 fixes shipped without regression cases

**Files modified:** `test/qualify-gate-tools.test.mjs`
**Commit:** a5b3a95a
**Applied fix:** Appended a `FIX-168-…` section (the file's own REVIEW-0x
convention, non-colliding ids) with 13 tests covering CR-01+WR-11 (preflight
vehicles), CR-03 (archive refusals + lane defaults never in the archive),
WR-01 (sign-swap refused both directions), WR-02+IN-05 (`gateAllGreen` red/
empty + `buildGateRow` verdict/commandExitCodes persistence), WR-04+WR-13
(`slotExit` timeout-authoritative + row bound-fact fields), WR-05+WR-19
(flag-as-value usage refusals in both CLIs), WR-06 (external SIGKILL is not
a bound timeout), WR-12 (zero deltas refused, `+3 same` covers exactly 3),
WR-14 (consumed-slot refusal pre-spawn), WR-15 (boundary exit 1, no stack
trace), WR-16 (shared `scrubLaneEnv`), WR-17 (durable honest row fields).
New imports: `preflightProblems`, `buildGateRow`, `parseAllowance` (gate),
`main as laneRunnerMain`, `resolveLaneTargets`, `slotExit` (lane-runner).
**Verification:** suite — 84/84 in `qualify-gate-tools.test.mjs` (71
pre-existing + 13 new).

### WR-11: preflight NODE_OPTIONS vehicle list incomplete

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** edf64849
**Applied fix:** preflight regex →
`/(^|\s)(--import|--require|-r|--loader|--experimental-loader)(\s|=|$)/`.
**Verification:** functional — all five hook forms flagged, innocent
`--max-old-space-size` clean.

### WR-12: a `+3 name` line covered only one occurrence; zero deltas accepted

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** 37286784
**Applied fix:** `parseAllowance` refuses zero-count lines
(`allowance line declares a zero delta: "…"`) and entries carry
`remaining: Math.abs(delta)`; `coverDelta` decrements `remaining` instead of
splicing, so a `+3 same` line covers exactly three occurrences. WR-02's
`+1`-shape and sign-awareness semantics preserved.
**Verification:** functional — zero-delta error, exact-3 cover, 4th
occurrence refused, sign swap still refused.

### WR-13: a bound-kill was indistinguishable from the child's own exit code

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 4183e08a
**Applied fix:** exported `slotExit = r => (r.timedOut === true ? -1 : (r.code ?? -1))`;
wal-02/flk-06 rows record `exitCode: slotExit(r)`, flk-04 `exit.code` likewise;
all three problems/reasons lists name `killed at the ${r.timeoutMs}ms slot bound`.
**Verification:** functional — `slotExit` authoritative on timeout, red
passes through, missing code falls back to -1.

### WR-14: the consumed-slot guard missed consumed flk-04 slots

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 72b5e491
**Applied fix:** guard → `fs.existsSync(slotDir) && fs.readdirSync(slotDir).length > 0`
refusal (exit 1) — any leftover in the per-slot dir means consumed.
**Verification:** functional — pre-created leftover `attempt-stdout.tap` →
exit 1 refusal, no child spawned.

### WR-15: an unexpected throw crashed the direct CLI with a stack trace

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 8fe287c8
**Applied fix:** lane `main` body renamed `mainInner`; exported `main` is a
boundary try/catch → `lane-runner: refused — ${err?.message ?? err}`, exit 1;
the `invokedDirectly` caller gained `.catch` with the same line.
**Verification:** functional — flk-04 `--rows` = directory (EISDIR) → exit 1
with the refused line, no stack trace.

### WR-16: pg-contrast hand-rolled its own env filter

**Files modified:** `scripts/qualify/pg-contrast.mjs`
**Commit:** 7bc141d9
**Applied fix:** imports `scrubLaneEnv` from `./lane-runner.mjs`;
`harnessEnv()` = `scrubLaneEnv(process.env)` — one lane-scoped scrub (the
shared version additionally strips `GSD_164_TRACE*`, `GSD_156_TRACE*`,
`NODE_OPTIONS`). Recipe vars are re-added by `runHarness` after the scrub.
**Verification:** suite — contrast 12/12.

### WR-17: the flk-06 trace-missing honest stop left no durable row

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** f7f28196
**Applied fix:** the trace-missing branch appends a durable honest
`proof-outcome` row before its return 1: `seamStages: []`,
`missingStages: [...FLK06_NEED_STAGES]`, `droppedObserverRows: null`,
`fixContractOrderHolds: false`, `spawnError`, `note: 'trace never written —
seam unobservable…'` — plus the attest block (proof-gate requires
`attest.candidateHead` on flk-06 rows).
**Verification:** structural + serializability probe (live slot run is a
real 164-preload execution, out of per-fix budget).

### WR-19: parseArgs still swallowed a boolean flag as a value

**Files modified:** `scripts/qualify/gate.mjs`, `scripts/qualify/lane-runner.mjs`
**Commit:** 46a8ab1f
**Applied fix:** both parseArgs →
`if (v === undefined || v.startsWith('--') || BOOL_FLAGS.includes(v)) return { error: … }`.
**Verification:** functional — `--allowance --allow-archive-write` (gate) and
`--cohort --help` (lane) → exit 2 with "requires a value".

### IN-01: runHarness return carried unconsumed redundant fields

**Files modified:** `scripts/qualify/pg-contrast.mjs`
**Commit:** 2bd83a68
**Applied fix:** dropped `exitCode`/`timeoutMs` from the return (no
consumer; `contrastRunFields` derives the authoritative exit code).
Structural pins (`timedOut: child.timedOut`, the two spread sites) intact.
**Verification:** suite — contrast 12/12.

### IN-02: spawnSync's 1 MiB default buffer could truncate harness stdio

**Files modified:** `scripts/qualify/pg-contrast.mjs`
**Commit:** cf6e9667
**Applied fix:** `runBoundedNode` gains `maxBuffer = 64 * 1024 * 1024`
passed to spawnSync.

### IN-03: gate timeout comment said SIGTERMed

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** ace58a35
**Applied fix:** comment states SIGKILL (the hard killSignal actually used).

### IN-04: executeSlot error-handler param was a generic `err`

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 4ef20582
**Applied fix:** handler param renamed `spawnErr` (declaration + both uses).

### IN-05: an empty results array was vacuously green

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** f87f90c3
**Applied fix:** `gateAllGreen` adds `results.length > 0 &&`.
**Verification:** functional — empty → false, green → true, red/timeout → false.

### IN-07: dead zero-entries reconciliation branch

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** 4d0c0ac7
**Applied fix:** branch deleted (with an explanatory comment); unnamed
deltas still refused via `coverDelta` + sum checks.
**Verification:** functional — empty allowance + 1 delta → still `ok:false`
with the named problems; clean case unaffected.

### IN-08: gate row stored the digest under two keys

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** 71051ffa
**Applied fix:** duplicate `digest` key dropped from `buildGateRow`;
`skipMultisetDigest` kept (the only name any consumer reads).
**Verification:** functional probe — row has no `digest`, keeps
`skipMultisetDigest`, keeps `exitCode` (proof-gate reads it).

### IN-09: sqliteVersion spawns were unbounded

**Files modified:** `scripts/qualify/gate.mjs`, `scripts/qualify/lane-runner.mjs`
**Commit:** 22bbd8b3
**Applied fix:** both spawnSync calls gain `{ timeout: 5000 }`.

### IN-10: SIGKILL path in load-liveness left no exit wait; temp dir leaked

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 220c9881
**Applied fix:** the `finally` awaits exit after SIGKILL too (bounded race)
and runs `fs.rmSync(dataDir, { recursive: true, force: true })` at the end.

### IN-11: stale SIGTERM wording in the pg-contrast timeout test

**Files modified:** `test/qualify-gate-tools.test.mjs`
**Commit:** cc1b44b7
**Applied fix:** test name (`…records SIGKILL honestly`) and the
`:1300` message (`a SIGKILL outcome is marked timedOut`). The `:1207` gate
case name stays (plan-pinned).

### IN-12: redaction-audit summary echoed the flag, not the scanned target

**Files modified:** `scripts/qualify/pg-contrast.mjs`
**Commit:** f0d39c74
**Applied fix:** summary prints `relToRoot(target)` (the resolved, actually
scanned directory).
**Verification:** functional — summary shows the resolved relative path.

### IN-13: `--slot-start` could push the batch past the D-13 proof cap

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** 98bd90f8
**Applied fix:** `if (slotStart + slots - 1 > PROOF_CAP)` → usage refusal
(exit 2) before anything spawns.
**Verification:** functional — slots 5..24 → exit 2 with the cap message;
16..20 (at cap) proceeds to normal lane validation.

## Already Resolved (not a fix target)

### IN-06: `pg matrix: …` skip-name shapes vs the allowance parser

**File:** `scripts/qualify/gate.mjs`
**Status:** already resolved before this round — verified against the
current source: the `+1 x` shape and the WR-02 test's allowances parse and
reconcile correctly (WR-12's remaining-count change preserves that
semantics; the existing WR-02 regression case still passes). No action taken.

## Verification (ran in the isolated worktree)

- `node --test test/qualify-gate-tools.test.mjs` → **84/84 pass** (71
  pre-existing + 13 new FIX-168 cases).
- `node --test test/qualify-contrast.test.mjs` → **12/12 pass** (run after
  WR-16 and again after IN-01).
- `node --test test/qualify-gate-tools.test.mjs test/qualify-contrast.test.mjs
  test/qualify-runner.test.mjs` → 117/118 pass.
- **Pre-existing failure (NOT introduced by this round, out of review
  scope):** `test/qualify-runner.test.mjs` — "buildSlotInvocation flk-06: the
  164 preload vehicle via NODE_OPTIONS…" pins `PRELOAD_PATH` to
  `.planning/phases/164-…` while the round-1 CR-02 fix points it at the
  archived `.planning/milestones/v3.24-phases/164-…`. The suite was red on
  this case before any round-2 edit (baseline check), the file is not in the
  round-2 review's `files_reviewed_list`, and no round-2 change touches
  `buildSlotInvocation`. Observation for a follow-up: update that pin (and
  audit `qualify-runner.test.mjs` for further round-1 leftovers).
- Per-fix functional probes were run against the worktree tree; structural
  test pins preserved: `GATE_CMD_TIMEOUT_MS = 900_000`, the
  `gateAllGreen(results)` call shape, exactly one `assertRedacted(` site,
  `SLOT_TIMEOUT_MS = 240_000`, `HARNESS_TIMEOUT_MS = 240_000`,
  `runBoundedNode(['--test', HARNESS]`, no bare `spawnSync --test`, the
  `timedOut: child.timedOut` return, and exactly two
  `contrastRunFields({… timedOut: result.timedOut …})` sites.

## Process notes

- One deviation during setup (recorded for transparency): an early gsd-tools
  invocation probe accidentally committed the recovery sentinel on `main`
  (`38e6a7ac "probe message"`) from the main checkout; it was immediately
  undone with `git reset --hard HEAD~1` and the sentinel restored untracked.
  `main` history is clean (`c1041057` tip before the round-2 fast-forward).
- No REVIEW.md-guided finding was skipped; no code context differed enough
  from the review to force an adaptation beyond flag/constant naming.

---

_Fixed: 2026-12-10T12:06:51Z_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 2_
