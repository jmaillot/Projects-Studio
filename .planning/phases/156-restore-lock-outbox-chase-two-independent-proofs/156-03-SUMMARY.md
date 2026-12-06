---
phase: 156-restore-lock-outbox-chase-two-independent-proofs
plan: "03"
subsystem: restore-outbox-proof
tags: [flk-05, flk-04, proof-protocol, db-tx, outbox, qualification]
requires: ["156-02 diagnosis routes (FIX_ROUTE_OK FLK-05 / ROUTE_BLOCKED FLK-04)", "anchor 91f0fc8f"]
provides: ["FLK-05 qualified fix candidate 67670df1", "sealed wave-3 driver verbs (contrast/proof/qualify/audits)", "156-QUALIFICATION.md with live-matrix gate evidence"]
affects: ["Phase 159 integrated qualification", "FLK-04 owner-review cycle"]
tech-stack:
  added: []
  patterns: ["tx-join terminal CAS with claim writes (scoped tx ops)", "append-only evidence ledgers audited by a sealed driver"]
key-files:
  created:
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/contrast.jsonl
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/proof.jsonl
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-QUALIFICATION.md
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-03-gate.log (retained on disk; gitignored `*.log` by repo convention — sha256 sealed in QUALIFICATION.md)
  modified:
    - server.js (FLK-05 correction only)
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs
    - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md (append-only)
    - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md (append-only)
decisions:
  - FLK-05 correction = tx-join: terminal restore_runs CAS + eligible claim writes commit in ONE db.tx via scoped tx ops (scope.get/all/run), never global writers inside the tx
  - Paramless tx-scope query must pass [] explicitly — adapter tx scopes (unlike the global facade) do not default params
  - Red contrast reuses the sealed natural fail-first observation (frozen recipe match) — no replay
  - FLK-04 second-fix step recorded not-applicable (ROUTE_BLOCKED) — zero manufactured records (P8)
metrics:
  duration: 34m
  completed: 2026-12-06
  tasks: 3
status: complete
actuals:
  tokens: 22304   # chars/4 over the realized diff (89217 bytes)
  tasks: 3
  commits: 5
plan_head_before: 89dcfa9abc1de883d8df63643652e88fedf1d3cf
plan_head_after: 384e93456e5a37ab199a6fce66de50fd806c61f7
commits: 5
---

# Phase 156 Plan 03: Restore Lock & Outbox Chase — Two Independent Proofs Summary

**One-liner:** FLK-05 outbox race fixed via tx-join (terminal CAS + claim writes in one `db.tx`), qualified red→green→20/20-proof→live-matrix gate 116/116; FLK-04 honestly recorded not fixed (owner-review keep-open) — zero evidence conflation.

## What Was Built

1. **Sealed wave-3 driver verbs** (`diagnostics/driver.mjs`, replacing frozen stubs): `contrast` (red = reuse of the route's sealed natural fail-first observation, no replay; green = one traced launch on a correction-only candidate with attestation: diff vs anchor must be exactly `[server.js]`, frozen test/helper bytes), `proof` (exactly 20 slots, plain env, fresh server/workdir per slot, zero retries, red stops the batch with remaining slots unrun), `audit-contrast` / `audit-proof` / `audit-fix-step` / `qualify` (never launches — seals intent/result machine rows in 156-QUALIFICATION.md) / `audit-closure` (byte-prefix preservation of FLK records via the plan-head ledger, honest not-fixed dispositions).

2. **FLK-05 correction** (candidate `67670df1`, server.js only): `settleRestoreRunTerminal` wraps the terminal restore_runs CAS (`… where id = ? and status = 'running'`, D-89-28 guard preserved) and `handleRestoreRunOutcome`'s eligible claim inserts in ONE `db.tx` using scoped tx operations — `done` becomes visible to any poller only together with its claims, closing the `done-poll-preses-enqueue-completion` race (red `diag-c1-FLK-05-iso-26-2649779`, product-bug, high). MAILER.enabled gate, DR (trigger 'instance') skip, recipient union, dedup key `restore-alert:<runId>:<email>`, ctx shapes, and the post-commit un-awaited `runEmailDeliveryPass()` preserved unchanged. On enqueue error: tx rolls back, terminal history re-lands best-effort under the same transition guard with an explicit warning — a successful restore is never silently left `running`.

3. **Evidence chain** (all under the phase `evidence/` dir): `contrast.jsonl` (red sealed from frozen recipe; one honest green refusal retained for candidate `5e505622`; green sealed on `67670df1`, classification `clean`), `proof.jsonl` (batch `proof-156-03-flk05` 20/20 fresh isolated, zero retries; FLK-04 step-2 not-applicable row), `156-QUALIFICATION.md` (sealed qualify-intent/qualify-result rows).

4. **Qualification gate**: exact 8-suite command run ONCE at candidate `67670df1` on an owned disposable Postgres (docker `postgres:17-alpine`, loopback :5433, removed after; DSN never persisted) — **exit 0, 116/116 pass, 0 fail, 0 skipped, 11 live pg-matrix cases**.

5. **FLK record outcomes** (append-only, pre-chase byte prefixes verified against `gsd-plan-head-before-156-03`): FLK-05 — diagnosed product-bug, fixed by candidate `67670df1`, pending exact-SHA ordinary qualification (Phase 159); FLK-04 — **not fixed, remains open** (owner-review keep-open, reopened budget routed to a subsequent session-cycle).

## Verification Results

| Gate | Result |
| ---- | ------ |
| `audit-diagnosis --decisions` | DECISIONS_AUDIT_OK |
| `audit-diagnosis --boundary FLK-05 --require-route` | FIX_ROUTE_OK |
| `audit-diagnosis --boundary FLK-04 --require-route` | ROUTE_BLOCKED (expected — no fix authorized) |
| `contrast --boundary FLK-05 --side red` | RED_SEALED (no replay) |
| `contrast --boundary FLK-05 --side green --candidate 67670df1` | GREEN_SEALED, classification clean |
| `audit-contrast --boundary FLK-05` | CONTRAST_OK |
| `proof --boundary FLK-05 --batch proof-156-03-flk05` | PROOF_OK 20/20, zero retries |
| `audit-proof` | PROOF_AUDIT_OK |
| `audit-fix-step --step 1` / `--step 2` | FIX_STEP_OK both |
| `qualify --candidate 67670df1` (intent → result) | QUALIFY_INTENT_OK → QUALIFY_RESULT_OK green-live-matrix (11 live pg cases) |
| `audit-closure` | CLOSURE_AUDIT_OK |
| 8-suite gate at `67670df1` | exit 0 — 116/116 pass, 0 skipped |

Zero assertion weakening: no test or helper bytes touched (`13e30bac…` / `f9f8bf7d…` frozen shas verified throughout); the existing red case is the test.

## Deviations from Plan

**1. [Rule 1 - Bug] Paramless tx-scope query threw inside the tx (first green contrast refused)**
- **Found during:** Task 1 (green contrast launch on candidate `5e505622`)
- **Issue:** the tx scopes in db-adapter.mjs (`scope.all/get/run`) do not default `params = []` like the global facade; the recipients union query called `scope.all(sql)` → `params is not iterable` → tx rollback → best-effort terminal re-land → `done` with zero claims (the honest refusal row `contrast-refused` is retained in contrast.jsonl)
- **Fix:** pass `[]` explicitly at the callsite (db-adapter.mjs untouched — the candidate diff stays exactly `[server.js]`); amendment commit `67670df1` became the qualified candidate
- **Files modified:** server.js
- **Commit:** 67670df1

No other deviations — plan executed as written.

## Known Stubs

None. All driver verbs are fully implemented and consumed by tasks 2–3 without driver edits.

## Phase 159 Handoff

- The qualified candidate SHA is **`67670df1e8ef7be04671be58cd891f18aacab057`** (server.js-only diff vs anchor `91f0fc8f`). Phase 159's integrated qualification must cite this exact SHA; independent proofs do not transfer across SHAs.
- FLK-05.md disposition reads "fixed by candidate `67670df1` — pending exact-SHA ordinary qualification (Phase 159)". QLG-01/QLG-02 own the final integrated gate.
- FLK-04 remains open (owner-review/keep-open); its reopened diagnostic budget belongs to a subsequent session-cycle — NOT to Phase 159's gate.
- Gate evidence: `156-QUALIFICATION.md` machine rows + `156-03-gate.log` (on disk; gitignored `*.log` convention — sha256 sealed in the qualify-result row).

## Self-Check: PASSED

- Files exist: contrast.jsonl, proof.jsonl, 156-QUALIFICATION.md, 156-03-gate.log — verified on disk.
- Commits verified in git log: 5e505622, 67670df1, 4017ec3a, 21981b1f, 384e9345.
- `audit-closure` → CLOSURE_AUDIT_OK after all records landed.
