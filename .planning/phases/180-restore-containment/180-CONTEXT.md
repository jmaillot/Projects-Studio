# Phase 180: Restore Containment - Context

**Gathered:** 2026-12-14
**Status:** Ready for planning

<domain>
## Phase Boundary

An overwrite-restore cannot be steered by an archive-controlled manifest into writing outside `DATA_DIR` — every workspace/project-scope blob swap validates flat id/path shapes at one structural gate that all consumers inherit (finding fingerprint `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`, requirement SEC-02). Depends on Phase 179 (same archive-shape contract — containment pins verified against manifests produced by the fixed exporter).

</domain>

<decisions>
## Implementation Decisions

### Gate placement (decided in prior session, carried from checkpoint)

- **D-01:** Restore-time only — one structural gate in `export/restore.js` at the blob-plan build, refused keyed before any copy (both overwrite branches inherit via a shared validator). All `manifest.files[]` rows validated pre-flag-filter (hostile shape = hostile archive regardless of flagged status). — **Reversibility:** reversible — single seam, callers inherit.
- **D-02:** Path prefix must agree with the row's logo flag (`logos/x` ⇔ `logo:true`, `files/x` ⇔ `logo:false`) — closes the cross-dest sneak channel.
- **D-03:** Upload keeps accepting shape-hostile manifests (refused at overwrite, run row failed); DEPLOY tier-boundary doc gains one honest sentence documenting this asymmetry (179 WR-03 docs-truthfulness lesson).
- **D-04:** Code form — one shared validator function next to `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` (reusing the same uid pattern), called by both the workspace branch and `overwriteProjectFragment` (179 `tablesForScope` single-seam style).
- **D-05:** Staging copy path mirrors the pinned prefix (logos rows stage into `swapDir/logos`) — layout symmetry stage↔dest↔archive.

### Removal-path scope

- **D-06:** Gate covers everything — the one validator applied to every `manifest.files[]` row makes copy dests, compensating-unlink ids, and swap-in sweep ids safe by construction. No separate unlink clamps, no plan-derived removal lists. — **Reversibility:** reversible — fewer mechanisms is easier to undo.
- **D-07:** `row.path` is pinned to the same flat entry shape as `row.name`/`logo` (`files/<id>` ⇔ `files/x`, `logos/<name>` ⇔ `logos/x`). Staging src becomes `path.join(swapDir, matchedPrefix, id)` — closes the copy-src read channel (hostile src copying an arbitrary file into `DATA_DIR`) and preserves the stage↔dest↔archive symmetry pin from D-05.

### Keyed refusal shape

- **D-08:** Reuse the existing `reject(code, message)` pattern with new keys — one for hostile blob ids/paths, one for the prefix⇄flag mismatch (exact key names at research/planning; style follows `badLogoName`/`badBlobName`). Refusal flows into the run row failure naturally, same as existing keyed rejections. Refusal happens before any blob copy.
- **D-09:** The keyed error message carries the offending entry name and reason (existing style). Attacker-controlled echo accepted as an existing pattern; SC4's regression test asserts on the key.

### Instance exemption rule

- **D-10:** Scope-blind validator — no exemption. Every `manifest.files[]` row in every scope must satisfy the flat `FILE_ENTRY_RE`/`LOGO_ENTRY_RE` shape for both id/name and `row.path`. Instance-scope archives already carry flat ids from the same writer, so SC3's byte-unchanged instance restores pass with zero special-casing. No scope branch in the gate (avoids drift). Rejected alternatives: prefix-only instance check (guards a nonexistent non-flat case); full exemption (reintroduces the tier-trust assumption Phase 179 removed).

### the agent's Discretion

- Exact rejection key names and message wording (research/planning picks, following existing key style).
- Internal validator signature/return shape.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap

- `.planning/REQUIREMENTS.md` §SEC-02 — the requirement this phase closes (fingerprint `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`)
- `.planning/ROADMAP.md` §Phase 180 — goal, SC1–SC4 success criteria, dependency on Phase 179

### Prior phase context (same archive-shape contract)

- `.planning/phases/179-backup-scope-filtering/179-RESEARCH.md` — the writer-side fix the containment pins verify against
- `.planning/phases/179-backup-scope-filtering/179-REVIEW-DISPOSITION.md` — WR-03 docs-truthfulness lesson referenced by D-03

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- `FILE_ENTRY_RE` / `LOGO_ENTRY_RE` (`export/restore.js:86-87`) — flat blob layout regexes; the shared validator reuses these exact patterns next to them.
- `reject(code, message)` pattern (`export/restore.js:121` `badLogoName`) — keyed rejection style the gate's refusal follows.
- `isFlaggedRow` filter — gate runs pre-flag-filter so flagged status cannot bypass shape validation.

### Established Patterns

- 179 `tablesForScope` single-seam style: one decision point, all consumers inherit (D-04).
- Compensating unlink (ENOENT-tolerant) + staging sweep lifecycle (`export/restore.js:1082-1135`, `1255`, `1867-1875`) — removal paths stay as-is; gate makes their ids safe by construction (D-06).

### Integration Points

- Workspace branch blob-plan build (`export/restore.js:1063-1070`) — validator call site 1.
- `overwriteProjectFragment` blob plan (`export/restore.js:1781-1802`) — validator call site 2 (overwrite branch).
- Blob-plan copy source staging (`path.join(stagingDir, row.path)`) — becomes `path.join(swapDir, matchedPrefix, id)` per D-07.

</code_context>

<specifics>
## Specific Ideas

- DEPLOY tier-boundary doc gains one honest sentence documenting the upload/restore asymmetry (D-03) — explicit callback to the 179 WR-03 docs-truthfulness lesson.
- The path⇄prefix symmetry (stage↔dest↔archive) is a pinned property, not an implementation detail — tests should assert it.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 180-restore-containment*
*Context gathered: 2026-12-14*
