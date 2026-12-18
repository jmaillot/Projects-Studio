---
phase: 194-delivery-tooling-integrity
plan: 06
subsystem: webhook-delivery
tags: [nv7, webhook, serialization, gap-closure, in01, red-first]
requires: [194-02 webhookDeliveryChain serializer, 194-04 serializeWebhookWork shared helper]
provides: [single-serialized test-send enqueue/read/clock/delivery unit, red-first queued-pass-ahead regression, route-slice atomicity pins]
affects: [server.js test-send route, test/nv7-webhook-overlap.test.mjs]
tech-stack:
  added: []
  patterns: [promise-chain serialization via shared helper, red-first TDD gap closure]
key-files:
  created: []
  modified:
    - server.js
    - test/nv7-webhook-overlap.test.mjs
decisions:
  - "Serialization-only: the route's db.tx(enqueueWebhookDelivery), dedup_key row read, token-gated injectables + atMs, deliverWebhook and outcome read all live in ONE serializeWebhookWork(async () => {...}) unit on the shared webhookDeliveryChain — no lease column, no DDL, no db-adapter change."
  - "IN-01: atMs is computed inside the unit so outcome timestamps reflect actual delivery time while queued."
  - "Enqueue failure inside the unit returns { enqueueFailed: true } and maps to the existing 500 'Could not enqueue the test delivery' response outside the unit."
requirements-completed: [NV7]
metrics:
  duration: ~25 min
  completed: 2026-12-19
status: complete
actuals:
  tokens: 11000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 564c03ee1cb9d8eb065b05cdcf344960d14eab84
plan_head_after: f89930cf
---

# Phase 194 Plan 06: NV7 Gap Closure (queued-pass-ahead route atomicity + in-unit clock) Summary

**The hook test-send route's enqueue, delivery-row read, `atMs` computation, `deliverWebhook` and outcome read now execute in ONE `serializeWebhookWork` unit on the shared `webhookDeliveryChain`, proven by a red-first cell where a pass queued ahead of the route cannot steal the just-enqueued test row.**

## What Was Done

### Task 1 — Red-first queued-pass-ahead cell + in-unit enqueue/read/clock/delivery (tracer, TDD)

1. **RED commit `37285ba5`** — added the named cell `NV7 test-send route: a pass queued ahead cannot steal the just-enqueued test row` (delayed pass A holding the chain, pass B queued behind it via a bounded 75 ms request-ordering settle, route with injected 418, `waitFor` claim poll). Verbatim RED output (pre-fix run, unfixed route):
   ```
   ✖ NV7 test-send route: a pass queued ahead cannot steal the just-enqueued test row (1009.603349ms)
     AssertionError [ERR_ASSERTION]: pass B made zero calls on the route row
     1 !== 0
   ```
   Pass B selected and delivered the route's just-enqueued row before the route acquired its chain slot — gap #2 reproduced exactly as specified (pass B made 1 call; route would report pass B's statusCode instead of the injected 418).
2. **GREEN commit `160096a3`** — restructured the route's `whTestMatch` block in `server.js`: one `const result = await serializeWebhookWork(async () => { ... })` unit now contains `db.tx(enqueueWebhookDelivery)` (try/catch returning `{ enqueueFailed: true }`), the dedup_key delivery-row read, the token-gated `testTokenRejected`/`tokenOk`/`fetchFn`/`lookup` computation, `const atMs = tokenOk && Number.isFinite(body?.now) ? body.now : now();` (IN-01), `deliverWebhook(delivery, atMs, fetchFn, lookup)` in its try/catch, and the outcome row read returning `{ after }`. Outside the unit: `if (!result || result.enqueueFailed) return fail(res, 500, 'webhookError', 'Could not enqueue the test delivery');` then the unchanged 200 JSON response. Route guards, response shape, guarded attempt claim, `AbortSignal.timeout(10_000)`, fire-and-forget pass call sites, and the no-DDL posture untouched. Source pins updated: old exact-string route pin replaced with route-slice pins (`const whTestMatch =` → `const sessionMatch =`) asserting `serializeWebhookWork(async () => {` present and `enqueueWebhookDelivery(`, the dedup_key read, `const atMs =`, `deliverWebhook(delivery, atMs, fetchFn, lookup)` and the outcome read all AFTER the `serializeWebhookWork(` index; exactly one `deliverWebhook(` in the slice; the 500 response remains.

Tracer feedback gate: `<verify>` is fully automated — re-ran end-to-end (NV7 9/9, webhook-delivery + webhook-routes 34/34 combined, lint exit 0) before expanding. ⚡ Verified.

### Task 2 — Route-slice atomicity + in-unit clock pins, full re-verify (commit `f89930cf`)

- Extended route-slice pins: old `serializeWebhookWork(() => deliverWebhook(` shape absent from the slice; `const result = await serializeWebhookWork(async () => {` exact form; `result.enqueueFailed` / `enqueueFailed: true` mapping pinned. Combined with Task 1's slice pins, all Task 2 acceptance assertions are in place (in-unit ordering, single route delivery call, 500 path, guards `sameOrigin(req)`/`canManageProject(project`/`hook.status !== 'active'`, token-gated injectables, response shape, shared helper + tail + wrapper, comment count 1, two fire-and-forget `.catch` sites, route pass call, `delayMs` confined to `webhookTestFetch`, production timeout, no `claimed_until`, `WEBHOOK_TEST_TOKEN` + `passTokenOk`).
- All named NV7 cells present and green: absent-body, delayed fetch, concurrent-pass route cell, new queued-pass-ahead cell, 500-delayed, adjacency, empty input, ordering, source pins.
- One prettier format pass on the test file between verify runs (format-only, included in the commits).

## Verification Results

| Check | Result |
|---|---|
| Pre-fix red run (`node --test test/nv7-webhook-overlap.test.mjs`) | 8 pass / 1 fail — recorded above (RED evidence) |
| `node --test test/nv7-webhook-overlap.test.mjs test/webhook-delivery.test.mjs test/webhook-routes.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | 62 tests / 62 pass / 0 fail, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) |
| `npm run build` | exit 0 |

## Commits

| Task | Commit | Description |
|---|---|---|
| 1 (RED) | `37285ba5` | test(194-06): add red-first NV7 queued-pass-ahead test-send route cell |
| 1 (GREEN) | `160096a3` | fix(194-06): serialize test-send enqueue, row read, clock, and delivery in one chain unit (NV7) |
| 2 | `f89930cf` | test(194-06): pin NV7 test-send route atomicity and in-unit clock |

## Deviations from Plan

None — plan executed exactly as written. Task 2's slice guard/invariant pins were authored in the same edit session as Task 1's pin rewrite; they are split across the GREEN and Task 2 commits as committed (Task 2 commit carries the old-shape-absence / result-form / enqueueFailed additions).

## Flagged Assumptions (carried, unresolved — for review)

1. **NV7 unclassified edge coverage:** the enqueue-error injection, failure-path variants and ordering interactions beyond the existing adjacency/empty/ordering cells remain unresolved; the route-atomicity edge is closed here.
2. **NV4 concurrency:** gate identity check remains a pre-execution snapshot with no tree/cross-process lock; untouched by this plan.
3. **Cross-process scope:** serialization is in-process via the module-level promise chain (single-instance deployment, `docs/DEPLOY.md`); no lease column.
4. **Test-send latency:** the route's response now waits behind any in-flight chain work (it already awaited its own delivery); post-commit kick and 30 s tick stay fire-and-forget with `.catch`.
5. **Queue-ordering settle:** the red-first cell's 75 ms settle only sequences pass B ahead of the route request; the fixed behavior is order-insensitive.

## Documented Carve-Outs

- `test/release-identity.test.mjs` pre-existing failure (3 `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md`) — out of scope per plan, untouched; the gate used targeted suites + lint/format/build, not full `npm test`.
- Release tagging deferred to Phase 196: no `package.json` bump, no tag created.

## Known Stubs

None — no placeholder values, no unwired data paths, no skipped tests (`0 skip / 0 todo`).

## Self-Check: PASSED

- Commits `37285ba5`, `160096a3`, `f89930cf` present in `git log`.
- Files exist: `server.js`, `test/nv7-webhook-overlap.test.mjs` (modified, committed clean).
