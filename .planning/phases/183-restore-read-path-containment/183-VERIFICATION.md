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
covered_digest: "v2:sha256:9b5d9e124c9d479423dfe8100125eb78643d83ef1903019604815702e5b3f579"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: none
  previous_score: n/a
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 183: Restore read-path containment (F1/MED-01/F4) Verification Report

**Phase Goal:** No archive-controlled manifest row can make a restore path read from outside `DATA_DIR` — `restoreImportAsNew`'s blob-plan `src` and `repairFromSnapshot`'s id/path joins validate through the same flat-shape contract the overwrite path already enforces, closing phase-180 residuals F1, MED-01, and the F4 DEPLOY §9 doc amend.
**Verified:** 2026-12-15
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | (SC1) Every `manifest.files[]` row in `restoreImportAsNew` passes `blobRowShape` before any `src`/`dest` construction; hostile traversal row refuses keyed, copies nothing outside staging contract | ✓ VERIFIED | export/restore.js:1110 — `const shape = blobRowShape(row)` is the FIRST statement inside the blob-plan loop, before the `isFlaggedRow` filter (:1111); src/dest built exclusively from `shape.prefix`/`shape.id` (:1122), no raw `row.path`/`row.logo` survives in the function; keyed throw caught, staging swept, `failWith(err)` (:1124-1128). Behavioral proof: named test `F1 (import-as-new)` (test/restore-containment.test.mjs:714) runs a real hostile archive end-to-end post-fix — `ok:false`, `code:'restoreBlobEntryRejected'`, sentinel byte-identical, no blob copy, no restored workspace, staging swept — **passes live (12/12, exit 0)** |
| 2 | (SC2) `repairFromSnapshot` resolves snapshot blob ids/paths only through validated flat shapes — structural invariant | ✓ VERIFIED | export/restore.js:1654-1666: repair-local alias `const blobShape = blobRowShape;` (same function object — no second implementation, confirmed by reading the alias line), `snapShapes` mapped through it, `snapIds` from validated shapes, copy source `path.join(repairDir, shape.prefix, shape.id)`. No raw `String(f.id)` join or `snapEntry.path` copy survives in the function. Structural invariant pinned by slice test (test:759) asserting the alias-based resolution, absence of raw joins, and shape-derived copy source — passes live |
| 3 | (SC3) Gate count pin = 4 call sites; DR/verifier static slices still assert no gate leakage | ✓ VERIFIED | Live grep: `blobRowShape(` in export/restore.js = **4** (:107 def, :1110 import-as-new, :1854 workspace, :2440 project). Test pin at :638-639 asserts `calls === 4`. DR slice asserts `!dr.includes('blobRowShape')` (:645); verifier slice asserts `!stream.includes('blobRowShape')` (:652) — both green in the live run. The exempt DR `blobFor` raw-src at :3241 is inside `restoreInstanceUnit`, exactly per D-10 scope guard and deviation #1's honest record |
| 4 | (SC4) Named regression test fails pre-fix, passes post-fix; DEPLOY §9 names `restoreEntryRejected` for the extraction path channel | ✓ VERIFIED | Content-resolution replay claims independently re-verified against git: `git show 13b3030a:export/restore.js \| grep -c` gate-signature = **0**; child `da0c95c2` = **1** — matches SUMMARY. The red manifest (`ok:true` reachability rather than sentinel copy, deviation #3) is honestly recorded in the SUMMARY with a coherent reachability analysis (flagged-row construct is the only red-pre-fix/green-post-fix shape; non-flagged traversal is refused earlier by extraction completeness, ungreenable post-fix). The red failure kind recorded ("pre-fix the flagged row was silently skipped and the run completed ok:true") matches the test's own assertion message and the pre-fix code path (`isFlaggedRow` filter preceded any gating). docs/DEPLOY.md:1195 names `restoreEntryRejected` for the extraction-path channel in the import-as-new context; overwrite-channel sentences unchanged. Working tree clean for export/restore.js (`git status --porcelain` empty) |

**Score:** 4/4 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `export/restore.js` | 4th blobRowShape call site (pre-flag-filter) in restoreImportAsNew; validated joins in repairFromSnapshot | ✓ VERIFIED | Substantive and wired; gate ordering matches D-01 (validate before flag filter); try/catch sweep+failWith present |
| `test/restore-containment.test.mjs` | F1 + MED-01 named regression cases; NCALL pin 3→4 | ✓ VERIFIED | Both named tests present (:714, :759), substantive (sentinel byte-identity, blob-dir invariants, staging sweep, slice boundaries with vacuity-proof), and passing |
| `docs/DEPLOY.md` §9 | `restoreEntryRejected` named for import-as-new extraction-path channel | ✓ VERIFIED | Line 1195, one-sentence amend exactly as planned; overwrite-channel text untouched |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| restoreImportAsNew blob-plan build | blobRowShape | direct call, pre-flag-filter | WIRED | export/restore.js:1110; src derived from validated `shape.prefix`/`shape.id` only |
| repairFromSnapshot join/copy | blobRowShape | repair-local alias (`blobShape`) | WIRED | export/restore.js:1654-1655 — alias binds the same function (no second implementation); deviation #2 verified honest: a direct 5th textual call would have broken the NCALL=4 pin the plan itself mandates |
| NCALL pin | gate count 4 | static occurrence count | WIRED | test/restore-containment.test.mjs:638-639, green live |

### Data-Flow Trace (Level 4)

N/A — security-containment phase; every rendered/persisted value chain relevant here (refusal code → run row) flows through the pre-existing `failWith` keyed-error path, confirmed wired in the F1 test (`result.code === 'restoreBlobEntryRejected'`).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Containment suite green post-fix | `node --test test/restore-containment.test.mjs` | exit=0; tests 12, pass 12, fail 0 | ✓ PASS |
| Gate count pin | `grep -c 'blobRowShape(' export/restore.js` | 4 | ✓ PASS |
| No raw row.path src in import path | `grep -n 'src: path.join(stagingDir, row.path'` | only :3241 (exempt DR `blobFor`, per D-10) | ✓ PASS |
| Pre-fix revision gate-signature count | `git show 13b3030a:export/restore.js \| grep -c '<gate signature>'` | 0 | ✓ PASS |
| Child commit gate-signature count | `git show da0c95c2:export/restore.js \| grep -c '<gate signature>'` | 1 | ✓ PASS |
| Tree clean for restore.js | `git status --porcelain -- export/restore.js` | empty | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` probes declared or conventional for this phase; the named containment suite serves as the behavioral probe (run live, exit 0).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| SEC-02 (extension) | 183-01 | Overwrite-restore rejects any archive-controlled blob path/manifest id resolving outside DATA_DIR — extension closes F1 (import-as-new channel) and MED-01 (repair joins) | ✓ SATISFIED | REQUIREMENTS.md maps SEC-02 to Phase 180 (Complete); this phase is the declared extension (PLAN frontmatter `requirements: [SEC-02]`), closing the 180-SECURITY-REVIEW F1/MED-01 residuals with the same flat-shape contract. No orphaned requirement IDs — SEC-02 is the only ID in any 183 plan and it is accounted for |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| export/restore.js | 3241 | raw `row.path` src construction | ℹ️ Info | Exempt DR unit site (`restoreInstanceUnit.blobFor`), explicitly required untouched by D-10/SC3 and asserted gate-free by the static slice — not a leak |
| — | — | TBD/FIXME/XXX debt markers | — | None found in any phase-modified file |

### Human Verification Required

None — all four truths carry deterministic evidence (live behavioral test, static slices, git content-resolution, doc grep). No visual, real-time, or external-service surface is involved.

### Deviations Audit (SUMMARY honesty check)

All three documented deviations were independently confirmed:

1. **DR scope guard vs Task-2 grep** — the raw `src: path.join(stagingDir, row.path)` at :3241 is genuinely inside `restoreInstanceUnit`'s `blobFor`, which SC3/D-10 require untouched. Recorded, not papered over.
2. **Repair-local alias** — `const blobShape = blobRowShape;` is a pure rebinding (no wrapper, no second implementation); the structural invariant holds and the NCALL=4 pin is honest.
3. **F1 red failure kind** — the pre-fix red manifests as `ok:true` (flagged row skipped pre-gate), not a sentinel copy. The SUMMARY records this as an honest observation with a sound reachability analysis; the flagged-row construct is the only red-pre-fix/green-post-fix shape, and the invariant assertions (sentinel byte-identity, no blob mutation, keyed refusal, staging sweep) hold post-fix. The 180-review's "traversal READ reachable" overstatement is noted rather than hidden.

### Gaps Summary

None. All four success criteria verified against the live codebase with behavioral evidence; the SC4 replay's content-resolution claims reproduce exactly; the working tree is clean.

---

_Verified: 2026-12-15_
_Verifier: the agent (gsd-verifier)_
