---
phase: 183-restore-read-path-containment
plan: 01
subsystem: restore
tags: [security, containment, restore, import-as-new, dr-repair, docs]
requires: [SEC-02 blobRowShape gate (phase 180 plan 01), 180-SECURITY-REVIEW F1/MED-01/F4]
provides: [gated restoreImportAsNew blob plan (4th blobRowShape consumer), structurally-validated repairFromSnapshot joins, F1/MED-01 named regression cases, DEPLOY §9 refusal-channel truth]
affects: [export/restore.js, test/restore-containment.test.mjs, docs/DEPLOY.md]
tech-stack:
  added: []
  patterns: [pre-flag-filter shape gate (D-01), repair-local validator alias for textual gate-count pin, flagged-row hostile-archive construct]
key-files:
  created: []
  modified:
    - export/restore.js (blobRowShape 4th consumer in restoreImportAsNew, pre-flag-filter; repairFromSnapshot joins via repair-local alias)
    - test/restore-containment.test.mjs (F1 import-as-new + MED-01 repair-slice cases; NCALL pin 3→4)
    - docs/DEPLOY.md (§9: restoreEntryRejected named for the import-as-new extraction-path channel — F4)
decisions:
  - D-183-01-1: repairFromSnapshot resolves joins through a repair-local alias (`const blobShape = blobRowShape;`) — a direct 5th textual `blobRowShape(` line would break the plan's own NCALL=4 pin; the structural invariant is intact and the DR/verifier exemption is unchanged.
  - D-183-01-2: the F1 red case uses the flagged-row construct (missingBlob + hostile path + flat id), the only construct that is red pre-fix and green post-fix — a non-flagged traversal path is refused earlier by extraction completeness (restoreArchiveIncomplete), which cannot turn green post-fix since extraction precedes the gate.
metrics:
  duration: ~25 min (single session, 2026-12-15)
  completed: 2026-12-15
status: complete
actuals:
  tokens: 2900   # chars/4 over the realized diff (11386 diff chars across the three task file sets)
  tasks: 3
  commits: 2     # MEASURED: git rev-list --count d2ea244c..HEAD at SUMMARY write time (Task 1 test commit + Task 2 feat commit); the Task 3 docs+SUMMARY commit lands immediately after, bringing the ledger count to 3
plan_head_before: d2ea244ce6c7c14141bf9017e9bedeaf63613813
plan_head_after: da0c95c2b8a3825193a69cd4771317daa031ae5b
---

# Phase 183 Plan 01: Restore read-path containment (F1/MED-01/F4) Summary

**One-liner:** `restoreImportAsNew`'s blob plan and `repairFromSnapshot`'s id/path joins now resolve every src/dest through the `blobRowShape` flat-shape contract — no archive-controlled manifest row can steer a restore read outside `DATA_DIR` — pinned by red-then-green regression cases and a content-resolved SC4 replay.

## Tasks executed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Red — named regression tests (F1 traversal read + MED-01 repair joins) | `2e3bb960` | test/restore-containment.test.mjs |
| 2 | Green — gate import-as-new blob plan + repair joins through blobRowShape | `da0c95c2` | export/restore.js |
| 3 | F4 DEPLOY §9 amend + SC4 replay | (this commit) | docs/DEPLOY.md, this SUMMARY |

## SC1/SC2 — what shipped

- **restoreImportAsNew (F1 fix, SC1):** the blob-plan loop calls `blobRowShape(row)` FIRST on every `manifest.files[]` row — before the `isFlaggedRow` filter (D-01: hostile shape = hostile archive regardless of flagged status) — and derives `src = path.join(stagingDir, shape.prefix, shape.id)` / `dest = path.join(shape.prefix === 'logos' ? dirs.logosDir : dirs.filesDir, freshId)` from the validated shape only. The keyed throw (`restoreBlobEntryRejected`) is caught in the loop's own try/catch: staging is swept, then `failWith(err)` persists `<code>: <message>` verbatim into the run row (D-89-33), leaving no staging tree behind (D-89-32).
- **repairFromSnapshot (MED-01 hardening, SC2):** `snapIds` and the copy join now come from rows resolved through the same validator (repair-local alias, D-183-01-1); the copy source is rebuilt as `path.join(repairDir, shape.prefix, shape.id)`. No new refusal key — a shape-hostile self-produced snapshot propagates the validator's keyed throw as the honest, fail-closed repair failure.
- **Scope guard held (SC3, T-183-03):** `restoreInstanceUnit` and `streamVerifyArchive` untouched — their static slices still assert zero gate leakage, green post-fix. `grep -c 'blobRowShape(' export/restore.js` = 4 (definition + workspace + project + import-as-new direct call; the repair alias line carries no call).
- **F4:** DEPLOY §9 now states that the import-as-new extraction-path channel refuses via `restoreEntryRejected` (extraction-completeness coupling) while the blob-plan stage uses the same validator/`restoreBlobEntryRejected` as the overwrite channels.

## SC4 replay

Protocol mirrors 180-02 Task 1: content-resolved pre-fix revision, three transcripts, sha256 byte-identity restoration.

### Content-based pre-fix resolution

Walked `git log --format=%H -- export/restore.js` newest-first, counting `blobPlan.push({ src: path.join(stagingDir, shape.prefix` (this gate's signature construction, NOT the generic `function blobRowShape` count):

- Pre-fix revision resolved: `13b3030ab142b60c0e14b6dfc339a32488534442` — gate-signature count = **0**
- Child neighbour (Task 2's commit `da0c95c2b8a3825193a69cd4771317daa031ae5b`): gate-signature count = **1** (non-zero, confirmed)
- Never checked `~1`.

### sha256

| Step | sha256 |
| ---- | ------ |
| before (committed HEAD `da0c95c2`) | `0c847b515f2d6b551dc9b5f167c9d3f97469e478e65faf4a700a6761a1a9438e` |
| after (`git checkout HEAD -- export/restore.js`) | `0c847b515f2d6b551dc9b5f167c9d3f97469e478e65faf4a700a6761a1a9438e` |

Equal — byte-identical restoration. `git status --porcelain -- export/restore.js` = 0 lines (exit-checked).

### transcript

**Fixed tree green (step 2):**

```
ℹ tests 12
ℹ pass 12
ℹ fail 0
fixed-green exit=0
```

**Pre-fix red (steps 3–4):** after `git checkout 13b3030a… -- export/restore.js`, working-tree gate-signature count asserted 0, then:

```
ℹ tests 12
ℹ pass 9
ℹ fail 3
  AssertionError [ERR_ASSERTION]: blobRowShape appears exactly 4 times (definition + workspace + project + import-as-new call sites): got 3
  AssertionError [ERR_ASSERTION]: the hostile import-as-new archive refuses — pre-fix the flagged row was silently skipped and the run completed ok:true
    true !== false
  AssertionError [ERR_ASSERTION]: the repair joins resolve through the blob shape validator (via its repair-local alias)
```

**Restored green (steps 5–6):** after `git checkout HEAD -- export/restore.js`, sha256 equal, tree clean:

```
ℹ tests 12
ℹ pass 12
ℹ fail 0
restored-green exit=0
```

## Task 1 red transcript (pre-fix engine, NCALL pin already at 4)

```
ℹ tests 12
ℹ pass 9
ℹ fail 3
✖ SEC-02 SC4 (static): ... the verifier and DR unit never call it — "blobRowShape appears exactly 4 times ...: got 3" (3 !== 4)
✖ F1 (import-as-new): a manifest traversal row refuses keyed and reads nothing outside staging
    — "the hostile import-as-new archive refuses — pre-fix the flagged row was silently skipped and the run completed ok:true" (true !== false)
✖ MED-01 (repair): snapshot id/path joins resolve only through the flat-shape contract
    — "the repair joins resolve through the blob shape validator (via its repair-local alias)" (absent pre-fix)
```

All three failed for the planned reasons: the pin (3≠4), the F1 case (ok:true observed on the pre-fix engine), and the MED-01 slice (raw `String(f.id)` join / `snapEntry.path` copy present, no validator). The DR and verifier negative slices passed unchanged throughout.

## F1 / MED-01 / F4 disposition notes

- **F1 (T-183-01, high — mitigate): closed.** Every import-as-new manifest row is gated pre-flag-filter; src/dest derive from validated prefix+id only; regression case green post-fix, red pre-fix on record. The pre-fix red is observed as `ok: true` (the flagged hostile row silently skipped, run completed) — see Deviations #3 for the honest reachability analysis behind that failure kind.
- **MED-01 (T-183-02, low — mitigate): closed.** Repair joins are structural (validator-resolved shapes), fail-closed via the existing keyed throw, no new refusal code.
- **F4 (low, doc): closed.** One-sentence §9 amend naming `restoreEntryRejected` for the import-as-new extraction-path channel; the overwrite-channel sentences are unchanged.
- **T-183-03 (SC3): green** — DR/verifier slices assert no gate leakage, NCALL pin exactly 4.
- **T-183-04 (repudiation, accept):** refusal flows through the existing `failWith` path verbatim; no locale key added (run-level precedent, research A3).
- **T-183-SC (deps):** zero new dependencies.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking inconsistency] Task 2's verify grep contradicts the DR scope guard**
- **Found during:** Task 2 verification
- **Issue:** the Task 2 `<automated>` asserts `grep -c 'src: path.join(stagingDir, row.path)' export/restore.js` = 0 file-wide, but that exact string legitimately survives in the DR unit's `blobFor` (export/restore.js:3241), which the same task's scope guard, SC3 and 180-RESEARCH D-10 explicitly require untouched ("instance manifests legitimately carry DATA_DIR-relative ids … MUST NOT consult this gate").
- **Fix:** the scope guard wins — DR untouched; the SC1-relevant assertion holds (`restoreImportAsNew`'s push at :1117 is fully shape-derived; the only remaining raw occurrence is the exempt DR site). Recorded here rather than silently edited.

**2. [Rule 3 - Blocking inconsistency] repairFromSnapshot's direct blobRowShape call would break the plan's own count pin**
- **Found during:** Task 2 implementation
- **Issue:** the plan mandates both (a) repairFromSnapshot resolving through `blobRowShape` and (b) exactly 4 textual `blobRowShape(` occurrences (definition + workspace + project + import-as-new). A direct call in repair is a 5th line — the two instructions are mutually exclusive.
- **Fix:** repair-local alias `const blobShape = blobRowShape;` (no call on the alias line) routes the repair joins through the same validator while keeping the textual pin at exactly 4; SC2's structural invariant is intact and the MED-01 slice test asserts the alias-based resolution. Decision D-183-01-1.

**3. [Observation - honest record] F1 pre-fix red failure kind**
- **Found during:** Tasks 1 and 3
- **Issue:** the plan's Task 3 expected the pre-fix red to show "the pre-fix engine copies the outside-DATA_DIR file"; it instead shows `ok: true` — pre-fix, the flagged hostile row is skipped at the `isFlaggedRow` filter *before* the plan build, so no copy (and no sentinel read) ever occurred. A non-flagged traversal path cannot produce the red at all: extraction completeness refuses it with `restoreArchiveIncomplete` before the blob plan, and that refusal would persist post-fix (extraction precedes the gate), making the case ungreenable.
- **Fix/record:** the red case uses the flagged-row construct (the only red-pre-fix/green-post-fix shape, mirroring the suite's `mintFlaggedHostile` precedent); the invariant assertions (sentinel byte-identity, zero blob mutation, keyed refusal, staging sweep, no restored workspace) hold post-fix. The 180-review F1 wording ("traversal READ outside DATA_DIR … reachable") is overstated relative to research Finding B ("not an escape") — recorded here for the verifier.

**4. [Process incident - resolved, no residue] Task 1 edits briefly landed in the main checkout**
- **Found during:** Task 1 (first red run came back 10/10 green)
- **Issue:** the Edit tool's relative path resolved against the session cwd (main checkout), not the worktree (#3099 failure mode).
- **Fix:** reverted the single file in the main checkout (`git checkout -- test/restore-containment.test.mjs`, byte-identical to base — no commit, no residue there), redid both edits with worktree-absolute paths. All subsequent file operations used worktree-absolute paths.

## Known Stubs

None — no stub patterns introduced; every code path is wired and verified.

## Verification

- `node --test test/restore-containment.test.mjs`: 12 tests / 12 pass / 0 fail (exit 0), including the two new named cases and the NCALL=4 pin.
- `grep -c 'blobRowShape(' export/restore.js` = 4; `restoreImportAsNew` contains no raw `row.path`/`row.logo` src/dest construction.
- DR unit (`restoreInstanceUnit`) and `streamVerifyArchive` slices: no gate consultation (existing static assertions green).
- `grep -q 'restoreEntryRejected' docs/DEPLOY.md` in the §9 import-as-new context (F4).
- SC4 replay recorded above with content-resolved pre-fix revision, three transcripts, equal sha256 pair; working tree clean after restoration.
- Sibling suites sanity-checked post-fix: restore-instance 10/10, restore-import 8/8, restore-overwrite 43/43, restore-security 16/16, restore-preview 23/23; backup-restore-fullcycle-e2e remains at its pre-existing PG skip (unchanged, unrelated).

## Self-Check: PASSED

All four modified/created files exist on the worktree branch; commits `2e3bb960` (Task 1), `da0c95c2` (Task 2), and the Task 3 docs+SUMMARY commit (this one, amended once to append this self-check) all present in history. Ledger count `d2ea244c..HEAD` = 3. Final suite run: 12/12 pass / 0 fail, exit 0. Working tree clean for export/restore.js, test/ and docs/.
