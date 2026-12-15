---
phase: 180-restore-containment
updated: 2026-12-14
source: scoped security-audit pass (guidance mode) over export/restore.js + test/restore-containment.test.mjs + docs/DEPLOY.md §9
verdict: SEC-02 overwrite-path fix HOLDS — no bypass, gate ordering and predicate sound
---

## Security Audit — Phase 180 Scope (scoped pass, guidance mode)

Trust boundary reviewed: archive-controlled manifest (operator-supplied backup) → filesystem writes/reads around DATA_DIR during overwrite/import restore.

### Verdict
The SEC-02 fix holds for the overwrite path. Gate ordering (validate before flag-filter) closes flag laundering (D-01); `blobRowShape` resists shape attacks (anchored regexes, no decode sinks, strict id⇄path join, cross-check on logo prefix); DR/verifier slices are deliberately ungated and safe via the extraction-completeness coupling.

### Findings

| ID | Severity | Location | Summary | Disposition |
|----|----------|----------|---------|-------------|
| F1 | medium | export/restore.js:1107 | `restoreImportAsNew` blob-plan `src` trusts raw `row.path` — archive-controlled traversal READ outside DATA_DIR, content copied into FILES_DIR and exfiltratable as a workspace attachment. Not covered by the SEC-02 write gate (overwrite-only). Non-fatal skip in extractArchive + completeness exemption make it reachable. | **closed by Phase 183** — gated through `blobRowShape` (4th call site, pin 3→4, commit `da0c95c2`); see 183-SECURITY.md T-183-01 |
| F2 | dismissed | export/restore.js:3214-3222 | DR `blobFor` trusts doc ids — NOT reachable: extraction-completeness loop forces flat ids for non-flagged rows; flagged rows filtered. | dismissed (comment-only candidate) |
| F3 | informational | export/restore.js | Symlink/TOCTOU: swap destinations don't re-realpath; not reachable from archive input (requires local FS write to DATA_DIR). Also `readStagedTables:639` traversal read — harmless in practice. | noted, no action |
| F4 | low | docs/DEPLOY.md:1186-1187 | Docs name `restoreBlobEntryRejected`/`restoreBlobFlagMismatch` for the path channel; actual refusal is `restoreEntryRejected` (extraction coupling). | **closed by Phase 183** — §9 rewritten with precise stage→code attribution (commit `5884d48a`; see also 183-REVIEW WR-02) |

### Test adequacy
No vacuity found. All four refusal channels pinned with real re-minted archives; sentinel byte-identity, zero-mutation, sweep and static-slice guards all verified live.

### Recommended next steps
1. Plan a follow-up phase for F1 (import-as-new containment) — same pattern class as SEC-02, sibling builder.
2. F4 doc amend can ride along with any next docs change or the F1 phase.
3. Run `/gsd-secure-phase 180` to produce the formal SECURITY.md threat-mitigation record.
