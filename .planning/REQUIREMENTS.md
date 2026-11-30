# Requirements: Projects Studio — v3.15 MCP v2 — the Complete Agent Surface

**Defined:** 2026-11-30
**Core Value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
**Milestone charter:** turn the MCP server from a task surface (45 tools + 3 prompts) into the complete agent surface — workspace configuration reads, expressive search, operational health (read-only), and outbound change push — with the workspace-boundary discipline intact.

**Research:** `.planning/research/MCP-V2.md` (HIGH confidence) + `.planning/research/SUMMARY-V3.15.md`.
**Owner-confirmed scope:** Tier A items 1–5 + Tier B items 6–9; items 7+8 READ-ONLY. Excluded (owner decision): operator write actions, instance restore, OIDC/server settings, API-key self-management, `psk_ops_` instance keys (option (a) stays a pre-designed upgrade path only).

## v3.15 Requirements

### Templates (TPL)

`doc.templates[]` is normalized and stored but invisible to agents — they rebuild recurring structures by hand.

- [x] **TPL-01**: agents can list the workspace's templates (`list_templates`) — id, name, target kind, a compact shape summary; records pass through the same `normalizeTemplatesData` funnel the REST/doc path uses
- [x] **TPL-02**: agents can instantiate a task from a template (`create_task_from_template`) into a project they can write — one transaction, one activity entry, D-14 rule enforced by the same sanitizer silence as the UI path
- [x] **TPL-03**: agents can instantiate a project from a template (`create_project_from_template`) with the template's milestone/label/structure payload — key prefix derivation identical to `create_project`

### Saved views (VW)

Per-user saved views live in the `saved_views` table, PK (workspace, user, key, name) — agents cannot see or reuse the human's own filters.

- [x] **VW-01**: agents can list the key owner's saved views (`list_views`) — per-user scoping through the key's `user_id`, no cross-user leakage
- [x] **VW-02**: agents can run one (`run_view`) — the UI-shaped view blob returned verbatim (NOT interpreted server-side), with a `describe` of the supported keys; **blob semantics confirmed at phase discuss** (research open question 1)
- [x] **VW-03**: a private project must never leak through a view's saved scope — the `readableProjectIds` re-check applies to view results exactly as to task lists

### Labels (LBL)

The label catalog is a frozen `MCP_LABELS` constant — agents cannot create or rename labels.

- [x] **LBL-01**: agents with write scope + admin role can create a label (`create_label`) — new `doc.data.labels` owner with a normalizer migrating workspaces on the constant (dual-shape read: table wins over constant)
- [x] **LBL-02**: agents with write scope + admin role can update a label (`update_label`) — rename re-points task `labels[]` references in the same transaction
- [x] **LBL-03**: label CRUD is admin-gated (workspace-wide vocabulary), and every intentional WINDOWS pin move (data-a/data-v) is reconciled in the phase plan with named file:line before any pin edit (FMT-08 discipline)

### Notifications (NTF)

`doc.data.notifs` is read-only for agents (`list_notifications`) — the agent↔human feedback loop is one-way.

- [x] **NTF-01**: agents can mark their own notifications read (`mark_notification_read`) — self-scope only: a key may never mutate another recipient's row
- [x] **NTF-02**: agents can send a notification to a workspace member (`send_notification`) — `to` must resolve to a live membership; agent-authored notifications are honestly attributed (key owner as sender)
- [x] **NTF-03**: activity-verb discipline — notification tools reuse existing `logActivity` verbs or emit no activity entry; any new verb moves the `verbs 86` pin and needs the named reconciliation + ×5 `act.verb.*` locales

### Key-owner prefs (PREF)

`doc.prefs` is workspace-doc-shaped; per-user overrides live client-side (localStorage) — there is no per-user server owner to write.

- [x] **PREF-01**: agents can read the effective preferences relevant to the key owner (`get_prefs`) — read-only; **write-shaped prefs tools stay out unless phase discuss finds a data owner** (research open question 2)

### Rich search (SRCH)

`search_tasks` is accent-folded substring search over titles/descriptions — agents cannot cross-filter (label × status × assignee × date).

- [x] **SRCH-01**: a rich search tool (`search_tasks_advanced` or equivalent) combines FTS5 match (existing `task_fts`, title+body) with in-JS doc filters — no `task_fts` column extension (dual-engine rebuild rule)
- [x] **SRCH-02**: the `readableProjectIds` re-check runs on every result row — FTS has no ACLs; private-project hits must never surface, including through shared team/project membership changes mid-session
- [x] **SRCH-03**: filters compose (status, assignee, label(s), date range, project scope); empty results are honest (no fallback to unfiltered)

### Ops read-only (OPS)

Backup and governance health are operator-session surfaces — an agent monitoring the instance today has zero access, and the REST guards must transfer byte-identically.

- [x] **OPS-01**: architecture = option (b) capability inheritance — `authenticate` loads the key owner's `instance_roles` (same query shape as REST) and exposes `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}`; zero schema, zero new key type
- [x] **OPS-02 (anti-requirement, hard)**: the `SUPER_ACCESS=false` composition mirrors `server.js:189-199` EXACTLY — under `SUPER_ACCESS=false` an admin keeps workspace powers but governance access is refused; if MCP's composition differs in any way, MCP is an accidental bypass of the owner's hardening switch. Governance reads additionally refuse unless `SUPER_ACCESS` is truthy at boot *(v3.15 resolution: governance gate HARDENED beyond REST per D-128-1 owner decision — isInstanceAdmin AND superAccess where REST allows admin alone; documented divergence with kill-switch fixture proving governance refused under flag=false and backup tools unaffected; MCP is not a bypass — it is stricter. "NEVER fix to match REST" pinned in code comment.)*
- [x] **OPS-03**: backup read tools (`list_backup_runs`, `get_backup_status`, `verify_backup_checksum`) gate on `ctx.caps.BACKUP_MANAGE` mirroring `hasInstanceRole(CAP.BACKUP_MANAGE)` — frozen D-19 payload, run history, sha256 sidecar only; **never** expose filesystem paths, destination credentials, or archive bytes
- [x] **OPS-04**: governance read tools (`list_governance_findings`, `list_group_mappings`) gate on `isInstanceAdmin` + `SUPER_ACCESS` identically to the `/api/governance` GET routes
- [x] **OPS-05**: every ops tool call lands in `audit_log` under the existing discipline (actor = key owner, target = the queried resource), reads included

### Outbound push (PUSH)

The server speaks streamable-HTTP request/response only — no `resources` capability, GET answers 405; agents must poll `list_activity`.

- [x] **PUSH-01**: agents can subscribe to workspace change events (MCP resources or server notifications over the same session) — per-session SSE writer replaces the GET 405; capabilities advertise the new surface
- [x] **PUSH-02**: the session↔key binding is preserved on the SSE channel (a session is never readable by a different key) and the per-key rate limit applies to subscriptions, not only POSTs
- [x] **PUSH-03**: change events emit from the existing write paths (`writeDoc`/`updateDoc`/ops mutations) without changing their transactional discipline — an emitter hook, not a refactor; SSE lifecycle (idle reaper, write-lock vs pipelined POST) is designed at phase discuss (research gap)
- [x] **PUSH-04**: no event carries data the subscriber's key could not have fetched — event payloads pass the same visibility rules as the tools (private projects, ops caps)

### Standing constraints (milestone-invariant)

- Zero new npm dependencies (D-12: hand-rolled schemas, no zod) — the SSE writer uses Node built-ins
- `.prettierrc.json` byte-identical; repo-wide `npx prettier --check .` stays green
- Pins `data-a 634 / data-v 95 / data-r 64 / verbs 86` — zero-move plan stands; the ONLY sanctioned movers are LBL (data-a/data-v) and NTF (verbs) if their tools are shaped as researched — every move reconciled at phase time (FMT-08: named file:line before any pin edit)
- Any UI string ×5 locales same commit (only LBL editor UI and NTF verbs are exposed to this)
- Dual-engine rule: any SQL touch works on SQLite AND Postgres via db-adapter (saved_views/labels/FTS reads)
- Baseline suite 2832/2801/31/0 at `--test-concurrency=2`, no skip, no retry; singleton contention flakes are documented parked behavior (WINDOWS :207-209)
- MCP surface stays within the key ⊂ user-rights model: one workspace per key, mandatory expiry, membership enforced, audit on read+write

## Future Requirements

*(none captured)*

## Out of Scope

- Instance-scope API keys (`psk_ops_`) — pre-designed upgrade path (MCP-V2.md option (a)), built only if write-shaped ops actions ever arrive
- Backup/governance WRITE actions, instance restore via MCP — operator powers stay session+2FA (Tier C exclusion)
- OIDC/server settings via MCP; API-key self-management via MCP
- `task_fts` column extension (dual-engine rebuild rule)
- Server-side interpretation of view blobs beyond the `describe` of supported keys

## Traceability

Research: MCP-V2.md items 1–9 → TPL-01..03 (item 1) · VW-01..03 (item 2) · LBL-01..03 (item 3) · NTF-01..03 (item 4) · PREF-01 (item 5) · SRCH-01..03 (item 6) · OPS-01..05 (items 7+8) · PUSH-01..04 (item 9).
