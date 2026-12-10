---
phase: 167-integrated-qualification-ledger-closure
reviewed: 2026-12-09T00:00:00Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - scripts/qualify.mjs
  - scripts/qualify/audit-sc1.mjs
  - scripts/qualify/gate.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/proof-gate.mjs
  - scripts/qualify/retire.mjs
  - scripts/qualify/seal-candidate.mjs
  - scripts/qualify/verify-ledger.mjs
  - export/restore.js
  - test/qualify-audit.test.mjs
  - test/qualify-contrast.test.mjs
  - test/qualify-gate-tools.test.mjs
  - test/qualify-runner.test.mjs
  - test/qualify-tooling.test.mjs
findings:
  critical: 1
  warning: 5
  info: 7
  total: 13
status: issues_found
---

# Phase 167: Code Review Report

**Reviewed:** 2026-12-09
**Depth:** standard
**Files Reviewed:** 15
**Status:** issues_found

## Summary

Reviewed the full phase-167 qualification surface (dispatcher, seal, gate, lane runner, proof gate, SC1 auditor, PG contrast, retirement writer, ledger verifier) plus the touched product file (`export/restore.js` — formatting-only change) and the four qualify test suites. The overall architecture is strong: argv-array-only spawning, env-only DSN handling, assert-then-append discipline, and honest refusals are consistently applied. However, one write-target guard fails open for most upstream phases (CR-01), and several verifier/auditor paths either silently weaken a bar (WR-01, WR-02) or crash instead of refusing honestly (WR-03, WR-05). Known/accepted items (verify-ledger UTF-16 prefix defect, assertRedacted history, 40/64-hex candidate validation history) are excluded per the review scope.

## Critical Issues

### CR-01: Upstream-manifest write guard protects only phases 161/162/165 — sealed ledgers of 160/163/164/158/166+ are writable

**File:** `scripts/qualify/retire.mjs:327`
**Issue:** The guard exists to make "an upstream phase's ledger is never a write target" real, but the regex `/16[125]-EVIDENCE-MANIFEST/` only matches phase numbers 161, 162 and 165. A `retire` invocation with `--out .planning/phases/164-flk-06-upload-completion-cleanup/evidence/164-EVIDENCE-MANIFEST.jsonl` (or 160, 163, 158, 166, …) passes the guard and appends a `kind:"retirement"` row into a sealed upstream evidence manifest — the exact repudiation fault the header documents ("a wrong-file write is a repudiation fault"). The control silently fails open for the majority of upstream phases. The default-target path is safe, but the guard is the defense against operator/tool misuse and it is incomplete.
**Fix:** Refuse any target whose resolved path is a manifest belonging to a phase directory other than this phase, not a hand-listed regex:

```js
const outPath = path.resolve(rawOut);
const rel = path.relative(REPO_ROOT, outPath);
const m = /^\.planning\/phases\/(\d+)[^/]*\/.*EVIDENCE-MANIFEST/.exec(rel.split(path.sep).join('/'));
if (m && m[1] !== '167') {
  console.error(`retire: phase-${m[1]} evidence manifest is never a write target for this phase`);
  return 1;
}
```

(Optionally keep the explicit `16[125]` list as defense-in-depth, but the phase-directory check is the actual invariant.)

## Warnings

### WR-01: proof-gate lane mode accepts a malformed `--candidate` and then silently skips candidate matching

**File:** `scripts/qualify/proof-gate.mjs:498-526` (laneMain) and `:386` (gateLane)
**Issue:** `aggregateMain` validates `isCandidateSha(values.candidate)` and exits 2, but `laneMain` passes the value through unvalidated. Inside `gateLane`, the mismatch check is guarded by `isCandidateSha(candidateSha) && isCandidateSha(recorded)` — so `--candidate abc` yields a green lane verdict in which the keyed-candidate bar was never evaluated. A verifier that silently disables a bar on malformed input is worse than one that refuses.
**Fix:** In `laneMain`, after resolving flags:

```js
if (values.candidate !== undefined && !isCandidateSha(values.candidate)) {
  console.error(`proof-gate: --candidate must be a 40-hex git SHA or a 64-hex SHA, got "${values.candidate}"`);
  return 2;
}
```

### WR-02: Skip-allowance reconciliation matches delta names by substring, not by allowance entry

**File:** `scripts/qualify/gate.mjs:239-244`
**Issue:** `reconcileWithAllowance` checks `allowanceText.includes(name)` — a raw substring test over the whole file. An added skip named `timeout` is "named verbatim" by an unrelated allowance line `+2 timeout-hang-on-slow-ci`; conversely a delta whose name appears only inside a `#` comment line (which `parseAllowance` ignores as owner annotation) also passes. The count sums are checked, but the name attribution is not tied to parsed entries, so a delta can be "covered" by text the allowance semantics never ratified.
**Fix:** Match each delta name against the parsed entries' `text` fields (exact equality, with multiplicity), e.g. build `const named = new Set(entries.flatMap(e => e.text.split(' + ').map(t => t.trim())))` or store permitted names as dedicated entries, and require every added/removed name to equal one entry text exactly.

### WR-03: audit-sc1 crashes with an unhandled rejection on a corrupt JSONL line instead of refusing honestly

**File:** `scripts/qualify/audit-sc1.mjs:223-232` (`readJsonl`) reached from `runAudit:869`
**Issue:** Unlike proof-gate's `readJsonl` (which sets `corruptLine` and refuses), audit-sc1's `readJsonl` lets `JSON.parse` throw. `runAudit` is called from `async main` with no try/catch, and the `invokedDirectly` guard uses `.then(...)` without `.catch` — a single corrupt line in any lane source produces an unhandled promise rejection, no `sc1-audit.jsonl`/`.md` output, and a non-diagnosable failure. This violates the module's own contract: "Any refused slot or lane … the two output files are still written, because an honest refusal must be inspectable."
**Fix:** Mirror proof-gate: return `{ rows, corruptLine }`, push `"<src> has a corrupt line"` into the lane's refusals, mark `laneRow.ok = false`, and still write both output files. Add `.catch` to the direct-invocation guard as a last resort.

### WR-04: `direction` is never produced by parseDeclaration — every contrast row records it as `undefined` (key dropped)

**File:** `scripts/qualify/pg-contrast.mjs:103` (pairs construction) with consumers at `:274`, `:332`, `:357`, `:404`
**Issue:** `parseDeclaration` builds pairs as `{ source, target, pair, discriminates }` — no `direction` key — yet `notExercisableRow`, both observed-row writers and the stdio artifact all record `direction: declarationRun.direction`. `JSON.stringify` drops `undefined` values, so the `direction` field is silently absent from every durable contrast row and from the stdio artifact. Any downstream consumer keying on direction (or the declaration contract implying it) reads a phantom field.
**Fix:** Either derive it in `parseDeclaration` (`direction: source === 'sqlite' ? 'sqlite->pg-forward' : 'pg->sqlite-reverse'`, or simply `pair`) and keep the rows self-describing, or delete the `direction` field from all row builders so the contract and the bytes agree.

### WR-05: verify-ledger `--sealed-prefix-file` is not validated; a missing file crashes with an unhandled exception and no verdict

**File:** `scripts/qualify/verify-ledger.mjs:82-84` and `:227-231`
**Issue:** `main` resolves `values['sealed-prefix-file']` and hands it to `verifyLedger`, where `fs.readFileSync(overridePath)` throws if the file does not exist. Nothing catches it, so the process dies with a raw stack trace and never writes its `--out` verdict — the tool's only sanctioned output. Also note `sealedPrefix` returns empty bytes for a file outside the repo (`:86`), making the appendOnly boundary vacuously pass for such an input; that is documented for `git show` failure but not obvious for the override path.
**Fix:** Before running the verifier:

```js
const prefixFile = values['sealed-prefix-file'];
if (prefixFile && !fs.existsSync(path.resolve(prefixFile))) {
  console.error(`verify-ledger: --sealed-prefix-file does not exist: ${prefixFile}`);
  return 2;
}
```

and wrap the `verifyLedger` call so any read failure produces a written verdict + exit 1 rather than a stack trace.

## Info

### IN-01: Duplicated comment block at end of audit-sc1

**File:** `scripts/qualify/audit-sc1.mjs:947-950`
**Issue:** The Q7 Route A comment is duplicated verbatim (two identical 2-line blocks above `isCandidateSha`).
**Fix:** Delete one copy.

### IN-02: `bars.noRetries` is dead — retry-marker refusal is unconditional

**File:** `scripts/qualify/proof-gate.mjs:333-337` and `:530`
**Issue:** The `--require-no-retries` flag populates `bars.noRetries`, which is never read; the RETRY_MARKERS check is structural (always applied). The header documents this ("always applied, flag or no flag"), so behavior is correct — but the flag and the `noRetries` bar entry are misleading dead knobs.
**Fix:** Either remove `--require-no-retries` from the CLI/usage, or keep it and note it as a no-op accepted-by-design flag.

### IN-03: `assertRedacted` calls in `runLane` are unguarded — a violation mid-batch crashes with partial rows

**File:** `scripts/qualify/lane-runner.mjs:620, 652, 679, 729, 782, 853`
**Issue:** Only the load-liveness row wraps `assertRedacted` in try/catch (`:539-545`). All other intent/outcome asserts throw out of the async `runLane`, producing an unhandled rejection after rows may already have been appended — the "honest stop" path (exit 1, retained rows) is not followed.
**Fix:** Wrap each assert-then-append in the same guard as the load row, or hoist a helper `appendRedacted(rowsAbs, row)` that reports and returns 1.

### IN-04: `executeSlot` leaks parent-side file descriptors

**File:** `scripts/qualify/lane-runner.mjs:304-308`
**Issue:** `fs.openSync(stdoutFile/stderrFile, 'w')` handles are passed to the child but never closed in the parent; each slot leaks two fds for the lifetime of the runner process.
**Fix:** `const out = fs.openSync(...); ... child.once('exit', () => { fs.closeSync(out); fs.closeSync(err); ... })` (or close in the resolve path).

### IN-05: No spawn timeouts on the gate commands and the contrast harness

**File:** `scripts/qualify/gate.mjs:274` and `scripts/qualify/pg-contrast.mjs:243-248`
**Issue:** `spawnSync('npm', ...)` (four fixed commands) and the contrast `spawnSync(process.execPath, ['--test', HARNESS])` have no `timeout` option. A hung child blocks the instrument forever instead of producing an honest red/timeout row. Child test processes carry their own timeouts, but the outer instruments do not.
**Fix:** Add `timeout: <bounded ms>` (e.g. 900_000 for the gate commands, SLOT_TIMEOUT_MS-equivalent for the harness) and record the resulting `signal: 'SIGTERM'` honestly in the row.

### IN-06: `evaluateCausality` drops the registry's `witness` text; the report never renders it

**File:** `scripts/qualify/audit-sc1.mjs:563-611` and `:786`
**Issue:** Each registry lane declares a `causality.witness` string, but `evaluateCausality` returns `{cause, redRecord, fixSha, holds}` without it; `laneMdSection` falls back to `c.witness ?? c.cause`, so the report prints the cause twice and the witness vocabulary never appears.
**Fix:** Include `witness: c.witness` in the returned object.

### IN-07: audit-sc1 `parseArgs` can consume a following flag as a flag value

**File:** `scripts/qualify/audit-sc1.mjs:849-851`
**Issue:** `--candidate --out` silently sets candidate to the string `"--out"` and leaves `out` unset; the malformed candidate then fails the hex check late with a confusing message (other modules' parsers reject values starting with `--`).
**Fix:** Mirror the other parsers: reject a value that starts with `--`.

---

_Notes:_ `export/restore.js` in this range is a Prettier-only reformat of a destructuring statement — no behavioral change. Test suites use temp dirs throughout and do not touch the real seal/manifest; no reliability issues found beyond scope.

_Known/accepted items excluded per scope:_ verify-ledger UTF-16 prefix comparison defect (deferred, owner-gated); assertRedacted history (fixed); 40/64-hex candidate validation history (fixed, Q7).

---

_Reviewed: 2026-12-09_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
