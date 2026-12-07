---
phase: 154-evidence-intake-proof-protocol
reviewed: 2026-12-06T15:30:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md
  - .planning/phases/154-evidence-intake-proof-protocol/154-01-SUMMARY.md
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 154: Code Review Report

**Reviewed:** 2026-12-06T15:30:00Z
**Depth:** standard (documentation-only phase — factual-accuracy, link-integrity and consistency review, no runtime code)
**Files Reviewed:** 7
**Status:** issues_found

## Summary

Reviewed the Phase 154 deliverables: the canonical `PROTOCOL.md` (P1–P9), the five evidence records (FLK-03/04/05/06, UPL-01), and the plan SUMMARY. Documentation-only phase, so the review targeted: attribution-claim accuracy against the cited archives and the repo, link integrity, internal consistency between PROTOCOL and the five records, and contradictions.

**Verification performed (all PASS):**

- **Anchor SHAs:** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` resolves; confirmed as parent of `7da3673a020f99006e31ca34460a9cc037fdae3f` and as peeled `v3.22.1`. `feefd23bc89e2b1f714a3b557de7074cfdb407f3` resolves and is an ancestor of the anchor. Claims in PROTOCOL and all five records match git exactly.
- **Gate numbers:** 153-EVIDENCE.md §1 (the cited qualifying run, D-07) reads tests **3384 / pass 3351 / fail 0 / skipped 33, exit 0** at `feefd23b` — exactly what PROTOCOL and every record claim. The potentially confusing 3384/3350/1-fail footer elsewhere in 153-EVIDENCE.md (line 656) is the §6d **CI main-run D-89 recurrence**, a different run from the §1 local qualifying run — no contradiction; records correctly cite §1 only.
- **Skip identity:** the named `GSD_WAL_TRACE` skip string in PROTOCOL/records is verbatim-identical to the 153-EVIDENCE.md §1 skip-reconciliation diff line, and 32+1=33 checks out.
- **Test-source line numbers (verified against static sources at the anchor):** `test/groups-config-api.test.mjs:195` (dead-mapping survival case, 8 test() blocks — consistent with the 8/8 claim); `test/restore-overwrite.test.mjs:867/882/960/1003` (each line matches the asserted identity, including the exact `claimed_by ... 'the lock released'` assertion at :882 and `assert.equal(claims.length, 2, ...)` at :1003); `test/upload.test.mjs:36` (named 413 case; `MAX_UPLOAD_MB: '1'` at :37).
- **Archive citations:** FLK-03 → 149 deferred-items #1 + 149-T2-EVIDENCE §3 (signature and 8/8 present); FLK-04 → 150 deferred-items (24/24 and green rerun 3383/3351/0/32 present, matching FLK-04 verbatim); FLK-05 → 151 deferred-items (both reds, 3/3 passes present); FLK-06/UPL-01 → 151 deferred-items + 153-RESEARCH.md §5 (run IDs `47573795758` / `47573795731` at SHA `55e6289637e8cf9129666294767f69ce5e0696c5` present, with the "actually diverged" framing) + 152-DISPOSITION.md §4 rows 1–4 and §7 item 5 (all verified).
- **Link integrity:** full sweep of all 6 evidence files: **66/66 local link targets exist, 0 dead** — matches the SUMMARY's claim exactly.
- **P9 handoff claim:** the installed GSD (`~/.config/opencode/gsd-core/bin/lib/milestone.cjs`) does perform a destructive rename/move of phase dirs into `${version}-phases` — consistent with PROTOCOL P9's premise, and the destination directory demonstrably already exists and is nonempty.
- **Internal consistency:** all five records share the identical three-role SHA attribution, six-H2 skeleton, `Status: open`, "Phase 154 attempts: none (D-08)", pending-cause-class sections, and PROTOCOL citations. PROTOCOL P7's negative-result closure paths match UPL-01's predeclared D-15 verdict paths. FLK-04/FLK-05 joint-verification language matches P8. No contradictions found between PROTOCOL and any record. Attribution discipline is consistently maintained: imported gate numbers never presented as anchor measurements; historical-red SHAs never conflated; 8/8, 24/24, 3/3 consistently labeled as observations, not proof; the 413 expected contract explicitly distinguished from the red's unknown stage/error.

## Warnings

### WR-01: SUMMARY frontmatter tags a nonexistent record `FLK-07`

**File:** `.planning/phases/154-evidence-intake-proof-protocol/154-01-SUMMARY.md` (frontmatter, `tags`)
**Issue:** The `tags` array contains `FLK-07`, but no such record exists in this phase, the milestone, or the archives — the deliverables are FLK-03/04/05/06 and UPL-01. Every other identifier in the phase is exact; a stray nonexistent ID in machine-readable frontmatter can mislead downstream greps, citation checkers, or Phase 159's reconciliation ledger into hunting for a phantom record (or, worse, silently mapping a real record to the wrong tag).
**Fix:** Replace `FLK-07` with the correct primary record tag set, e.g. `tags: [FLK-03, FLK-04, FLK-05, FLK-06, UPL-01, evidence-intake, proof-protocol, transient-chase, documentation-only]`, or drop the record ID from the tag list entirely.

## Info

### IN-01: "Deviations §2" section label has no numbered counterpart in the cited file

**File:** `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md` (Archived-red Links section)
**Issue:** The citation "[151-02-SUMMARY.md, Deviations §2]" refers to the Deviations section, but 151-02-SUMMARY.md uses unnumbered `##` headings — there is no "§2". The content itself verifies (the Deviations section at line 73 does describe the two reds and later passes), so this is a labeling imprecision only, not a factual error. Contrast with FLK-03/04/06, which cite unnumbered sections without fabricated ordinals.
**Fix:** Cite as "[151-02-SUMMARY.md, Deviations]" (drop "§2"), or cite by line anchor as 152-DISPOSITION row 3 does (`151-02-SUMMARY.md:73-77`).

### IN-02: Repeated verbatim Provenance blocks across the five records

**File:** all five evidence records (Provenance sections)
**Issue:** The anchor/gate/skip-identity provenance bullets are duplicated near-verbatim in all five records and PROTOCOL. This is a deliberate trade-off (each record standalone, "cite the protocol, don't restate" applies to rules, not provenance), but it means any future correction to the anchor SHA or gate numbers must be applied in 6 places. Note that the records do consistently use `[PROTOCOL.md](PROTOCOL.md)` links for rules — the duplication is limited to coordinates, which is acceptable.
**Fix:** None required now. If any coordinate ever needs correction, grep for the SHA across `evidence/*.md` and update all occurrences atomically; a single-source provenance include could be considered in a future milestone.

---

_Reviewed: 2026-12-06T15:30:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
