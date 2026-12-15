---
phase: 183-restore-read-path-containment
reviewed: 2026-12-15T00:00:00Z
depth: deep
files_reviewed: 3
files_reviewed_list:
  - export/restore.js
  - test/restore-containment.test.mjs
  - docs/DEPLOY.md
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
status: issues_found
---

# Phase 183: Code Review Report (Restore Read-Path Containment)

**Reviewed:** 2026-12-15
**Depth:** deep (cross-file, call-chain and reachability analysis)
**Files Reviewed:** 3
**Status:** issues_found

## Summary

The F1/MED-01 fix itself is sound. `restoreImportAsNew`'s blob-plan loop now calls `blobRowShape(row)` as the first statement for every `manifest.files[]` row, strictly before the `isFlaggedRow` filter (export/restore.js:1108-1118), derives src/dest exclusively from the validated `{ prefix, id }`, and its catch sweeps `stagingDir` before `failWith` — no copy can precede a refusal because copying happens in a separate later loop (:1126-1141). `repairFromSnapshot` resolves joins and the copy source through the same validator via the repair-local alias (:1654-1661). The containment suite is green (12/12, re-run during this review), the NCALL pin reads exactly 4, and the DR/verifier negative slices still pass.

Reachability audit of the remaining manifest-controlled reads (Q1): **the DR-exempt `blobFor` at :3237-3245 is confirmed unreachable from archive input**, but for a more specific reason than the 180-review's dismissal stated — containment rests on two coupled gates: (a) `streamVerifyArchive`'s manifest pass fatally refuses any archive entry whose name is absolute/traversal (:443-444), so an archive can never *carry* an entry matching a traversal-shaped manifest row, and (b) `extractArchive`'s fail-closed completeness loop (:2832-2836) refuses any declared-but-uncarried row unless `tolerateSkips` records an actual skip — which (a) makes impossible for traversal shapes. The same coupling also contains `readStagedTables`' manifest-controlled `t.path` join (:641). I traced the exploit chain (hostile doc id → `files/<id>` lookup key → matching traversal manifest row → `copyFileSync` src/dest escape) and it is blocked at (b) before `blobFor` can ever return a plan entry. No other restore path reads from a manifest-controlled path: all four gated call sites (:1117, :1661, :1866-1868, :2448-2450) are fully shape-derived.

No critical findings. Two warnings below — one is a scope gap in the MED-01 hardening relative to its own stated invariant, the other is the F4 doc amend misattributing a refusal mechanism (the exact class of error F4 was filed to correct).

## Warnings

### WR-01: repairFromSnapshot filters flagged rows BEFORE the validator — the "fail-closed on hostile shape" invariant does not hold for flagged rows

**File:** `export/restore.js:1655`
**Issue:** `snapShapes` is built as `.filter(f => !isFlaggedRow(f)).map(f => blobShape(f))` — flagged rows never reach the validator. This inverts the D-01 ordering every other consumer now uses (import-as-new :1110, workspace :1854, project :2440 all validate pre-flag-filter, explicitly because "a hostile shape is a hostile archive regardless of flagged status"). Consequence: a flagged row carrying a hostile path/id is silently excluded from `snapShapes` and `snapIds` instead of throwing the keyed refusal the comment block (:1648-1653) and the SUMMARY claim ("a shape-hostile self-produced snapshot propagates the validator's keyed throw as the honest repair failure"). No read occurs (flagged rows are excluded from both the copy lookup and `snapIds`, so their dest is merely unlinked), so there is no exploitable channel — but SC2's stated structural invariant ("resolves EVERY snapshot blob id/path only through the flat-shape contract") is narrower than documented, and the repair path is now the one consumer whose shape-hostile flagged rows fail *silent* rather than fail-*closed*.
**Fix:** validate first, filter second — keep the alias and the NCALL pin intact:

```js
const snapShapes = (verified.manifest.files ?? []).map(f => blobShape(f));
const snapIds = new Set(snapShapes.filter(s => !isFlaggedRowOf(s)).map(s => s.id));
```

or, simpler without touching FLAG_KEYS plumbing: map every row through `blobShape(f)` first, then `.filter((f, i) => !isFlaggedRow(f))` on the original rows parallel to the shapes array. Note the fix will need the same alias-dodge treatment (or a pin bump to 5) — see IN-01.

### WR-02: DEPLOY §9 amend misattributes the extraction-path refusal mechanism (F4 closed with a new inaccuracy)

**File:** `docs/DEPLOY.md:1193-1195`
**Issue:** the new sentence states "the keyed failure the run row carries for the extraction-path channel is `restoreEntryRejected` (the extraction-completeness coupling refusal class)". Both halves are imprecise for import-as-new:

1. `restoreImportAsNew` never synthesizes `restoreEntryRejected` as a run-row code. `extractArchive` only *records* `restoreEntryRejected` in its non-fatal `skipped` list (:2781, :2785); the run-row-level `restoreEntryRejected` synthesis exists only in the overwrite branch's skip-totality check (:2193-2199), which import-as-new deliberately lacks ("Import-as-new tolerates skips").
2. The completeness-coupled refusal import-as-new actually surfaces for a declared traversal-shape row is **`restoreArchiveIncomplete`** (:2835, reached via :1067-1071 → `failWith`).
3. `restoreEntryRejected` does reach an import-as-new run row, but through a different mechanism: `streamVerifyArchive`'s manifest pass re-throws the gate's traversal/absolute rejection fatally (:443-444 → :1059-1063) when the archive *carries* a traversal-named entry — that is the verify stage, not "extraction-completeness coupling".

F4 was filed precisely because docs named the wrong code for a channel; this amend reintroduces a mechanism/code mismatch. The sentence's first half ("refused at its blob-plan stage by the same validator") is correct for shape-hostile-but-extractable rows (id⇄path mismatch, prefix/flag mismatch — `restoreBlobEntryRejected`/`restoreBlobFlagMismatch` at the blob plan) and for the flagged-row construct.
**Fix:** replace the clause with something verifiable, e.g.: "…and the keyed failure the run row carries depends on where the hostile shape bites: a declared row the archive cannot carry (traversal path) refuses at extraction completeness with `restoreArchiveIncomplete`; an archive that physically carries a traversal-named entry is refused during verification with `restoreEntryRejected`; extractable shape mismatches refuse at the blob-plan stage with `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`."

## Info

### IN-01: NCALL pin is textual and now demonstrably dodgeable — accepted convention, but the alias is precedent

**File:** `test/restore-containment.test.mjs:634-641`
**Issue:** the pin counts literal `blobRowShape(` occurrences; D-183-01-1's repair-local alias exists specifically to stay under it, and the pin's own comment documents the carve-out. Any future consumer can do the same (`const x = blobRowShape;`) and the pin stays green — the pin now counts *direct* call sites, not consumers. This is the accepted convention per the plan (noted, not demanded redesign), and the MED-01 slice's regex on the copy source (`path.join(repairDir, shape.prefix, shape.id)`) plus the `String(f.id)`/`snapEntry.path` bans carry the real invariant for repair. Flagging so the next gate consumer inherits the pattern knowingly rather than accidentally.
**Fix:** none required now. If the pin drifts into folklore, prefer pinning `blobShape|blobRowShape` occurrence counts (definition + alias assignment + call sites) or an AST-free regex on `= blobRowShape;` assignments alongside the call count.

### IN-02: MED-01 slice asserts textual presence, not a call

**File:** `test/restore-containment.test.mjs:735`
**Issue:** `assert.ok(frag.includes('blobRowShape'))` is satisfied by the alias *assignment* line alone (`const blobShape = blobRowShape;`), so the slice cannot distinguish "validator consulted" from "validator merely referenced". Today the adjacent assertions (ban on `String(f.id)` and `snapEntry.path`, regex on the shape-derived copy source) make the case non-vacuous, so this is not a finding of test inadequacy — but the assertion message ("the repair joins resolve through the blob shape validator") overstates what that single line proves.
**Fix:** tighten to `assert.match(frag, /=\s*blobRowShape\s*;/)` plus an existing call-site signal (e.g. `blobShape(` occurring at least twice: once in the snapShapes map, once in the find), or accept as-is given the complementary assertions.

### IN-03: load-bearing containment invariant is the verify-traversal-fatality + completeness coupling — worth stating once in docs

**File:** `export/restore.js:443-444, 2832-2836`
**Issue:** the DR-exempt `blobFor` (:3237-3245) and the manifest-controlled `t.path` join in `readStagedTables` (:641) are both safe *only* because of the coupled pair: streamVerifyArchive fatally refuses traversal-named entries, and extraction completeness refuses declared-but-uncarried rows. Neither is individually documented as the reason the DR exemption is safe; DEPLOY §9's closing sentence ("instance disaster-recovery archives are exempt by design…") implies an intrinsic property when it is actually this coupling. If either gate ever changes (e.g. someone makes verify's traversal skip non-fatally "for symmetry with extraction", or tolerateSkips semantics loosen), both latent channels open at once. Matches the 180-review F2/F3 dispositions (no action), recorded here so the dependency is visible.
**Fix:** no code change. One sentence in DEPLOY §9 naming the coupling as the DR exemption's actual guard would prevent an innocent refactor from silently reopening F2/F3.

---

_Reviewed: 2026-12-15_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
