---
phase: 161
plan: 01
subsystem: evidence-contract-preflight
tags: [wal-02, contract-seal, evidence-manifest, owner-gates, preflight]
requires:
  - 160-CONTRACTS.md sealed WAL-02 lane
  - Phase 154 PROTOCOL.md (adopted by reference)
provides:
  - 161-CONTRACT-ADDENDUM.md (sealed, sha256-anchored)
  - evidence/161-EVIDENCE-MANIFEST.jsonl (append-only, seal + 3 decision rows)
  - evidence/sqlite/ + evidence/pg/ + evidence/ci/ scaffold
  - owner decisions on pg-availability, ci-launch, release-identity
affects: [161-02, 161-03, 161-04, 161-05]
tech-stack:
  added: []
  patterns: [append-only-jsonl-manifest, sha256-seal, engine-tagged-evidence-dirs]
key-files:
  created:
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTRACT-ADDENDUM.md
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/sqlite/.gitkeep
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/pg/.gitkeep
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/ci/.gitkeep
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-01-SUMMARY.md
  modified: []
decisions:
  - "Addendum sealed at write time; sha256 c8fc8d2b3b3cc573f89147b72b21e6d76e52cc0575510587265c29963d3bd471 recorded as first manifest row (D-21)"
  - "Owner decision: local Docker postgres 16/17/18-alpine approved as non-matrix real-PG vehicle (pg-availability gate)"
  - "Owner decision: LOCAL-ONLY campaign — CI lane recorded unavailable for Phase 161 (ci-launch gate; D-10 both-machine requirement owner-resolved as waived-to-unavailable)"
  - "Owner decision: release identity resolved via ROUTE (a) upstream, byte correspondence vs 7a6eb2a4… with administrative deltas explicitly accounted"
metrics:
  duration: ~5 min wall clock
  completed: "2026-12-07T18:24:40Z"
status: complete
commits: 3
plan_head_before: deded4f9767f7846957cd7858602cd2e52d9e542
plan_head_after: 531abe9bcc66b900f69cf6fbb947b2ba6081835b
actuals:
  tokens: 32000
  tasks: 3
  commits: 3
---

# Phase 161 Plan 01: Contract & Fresh-Reader Preflight Summary

Sealed the Phase 161 contract addendum (hunt budget, machines, tunables, verbatim sealed bar) with sha256-anchored append-only evidence manifest, and recorded owner decisions on all three D-30 gates before any diagnostic launch.

## What Was Done

- **Task 1 (commit `a65186e6`):** Created `161-CONTRACT-ADDENDUM.md` as an append-only amendment (D-20) containing: frozen SHA `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` + HEAD coordinate `deded4f9…` with the release-identity mismatch (3.22.1→3.22.2 at `5ac80a28`) noted as a separate candidate-gating issue; runtime/machine identities (local Node v24.21.0 / SQLite 3.53.4; CI class ubuntu-latest per 160 Amendment 1); sealed hit bar `freshReader.count === 0` and stop bars copied verbatim from the 160-CONTRACTS WAL-02 lane with the two RESEARCH clarifications (`conn` = comparison cohort never SC1; green TAP = instrument transport only); predeclared hunt budget (2 cycles local→CI, 12 launches/cycle, ≤6 cause-isolation reserve, ≤30 attempts total, counts include failed setup, no replacements, 600 s per-launch watchdog); tunable ranges (HOLD_MS {0,25}, HELD_MODE {tx,conn}, WAL-SEQ/WAL-PAIR with `--test-concurrency=2`, pragmas frozen per D-03); acquisition-status rows (D-30); PROTOCOL.md adopted by reference (D-19). Addendum sha256 computed at write time: `c8fc8d2b3b3cc573f89147b72b21e6d76e52cc0575510587265c29963d3bd471`.
- **Task 2 (commit `fb77f83e`):** Created `evidence/` scaffold — `sqlite/`, `pg/` (engine-tagged siblings, D-23) and `ci/` (machine lane for CI-run artifacts) — plus the append-only manifest `161-EVIDENCE-MANIFEST.jsonl` with D-24/D-25 row schema (kind, engine, version, machine, cohort, sha256, artifact, firstAttemptClassification, timestamp). First row = seal row whose sha256 was diff-verified against the live addendum hash (D-21). No run artifacts created.
- **Task 3 (commit `531abe9b`, after checkpoint):** Owner answered all three gates via the checkpoint. Three identity-complete `kind=decision` rows appended (subjects `pg-availability`, `ci-launch`, `release-identity`); jq verify PASS (≥3 distinct subjects). Facts-only PG probes were run before the checkpoint (env unset, ports 5432-5434 refused, images present).

## Verification

- Task 1 automated verify: PASS (SHA present, sealed-bar string present, PROTOCOL.md reference present, ≤30-attempt cap present; allowlist diff `db-adapter.mjs test/wal-visibility-trace.test.mjs server.js` vs frozen SHA → empty).
- Task 2 automated verify: PASS (dirs exist; exactly one kind=seal row; seal sha256 == live sha256 of addendum).
- Task 3 automated verify: PASS (≥3 distinct subjects among identity-complete decision rows).
- Overall verification: product bytes untouched (D-27); `git diff deded4f9…HEAD -- 160-CONTRACTS.md` empty — sealed 160 lane unmodified by this plan (the 1-file diff vs the frozen baseline predates this plan: it is Phase 160's own Amendment 1, committed before plan creation).

## Deviations from Plan

**1. [Rule 3 - Blocking issue] Task 3 verify command (`jq -s -e … | unique | length >= 3`)**
- **Found during:** Task 3 verify
- **Issue:** `jq -s -e` with a boolean expression emits `true`/`false` text; `jq -e` sets exit status from the last output value, so the boolean form does work here — verified PASS on first run. No fix required.
- **Resolution:** No deviation in practice — verify passed as written.

None otherwise — plan executed exactly as written. No stubs, no skipped tests, no unrun verifies.

## Decisions Made (owner-gated, D-30)

1. **pg-availability — APPROVE local Docker:** disposable local postgres (16/17/18-alpine) authorized as the non-matrix real-PostgreSQL vehicle for hunt/proof runs; concrete image/engine selection recorded per-run at launch.
2. **ci-launch — LOCAL-ONLY CAMPAIGN:** the diagnostic recipe runs only on this local machine; the CI lane is recorded unavailable for Phase 161 (append-only constraint row). D-10's both-machine hunt requirement is owner-resolved as waived-to-unavailable for this phase; addendum early-red rule covers documentation of machine coverage.
3. **release-identity — ROUTE (a) UPSTREAM:** upstream release identity resolved with byte correspondence proven against WAL baseline `7a6eb2a4…`, administrative deltas explicitly accounted; never rebaselined; unstaged package-lock delta untouched; no post-fix proof slot reserved before this decision.

## Known Stubs

None — no run artifacts, no code, no stubs in this plan (preflight/seal only).

## Self-Check: PASSED

- FOUND: 161-CONTRACT-ADDENDUM.md (sha256 re-verified = seal row)
- FOUND: evidence/161-EVIDENCE-MANIFEST.jsonl (4 rows: 1 seal + 3 decisions)
- FOUND: evidence/sqlite/, evidence/pg/, evidence/ci/
- FOUND: commits a65186e6, fb77f83e, 531abe9b
