# Project Research Summary

**Project:** Projects Studio v3.23 — Leftovers Sweep: Transient Chase & Retained Items  
**Domain:** Evidence-led stabilization of the existing Node.js / SQLite / Postgres suite on GitHub Actions  
**Researched:** 2026-12-06  
**Confidence:** MEDIUM overall; HIGH on recorded scope and contracts, not on historical causes

## Executive Summary

Treat v3.23 as a bounded investigation, not a suite rewrite or a new CI platform. Preserve the four original red signatures: groups-config port collision, restore lock still held after `done`, missing restore outbox claims, and the upload 413 failure. Establish an explicit upload isolation verdict as well as a separate causal disposition. D-89 needs owner adjudication using the repaired terminal probe; the Phase 147 WAL watch needs a scoped replay and a close/reopen decision, not a storage change on the current evidence.

Freeze the entry tree, capture a discriminating event sequence, and change only the seam shown to be wrong. Each shipped correction needs comparable red-before/green-after evidence, 20/20 independent isolated attempts with no retries, a check under the original contention shape where relevant, and qualification on the unchanged ordinary gate. The historical qualifying local baseline is 3,384 tests: 3,351 passed, 0 failed, 33 skipped, including the named default-off WAL test. A later green rerun does not erase a first red; a bounded chase without a discriminator is an explicit owner-reviewed exception, not a fix or proof of an environment cause. No new dependencies, DDL, pin moves, retry masking, assertion weakening, or new product features.

## Key Findings

### Recommended Stack

Keep the lockfile and Node 24 toolchain. The first choice is the existing test helper and retained TAP/CI output; add gated, bounded diagnostics only when a missing fact distinguishes live hypotheses. Use fresh processes and fixtures for isolation, and preserve `npm test` at concurrency 2 with the existing 120 s per-test timeout.

**Core technologies:**

- **`node:test` + existing ×20 and capture-then-replay patterns:** verify the selector actually executes the named target; compare named test, file, and relevant suite/load conditions without changing the normal gate.
- **Node built-ins and the owned-child helper:** capture bind/readiness/exit, producer and reader state, or upload stage with process-local elapsed times and explicit cross-process ordering markers. Use bounded, sanitized per-attempt output rather than per-tick logs.
- **GitHub Actions logs and native artifacts:** keep first-attempt exit authoritative. Use existing logs by default; if insufficient, reuse the repository's `actions/upload-artifact@v7` ref with narrowly scoped, allowlisted evidence and short retention. Retain pass-side evidence for explicit evaluations. The 413 case uses Node `fetch`, not Playwright.

See [STACK.md](STACK.md).

### Expected Features

**Must have (table stakes):**

- A per-signature evidence record and bounded experiment matrix. Preserve original SHA/ref/event, run/attempt/job, runtime and engine, exact test/assertion/stage, relevant child/run/DB identity, selector and executed count, and all outcomes. Keep natural recurrence, matching controlled replay, diagnostic smoke, invalid run, and non-reproduction distinct.
- A disposition ledger with cause class (`test-bug`, `product-bug`, `environment-class`, or `unresolved`), confidence, evidence links, owner, fix SHA or accepted residual risk, and precise reopening trigger. Classification and verification are separate from the green gate.
- An upload isolation verdict, a D-89 owner decision, and a WAL watch decision. Keep known/unknown first-attempt CI reds visible and distinguish a test failure from runner abort or cancellation.

**Should have (if warranted):** A bounded, manually triggered same-runner contrast when local evidence cannot answer a CI-only question; use native logs/artifacts rather than new infrastructure.

**Defer:** Persistent CI schedules, dashboards, generic telemetry/harness refactors, and quarantine automation. No quarantine in v3.23.

See [FEATURES.md](FEATURES.md).

### Architecture Approach

Put the diagnosis beside the existing real-server tests. Use the owned child, private fixture, and independent reader or original HTTP client as the source of observations. Correlate by attempt, child, and run/DB identity. Keep the production path read-only by default: a demonstrated product-contract violation requires owner review before any source or byte-pin exception and relevant SQLite/Postgres parity before qualification.

**Major components:**

1. **Test and helper seams:** `test/helpers/server.mjs` owns child lifecycle; `test/restore-overwrite.test.mjs` contains two distinct effect boundaries; `test/upload.test.mjs` keeps the real request, cleanup, and health checks.
2. **Shipped diagnostic seams:** `asReaderApi` in `test/restore-instance.test.mjs` supports D-89 terminal capture; `test/wal-visibility-trace.test.mjs` independently exercises the opt-in WAL replay. The D-89 writer-side probe is not itself a writer-API commit witness.
3. **Evidence and qualification:** per-attempt artifacts and phase evidence feed one owner ledger. Link back to archived reds without rewriting history; qualify the exact candidate SHA independently of any accepted retained finding.

See [ARCHITECTURE.md](ARCHITECTURE.md).

### Critical Pitfalls

1. **Treating a green or invalid run as proof.** Same-SHA tag success, a zero-match selector, an induced smoke, and an unrelated load failure cannot stand in for a matching red. Predeclare a budget and retain failures and invalid attempts as well as passes.
2. **Masking boundary failures.** Owned readiness is not atomic bind ownership, and `done` is not evidence of lock release or durable claims. Trace each effect first; wait only for the exact documented async milestone within a fixed budget. Preserve identities, duplicates checks, and original assertions; never retry mutations.
3. **Changing the upload experiment.** Preserve the same real 2 MiB request against a 1 MiB cap, exact 413 error contract, cleanup, and same-child health. Main/tag divergence does not answer isolation, and transport failure does not count as a valid refusal.
4. **Conflating D-89 with WAL or a repaired recorder with a fixed bug.** Verify identities, freshness, producer evidence, and read errors before inferring visibility. In the WAL harness, held snapshot staleness is a control and checkpoints follow the verdict, never precede it.
5. **Distorting measurement or qualification.** Keep traces quiet by default; use private fixtures, bounded output, and separate isolation/load time slots. Do not grow deadlines, serialize the ordinary suite, swallow exits, or silently change test/skip counts.

See [PITFALLS.md](PITFALLS.md).

## Implications for Roadmap

Suggested work packages below are in dependency order, not assigned roadmap IDs.

### Phase 1: Freeze Baseline and Start Capture

**Rationale:** Later traces and fixes are only comparable if the entry tree, original failure signatures, and proof rules are fixed first.  
**Delivers:** Four evidence records started from archived reds, shared run/attempt provenance and budgets, candidate path/byte/pin audit rules, and first-red routing. Start the repaired D-89 watch immediately and capture named upload isolation on unchanged bytes.  
**Addresses:** Evidence intake, selector validation, first-attempt reporting.  
**Avoids:** Miscounted proofs, diagnostic contamination, and premature baseline changes.

### Phase 2: Port Ownership and Fixture Lifecycle

**Rationale:** A shared helper change could affect all subsequent server-backed proofs.  
**Delivers:** A discriminator for `groups-config-api.test.mjs:195` (`EADDRINUSE :35055`): probe release vs real child bind, listener/child identity, and previous teardown if applicable. Contrast a stale child, sibling boot, and unrelated listener. An owned occupied-port control validates fail-fast and foreign-responder refusal but does not identify the historical owner. If a handoff gap is proved, prefer ownership by the real listener where authorized; if leakage is proved, fix teardown instead. Requalify explicit-port and reboot behavior on any shared-helper change.  
**Addresses:** Port evidence and conditional correction.  
**Avoids:** Bind retries, foreign readiness, and treating the reported port as a hardcoded value.

### Phase 3: Restore Lock and Outbox, Two Independent Proofs

**Rationale:** The two tests share one file but observe different effects. Coordinate edits, not conclusions.  
**Delivers:** For historical `restore-overwrite.test.mjs:882`, compare exact-run `done`, actual lock release, and reader observation; distinguish late release from a leaked lock or wrong identity. For `:1003`, follow eligible enqueue and committed claims for the exact restore, distinct from claim observation; distinguish lag, failed enqueue, wrong identity, or competing consumer. A prior isolated `0 !== 2` is evidence against treating the latter as suite-only. Apply a run-scoped wait only where the contract permits delayed completion; preserve null lock, overwrite and exclusion checks, exactly two claims, identities, kind/context, and duplicate detection. Verify separately and together.  
**Addresses:** Two classifiers, two dispositions, and ×20 per shipped correction.  
**Avoids:** One blanket `done` wait or a poll that accepts wrong rows.

### Phase 4: Upload 413 Diagnosis and Isolation Verdict

**Rationale:** Unchanged-baseline isolation answers whether the signature occurs alone, not why.  
**Delivers:** Exact named-case isolation, then whole-file and CI-shape contrast on the original client and payload. Record which stage fails: fetch/transport, status, error body, partial-file cleanup, or health. Publish `reproduced in isolation` for the matching signature or `not reproduced in N isolated attempts` with conditions and evidence; record cause and remedy separately. Use same-SHA main/tag divergence at `55e62896` as provenance only.  
**Addresses:** Fourth flake, `isolated-result-unknown`, and conditional correction.  
**Avoids:** Substituting a tag pass, a header-only refusal, or a socket reset for proof.

### Phase 5: D-89 Disposition and Phase 147 WAL Watch

**Rationale:** These can collect evidence from the frozen baseline independently of the four chases; neither authorizes speculative adapter changes.  
**Delivers:** Route the natural D-89 terminal bundle via repaired `asReaderApi` (`40d7655a`) to `@jmaillot` without altering the 60 s deadline or `3/0 + 1/2` poll contract. Compare producer delay/failure, observer error, wrong run/DB, and actual visibility. If no discriminator arrives in budget, finalize owner-accepted environment-class retention, **not fixed**, with the next-bundle route intact. For WAL, run the existing `GSD_WAL_TRACE=1` harness with `GSD_WAL_TRACE_RUNS=20` sequentially and with the archived concurrency-2 `group-mappings-api` contrast, with distinct `GSD_WAL_TRACE_OUT` paths. Validate JSONL before declaring a decision: writer-API-confirmed commit, fresh independent reader, held snapshot and rollback controls, checkpoints only after observations. Report the 40 historical qualifying replays separately from controls and new results. Close on scoped non-reproduction; if a fresh cross-process reader misses a confirmed commit, retain evidence and rerun on that runner before any adapter decision. Keep the default-off named skip.  
**Addresses:** Retained-item closure and precise reopening criteria.  
**Avoids:** Claiming D-89 fixed, WAL globally ruled out, or a stale transaction as a visibility defect.

### Phase 6: Integrated Qualification and Owner Sign-off

**Rationale:** Isolated proofs are not sufficient to qualify the combined tree.  
**Delivers:** Matched fail-first/post-fix contrasts, 20/20 fresh no-retry attempts per shipped correction and relevant load checks, lint/format/build, ordinary full suite, appropriate parity, and first-attempt CI at the candidate SHA. Reconcile totals and skip identities, audit assertions and protected paths/bytes/pins, and sign off each ledger row. Record any unresolved flake as an explicit exception with owner and reopening trigger.  
**Addresses:** Unchanged-oracle proof and closure without changing gate semantics.  
**Avoids:** Laundering accepted residual risk into a green qualification or silently rebaselining coverage.

### Phase Ordering Rationale

- Start D-89 capture and upload isolation at intake. Baseline restore and WAL experiments need not wait for port diagnosis; run unrelated stress in separate time slots or on separate runners so isolation remains meaningful.
- If the shared helper changes, land the ownership/lifecycle regression before final proofs for all consumers. A single coordinated restore file lane prevents conflicting changes while retaining two independent signatures.
- Do not make upload or any flake remedy depend on D-89/WAL adjudication. All lanes converge at the exact candidate SHA, with repeated experiments separate from the required gate.

### Research Flags

**Needs targeted research:** Phase 2 for bind/teardown ownership and whether a gap-free correction fits protected boundaries; Phase 3 for intended terminal/lock/claim contracts and evidence-driven replay; Phase 4 for client/server stream ordering only if the original-path trace points there. These are repository and experiment questions, not dependency selection.

**Standard patterns:** Phases 1 and 6 reuse archived evidence conventions and standing gates. Phase 5 reuses existing probes and controls; deepen research only if a discriminating D-89 bundle or a valid fresh-reader WAL miss arrives.

## Confidence Assessment

| Area | Confidence | Notes |
|---|---|---|
| Stack | HIGH for reuse; MEDIUM for extra capture | Existing config and built-ins support the default approach; extra instrumentation depends on the observed gap. |
| Features | HIGH on scope and acceptance | Project records identify exactly four routed flakes, the separate upload isolation gap, and two retained findings. |
| Architecture | HIGH on seams; MEDIUM on candidate remedies | Source establishes ordering possibilities, not what caused each historical red. |
| Pitfalls | HIGH on proof and contract risks | Archived degraded probes, existing assertions, and snapshot controls demonstrate why these distinctions matter. |

**Overall confidence:** MEDIUM. The roadmap is actionable, but this synthesis contains no new reproduction or qualification results.

### Gaps to Address

- Historical runner/owner/stage evidence may be unavailable. Keep gaps explicit and attempt bounded same-shape capture rather than reconstructing facts from green reruns.
- The causally valid lock and claim barriers and the stage of the upload failure still need evidence; test-only waits are recommendations only if the product contract permits them.
- No natural D-89 terminal capture through the repaired seam is documented in the inputs; smoke confirms recorder behavior only. Prior WAL non-reproduction is app-level and scoped, not universal or evidence linking D-89 to WAL.
- Set chase and watch budgets, reviewer/owner routing, and explicit stop conditions before execution. A confirmed product violation must receive a scope decision rather than being disguised as a fixture correction.

## Sources

### Primary (HIGH confidence)

- [PROJECT.md](../PROJECT.md), archived v3.22 Phase 149/150/151 `deferred-items.md`, Phase 152 disposition and Phase 153 evidence ledger, linked from [FEATURES.md](FEATURES.md) and [PITFALLS.md](PITFALLS.md).
- [CI workflow](../../.github/workflows/ci.yml), [test command](../../package.json), and test/producer seams recorded in [ARCHITECTURE.md](ARCHITECTURE.md).
- [Node 24 test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) and [net](https://nodejs.org/docs/latest-v24.x/api/net.html) (Context7 `/websites/nodejs_latest-v24_x_api`); [SQLite WAL](https://www.sqlite.org/wal.html) and [checkpoint API](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html); [GitHub Actions artifact documentation](https://docs.github.com/en/actions/tutorials/store-and-share-data).

### Secondary (MEDIUM confidence)

- [Google Testing Blog: Flaky Tests at Google and How We Mitigate Them](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) and [pytest: Flaky tests](https://docs.pytest.org/en/stable/explanation/flaky.html) — triage and mitigation precedents, not technology proposals.

### Tertiary (LOW confidence)

- Historical bind, scheduling, transport, and visibility hypotheses summarized in the four research reports; do not treat them as verified causes without a matching discriminator.

---
*Research completed: 2026-12-06*  
*Ready for roadmap: yes*
