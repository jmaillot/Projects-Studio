---
phase: 194-delivery-tooling-integrity
plan: 02
subsystem: webhook-delivery
tags: [nv7, webhook, serialization, red-first]
requires: [emailDeliveryChain idiom (server.js:4475-4483), webhookTestFetch stub, /api/internal/webhook-pass route]
provides: [webhookDeliveryChain serialized pass wrapper, webhookTestFetch delayMs test-only knob, NV7 regression suite]
affects: [server.js webhook delivery engine, test/nv7-webhook-overlap.test.mjs]
tech-stack:
  added: []
  patterns: [module-level promise-chain pass serialization (emailDeliveryChain mirror), bounded finite delayMs test stub hold]
key-files:
  created: [test/nv7-webhook-overlap.test.mjs]
  modified: [server.js]
decisions:
  - Q3 serialization-only: webhookDeliveryChain promise chain mirrors emailDeliveryChain; no lease column, no DDL, no db-adapter.mjs change (single-instance deployment per docs/DEPLOY.md)
  - delayMs knob lives only in webhookTestFetch (finite, non-negative, clamped to 10 000 ms); production pinnedFetch + AbortSignal.timeout(10_000) untouched
  - Q1 carve-out: test/release-identity.test.mjs CHANGELOG-link failure is pre-existing and NOT fixed here (same carve-out as phases 191-193)
metrics:
  duration: 5 min
  completed: 2026-12-18
status: complete
actuals:
  tokens: 29000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: ade4194e6c51914b9062db2cbfa18aa993cc5cc4
plan_head_after: 7b34d253fc1379b33fa0035c8fd87aabb5190f14
estimate:
  tokens: 33143
  tasks: 2
---

# Phase 194 Plan 02: NV7 Webhook Delivery Claim-Overlap Serialization Summary

**One-liner:** Webhook delivery passes serialized on a module-level `webhookDeliveryChain` promise chain (mirroring `emailDeliveryChain`) with a red-first delayed-stub overlap suite proving pass B can neither re-claim/double-send an in-flight delivery nor drop the first claimant's outcome.

## Red-First Evidence (before the serializer)

After adding the `delayMs` knob + `test/nv7-webhook-overlap.test.mjs` but before `webhookDeliveryChain`:

```
✖ NV7 delayed fetch: a second concurrent pass cannot re-claim or double-send an in-flight delivery (1503.866943ms)
  AssertionError [ERR_ASSERTION]: pass B sent zero POSTs (no re-claim, no double-send)
  1 !== 0   actual: 1, expected: 0
```

The actual defect reproduced: pass B re-selected the row (status still `pending` during pass A's held fetch), re-claimed it via the guarded attempt bump (row attempt reached 2), and sent a duplicate POST.

## Tasks Completed

| Task | Commit | Content |
|------|--------|---------|
| 1a (RED) | `a00ad930` | `webhookTestFetch` bounded finite non-negative `delayMs` hold (cap 10 000 ms, after `calls.push`, before throw/Response) + contract comment; red-first delayed 200-overlap cell |
| 1b (GREEN) | `c8a18c3b` | `let webhookDeliveryChain = Promise.resolve()` + `runWebhookDeliveryPass(opts)` wrapper (rejection-suppressing `.then(() => {}, () => {})` tail) + renamed `runWebhookDeliveryPassNow` body; three call sites (route `:8217`, post-commit kick `:14663`, 30 s tick `:17625`) unchanged |
| 2 | `7b34d253` | Expansion pins: 500-delayed outcome, adjacency boundary, empty pass tally, FIFO ordering + equal-`created_at` rows, source pins |

## Verification Results

- `node --test test/nv7-webhook-overlap.test.mjs` — 6/6 pass (RED pre-fix, GREEN post-fix)
- `node --test test/nv7-webhook-overlap.test.mjs test/webhook-delivery.test.mjs test/token-gate-pins.test.mjs test/pass-token.test.mjs` — **46 tests / 46 pass / 0 fail / 0 skipped**, exit 0 (existing concurrent cell `:194-207` green)
- `npm run lint` exit 0; `npm run format:check` exit 0 (one prettier fix-up pass on the new test file per commit, before its commit); `npm run build` exit 0
- Full `npm test` NOT used as the gate per Q1: `test/release-identity.test.mjs` fails at HEAD on the three `CHANGELOG.md` links to `.planning/v3.30-MILESTONE-AUDIT.md` (moved by archive commit `b6cfeef4`) — documented pre-existing carve-out, out of scope, not fixed here.

## Q3 Serialization-Only Decision

`webhookDeliveryChain` mirrors the Phase 91 `emailDeliveryChain` idiom exactly; no lease column, no `claimed_until` DDL (pinned absent), no `db-adapter.mjs` change, no `deliverWebhook` claim-logic change. Documented single-instance deployment (`docs/DEPLOY.md:2035-2065`) makes per-process serialization complete for every pass source. A lease variant remains a follow-up only if multi-instance deployment is ever documented.

## Flagged Edge Assumptions (pinned in Task 2)

- **Adjacency:** `next_attempt_at === now` is due (`<=` predicate unchanged), `now+1` is not; distinct due rows stay separate rows, each delivered once.
- **Empty:** a pass with no due rows resolves 200 with a zero-count tally (`due/delivered/failed` all 0) and does not poison the chain; absent body fields resolve as an empty payload via `readJson(req).catch(() => ({}))`.
- **Ordering:** FIFO by invocation order (pass B queued behind pass A resolves only after A's hold, `bElapsed >= 500`, 0 calls); SQL `order by created_at` tie order is unspecified and not asserted — equal-`created_at` rows both deliver exactly once.
- **NV4 concurrency (194-01, cross-ref):** gate identity check is a pre-execution snapshot; unchanged by this plan.

## Deviations from Plan

None — plan executed exactly as written. One format-only prettier reflow of the new test file before each test commit (house format:check gate).

## Known Stubs

None — no stubs, no skipped tests, no unrun `<verify>` steps.

## Threat Mitigations Applied

- T-194-02: serialization closes the same-tick re-claim/double-send window; 200/500 outcome writes asserted applied exactly once with `attempt = 1`.
- T-194-05: `delayMs` is test-only (stub slice pinned via source-pin test), finite non-negative guarded, clamped to 10 000 ms; route remains `WEBHOOK_TEST_TOKEN` + `passTokenOk` gated; production `pinnedFetch` keeps `AbortSignal.timeout(10_000)`.
- T-194-SC: zero package installs; `package.json` untouched.

## Self-Check: PASSED

- `test/nv7-webhook-overlap.test.mjs` exists (FOUND); commits `a00ad930`, `c8a18c3b`, `7b34d253` all in `git log` (FOUND); measured 3 commits from `ade4194e..7b34d253`.
