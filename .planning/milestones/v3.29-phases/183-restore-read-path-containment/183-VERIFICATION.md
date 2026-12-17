---
phase: 183-restore-read-path-containment
verified: 2026-12-15T00:00:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/183-restore-read-path-containment/183-01-PLAN.md
  - .planning/phases/183-restore-read-path-containment/183-01-SUMMARY.md
  - export/restore.js
  - test/restore-containment.test.mjs
  - docs/DEPLOY.md
covered_digest: "v2:sha256:4167c9b0d88051ea596aec64611598bcf82313e54fbeaea811b6544c9881ac95"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 4/4
  gaps_closed: []
  gaps_remaining: []
  regressions: []
gaps: []
---

# Phase 183: Restore read-path containment (F1/MED-01/F4) Verification Report

**Phase Goal:** No archive-controlled manifest row can make a restore path read from outside `DATA_DIR` — `restoreImportAsNew`'s blob-plan `src` and `repairFromSnapshot`'s id/path joins validate through the same flat-shape contract the overwrite path already enforces; DEPLOY §9 refusal-code correction (F4).
**Verified:** 2026-12-15 (re-verification after review-fix cycle WR-01/WR-02 — commits 93960b7a, 5884d48a)
**Status:** passed
**Re-verification:** Yes — after gap-free review-fix iteration 1

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | (SC1) Every `manifest.files[]` row in `restoreImportAsNew` passes `blobRowShape` before any `src`/`dest` construction; hostile traversal row refuses keyed, copies nothing outside staging contract | ✓ VERIFIED | export/restore.js:1110 — `const shape = blobRowShape(row)` is the FIRST statement inside the blob-plan loop, before the `isFlaggedRow` filter (:1111); src/dest built exclusively from `shape.prefix`/`shape.id` (:1122), no raw `row.path`/`row.logo` survives in the function; keyed throw caught, staging swept, `failWith(err)` (:1124-1128). Behavioral proof: named test `F1 (import-as-new)` (test/restore-containment.test.mjs) runs a real hostile archive end-to-end — `ok:false`, `code:'restoreBlobEntryRejected'`, sentinel byte-identical, no blob copy, staging swept — **passes live (12/12, exit 0)**. Unchanged by the fix cycle (93960b7a touched only repairFromSnapshot + its test) |
| 2 | (SC2) `repairFromSnapshot` resolves snapshot blob ids/paths only through validated flat shapes — validate BEFORE flag-filter (D-01), WR-01 corrected ordering | ✓ VERIFIED | export/restore.js:1654-1666: repair-local alias `const blobShape = blobRowShape;` (same function object, no second implementation); WR-01 reorder confirmed live at :1661 — `rows.map(f => blobShape(f)).filter((f, i) => !isFlaggedRow(rows[i]))` — every row hits the validator FIRST, the flag filter runs SECOND, so a flagged+hostile row throws the keyed refusal instead of being silently skipped. Well-formed flagged rows still excluded from copy lookup and `snapIds` (filter semantics preserved; their dest merely unlinked). No raw `String(f.id)` join or `snapEntry.path` copy survives. Structural pin extended in the test cell `MED-01 (repair)`: regex match on the exact map-then-filter expression plus an index-order check (`frag.indexOf('blobShape(f)') < frag.indexOf('isFlaggedRow(')`) — both green live |
| 3 | (SC3) Gate count pin = 4 call sites; DR/verifier negative slices still assert no gate leakage | ✓ VERIFIED | Live grep: `blobRowShape(` in export/restore.js = **4** (:107 def, :1110 import-as-new, :1860 workspace, :2446 project) — the WR-01 fix reused the repair-local alias, adding NO new textual call site. Test pin asserts `calls === 4`; DR slice asserts `!dr.includes('blobRowShape')`; verifier slice asserts `!stream.includes('blobRowShape')` — all green in the live run. The exempt DR `blobFor` raw-src (instance-unit, path-keyed by construction) is unchanged, per D-10 scope guard and deviation #1's honest record |
| 4 | (SC4) Named regression test fails pre-fix, passes post-fix; DEPLOY §9 refusal-channel attribution corrected (WR-02/F4) | ✓ VERIFIED | The pre-fix content-resolution replay from the initial verification remains valid — the fix commits are additive (git: 93960b7a = +22/-1 across restore.js + test, 5884d48a = +6/-2 docs-only; the pre-fix code the replay proved red on is a strict subset of current code on the still-hostile path). WR-02 rewrite confirmed live in docs/DEPLOY.md:1194-1199: traversal-path declared row → extraction completeness → `restoreArchiveIncomplete`; archive physically carrying a traversal-named entry → verify stage → `restoreEntryRejected`; extractable shape mismatches → blob-plan stage → `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`; import-as-new inherits all three via those stages and never synthesizes `restoreEntryRejected` like the overwrite branch. Working tree clean for export/restore.js, test file, and docs/DEPLOY.md (`git status --porcelain` — only planning docs, not phase files) |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `export/restore.js` | 4th blobRowShape call site (pre-flag-filter) in restoreImportAsNew; validated map-then-filter joins in repairFromSnapshot | ✓ VERIFIED | Substantive and wired; D-01 ordering now holds in BOTH paths; try/catch sweep+failWith present in the import path; repair staging swept in `finally` |
| `test/restore-containment.test.mjs` | F1 + MED-01 named regression cases; NCALL pin 4; WR-01 structural + index-order assertions | ✓ VERIFIED | MED-01 cell extended with the exact map-then-filter regex and `indexOf` ordering check; NCALL pin asserts 4; all 12 tests pass live |
| `docs/DEPLOY.md` §9 | Corrected refusal-channel attribution (WR-02 proposal verbatim) | ✓ VERIFIED | Lines 1194-1199 match REVIEW.md's proposed text; overwrite-channel sentences (:1192-1193) unchanged |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| restoreImportAsNew blob-plan build | blobRowShape | direct call, pre-flag-filter | WIRED | export/restore.js:1110; src derived from validated `shape.prefix`/`shape.id` only |
| repairFromSnapshot join/copy | blobRowShape | repair-local alias (`blobShape`) | WIRED | export/restore.js:1654; alias binds the same function; WR-01 reorder routes every row through it before the flag filter |
| NCALL pin | gate count 4 | static occurrence count | WIRED | test/restore-containment.test.mjs, green live (4 occurrences confirmed by grep) |

### Data-Flow Trace (Level 4)

N/A — security-containment phase; every value chain relevant here (refusal code → run row) flows through the pre-existing `failWith` keyed-error path, confirmed wired in the F1 test (`result.code === 'restoreBlobEntryRejected'`).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Containment suite green post-fix (re-run live) | `node --test test/restore-containment.test.mjs` | exit=0; tests 12, pass 12, fail 0 | ✓ PASS |
| Gate count pin | `grep -n 'blobRowShape(' export/restore.js` | 4 (:107, :1110, :1860, :2446) | ✓ PASS |
| WR-01 map-then-filter ordering | read export/restore.js:1661 | `rows.map(f => blobShape(f)).filter((f, i) => !isFlaggedRow(rows[i]))` | ✓ PASS |
| Well-formed flagged-row behavior preserved (repair) | read :1661-1666 | filter still excludes flagged rows from `snapShapes`/`snapIds`; copy lookup `snapShapes.find` only sees validated non-flagged shapes | ✓ PASS |
| Well-formed flagged-row behavior preserved (import) | read :1110-1120 | flagged rows still counted as `missingBlobRestored` and skipped before copy lookup | ✓ PASS |
| WR-02 §9 codes present | `grep -n 'restoreArchiveIncomplete\|restoreEntryRejected\|restoreBlobEntryRejected\|restoreBlobFlagMismatch' docs/DEPLOY.md` | :1192, :1197-1199 — attribution corrected | ✓ PASS |
| Fix-commit scope | `git show --stat 93960b7a 5884d48a` | restore.js + test (WR-01); DEPLOY.md only (WR-02) — no other files touched | ✓ PASS |
| Tree clean for phase files | `git status --porcelain` filtered | empty for export/restore.js, test/, docs/DEPLOY.md | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` probes declared or conventional for this phase; the named containment suite serves as the behavioral probe (run live, exit 0, 12/12).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| SEC-02 (extension) | 183-01-PLAN.md (`requirements: [SEC-02]`) | Manifest blob-shape validated at consume time across restore paths; no archive-controlled row reads outside DATA_DIR | ✓ SATISFIED | SC1-SC4 all verified above, including the WR-01 repair-path ordering that closes the last flagged-row bypass; DR path exempt by design (path-keyed contract, documented + tested) |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| (none) | — | No TBD/FIXME/XXX/TODO markers, no stub returns in phase-touched files | — | — |

### Human Verification Required

None. All four truths are backed by the live 12/12 containment suite plus structural slice assertions; no visual, real-time, or external-service surface is in scope.

### Gaps Summary

None. The review-fix cycle introduced no regressions: SC1 unchanged, SC2 strengthened (validate-before-flag-filter now holds in both restore paths), SC3 NCALL pin intact at exactly 4 (alias reuse, no new call site), SC4 doc correction landed verbatim with no code refusal behavior change. Requirements SEC-02 traceability intact. Phase goal achieved in the current tree.

---

_Verified: 2026-12-15_
_Verifier: the agent (gsd-verifier)_
