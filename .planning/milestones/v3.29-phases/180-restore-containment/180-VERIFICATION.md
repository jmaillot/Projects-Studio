---
phase: 180-restore-containment
verified: 2026-12-14T12:00:00Z
status: passed
score: 10/10 must-haves verified
covered_files:
  - .planning/phases/180-restore-containment/180-01-PLAN.md
  - .planning/phases/180-restore-containment/180-02-PLAN.md
  - .planning/phases/180-restore-containment/180-01-SUMMARY.md
  - .planning/phases/180-restore-containment/180-02-SUMMARY.md
  - export/restore.js
  - test/restore-containment.test.mjs
  - test/restore-overwrite.test.mjs
  - docs/DEPLOY.md
  - docs/wiki/en/deploy-backups-restore.md
  - docs/wiki/fr/deploy-backups-restore.md
covered_digest: "v2:sha256:192842058d6f97fc3c04768c33a2d1a3a7ae0625ee7720dba97e2b5c7f394fab"
behavior_unverified: 0
overrides_applied: 0
re_verification: none
gaps: []
---

# Phase 180: Restore Containment Verification Report

**Phase Goal:** An overwrite-restore cannot be steered by an archive-controlled manifest into writing outside DATA_DIR — every workspace/project-scope blob swap validates flat id/path shapes at one structural gate that all consumers inherit.
**Verified:** 2026-12-14
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria + PLAN must_haves)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| SC1 | Single structural gate `blobRowShape` beside the entry regexes, called pre-flag-filter at BOTH overwrite blob-plan builders, with id/path/flag/flagged pins | ✓ VERIFIED | `export/restore.js:103-124` — defined immediately after `LOGO_ENTRY_RE` (`:86-87`), probes id-flatness THROUGH `FILE_ENTRY_RE` (`:108`, zero new `[A-Za-z0-9_-]{1,64}` declarations — grep count still 7), reasons `badBlobId`/`badBlobPath`/`prefixFlagMismatch`, codes `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`. Called at `:1831` (`overwriteProjectFragment`, inside `try { ... } catch (err) { sweepSwap(); throw err; }` `:1847-1850`) and `:2417` (workspace branch, loop `:2416-2420` hoisted ABOVE the swap `mkdirSync` calls `:2422-2423`). `grep -c 'blobRowShape('` = 3 (definition + exactly two call sites). Pre-flag-filter ordering: `blobRowShape(row)` before `isFlaggedRow(row)` at both sites. |
| SC1 (dest/src/stage derivation) | All copy sources, staging paths and swap destinations derived only from validated `{ prefix, id }` | ✓ VERIFIED | `:1842-1846` and `:2424-2428` — `src: path.join(stagingDir, shape.prefix, shape.id)`, `stage: path.join(swapDir, shape.prefix, shape.id)`, `dest: path.join(shape.prefix === 'logos' ? dirs.logosDir : dirs.filesDir, shape.id)`. No `stage: path.join(swapDir, 'files', String(row.id))` remains. |
| SC2 | A sentinel file planted outside DATA_DIR survives a hostile-manifest overwrite-restore attempt byte-identical | ✓ VERIFIED | `test/restore-containment.test.mjs` sentinel case (`BASE/victim.txt`, sha256-pinned) PASSES in this verification's own run (10/10). Suite exit 0, `fail 0`. |
| SC3 | Legitimate restores unchanged: flat workspace/project archives still restore; instance DR keeps DATA_DIR-relative ids and still restores | ✓ VERIFIED | `test/restore-overwrite.test.mjs` green (staging-symmetry extension incl. `swapDir/logos/lg1` at mid-tx); `test/restore-instance.test.mjs` green unmodified; static-slice guards prove `restoreInstanceUnit` and `streamVerifyArchive` never call `blobRowShape` (slice counts 0, whole-file NCALL=3). |
| SC4 | A named regression test fails against the pre-fix restore path (traversal blob-swap write succeeds) and passes post-fix — recorded red-then-green replay | ✓ VERIFIED | Independently resolved pre-fix revision **by content**: `git show 66351604:export/restore.js` → `grep -c 'function blobRowShape'` = **0**, and the pre-fix blob plans at that revision's `:1790-1792`/`:2355-2357` use raw `row.path` / `String(row.id)` — the vulnerable shape exactly as described. Child `b358b3a3` (where the gate landed) → count **1**. Recorded transcript in commit `8ecec493`: pre-fix suite 0 pass / 10 fail with `true !== false` on `ok === false` (id channel) and `esc-probe` observed outside `DATA_DIR` (path channel); fixed tree 10/10 green; `export/restore.js` restored byte-identically (sha256 `76ea3b00…` both sides, `git status --porcelain` empty). |
| 180-01 truth 3 (refusal shape) | Keyed refusals reuse the `reject(code, message)` pattern, reasons lowercase-camel, offending name carried | ✓ VERIFIED | `:105-106` closure mirrors `gateEntryName`; messages carry name + reason (`(badBlobId)` suffix per 180-01 deviation 1); flag mismatch is a distinct direct `throw keyed(...)` at `:116-122`. |
| 180-01 truth 4 (flag laundering closed) | A hostile row carrying a flag key is still refused — gate runs before `isFlaggedRow` | ✓ VERIFIED | Code ordering `:2416-2420` / `:1830-1834`; named test `SEC-02 SC1 (D-01): a flagged hostile row is still refused` passes. |
| 180-01 truth 6 (legitimate workspace restore + staging symmetry) | Blobs land in `FILES_DIR`/`LOGOS_DIR`, doc replaced, staging took `swapDir/<prefix>/<id>` | ✓ VERIFIED | Passing tests in both `test/restore-containment.test.mjs` (SC3 mid-tx symmetry case) and `test/restore-overwrite.test.mjs` (extended scoped case). |
| 180-01 truth 7 (instance DR untouched) | `restoreInstanceUnit` never calls the validator; instance suite green | ✓ VERIFIED | `test/restore-instance.test.mjs` green in this run; static-slice SC4 case asserts slice-of-`restoreInstanceUnit` contains 0 occurrences of `blobRowShape`. |
| 180-01 truth 8 (no swap dir left by a refused overwrite) | Workspace: mkdirs after validation loop; project: `try/catch { sweepSwap(); throw err; }` | ✓ VERIFIED | `:2416-2423` ordering in code + static slice assertions; project wrapper `:1847-1850` in code + both runtime (empty `restore-swap-*` listing) and static-slice tests pass. |
| D-03 docs sentence (180-02) | Upload/overwrite asymmetry documented in `docs/DEPLOY.md` §9 + EN/FR wiki mirrors | ✓ VERIFIED | `docs/DEPLOY.md:1184` ("consumes the archive, not at upload"); both wiki mirrors contain `restoreBlobEntryRejected` (1 occurrence each). |

**Score:** 10/10 truths verified (0 present, behavior-unverified)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| SEC-02 | 180-01, 180-02 | Overwrite-restore rejects any archive-controlled blob path or manifest id resolving outside DATA_DIR; no traversal write succeeds — closes finding `restoreOverwriteUnit.blob-swap-unvalidated-manifest-id` | ✓ SATISFIED | The gate + derived plans close every consumer seam (src/stage/dest/newIds all validated); SC4 replay proves the pre-fix traversal write and the post-fix refusal. Both PLANs declare SEC-02; no orphaned requirement found for Phase 180 in REQUIREMENTS.md. |

### Behavioral Spot-Checks (run by this verifier against the live tree)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Containment suite (SC1×4, SC2 sentinel, SC3×2, SC4 static×3) | `node --test test/restore-containment.test.mjs` | 10 tests / 10 pass / 0 fail | ✓ PASS |
| Legitimate overwrite restores (SC3 workspace) | `node --test test/restore-overwrite.test.mjs` (combined run) | 77 tests / 77 pass / 0 fail (with instance + error-codes) | ✓ PASS |
| Instance DR unchanged (SC3) | `node --test test/restore-instance.test.mjs` | included in the 77-test combined run, 0 fail | ✓ PASS |
| Error-code parity unaffected | `node --test test/error-codes.test.mjs` | included in the 77-test combined run, 0 fail | ✓ PASS |
| Backup/export round-trip | `node --test test/backup-export.test.mjs` | 21 tests / 21 pass / 0 fail | ✓ PASS |
| Pre-fix revision content (SC4) | `git show 66351604:export/restore.js \| grep -c 'function blobRowShape'` | 0 (and vulnerable `row.path`/`String(row.id)` plan at that revision's :1790-1792) | ✓ PASS |
| Gate revision content (SC4) | `git show b358b3a3:export/restore.js \| grep -c 'function blobRowShape'` | 1 | ✓ PASS |
| No second uid pattern | `grep -c 'A-Za-z0-9_-\]{1,64}' export/restore.js` | 7 | ✓ PASS |
| Call-site count | `grep -c 'blobRowShape(' export/restore.js` | 3 | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` declared or conventional for this phase; behavioral evidence delivered via the named test files above. SKIPPED (no probes).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| export/restore.js | — | TBD/FIXME/XXX/TODO debt markers | none found | — |
| test/restore-containment.test.mjs | — | stub patterns / empty implementations | none found | — |

### Human Verification Required

None. Every truth is exercised by a passing named behavioral test (SC2's sentinel and each SC1 refusal case run real archive re-mints against the live engine); the docs sentence is grep-verifiable; the SC4 red-then-green claim was independently content-verified against the recorded transcript in commit `8ecec493`.

### Gaps Summary

None. The single seam holds: `blobRowShape` is the only validator, its two call sites are exactly the two scoped blob-plan builders, both derive every downstream path from validated components, and the flagged-row filter cannot launder a hostile row past the gate. Instance DR and `streamVerifyArchive` are provably untouched, legitimate restores are unchanged, and the SC4 falsifiability artifact is genuine (pre-fix revision confirmed by content, red transcript shows the actual escape write).

---

_Verified: 2026-12-14_
_Verifier: the agent (gsd-verifier)_
