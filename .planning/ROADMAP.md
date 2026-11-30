# Roadmap: Projects Studio

## Milestones

- 🚧 **v3.15 MCP v2 — the Complete Agent Surface** — Phases 126–129 (started 2026-11-30)
- ✅ **v3.14 Backlog Debt Clearance** — Phases 121–125 (shipped 2026-11-30 — [archive](milestones/v3.14-ROADMAP.md))
- ✅ **v3.13 Sweep Fix & Picker Design** — Phases 119–120 (shipped 2026-11-29 — [archive](milestones/v3.13-ROADMAP.md))
- ✅ v3.12 Test Stability & Polish (Shipped: 2026-11-29 — Phase 118 — [archive](milestones/v3.12-ROADMAP.md))
- ✅ v3.11 Design-Language Sweep (Shipped: 2026-11-29 — Phases 116–117 — [archive](milestones/v3.11-ROADMAP.md))
- ✅ v3.10 Housekeeping Debts (Shipped: 2026-11-29 — Phases 114–115 — [archive](milestones/v3.10-ROADMAP.md))
- ✅ v3.9 Backup & Settings UI Refresh (Shipped: 2026-11-29 — Phases 111–113 — [archive](milestones/v3.9-ROADMAP.md))
- ✅ v3.8 Governance UI Refresh (Shipped: 2026-11-29 — Phases 109–110 — [archive](milestones/v3.8-ROADMAP.md))
- ✅ v3.7 Mappings UX & Team Mapping (Shipped: 2026-11-29 — Phases 106–108 — [archive](milestones/v3.7-ROADMAP.md))
- ✅ v3.6 Entra ID Mappings & Restore Sources (Shipped: 2026-11-28 — Phases 101–105 — [archive](milestones/v3.6-ROADMAP.md))
- ✅ v3.5 Backup Destinations SMB & FTP (Shipped: 2026-11-27 — Phases 96–100)
- ✅ v3.4 UX Polish & Backup Console Refinement (Shipped: 2026-11-24 — Phases 91–95)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

**v3.14 Backlog Debt Clearance** (shipped 2026-11-30): closed release bookkeeping (CHANGELOG 3.13.0 + version/lock alignment + identity test), archive hygiene (18 phase dirs), the 260-file prettier gap (repo-wide `prettier --check` green, test/ last), the dead e2e gate (159 tests, 0 import aborts), and the three R-16 parks (closed "documented, cause identified, unfixed" on the settled tree) — zero product behaviour change. Full detail: [milestones/v3.14-ROADMAP.md](milestones/v3.14-ROADMAP.md).

---

## v3.15 MCP v2 — the Complete Agent Surface

**Charter:** turn the MCP server from a task surface (45 tools + 3 prompts) into the complete agent surface — workspace configuration reads, expressive search, operational health (read-only), and outbound change push — with the workspace-boundary discipline intact. Research: `.planning/research/MCP-V2.md` (HIGH confidence) + `SUMMARY-V3.15.md`. Owner-confirmed scope: Tier A items 1–5 + Tier B items 6–9; items 7+8 READ-ONLY. Excluded: operator write actions, instance restore, OIDC/server settings, API-key self-management, `psk_ops_` instance keys (option (a) stays a pre-designed upgrade path only).

**Ordering is load-bearing: doc-surface → search → ops → push.** Tier A doc-surface first because it is schema-free and builds the per-user scoping/registry patterns every later phase reuses; rich search second because it is standalone and its only hazard is the visibility-parity matrix (private projects × FTS hits); ops reads third so the `authenticate` caps change is reviewed against a stable, larger tool surface; outbound push last because it is the only transport-touching phase — it opens the GET channel, advertises new capabilities, and emits from `writeDoc`/`updateDoc`, quarantining its blast radius at milestone end once the surface it notifies about is complete. Phases 126→128 are request/response-only; 129 is the protocol phase.

- [x] **Phase 126: MCP Doc-Surface Tools** — templates, saved views, label write, notification write, prefs read (13 requirements, zero schema) (completed 2026-11-30)
- [x] **Phase 127: MCP Rich Search** — hybrid FTS5 + in-JS cross-filters with visibility parity (3 requirements) (completed 2026-11-30)
- [x] **Phase 128: MCP Ops Read-Only Surface** — backup/governance reads behind capability inheritance, SUPER_ACCESS parity (5 requirements) (completed 2026-11-30)
- [ ] **Phase 129: MCP Outbound Push** — per-session SSE change events replacing the GET 405 (4 requirements)

**Coverage: 25/25 requirements mapped — 126 → 13 (TPL-01..03, VW-01..03, LBL-01..03, NTF-01..03, PREF-01) · 127 → 3 (SRCH-01..03) · 128 → 5 (OPS-01..05) · 129 → 4 (PUSH-01..04).** Zero orphans, zero duplicates.

---

## Phase Details

**Milestone standing constraints (bind every phase of v3.15):**

- Zero new npm dependencies (D-12: hand-rolled schemas, no zod) — the SSE writer uses Node built-ins.
- `.prettierrc.json` byte-identical; repo-wide `npx prettier --check .` stays green.
- Pins `data-a 634 / data-v 95 / data-r 64 / verbs 86` — zero-move plan stands; the ONLY sanctioned movers are LBL (data-a/data-v) and NTF (verbs) if their tools are shaped as researched — every move reconciled at phase time (FMT-08: named file:line before any pin edit).
- Any UI string ×5 locales same commit (only LBL editor UI and NTF verbs are exposed to this).
- Dual-engine rule: any SQL touch works on SQLite AND Postgres via db-adapter (saved_views/labels/FTS reads).
- Baseline suite 2863/2831/0/32 at `--test-concurrency=2`, no skip, no retry; singleton contention flakes are documented parked behavior (WINDOWS :207-209).
- MCP surface stays within the key ⊂ user-rights model: one workspace per key, mandatory expiry, membership enforced, audit on read+write.

### Phase 126: MCP Doc-Surface Tools

**Goal**: Agents stop rebuilding recurring structures by hand and stop being blind to the workspace's own configuration — they can list and instantiate from the workspace's templates, reuse the key owner's saved views, create and rename the workspace's labels, mark their own notifications read and send honestly-attributed ones to members, and read the effective preferences relevant to the key owner. **OPS-02-class anti-goal stated up front for this phase's sibling hazard: the workspace-boundary never loosens — per-user scoping comes from the key's `user_id`, and `run_view` returns the UI-shaped blob verbatim, NOT interpreted server-side (out of scope per REQUIREMENTS.md).**

**Depends on**: Nothing (first phase of v3.15)

**Requirements**: TPL-01, TPL-02, TPL-03, VW-01, VW-02, VW-03, LBL-01, LBL-02, LBL-03, NTF-01, NTF-02, NTF-03, PREF-01

**Open questions (decided at phase discuss):**
- VW-02 blob semantics: blob-verbatim + `describe` of supported keys (research recommendation) vs server-side interpretation of common view keys — confirm before `run_view` is shaped.
- PREF owner-model: `get_prefs` is clean read-only; any write-shaped prefs tool needs a per-user data owner that does not exist today (prefs are workspace-doc-shaped, per-user overrides live client-side) — confirm read-only or defer at discuss.

**Standing constraints**: milestone block above binds in full. Phase-specific: records pass through the same `normalizeTemplatesData` funnel the REST/doc path uses; label CRUD is admin-gated (workspace-wide vocabulary) with a normalizer migrating workspaces off the frozen `MCP_LABELS` constant (dual-shape read: table wins over constant); notification tools reuse existing `logActivity` verbs or emit no activity entry; LBL pin moves (data-a/data-v) and any NTF verb move are the only sanctioned movers and need FMT-08 named file:line reconciliation before any pin edit.

**Success Criteria** (what must be TRUE):
  1. An agent with a write-scope key can list the workspace's templates (`list_templates` — id, name, target kind, compact shape summary) and instantiate from them: `create_task_from_template` lands one task into a project the key can write in one transaction with one activity entry, with the D-14 rule enforced by the same sanitizer silence as the UI path (a template with a parent chain produces the same sanitized tree the UI produces); `create_project_from_template` produces a project carrying the template's milestone/label/structure payload with a key prefix derived identically to `create_project`
  2. `list_views` returns only the key owner's saved views (per-user scoping through the key's `user_id`) — a seeded second user's views never appear for the key's owner, proven by a cross-user fixture; `run_view` returns the UI-shaped view blob verbatim plus a `describe` of the supported keys, and a private project never leaks through a view's saved scope — the `readableProjectIds` re-check applies to view results exactly as to task lists (private-project fixture proves zero leakage)
  3. `create_label` and `update_label` succeed only for write-scope + admin-role keys (member-role and read-scope keys are refused); rename re-points task `labels[]` references in the same transaction; the dual-shape read resolves table-over-constant on a migrated workspace and falls back to the constant on an unmigrated one; every intentional WINDOWS pin move (data-a/data-v) is reconciled in the phase plan with named file:line before any pin edit
  4. `mark_notification_read` mutates only the key owner's own recipient rows — a key can never mark another recipient's notification read (cross-recipient fixture); `send_notification` requires `to` to resolve to a live workspace membership (dead-user refusal) and attributes the notification honestly (key owner as sender, visible to the recipient)
  5. Notification tools reuse existing `logActivity` verbs or emit no activity entry — the `verbs 86` pin is unmoved at phase close unless a reconciled verb move was sanctioned at discuss; `get_prefs` returns the effective preferences relevant to the key owner, read-only, and no write-shaped prefs tool ships without a confirmed data owner

**Plans:** 2/2 plans complete

Plans:
- [x] 126-01-PLAN.md — read-only trio (list_views, run_view, get_prefs) + admin-gated labels with lazy materialization
- [x] 126-02-PLAN.md — templates (list + two instantiators via landInstantiation) + notifications (self-scope mark-read, honest send, zero activity)

---

### Phase 127: MCP Rich Search

**Goal**: Agents stop page-scraping through `list_activity` and substring-only `search_tasks` — they can run one expressive query combining full-text match with cross-filters (label × status × assignee × date × project), and the answer is honest: private projects are invisible no matter what the FTS index matched, and an empty intersection is reported as empty.

**Depends on**: Nothing from Phase 126 (standalone; ordered second because the visibility-parity matrix is its only real hazard and it is protocol-neutral)

**Requirements**: SRCH-01, SRCH-02, SRCH-03

**Standing constraints**: milestone block above binds in full. Phase-specific: NO `task_fts` column extension (dual-engine rebuild rule) — FTS5 match over the existing `task_fts` (title+body) with in-JS doc filters; search reads go through db-adapter so they work on SQLite AND Postgres; test fixtures reuse `test/search-fts.test.mjs`.

**Success Criteria** (what must be TRUE):
  1. A rich search tool (`search_tasks_advanced` or equivalent) combines FTS5 match over the existing `task_fts` index (title+body) with in-JS doc filters — the accent-folded "elodie finds Élodie" class of behavior holds on BOTH engines (SQLite and Postgres) through db-adapter, and `task_fts` columns are not extended (no migration touching the shadow index)
  2. The `readableProjectIds` re-check runs on every result row: a task inside a private project the key owner cannot read never surfaces, even when the FTS index matches it — including after a mid-session membership/visibility change (regression fixture: revoke-then-search returns nothing)
  3. Filters compose (status, assignee, label(s), date range, project scope) and stack with the FTS match rather than replacing it; an empty intersection returns an honest empty result set — a filter-clobber test proves no fallback to unfiltered results ever fires

**Plans:** 1/1 plans complete

Plans:
- [x] 127-01-PLAN.md — search_tasks_advanced: dual-engine FTS + composed cross-filters with visibility parity and honest empty results

---

### Phase 128: MCP Ops Read-Only Surface

**Goal**: A key owner carrying instance roles can check the instance's operational health (backup runs, backup status, checksum verification, governance findings, group mappings) through MCP with byte-identical guard semantics to the REST routes — and the anti-requirement is the goal's core: **under `SUPER_ACCESS=false`, MCP must NOT become a bypass** — the composition mirrors `server.js:189-199` EXACTLY (an admin keeps workspace powers, governance access is refused), and if MCP's composition differs in any way, that difference is a defect, not a feature. Operator write actions, instance restore, and `psk_ops_` instance keys stay out (option (a) is a pre-designed upgrade path only).

**Depends on**: Phases 126–127 (the `authenticate` caps change is reviewed against a stable, larger tool surface)

**Requirements**: OPS-01, OPS-02, OPS-03, OPS-04, OPS-05

**Standing constraints**: milestone block above binds in full. Phase-specific: architecture is option (b) capability inheritance — zero schema, zero new key type, `psk_live_` keys unchanged; reads included in the audit discipline; frozen D-19 payload shape only.

**Success Criteria** (what must be TRUE):
  1. `authenticate` loads the key owner's `instance_roles` (same query shape as the REST side) and exposes `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}` — zero schema change and zero new key type (no migration file ships; existing `psk_live_` keys authenticate unchanged)
  2. The `SUPER_ACCESS=false` composition mirrors `server.js:189-199` exactly, proven by a fixture matrix: under `SUPER_ACCESS=false` an instance admin keeps workspace powers but governance access is REFUSED; governance reads additionally refuse unless `SUPER_ACCESS` is truthy at boot (boot-flag kill-switch fixture) — MCP is provably not an accidental bypass of the owner's hardening switch
  3. `list_backup_runs`, `get_backup_status` and `verify_backup_checksum` gate on `ctx.caps.BACKUP_MANAGE` mirroring `hasInstanceRole(CAP.BACKUP_MANAGE)`; responses carry the frozen D-19 payload, run history and sha256 sidecar only — a payload-assertion test proves no filesystem path, destination credential or archive byte ever reaches the agent (checksum takes a runId and reads the sidecar only)
  4. `list_governance_findings` and `list_group_mappings` gate on `isInstanceAdmin` + `SUPER_ACCESS` identically to the `/api/governance` GET routes — same-refusal fixture matrix across {admin, member, non-admin} × {SUPER_ACCESS true, false}
  5. Every ops tool call — reads included — lands an `audit_log` row under the existing discipline (actor = key owner, target = the queried resource), proven by an audit-row assertion per tool

**Plans**: 2/2 plans complete
- [x] 128-01-PLAN.md — caps in authenticate (per-call ctx.caps, deps injection) + backup trio with D-19 whitelist
- [x] 128-02-PLAN.md — governance pair behind hardened gate + audit threading + full fixture matrix

---

### Phase 129: MCP Outbound Push

**Goal**: Agents stop polling — they can subscribe to workspace change events over the same authenticated session (MCP resources or server notifications), the refused GET transport opens as a per-session SSE channel without weakening the session↔key binding or the per-key rate limit, and events emit from the existing write paths as a hook, never a refactor — with no event carrying data the subscriber's key could not have fetched.

**Depends on**: Phases 126–128 (last by dependency: the tool surface it notifies about is complete; everything before it is protocol-neutral, quarantining this phase's regression risk at milestone end)

**Requirements**: PUSH-01, PUSH-02, PUSH-03, PUSH-04

**Open questions (designed at phase discuss — research gap):** SSE lifecycle details — idle reaper policy, and write-lock vs pipelined-POST interaction with the in-memory session registry's `res` handle. These are un-tested territory per the research and must be designed before any transport code lands.

**Standing constraints**: milestone block above binds in full. Phase-specific: the SSE writer uses Node built-ins (zero new npm dependencies); emission is an emitter hook on `writeDoc`/`updateDoc`/ops mutations — their transactional discipline is unchanged.

**Success Criteria** (what must be TRUE):
  1. An agent can subscribe to workspace change events (MCP resources or server notifications over the same session) and receive them through a per-session SSE writer that replaces the GET 405 — capabilities advertise the new surface, proven by a subscribe round-trip test with a streaming test client (Node built-ins suffice)
  2. The session↔key binding is preserved on the SSE channel — a session opened under key A is never readable through key B (cross-key fixture), and the per-key rate limit applies to subscriptions, not only POSTs (limit-exceeded fixture on the subscribe path)
  3. Change events emit from the existing write paths (`writeDoc`/`updateDoc`/ops mutations) via an emitter hook with their transactional discipline unchanged — the pre-existing write-path suites pass unmodified, and the SSE lifecycle (idle reaper, write-lock vs pipelined POST) designed at discuss is implemented as designed
  4. No event carries data the subscriber's key could not have fetched: event payloads pass the same visibility rules as the tools — private-project events never reach a non-reader subscriber and ops-capped events never reach a caps-less one (visibility-parity fixture matrix)

**Plans**: 1/2 plans executed

Plans:
- [x] 129-01-PLAN.md — Wave-0 streaming helpers + GET SSE tracer through the unchanged funnel + resources methods + capabilities (PUSH-01, PUSH-02)
- [ ] 129-02-PLAN.md — post-commit emit hook (writeDoc/updateDoc/backup transitions) + per-delivery filter + hollow payload + lifecycle (sweep, corpse cleanup, ring) (PUSH-03, PUSH-04)

---

## Progress

**Execution Order:**
Phases execute in numeric order: 126 → 127 → 128 → 129 (127 is content-independent of 126 but ordered second per the research dependency argument; 129 is strictly last)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 126. MCP Doc-Surface Tools | 2/2 | Complete    | 2026-11-30 |
| 127. MCP Rich Search | 1/1 | Complete    | 2026-11-30 |
| 128. MCP Ops Read-Only Surface | 2/2 | Complete    | 2026-11-30 |
| 129. MCP Outbound Push | 1/2 | In Progress|  |
