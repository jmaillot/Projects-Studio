---
phase: 168-qualify-instrument-review-fixes
reviewed: 2026-12-10T09:17:47Z
depth: deep
files_reviewed: 6
files_reviewed_list:
  - scripts/qualify/proof-gate.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/gate.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/audit-sc1.mjs
  - test/qualify-gate-tools.test.mjs
findings:
  critical: 1
  major: 3
  info: 8
  total: 12
status: issues_found
---

# Phase 168: Code Review Report

**Reviewed:** 2026-12-10T09:17:47Z
**Depth:** deep
**Files Reviewed:** 6
**Status:** issues_found

## Summary

The phase correctly lands its six targeted fixes (REVIEW-01..06). The dead
`--require-no-retries` knob is gone end-to-end and the retry-marker refusal
is genuinely structural; `appendRedacted` is a single honest-stop guard;
`executeSlot` now closes its parent-side descriptors; the witness is threaded
through every `evaluateCausality` return path and rendered once; `parseArgs`
refuses `--`-prefixed flag values; and the D-07 suite is green (68/68).

However, the new bounded-spawn policy (REVIEW-04) does **not** deliver the
"never a hang / never an anonymous green" guarantee it claims. `spawnSync`
only ever sends `SIGTERM`; a child that ignores it keeps running past the
bound, and if it later exits 0 the gate records `exitCode: 0` — a false green.
I reproduced this against the shipped helpers (see CR-01 / MAJ-02). Separately,
`executeSlot`'s new `error` handler closes descriptors but never settles the
returned promise, so a spawn failure still hangs the lane runner (MAJ-01), and
`contrastRunFields` discards the helper's own `timedOut` signal, so a
SIGTERM-ignoring harness is recorded as a clean row (MAJ-03).

Test count: every one of the 7 new `REVIEW-*` cases passes; the CR/MAJ defects
are all in edge behaviour the pinned tests explicitly do not exercise (they use
a compliant `node -e` child that dies on SIGTERM).

## Findings Index

| ID | Severity | File:Line | Description | Suggested Fix |
| --- | --- | --- | --- | --- |
| CR-01 | critical | `scripts/qualify/gate.mjs:311,336,572` | A command that ignores SIGTERM and later exits 0 is recorded `timedOut:true` **and** `exitCode:0`, so `allGreen` is true and the gate exits 0 — a timed-out command read as green. | Compute `exitCode` with `r.timedOut ? -1 : …` and require `!r.timedOut` in `allGreen`; make the bound a hard kill (see MAJ-02). |
| MAJ-01 | major | `scripts/qualify/lane-runner.mjs:345-350` | New `error` handler closes fds on a spawn failure but never resolves the promise; `executeSlot` hangs forever on ENOENT (verified). | In the `pid === undefined` branch, clear the timer, close handles, and `resolve()` an honest error-shaped result. |
| MAJ-02 | major | `scripts/qualify/gate.mjs:304`, `scripts/qualify/pg-contrast.mjs:242-254` | `spawnSync` `timeout` sends SIGTERM only — no SIGKILL escalation and no process-group kill. A SIGTERM-ignoring child (or grandchildren holding the pipes) runs past the bound, so the "never a hang" claim is false. | Use `spawn` with a `SIGKILL` timer on a detached child/process group (as `executeSlot` does), or explicitly document the SIGTERM-only limitation and treat `timedOut` as authoritative. |
| MAJ-03 | major | `scripts/qualify/pg-contrast.mjs:306-309,338` | `runHarness` drops the helper's `timedOut`; `contrastRunFields` re-derives it from `signal === 'SIGTERM'` only, so an ETIMEDOUT-but-exited-0 harness is written as a clean row (`timedOut:false, exitCode:0`), contradicting T-168-10. | Return `timedOut: child.timedOut` from `runHarness` and accept it in `contrastRunFields` (`timedOut = Boolean(timedOut) || signal === 'SIGTERM'`), forcing `exitCode:-1` when timed out. |
| IN-01 | info | `scripts/qualify/pg-contrast.mjs:242-254` | `runBoundedNode` omits `maxBuffer` (spawnSync default 1 MiB) while the gate helper uses 64 MiB; a verbose harness hits `ENOBUFS` and truncates evidence. Duplicated normalization has already drifted from the gate helper. | Pass `maxBuffer: 64 * 1024 * 1024` (shared constant) and dedupe the two helpers. |
| IN-02 | info | `scripts/qualify/gate.mjs:362` | On an ETIMEDOUT result with `signal:null`, `commandHygiene` fabricates `SIGTERM` via `r.signal ?? 'SIGTERM'`, so the receipt names a signal that did not occur. | Render `r.signal ?? 'timeout'` (or the actual reason), never a hardcoded signal. |
| IN-03 | info | `scripts/qualify/lane-runner.mjs:311-325` | The two `fs.openSync` calls run before `spawn`; a synchronous `spawn` throw leaks both descriptors (the new error handler only covers async emit). | Wrap `spawn` in `try { … } catch (e) { closeHandles(); throw e; }`. |
| IN-04 | info | `scripts/qualify/lane-runner.mjs:370-375` | `appendRedacted`'s doc comment says "the report is written" on honest stop, but `lane-runner` writes no separate report — only the rows already appended. Misleading comment. | Reword to "rows already appended are retained; the batch returns 1". |
| IN-05 | info | `scripts/qualify/audit-sc1.mjs:130-206,863` | *(adjacent, pre-existing since the v3.24 archive)* Default `LANES` source paths and the usage text still point at `.planning/phases/...`, which no longer exists; a default audit run marks every proof lane not-ok. E-01 re-pointed only the test's copies. | Re-point to `.planning/milestones/v3.24-phases/...` (Phase 170 per 168-03 SUMMARY) or derive the root. |
| IN-06 | info | `scripts/qualify/retire.mjs:335-342` (via `test/qualify-gate-tools.test.mjs:940-970`) | *(adjacent, file unchanged by 168)* The phase-directory invariant regex `^\.planning/phases/(\d+)` no longer matches the archived layout; the test passes only via the basename fallback guard, leaving the directory invariant toothless for `.planning/milestones/*-phases/`. | Extend the regex to the archive layout (optional path segment), keeping the basename guard. |
| IN-07 | info | `scripts/qualify/pg-contrast.mjs:306` | `runHarness` still returns `exitCode` but no caller uses it (both call sites pass `status`); dead field after the refactor. | Drop `exitCode` from the return, or have `contrastRunFields` consume it. |
| IN-08 | info | `test/qualify-gate-tools.test.mjs:1145,1211-1213,1275-1278,1373-1386` | Brittle pins: `match(/assertRedacted\(/g)` and `gateSrc.includes('export const GATE_CMD_TIMEOUT_MS = 900_000;')`-style exact-source checks break on any comment/format edit; `runAuditSc1` spawns with no timeout, so a regression hang stalls the suite. | Assert exported constants/behaviour instead of raw source text, and add a timeout to the `runAuditSc1` child. |

## Detailed Findings (critical & major)

### CR-01 — A timed-out gate command can be recorded green

**File:** `scripts/qualify/gate.mjs:311` (`timedOut`), `:336` (`exitCode`), `:572` (`allGreen`)

**Issue.** `runBoundedCommand` flags a timeout as
`r.error?.code === 'ETIMEDOUT' || r.signal === 'SIGTERM'`. But `spawnSync`'s
timeout sends `SIGTERM` and then keeps waiting; if the child catches
`SIGTERM` (or a descendant does) and later exits 0, the result is
`{ status: 0, signal: null, timedOut: true, errorCode: 'ETIMEDOUT' }`.
`runGateCommands` then applies `exitCode: r.status ?? (r.hadError ? -1 : null)`
→ `0`, and `main` computes `allGreen = results.every(r => r.exitCode === 0)`
→ `true`, returning 0 (green). The comment "a timeout is exitCode -1 — never
green" (gate.mjs:321-322) is therefore false.

This is the exact class of defect the phase set out to remove (an anonymous /
false green). `npm test` and `node --test` workers install signal handlers and
can exit 0 after `SIGTERM`, so this is reachable in production.

**Reproduction (run against the shipped helper):**

```text
$ node /tmp/gate-falsegreen.mjs
helper: {"status":0,"signal":null,"timedOut":true,"errorCode":"ETIMEDOUT","hadError":true}
exitCode rule -> 0 | allGreen would be true
hygiene -> {"probe":"exit 0 (SIGTERM after 200ms timeout)"}
```

(The child ran 1.2 s against a 200 ms bound and exited 0.)

**Fix.**

```js
// runGateCommands — never let a timed-out child be green
exitCode: r.timedOut ? -1 : (r.status ?? (r.hadError ? -1 : null)),
```

```js
// main — belt and braces on the verdict
const allGreen = results.every(r => r.exitCode === 0 && !r.timedOut);
```

Also address MAJ-02 so a `timedOut` child is actually killed rather than
allowed to finish.

### MAJ-01 — `executeSlot` never settles its promise on spawn failure (hang)

**File:** `scripts/qualify/lane-runner.mjs:345-350`

**Issue.** The new `child.once('error', …)` handler closes the descriptors when
`child.pid === undefined` but does not resolve (or reject) the promise. For a
spawn failure such as `ENOENT`, Node emits `error`/`close` but **not** `exit`,
so the `exit` handler that owns `resolve(...)` never runs. The caller awaits
forever. The `.unref()`'d SIGKILL timer does not help: it only calls
`child.kill()` on a child that never existed.

**Reproduction:**

```text
$ node /tmp/spawn-err-test.mjs
HANG: executeSlot promise did not settle within 3000ms
```

(Args: `argv:['definitely-not-a-real-binary-xyz','--x']`, `timeoutMs:500`.)

This was latent before the phase, but the new handler is the natural fix point
and its presence masks the problem.

**Fix.**

```js
child.once('error', err => {
  if (child.pid === undefined) {
    clearTimeout(timer);
    closeHandles();
    resolve({
      code: null,
      signal: null,
      spawnError: err?.code ?? err?.message ?? 'spawn failed',
      startedWall,
      endedWall: new Date().toISOString(),
      durationMs: Date.now() - startedMs,
      stdoutFile,
      stderrFile,
    });
  }
});
```

(Add `spawnError` to the resolve payload so the caller can write an honest red
row instead of an indefinite wait.)

### MAJ-02 — The bounded timeout is not a hard bound (SIGTERM only)

**File:** `scripts/qualify/gate.mjs:304`; `scripts/qualify/pg-contrast.mjs:242-254`

**Issue.** Both helpers rely on `spawnSync(..., { timeout })`. Node's
`spawnSync` timeout sends `SIGTERM` and then continues to wait for the process
and its pipes; it does not escalate to `SIGKILL` and does not kill the process
group. Consequences:

1. A child that ignores `SIGTERM` runs to its natural completion — the 900 s /
   240 s "bound" is advisory, not a bound. Verified: a 4 s SIGTERM-ignoring
   child with `timeoutMs:300` returned after 4053 ms.
2. Descendants that inherit the stdout/stderr pipes (npm → test workers) keep
   the pipe open after the direct child is killed, which is a known
   `spawnSync` hang vector.

So the 168-03 SUMMARY claim "a timeout ends the run with a red verdict, never
a hang" / "every spawn that can actually hang … is bounded" is not delivered
for the two instruments this phase changed.

**Fix.** Replace `spawnSync` with the pattern `executeSlot` already uses:

```js
const child = spawn(bin, args, { cwd, env, detached: true, stdio: ['ignore','pipe','pipe'] });
const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, timeoutMs);
```

or, if `spawnSync` must stay, document explicitly that the bound is
SIGTERM-only and treat `timedOut` as authoritative (never `exitCode === 0`).

### MAJ-03 — A SIGTERM-ignoring harness is recorded as a clean contrast row

**File:** `scripts/qualify/pg-contrast.mjs:306-309` (return) and `:338`
(`const timedOut = signal === 'SIGTERM'`)

**Issue.** `runBoundedNode` correctly computes `timedOut` from
`error.code === 'ETIMEDOUT' || signal === 'SIGTERM'`, and the stdio artifact
records it (`timedOut: child.timedOut`, line 300). But `runHarness` drops it
from its return value, and `contrastRunFields` re-derives it from
`signal === 'SIGTERM'` alone. For the ETIMEDOUT-but-exited-0 case (`signal`
null), the observed row becomes `{ exitCode: 0, signal: null, timedOut: false }`
with no `reason` — a timed-out run indistinguishable from a clean one, exactly
what T-168-10 forbids.

**Fix.**

```js
// runHarness return
return { status: child.status, signal: child.signal, timedOut: child.timedOut,
         runsArtifact, stdioArtifact, durationSec };

// contrastRunFields
export function contrastRunFields({ status, signal, timedOut: helperTimedOut = false, durationSec },
                                  timeoutMs = HARNESS_TIMEOUT_MS) {
  const timedOut = Boolean(helperTimedOut) || signal === 'SIGTERM';
  const fields = { exitCode: timedOut ? -1 : (status ?? -1), signal: signal ?? null, timedOut, durationSec };
  if (timedOut) fields.reason = `harness killed after ${timeoutMs}ms timeout (HARNESS_TIMEOUT_MS)`;
  return fields;
}
```

## Info-level notes

- **IN-01 / IN-07** are both symptoms of the duplicated `runBoundedCommand` /
  `runBoundedNode` normalization; extracting one shared helper removes the
  drift and the dead `exitCode` field together.
- **IN-05 / IN-06** are *not* introduced by phase 168 — they are pre-existing
  consequences of the v3.24 archive (`ca9edfd3`). They are reported because
  E-01 re-pointed the test's archived paths but left the instruments' own
  `.planning/phases/...` constants and the retire directory-invariant regex
  behind, so the green suite no longer proves the instruments can run against
  the real (archived) evidence tree. The 168-03 SUMMARY defers the `PHASE_DIR`
  constants to Phase 170; the audit-sc1 `LANES` source paths and the retire
  regex are the same deferred family.
- **Not an issue (verified):** REVIEW-01's knob removal is safe — the
  `RETRY_MARKERS` loop in `gateLane` (proof-gate.mjs:332) is unconditional, so
  the retry refusal survives with no flag (pinned by the passing REVIEW-01
  case). `appendRedacted` is the only `assertRedacted(` call site and the
  failure message does not leak the offending value. `parseArgs` hardening and
  the witness threading behave as specified.

---

_Reviewed: 2026-12-10T09:17:47Z_
_Reviewer: gsd-code-reviewer (deep)_
_Depth: deep_