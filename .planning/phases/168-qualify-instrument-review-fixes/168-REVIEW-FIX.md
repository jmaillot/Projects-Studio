---
phase: 168-qualify-instrument-review-fixes
fixed_at: 2026-12-10T12:05:00Z
review_path: .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
iteration: 1
findings_in_scope: 12
fixed: 12
skipped: 0
status: all_fixed
---

# Phase 168: Code Review Fix Report

**Fixed at:** 2026-12-10T12:05:00Z
**Source review:** `.planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md`
**Iteration:** 1
**Fix scope:** critical_warning (2 Critical + 10 Warning; the 11 Info findings are out of scope)

**Summary:**
- Findings in scope: 12
- Fixed: 12
- Skipped: 0

## Verification

| Tier | What ran | Result |
| --- | --- | --- |
| Tier 1 (every fix) | Re-read each modified section post-edit | fix present, surroundings intact |
| Tier 2 (every fix) | `node --check` on each edited file, per fix | all pass |
| Behavioral probes | live reproductions per finding (details below) | all match the review's repros, now corrected |
| Full suite (end of wave) | `node --test test/qualify-gate-tools.test.mjs` | **71 tests / 71 pass / 0 fail**, wall 4.19 s |
| Lint/format | `npx eslint` on the 4 modified files; prettier delta HEAD vs current | eslint clean; **zero new format drift** (gate 7 / lane-runner 10 / test 33 prettier-delta lines — identical at HEAD; pre-existing) |

**Verification ran inside the isolated worktree** `.claude/worktrees/rf-168-585342-1796900085` (branch `gsd-reviewfix/168-585342`), then fast-forwarded onto `main`. The worktree has no `node_modules`; the suite ran via `node --test` (node: built-ins only, per the instruments' own zero-install contract) and the lint probes via `npx` from the main repo — the numbers above are reproducible from the merged tree on `main`.

## Fixed Issues

### CR-01: Gate preflight is blind to `NODE_OPTIONS` (and `GSD_156_TRACE`)

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** `86fcc3c5`
**Status:** fixed: requires human verification (new detection rule — semantic risk beyond syntax)
**Applied fix:** `/^GSD_156_TRACE/` joins `PREFLIGHT_PREFIXES`; `preflightProblems` now refuses `NODE_OPTIONS` when it attaches a preload hook (`/(^|\s)(--import|-r|--require)(\s|=|$)/`). Probe: `{NODE_OPTIONS:'--import …upload-preload.mjs', GSD_156_TRACE:'1'}` → `["GSD_156_TRACE","NODE_OPTIONS"]`; benign `NODE_OPTIONS=--experimental-vm-modules` → `[]`; clean env → `[]`. Module header updated.

### CR-02: Pre-archive `.planning/phases/...` roots — two lanes and the gate cannot run

**Files modified:** `scripts/qualify/lane-runner.mjs`, `scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs`
**Commit:** `fc8d5fae`
**Status:** fixed (verified live end-to-end)
**Applied fix:** a `resolvePhaseDir(slug)` helper (archived `.planning/milestones/v3.24-phases/` first, legacy fallback) resolves every phase-rooted constant: lane-runner's `PHASE_DIR`/`PRELOAD_PATH`/`CAPTURE_LOCK_PATH`, gate's `PHASE_DIR`/`SKIP_REFERENCE_PATH`, and pg-contrast's default audit dir (tries both globs). `runLane` wraps `getCaseLock` and `buildSlotInvocation` in try/catch → exit-1 refusal with a named reason. Probes: `getCaseLock()` resolves the archived 163 module; flk-06 invocation's `NODE_OPTIONS` points at the archived 164 preload; `gate.main(['--run',…])` passed the previously fatal skip-reference check and proceeded into the four commands (the run was killed immediately — see incident note below; the overwrote-then-deleted tracked `gate-raw/` evidence files were restored byte-identically via `git checkout --` before any commit).

### WR-01: Skip reconciliation is sign-blind

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** `3b8f762f`
**Status:** fixed: requires human verification (matching-rule change)
**Applied fix:** `coverDelta(name, wantPositive)` requires the entry's sign to agree with the delta direction. Probe: the review's swapped-sign repro (`+1 a\n-1 b` for added `b`/removed `a`) now refuses with two sign-mismatch problems; correct signs pass; added-only/removed-only coverage unchanged.

### WR-02: The durable `gate` row cannot express the aggregate verdict

**Files modified:** `scripts/qualify/gate.mjs`
**Commit:** `2e8aed60`
**Status:** fixed: requires human verification (verdict ordering + row-shape growth)
**Applied fix:** `allGreen` is computed **before** `buildGateRow` and persisted as `allGreen` plus a `commandExitCodes` map (`{lint, formatCheck, build, test}`), additive to the pinned key set. Probe: a lint-red/test-green row now reads `allGreen: false, commandExitCodes.lint: 1`.

### WR-03: `pg-contrast` exits 0 for a red or timed-out observed run

**Files modified:** `scripts/qualify/pg-contrast.mjs`
**Commit:** `05812b6b`
**Status:** fixed: requires human verification (exit-status derivation)
**Applied fix:** both `kind:'contrast'` observed spread sites collect their fields into `observedRows`; after the summary, `runBatch` returns 1 unless every observed row is clean (`exitCode === 0 && timedOut !== true && !reason`). Rows unchanged; only the exit code responds to row content.

### WR-04: `lane-runner` durably drops the slot signal and timeout

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** `469b5b40`
**Status:** fixed (additive observability, verified live)
**Applied fix:** `executeSlot`'s timer latches `killedByBound`; every settled payload now carries `timedOut`/`timeoutMs`. The wal-02 and flk-06 outcome rows record `signal`/`timedOut`/`timeoutMs` (additive keys); flk-04's `exit` object gains `timedOut`/`timeoutMs` beside the existing `signal`. Probe: a child killed at a 250 ms bound settles `{code:null, signal:'SIGKILL', timedOut:true, timeoutMs:250}`; a clean exit stays `{code:0, timedOut:false}`.

### WR-05: `--flag` is still consumed as a value by both `parseArgs`

**Files modified:** `scripts/qualify/gate.mjs`, `scripts/qualify/lane-runner.mjs`
**Commit:** `ce9a0af0`
**Status:** fixed (verified live on the review's repros)
**Applied fix:** `if (v === undefined || v.startsWith('--')) return { error: `${arg} requires a value` }` in both parsers (mirrors pg-contrast). Probe: `--allowance --out` → `gate: --allowance requires a value`; `--cohort --mode` → `lane-runner: --cohort requires a value`.

### WR-06: `timedOut` inferred from `signal === 'SIGKILL'` misattributes external kills

**Files modified:** `scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs`
**Commit:** `4a836777`
**Status:** fixed: requires human verification (causal-attribution rule change)
**Applied fix:** `timedOut` in both bounded-spawn helpers is now `error.code === 'ETIMEDOUT'` only — spawnSync's authoritative bound marker (the suite already asserts `errorCode === 'ETIMEDOUT'` at the bound). An external SIGTERM/SIGKILL stays a red verdict via `signal` but is never named as a bound: gate hygiene renders `killed at the <N>ms timeout bound by <signal>` (signal only when observed — never fabricated); `contrastRunFields` renders `killed by <signal> after <N>ms timeout` when bound, or `died on <signal> (external signal, not a bound timeout)` when not, keeping clean rows key-identical. Probes: bound kill → `timedOut:true` (ETIMEDOUT); `process.kill(self,'SIGKILL')` with no timeout → `timedOut:false`, verdict red. Test-pinned render formats (`/timeout/`, `/SIGKILL/`, `/150ms/`, `/240000/`) all still match.

### WR-07: Spawn failure leaves an intent row with no outcome row and swallows `spawnError`

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** `ec34aa64`
**Status:** fixed (reviewer's "at minimum" variant — honest disclosure; no new row shape)
**Applied fix:** both trace-file-missing honest stops (wal-02, flk-06) now append `; spawn failed: <spawnError>` when present and name the retained raw TAP (`raw TAP retained at <rawPath>`). The reviewer's primary variant (appending an error outcome row) was deliberately not taken: the pinned `proof`/`proof-outcome` row shapes require trace-derived operands that do not exist when the trace was never written, and inventing a new row shape is a schema change beyond a fix wave.

### WR-08: flk-04 intent/outcome rows reference an orphan `sessionId`

**Files modified:** `scripts/qualify/lane-runner.mjs`
**Commit:** `97403976`
**Status:** fixed: requires human verification (join-key semantics)
**Applied fix:** one hoisted per-batch `flk04SessionId` (the timestamped variant) is used by the session, intent and outcome rows alike — the join key now matches across the batch.

### WR-09: Test leaks a 2.5 s timer (dead `raceTimer`, live un-`unref`'d race)

**Files modified:** `test/qualify-gate-tools.test.mjs`
**Commit:** `961689a8`
**Status:** fixed (measured)
**Applied fix:** the dead timer is gone; the real race timer is unref'd. Whole-suite wall time dropped from the reviewer's measured 5.09 s to 4.19 s (despite WR-10 adding two 1 s bounds); the REVIEW-03 case settles in 2.2 ms.

### WR-10: CR-01 repro cases race node startup against a 200 ms bound

**Files modified:** `test/qualify-gate-tools.test.mjs`
**Commit:** `ee156e71`
**Status:** fixed (reviewer's second suggested option)
**Applied fix:** both SIGTERM-catching probes use `timeoutMs: 1000` with the `setInterval` keepalive, so the assertion tests the verdict logic rather than node's cold-start (~25× local boot margin); the two SIGTERM-ignoring probes keep 200 ms (their assertions do not depend on handler installation).

## Skipped Issues

None — all 12 in-scope findings were fixed.

## Out of scope (Info-tier, 11 items — not fixed by design)

IN-01 … IN-11 remain as logged in the review. Two overlap with fixes above and shrank incidentally: WR-06's new hygiene/`reason` rendering no longer fabricates a `SIGKILL` fallback (the fabrication half of IN-06), and CR-02's `resolvePhaseDir` removes the dead-path class IN-05/IN-06 (round-1 numbering) partly relied on. The rest (dead `runHarness` fields, `maxBuffer`, comment drift, `err` shadowing, `gateAllGreen([])`, unreachable branch, duplicate digest, unbounded `sqliteVersion`, temp-dir leak, SIGTERM test names) are untouched.

## Incident note (no code impact)

While live-verifying CR-02, the `gate.main(['--run',…])` probe passed the previously fatal skip-reference check and began the real four-command gate inside the worktree. It was killed immediately. It briefly overwrote and then (during cleanup) deleted **tracked** archived evidence files (`…/167-…/evidence/gate-raw/*`, committed with the v3.24 archive); they were restored byte-identically via `git checkout --` **before** the CR-02 commit — `git status` confirmed only the three intended source edits were committed, and no manifest row (`167-EVIDENCE-MANIFEST.jsonl`) was ever written (the killed run never reached verdict recording). Lesson recorded: future live probes of `--run` paths must point `--out`/evidence at temp dirs.

## Commits (12, atomic per finding)

| Finding | Commit | Files |
| --- | --- | --- |
| CR-01 | `86fcc3c5` | `scripts/qualify/gate.mjs` |
| CR-02 | `fc8d5fae` | `scripts/qualify/lane-runner.mjs`, `scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs` |
| WR-01 | `3b8f762f` | `scripts/qualify/gate.mjs` |
| WR-02 | `2e8aed60` | `scripts/qualify/gate.mjs` |
| WR-03 | `05812b6b` | `scripts/qualify/pg-contrast.mjs` |
| WR-04 | `469b5b40` | `scripts/qualify/lane-runner.mjs` |
| WR-05 | `ce9a0af0` | `scripts/qualify/gate.mjs`, `scripts/qualify/lane-runner.mjs` |
| WR-06 | `4a836777` | `scripts/qualify/gate.mjs`, `scripts/qualify/pg-contrast.mjs` |
| WR-07 | `ec34aa64` | `scripts/qualify/lane-runner.mjs` |
| WR-08 | `97403976` | `scripts/qualify/lane-runner.mjs` |
| WR-09 | `961689a8` | `test/qualify-gate-tools.test.mjs` |
| WR-10 | `ee156e71` | `test/qualify-gate-tools.test.mjs` |

**Logic-class findings flagged for human verification** (conditions/rules changed, not just mechanics — syntax and behavioral probes pass, but a human should confirm the semantics): CR-01, WR-01, WR-02, WR-03, WR-05, WR-06, WR-08.

---

_Fixed: 2026-12-10T12:05:00Z_
_Fixer: the agent (gsd-code-fixer)_
_Iteration: 1_
