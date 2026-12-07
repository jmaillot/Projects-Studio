---
phase: 161-wal-02-commit-fresh-reader-contract
plan: 05
subsystem: wal-02-proof-gate-retirement
tags: [wal-02, proof-slots, ordinary-gate, watch-retirement, owner-receipt, pg-17.11, skip-multiset-digest]
requires:
  - Plan 03 fix attestation (kind=attestation row — candidate 826488bc…)
  - Plan 04 finalized harness + guard row (180be22b)
  - Owner decisions: local Docker PG APPROVED; LOCAL-ONLY campaign; route (a) upstream
provides:
  - Four disjoint 20/20 first-attempt proof batches (SQLite/PG × WAL-SEQ/WAL-PAIR) — SC4 met on BOTH engines
  - Ordinary gate green on the phase candidate (D-26) with the exact frozen skip-multiset digest
  - 161-ROUTE-WAL-RETIREMENT.md — append-only WAL-02 retirement record for the Phase 167 ledger (D-17)
  - kind=receipt joint owner sign-off row covering addendum + evidence (D-22)
affects: [167]
tech-stack:
  added: []
  patterns: [separately-launched-runs1-invocations, invocation-count-not-jsonl-rows, engine-tagged-evidence-dirs, exact-skip-multiset-digest-check, append-only-retirement-note]
key-files:
  created:
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-ROUTE-WAL-RETIREMENT.md
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/sqlite/proof-*/ (40 invocation dirs)
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/pg/proof-*/ (40 invocation dirs)
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-05-SUMMARY.md
  modified:
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl (+83 rows: 80 proof + 1 gate + 1 receipt + 1 earlier fix-up context)
    - CHANGELOG.md (upstream release-identity resolution)
    - test/release-identity.test.mjs (pin sync 3.22.2)
    - eslint.config.js (test/**/_-arg ignore, Rule 3)
    - test/wal-visibility-trace.test.mjs (prettier reformat only)
decisions:
  - "PG available at slot time via owner-approved disposable local Docker postgres:17-alpine — no D-29/D-31 escalation row needed; all four batches ran"
  - "Gate counts recorded as OBSERVED 3389/3356/0/33 — the plan's frozen 3384/3351 literal predates Plan 04's 5 authorized unit tests; drift-sensitive identity (33-name skip multiset digest d5dc5eee…) exact-matched, zero baseline drift"
  - "Route (a) upstream executed: CHANGELOG [3.22.2] section + release-identity test pin sync resolved the 5ac80a28 shipped-release inconsistency (administrative deltas, no product bytes)"
  - "Retirement disposition: RETIRED-WITH-OPEN-CAUSAL-GAP — per-engine facets proven, cause class undetermined (no mechanism measured), watch trigger remains operative; owner signed with no UNMET facet noted"
metrics:
  duration: ~50 min wall clock (proof campaign ~40 min + gate runs ~30 min incl. preserved failed runs)
  completed: "2026-12-07T20:10:00Z"
status: complete
commits: 5
plan_head_before: 604a6ae119f32479f25afa6443ef0bd4f31d3f29
plan_head_after: 25e21e82
actuals:
  tokens: 78000
  tasks: 3
  commits: 5
---

# Phase 161 Plan 05: Proof Batches + Ordinary Gate + WAL-02 Retirement Summary

Four disjoint proof batches at 20/20 first-attempt on BOTH engines (80 separately launched RUNS=1 invocations, zero retries), ordinary gate green on the phase candidate with the exact frozen skip-multiset digest, and the WAL-02 standing-watch retirement recorded append-only with the joint owner receipt — retired-with-open-causal-gap, never "probably fixed."

## Tasks Completed

| Task | Type | Commit | Description |
| ---- | ---- | ------ | ----------- |
| 1 | auto | eec55ca2 | Four disjoint 20/20 first-attempt proof batches (D-15/D-16) |
| 2 | auto | f00a317b | Full ordinary qualification gate + upstream release-identity resolution (D-26) |
| 3 | checkpoint:human-verify (blocking-human) | 27500fcf + 25e21e82 | Retirement note (27500fcf) → owner sign-off via checkpoint → receipt row (25e21e82) (D-17/D-22) |

## Verification Results

- **Task 1:** no duplicate (batch,attempt) pairs; distinct batch set = {SQLite/WAL-SEQ, SQLite/WAL-PAIR, PG/WAL-SEQ, PG/WAL-PAIR}; every batch 20/20 `normal`-classified invocations (counted by invocations, never JSONL rows — D-16/T-161-14). Pair isolation held; PAIR sibling completion verified from actual stdout test identities + suite footers. DSN hygiene grep clean (only coincidental sha256/duration substrings).
- **Task 2:** `npm test` 3389 tests / 3356 pass / 0 fail / 33 skipped, exit 0; 33-name LC_ALL=C skip multiset digest **exact match** `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`; `npm run lint` / `format:check` / `build` all exit 0; D-06 attestation EMPTY (WAL vars unset, gated test = its named default-off skip). All WAL/PG/DB vars enforced off via `env -u`.
- **Task 3 verify:** verbatim watch trigger present in the retirement note; `kind=receipt` row with non-empty sha256 present. Owner sign-off received verbatim: **"signed — retirement accepted as recorded"** — no UNMET facet noted.

## Gate count delta (disclosed, zero drift)

Frozen STATE.md:42 bar was 3384/3351/0/33. Observed gate: **3389/3356/0/33**. The +5/+5 delta is exactly Plan 04's five always-on no-I/O verdict-parity unit tests (plan-authorized sibling, disclosed in 161-04-SUMMARY.md and the Plan 04 guard manifest row). The drift-sensitive identity — the 33-name skip multiset — matches the frozen digest byte-exactly; fail=0; zero additions/removals/renames. Recorded honestly in the gate row (`countDeltaAccounting`); the plan's jq literal could not be satisfied without falsifying the row (T-161-15 outranks plan arithmetic).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Upstream release-identity inconsistency (gate run 1 exit 1)**
- **Found during:** Task 2 gate run 1 (19:29:29Z, preserved and disclosed in the gate row)
- **Issue:** `test/release-identity.test.mjs` hardcoded `3.22.1` while the shipped release `5ac80a28` bumped package.json + lock to `3.22.2` without a CHANGELOG section or test-pin sync — the exact split REL-01/REL-03 exist to catch (known issue from Plan 01 research).
- **Fix:** Route (a) upstream per Plan 01 owner decision — CHANGELOG `## [3.22.2]` section + test pin synced to `3.22.2` (administrative deltas only).
- **Files modified:** CHANGELOG.md, test/release-identity.test.mjs
- **Commit:** f00a317b

**2. [Rule 3 - Blocking] Hygiene failures in Plan 04's harness file (lint + format)**
- **Found during:** Task 2 hygiene commands
- **Issue:** `_backend` unused-param error (no-unused-vars) and prettier drift in `test/wal-visibility-trace.test.mjs` (committed by Plan 04 without `eslint .`/`prettier --check .` full sweeps).
- **Fix:** `argsIgnorePattern: '^_'` for `test/**/*.mjs` in eslint.config.js (signature-parity parameter, documented); `prettier --write` reformat (format-only bytes). Suite re-run on the final bytes to keep the gate honest (run 3 = qualifying).
- **Files modified:** eslint.config.js, test/wal-visibility-trace.test.mjs
- **Commit:** f00a317b

**3. [Rule 3 - Blocking] Executor proof-wrapper bugs (2 occurrences, attempts preserved)**
- **Found during:** Task 1, SQLite/WAL-PAIR attempts 1–2
- **Issue:** the wrapper (not the frozen recipe) added `--test-reporter=tap` and grepped file paths reporters never print, misclassifying two green first attempts as invalid.
- **Fix:** wrapper corrected to the frozen recipe verbatim (default spec reporter; sibling check via distinctive subtest identities + suite footer). Both green invocations PRESERVED and recorded with full disclosure — never relaunched (zero-retry discipline honored); attempts 3–20 launched with the corrected wrapper.
- **Files modified:** none (executor scratch only)
- **Commit:** eec55ca2 (rows carry the disclosure)

### Setup Notes (disclosed, not scored)
- Gate runs 1 (exit 1, preserved) and 2 (exit 0) preceded the final qualifying run 3 after the format-only reformat; all three runs recorded in the gate row's `failedPreResolutionRuns` field.
- Proof artifact dir naming: batch labels containing `/` produced nested dirs for the SQLite batch (`proof-SQLite/WAL-SEQ-NN`), dash-sanitized from SQLite/WAL-PAIR-02 onward; all artifact paths hash-linked to actual files.

## Auth Gates
None.

## Threat Model Notes
- T-161-14 (proof accounting): 80 separately launched RUNS=1 processes; counted by invocations; manifest rows identity-complete (D-25) with engine/machine/SHA/classification; zero retries — the two wrapper-misclassified green attempts are preserved with disclosure, not replaced.
- T-161-15 (gate cohort substitution): gate on the phase-candidate lineage (eec55ca2; product bytes identical to fix attestation 826488bc…), undisturbed, WAL/PG/DB vars off, exact skip-multiset digest checked; failed runs preserved, no green reused from a neighboring commit.
- T-161-16 (info disclosure): no DSN/credential material in committed artifacts (grep-verified); gate TAP output kept in scratch, counts+digest recorded in the manifest row.

## Known Stubs
None — the retirement note's "receipt pending" section was closed by the receipt row (25e21e82) immediately after sign-off; no placeholder data flows anywhere.

## Honest-Status Record (for Phase 167)
- WAL-02 is **retired-with-open-causal-gap**: SQLite + PG facets proven (20/20 × 4 batches), green gate, but the cause class is **undetermined — no qualifying miss ever existed in the sealed parameter space**; the fix is an evidence-bounded correctness hardening (H1), not a measured-mechanism remedy; the D-04 causal gap remains OPEN and the standing-watch trigger (quoted verbatim in the retirement note §5) remains the operative detection instrument. WAL-02 is marked `fixed` for ledger purposes conditionally on the receipt — never "probably fixed," never mechanism-measured.

## Self-Check: PASSED
- Commits verified: eec55ca2, f00a317b, 27500fcf, 25e21e82 (all in `git log`)
- Files verified: retirement note, receipt row, 80 proof dirs, gate row — all present
- Verify commands quoted: Task 1 jq batch/uniqueness/20-per-batch checks (all green); Task 2 jq gate row + digest recompute (MATCH); Task 3 grep + jq receipt (PRESENT)
