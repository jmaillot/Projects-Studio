# Roadmap: Projects-Studio

## Milestones

- 🚧 **v3.29 Security High Fixes** (started 2026-12-14) — fix the 5 high findings of security audit `projects-studio-run-1` (source `bbcac375`), each with a regression test that fails without the fix. 4 phases (179–182).

- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)
- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

- [x] **Phase 179: Backup Scope Filtering** — credential tables leave workspace/project-scope archives (F1 `export/backup.js:runExport.scope-blind-credential-table-dump`) (completed 2026-12-14)
- [x] **Phase 180: Restore Containment** — overwrite-restore validates manifest blob ids/paths inside `DATA_DIR` (F2 `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`) (completed 2026-12-14)
- [x] **Phase 181: MCP Gate Alignment** — MCP project/task writes enforce the REST funnel's visibility + manager/perm-tier gates (F3 `mcp.js:update_project.write-without-visibility-or-manager-gate` + sibling medium `mcp.js:create_task.content-write-skips-project-perm-tier`) (completed 2026-12-14)
- [x] **Phase 182: Logo Unlink Containment** — every `logo.file` unlink site resolves and prefix-checks inside `LOGOS_DIR` (F4+F5 `server.js:handleLogoDelete.logo-unlink-uncontained`, `logo-file-unlink-path-injection`) (completed 2026-12-15)
- [x] **Phase 183: Restore Read-Path Containment** — restore import-as-new and repair paths validate manifest rows through the same `blobRowShape` contract (F1 `export/restore.js:restoreImportAsNew.blob-plan-src-unvalidated-path` + MED-01 `repairFromSnapshot` raw-id trust + F4 §9 doc amend) (completed 2026-12-15)
- [x] **Phase 184: Campaign Residue Hardening** — logo GET read-path symlink containment + O_NOFOLLOW fd streaming (182 WR-02), MCP in-transaction tier re-check with live-project resolution (181 IN-02), post-commit logo capture on workspace deletion (182 IN-02), batch tier dedup (181 IN-01) (completed 2026-12-15)

## Phase Details

### Phase 179: Backup Scope Filtering

**Goal**: A workspace- or project-scope backup archive can no longer exfiltrate credential-bearing tables — the archive tier boundary the download route already enforces (server.js:13037) is honored by the writer itself (finding fingerprint `export/backup.js:runExport.scope-blind-credential-table-dump`).
**Depends on**: Nothing (first phase)
**Requirements**: SEC-01
**Success Criteria** (what must be TRUE):
  1. A workspace- or project-scope archive's manifest lists only data-classification tables — none of `users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles` appears anywhere in the archive.
  2. An instance-scope (Super Admin tier) archive still carries the full table set — the DR path is byte-for-byte unchanged in capability.
  3. A workspace-scope archive still restores successfully (import-as-new and overwrite) — the fix removes privilege, not function.
  4. A named regression test (manifest-content pin) fails against the pre-fix `runExport` — where a workspace-scope archive carries credential tables — and passes post-fix, so the writer and the tier comment cannot drift again.

**Plans**: 2/2 plans complete
**Wave 1**
- [x] 179-01-PLAN.md — writer fix at the single seam (`tablesForScope` + scoped PASS-1 loop + corrected tier comment) with the SC1/SC2 pins and the three restore skip-report re-pins (SEC-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 179-02-PLAN.md — pre-fix-shape archive compatibility case, canonical DEPLOY.md tier-boundary paragraph with its EN/FR wiki pair, and the recorded SC4 red-then-green replay plus the integrated gate (SEC-01)

### Phase 180: Restore Containment

**Goal**: An overwrite-restore cannot be steered by an archive-controlled manifest into writing outside `DATA_DIR` — every workspace/project-scope blob swap validates flat id/path shapes at one structural gate that all consumers inherit (finding fingerprint `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`).
**Depends on**: Phase 179 (same archive-shape contract — the containment pins are verified against manifests produced by the fixed exporter)
**Requirements**: SEC-02
**Success Criteria** (what must be TRUE):
  1. An overwrite-restore whose manifest carries a traversal blob id or path (e.g. `../../outside` or a non-flat id) is refused with a keyed error before any blob copy — nothing is ever written outside `DATA_DIR`.
  2. A sentinel file planted outside `DATA_DIR` survives a hostile-manifest overwrite-restore attempt byte-identical.
  3. Legitimate restores are unchanged: workspace/project-scope archives with flat blob shapes still restore, and instance-scope manifests keep their `DATA_DIR`-relative ids/paths and still restore.
  4. A named regression test fails against the pre-fix restore path — where the traversal blob-swap write succeeds — and passes post-fix.

**Plans**: 2/2 plans complete
**Wave 1**
- [x] 180-01-PLAN.md — the single structural gate (`blobRowShape` beside the entry regexes) called pre-flag-filter at both overwrite blob-plan builders, with the SC1 id/path/flag/flagged pins, the SC2 outside sentinel, the SC3 scoped staging-symmetry pin and the DR static slice (SEC-02)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 180-02-PLAN.md — the recorded SC4 red-then-green replay, the canonical DEPLOY.md upload/overwrite-asymmetry sentence with its EN/FR wiki pair, and the integrated gate (SEC-02)

### Phase 181: MCP Gate Alignment

**Goal**: The MCP agent surface enforces the same authority as the REST funnel: project-level writes pass the visibility gate (hidden ≡ nonexistent parity) and manager authorization for manager-owned fields, and task/comment writes enforce the `projectPermFor` content tiers — closing the high finding `mcp.js:update_project.write-without-visibility-or-manager-gate` and its sibling medium `mcp.js:create_task.content-write-skips-project-perm-tier` in the same alignment pass.
**Depends on**: Nothing (independent surface — parallelizable with Phases 179/180)
**Requirements**: SEC-03, SEC-04
**Success Criteria** (what must be TRUE):
  1. An MCP caller cannot update, archive or restore a project it cannot read — a hidden private project behaves exactly as a nonexistent one (hidden ≡ nonexistent parity, including `restore_project`'s archived-row lookup).
  2. A non-manager MCP caller cannot change manager-owned access fields (`lead`, `teams`) on a project, and no implicit member-add fires for caller-chosen leads of projects the caller does not manage.
  3. An MCP caller below the required `projectPermFor` content tier cannot create tasks or write comments — refusals mirror the REST funnel's.
  4. Named regression tests fail against the pre-fix `mcp.js` — where the invisible-project write and the viewer task write succeed — and pass post-fix.

**Plans**: 2/2 plans complete

Plans:
- [x] 181-01-PLAN.md — project-write gates: update/archive/restore through visibility + manager gates, manager-pinned lead/teams, suppressed implicit member-add (SC1, SC2)
- [x] 181-02-PLAN.md — content-tier gates over the injected projectPermFor dep + recorded SC4 red/green replay (SC3, SC4)

### Phase 182: Logo Unlink Containment

**Goal**: No client-writable `logo.file` value can make the server unlink a path outside `LOGOS_DIR` at any of the four unlink sites — delete route, upload replace, workspace deletion, governance delete — closing findings `server.js:handleLogoDelete.logo-unlink-uncontained` + `logo-file-unlink-path-injection` with one contained resolver shared by every consumer.
**Depends on**: Nothing (independent surface — parallelizable with Phases 179–181)
**Requirements**: SEC-05
**Success Criteria** (what must be TRUE):
  1. A workspace member who plants a `../`-style `logo.file` through a doc PUT cannot delete any file outside `LOGOS_DIR` — a sentinel outside `logos/` survives the logo delete, a logo replace, the owner workspace deletion and the operator governance delete.
  2. The normal logo lifecycle is unchanged: upload serves, delete removes the blob inside `LOGOS_DIR`, replace cleans up the previous blob, and both deletion paths clean up their workspace logo.
  3. A client doc-PUT can no longer introduce or re-point `data.logo` — the stored logo is server-owned on the write path (only the logo routes write it).
  4. A named regression test fails against the pre-fix unlink sites — where the sentinel outside `LOGOS_DIR` is deleted — and passes post-fix.

**Plans**: TBD
- [x] 182-01-PLAN.md
- [x] 182-02-PLAN.md

### Phase 183: Restore Read-Path Containment

**Goal**: No archive-controlled manifest row can make a restore path read from outside `DATA_DIR` — `restoreImportAsNew`'s blob-plan `src` and `repairFromSnapshot`'s id/path joins validate through the same flat-shape contract the overwrite path already enforces, closing the phase-180 audit residuals F1 (`export/restore.js:restoreImportAsNew.blob-plan-src-unvalidated-path`, medium) and MED-01 (`repairFromSnapshot` raw-id trust, hardening).
**Depends on**: Phase 180 (reuses `blobRowShape` and its containment suite)
**Requirements**: SEC-02 (extension)
**Success Criteria** (what must be TRUE):
  1. Every `manifest.files[]` row in `restoreImportAsNew` passes `blobRowShape` before any `src`/`dest` construction — a hostile import archive with a traversal row refuses with the keyed code and copies nothing outside the staging contract.
  2. `repairFromSnapshot` resolves snapshot blob ids/paths only through validated flat shapes (snapshot manifests are self-produced; the fix makes the invariant structural, not circumstantial).
  3. The gate count pin updates (4 call sites) and the DR/verifier static slices still assert no gate leakage.
  4. A named regression test fails against the pre-fix import path — where the outside-DATA_DIR read succeeds — and passes post-fix; DEPLOY §9's refusal-code list is corrected (`restoreEntryRejected` for the extraction path channel).

**Plans**: TBD
- [x] 183-01-PLAN.md

### Phase 184: Campaign Residue Hardening

**Goal**: Close the three substantive residuals the 181/182 dispositions left open — the logo GET read path no longer follows a symlink planted inside `logos/` (182 WR-02), MCP content-tier checks read the in-transaction doc rather than the pre-transaction snapshot (181 IN-02 fail-open TOCTOU window), and workspace-deletion logo capture happens after the transaction commits (182 IN-02 orphan race) — so the campaign carries nothing but true no-op conventions.
**Depends on**: Phases 181 + 182 (their gates and suites)
**Requirements**: SEC-04 (extension), SEC-05 (extension)
**Success Criteria** (what must be TRUE):
  1. A symlink planted inside `logos/` pointing outside `LOGOS_DIR` is not followed by the GET read route — the read refuses/skips contained and never serves bytes from outside the directory; legitimate flat-file logo reads/serves are byte-identical.
  2. An MCP content write whose project row changes between the snapshot read and the transaction does not slip past the tier gate — the tier check reads the in-transaction stored parent (the same row the write commits against).
  3. A workspace deletion that commits concurrently with a logo change does not unlink a freshly-set logo blob as a stale orphan — the deletion captures `data.logo` after its transaction commits.
  4. Named regression tests for all three fail pre-fix and pass post-fix; the 181/182 dispositions and SECURITY.md accepted-risks rows are updated from accepted/skipped to closed.
  5. The 181 batch tier-loop redundancy (IN-01) is deduped where it is a pure repeat check — one tier evaluation per project per request, no behavior change.

**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 179. Backup Scope Filtering | 2/2 | Complete    | 2026-12-14 |
| 180. Restore Containment | 2/2 | Complete    | 2026-12-14 |
| 181. MCP Gate Alignment | 2/2 | Complete    | 2026-12-14 |
| 182. Logo Unlink Containment | 2/2 | Complete    | 2026-12-15 |
| 183. Restore Read-Path Containment | 1/1 | Complete    | 2026-12-15 |
| 184. Campaign Residue Hardening | 1/1 | Complete    | 2026-12-15 |

## Backlog

- **SEC-06+**: the 11 medium and 11 low confirmed findings, and the 8 `needs-validation` leads (deployment-sensitive; see `NEEDS-VALIDATION.md`) — owner re-raises to promote. See REQUIREMENTS.md Future Requirements + Out of Scope.
