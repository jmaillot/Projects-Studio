---
phase: 194-delivery-tooling-integrity
reviewed: 2026-12-18T21:09:20Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - scripts/qualify/gate.mjs
  - server.js
  - test/nv4-gate-tree-binding.test.mjs
  - test/nv7-webhook-overlap.test.mjs
findings:
  critical: 1
  warning: 6
  info: 2
  total: 9
status: issues_found
---

# Phase 194: Code Review Report

**Reviewed:** 2026-12-18T21:09:20Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Review of the phase 194 delta since `b5f8da5`: NV4 executed-tree identity binding in `scripts/qualify/gate.mjs` (+ `test/nv4-gate-tree-binding.test.mjs`) and NV7 webhook delivery pass serialization + bounded test-only `delayMs` in `server.js` (+ `test/nv7-webhook-overlap.test.mjs`). The known pre-existing `test/release-identity.test.mjs` failure is out of scope and not reported.

The NV7 promise-chain serialization mirrors the existing `emailDeliveryChain` idiom and correctly closes the re-select/re-claim window for the three pass callers (route, post-commit kick, 30 s tick); the guarded attempt bump and outcome writes are untouched. However, one in-process delivery trigger — the `POST …/webhooks/:id/test` "send test webhook" route — still calls `deliverWebhook` directly outside the chain and retains the same double-send window NV7 was meant to close.

The NV4 binding helper covers the main drift cases and its refusal wiring in `main()` is placed correctly, but the seal binding itself is fail-open when the seal path does not exist, two error paths throw out of `treeIdentityProblems` instead of producing the documented refusal (one of them reachable from a `null` JSON seal), and the pinned-`files` check iterates only the seal's own keys — so a seal that omits a pinned input (notably the `.planning/`-resident pinned input that the git guards cannot cover) is accepted silently.

Test run: `node --test test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs` → 13 tests / 13 pass / 0 fail (8.8 s).

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: An absent/mistyped `--seal` path silently skips the entire seal binding (fail-open)

**Severity:** BLOCKER (critical)
**File:** `scripts/qualify/gate.mjs:644-665` (gate at `:644`); `--seal` resolution at `:725`; pinned fallback in `test/nv4-gate-tree-binding.test.mjs:170-176`

**Issue:** `treeIdentityProblems` documents itself as "Fail-closed — every check either passes or contributes a concrete problem" (`:626-630`), and `usageText()` advertises "the seal record (candidateSha, treeSha, pinned files digests) must match it" (`:216-222`). In practice the entire seal half is nested in `if (fs.existsSync(sealPath)) { … }` (`:644`). When the path is missing — a typo in `--seal <dir>/167-SEAL.json`, a handoff directory that never got sealed, or an archival move that shifts the default `SEAL_PATH` — the gate does not refuse: it silently downgrades to git-only binding (commit resolves + working tree matches `--candidate`), emits no `IDENTITY REFUSED`, runs the four gate commands, and appends a green promotion row. Because `--candidate` can be supplied explicitly (`:726`) and nothing requires it to come from a seal, the operator can certify any commit as long as the working tree matches it — no `candidateSha`/`treeSha`/`files`-digest check ever runs.

The seal is itself under `.planning/milestones/…/evidence/167-SEAL.json` — the exact tree the identity guard exempts from drift and untracked checks (`git diff … ':!.planning'` at `:667`, `git status … ':!.planning'` at `:671`). Deleting the archived seal is therefore invisible to the guard and silently disables seal binding for every later invocation. That contradicts the NV4 truth "bind the executed working tree to the sealed candidate identity" and turns a high-severity tampering mitigation (T-194-01) into an opt-out by file removal.

Note: the plan's Task 2 explicitly pinned the missing-seal fallback (`194-01-PLAN.md:152,166`), and `test/nv4-gate-tree-binding.test.mjs:170-176` asserts `ok === true` for an absent seal. That cell encodes the fail-open; the fix must update it.

**Fix:**
```js
// scripts/qualify/gate.mjs — replace `if (fs.existsSync(sealPath)) { … }` with a hard requirement
if (!fs.existsSync(sealPath)) {
  return {
    ok: false,
    problems: [`seal record is absent at ${sealPath} — refusing to bind the tree without the sealed identity`],
  };
}
```
If the default-seal-with-explicit-`--candidate` path truly must stay reachable, gate the refusal on `flags.seal !== undefined` from `main()` — but the archived seal should never be silently optional. Update `test/nv4-gate-tree-binding.test.mjs:170-176` to assert a refusal problem (`seal record is absent` / `not found`) instead of `ok === true`.

## Warnings

### WR-01: `git status` failure throws out of `treeIdentityProblems`; `main()` has no catch — gate dies with an unhandled-rejection stack instead of the documented refusal / exit code

**Severity:** WARNING
**File:** `scripts/qualify/gate.mjs:671` (unwrapped call), `:754` (unwrapped in `main()`), `:843-847` (invocation `.then` without `.catch`)

**Issue:** The `rev-parse` pair (`:637-643`) and the `diff` (`:666-670`) are wrapped in try/catch and converted into problems, but the final `gitOut(root, ['status', '--porcelain', …])` at `:671` is not. If git fails there — binary unavailable, corrupt/locked index, permission error — `execFileSync` throws out of `treeIdentityProblems`, through `main()` (no try/catch around the call at `:754`), and out of the `main(…).then(code => …)` at `:844-846` (no rejection handler). Node terminates with an unhandled-rejection stack trace instead of `gate: IDENTITY REFUSED — …` / a numeric exit code; callers through `scripts/qualify.mjs` `dispatch()` (`qualify.mjs:102`) get a rejected promise rather than an exit code. It does fail closed (no child runs), but it breaks the documented dispatch contract and emits no structured refusal.

**Fix:**
```js
// scripts/qualify/gate.mjs:671
try {
  if (gitOut(root, ['status', '--porcelain', '--', '.', ':!.planning']) !== '') {
    problems.push('untracked or modified files exist outside .planning');
  }
} catch (err) {
  problems.push(`git status failed: ${err && err.message ? err.message : err}`);
}
```
Also add a `.catch` on the direct invocation at `:844-846` that prints `gate: …` and sets `process.exitCode = 1`.

### WR-02: Relaxed seal JSON payload (`null`, primitive) is not validated and throws a `TypeError` instead of refusing

**Severity:** WARNING
**File:** `scripts/qualify/gate.mjs:647-657`

**Issue:** `seal = JSON.parse(fs.readFileSync(sealPath, 'utf8'))` is only guarded against parse errors. A file containing literally `null` parses to `null`; the next line `seal.candidateSha !== candidateSha` (`:652`) throws `TypeError: Cannot read properties of null`. The same uncaught-throw path as WR-01 applies (stack trace, no `IDENTITY REFUSED`, no exit code through `dispatch`). Primitives (`"x"`, `42`) happen not to throw but produce a bogus `candidate undefined does not match…` message rather than a shape refusal.

**Fix:** Validate the parsed record before use:
```js
if (!seal || typeof seal !== 'object' || Array.isArray(seal)) {
  problems.push(`seal record is not a JSON object at ${sealPath}`);
  return { ok: false, problems };
}
```

### WR-03: `seal.files` digest check iterates only the seal's own keys — a pinned input omitted from the seal is never verified

**Severity:** WARNING
**File:** `scripts/qualify/gate.mjs:661-664`

**Issue:** The pinned-input check is `for (const [rel, want] of Object.entries(seal.files || {}))`. If `seal.files` is missing, `{}`, or simply omits a pinned input, that input is silently unchecked; extra keys not in `PINNED_INPUTS` are the only ones that produce "pinned input drifted" (via `pinned[rel] === undefined`). This matters most for `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs` — the one `PINNED_INPUTS` entry under `.planning`, which the `git diff`/`git status` guards at `:667`/`:671` cannot cover because `.planning` is excluded. A seal record lacking that key removes the only digest binding on an executed preload file.

**Fix:** Drive the loop from `PINNED_INPUTS` and require each key to be present (and flag unknown keys):
```js
const pinned = pinFiles(root, PINNED_INPUTS).files;
const sealedFiles = seal.files && typeof seal.files === 'object' && !Array.isArray(seal.files) ? seal.files : null;
if (!sealedFiles) {
  problems.push('seal record carries no pinned files map');
} else {
  for (const rel of PINNED_INPUTS) {
    if (!Object.hasOwn(sealedFiles, rel)) {
      problems.push(`seal record does not pin required input: ${rel}`);
    } else if (JSON.stringify(pinned[rel]) !== JSON.stringify(sealedFiles[rel])) {
      problems.push(`pinned input drifted: ${rel}`);
    }
  }
}
```

### WR-04: The hook "send test webhook" route still delivers outside `webhookDeliveryChain` — NV7's double-send window remains open for that trigger

**Severity:** WARNING
**File:** `server.js:10624` (route `POST /api/workspaces/:ws/projects/:project/webhooks/:id/test`, matched at `:10566`); chain at `server.js:4334-4342`; claim at `:4250`

**Issue:** NV7 justifies single-instance serialization with the observation that while pass A holds a fetch, the row's status remains `pending`/`failed` and a second driver that re-selects it sees the already-bumped `attempt` and re-claims it (`server.js:4325-4333`). The `…/webhooks/:id/test` route enqueues a fresh delivery and then calls `await deliverWebhook(delivery, atMs, fetchFn, lookup)` directly (`:10624`) — it is not queued on `webhookDeliveryChain`. If that direct delivery claims the row (attempt 0 → 1) and is in flight when the 30 s tick, a post-commit kick, or a `webhook-pass` test call selects the same row (status still `pending`, `attempt = 1`), the pass re-claims it (attempt 1 → 2) and sends a second POST. The route's own delivered/failed write is guarded by `attempt = 1`, so it updates 0 rows and its result is silently lost while the pass's outcome wins. That is the exact defect NV7's threat T-194-02 claims to close.

**Fix:** Route the direct delivery through the same serialization helper. For example, extract the chain idiom and use it in both places:
```js
function serializeWebhookWork(fn) {
  const run = webhookDeliveryChain.then(fn);
  webhookDeliveryChain = run.then(() => {}, () => {});
  return run;
}
async function runWebhookDeliveryPass(opts = {}) {
  return serializeWebhookWork(() => runWebhookDeliveryPassNow(opts));
}
// server.js:10624
await serializeWebhookWork(() => deliverWebhook(delivery, atMs, fetchFn, lookup));
```
(Add a source pin in `test/nv7-webhook-overlap.test.mjs` that no `deliverWebhook(` call site exists outside the pass/chain.)

### WR-05: NV7 "empty input" test runs a real-clock, real-DNS webhook pass (`trigger({})`) — violates the suite's zero-network/zero-real-timers contract and purges mid-suite rows

**Severity:** WARNING
**File:** `test/nv7-webhook-overlap.test.mjs:169` (`const noBody = await trigger({});`) and `:171` (`trigger({ now: NOW })`)

**Issue:** The route only injects `fetch`/`lookup`/`now` when present in the body (`server.js:8200-8201`, `:4351`). `trigger({})` therefore runs a full pass at the real wall clock with the production `dns.lookup` inside `ssrfOk` (`webhook-ssrf.js:102`). Two consequences:

- **Purge side effect / wall-clock dependence:** today (2026-12-18) `atMs = Date.now()`, and every row seeded by the earlier tests has `created_at = NOW = 2026-11-15`, i.e. more than `WEBHOOK_RETENTION_MS` (7 days) old — the pass's retention purge (`server.js:4354`) **deletes `d-overlap-500` and all prior rows** mid-suite. The suite's outcome then depends on the machine clock relative to the hard-coded `NOW`.
- **Real network out of the test stub:** if `hook.test` resolves on the host resolver (search domain, wildcard/catch-all DNS) to a public address, the pass issues a real HTTPS POST to `https://hook.test/flows/abc` (bounded only by `AbortSignal.timeout(10_000)`) instead of failing closed, and mutates `d-overlap-500`'s `attempt`/`next_attempt_at` behind the test's back. The file's own header says the harness pins behavior with "ZERO network and ZERO real timers".

**Fix:** Exercise the absent-body handling before any hook/delivery row exists (no due rows ⇒ no DNS lookup, no live-row purge), e.g. move the `trigger({})` and `trigger({ now: NOW })` assertions into `before()` right after `startServer()` / baseline setup (before the first `insertHook`), or into a first test that runs before any row is seeded. Keep the seeded assertions on explicitly injected `now`/`fetch`/`lookup`.

### WR-06: NV7 overlap/FIFO tests establish "pass A is in flight" with a 200 ms `sleep` — ordering race under load

**Severity:** WARNING
**File:** `test/nv7-webhook-overlap.test.mjs:94-99`, `:120-123`, `:185-189`

**Issue:** All three concurrency cells start pass A, `await sleep(200)`, then start pass B and assume A is already inside `runWebhookDeliveryPassNow`'s fetch. Nothing verifies that. If the child-process server is slow (CI load, GC pause, cold route handling) and B's request arrives first, B wins the queue: B performs the delivery with `delayMs: 0` (`callsOf(rb) === 1`, `callsOf(ra) === 0`) and A is the queued pass — failing the `callsOf(ra).length === 1` / `callsOf(rb).length === 0` assertions with an inverted, confusing failure. The `bElapsed >= 500` assertion then also loses its meaning.

**Fix:** Replace the fixed sleep with a bounded poll on the database state that proves A claimed the row:
```js
const waitFor = async (pred, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (pred()) return;
    await sleep(25);
  }
  assert.fail('timed out waiting for pass A to claim the row');
};
// after starting a:
await waitFor(() => deliveryRow('d-overlap').attempt === 1);
```
Then start `startB`, trigger B, and await both. This makes FIFO ordering deterministic and independent of scheduler latency (the `delayMs` hold still proves B waits).

## Info

### IN-01: Duplicated and misplaced doc comment around the webhook pass wrapper

**Severity:** INFO
**File:** `server.js:4319-4324` and `server.js:4344-4349`

**Issue:** The original `/* One delivery pass over webhook_deliveries… */` block now sits above the new `runWebhookDeliveryPass` wrapper (where it describes the wrong function and is immediately followed by the NV7 comment at `:4325-4333`), and an identical copy was pasted above `runWebhookDeliveryPassNow` at `:4344-4349`. (The email chain at `:4484-4510` does not duplicate its comment.)

**Fix:** Delete the stale copy at `:4319-4324` (or replace it with a one-liner `/* Serialized wrapper around runWebhookDeliveryPassNow — see below. */`), keeping the doc comment only on `runWebhookDeliveryPassNow`.

### IN-02: `git checkout -- server.js` does not clear staged drift in the NV4 "drift boundaries" test setup

**Severity:** INFO
**File:** `test/nv4-gate-tree-binding.test.mjs:85-97` (line 89)

**Issue:** After `git add server.js` (`:86`), `git checkout -- server.js` (`:89`) restores the worktree from the **index**, not `HEAD`, so the staged `// staged` drift stays both in the index and in the worktree. The following "committed drift" commit (`:91-94`) therefore commits the leftover staged drift plus the new line (the test still passes, and `git reset --hard` at `:97` cleans up, but the cell does not represent the isolated scenario its comment describes).

**Fix:** Replace `git(dir, ['checkout', '--', 'server.js'])` with `git(dir, ['reset', '--hard', '-q'])` (or `git restore --staged --worktree -- server.js`).

---

_Reviewed: 2026-12-18T21:09:20Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
