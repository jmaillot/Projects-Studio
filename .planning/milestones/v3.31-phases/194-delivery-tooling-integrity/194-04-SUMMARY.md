---
phase: 194-delivery-tooling-integrity
plan: 04
subsystem: webhook-delivery
tags: [nv7, webhook, serialization, gap-closure, test-hygiene]
requires: [194-02 webhookDeliveryChain serializer]
provides: [serializeWebhookWork(fn) shared chain gate, trigger-wide NV7 serialization, race-free NV7 suite]
affects: [server.js webhook delivery engine, test/nv7-webhook-overlap.test.mjs]
tech-stack:
  added: []
  patterns: [promise-chain serialization via shared helper]
key-files:
  created: []
  modified:
    - server.js
    - test/nv7-webhook-overlap.test.mjs
decisions:
  - "Serialization-only: the test-send route's deliverWebhook call is wrapped in serializeWebhookWork on the existing webhookDeliveryChain — no lease column, no DDL, no db-adapter change."
  - "Rejection-suppressing tail relocated from the pass wrapper onto the shared serializeWebhookWork helper (invariant kept, pinned on the helper slice)."
  - "WR-05 fixed by ordering, not injection: uninjected absent-body passes run as the first cell while zero hook/delivery rows exist."
  - "WR-06 fixed via bounded waitFor poll on the claimed attempt === 1 state (25 ms interval, 5 s cap); sleep survives only inside waitFor."
metrics:
  duration: ~35 min
  completed: 2026-12-18T22:00:29Z
status: complete
actuals:
  tokens: 9200
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 60093c16615f9a606d87cc525a85c8bba1b0a50d
plan_head_after: 47d362c5
requirements: [NV7]
---

# Phase 194 Plan 04: NV7 Gap Closure (test-send serialization + suite hygiene) Summary

**Trigger-wide NV7 serialization: `serializeWebhookWork(fn)` now gates every `deliverWebhook` caller — the hook test-send route delivers on the same `webhookDeliveryChain` as delivery passes, with a red-first overlap regression proving a concurrent pass cannot re-claim or double-send an in-flight test delivery.**

## What Was Done

### Task 1 — Red-first test-send overlap cell + serializeWebhookWork helper (tracer)

1. **RED commit `cf2cebc8`** — added the named cell `NV7 test-send route: a concurrent pass cannot re-claim or double-send an in-flight test delivery` plus helpers `postTest` (owner cookie + `x-webhook-token`, same shape as `test/webhook-routes.test.mjs`), `deliveryRowByHook`, and the bounded `waitFor` poll. Verbatim RED output (pre-fix run, unfixed route):
   ```
   ✖ NV7 test-send route: a concurrent pass cannot re-claim or double-send an in-flight test delivery (1008.49ms)
     AssertionError [ERR_ASSERTION]: pass B sent zero POSTs (no re-claim, no double-send)
     1 !== 0
   ```
   Pass B re-selected the still-pending route delivery, re-claimed it (attempt 1→2) and double-sent — WR-04 reproduced exactly as specified.
2. **GREEN commit `296bb4c0`** — extracted `function serializeWebhookWork(fn)` in `server.js` (chain + rejection-suppressing tail moved onto the helper), rewrote `runWebhookDeliveryPass` to `return serializeWebhookWork(() => runWebhookDeliveryPassNow(opts));`, and replaced the route's direct `await deliverWebhook(delivery, atMs, fetchFn, lookup)` with `await serializeWebhookWork(() => deliverWebhook(delivery, atMs, fetchFn, lookup))` inside the existing try/catch. Source pins updated: wrapper slice asserts `serializeWebhookWork(() => runWebhookDeliveryPassNow(opts))` and no longer carries the tail; the tail pattern is pinned on the new `serializeWebhookWork` slice. Post-fix: pass B records 0 calls / `due: 0` / `delivered: 0`; route returns `{ ok: true, statusCode: 200 }`; row delivered at attempt 1.

Tracer feedback gate: `<verify>` is fully automated — re-ran end-to-end (NV7 7/7, webhook-delivery + webhook-routes 32/32 combined run, lint, format) before expanding to Task 2. ⚡ Verified.

### Task 2 — Suite hygiene (WR-05/WR-06), extended pins, IN-01 (commit `47d362c5`)

- **WR-05:** the uninjected `trigger({})` / `trigger({ now: NOW })` assertions moved into a new named first cell (`NV7 absent-body empty pass…`) declared before every cell that seeds rows — zero due/delivered/failed, zero calls, no hook/delivery row exists when they run, no real DNS/timers, no mid-suite purge. All seeded cells inject `now`/`fetch`/`lookup`.
- **WR-06:** every fixed `await sleep(200)` (overlap, 500-delayed, ordering cells) replaced with `await waitFor(() => deliveryRow('<id>')?.attempt === 1)`; the test-send cell already used the claim poll. `sleep` survives only inside `waitFor`; elapsed assertions (`elapsedA >= 800`, `bElapsed >= 500`) kept intact.
- **IN-01:** stale duplicated `One delivery pass over webhook_deliveries…` comment removed from `server.js`; occurrence count pinned to 1 in the source-pins cell (accurate copy remains above `runWebhookDeliveryPassNow`).
- **Pins extended:** `function serializeWebhookWork(` exists; wrapper contains `serializeWebhookWork(() => runWebhookDeliveryPassNow(opts))` and no `.then(` tail; tail pattern matches the helper slice; route slice contains `serializeWebhookWork(() => deliverWebhook(delivery, atMs, fetchFn, lookup))`; comment count 1; existing invariants kept (2 `runWebhookDeliveryPass().catch` fire-and-forget sites, route pass call, `delayMs` confined to `webhookTestFetch`, `AbortSignal.timeout(10_000)` in `deliverWebhook`, no `claimed_until` in the DDL, `WEBHOOK_TEST_TOKEN` + `passTokenOk` guard).

## Verification Results

| Check | Result |
|---|---|
| `node --test test/nv7-webhook-overlap.test.mjs test/webhook-delivery.test.mjs test/webhook-routes.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` | 61 tests / 61 pass / 0 fail, exit 0 |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 (`All matched files use Prettier code style!`) |
| `npm run build` | exit 0 (`✓ built in 422ms`; pre-existing INEFFECTIVE_DYNAMIC_IMPORT notice, unrelated) |
| Pre-fix red run (`node --test test/nv7-webhook-overlap.test.mjs`) | 6 pass / 1 fail — recorded above (RED evidence) |

## Commits

| Task | Commit | Description |
|---|---|---|
| 1 (RED) | `cf2cebc8` | test(194-04): add red-first NV7 test-send route overlap regression |
| 1 (GREEN) | `296bb4c0` | fix(194-04): serialize test-send webhook delivery through the webhook chain (NV7) |
| 2 | `47d362c5` | test(194-04): harden NV7 overlap cells and pin trigger-wide serialization |

## Deviations from Plan

None — plan executed exactly as written. One in-flight correction during Task 1 (removed a stray extra argument from the first `waitFor` call before any run) is not a deviation; the `waitFor` helper kept its planned `(pred, ms = 5000)` signature.

## Flagged Assumptions (carried, unresolved — for review)

1. **Cross-process scope:** serialization is in-process via the module-level promise chain, matching the documented single-instance deployment (`docs/DEPLOY.md`). Multi-process PostgreSQL deployments are out of scope; no lease column added.
2. **Test-send latency:** the test-send route already awaited its own delivery; queueing through `serializeWebhookWork` may make it wait behind in-flight chain work. It was never a fire-and-forget path; the post-commit kick and 30 s tick remain `runWebhookDeliveryPass().catch(...)` fire-and-forget.
3. **WR-05 empty-pass timing:** with zero seeded rows the uninjected pass selects nothing due — no `ssrfOk` lookup, no outbound fetch; the only wall-clock dependence is an empty retention purge.

## Documented Carve-Outs

- `test/release-identity.test.mjs` pre-existing failure (3 `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md`) — out of scope per plan, untouched; the plan gate used targeted suites + lint/format/build, not full `npm test`.
- Release tagging deferred to Phase 196: no `package.json` bump, no tag created.

## Known Stubs

None — no placeholder values, no unwired data paths, no skipped tests (`0 skip / 0 todo`).

## Self-Check: PASSED

- Commits `cf2cebc8`, `296bb4c0`, `47d362c5` present in `git log`.
- Files exist: `server.js`, `test/nv7-webhook-overlap.test.mjs` (modified, committed clean).
