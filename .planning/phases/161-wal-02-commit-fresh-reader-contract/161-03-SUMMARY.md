---
phase: 161
plan: 03
subsystem: wal02-adapter-seam-fix-contrast
tags: [wal-02, sqlite-tx, commit-boundary, diagnosis-gated, matched-contrast, allowlist]
requires:
  - 161-DIAGNOSIS.md §7 (D-04 credit basis, owner Branch A authorization)
  - Plan 02 hunt rows (recipe identity source for the contrast)
provides:
  - db-adapter.mjs sqliteTx commit-boundary hardening (commit 826488bc)
  - 12 kind=contrast manifest rows + hash-linked contrast-01..12 artifacts
  - kind=attestation row (fix SHA + allowlist audit clean — Plan 05 exact-SHA gate input)
affects: [161-04, 161-05]
tech-stack:
  added: []
  patterns: [commit-verification-at-seam, fail-closed-ambiguous-completion, matched-same-machine-contrast, append-only-jsonl-manifest]
key-files:
  created:
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/sqlite/contrast-01..12/{run.jsonl,stdout.tap,stderr.txt} (36 files)
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/161-03-SUMMARY.md
  modified:
    - db-adapter.mjs (sqliteTx commit-boundary hardening, +37/-2)
    - .planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl (18 → 31 rows)
decisions:
  - "Fix = SQLite tx commit-boundary hardening per 161-DIAGNOSIS.md §7: commit success verified (isTransaction closed) before sqliteTx resolves; ambiguous completion fails closed; commit failure distinguished from body failure (original error never masked); rollback attempted exactly once per failure mode"
  - "No pragma/DDL/checkpoint/wait/retry change (D-03 freeze + sealed contract upheld; zero-DDL flag outcome: none required)"
  - "Matched contrast: all 12 hunt cells re-run at corrected SHA 826488bc — 12/12 contrast-green-negative-normal, identical to frozen-baseline hunt outcome; no red, diagnosis NOT reopened"
  - "WAL-02 NOT claimed fixed or retired — honest hardening disposition; D-04 causal gap explicitly open; standing watch ACTIVE"
metrics:
  duration: ~22 min wall clock (contrast launches ~3.5 min of 12 × 8-20 s)
  completed: "2026-12-07T18:52:05Z"
status: complete
commits: 3
plan_head_before: dfbc714a11c80e3a39817dec7f99c8c7be11597a
plan_head_after: 87c1e98b
actuals:
  tokens: 58000
  tasks: 3
  commits: 3
---

# Phase 161 Plan 03: Diagnosis-Gated Adapter-Seam Fix & Matched Contrast Summary

Landed the diagnosis-credited SQLite tx commit-boundary hardening (commit success verified before `sqliteTx` resolves, fail-closed on ambiguous completion) and proved it with a matched same-machine 12-cell load contrast at the corrected SHA — all 12 cells green, no red, diagnosis not reopened.

## What Was Done

- **Task 1 (commit `826488bc`):** Implemented the smallest allowlisted correction supported by 161-DIAGNOSIS.md §7 (the ONLY credit basis): `sqliteTx` now (a) distinguishes commit failure from body failure — the ORIGINAL commit error propagates, never masked, with rollback attempted exactly once per failure mode and `[db]`-style `err.code ?? 'NOSQLSTATE'` logging per the existing adapter idiom; (b) verifies commit completion before resolving — `sqlite.exec('commit')` success is confirmed by the connection no longer reporting an open transaction (`sqlite.isTransaction`, verified available on Node v24.21.0 `node:sqlite`); (c) fails CLOSED on ambiguous completion (commit ack but transaction still open) — no rollback in that state (the commit may have landed), loud error surfaced. Constraints honored: no pragma change (the four frozen pragmas byte-identical — grep-verified zero pragma-exec lines in the pin diff), no checkpoint/wait/retry/replay credit, `pgTx` untouched, facade signatures and `{ changes }` contracts untouched, no broad re-wrapping of writes (RESEARCH:137), intentional in-transaction callers preserved. Tracer proof: writer commits through the adapter tx seam → writer-API confirmation via module-global `get()` → NEW independent same-DB reader in a SEPARATE process immediately saw the exact row (`journal_mode=wal`, exit 0) — the tracer proof, distinct from proof slots, never spent as candidate credit. Semantics preservation verified live: changes contract on run/scope.run, tx returns fn result, rollback control clean with original error propagated, post-failure and concurrent tx with no deadlock.
- **Task 2 (commit `c9edfd5a`):** Matched same-machine load contrast (RESEARCH:165): the EXACT Plan 02 hunt recipe matrix (tx/conn × hold 0/25 ms × SEQ/PAIR, same tunables including the diagnostic hold factor, same launch shape incl. `--test-concurrency=2` with `test/group-mappings-api.test.mjs` for PAIR, sibling completion verified from actual test identities — 31 tests with group-mappings names) re-run at corrected SHA `826488bc`. **All 12 cells `contrast-green-negative-normal`, first attempt preserved whatever the outcome** — fresh readers saw writer-API-confirmed committed rows, controls green, identical to the frozen-baseline hunt outcome. No red: diagnosis NOT reopened. Contrast cohort separate from hunt/proof/gate (D-18). Recipe identity joined to the Plan 02 hunt cohort rows (no qualifying-miss row exists — honest hunt outcome — so the join is to the full hunt cohort per DIAGNOSIS §1/§5). Artifacts hash-linked under `evidence/sqlite/contrast-01..12/` (D-23); 12 identity-complete `kind=contrast` rows appended.
- **Task 3 (commit `87c1e98b`):** Exact-SHA fix attestation (D-27, input to Plan 05's gate): fix commit `826488bcbfb5705b0fd5facb1762217f43f74c19`; db-adapter.mjs sha256 before `ab088cad…` → after `b5d207ec…`. Allowlist audit CLEAN: `git diff --name-only` vs pin `7a6eb2a4…` = `db-adapter.mjs` (functional — the only product-code change; trace harness untouched, Plan 04 owns it) + `package.json` (administrative, pre-existing release-identity delta at `5ac80a28`, accounted via Plan 01 owner-approved route (a)); the pre-existing unstaged `package-lock.json` delta accounted in the row, deliberately NOT committed or reverted. Zero-DDL relaxation flag outcome: none required — no D-02/D-03 amendment row needed, pragmas byte-identical.

## Verification

- Task 1 automated verify: PASS (diagnosis present + non-empty; allowlist diff vs frozen pin confined to allowlisted files).
- Task 2 automated verify: PASS (jq: kind=contrast rows with sha256 + machine present — 12 rows).
- Task 3 automated verify: PASS (jq: kind=attestation row with sha256 + allowlistAudit=="clean").
- Overall: pragmas byte-identical (zero `exec('pragma` lines in pin diff — the one grep hit was the new comment text saying "No pragma change"); lint clean on db-adapter.mjs; tracer + semantics-preservation scripts exit 0; manifest 31 rows append-only (1 seal + 3 decisions + 12 hunt + 1 deviation + 1 diagnosis + 12 contrast + 1 attestation).

## Deviations from Plan

**1. [Rule 3 - Blocking issue, disclosed] Contrast launch setup errors (two re-launch blocks, all disclosed in manifest rows)**
- **Found during:** Task 2
- **Issue:** (a) First launch block: a shell `mkdir` bug — only contrast-01's dir existed, so cells 02–12 failed at redirect setup (0 s, NO test launch occurred — not scored, budget-free); re-launched. (b) Second block: executor cell-mapping error (held/pair assignment deviated from the predeclared §(d) order on 6 cells). Since the harness records true `heldMode`/hold identity in run.jsonl, identity-clean artifacts required re-running the full matrix once with the corrected predeclared mapping; the mis-mapped block was deleted before re-launch (never committed, never scored).
- **Resolution:** Full matrix re-launched once, correctly mapped, all green. Both deviations disclosed verbatim in each contrast row's note. No red was ever hidden or retried — the "no retry on red" rule was never triggered (zero reds at the corrected SHA).
- **Files:** evidence/sqlite/contrast-01..12/, manifest rows.

**2. [Rule 1 - Bug, fixed pre-commit] Attestation row initially missing D-24 top-level `sha256` field**
- **Found during:** Task 3 (own schema check `has("sha256")` → false)
- **Fix:** Set top-level `sha256` = post-fix db-adapter.mjs content hash. Corrected at write time BEFORE commit — append-only discipline against committed history preserved.
- **Files:** 161-EVIDENCE-MANIFEST.jsonl, commit `87c1e98b`.

**3. [Pre-authorized, not a deviation] package-lock.json unstaged delta left untouched** — per orchestrator instruction; accounted in the attestation row, not committed or reverted.

No stubs, no skipped tests, no unrun verifies.

## Honest Disposition (DIAGNOSIS §7 hard constraints — restated)

WAL-02 is **NOT claimed fixed or retired**. The D-04 causal gap (no measured mechanism — 12/12 green negatives at baseline, 12/12 contrast greens at the corrected SHA) remains explicitly open; the standing watch stays ACTIVE. The fix is owner-authorized hardening of the commit boundary; its qualification rests on the standing watch / future recurrence trigger, never on the green negatives or contrast greens.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: commits 826488bc, c9edfd5a, 87c1e98b (git log)
- FOUND: db-adapter.mjs hardening (isTransaction verification + fail-closed ambiguous path in HEAD source)
- FOUND: 12/12 contrast dirs under evidence/sqlite/ with run.jsonl/stdout.tap/stderr.txt
- FOUND: 12 kind=contrast rows + 1 kind=attestation row (sha256 + allowlistAudit=clean) in the 31-row append-only manifest
