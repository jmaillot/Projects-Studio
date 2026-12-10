---
phase: 165-d89-01-ci-restore-readiness
verified: 2026-12-10T07:15:08Z
status: passed
score: 37/37 must-haves verified
score_note: "Score is over the AMENDED truths: original truths as amended by 165-REGRADE + the owner-ratified gap-closure (165-05/165-06) + the terminal disposition. 'passed' means the phase's definition of done — a honest, sealed, terminal disposition — is achieved. D89-01 is TERMINAL-UNMET; SC1 was NOT met. See the honest-disposition section below."
goal_attainment: terminal-honest # D89-01 closes terminal-unmet on the sealed honest negative; the disposition itself is honest and complete per owner decision D-01 (2026-12-09)
covered_files:
  - .github/workflows/ci.yml
  - .github/workflows/d89-proof.yml
  - .planning/phases/165-d89-01-ci-restore-readiness/165-01-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-01-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-02-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-02-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-03-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-03-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-04-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-04-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-05-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-05-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-06-PLAN.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-06-SUMMARY.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-DIAGNOSIS.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-GAP-PLAN-VERIFICATION.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-REGRADE.md
  - .planning/phases/165-d89-01-ci-restore-readiness/165-RECAPTURE.md
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/capacity.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/d89-preload.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.test.mjs
  - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
  - .planning/phases/165-d89-01-ci-restore-readiness/evidence/165-EVIDENCE-MANIFEST.jsonl
  - .planning/REQUIREMENTS.md
  - .planning/phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md
covered_digest: "v2:sha256:baf17d85036c1dc67ad115dba8e58badee26814f490fd621e4216b1a16b2d102"
digest_method: "canonical gsd-tools verification fingerprint verb (v2), recomputed 2026-12-10 — subagent initially used an ad-hoc sha256 method; replaced with the tool-computed digest."
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 24/37
  gaps_closed:
    - "Gap 1 — ENV-01/SC1 credit path: closed via the single owner-authorized re-capture D89R-01 (run 48244914334, honest negative no-bundle/named-case-not-failing) and closed TERMINAL-UNMET by the owner's TERMINAL-HONEST AMENDMENT (2026-12-09); reopenTriggerD89 CONSUMED."
    - "Gap 2 — classifier journal_mode shape defect: legIsFull fixed (accepts object and string; null/number/empty stay incomplete), fixture 8 pins the live shape, all six retained bundles re-graded full + repairedSeamPass:true (165-REGRADE; evidence/regrade/REG-D89H-01..06.json on disk)."
    - "Gap 3 — raw bundle/TAP not retained: retention made structural (capture ci persists bundle + raw TAP); the D89R-01 stdout.tap is committed at evidence/ci/48244914334/ (sha256 91f6f288… matching report.tapSha256)."
    - "Gap 4 — deferred proof-path tooling: built and exercised by Phase 167 (scripts/qualify/{seal-candidate,proof-gate,pg-contrast,retire}.mjs committed; PG contrast batch ran 6/6; retirement receipts verified; QUAL-01/QUAL-02 COMPLETE in REQUIREMENTS.md)."
  gaps_remaining: []
  regressions: []
gaps: []
---

# Phase 165: D89-01 CI Restore Readiness — Verification Report (MILESTONE-CLOSE RE-VERIFICATION)

**Phase Goal (ROADMAP):** The restore-instance pollDb timeout under CI load is fixed at the identified cause — SC1 finally met at the real restore-instance seam under representative CI load, retiring the sealed reopening trigger by fix.
**Verified:** 2026-12-10T07:15:08Z (HEAD `07f5e01e`)
**Status:** `passed` — the phase's definition of done was achieved via the owner-ratified gap-closure (165-05/165-06) + the TERMINAL-HONEST amendment. **This does NOT mean SC1 was met.**
**Re-verification:** Yes — after gap closure (original 2026-12-08 report below in archive; gaps 1–4 all closed)

---

## ⚠️ HONEST DISPOSITION — READ FIRST

**D89-01 is TERMINAL-UNMET.** SC1–SC4 close **UNMET** on the sealed honest negative:

- The single owner-authorized CI re-capture slot (`D89R-01`, run **48244914334** — the number stated in 165-RECAPTURE.md and the ledger; the closeout request's "48242914334" was a transcription slip, verified against the file) was dispatched 2026-12-09T06:35:15Z and consumed exactly once. The named D89 case (`89-05 DR route phrase matrix`) **PASSED on the real GitHub runner** at the fixed classifier — `grade: no-bundle`, reason `named-case-not-failing`. **SC1 is explicitly NOT credited; nothing is re-labelled.**
- The sealed trigger `reopenTriggerD89` ("the next discriminating bundle from either restore family reopens the record" — joined verbatim from the sealed manifest, digest `faad086c…` untouched, `git diff --exit-code` clean per the 167 lint-batch receipts) was **CONSUMED by owner decision 2026-12-09**.
- REQUIREMENTS.md ENV-01 is `[x]` carrying the **TERMINAL-HONEST AMENDMENT**; 167-DISPOSITION-LEDGER.md §D89-01 carries the terminal row with the owner receipt verbatim: "D89-01 reopenTriggerD89: CONSUMED. Owner accepts the sealed honest negative… SC1–SC4 close terminal-unmet."
- **`passed` here means the disposition is honest and complete** — the bounded negative is carried, the trigger is consumed, no row is left open, no classification was fabricated — per owner decision D-01 (QUAL-02 amended to "every scoped item reaches a terminal honest disposition with exact-SHA proof"). It is NOT a claim that the timeout was fixed.

## Goal Achievement (amended truths)

### Original gaps — closed-by / amended-by

| # | Original gap (2026-12-08) | Verdict | Closed / amended by | Evidence |
|---|---|---|---|---|
| 1 | No qualifying full+repairedSeamPass ci-dispatch bundle; SC1–SC4 OPEN | **CLOSED-AMENDED (terminal-unmet)** | 165-06 T3: single owner-authorized re-capture D89R-01, credit only if earned → honest negative (`no-bundle`/`named-case-not-failing`); then owner TERMINAL-HONEST AMENDMENT closes SC1–SC4 UNMET and consumes `reopenTriggerD89` | 165-RECAPTURE.md; REQUIREMENTS.md ENV-01 row; 167-DISPOSITION-LEDGER.md §D89-01; ledger run id 48244914334 present in `d89-attempts.jsonl` |
| 2 | `legIsFull` rejects the live `journal_mode` object — no live bundle could ever grade `full` | **CLOSED** | Classifier fixed (accepts object + string; null/number/empty stay incomplete); fixture 8 pins the live shape; six retained bundles re-graded through the fixed classifier: all **full + repairedSeamPass:true** | 165-REGRADE.md; `evidence/regrade/REG-D89H-01..06.json` on disk (6 files + summary.jsonl) |
| 3 | Raw bundle/TAP not persisted; D89W-05 unre-adjudicable | **CLOSED** | Retention made structural (`capture ci` persists bundle + raw TAP; `import-ci --recapture` re-derives from retained bytes); the D89R-01 `stdout.tap` is committed (sha256 `91f6f288…` = `report.tapSha256`) | 165-RECAPTURE.md §Retention; `evidence/ci/48244914334/` on disk |
| 4 | `seal-candidate`, `qualify --stage proof`, PG contrast, retirement writer absent | **CLOSED (deferred → discharged)** | Deferred to Phase 167 QUAL-01/QUAL-02 per the gap-closure routing; Phase 167 built and exercised all of it | `scripts/qualify/{seal-candidate,proof-gate,pg-contrast,retire}.mjs` exist and are committed (qualify verb map frozen in 167-05); PG contrast batch ran **6/6**; three retirement receipts verified (WAL-02 D-22 sign-off receipt `kind=receipt`, FLK-03 + D89-01 owner consumption receipts); QUAL-01/QUAL-02 **COMPLETE** in REQUIREMENTS.md coverage table |

**Score:** 37/37 truths verified over the amended set — 24 original ✓ + 11 formerly-failed truths closed/amended as above + 2 formerly-PRESENT_BEHAVIOR_UNVERIFIED truths now exercised (seal-candidate exists and gated the 167 proof batches; the PG contrast ran 6/6 with DSN env-only, artifacts sealed grep-free). Zero behavior-unverified, zero overrides.

### Honest-negative preservation (spot-checks, read-only)

| Check | Command | Result | Status |
|---|---|---|---|
| Run number in 165-RECAPTURE.md | `grep 48244914334` | Stated 4×; also in ledger rows and ledger §D89-01 | ✓ PASS (prompt's 48242914334 was a slip) |
| Honest negative recorded | Read 165-RECAPTURE.md | Named case PASSED on real runner; SC1 not credited; no `recapture-import` row; one honest `recapture-retention-failure` row (`reason: import-refused`); "no re-labelling, no correction, no A/B, no retirement" stated once | ✓ PASS |
| ENV-01 terminal amendment | `grep TERMINAL-HONEST REQUIREMENTS.md` | `[x]` with TERMINAL-HONEST AMENDMENT (2026-12-09): terminal-unmet, SC1–SC4 UNMET, trigger CONSUMED, lane audit-only (slots:0) | ✓ PASS |
| Ledger terminal row + trigger verbatim | Read 167-DISPOSITION-LEDGER.md §D89-01 | Terminal row present; trigger quoted verbatim from manifest `"reopenTriggerD89": "the next discriminating bundle from either restore family reopens the record"` (byte-verified against manifest.json); owner receipt verbatim; CONSUMED 2026-12-09 | ✓ PASS |
| Sealed manifest untouched | 167 ledger lint-batch receipts | 165 `diagnostics/manifest.json` (`faad086c…`) `git diff --exit-code` clean | ✓ PASS |
| Gap-4 tooling exists + exercised | `ls scripts/qualify/` + 167 plans/coverage | 8 modules committed (`a6de3caa…` lineage); PG contrast 6/6; QUAL-01/QUAL-02 Complete | ✓ PASS |
| Re-grade artifacts | `ls evidence/regrade/` | REG-D89H-01..06.json + summary.jsonl on disk | ✓ PASS |

No npm test run (per instruction); all evidence above is file/ledger verification.

### Requirements Coverage

| Requirement | Status | Evidence |
|---|---|---|
| **ENV-01** | ✓ CLOSED — **terminal-unmet, honest negative, trigger consumed** | REQUIREMENTS.md ENV-01 `[x]` with TERMINAL-HONEST AMENDMENT; 165-RECAPTURE.md; 167-DISPOSITION-LEDGER.md §D89-01. Phase 165's obligations (diagnose honestly, retain evidence, spend one authorized capture, never fabricate) all discharged. |

### Prohibitions — still held

All six judgment-tier prohibitions from the original report remain HELD: no masking (test bytes contract-preserved), no local-as-CI, no instrument perturbation, no D89/WAL conflation, no pre-committed mechanism, no slot retry/substitution (the single re-capture slot consumed exactly once, guarded by `recaptureGuardProblems` on every path).

### Gaps Summary

None. All four original gaps are closed or amended as tabled above; the gap-closure cycle (165-05/165-06, plan-verification revision 2: 0 blockers) is complete and dispositioned. The milestone can proceed: D89-01 stands as a sealed, audit-only terminal-unmet row with its reopening trigger consumed — the honest terminal per owner decision D-01.

---

_Verified: 2026-12-10T07:15:08Z_
_Verifier: gsd-verifier (milestone-close re-verification)_
