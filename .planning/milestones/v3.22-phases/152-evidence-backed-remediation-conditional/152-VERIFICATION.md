---
phase: 152-evidence-backed-remediation-conditional
verified: 2026-12-06T11:35:59Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/152-evidence-backed-remediation-conditional/152-01-PLAN.md
  - .planning/phases/152-evidence-backed-remediation-conditional/152-01-SUMMARY.md
  - .planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md
  - .planning/phases/152-evidence-backed-remediation-conditional/152-CONTEXT.md
  - .planning/REQUIREMENTS.md
  - .planning/ROADMAP.md
  - .planning/STATE.md
covered_digest: "v2:sha256:de6c0729d0bcb4c93ffeaf734c6c58b38c721910d4032ff1205292d088b231aa"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 4/4
  previous_verified: 2026-12-06T07:07:33Z
  reason: >-
    Previous digest stale only because covered_files include .planning/REQUIREMENTS.md,
    .planning/ROADMAP.md and .planning/STATE.md, edited AFTER the initial verification by
    Phase 153 close-out (7980e60f) and the v3.22 milestone audit (15d6c082). The phase's
    own deliverables (152-DISPOSITION.md, 152-01-SUMMARY.md, 152-CONTEXT.md) are untouched
    since 57d9b2e0 (git log confirms). All four truths re-validated against the current tree.
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 152: Evidence-Backed Remediation (Conditional) — Verification Report

**Phase Goal:** Every shipped storage correction is the smallest demonstrated fix for a mechanism proven in Phase 150 or 151 — or, where evidence refuted the defect, the deliverable collapses to recorded evidence and a documented "no change required" disposition.
**Verified:** 2026-12-06T11:35:59Z (independent re-execution of every deterministic check against the current tree, not SUMMARY trust)
**Status:** PASSED
**Re-verification:** Yes — digest refresh after post-phase planning edits (Phase 153 close-out + v3.22 milestone audit); all four truths fully re-validated, phase deliverables byte-untouched since `57d9b2e0`

## Goal Achievement

The phase's conditional premise resolved exactly as ROADMAP anticipated: Phase 151 **refuted** application-level WAL invisibility, and Phase 150 proved **no fixable D-89 mechanism**. The deliverable therefore collapsed to the evidence-recording branch — and this re-verification confirms against the CURRENT tree that the record is real, cited evidence exists at the cited lines, the fresh-tree witness still validates independently from the retained scratch, and the phase's own product diff remains empty.

### Observable Truths (PLAN must_haves + ROADMAP criteria merged)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | STO-02 records "no adapter change required", distinguishing 40 faithful replays from 44 historical records, with five separately verified current-tree records | ✓ VERIFIED | DISPOSITION §1–§2. **Re-validated 2026-12-06T11:35Z:** historical JSONLs (24 rows `wal-trace-runs.jsonl` + 20 rows `wal-trace-runs-concurrency2.jsonl`) pass the plan's row contract via `node:assert/strict` — 44 physical rows, accounting (40 faithful + 4 controls) matches §2. Fresh 5-record witness: retained scratch `/tmp/opencode/phase152-wal.XPoUv7/runs.jsonl` still on disk — **5/5 rows validated independently** (runs 1–5 sequential, writerApiConfirmed ×1, freshReader.count=1 on `wal`, clean rollback control, heldReRead 0→afterTxEnd 1, postHocCheckpoint present, outcome `normal`); tap.log shows 0 `not ok`, `duration_ms 24089.83` ≈ recorded 24.1 s; session notes retain `HARNESS_RC=0`. Cited `151-WAL-TRACE-FINDING.md:78–85` (Comparison 1: 40/40 immediate visibility) and `:108–115` (verdict `refuted`, "STO-02 collapses to no adapter change required") re-verified verbatim at those lines. |
| 2 | D-89 diagnosed-and-retained: four hypotheses UNRESOLVED, unmasked red owned and escalated, poll contract intact | ✓ VERIFIED | DISPOSITION §3. All four hypotheses (Producer failed/delayed, Observer error, Wrong run/DB identity, WAL invisibility) individually marked UNRESOLVED — plan's grep check re-passed; source table `150-…/deferred-items.md:12–17` re-confirmed, each row UNRESOLVED upstream. `D89-EVIDENCE.md:3–5` confirms honest non-reproduction; red RETAINED from CI run 47521563470, never masked. **Poll contract re-measured independently on the current tree: `timeoutMs: 60000` = 3/0, `setTimeout(tick, 40)` = 1/2 (exactly 3,1,0,2)** — 60 s ceiling untouched. Case declaration re-confirmed at `test/restore-instance.test.mjs:617` ("89-05 DR route phrase matrix…"), Boot B `pre_restore` poll at `:640–660`. Escalation owner `@jmaillot` recorded; no rerun/masking/assertion/timeout change anywhere in the phase diff. **See "Known post-verification finding" below** — the retention disposition itself was subsequently vindicated by a live D-89 recurrence (CI run 47635835842), though that capture also exposed a test-only defect in the fork-probe legs. |
| 3 | Disposition explicitly accounts for ROADMAP criteria 1–4 including unselected-branch counterfactuals; actual product diff is empty | ✓ VERIFIED | DISPOSITION §5 criteria table + §6 audit. **Phase-scoped zero-diff audit re-run:** `git diff --name-only 4ca6e874..57d9b2e0` (BASE → phase-final commit) is restricted to the planning-only allowlist (`152-DISPOSITION.md`, `152-01-SUMMARY.md`, REQUIREMENTS/ROADMAP/STATE) — zero source/test/schema/CI/dependency/pin/tag changes from this phase. NOTE: a literal `4ca6e874..HEAD` diff now additionally shows `package.json`, `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs` — these are **Phase 153's legitimate v3.22 release-publication changes** (commits after `57d9b2e0`), not a Phase 152 regression; `git log 57d9b2e0..HEAD -- <152 deliverables>` is empty, proving the phase artifacts are untouched. Criterion 1 N/A with full counterfactual (§2); criterion 2 MET; criterion 3 correction-N/A + retention-applies split recorded; criterion 4 N/A with counterfactual, and Phase 150's induced smoke explicitly disclaimed as fail-first proof. |
| 4 | Phase 153 receives four-entry transient watch ledger, explicit upload-isolation evidence gap, and WAL-skip-vs-skip-cap handoff | ✓ VERIFIED | DISPOSITION §4 + §7. All four seams re-grep-confirmed with upstream citations resolving on the current tree: `groups-config-api.test.mjs:195` (149 deferred 5–9), `restore-overwrite.test.mjs:882` (150 deferred 43–51), `restore-overwrite.test.mjs:1003` (151 deferred 3–5 — honestly records one suite red AND one isolated red), `upload.test.mjs:36` (151 deferred 15–17 — isolation explicitly **"not documented"**, gap handed to Phase 153). **Handoff consumption confirmed:** `153-EVIDENCE.md` §6d/§7 and `v3.22-MILESTONE-AUDIT.md` show Phase 153 consumed the ledger exactly as intended — the D-89 recurrence escalated to @jmaillot per the watch contract, upload isolation still `isolated-result-unknown`, Phase 147 WAL watch carried separately. §7's intentional default-off WAL skip (env gate `GSD_WAL_TRACE=1` value-checked at `test/wal-visibility-trace.test.mjs:83–93`, re-verified) and wave-A counts 3401/3368/0/33 (re-verified at `151-02-SUMMARY.md:68–71`) stand; the ≤32-skip reconciliation obligation was discharged by Phase 153 (33 == reconciled D-01 skip inventory, `153-EVIDENCE.md:656`). |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Known post-verification finding (verdict-preserving)

Recorded for honesty; does **not** invalidate any Phase 152 truth or the disposition.

**Finding (BLOCKER-1, `v3.22-MILESTONE-AUDIT.md` §2; field-proven by CI main run `47635835842`, capture quoted in `153-EVIDENCE.md` §6d):** the restore-instance fork-probe legs are dead at every real D-89 timeout. The terminal-timeout branch in `test/restore-instance.test.mjs` passes raw `node:sqlite` `DatabaseSync` handles to probeRow callables written against the `openReader` wrapper API (`.get`), so both legs throw `TypeError: db.get is not a function` and return `{row: null, error}` — losing the writer/reader run rows and checkpoint/journal_mode captures the retain-and-escalate contract promises. The milestone's own CI capture (pollDb timeout, `ticks: 1492`, `errors: []`, both legs erroring with the TypeError) is the first live firing of the Phase 150 instrumentation, and it errored exactly this way.

**Why this does not change the Phase 152 verdict:**

- **Test-only defect** — `test/restore-instance.test.mjs`; zero product diff; discovered post-verification (first live firing occurred during Phase 153 CI, after this phase's checks ran).
- **The poll contract truth (Truth 2) is about the ceiling and tick interval**, which re-measure exactly 3/0 + 1/2 — intact. The defect is in the *diagnostic bundle content* at terminal timeout, not the poll bounds.
- **The diagnosed-and-retained disposition is vindicated, not undermined:** the D-89 red recurred under CI load exactly as the retention branch anticipated, escalated to @jmaillot per the watch contract, and was owner-adjudicated as environment-class (`153-EVIDENCE.md` §7) — never relabeled fixed, four hypotheses still UNRESOLVED.
- **Impact is on the D-89 evidence seam's FUTURE utility:** the next occurrence's bundle will again be degraded until the probe shim ships. The milestone audit carries this forward as mandatory next-milestone work (shim raw handles or convert the 3 probeRow callables to `prepare().get()`; induced-timeout smoke against the COMMITTED 60s call sites; re-adjudicate the hypothesis table against what §6d actually proves — `errors: []` over 1492 ticks already contradicts a persistent observer-error hypothesis during polling; update `150/deferred-items.md` per WARNING-3).

### ROADMAP Success Criteria Mapping

| Criterion | Branch | Verdict |
|-----------|--------|---------|
| 1 — adapter correction if STO-01 reproduced | N/A — defect refuted | ✓ Correctly recorded N/A with counterfactual; premise falsity proven from Phase 151's own finding |
| 2 — "no adapter change required" + zero product diff | Selected | ✓ MET — recorded with Phase 151 evidence + fresh 5-record witness; zero product diff re-measured over the phase range `4ca6e874..57d9b2e0` |
| 3 — D-89 correction if proven / retention if inconclusive | Retention branch | ✓ MET — diagnosed-and-retained, four hypotheses UNRESOLVED, red live + escalated to @jmaillot, never masked, poll ceiling untouched; retention subsequently exercised by a real CI recurrence (see post-verification finding) |
| 4 — fail-first proof for every shipped correction | N/A — nothing shipped | ✓ Correctly recorded N/A; empty phase-range product diff is the proof of "no corrections" |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `152-DISPOSITION.md` | Single disposition: provenance, both branches, ledger, criteria, handoff | ✓ VERIFIED | Present, substantive (§§1–7 populated with file:line citations that re-resolve against current sources); untouched since `57d9b2e0` |
| `.planning/REQUIREMENTS.md` | STO-02 + FLK-02 closed with traceability | ✓ VERIFIED | Both checkboxes `[x]`; STO-02 row `Complete — no adapter change required` linked to disposition; FLK-02 row `Complete — diagnosed-and-retained` linked; plan's traceability grep re-passed on the current (Phase 153-edited) file |
| `152-01-SUMMARY.md` | Execution summary | ✓ VERIFIED | Present, frontmatter complete, commit hashes `1bc78f3c`/`b788688c`/`57d9b2e0` re-confirmed in git log; untouched since phase |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| Phase 151 verdict + historical JSONLs + current-tree witness | STO-02 disposition | Citations at `151-WAL-TRACE-FINDING.md:78–85,108–115` re-verified; both JSONLs + scratch witness re-validated | ✓ WIRED |
| Phase 150 evidence + instrumentation | FLK-02 retention/escalation → Phase 153 | `D89-EVIDENCE.md`, `deferred-items.md:12–17`, poll counts re-measured 3/0+1/2 | ✓ WIRED (contract); probe-content seam degraded post-phase — see Known finding |
| Single disposition | Phase 153 input (both branches + 4 watches + skip cap) | §5 criteria table, §7 handoff; consumption proven by `153-EVIDENCE.md` §6d/§7 + `v3.22-MILESTONE-AUDIT.md` (seams 9–11) | ✓ WIRED |

### Behavioral Spot-Checks (re-executed 2026-12-06T11:35Z)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Historical WAL evidence validates | plan's `node -e` assert-strict over 24+20 rows | 44/44 rows pass contract, all `outcome: normal` | ✓ PASS |
| Fresh-tree 5-record witness validates | plan's `node -e` assert-strict over retained scratch `runs.jsonl` | 5/5 pass full contract incl. held 0→1 + postHocCheckpoint | ✓ PASS |
| Harness TAP had zero failures | `grep -c "not ok" tap.log` + duration | 0; `duration_ms 24089.83` matches record; `HARNESS_RC=0` in session notes | ✓ PASS |
| Poll contract unmodified | plan's count-check pipeline | Exactly `3, 1, 0, 2` | ✓ PASS |
| Disposition content gates | plan's grep battery (branches, owner, 4× UNRESOLVED, 4 seams) | All present | ✓ PASS |
| Requirements traceability | plan's checkbox/row grep | Both `[x]`, Complete, linked, FLK-02 annotated | ✓ PASS |
| Zero product diff (phase scope) | `git diff --name-only 4ca6e874..57d9b2e0` + allowlist awk | Allowlist-only | ✓ PASS |
| Deliverables untouched post-phase | `git log 57d9b2e0..HEAD -- <152 deliverables>` | Empty | ✓ PASS |
| Commits exist with correct scope | `git log 4ca6e874..57d9b2e0` | `1bc78f3c`, `b788688c`, `57d9b2e0` (`docs(phase-152-01)`) | ✓ PASS |

Harness was NOT re-invoked (plan forbids a second gated batch; verification ran against the retained scratch per the plan's `<verification>` instruction — scratch still on disk with session-notes `HARNESS_RC=0`).

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
|-------------|------------|--------|----------|
| STO-02 | 152-01 | ✓ SATISFIED (conditional branch: no adapter change required) | DISPOSITION §2; REQUIREMENTS row Complete + linked; independently confirmed by `v3.22-MILESTONE-AUDIT.md` §1 (6/6) |
| FLK-02 (fix half) | 152-01 | ✓ SATISFIED (fix half vacuous by evidence; diagnosed-and-retained per the requirement's own inconclusive clause) | DISPOSITION §3; REQUIREMENTS row Complete + annotated + linked; audit confirms "satisfied — but the evidence seam for the NEXT occurrence is broken (BLOCKER-1)", a post-phase test-only carry-forward |

No orphaned requirements for Phase 152.

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| — | No debt markers (TBD/FIXME/XXX) in phase-changed files; `XXX` grep hits are `mktemp` template strings | ℹ️ Info | None |
| `152-DISPOSITION.md` §7 | Cites `.planning/ROADMAP.md:175-184` for the Phase 153 skip cap; post-phase ROADMAP edits drift the gate's line numbers further | ℹ️ Info | Citation drift only, content resolves; no action required |
| `test/restore-instance.test.mjs` (NOT a phase-152 file) | Fork-probe legs throw `TypeError: db.get is not a function` at terminal timeout (raw DatabaseSync vs wrapper API) | 📋 Advisory (post-verification, new scope) | Test-only; degrades the D-89 evidence seam's future captures; carried forward as BLOCKER-1 by `v3.22-MILESTONE-AUDIT.md` with mandatory next-milestone fix. Predates nothing in this phase's diff — Phase 152 changed zero test files. |

### Human Verification Required

None — docs-only evidence phase; every must-have resolved deterministically on re-run. The D-89 escalation to `@jmaillot` was **discharged** post-phase (owner adjudication recorded in `153-EVIDENCE.md` §7); the upload-isolation gap and the probe-shim fix are next-milestone carry-forwards by design, not verification gaps in this phase.

### Gaps Summary

No gaps. The phase delivered exactly what its conditional contract required on the refuted/inconclusive evidence branch: an auditable single disposition, independently validatable witnesses (still validatable from retained scratch), synchronized traceability, and a demonstrably empty product diff over its own commit range. The single post-verification finding (dead fork-probe legs) is a test-only defect in a file this phase never touched, discovered at the first live firing during Phase 153 CI; it is recorded above for honesty and carried forward by the milestone audit — it does not invalidate the disposition, which the recurrence itself corroborates.

---

_Verified: 2026-12-06T11:35:59Z (re-verification — digest refresh + full truth re-validation against current tree)_
_Verifier: gsd-verifier (goal-backward, all checks re-executed independently of SUMMARY claims)_
