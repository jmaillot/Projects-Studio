---
phase: 191-postgresql-transaction-semantics
plan: 01
subsystem: db-adapter / test-infrastructure
tags: [postgresql, transactions, async-local-storage, live-pg, NV1]
requires: [db-adapter.mjs pg facade, test/helpers/server.mjs freePort/withPg/dropPgSchema, docker postgres:17-alpine]
provides: [test/helpers/pg-live.mjs livePgGate/startLivePg/withLivePg harness, ambient pg tx client in db-adapter.mjs, NV1 live regression cells]
affects: [191-02 (reuses harness + suite for NV6 HTTP cells), phases 192-195 (nv-postgres-harness reuse)]
tech-stack:
  added: [] # zero new dependencies (node:async_hooks built-in only)
  patterns: [AsyncLocalStorage ambient tx client, D-08 env-gated live-pg cells, deferred-barrier deterministic concurrency test]
key-files:
  created:
    - test/helpers/pg-live.mjs
    - test/pg-tx-semantics.test.mjs
  modified:
    - db-adapter.mjs
key-decisions:
  - "NV1 fixed at the adapter seam (AsyncLocalStorage ambient client), not per-call-site scope threading — one seam covers all 39 module-level-only tx bodies plus their helper trees"
  - "GREEN commit uses fix(191-01) scope per the plan-mandated message (TDD gate table nominally feat) — RED test(191-01) commit precedes it"
  - "No REFACTOR commit — implementation landed minimal (17 net lines in db-adapter.mjs), no cleanup needed"
  - "Harness errors attach { cause: err } to satisfy the repo's preserve-caught-error lint rule while staying DSN-safe"
  - "Full default npm test shows 1 pre-existing failure (release-identity CHANGELOG links broken by archive commit b6cfeef4, before plan base ddfea806) — out of scope, logged to deferred-items.md"
requirements-completed: [NV1]
commits: 3
plan_head_before: ddfea80665ea9bdb7b6c138cd6b165dc634ca05e
plan_head_after: 0ba8888e1ab98a977db5e14d1dfcc46152c85450
estimate:
  tokens: 54000
actuals:
  tokens: 6000 # chars/4 over the realized diff (391 insertions / 4 deletions across 3 files)
  tasks: 2
  commits: 3
duration: 5 min
completed: 2026-12-18
status: complete
coverage:
  - deliverable: "NV1 rollback: module-level facade write inside db.tx is rolled back on mid-tx throw"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV1: mid-tx throw rolls back every module-level facade write on live pg"
        status: pass
    human_judgment: false
  - deliverable: "NV1 isolation: concurrent tx bodies keep separate ALS-scoped clients; uncommitted writes invisible to other connections until commit"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV1: concurrent tx bodies do not interleave (ambient write invisible until commit)"
        status: pass
    human_judgment: false
  - deliverable: "NV1/NV6 rollback consistency: doc update + syncTaskFts commit and roll back together on live pg"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV1/NV6: rollback keeps workspaces doc and task_search_projection consistent"
        status: pass
    human_judgment: false
  - deliverable: "Live-PG harness: disposable postgres:17-alpine boot/teardown, supplied-URL mode, DSN-safe errors"
    verification:
      - kind: command
        ref: "PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs → 3/3 pass, no leaked ps-pg-live-* containers"
        status: pass
      - kind: command
        ref: "POSTGRES_TEST_URL=... node --test test/pg-tx-semantics.test.mjs → 3/3 pass with zero ps-pg-live spawn"
        status: pass
    human_judgment: false
  - deliverable: "Default suite isolation: no-gate run skips all live cells, exit 0, zero Docker"
    verification:
      - kind: command
        ref: "node --test test/pg-tx-semantics.test.mjs (no env) → 3 skipped / 0 fail / exit 0"
        status: pass
    human_judgment: false
  - deliverable: "NV1 adjacency edge (flagged backstop): a tx started immediately after commit/rollback sees only committed state; no async-context continuation queries the next tx's client"
    human_judgment: true
    rationale: "Backstop predicate not covered by a dedicated cell in this plan's tasks; partially evidenced by the isolation cell (separate clients, no cross-routing) and the rollback cell (clean post-rollback state). Verifier may classify or request an explicit adjacency cell."
  - deliverable: "NV1 empty edge (flagged backstop): zero-write tx commits cleanly; empty result sets return undefined/[] through the facade inside a tx"
    human_judgment: true
    rationale: "Backstop predicate not covered by a dedicated cell in this plan's tasks; the control path of the rollback cell (successful zero-throw tx) partially evidences clean commit. Verifier may classify."
  - deliverable: "NV1 ordering edge (flagged backstop): facade statements inside one tx execute in call order on the single checked-out client, visible only after commit"
    human_judgment: true
    rationale: "Backstop predicate not covered by a dedicated cell in this plan's tasks; single-client serialization is implied by the passing isolation/rollback cells. Verifier may classify."
---

# Phase 191 Plan 01: PostgreSQL Transaction Semantics — NV1 Ambient Tx Client Summary

**NV1 fixed at the adapter seam: module-level `db.get`/`db.run`/`db.all` inside a PostgreSQL `db.tx` now join the checked-out transaction client via `AsyncLocalStorage`, proven red-first against a live disposable `postgres:17-alpine` container.**

## Accomplishments

- **NV1 red-first rollback cell** (`test/pg-tx-semantics.test.mjs`): a `db.tx` callback inserting through module-level `adapter.run` then throwing left the row committed on the unfixed tree (`['gone','keep']` observed — the exact scope-bypass defect). After the fix the row is absent and the "keep" control row survives, matching the SQLite rollback pin.
- **Ambient tx client** (`db-adapter.mjs`): module-level `txClient = new AsyncLocalStorage()` + one shared `ambientQuery` helper resolving `txClient.getStore() ?? pool` through `pgRewrite`; `pgGet`/`pgAll`/`pgRun` routed through it with return shapes unchanged; `pgTx` wraps `fn(scope)` in `txClient.run(client, ...)` — begin/commit/rollback flow and `finally` release untouched. No module-global client variable; SQLite path and `backendKind` dispatch untouched.
- **Reusable live-PG harness** (`test/helpers/pg-live.mjs`): `livePgGate()` (POSTGRES_TEST_URL supplied / PG_LIVE=1 container / disabled), lazy `startLivePg()` (unique `ps-pg-live-<pid>-<rand>` name, `freePort()` loopback port, `execFile` args array, 30 s readiness deadline at 200 ms, idempotent `docker rm -f` teardown, DSN-safe errors), optional `withLivePg()`. Zero I/O or Docker work at import.
- **Concurrent-tx isolation cell**: two overlapping `adapter.tx` bodies hold on a deterministic deferred barrier (no timers); an external `withPg` connection sees zero uncommitted rows while both are open; after release exactly one rejects and the table holds only the committed row.
- **Doc+FTS rollback-consistency cell** (NV1/NV6 backstop): a forced-throw tx leaves `workspaces.doc`/`revision` unchanged and `task_search_projection` at zero rows; the non-throwing twin commits doc + projection together (exactly `t-new`) and `searchTasks(wsId, searchTerms('zephyr'))` finds it.

## Red-First Evidence (before the adapter fix)

Command: `PG_LIVE=1 node --test --test-reporter=tap --test-reporter-destination=stdout --test-name-pattern='NV1' test/pg-tx-semantics.test.mjs`

- RED observed at commit `19e6368a` (test + harness only, `db-adapter.mjs` untouched): the target cell `NV1: mid-tx throw rolls back every module-level facade write on live pg` failed with `AssertionError: the rejected tx must leave zero module-level facade writes on live pg` — actual `['gone', 'keep']`, expected `['keep']` (exit 1).
- Evidence validated: `gsd_run check tdd-red-evidence` → **RED_EVIDENCE_OK** (`target_test_failed`, exit 1) — GREEN authorized.
- GREEN observed at `d1ef1b8a`: same cell passes (1/1), container torn down, zero leaked containers.

## Verification Results

| Check | Result |
|-------|--------|
| `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | 3/3 pass, 0 skipped, exit 0; no `ps-pg-live-*` container leaked |
| `POSTGRES_TEST_URL=<live-url> node --test test/pg-tx-semantics.test.mjs` | 3/3 pass without spawning Docker (only the supplied server was up) |
| `node --test test/pg-tx-semantics.test.mjs` (no gate env) | 3 skipped / 0 fail / exit 0, zero Docker activity |
| `node --test test/db-adapter.test.mjs test/tx-scope-residual.test.mjs test/static-db-audit.test.mjs` | 40 tests / 39 pass / 0 fail / 1 skipped (pg-gated sibling), exit 0 — SQLite rollback control, static scope pins, awaited-facade audit, deps pin all green |
| `npm run lint` | exit 0 |

## TDD Gate Compliance

- RED: `test(191-01): add live pg harness and red-first NV1 rollback cell` (`19e6368a`) — target test failed intentionally, evidence verified `RED_EVIDENCE_OK`.
- GREEN: `fix(191-01): route module-level pg facade calls through the ambient tx client (NV1)` (`d1ef1b8a`) — plan-mandated message uses `fix(` scope (the generic TDD table nominally says `feat(`); the RED→GREEN ordering and test-first discipline are intact.
- REFACTOR: no commit — implementation was minimal, no cleanup needed.
- `workflow.tdd_mode` is `false` in this project; gates validated manually as above.

## Deviations from Plan

1. **[Rule 3 - Blocker] `preserve-caught-error` lint errors on the new harness**
   - **Found during:** Task 1 GREEN verification (`npm run lint`)
   - **Issue:** The two DSN-safe re-throws in `test/helpers/pg-live.mjs` (docker-run failure, readiness timeout) tripped the repo's `preserve-caught-error` ESLint rule (2 errors).
   - **Fix:** Attached `{ cause: err }` to both thrown errors — messages still name only the failure class or `err.code`, no DSN.
   - **Files modified:** `test/helpers/pg-live.mjs` (included in the GREEN fix commit `d1ef1b8a`)
   - **Verification:** `npm run lint` exit 0; harness still boots and tears down live (re-run 1/1 pass).

Total deviations: 1 auto-fixed (Rule 3). **Impact:** none — lint-compliance detail on the new helper only.

## Threat Model Mitigations Applied

- **T-191-01** (Tampering, high): `pgTx` wraps `fn(scope)` in `txClient.run(client, ...)`; `pgGet`/`pgAll`/`pgRun` resolve through one `ambientQuery` helper (`txClient.getStore() ?? pool`); the live rollback cell asserts a module-level write is rolled back on a mid-tx throw. ✅ in tree.
- **T-191-02** (Tampering/Info Disclosure, high): ambient client is `AsyncLocalStorage` (never a module-global variable); checked-out client kept and released in `finally`; the concurrent-tx cell proves no interleaving or cross-client routing via deterministic barrier + external connection. ✅ in tree.
- **T-191-SC** (supply chain): zero package installs; runtime deps unchanged (deps-pin test still green in the quick suite). ✅.

## Known Stubs

None — no stubs, placeholders, or unwired data sources in the touched files.

## Issues Encountered

- **Pre-existing suite failure (out of plan scope, logged to `deferred-items.md`):** the full default `npm test` at the final plan HEAD reads **3843 tests / 3805 pass / 1 fail / 37 skipped** — the single failure is `test/release-identity.test.mjs:77` (CHANGELOG relative-link resolution): 3 CHANGELOG.md links point at `.planning/v3.30-MILESTONE-AUDIT.md`, which archive commit `b6cfeef4` moved to `.planning/milestones/` BEFORE this plan's base (`ddfea806`; file already absent at base, so not caused by this plan's changes). All plan-relevant suites are green: live-PG 3/3, quick default subset 39/0-fail, lint 0. The link fix is queued in `deferred-items.md` for the orchestrator.

None beyond that. Node 24's default `spec` reporter on piped output required `--test-reporter=tap --test-reporter-destination=stdout` for the TAP-parseable RED evidence record (tooling note, not a defect).

## Next

Ready for 191-02 (NV6 doc-PUT revision guard — reuses this harness and suite).
