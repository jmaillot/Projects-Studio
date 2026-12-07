---
phase: 158-d-89-wal-dispositions
reviewed: 2026-12-07T01:12:04Z
depth: deep
files_reviewed: 10
files_reviewed_list:
  - .planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs
  - .planning/phases/158-d-89-wal-dispositions/diagnostics/manifest.json
  - .planning/phases/158-d-89-wal-dispositions/evidence/d89-attempts.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/wal-attempts.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/d89-qualification.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/wal-qualification.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/wal-trace-runs.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/wal-trace-runs-concurrency2.jsonl
  - .planning/phases/158-d-89-wal-dispositions/evidence/checkpoint-preflight.json
  - .planning/phases/158-d-89-wal-dispositions/evidence/d89-checkpoint-DEC-158-D89.json
findings:
  critical: 1
  warning: 7
  info: 6
  total: 14
status: issues_found
---

# Phase 158: Code Review Report

**Reviewed:** 2026-12-07T01:12:04Z
**Depth:** deep
**Files Reviewed:** 10 primary (driver, manifest, 6 JSONL ledgers, 2 checkpoint receipts) + scope/history verification across all 91 changed files
**Status:** issues_found
**Mode:** Advisory only — no source files were modified by this review.

## Summary

Scope was `47fa13bc..HEAD` (16 commits, 91 changed files). The three verification claims:

1. **Product-source integrity — VERIFIED.** All 91 changed files are under `.planning/**`. `git diff 47fa13bc..HEAD -- server.js db-adapter.mjs src test package.json` is empty; `git diff --name-only 47fa13bc..HEAD | grep -v '^\.planning/'` returns zero files; the working tree has no modified tracked product files. Product/test sources are byte-identical across the range. (Note: `server.js` does differ from the phase *anchor* `91f0fc8f` — that diff predates the baseline, comes from phase 156-03, and is explicitly pinned by the manifest's `protectedSourceIdentities` seal, which I recomputed and confirmed matches: `56edd8b3…`.)
2. **Diagnostics driver security — mostly sound, one demonstrated hole.** No shell interpolation (`execFile`/`spawn` with fixed argv only), no `eval`, no user-controlled argv reaching a spawn, `--slot` allowlisted against the frozen 30-slot manifest (no path traversal), raw evidence never overwritten (existsSync guards), and a secret scan over all retained evidence found **zero** hits. However, the receipt-verification gate is self-authenticating (CR-01, demonstrated with a forged receipt), and several evidence-integrity gates are weaker than their documented contracts (WR-01…WR-07).
3. **Evidence ledgers — VALID append-only JSONL.** All 6 ledgers parse line-by-line with zero corrupt lines, no interior blank lines, trailing newlines present; per-commit history shows pure appends only (no `-` lines ever) for `d89-attempts.jsonl` (94 rows), `wal-attempts.jsonl` (6), `d89-qualification.jsonl` (2), `wal-qualification.jsonl` (1), and both 20-row WAL trace ledgers. The phase's own audits reproduce green at HEAD: `CONTROLS_OK spawns=0 campaignRows=0` (60/60), `CLOSURE_AUDIT_OK`, `AUDIT_D89_OK` (slot/capture/route/terminal), `AUDIT_WAL_OK` (batch/replay/route/terminal), both receipts `verdict=owner-deadline-applied`.

The findings below do not allege the sealed dispositions are wrong — the ledger narrative is internally consistent and deviations were disclosed in commit messages. They document places where the tooling's *enforced* guarantees are weaker than its *claimed* guarantees, which matters because these artifacts are the terminal evidence for D-89 and DEC-158-WAL and the reuse template for future evidence campaigns.

## Critical Issues

### CR-01: Receipt validation is self-authenticating — a forged receipt passes as "controller-verified owner-deadline-applied"

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1860-1866` (also `:1364-1368`)
**Issue:** Both real call sites of `classifyCheckpointReceipt` — `auditReceipt` and `auditPreflight --require-checkpoint` — pass every verification input **from the receipt's own fields**:

```js
const cls = classifyCheckpointReceipt(receipt, {
  expectedControllerId: receipt.controllerId,   // tautology: can never mismatch
  expectedEventId: receipt.eventId,             // tautology: can never mismatch
  controllerVerified: receipt.controllerVerified === true,  // self-asserted
  ...
});
```

The classifier's `controller-attribution-mismatch` / `event-attribution-mismatch` branches are unreachable as wired, and the frozen D-04 bar ("owner-deadline-applied ONLY for a **VERIFIED** controller expiry + verified same-session resume") reduces to a boolean the receipt sets about itself. **Demonstrated:** a hand-fabricated receipt (`controllerId: "aut_TOTALLY_MADE_UP"`, `eventId: "evt_forged"`, `controllerVerified: true`, consistent timestamps) passes `audit-receipt` with `verdict=owner-deadline-applied`, exit 0. The DEC-158-D89 terminal disposition ("owner-deadline-applied, environment-class NOT fixed") was sealed on this verdict. The real receipt contains detailed corroborating prose (automation `aut_24dd786a00016wLiceGsKqZ6ls`, executor session id, delivery timestamps) so the actual disposition is plausibly legitimate — but the *tool* provides zero independent assurance, and `audit-receipt` was added (commit `915cbaba`) after the presentation it validates, then resealed.
**Fix:** Source verification inputs from outside the receipt:
```js
// predeclare the event identity (it is the decision id) and require
// controller evidence as a second artifact hashed at presentation time:
const cls = classifyCheckpointReceipt(receipt, {
  expectedEventId: EXPECTED_EVENT_ID,             // sealed constant / CLI arg, not receipt.eventId
  expectedControllerId: opts.controllerIdFromControllerLog, // e.g. parsed from the automation's own run log
  controllerVerified: verifyControllerLog(receipt.controllerId, receipt.expiredAtUtc), // independent artifact
});
```
Minimum viable: accept `--expect-event`/`--expect-controller` CLI args and require a controller-side artifact (automation run log) whose digest is recorded in the receipt *at presentation time* and re-checked at audit time. Retroactively for DEC-158-D89: cross-check `aut_24dd786a00016wLiceGsKqZ6ls`'s run history against `expiredAtUtc 2026-12-07T00:12:46Z` and append the check result to the qualification ledger.

## Warnings

### WR-01: Induction grant gate counts *consumed* slots, not verified greens — and its stop rule misses bundle-less reds

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1498-1502`
**Issue:** The frozen grant condition is "only after **30 eligible natural greens** and no matching natural red" (manifest.json:67), but the implementation computes:
```js
const eligibleGreens = WATCH_SLOTS.filter(s => consumed.has(s.id)).length; // consumption, not greenness
```
A slot whose run crashed, whose named case was never seen (`executed:0`), or that was launch-refused still counts toward the 30. This is not hypothetical: C1-I01's original observation recorded `tap:{executed:0, namedSeen:false}` (parser/setup defect) and only became a green via a hand-appended corrective row — the gate would have granted induction regardless. Additionally, `matchingReds` only matches bundle grades (`full`/`degraded`/`sibling*`); a natural red where the named case fails **without** emitting the bundle marker (`grade:'no-bundle'` with `tap.namedFailed:true`) does not block induction.
**Fix:** Count verified greens from outcome rows and broaden the stop rule:
```js
const greens = outcomes.filter(r => r.tap && r.tap.namedSeen && !r.tap.namedFailed && r.tap.executed > 0
  || /* whole-suite recipes */ r.tap && r.tap.executed > 0 && r.tap.fail === 0);
if (new Set(greens.map(r => r.slotId)).size !== 30) fail(...);
const anyRed = outcomes.filter(r => r.tap && r.tap.namedFailed);
if (anyRed.length > 0) fail('a natural red exists — D-02 stop rule forbids induction');
```

### WR-02: The "sealed" manifest was mutated 3× post-seal with self-reseal; no audit can detect a reseal

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/manifest.json:6-8`, `driver.mjs:1284-1285`
**Issue:** `driverSha256` was updated in `405b2d8a` (spec-reporter parser rewrite), `723de8f7` (preflight route-gate relaxation + induce symlink fix), and `915cbaba` (new `audit-receipt` verb) — each time by the same actor editing the driver, mid-campaign, while `frozenAtUtc` still reads `2026-12-06T23:27:39.988Z` (the original seal). Notably `723de8f7` rewrote a **failing** preflight gate (`route-has-observed-outcomes-already` → ledger-backed check) so it would pass. Every mutation is disclosed in commit messages and the parser fix was genuinely necessary, but the sealing mechanism cannot detect its own recomputation: `validateManifestAgainstFrozen` and `auditPreflight` compare manifest↔driver (both mutable together), never manifest↔sealed-committed-blob. The overlay spec (`specSha256`) is likewise self-sealed inside the same mutable manifest.
**Fix:** Record the seal commit and manifest digest in an append-only location the manifest cannot rewrite (e.g., a `manifest-seal` row in the lane ledger or a separate `seals.jsonl`), and have `audit-preflight` verify `git show <sealCommit>:…/manifest.json | sha256` against it; any reseal must append a new seal row (versioned, with `frozenAtUtc` updated) rather than silently overwrite.

### WR-03: Ledger accepts hand-authored outcome rows; audits never validate classification vocabulary or duplicate outcomes per slot

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:276-280, 1733-1741`; evidence row 2 of C1-I01 in `d89-attempts.jsonl`
**Issue:** The second C1-I01 `watch-outcome` row carries `classification.grade: "eligible-green"` — a value `classifyD89Capture`/`d89Watch` can never produce. It was hand-appended (transparently: `reclassifiedUnder` preserves the original row and cites the parser fix), but it proves the ledger's integrity rests on convention, not enforcement: `assertKnownKind` allowlists only `kind`, `audit-d89 --stage capture` accepts multiple outcome rows per slot, and no audit checks grade values against the closed vocabulary `{full, degraded, sibling-full, sibling-degraded, invalid, no-bundle}`. A fabricated outcome row with a well-known `kind` passes every audit in the driver.
**Fix:** In `auditLane` stage `capture`: assert `classification.grade ∈` closed vocabulary (or `reason` present for `no-bundle`), flag >1 non-corrective outcome per slot, and require corrective rows to use a distinct allowlisted kind (e.g. `watch-outcome-corrective`) carrying `rawRefs.stdoutSha256` so the corrected classification can be mechanically re-derived from retained raw by the audit itself.

### WR-04: `corruptLine` is ignored on every ledger *write* path — a corrupt line silently truncates the history gates evaluate

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:282-294, 1406, 1496, 1662-1663`
**Issue:** `readRows` stops at the first unparseable line and returns `{ rows, corruptLine: true }` — dropping every row *after* it. Audits check the flag, but the mutation paths destructure `{ rows }` only: `reserveSlotGuarded` (slot double-consumption becomes possible because later reservations are invisible), `d89Induce` (grant gate on truncated history), `qualify` (red/green/proof chaining on truncated history). Given the whole point of the ledger is "repeats … refused", the write path is exactly where corruption must be fatal.
**Fix:**
```js
const { rows, corruptLine } = readRows(ledger);
if (corruptLine) { recordRefusal(lane, slotId, 'ledger-corrupt — history unverifiable'); process.exit(1); }
```
Apply identically in `d89Induce` and `qualify` (fail closed, durable refusal row).

### WR-05: Secret-exposure gate (T-158-03) does not cover the raw evidence it was documented to guard; import-ci retains metadata fields unredacted on a hit

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:314-315, 893-903, 1481-1489`
**Issue:** The gate's comment says "scan candidate durable text **BEFORE** it is retained in tracked evidence", but `scanForSecrets` is only invoked by `d89-import-ci` (and the synthetic control). `launchRecipe` streams child stdout/stderr directly into `evidence/**/raw/**` via `fs.openSync(…, 'w')` — watch, induce and WAL raw captures are retained unscanned. And in import-ci, when secrets *are* found the six metadata fields (`runId/case/sha/job/attempt/headBranch`) from the same file are still appended verbatim; the row's `retainedInTrackedEvidence: false` (set only on hits; `true` on clean files — semantics read inverted) is then misleading, since the metadata *is* retained either way. Mitigating: I scanned all retained evidence with the driver's own four patterns — zero hits today, and recipes run with a whitelisted minimal env, so exposure probability is low.
**Fix:** Run `scanForSecrets` over captured stdout/stderr at `*-outcome-raw` append time (record `{gaps:[…]}`, and on hit quarantine the raw file outside tracked evidence); in import-ci, redact or refuse metadata values that match a secret pattern, and rename the flag to describe what it means (e.g. `rawTextRetained: false`).

### WR-06: Watchdog SIGKILLs only the test runner — orphaned test subprocesses can keep writing to sealed raw evidence

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:898-935, 938-946`
**Issue:** `node --test` runs each test file in a separate child process. On watchdog fire, `child.kill('SIGKILL')` kills the runner only; test subprocesses are orphaned, keep the fixture DBs open, and keep writing to the inherited stdout fd — *after* `watch-outcome-raw` has hashed `stdout.tap`, producing a later `raw-hash-drift` audit failure on a slot that must never be re-run. `attestNoLingering` checks only the runner pid, so the row would still record `lingering:false`. With watchdogMs=600s vs ~6s typical runs this never fired in phase 158, but the induce recipe's 180s allowance and a hung SQLite fixture make it reachable.
**Fix:** Spawn detached and kill the process group: `spawnTracked(cmd, args, { …, detached: true })`; watchdog: `process.kill(-child.pid, 'SIGKILL')`; attest no lingering group member.

### WR-07: Synthetic control D04 is a tautology — the control suite's "60/60 green" includes a check that cannot fail its stated claim

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1138`
**Issue:**
```js
check('D04 induced provenance carried verbatim, never upgraded',
  induced.provenance === 'induced' && induced.repairedSeamPass === false
    ? induced.provenance === 'induced'
    : induced.provenance === 'induced', …);
```
Both ternary branches are identical, so `repairedSeamPass` is never asserted (in fact for the induced full bundle it is `true`, by design — the no-credit rule for induced captures lives in `qualify`'s kind filter, not in the classifier). The control passes unconditionally whenever provenance is carried, asserting strictly less than its label claims. CONTROLS_OK is cited as evidence in the summaries; a tautological member weakens that count.
**Fix:** Assert the actual invariants separately: `check('D04a provenance carried verbatim', induced.provenance === 'induced')` and `check('D04b induced capture can never qualify as fix-red', /* replay qualify's filter over a synthetic induce-outcome row and assert exclusion */)`.

## Info

### IN-01: `loadHistoricalWal` crashes on a corrupt archive line instead of returning the structured failure callers expect

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:699-711`
**Issue:** Bare `JSON.parse` per line; a single corrupt line in the phase-151 archive throws out of `controls()`/`auditPreflight()` as a FATAL stack trace, while `auditPreflight:1343-1344` is written to consume `{ ok:false, reason }` (`historical-archive-invalid`).
**Fix:** Wrap the per-line parse in try/catch and return `{ ok:false, reason:'historical-line-corrupt:N' }`.

### IN-02: `audit-closure` silently skips raw refs whose hash field is missing, contradicting the header's "missing hashes … refused"

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1813-1824` (header claim: `:48-49`)
**Issue:** The drift check runs only `else if (r.rawRefs[`${k…}Sha256`] && …)` — a raw ref with no accompanying `*Sha256` field passes closure audit (the per-stage `auditLane` checks do catch it via `undefined !== digest`). The compound `typeof v === 'string' && v.endsWith('.jsonl') || typeof v === 'string' && (…)` also relies on unstated `&&`/`||` precedence — correct as written, fragile under edit.
**Fix:** Push `raw-hash-missing:…` when a path-valued ref lacks its hash field; parenthesize the condition.

### IN-03: `d89-import-ci` usage guard is convoluted and partially dead

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1471-1475`
**Issue:** `!recordPath || path.isAbsolute(recordPath) === false && !fs.existsSync(path.resolve(recordPath))` lets a nonexistent *absolute* path fall through the usage error; the real existence check 4 lines later catches it, so behavior is correct but the first condition guards nothing reliably.
**Fix:** Collapse to `const abs = path.resolve(recordPath ?? ''); if (!recordPath || !fs.existsSync(abs)) fail('usage: d89-import-ci <path> | not found: ' + abs);`

### IN-04: Lane lock has no staleness recovery and lives inside tracked evidence

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:298-312`
**Issue:** `acquireLaneLock` records `{pid, at}` but nothing ever reads them; a SIGKILLed driver leaves `evidence/.lane-lock` and every campaign verb fails-closed until manual deletion. Fail-closed is the safe direction, but the recorded pid makes automatic staleness detection trivial. The lock path inside `evidence/` also risks committing a transient artifact into the tracked evidence tree.
**Fix:** On acquisition failure, read the lock's pid; if `process.kill(pid, 0)` throws ESRCH, treat as stale, log, and reclaim. Move the lock to `os.tmpdir()` or `diagnostics/`.

### IN-05: Symbolic `eval` substring check is dead code; `run()`/execFile spawns are invisible to the `spawns=0` invariant

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:862-864, 248-262`
**Issue:** `guardSlotReservation`'s `recipeArgv.includes('eval')` can only ever see `FROZEN_RECIPES` argv (never user input) — pure theater, and it would false-positive on legitimate patterns like `--test-name-pattern=evaluation`. Separately, `SPAWNS_THIS_RUN` counts only `_spawn`; `run()`'s `execFile` calls are untracked, so a future `controls()` path calling `run()` would silently break the "spawns=0" attestation.
**Fix:** Drop the substring check (the frozen-recipe design is the real control) or replace with an assertion that `recipeArgv` equals the frozen recipe's argv; increment `SPAWNS_THIS_RUN` inside `run()` too.

### IN-06: `GSD_FIX_CANDIDATE_SHA` is sealed into the qualification ledger without validation

**File:** `.planning/phases/158-d-89-wal-dispositions/diagnostics/driver.mjs:1680-1685`
**Issue:** Any nonempty string from the environment becomes the `candidateSha` that all 20 proof slots must match — a typo or shell garbage is recorded permanently as the candidate identity. (Unexercised in phase 158: zero qualification slots, both lanes closed as non-fix.)
**Fix:** `const v = await run('git', ['rev-parse', '--verify', `${candidateSha}^{commit}`]); if (v.code !== 0) fail('GSD_FIX_CANDIDATE_SHA does not resolve to a commit');` and store the resolved full sha.

---

## Scope Verification Detail

| Claim | Method | Result |
|---|---|---|
| No product source modified in `47fa13bc..HEAD` | `git diff --name-only` filtered `^\.planning/`; explicit pathspec diff on `server.js db-adapter.mjs src test package.json`; working-tree status | **PASS** — 0 of 91 files outside `.planning/`; product tree clean |
| Driver: no command injection via argv | Full read of `driver.mjs` (1925 lines); all spawns traced | **PASS** — `execFile`/`spawn` fixed-argv only, recipes frozen, `--slot` allowlisted, no shell, no `eval`; only `node -e` is a hardcoded sqlite probe |
| Driver: no path escapes | `--slot`/`--shape`/launchId traced into paths | **PASS** — slot ids matched against frozen `WATCH_SLOTS` before any `path.join`; import-ci/audit-receipt paths are operator-supplied reads by design (see CR-01 for the receipt trust issue) |
| Driver: no secrets in retained evidence | `scanForSecrets` patterns grepped over `evidence/` + `diagnostics/` | **PASS** — zero hits (but see WR-05: the gate is not wired into raw retention) |
| Ledgers valid append-only JSONL | Per-line `JSON.parse` of all 6 ledgers; per-commit diff sign analysis (`+`/`-` line counts) across `47fa13bc..HEAD` | **PASS** — 143 rows total, 0 corrupt, appends-only in every commit |
| Phase's own audits green at HEAD | Ran read-only verbs: `controls`, `audit-closure`, `audit-d89 --stage slot/capture/route/terminal`, `audit-wal --stage batch/replay/route/terminal`, `audit-receipt` ×2 | **PASS** — `CONTROLS_OK 60/60 spawns=0 campaignRows=0`, `CLOSURE_AUDIT_OK`, all stage audits OK, both receipts `owner-deadline-applied` (but see CR-01 for what the receipt verdict proves) |

---

_Reviewed: 2026-12-07T01:12:04Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
