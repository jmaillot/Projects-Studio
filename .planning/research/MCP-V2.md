# Research: MCP v2 — the complete agent surface (milestone v3.15)

**Mode:** Feasibility + design-space mapping
**Researched:** 2026-11-30
**Overall confidence:** HIGH (all claims grounded in source read this session; file:line cited)

## Summary

The v3.15 scope splits cleanly into two difficulty classes. Tier A (items 1–5) is low-risk incremental work: every data owner already exists (doc-embedded `templates[]` with the shared `normalizeTemplatesData` sink, the `saved_views` SQL table, `doc.data.notifs` rows, `doc.prefs`), the tool-registry pattern in `mcp.js` is proven (37 tools registered; 197 schema-object literals), and new read tools need zero schema change and zero locale strings (tool descriptions are English-only wire text, not UI strings). Tier B is where the real design work lives: rich search (6) must decide between the existing `task_fts` FTS5 shadow index and in-JS filtering over the doc; items 7+8 (backup/governance read-only) cross the workspace boundary that every MCP key is welded to today, requiring either a new `psk_ops_` instance-scope key type or a reuse of the `instance_roles` capability mechanism; item 9 (outbound push) requires opening the currently-refused GET/SSE channel (`mcp.js:2116-2119` answers 405) — the largest single protocol change. The architecture question (a/b/c) is mapped below with a recommendation but no decision.

---

## Per-item feasibility table

| # | Item | Data ready? | Schema cost | Guard design | Locales risk | Test host |
|---|------|-------------|-------------|--------------|--------------|-----------|
| 1 | `list_templates` / `create_task_from_template` / `create_project_from_template` | YES — `doc.templates[]` normalized by the ONE funnel `normalizeTemplatesData` (`mcp.js:37`, run inside every `writeDoc` at `mcp.js:241`); record shape `{id, kind:'task'\|'project', name, icon, color, body, position, createdBy, createdAt, updatedAt}` (`src/core/templates.js:16-19`); body whitelists enforced by `sanitizeTaskBody`/`sanitizeProjectTaskEntry` (`templates.js:65-78, 91+`) | NONE (in-doc). Instantiation reuses existing `create_task` (`mcp.js:1320`) / `create_project` (`mcp.js:619`) field assembly + `dueOffsetDays`/`startOffsetDays` math already defined (D-08, `templates.js:38-40`) | `canWrite` gate; project-template instantiation must run the D-14 rule (no assignees/lead/members/milestones in bodies — the sanitizer's silence IS the decision) | ZERO — tool descriptions are English wire text, never UI strings | `test/mcp.test.mjs` (1328 lines, pattern: seeded server + JSON-RPC round-trips, e.g. tests at :156, :217) |
| 2 | `list_views` / `run_view` | YES — `saved_views` table `server.js:682-689`, PK `(workspace_id, user_id, key, name)`, live-row sentinel `name=''`, blob is a whitelisted `viewOf()` snapshot with `schema_version` lenient-load (`server.js:678-681`). Routes: GET/PUT/DELETE `/api/me/views` (`server.js:7818-7930`) | NONE (table exists) | Per-user scoping free: key owner's `user_id` filters rows exactly like `/api/me/views` (`server.js:7826-7830`). `run_view` must NOT execute the view server-side; return the blob so the agent applies filters client-side of MCP (complexity risk: view blobs are UI-shaped — see Risks) | ZERO | `test/mcp.test.mjs` |
| 3 | `create_label` / `update_label` | PARTIAL — today the label catalog is the CLOSED vocabulary `MCP_LABELS` (`mcp.js:65-86`), read-only via `list_labels` (`mcp.js:1303`). `list_labels` counts from task `labels[]` arrays; there is no labels table in the doc — the catalog is a frozen constant | MEDIUM — a writable catalog means adding `doc.data.labels` (in-doc, no dual-engine concern) plus a migration/normalizer for workspaces still on the frozen constant; every task `labels[]` id must resolve to it | `canWrite`; admin-gate recommended (labels are workspace-wide vocabulary); `list_labels` must switch to the doc catalog with constant fallback | ZERO (wire text) — but if the Settings UI gains a label editor, every string is ×5 locales same commit (`src/locales/{en,fr,de,es,nl}.json`, `settings.apikeys.*` precedent) | `test/mcp.test.mjs` |
| 4 | `mark_notification_read` / `send_notification` | YES — `doc.data.notifs` rows `{id, type, to, by, task, key, vars, snippet, at, read}` (reminder writer `server.js:2907-2927`); read today by `list_notifications` (`mcp.js:1651`) | NONE (in-doc) | `send_notification`: `canWrite`; `to` must be a workspace member (resolveAssignee pattern, `mcp.js:334`); machine-verb discipline if activity verbs are emitted — new verbs feed the `test/activity-verbs.test.mjs` writer-scanner (mcp.js is scanned at `:95-111`, so new `logActivity` verbs need `act.verb.*` keys ×5 locales). **Recommendation: reuse existing verbs or emit no activity entry** to dodge that pin. `mark_notification_read` should be self-scope-only (mark own rows) unless admin | LOW if verbs reused; MEDIUM-HIGH if new verbs (i18n vocab + `i18n-vocab.test.mjs` + verb pins) | `test/mcp.test.mjs` (`:626` notifications test exists) |
| 5 | Key-owner prefs (read; maybe set own locale/theme) | PARTIAL — `doc.prefs` is per-workspace doc blob with `DEFAULT_PREFS` (`src/core/store.js:10-24`); **locale deliberately does NOT live in prefs** — it rides `users.locale` (`store.js:22-25`, `stripLegacyLang`) | NONE for read. A "set own prefs" tool would need `read_prefs`/`write_prefs` scoping to the key owner's user row (users table) — but note prefs are workspace-doc-shaped, not per-user rows; the per-user slice is the browser localStorage, which MCP cannot see. **Feasibility verdict: read-only `get_prefs` is clean; a per-user write tool has no data owner today** — recommend read-only or defer | Read: none. Write: would need an owner-model that doesn't exist (store.js treats prefs as workspace-level with per-user UI overrides client-side) | ZERO for read-only | `test/mcp.test.mjs` |
| 6 | Rich search (cross-filters label × status × assignee × date) | YES — FTS5 shadow index `task_fts (ws_id, task_id, project_id, title, body)` (`db-adapter.mjs:803-815`), synced inside every doc write tx (`mcp.js:250`, `server.js:12530-12536`); query entry `searchTaskIds` (`db-adapter.mjs:893`). BUT `task_fts` holds only title+body — labels/status/due are NOT in the index | LOW — no schema change: hybrid query = FTS match for text + in-JS filters over `visibleTasks` (existing filter pattern `list_tasks`, `mcp.js:1157-1182`). Extending `task_fts` columns would trip the dual-engine rule (`db-adapter.mjs:786-802` documents full rebuild per workspace on schema change) | Reuse `readableProjectIds` visibility gate (non-negotiable — `task_fts` has no ACLs; every hit must re-check against the doc) | ZERO | `test/mcp.test.mjs` + existing `test/search-fts.test.mjs` fixtures |
| 7 | Backup READ-ONLY (`list_backup_runs`, `get_backup_status`, `verify_backup_checksum`) | YES — frozen D-19 payload `/api/backup/runs/current` (`server.js:10956-10988`: scope/stage/startedAt + filename + whole-archive sha256 on done); run history `/api/backup/runs?taskId=|all=1` capped 50 (`server.js:10996-11030`); checksum sidecar ("integrity stamp", `server.js:422`) with test `test/backup-checksum.test.mjs` | POSSIBLE — audit columns for instance keys (see architecture section); the `api_keys` table (`server.js:692+`) has `workspace_id not null`-shaped scoping: an instance key needs either NULL workspace or a new table. No dual-engine risk (plain row insert) | Guard: capability gate mirrors `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` (`server.js:10964`); must NOT expose filesystem paths, FTP/S3 credentials, archive contents — only the D-19 fields (filename, sha256, stage). `sameOrigin` is browser-only and correctly absent for bearer auth | Only if an operator UI is added for key creation (×5 locales, `settings.apikeys.*` pattern) | new `test/mcp-ops.test.mjs` or extend `test/mcp.test.mjs` + `test/backup-routes.test.mjs` fixtures |
| 8 | Governance READ-ONLY (`list_governance_findings`, `list_group_mappings`) | YES — `/api/governance/group-mappings` GET (`server.js:9550-9575`) exposes rows + live member counts; guarded `isInstanceAdmin(operator)` (`server.js:9554`) and globally by `SUPER_ACCESS` (`server.js:198-199`, boot-refuse on invalid value :293) | Same as 7 (key scoping) | Must be behind the SAME `SUPER_ACCESS` sentinel — an MCP ops key must not become a `SUPER_ACCESS=false` bypass (see architecture option b for how `instance_roles` composes with SUPER_ACCESS) | Only if operator UI strings change | `test/mcp-ops.test.mjs` |
| 9 | Outbound push (resources / server notifications) | PARTIAL — protocol 2025-06-18 already speaks streamable-HTTP (`mcp.js:90`), but: `capabilities` advertise only `tools`+`prompts` (`mcp.js:2012`), no `resources`; GET is answered 405 (`mcp.js:2116-2119`); sessions are an in-memory Map (`mcp.js:124`) with no SSE writer | MEDIUM — GET/SSE handler per session, `resources/list`+`resources/subscribe` methods, a change-notification emitter hooked into `writeDoc`/`updateDoc` paths, and session registry entries carrying the `res` handle. In-memory-only is fine for the single-process self-hosted reality (same as `sessions` today) | Session↔key binding already enforced (`mcp.js:2081`); SSE responses must never bypass auth; rate-limit applies per key already (`mcp.js:2076`) | ZERO | `test/mcp.test.mjs` (SSE needs a streaming test client — Node built-ins suffice) |

---

## The instance-scope key architecture question (items 7+8)

Today: every key is workspace-scoped — `authenticate` requires `api_keys.workspace_id` + `users` + `memberships` to all resolve (`mcp.js:130-136`); scope is only `read|write` (`mcp.js:98`); keys are created from Settings after full login+2FA, mandatory expiry (30/90/365, no permanent keys, `mcp.js:96-97`), hash-only at rest. The backup/governance guards are capability-based on `instance_roles` (`backup_operator`/`restore_operator`, `server.js:826-833`) plus `users.is_instance_admin` (`server.js:1197`) plus the `SUPER_ACCESS` env sentinel.

### Option (a): new instance-scope key type (`psk_ops_`)

- **Who creates it:** operator session only — a route guarded `is_instance_admin` + `SUPER_ACCESS`, mirroring the `instance_roles` grant route (`server.js:9909-9924` discipline: keyed refusal, no pre-gate existence oracle).
- **Pros:** clean capability separation (a leaked workspace key can never read instance data, and vice versa); the existing auth path generalizes naturally (`authenticate` gains a second key-shape branch); audit discipline extends verbatim — `audit_log` already takes `workspace_id` as nullable text (`server.js:619-630`), so `workspace_id = null` rows distinguish ops actions; revocation/expiry reuse the same row shape.
- **Cons:** two key types in one table means either a nullable `workspace_id` (migratable via `adapterEnsureColumn`, precedent `server.js:1197`) or a new `ops_keys` table (cleaner, still dual-engine-safe — plain row insert); the Settings UI needs an operator-only card → **×5 locale strings, new UI, new test surface**; a second `sameOrigin`-free credential to protect.
- **Precedent in repo:** `psk_live_` generation + show-once + hash-only (`mcp.js:100-105`); `instance_roles` unique-pair indexing (`server.js:833`).

### Option (b): no new key — MCP key owner inherits instance capabilities

- **Mechanism:** keep `psk_live_` keys exactly as-is; in `authenticate`, after resolving the user, load `instance_roles` (the exact query `server.js:6470` runs) and expose `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}`; tools 7/8 gate on those caps, and item 8 additionally refuses unless `SUPER_ACCESS` is truthy at boot — an ops read is impossible through a workspace key whose owner lacks the instance role.
- **Pros:** ZERO schema cost, zero new credential class, zero UI work; guards reuse the *literal* capability functions already used by `/api/backup/runs` and `/api/governance`; audit rows keep the key's `workspace_id` (slightly noisy but simple); smallest diff against WINDOWS pins (no `mcp.js` auth-path rewrite, no new route).
- **Cons:** conflation of scopes — a workspace-scoped key now carries instance powers if its owner is a backup_operator; read+write vs read distinction is orthogonal to instance caps (a write-scope key gains nothing extra, a read-scope key can read backups — arguably fine since it's read-only surface); the "agent with operator's key" blast radius equals the operator's own powers, which the audit log makes visible but not preventable.
- **Precedent in repo:** this is exactly how the REST side works (roles on the user, not on any credential) — the MCP key is a bearer for the user.

### Option (c): defer 7+8 to a later milestone

- **Pros:** keeps v3.15 entirely inside the workspace boundary — the Tier A + rich-search + push scope ships without touching the auth model; the WINDOWS pins for `mcp.js` tool counts move once, not twice.
- **Cons:** the agent surface stays unable to answer "is my backup healthy / is governance clean" — a real gap for the self-hosted operator story; the work deferred is small (both are read-only projections of existing routes).

### Comparison matrix

| Criterion | (a) psk_ops_ | (b) caps on key owner | (c) defer |
|-----------|--------------|----------------------|-----------|
| Schema cost | medium (nullable ws_id or new table) | none | none |
| New credential to protect | yes | no | no |
| Guard fidelity to REST routes | medium (re-derived) | **exact reuse** | n/a |
| UI + ×5 locale strings | yes (operator card) | no | no |
| Audit clarity | best (ws_id=null rows) | good | n/a |
| Blast-radius control | best | worst | n/a |
| Diff size vs pins | largest | small | zero |

### Recommendation (not a decision)

**Option (b) for v3.15, with option (a) pre-designed as the v3.x+ upgrade path.** The owner's binding scope is READ-ONLY for 7+8; for a read-only surface, capability-inheritance via the key owner's `instance_roles` gives byte-identical guard semantics to the REST routes with zero schema, zero UI, and zero new credential — and the append-only audit log (`mcp.js:184-193` writes every tool call regardless) makes every ops read attributable. Option (a) remains the right answer if and when write-shaped ops actions ever reach MCP, which the owner has explicitly excluded. **Anti-requirement to honor under (b):** tools 7/8 must also refuse when `SUPER_ACCESS === false` for the governance item, mirroring `server.js:189-199`; and `verify_backup_checksum` must take a runId and read only the sha256 sidecar — never paths or archive bytes.

---

## Risks & unknowns

1. **`run_view` blob shape (item 2)** — `saved_views.blob` is a UI-shaped `viewOf()` snapshot with `schema_version` lenient intersection (`server.js:678-681`). An agent consuming it gets UI filter vocabulary, not a task list. MEDIUM unknown: whether to return the blob verbatim (cheap, honest) or interpret common view keys server-side (scope creep). Recommend blob-verbatim + a `describe` of supported keys at phase research time.
2. **FTS vs doc-filter drift (item 6)** — `task_fts` is synced on every write (`mcp.js:250`) but the rich-search hit list must still pass `readableProjectIds`; private-project leakage through a title-only match is the classic failure. Test it as a first-class parity row (VISIBILITY_MODEL precedent, `mcp.js:272`).
3. **WINDOWS pin reconciliation** — the pinned counts (data-a 634 / data-v 95 / data-r 64, verbs 86) live in test scanners (`test/i18n-scan.test.mjs`, `test/activity-verbs.test.mjs`). New `logActivity` verbs in mcp.js feed the verb scanner (`:95-111`); new UI strings feed i18n parity tests. Every intentional move needs a named file:line reconciliation in the phase plan — zero moves is achievable if items 1/2/6/7/8/9 emit no new verbs and no new UI strings; item 3 (label editor UI) and item 4 (new verbs) are the two that move pins.
4. **Outbound push + session lifecycle (item 9)** — the sessions Map never expires (`mcp.js:124`); adding long-lived SSE responses multiplies that. An idle-session reaper and a write-lock check (SSE writer must not race `res.writeHead` with the JSON-RPC reply on a pipelined POST) are un-tested territory today.
5. **`doc.prefs` per-user fiction (item 5)** — the doc-level prefs blob is workspace-global with client-side per-user overrides; MCP cannot see a member's actual locale/theme. Read-only `get_prefs` is honest; anything write-shaped needs a new per-user prefs owner that does not exist (`store.js:10-24`).
6. **Supergate composition** — under option (b), `SUPER_ACCESS=false` semantics (`server.js:190-193`: admin keeps powers but no governance Open) must be mirrored exactly, or MCP becomes an accidental bypass of the owner's hardening switch.

---

## Suggested phase split for the roadmap

**Phase 1 — Tier A doc-surface tools (items 1, 2, 4, 5-read).** Zero schema, zero protocol change, all data owners present; the writeDoc/normalize funnels already gate every path (`mcp.js:209-253`). Order-first rationale: biggest tool-count win per unit of risk, exercises the new registry patterns (per-user scoping for views/notifs) that later phases reuse. No pin moves if verbs are reused.

**Phase 2 — Rich search (item 6).** Small standalone change (new tool + hybrid FTS/doc filter), but it deserves its own phase because the visibility-parity test matrix (private projects × FTS hits) is the only real hazard and is easier to verify in isolation. Depends on nothing from Phase 1.

**Phase 3 — Ops read-only surface (items 7+8) behind option (b).** Land after 1–2 so the capability-inheritance auth change (`authenticate` gains `ctx.caps`) is reviewed against a stable, larger tool surface. Adds the `SUPER_ACCESS` composition + audit discipline. No schema, no UI.

**Phase 4 — Outbound push (item 9).** Last, by dependency: resources/subscriptions advertise new capabilities in `initialize` (`mcp.js:2012`), open the GET channel (`mcp.js:2116`), and emit change events from `writeDoc`/`updateDoc` — the highest-blast-radius protocol change, best done once the tool surface it notifies about is complete. Ordering argument: 1→2→3 are all request/response-only (no protocol change), 4 is the only phase touching the transport, so any regression risk is quarantined at the end of the milestone.

## Sources

- `mcp.js` (full read, 2127 lines): registry shape :545-1916, validateArgs :1927-1978, canWrite :1980, audit :184-193, auth :127-143, dispatch/protocol :2002-2124, GET 405 :2116-2119, capabilities :2012
- `src/core/templates.js:1-100` — record shape, body whitelists, D-14
- `src/core/store.js:10-30` — DEFAULT_PREFS, stripLegacyLang (locale on users)
- `server.js`: saved_views table :682-689, /api/me/views :7818-7930, instance_roles :826-833, SUPER_ACCESS :189-199, audit_log :619-630, backup runs :10956-11030, governance GET :9550-9575, instance_roles grant :9909-9924, reminder notif writer :2907-2927
- `db-adapter.mjs`: task_fts schema :803-815, syncTaskFts :817-868, searchTaskIds :893
- Tests: `test/mcp.test.mjs` (1328 lines, structure), `test/search-fts.test.mjs`, `test/activity-verbs.test.mjs` (verb scanner :95-111), `test/i18n-scan.test.mjs` (data-a/data-v discipline)
- Locales: `src/locales/{en,fr,de,es,nl}.json` — `settings.apikeys.*` pattern
