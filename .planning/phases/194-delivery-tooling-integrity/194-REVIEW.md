---
phase: 194-delivery-tooling-integrity
reviewed: 2026-12-18T22:16:43Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - scripts/qualify/gate.mjs
  - server.js
  - test/nv4-gate-tree-binding.test.mjs
  - test/nv7-webhook-overlap.test.mjs
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 194: Code Review Report

**Reviewed:** 2026-12-18T22:16:43Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Re-review of the phase 194 gap-closure delta since `50d38b5d` (plans 194-03 NV4 fail-closed seal binding and 194-04 NV7 trigger-wide webhook serialization), covering `scripts/qualify/gate.mjs`, `server.js`, `test/nv4-gate-tree-binding.test.mjs` and `test/nv7-webhook-overlap.test.mjs`.

The prior round's findings are confirmed fixed in the source: the absent-seal fail-open wrapper is gone and an absent/malformed seal now refuses with named problems (`gate.mjs:644-686`); the `git status` call and the direct invocation are wrapped (`:687-699`, `:868-877`); the pinned-files loop is driven from `PINNED_INPUTS` with `Object.hasOwn` (`:674-686`); the hook test-send route delivers through `serializeWebhookWork` (`server.js:10626`); the NV7 suite runs its empty-pass cells before any seeded row, polls the DB state with `waitFor` instead of fixed sleeps, and the duplicated pass comment is gone. The real archived seal carries all eight `PINNED_INPUTS` keys with `missingInputs: []`, so the fail-closed loop does not refuse the legitimate archived seal.

Verification run in this session:
- `node --test test/nv4-gate-tree-binding.test.mjs` → 12 tests / 12 pass / 0 fail.
- `node --test test/nv7-webhook-overlap.test.mjs` → 8 tests / 8 pass / 0 fail.

New defects found in this round:

1. The route's test-send enqueue still happens **outside** the serialized chain, so a pass already queued ahead of the route's delivery unit can select and deliver the just-enqueued test row itself (with the production fetch/clock, ignoring the route's injected test inputs), and the route's own `deliverWebhook` then returns `{skipped:1}` on a stale attempt snapshot.
2. The NV4 untracked-file guard uses `git status --porcelain` without `--untracked-files=normal`. Porcelain honors `status.showUntrackedFiles`, so a common global/repo config (`status.showUntrackedFiles=no`) silently disables the untracked check — I reproduced this empirically: `git status --porcelain -- . ':!.planning'` returned empty for an untracked file after `git config status.showUntrackedFiles no`, and `--untracked-files=normal` restored the report. `assume-unchanged`/`skip-worktree` index flags similarly hide tracked drift from both the `diff` and `status` calls.
3. The CR-03 archive-write guard is scoped to `.planning/milestones/v3.24-phases` only (`ARCHIVE_ROOT`), while its message/usage claims `.planning/milestones/` — a write target under a future or sibling milestone directory would not be refused.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Test-send route enqueues the delivery outside the serialized chain — a queued pass can steal and deliver it with production fetch/clock

**Severity:** WARNING
**File:** `server.js:10606-10629` (enqueue/read at `:10606-10614`, chain enqueue at `:10625-10626`); chain helper at `server.js:4334-4344`

**Issue:** `serializeWebhookWork` only orders the `deliverWebhook` call, not the enqueue that precedes it. The test-send route performs `db.tx(... enqueueWebhookDelivery ...)` and reads the fresh row (status `pending`, `next_attempt_at` NULL ⇒ due) **before** it acquires the chain slot. Any pass already queued ahead of this route's unit — e.g. a 30 s tick or post-commit kick whose `runWebhookDeliveryPassNow` is still waiting behind an earlier pass — will run before the route's unit and its `select * from webhook_deliveries where status in ('pending','failed') and (next_attempt_at is null or next_attempt_at <= ?)` (`server.js:4364-4367`) **will include the route's freshly enqueued test row**. That pass claims it (attempt 0 → 1) and delivers it with `fetchFn = undefined` (production `pinnedFetch`) and `atMs = now()` (real clock), bypassing the route's injected `fetch`/`lookup`/`now`. When the route's queued `deliverWebhook(delivery, …)` then runs, its `d` snapshot still says `attempt: 0` / `status: 'pending'`, the guarded claim (`:4250-4256`) updates 0 rows and returns `{skipped:1}`, and the route only reports whatever `after` reads back.

In production this mostly converges on the same outcome, but the route's injected test controls are silently ignored (and the test-only route can make a **real** outbound request through the background pass — the exact zero-network contract the NV7 suite asserts), the recorded `delivered_at`/`next_attempt_at` come from the wrong clock, and the route's own delivery attempt/failure semantics are lost. The fix in 194-04 widened this window: previously the direct `deliverWebhook` ran immediately after enqueue, whereas now it deterministically yields to any pass already in the chain while the row is already visible.

**Fix:** Do the enqueue, read, and delivery inside one serialized unit:
```js
const result = await serializeWebhookWork(async () => {
  await db.tx(async () => {
    await enqueueWebhookDelivery({ hookId: hook.id, workspaceId: ctx.ws.id, event, subjectId: sampleSubject, ctxJson: JSON.stringify(sampleCtx) });
  }).catch(err => {
    logWarn(`webhook test enqueue hook ${hook.id}: ${err.message}`);
    return null;
  });
  const delivery = await db.get('select * from webhook_deliveries where dedup_key = ?', [`${hook.id}:${event}:${sampleSubject}`]);
  if (!delivery) return { row: null };
  try {
    await deliverWebhook(delivery, atMs, fetchFn, lookup);
  } catch (err) {
    logWarn(`webhook test delivery ${delivery.id}: ${err.message}`);
  }
  return { row: delivery };
});
```
(Handle the enqueue failure with the existing 500 response before queueing, or move the enqueue into the unit and re-check.) Alternatively keep the enqueue outside but pass no visible row to passes: insert the row with a `next_attempt_at` far in the future and have the route's own unit clear it before delivering — the in-unit enqueue is simpler.

### WR-02: NV4 untracked-drift check depends on git config (`status.showUntrackedFiles`) and index flags — the guard silently no-ops

**Severity:** WARNING
**File:** `scripts/qualify/gate.mjs:693-699` (`git status --porcelain`), `:687-691` (`git diff --exit-code`)

**Issue:** `git status --porcelain -- . ':!.planning'` honors the `status.showUntrackedFiles` configuration. A very common global/repo setting (`git config status.showUntrackedFiles no`) makes porcelain print nothing for untracked files, so an untracked `test/rogue.test.mjs` (or any other non-`.planning` file that `npm test`/lint/build would pick up) passes both the `git diff` check (untracked files are not in a diff) and the `git status` check. I verified this empirically in a scratch repo:

```
$ git status --porcelain -- . ':!.planning'                 # after: git config status.showUntrackedFiles no
(empty)
$ git status --porcelain --untracked-files=normal -- . ':!.planning'
?? rogue.txt
```

Relatedly, `git update-index --assume-unchanged <file>` / `--skip-worktree <file>` remove a **tracked, non-pinned** file (e.g. `package.json`, `eslint.config.js`, `test/*.test.mjs`) from both `git diff` and `git status` output while its worktree content is changed (also verified: `git diff --exit-code HEAD` returned 0 with the file modified). Only `PINNED_INPUTS` files are protected by the seal digest comparison, so any other tracked file can drift invisibly this way. `.git/config` lives outside the worktree and is itself invisible to the drift checks.

**Fix:** Pin the untracked mode on the command line so no config can change it, and refuse index-flag hiding:
```js
try {
  if (gitOut(root, ['status', '--porcelain', '--untracked-files=normal', '--', '.', ':!.planning']) !== '') {
    problems.push('untracked or modified files exist outside .planning');
  }
} catch (err) {
  problems.push(`git status failed: ${err && err.message ? err.message : err}`);
}
/* index flags that hide worktree drift from diff/status */
try {
  const flagged = gitOut(root, ['ls-files', '-v', '--', '.', ':!.planning'])
    .split('\n')
    .filter(l => l && /^[a-zS]/.test(l));
  if (flagged.length) problems.push(`index flags hide worktree drift: ${flagged.slice(0, 5).join(', ')}`);
} catch (err) {
  problems.push(`git ls-files failed: ${err && err.message ? err.message : err}`);
}
```
(Note `git ls-files -v` prints a lowercase status letter for `assume-unchanged` entries and `S` for `skip-worktree`.) Also add a test that sets `status.showUntrackedFiles=no` in the temp repo and asserts the untracked drift still refuses.

### WR-03: CR-03 archive guard only covers `.planning/milestones/v3.24-phases`, not `.planning/milestones/` as documented

**Severity:** WARNING
**File:** `scripts/qualify/gate.mjs:109` (`ARCHIVE_ROOT`), `:139-142` (`insideArchive`), `:200` and `:768-770` (message/usage)

**Issue:** `insideArchive` computes `path.relative(ARCHIVE_ROOT, p)` with `ARCHIVE_ROOT = .planning/milestones/v3.24-phases`. The usage text and refusal message say writes "inside `.planning/milestones/`" are refused, but `.planning/milestones/<any-other-dir>` — e.g. the v3.25 archive once phases move there, or the milestones root itself — resolves outside `ARCHIVE_ROOT` and is accepted without `--allow-archive-write`. The guard's stated invariant ("every write target must live outside `.planning/milestones/`") and its implementation disagree; the next milestone archive would be writable (and truncatable) by default.

**Fix:** Check against the milestones root rather than the current archive directory:
```js
const MILESTONES_ROOT = path.join(REPO_ROOT, '.planning', 'milestones');
const insideArchive = p => {
  const rel = path.relative(MILESTONES_ROOT, path.resolve(p));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};
```
(`resolvePhaseDir`/reads keep using the v3.24 `ARCHIVE_ROOT`; only the write guard widens.)

## Info

### IN-01: Test-send route now blocks the HTTP response behind an unbounded pass drain, and `atMs` is captured before the wait

**Severity:** INFO
**File:** `server.js:10624-10626`

**Issue:** The route computes `atMs` (`:10624`) and then awaits its slot on the shared chain. Because a pass drains every due row sequentially and each delivery can take up to `AbortSignal.timeout(10_000)` (plus DNS/SSRF time), a "send test webhook" click queued behind a busy pass can hold the request open for minutes and use a stale `atMs` (affecting `delivered_at`/`next_attempt_at`, and the purge cutoff when a test-injected `now` is provided). The 194-04 plan itself flagged this latency edge as unresolved. This is an accepted tradeoff of serialization, but the stale clock is avoidable: with a token-injected `now` it is a fixed value; for the production path, computing `now()` inside the serialized unit (or right before `deliverWebhook`) keeps the outcome timestamps honest.

**Fix:** Optional: move `const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();` inside the serialized `fn` (after WR-01's in-unit enqueue), so outcome timestamps reflect actual delivery time.

### IN-02: Gitignored files outside `.planning` remain outside the identity binding

**Severity:** INFO
**File:** `scripts/qualify/gate.mjs:687-699`; `.gitignore:1-28`

**Issue:** Neither `git diff` nor `git status --porcelain` report ignored paths. `.gitignore` ignores `node_modules/`, `dist/`, `.env*` and `/data/`; `npm run lint`/`build`/`test` execute code out of `node_modules/.bin` and `dist/`. A modified ignored dependency (e.g. a patched `node_modules/eslint/bin/eslint.js`) would execute inside the gate while `treeIdentityProblems` reports a clean tree. This is outside the literal contract ("no diff … no untracked/modified files") and may be an accepted trust assumption, but it should be stated explicitly rather than implied by "bind the executed working tree".

**Fix:** Document the trust boundary in the gate header/usage (the binding covers git-tracked non-`.planning` content plus the `PINNED_INPUTS` digests; `node_modules`/`dist` are assumed provisioned from the lockfile), or add a lockfile-digest / `npm ci` assertion to the qualification precondition.

---

_Reviewed: 2026-12-18T22:16:43Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
