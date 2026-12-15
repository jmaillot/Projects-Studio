# Requirements: Projects Studio — v3.29 Security High Fixes

**Defined:** 2026-12-14
**Core Value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.
**Evidence base:** security audit `projects-studio-run-1` (source `bbcac375`) — `~/security-audit-skill/Projects-Studio/run-1/REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`.

## Milestone Requirements

Requirements for v3.29. Each maps to roadmap phases. Every fix ships with a regression test that fails without the fix.

### Security — High Finding Fixes

- [x] **SEC-01**: A backup archive created at workspace or project scope carries none of the credential-bearing tables (`users`, `totp_factors`, `recovery_codes`, `api_keys`, `webhook_hooks`, `sessions`, `login_challenges`, `instance_roles`); only instance-scope archives (Super Admin tier) include them — closes finding `export/backup.js:runExport.scope-blind-credential-table-dump`
- [x] **SEC-02**: An overwrite-restore rejects any archive-controlled blob path or manifest id that resolves outside `DATA_DIR`; no traversal write succeeds — closes finding `export/restore.js:restoreOverwriteUnit.blob-swap-unvalidated-manifest-id`
  - [x] *Extension (Phase 183, 2026-12-15)*: the same flat-shape contract covers the restore **read** paths — `restoreImportAsNew`'s blob plan (closes phase-180 audit residual F1 `export/restore.js:restoreImportAsNew.blob-plan-src-unvalidated-path`) and `repairFromSnapshot`'s id/path joins (MED-01 hardening); DEPLOY §9 refusal-channel attribution corrected (F4)
- [x] **SEC-03**: MCP project-level write tools refuse projects the caller cannot read (visibility gate) and require the same manager authorization the REST funnel enforces (`canWrite`/`requireProjectManager` parity) — closes finding `mcp.js:update_project.write-without-visibility-or-manager-gate`
- [x] **SEC-04**: MCP task/comment write tools enforce the `projectPermFor` content tiers the REST funnel enforces — closes sibling medium finding `mcp.js:create_task.content-write-skips-project-perm-tier` (same alignment work as SEC-03)
- [x] **SEC-05**: No `logo.file` value can make the server unlink a path outside `LOGOS_DIR` at any unlink site (delete route, upload replace, workspace deletion, governance delete) — closes findings `server.js:handleLogoDelete.logo-unlink-uncontained` + `projects-studio/server.js:logo-file-unlink-path-injection`

## Future Requirements

Deferred to future releases. Tracked but not in current roadmap.

### Security — Backlog (medium/low findings + needs-validation leads)

- **SEC-06+**: the 11 medium and 11 low confirmed findings, and the 8 `needs-validation` leads (deployment-sensitive; see `NEEDS-VALIDATION.md`) — owner re-raises to promote.

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Medium/low findings (MCP raw-doc projections, archived-workspace gate, push fan-out bounds, throttle keying, TOCTOU last-owner, recovery-code hashing…) | Owner decision: v3.29 scoped to the 5 high findings; mediums/lows stay in backlog |
| The 8 `needs-validation` leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) | Blocked on owner-side deployment observations or a PostgreSQL-capable environment; not fixable from source alone in this milestone |
| PostgreSQL transaction-semantics regression harness (pg-matrix) | Belongs to the needs-validation leads above, not to the 5 high fixes |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SEC-01 | Phase 179 | Complete |
| SEC-02 | Phase 180 | Complete |
| SEC-03 | Phase 181 | Complete |
| SEC-04 | Phase 181 | Complete |
| SEC-05 | Phase 182 | Complete |
