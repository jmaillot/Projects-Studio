---
phase: 161-wal-02-commit-fresh-reader-contract
verified: 2026-12-07T21:55:00Z
status: passed
score: 5/6 must-haves verified
covered_files:
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-01-PLAN.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-02-PLAN.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-03-PLAN.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-04-PLAN.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-05-PLAN.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-01-SUMMARY.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-02-SUMMARY.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-03-SUMMARY.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-04-SUMMARY.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-05-SUMMARY.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTRACT-ADDENDUM.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-DIAGNOSIS.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-ROUTE-WAL-RETIREMENT.md
  - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl
  - db-adapter.mjs
  - test/wal-visibility-trace.test.mjs
covered_digest: "v2:sha256:59413d75e87667bfbe95d46e597f7ee79f811e6cf359988abdcaf87f37fa9f7a"
behavior_unverified: 1
overrides_applied: 2
overrides:
  - must_have: "SC1 — a qualifying old miss (independent same-DB read sees stale data after commit) is captured as matched fail-first evidence before any correction"
    reason: "Sealed 12-attempt hunt produced 12/12 green negatives with intact controls — no qualifying miss exists in the predeclared parameter space. Owner explicitly authorized Branch A (diagnosis accepted — proceed to fix) AGAINST the executor's Branch B stop-and-escalate recommendation, with full knowledge of the green-negative record; authorization anchored in manifest row kind=diagnosis (161-EVIDENCE-MANIFEST.jsonl) and 161-DIAGNOSIS.md §8. Cause class honestly recorded as 'undetermined — no qualifying miss' (P7); the fix's qualification never rests on the green negatives; standing watch stays ACTIVE. Accepted with the explicit caveat that 'retirement by fix' is retired-with-open-causal-gap, conditionally on the D-22 receipt."
    accepted_by: "owner @jmaillot (attributable receipt row, kind=receipt)"
    accepted_at: "2026-12-07"
  - must_have: "The predeclared parameter-space hunt executed on both machines (local + CI runner) within the sealed budget (D-10)"
    reason: "CI lane recorded UNAVAILABLE for Phase 161 via owner pre-authorization (LOCAL-ONLY campaign, manifest decision row 'ci-launch'); deviation row appended per Plan 02 Task 2 — waived-to-unavailable, never silently skipped. evidence/ci/ is empty consistent with this decision. The both-machine requirement for SC2 is compensated by the PG facet running on a real (non-matrix) PostgreSQL 17.11 instance."
    accepted_by: "owner @jmaillot (manifest decision rows, D-22 receipt covers addendum + evidence)"
    accepted_at: "2026-12-07"
re_verification:
  previous_status: passed
  previous_score: 5/6
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  note: "WR-01 fix d4f7b835 re-verified — digest regenerated; no verified truth regressed (see Post-Fix Re-Verification section)"
behavior_unverified_items:
  - truth: "A post-commit write is always visible to a new independent reader on the same database (SC2 fresh visibility) — the 80 proof invocations ran on the owner's local machine and are recorded evidence; this verifier re-verified artifact hashes and manifest accounting but cannot re-execute the campaign (requires local Docker PG + machine state)"
    test: "Re-run any one proof cell: GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_BACKEND=pg GSD_WAL_TRACE_PG_URL=<dsn> node --test test/wal-visibility-trace.test.mjs (and sqlite variant without the backend knob)"
    expected: "outcome=normal with freshReaderSawCommittedRow=true, rollback control clean, held tx 0→0→1; exit 0"
    why_human: "Proof requires the owner's machine, disposable Docker PG instance, and consumed the predeclared slot budget; re-execution would create a new cohort outside the sealed accounting (D-18)."
coincidental_reliance_items: []
gaps: []
deferred: []
human_verification: []  # All 3 items resolved by owner confirmation ("All confirmed") — 2026-12-07 via orchestrator interactive question; decisions recorded in re_verification.gaps_closed
resolved_human_verification:
  - item: "D-22 receipt attribution"
    decision: "CONFIRMED genuine and current — 'signed — retirement accepted as recorded'"
    resolved: "2026-12-07 via orchestrator interactive question"
  - item: "SC1 override acceptance"
    decision: "CONFIRMED — fail-first miss never captured; fix qualifies via the standing-watch contract"
    resolved: "2026-12-07 via orchestrator interactive question"
  - item: "Fresh-visibility behavior re-demo (optional)"
    decision: "WAIVED by owner"
    resolved: "2026-12-07 via orchestrator interactive question"
---

# Phase 161: WAL-02 Commit & Fresh-Reader Contract — Verification Report

**Phase Goal:** The db-adapter owns commit completion and fresh-reader visibility — a post-commit write is always visible to a new independent reader on the same database, on both engines, retiring the WAL-02 standing watch by fix.
**Verified:** 2026-12-07T21:55:00Z
**Status:** passed (owner confirmed all human-verification items 2026-12-07 — "All confirmed")
**Re-verification:** Yes — after post-verification source fix d4f7b835 (WR-01 closure); digest regenerated, no regressions (previous status: passed)

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria + merged plan must_haves)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: qualifying old miss captured as matched fail-first evidence before any correction | ✓ VERIFIED (override) | Literal form NOT met: 12/12 hunt attempts all `green-negative-normal`, sealed bar `freshReader.count === 0` never met (161-DIAGNOSIS.md §1, §5 hash table; 12 hunt manifest rows + 12 hash-linked attempt dirs verified on disk). Owner Branch A authorization recorded honestly (manifest `kind=diagnosis`, DIAGNOSIS §8); executor's Branch B recommendation preserved verbatim. Override accepted — see frontmatter. |
| 2 | SC2: after the adapter-seam fix, fresh independent post-commit reads proven on SQLite AND PostgreSQL — 4 facets verified separately per engine | ✓ VERIFIED | Fix commit `826488bc` present in db-adapter.mjs (sqliteTx commit-boundary hardening: commit verified via `sqlite.isTransaction` before resolve, fail-closed on ambiguous completion, commit-vs-body failure distinguished, rollback once per failure mode — read directly from source, lines ~646-690). Harness `GSD_WAL_TRACE_BACKEND` knob present (test/wal-visibility-trace.test.mjs:113), pg 4-facet expectations unit-tested. 80 `kind=proof` manifest rows (4 batches × 20), artifact hash spot-verified (proof PG/WAL-PAIR-20 run.jsonl sha256 matches manifest). Retirement note §3 records 20/20 first-attempt, zero retries, per engine. |
| 3 | SC3: no checkpoint-as-barrier; no zero-DDL relaxation without plan-phase flag + owner approval | ✓ VERIFIED | Fix diff contains no `checkpoint`/pragma/wait/retry lines (commit 826488bc inspected); frozen pragmas untouched; zero-DDL flag predeclared in 161-03-PLAN.md and outcome "none required"; pg fixture deviation is a DATA insert (role grant via fixture insert, DSN out of argv), not DDL — disclosed per-run (161-04 deviations). |
| 4 | SC4: WAL-SEQ + WAL-PAIR proof slots 20/20 first-attempt, no retries; retirement recorded for Phase 167 ledger | ✓ VERIFIED | 40 sqlite + 40 pg proof invocation dirs on disk (44/41 entries incl. attempt/contrast/dev-run); 80 proof rows counted by invocations; 161-ROUTE-WAL-RETIREMENT.md exists, append-only, carries exact fix SHA `826488bc…`, P7 cause class verbatim, watch trigger quoted verbatim (§3/§5), gate digests (§4), and receipt gating clause (§7). `kind=receipt` row present (1). |
| 5 | Ordinary gate green on the phase candidate with exact frozen skip-multiset digest | ✓ VERIFIED | Manifest `kind=gate` row: 3389/3356/0/33 exit 0, digest `d5dc5eee…` exact-matched, lint/format:check/build exit 0, D-06 attestation EMPTY. +5 delta disclosed as Plan 04's 5 authorized unit tests (confirmed: 5 parity unit tests present and passing — this verifier ran `node --test test/wal-visibility-trace.test.mjs`: 5 pass, 0 fail, 1 named default-off skip, exit 0). |
| 6 | WAL-02 standing watch retired **by fix** | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | The retirement note honestly records **RETIRED-WITH-OPEN-CAUSAL-GAP**: the fix is an evidence-bounded hardening of hypothesis H1, no mechanism was measured, and the watch trigger remains the operative detection instrument (§2, §5, §6). "Retired by fix" in the causal sense is not proven — no qualifying miss was ever reproduced against the fix. The 80/80 green proof outcomes show the contract HOLDS at the corrected SHA, but the causal claim ("this fix retires the watch") cannot be behaviorally verified by anyone, including the owner, until recurrence-triggered evidence exists. Routed to human verification. |

**Score:** 5/6 truths verified (2 via owner-authorized override recorded above; 1 behavior-unverified — waived by owner 2026-12-07; the 6th truth's mechanical components are covered by truths 2/4/5)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `161-CONTRACT-ADDENDUM.md` | Sealed predeclared bar/budget | ✓ VERIFIED | sha256 `c8fc8d2b…` matches first manifest `kind=seal` row — file unmodified since seal |
| `evidence/161-EVIDENCE-MANIFEST.jsonl` | Append-only, identity-complete rows | ✓ VERIFIED | 115 rows: 1 seal, 3 decision, 12 hunt, 12 contrast, 80 proof, 2 harness, 1 deviation, 1 diagnosis, 1 attestation, 1 gate, 1 receipt — arithmetic consistent with all summaries |
| `evidence/sqlite/` + `evidence/pg/` + `evidence/ci/` | Engine-tagged hash-linked dirs | ✓ VERIFIED | sqlite 44 dirs, pg 41 dirs, ci/ empty (consistent with LOCAL-ONLY decision); spot-verified sha256 match |
| `161-DIAGNOSIS.md` | D-04 gating note | ✓ VERIFIED | Honest: "undetermined — no qualifying miss" stated plainly; hypotheses partitioned UNSUPPORTED; discriminator predeclared |
| `161-ROUTE-WAL-RETIREMENT.md` | D-17 retirement record | ✓ VERIFIED | Complete except receipt (receipt row now exists) |
| `db-adapter.mjs` fix | sqliteTx commit-boundary hardening | ✓ VERIFIED | Read from source; wired (sqliteTx is the adapter's SQLite tx path, serialized via promise-queue mutex) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| Fix commit 826488bc | Proof/gate rows | exact-SHA attestation (kind=attestation, allowlistAudit=clean) | WIRED | Retirement §1 joins candidate `eec55ca2…` lineage, delta = planning artifacts only |
| Hunt cohort | Contrast cohort | matched recipe re-run at corrected SHA | WIRED | 12 contrast rows join to hunt cohort per DIAGNOSIS §1/§5 (no qualifying-miss row exists — honest) |
| Retirement note | Phase 167 ledger | append-only consumption gated on receipt | WIRED | §7 gating clause + `kind=receipt` row present |
| Harness pg branch | adapter pg semantics | Pool max 10 / checked-out client, independent readers | WIRED | test/wal-visibility-trace.test.mjs:452 DSN guard; DSN env-secret only (grep: no DSN in artifacts) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Verdict-parity unit tests (Plan 04's 5, incl. sealed-bar polarity) | `node --test test/wal-visibility-trace.test.mjs` | tests 6, pass 5, fail 0, skip 1 (named default-off), exit 0 | ✓ PASS |
| Adapter unit tests (post-fix d4f7b835) | `node --test test/db-adapter.test.mjs` | tests 34 (incl. 1 suite), pass 33, fail 0, skip 1, exit 0 | ✓ PASS |
| Gated harness default-off skip shape (159-LEDGER rule) | same run | skip is the named suite with default-off gate | ✓ PASS |
| Artifact hash integrity (proof PG/WAL-PAIR-20) | sha256sum vs manifest row | exact match | ✓ PASS |
| Contract seal integrity | sha256sum vs manifest seal row | exact match | ✓ PASS |
| Full ordinary gate re-run | `npm test` (full suite) | SKIP — recorded `kind=gate` row accepted as evidence; full-suite re-run is out of the fast-verification contract and would create an untracked cohort | ? SKIP |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| ENV-02 | 161-01…161-05 (all declare `[ENV-02]`) | WAL-02 fixed at the adapter seam — fresh independent post-commit reads proven on SQLite AND PostgreSQL (4 facets per engine); no checkpoint-as-barrier; zero-DDL relaxation only if honestly required and flagged | ✓ SATISFIED (with the causal-gap caveat recorded under truth 6) | All 5 plans claim ENV-02 — none orphaned; REQUIREMENTS.md maps ENV-02 → Phase 161 and marks it Complete (line 56). Every facet of the requirement's text is evidenced except the causal "fixed" claim, which is honestly qualified as retired-with-open-causal-gap |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| db-adapter.mjs | ~675-685 (commitErr path) | WR-01: rollback attempted twice on commit failure (inner handler + outer catch both run since `committed` stays false) — contradicts the documented "exactly once per failure mode" contract | ✅ FIXED (d4f7b835) | Was a ⚠️ Warning dispositioned open in 161-REVIEW-DISPOSITION.md; fixed post-verification by commit d4f7b835 (`rolledBack` flag, 3+/1−) — see Post-Fix Re-Verification below. All frozen constraints preserved. |
| 161-REVIEW-DISPOSITION.md | 4 info findings IN-01..IN-04 | open advisories | ℹ️ Info | Dispositioned open, advisory only |

No TBD/FIXME/XXX debt markers found in phase-modified product files.

### Human Verification — RESOLVED (owner confirmed "All confirmed", 2026-12-07 via orchestrator interactive question)

### 1. D-22 receipt attribution (owner only) — ✅ CONFIRMED

**Test:** Confirm the `kind=receipt` row in 161-EVIDENCE-MANIFEST.jsonl genuinely represents your attributable sign-off covering the addendum + evidence incl. the retirement note.
**Decision:** CONFIRMED genuine and current ("signed — retirement accepted as recorded"). Phase 167 may consume the retirement note verbatim per its gating clause.

### 2. SC1 override acceptance (owner only) — ✅ CONFIRMED

**Test:** Confirm acceptance of the override recorded in this report: the qualifying miss was never captured; the fix's qualification rests on the standing-watch contract, not causal proof.
**Decision:** CONFIRMED. WAL-02 remains "fixed conditionally on receipt" with the watch trigger operative — never "probably fixed."

### 3. Fresh-visibility behavior re-demonstration (optional, behavior-unverified) — ✅ WAIVED

**Test:** Re-run any single proof cell per the `behavior_unverified_items` recipe.
**Decision:** WAIVED by owner — the recorded 80-proof-row evidence (hash-spot-verified) stands as-is. The truth stays marked ⚠️ PRESENT_BEHAVIOR_UNVERIFIED in the record with the waiver noted; it is not upgraded to VERIFIED.

### Gaps Summary

No gaps. The phase's structural contract is fully delivered and honestly documented: sealed predeclared hunt (12/12 green negatives, zero stop-bar hits), owner-authorized Branch A diagnosis (honest "undetermined" cause class), evidence-bounded adapter hardening (verified in source, hash-attested), matched 12-cell contrast, 4×20/20 proof batches on both engines with hash-linked artifacts, ordinary gate green with exact skip-multiset digest, and a complete append-only retirement record with owner receipt. The single substantive caveat — SC1's fail-first miss was never captured, so the retirement is retired-with-open-causal-gap rather than a proven causal fix — is honestly recorded everywhere it matters (DIAGNOSIS, retirement note §2/§6, summaries) and is carried here as a behavior-unverified truth (owner-waived re-demo) plus resolved owner-verification items, not as a gap. All three human-verification items were resolved on 2026-12-07 by the owner's "All confirmed" response via the orchestrator interactive question: D-22 receipt CONFIRMED, SC1 override CONFIRMED, fresh-visibility re-demo WAIVED — status upgraded from human_needed to passed with no regressions. The review warning WR-01 (double-rollback on commit failure) is real in source but advisory per the disposition ledger; recommended follow-up: either fix the outer catch to skip rollback after the commit-failure path, or amend the code comment to stop claiming "exactly once." [RESOLVED post-verification: commit d4f7b835 fixed the outer-catch guard via the `rolledBack` flag — see Post-Fix Re-Verification.]

### Post-Fix Re-Verification (source delta since last verification: commit d4f7b835 only)

The single source change since the passed verification is `d4f7b835` ("fix(161): WR-01 track rolledBack so commit failure rolls back exactly once") — 3 insertions / 1 deletion, entirely inside `sqliteTx` in `db-adapter.mjs`. `git diff d4f7b835..HEAD -- db-adapter.mjs` is EMPTY — no further source drift. Verified from source:

1. **Four connect-time pragmas byte-identical (D-03 freeze):** intact at db-adapter.mjs:1056–1059 (`journal_mode = wal`, `foreign_keys = on`, `busy_timeout = 5000`, `synchronous = normal`) — only line numbers shifted by the 2 inserted lines; content unchanged.
2. **run/get/all semantics unchanged, no broad tx wrapping:** the diff touches nothing outside `sqliteTx`; no facade, queue, or wrapping changes.
3. **Fail-closed ambiguous-completion path preserved:** `committed = true` → `sqlite.isTransaction` check → ambiguous-completion error thrown WITHOUT rollback — byte-identical to the previously attested state.
4. **Original commit error never masked:** `throw commitErr` unchanged; error log line unchanged.
5. **Exactly-once rollback now true:** inner commit-failure catch sets `rolledBack = true` only after a successful rollback; outer catch guard is `if (!committed && !rolledBack)`. Failure modes: commit-fail+ok-rollback → 1 rollback; commit-fail+failed-rollback → outer retry still attempted (same as before); body-fail → 1 rollback; ambiguous → 0 rollbacks. The sealed comment (line 651) now matches behavior.

Fix report 161-REVIEW-FIX.md frontmatter and narrative match the observed source state. No verified truth regressed: truths 1/3/4/5 evidence untouched (fix confined to sqliteTx internals; the WR-01 finding was previously an advisory Warning, now resolved — strictly improving truth 2's implementation), truth 6 (behavior-unverified, owner-waived) unchanged in status.

**New covered digest:** `v2:sha256:59413d75e87667bfbe95d46e597f7ee79f811e6cf359988abdcaf87f37fa9f7a` (recomputed via `computeCoveredDigest(projectRoot, coveredFiles, 2, {phaseDir})` over the unchanged covered_files list; prior digest `5b78e883…` stale by design).

---

_Verified: 2026-12-07T21:55:00Z (updated 2026-12-07 — post-fix re-verification of d4f7b835; owner confirmation history preserved above)_
_Verifier: the agent (gsd-verifier)_
