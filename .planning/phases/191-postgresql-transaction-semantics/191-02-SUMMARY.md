---
phase: 191-postgresql-transaction-semantics
plan: 02
subsystem: server / doc-PUT / test-infrastructure
tags: [postgresql, optimistic-concurrency, revision-predicate, NV6, live-pg, TDD]
requires: [191-01 ambient tx client + test/helpers/pg-live.mjs harness + test/pg-tx-semantics.test.mjs suite, test/helpers/server.mjs startServer/signup/login]
provides: [authoritative doc-PUT revision predicate with conflict-before-side-effects path, NV6 live regression cells (concurrent winner election + stale-retry idempotency), static pins for predicate ordering and ambient pg facade]
affects: [phase 196 close ledger (mcp.js writeDoc / server.js updateDoc cross-writer observation), future doc-write call sites reusing the predicate pattern]
tech-stack:
  added: [] # zero new dependencies (fix uses existing code and Node built-ins)
  patterns: [conditional UPDATE `where id = ? and revision = ?` as authoritative guard, external `for update` row lock for deterministic race reproduction in tests, conflict-before-side-effects tx ordering]
key-files:
  created: []
  modified:
    - server.js
    - test/pg-tx-semantics.test.mjs
    - test/static-db-audit.test.mjs
key-decisions:
  - "Deterministic race reproduction: the cell holds an external `for update` row lock while both PUTs are in flight, so both writers cross the JS compare while parked at their UPDATE — without it, loopback latency deterministically serializes the pair and the race never materializes (plain Promise.all passed 4/4 on the unfixed tree)"
  - "RED test commit uses the plan-mandated message test(191-02); GREEN uses fix(191-02) per the plan action text"
  - "No pg-only `for update` lock added to server.js — the revision predicate is the authoritative portable guard (per plan and research Pattern 2)"
  - "Pre-existing npm-test failure (release-identity CHANGELOG links, broken by archive commit b6cfeef4 before plan base) noted, NOT fixed — out of plan scope, already queued in deferred-items.md"
requirements-completed: [NV6]
commits: 4
plan_head_before: 405a6c959ab03bbd5916e97f0da1985142cf05a3
plan_head_after: f3144ab494ee0bae0a9e2d92ce1ee7dd20da5786
estimate:
  tokens: 50400
actuals:
  tokens: 16000 # chars/4 over the realized diff (248 insertions / 2 deletions across 3 files)
  tasks: 3
  commits: 4
duration: 20 min
completed: 2026-12-18
status: complete
coverage:
  - deliverable: "NV6 concurrent winner election: two same-revision PUTs on live pg elect exactly one 200 + one 409 workspaceChanged with fresh revision R+1; stored revision R+1, exactly one racer task, projection matches stored doc"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV6: concurrent same-revision doc PUTs elect one winner"
        status: pass
      - kind: command
        ref: "RED: same cell failed on unfixed tree with [200, 200] / stored R+2 (log /tmp/opencode/p191-02-red-nv6.log, RED_EVIDENCE_OK)"
        status: pass
    human_judgment: false
  - deliverable: "NV6 stale-retry idempotency: replaying a committed revision returns 409 workspaceChanged with fresh R+1 and zero doc/revision/projection changes"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV6: retrying a stale revision is refused idempotently without side effects"
        status: pass
    human_judgment: false
  - deliverable: "NV6 rollback consistency (doc + task_search_projection commit/roll back together; non-throwing twin commits both, searchTasks finds the new task)"
    verification:
      - kind: tests
        ref: "test/pg-tx-semantics.test.mjs#NV1/NV6: rollback keeps workspaces doc and task_search_projection consistent (from 191-01, re-verified green)"
        status: pass
    human_judgment: false
  - deliverable: "Static pins: doc-PUT conditional update + changes === 0 before syncTaskFts/webhook/email claims + fresh-revision select; pg facade ambient-client routing (pgGet/pgAll/pgRun via ambientQuery, pgTx via txClient.run)"
    verification:
      - kind: tests
        ref: "test/static-db-audit.test.mjs#doc-PUT update carries the revision predicate before index writes (NV6)"
        status: pass
      - kind: tests
        ref: "test/static-db-audit.test.mjs#pg facade consults the AsyncLocalStorage ambient client (NV1, 191-01 pin)"
        status: pass
    human_judgment: false
  - deliverable: "SQLite regression suites (doc-put-merge-integrity, static-db-audit, tx-scope-residual) stay green"
    verification:
      - kind: command
        ref: "node --test test/doc-put-merge-integrity.test.mjs test/static-db-audit.test.mjs test/tx-scope-residual.test.mjs → 26 pass / 0 fail"
        status: pass
    human_judgment: false
  - deliverable: "Live suite green end-to-end with container teardown; default suite isolated from live pg"
    verification:
      - kind: command
        ref: "PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs → 5/5 pass, 0 leaked ps-pg-live-* containers"
        status: pass
      - kind: command
        ref: "npm test → 3847 tests / 3807 pass / 1 fail (pre-existing release-identity link, see Issues) / 39 skipped; live cells skipped, zero Docker daemon activity"
        status: pass
    human_judgment: false
  - deliverable: "lint / format:check / build exit 0"
    verification:
      - kind: command
        ref: "npm run lint && npm run format:check && npm run build → all exit 0"
        status: pass
    human_judgment: false
  - deliverable: "NV6 idempotency edge (flagged backstop): losing payload retried indefinitely never applies duplicate webhook/email/index side effects"
    human_judgment: true
    rationale: "Covered for the immediate stale-retry case by the dedicated cell (projection rows byte-identical after replay); N-retry and webhook/email claim-row assertions were not separately pinned — webhook/email tables untouched implied by doc unchanged + no new PUT accepted. Verifier may classify or request an extended loop cell."
  - deliverable: "NV6 concurrency edge (flagged backstop): 3+ same-revision concurrent PUTs still elect exactly one winner"
    human_judgment: true
    rationale: "The live cell pins the two-request race; the 3+ writer case follows from the same per-row predicate re-evaluation but has no dedicated cell. Verifier may classify or request an N-writer cell."
---

# Phase 191 Plan 02: PostgreSQL Transaction Semantics — NV6 Doc-PUT Revision Guard Summary

**NV6 fixed red-first: the doc-PUT update is now authoritative (`and revision = ?`), a 0-row conflict returns 409 `workspaceChanged` with the fresh revision BEFORE any index/webhook/email side effect, and concurrent same-revision PUTs on live PostgreSQL elect exactly one winner — proven against a disposable `postgres:17-alpine` container.**

## Accomplishments

- **Red-first concurrent cell** (`test/pg-tx-semantics.test.mjs#NV6: concurrent same-revision doc PUTs elect one winner`): on the unfixed tree it failed with `[200, 200]` and stored revision R+2 — the loser's unguarded UPDATE re-applied after the winner committed, wholesale-overwriting racer one's task (the exact lost update). After the fix: `[200, 409]`, 409 body `code === 'workspaceChanged'` with fresh revision R+1, stored revision R+1, exactly one racer task persisted, and `task_search_projection` matching the stored doc with no row for the absent racer's task.
- **Authoritative predicate** (`server.js` doc-PUT tx): conditional `update workspaces set doc = ?, revision = revision + 1, updated_at = ? where id = ? and revision = ?`; the `upd.changes === 0` branch reads the fresh revision via module-level `db.get` (joins the 191-01 ambient tx client), sets `refusal.code`/`refusal.revision`, and returns null BEFORE `syncTaskFts`, `enqueueWebhookDeliveries`, and `queueNotifEmails`. No pg-only `for update` lock added — the predicate is the portable authoritative guard; route preamble, `docFromClient`, fast-path JS compare, post-tx sentinels and the 200 payload contract unchanged.
- **Stale-retry idempotency cell**: replaying the exact committed PUT payload at revision R returns 409 `workspaceChanged` with revision R+1; stored doc string, revision, and projection row list are byte-identical before and after the replay (zero duplicate side effects).
- **Rollback-consistency twin re-verified**: the 191-01 forced-throw cell stays green and its non-throwing twin commits doc + projection together with `searchTasks` finding the new task (assertions already complete — not weakened).
- **Static pins** (`test/static-db-audit.test.mjs`): (a) the doc-PUT slice pins the conditional update string, the `changes === 0` check preceding `syncTaskFts(`/`enqueueWebhookDeliveries(`/`queueNotifEmails(`, and the fresh-revision select; (b) the db-adapter pin asserts the `AsyncLocalStorage` import, `txClient.getStore() ?? pool`, each of `pgGet`/`pgAll`/`pgRun` calling `ambientQuery(`, and `pgTx` entering `txClient.run(`.

## Red-First Evidence (before the predicate fix)

Command: `PG_LIVE=1 node --test --test-reporter=tap --test-reporter-destination=stdout --test-name-pattern='NV6: concurrent' test/pg-tx-semantics.test.mjs` (log: `/tmp/opencode/p191-02-red-nv6.log`)

- RED observed at commit `c211c1d8` (test only, `server.js` untouched): the target cell failed with `AssertionError: expected [200, 409], actual [200, 200]` — both writers committed, stored revision R+2, loser's task lost (exit 1).
- Evidence validated: `gsd_run check tdd-red-evidence` → **RED_EVIDENCE_OK** (target test failed as a real TAP-reported failure) — GREEN authorized.
- GREEN observed at `3ba51cd2`: same cell passes (5/5 live suite), container torn down, zero leaked containers.

## Verification Results

| Check | Result |
|-------|--------|
| `PG_LIVE=1 node --test test/pg-tx-semantics.test.mjs` | 5/5 pass, 0 skipped, exit 0 (`/tmp/opencode/p191-live-suite.log`); no `ps-pg-live-*` container leaked |
| `node --test test/doc-put-merge-integrity.test.mjs test/static-db-audit.test.mjs test/tx-scope-residual.test.mjs` | 26 pass / 0 fail, exit 0 |
| `npm test` (default suite) | 3847 tests / 3807 pass / **1 fail** (pre-existing, see Issues) / 39 skipped — live cells skipped, zero live-PG/Docker activity |
| `npm run lint` / `npm run format:check` / `npm run build` | all exit 0 |
| Runtime dependencies | unchanged: `{ @office-kit/xlsx, pg, web-push }` (no package installs; T-191-SC respected) |

## TDD Gate Compliance

- RED: `test(191-02): add red-first NV6 concurrent doc PUT cell` (`c211c1d8`) — target test failed intentionally, evidence verified `RED_EVIDENCE_OK`.
- GREEN: `fix(191-02): guard doc-PUT update with revision predicate (NV6)` (`3ba51cd2`) — plan-mandated `fix(` scope (the generic TDD table nominally says `feat(`); RED→GREEN ordering and test-first discipline intact.
- REFACTOR: no separate commit — the only follow-up change (prettier line-wrapping of the new statement) rides the Task 3 static-pin commit.
- Task 2's stale-retry cell extends the red-first evidence from Task 1 (same predicate under test; its own failure-on-unfixed-tree was not re-proven — the Task 1 RED demonstrated the defect class, and the Task 1 fix commit precedes Task 2).

## Deviations from Plan

1. **[Rule 3 - Blocker] Deterministic race reproduction via external `for update` row lock**
   - **Found during:** Task 1 RED run
   - **Issue:** The plan's dispatch shape (`Promise.all` of two PUTs) never reproduced the race on live PostgreSQL: loopback round trips are sub-millisecond, so request A deterministically completed its entire tx before B's JS compare ran — the cell passed 4/4 on the UNFIXED tree, which is an invalid RED (a test that can't fail proves nothing).
   - **Fix:** The cell now holds `select id from workspaces where slug = ? for update` on an external connection (via `withPg` client) while both PUTs are in flight, waits 500 ms (both writers cross the JS compare and park at their UPDATE on the row lock), then commits and releases. Unfixed: both updates re-apply → `[200, 200]`, R+2 (true lost update). Fixed: the loser's predicate re-evaluates to 0 rows → `[200, 409]`. The lock lives ONLY in the test; no server-side lock was added.
   - **Files modified:** `test/pg-tx-semantics.test.mjs` (included in the red commit `c211c1d8`)
   - **Verification:** RED `RED_EVIDENCE_OK`; GREEN 5/5 live pass across repeated runs.

2. **[Scope note] Default `npm test` exits 1 on the pre-existing release-identity failure**
   - **Found during:** Task 3 phase gate
   - **Issue:** `test/release-identity.test.mjs:77` fails — 3 CHANGELOG.md links point at `.planning/v3.30-MILESTONE-AUDIT.md`, moved to `.planning/milestones/` by archive commit `b6cfeef4`, BEFORE this plan's base (`405a6c95`). Already documented in 191-01-SUMMARY and queued in `deferred-items.md`.
   - **Action taken:** None — out of plan scope per the no-opportunistic-fixes boundary; documented here per the dispatch instruction.

Total deviations: 1 auto-fixed (Rule 3) + 1 scope note. **Impact:** the test-mechanics deviation makes the RED evidence deterministic and stronger than the planned shape; the pre-existing failure is unrelated to this plan's files.

## Threat Model Mitigations Applied

- **T-191-03** (Tampering, high): conditional `update … where id = ? and revision = ?`; `changes === 0` reads the fresh revision and refuses `workspaceChanged`; live concurrent cell asserts `[200, 409]`, stored revision R+1, exactly one racer task. ✅ in tree, statically pinned.
- **T-191-04** (Tampering, high): the `changes === 0` branch returns null immediately after the update, BEFORE `syncTaskFts`, `enqueueWebhookDeliveries`, and `queueNotifEmails`; the static pin freezes the ordering (`conflictIdx < helperIdx` for all three) and the live cells prove the loser's task is absent from the projection and stale retries change nothing. ✅.
- **T-191-05** (Tampering, high): module-level doc writes ride the 191-01 ambient tx client; the forced-throw live cell keeps proving doc + projection roll back together. ✅.
- **T-191-SC** (supply chain): zero package installs; runtime deps remain exactly `{ @office-kit/xlsx, pg, web-push }`. ✅.

## Out-of-Scope Observation (for the Phase 196 close ledger)

`mcp.js` `writeDoc` (`mcp.js:494-495`) and `server.js` `updateDoc` still lack a cross-writer revision predicate — concurrent writes through those seams can lose updates exactly as NV6 described for the doc-PUT route. Explicitly out of this plan's scope per the objective; recorded here, not expanded.

## Known Stubs

None — no stubs, placeholders, or unwired data sources in the touched files.

## Issues Encountered

- **Pre-existing default-suite failure (unchanged from plan base):** `npm test` = 3847 tests / 3807 pass / 1 fail / 39 skipped — the failure is `test/release-identity.test.mjs:77` (3 CHANGELOG.md links to `.planning/v3.30-MILESTONE-AUDIT.md`, broken by archive commit `b6cfeef4` which predates this plan's base `405a6c95`). All plan-relevant suites green: live 5/5, quick subset 26/0-fail, lint/format/build 0. Fix remains queued in `deferred-items.md` for the orchestrator.

## Next

Phase 191 complete (both plans have summaries) — ready for `/gsd-verify-work 191` and the next phase step.

## Self-Check: PASSED

- SUMMARY file exists on disk; all 4 task commits verified in history (`c211c1d8`, `3ba51cd2`, `04926c06`, `f3144ab4`).
- Acceptance greps re-run: both named NV6 cells present in `test/pg-tx-semantics.test.mjs`; `server.js` carries `and revision = ?` and `changes === 0` (before `syncTaskFts`); static pins 6/6 pass, 0 fail.
