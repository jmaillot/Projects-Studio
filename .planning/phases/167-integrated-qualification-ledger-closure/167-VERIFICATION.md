---
phase: 167-integrated-qualification-ledger-closure
verified: 2026-12-09T23:40:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/167-integrated-qualification-ledger-closure/167-15-PLAN.md
  - .planning/phases/167-integrated-qualification-ledger-closure/167-15-SUMMARY.md
  - .planning/phases/167-integrated-qualification-ledger-closure/167-GATE.md
  - .planning/phases/167-integrated-qualification-ledger-closure/167-13-SUMMARY.md
  - .planning/phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md
  - .planning/phases/167-integrated-qualification-ledger-closure/REVIEW.md
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-SEAL.json
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/167-EVIDENCE-MANIFEST.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/ledger-verify.json
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/sc1-audit.md
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/sc1-audit.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-wal02.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk04.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk06.jsonl
  - .planning/phases/167-integrated-qualification-ledger-closure/evidence/contrast.jsonl
  - .planning/REQUIREMENTS.md
  - .planning/ROADMAP.md
  - .planning/MILESTONES.md
  - .planning/STATE.md
  - scripts/qualify/gate.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/proof-gate.mjs
  - scripts/qualify/retire.mjs
  - scripts/qualify/verify-ledger.mjs
  - scripts/qualify/audit-sc1.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/seal-candidate.mjs
covered_digest: "v2:4447f2b9e1e16fb2db36c4c7b4aad4c7bcc6b62674acec1ca00f740bb0c74d016"
behavior_unverified: 0
overrides_applied: 0
human_verification: []
---

# Phase 167: Integrated Qualification & Ledger Closure — Verification Report

**Phase Goal:** Clean ordinary gate on the final integrated candidate; append-only ledger closure with every scoped item at a terminal honest disposition.
**Verified:** 2026-12-09T23:40:00Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | All eight sealed instruments exist and carry the CLI surface the plans describe | ✓ VERIFIED | `scripts/qualify/{gate,lane-runner,proof-gate,retire,verify-ledger,audit-sc1,pg-contrast,seal-candidate}.mjs` all present; each exports/prints a usage line matching the plan contracts (gate `--run --allowance [--candidate] [--out]`, lane-runner `--lane <wal-02\|flk-04\|flk-06>`, proof-gate `--lane … --file <jsonl>` + aggregate `proof`, retire `--trigger <WAL-02\|D89-01\|FLK-03>`, verify-ledger `--file <manifest>` + `--sealed-prefix-file`, audit-sc1 `--all --candidate <sha> --out <dir>`, pg-contrast `--decision --candidate --out [--run k]`, seal-candidate `[--out] [--verify-drift]`) |
| 2 | The seal honestly describes the live tree at the final candidate | ✓ VERIFIED | **Live execution:** `node scripts/qualify/seal-candidate.mjs --verify-drift` → exit 0, "no drift against `20881f734c6c086a0aecdd8c4ed31097d238c17d` (non-planning paths)"; `git status --porcelain` shows only the untracked REVIEW.md (planning) |
| 3 | The append-only evidence chain is intact and non-vacuously proven | ✓ VERIFIED | `ledger-verify.json`: `{ok:true, appendOnly:true, pathSafety:true, redaction:"clean", rows:31, parseErrors:0}`; the recorded 30550-byte prefix digest re-computed byte-for-byte = `b768655f…85641ed` matching 167-DISPOSITION-LEDGER's `manifestPrefixSha256`; 9 superseded seal history files (`167-SEAL-superseded-*.json`) + `evidence/superseded/` retention present; proof files: wal02=80 rows, flk04=41, flk06=41 (re-keyed to `f2178433…`), contrast.jsonl=18 rows; sc1-audit.jsonl 164 rows incl. exactly 20 `rawPresent:false` waived rows with the OWNER WAIVER line in sc1-audit.md |
| 4 | QUAL-01/QUAL-02 are marked Complete with honest, sourced figures and the supersession chain documented | ✓ VERIFIED | REQUIREMENTS.md:32-33 — QUAL-01 `[x]` carries observed 3528/3494/0/34 at gate seal `c41da990…`, sealed final candidate `20881f73…` (supersession #9), stale v3.23 text (3384/3351) amended not asserted (verified absent); QUAL-02 `[x]` carries the D-01 terminal-disposition bar citing 167-DISPOSITION-LEDGER.md. Chain reconciliation verified: gate @ c41da990 (167-10), proof-verdict @ f2178433 (167-13), live seal 20881f73 — documented as expected supersession in STATE.md:153, not a mismatch |
| 5 | Known accepted gaps are documented, not hidden | ✓ VERIFIED | (a) 163 raw-log waiver: named in sc1-audit.md OWNER WAIVER line + 20 honest `rawPresent:false` rows + ledger entry 19; (b) verify-ledger UTF-16 defect: recorded verbatim in STATE.md:153/166 as deferred, owner-gated, "supersession #10 forbidden without a fresh owner decision" — never silently patched (verified `verify-ledger.mjs` is at seal byte `9fe51205…`); (c) REVIEW.md findings: 1 critical (CR-01 retire.mjs write-guard incomplete), 5 warnings, 7 info, all documented with files/lines/fixes, status `issues_found` — not suppressed |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| evidence/167-SEAL.json | live seal at 20881f73 | ✓ VERIFIED | candidateSha matches, `missingInputs: []`, sealedBy 167-05 |
| evidence/proof-{wal02,flk04,flk06}.jsonl | 80/20/20 requal slots at f2178433 | ✓ VERIFIED | row counts 80/41/41 (flk files include header/meta rows), candidateSha f2178433 on requal rows |
| evidence/contrast.jsonl | 6 declared PG-contrast runs | ✓ VERIFIED | 18 rows (decl + observed), notExercisable: 0 per ledger |
| evidence/sc1-audit.{jsonl,md} | GREEN 4-lane audit | ✓ VERIFIED | 160 slot rows, 20 waived honest |
| evidence/ledger-verify.json | {ok:true} | ✓ VERIFIED | all four fields green, rows=31 |
| 167-DISPOSITION-LEDGER.md | 8 terminal rows, 3 triggers consumed | ✓ VERIFIED | WAL-02 RETIRED, reopenTriggerD89 CONSUMED, FLK-03 CONSUMED; D89-01 terminal-unmet, FLK-03 bounded-negative — never softened |
| 167-GATE.md | gate receipt at c41da990 | ✓ VERIFIED | 3528/3494/0/34 exit 0, D-06 EMPTY, skip allowance named |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Seal drift check at live candidate | `node scripts/qualify/seal-candidate.mjs --verify-drift` | exit 0, "no drift against 20881f73…" | ✓ PASS |
| Manifest prefix integrity | sha256 of first 30550 bytes | b768655f…85641ed — matches ledger record | ✓ PASS |
| Instrument usage surfaces | grep usage lines in all 8 scripts | all match plan contracts | ✓ PASS |

Note: the ordinary gate is deliberately NOT re-run at a later HEAD (per 167-15 and D-05: a second, weaker measurement would invite substitution). The sealed 3528/3494/0/34 at c41da990 stands as the only honest gate figure; drift-verification (exit 0 above) asserts the non-planning tree is byte-identical across the whole supersession chain, which is the intended invariant.

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| QUAL-01 | ✓ SATISFIED | REQUIREMENTS.md:32, traced to 167-GATE.md + seal; traceability row Complete |
| QUAL-02 | ✓ SATISFIED | REQUIREMENTS.md:33, traced to the eight-row terminal ledger; traceability row Complete |

### Honest Gaps (documented and accepted — none hidden, none blocking)

1. **D89-01 SC1–SC4 terminal-unmet** — sealed honest negative (run 48244914334, no-bundle PASSED, SC1 not credited). Named in the ledger, ROADMAP close note and MILESTONES "Honestly carried gaps".
2. **FLK-03 terminal bounded negative** — no root-cause fix credited; ~1465 boots, zero same-signature reds, never proof of absence. Named identically.
3. **verify-ledger UTF-16 prefix defect** — `verify-ledger.mjs:173` compares byte length to UTF-16 string length; default invocation false-refuses on the multibyte manifest. Deferred owner-gated (STATE.md:153); the `--sealed-prefix-file` path used at close is unaffected and non-vacuous.
4. **REVIEW.md findings open** — CR-01 (retire write-guard only covers phases 161/162/165) and WR-01..WR-05/IN-01.. are documented and uncommitted at verify time; REVIEW.md was untracked and is committed alongside this report. None invalidate the sealed evidence: they are verifier/auditor hardening items, and the evidence itself verified green through the live drift + prefix checks.
5. **163 raw-log waiver (20 slots rawPresent:false)** — ratified owner waiver, bar value stays honest, never silently dropped.

---

_Verified: 2026-12-09T23:40:00Z_
_Verifier: the agent (gsd-verifier)_
