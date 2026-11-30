# Research Summary: MCP v2 — the complete agent surface (milestone v3.15)

**Source:** `.planning/research/MCP-V2.md` (HIGH confidence, file:line cited)
**Scope (owner-confirmed, binding):** Tier A items 1–5 + Tier B items 6–9, read-only for 7+8.
**Excluded:** operator write actions, instance restore, OIDC/server settings, API-key self-management.

## Milestone thesis

v3.15 turns gr8r's MCP server from a task-surface (37 tools) into the complete agent surface for the workspace: agents can read the workspace's own configuration (templates, views, labels, notifications, prefs), run expressive cross-filtered search, check operational health (backup + governance, read-only), and subscribe to change events instead of polling. Two difficulty classes: Tier A is zero-schema incremental work over existing data owners; Tier B's real design risk is (a) the workspace-boundary crossing for ops reads and (b) opening the refused GET/SSE transport channel.

## Per-item verdicts (compressed)

| # | Item | Feasible | Schema cost | Guard design | Pin/locales risk |
|---|------|----------|-------------|--------------|------------------|
| 1 | Templates (list / create task / create project) | YES — `doc.templates[]` via the one `normalizeTemplatesData` funnel | NONE (in-doc) | `canWrite`; D-14 rule enforced by sanitizer silence on instantiation | ZERO |
| 2 | Saved views (list / run) | YES — `saved_views` table, PK (ws, user, key, name) | NONE | Per-user scoping free via key owner's `user_id`; `run_view` returns blob, does NOT execute server-side | ZERO (blob semantics open — see questions) |
| 3 | Label write | PARTIAL — catalog today is frozen `MCP_LABELS` constant | MEDIUM — new `doc.data.labels` + normalizer for workspaces on the constant | `canWrite` + admin-gate recommended (workspace-wide vocabulary) | Zero for MCP; **UI editor ⇒ ×5 locales** if built |
| 4 | Notification write (mark read / send) | YES — `doc.data.notifs` rows exist | NONE | `to` must be workspace member; self-scope-only mark-read; **reuse existing verbs or emit no activity entry** | LOW if verbs reused; MEDIUM-HIGH if new verbs (verb pins + i18n vocab ×5) |
| 5 | Key-owner prefs | Read-only YES; **write has no data owner** (prefs are workspace-doc-shaped; per-user slice is localStorage) | NONE for read | Scope to key owner's user row | ZERO for read-only |
| 6 | Rich hybrid search | YES — FTS5 `task_fts` (title+body only) + in-JS doc filters | NONE (extending `task_fts` columns would trip the dual-engine rebuild rule) | `readableProjectIds` re-check non-negotiable — FTS has no ACLs | ZERO |
| 7 | Backup read-only | YES — frozen D-19 payload + run history + sha256 sidecar | POSSIBLE — instance-key scoping under option (a); zero under (b) | Cap gate mirroring `hasInstanceRole(CAP.BACKUP_MANAGE)`; never expose paths/credentials/archive bytes; checksum takes runId, reads sidecar only | Zero unless operator key-creation UI added |
| 8 | Governance read-only | YES — existing GET routes behind `isInstanceAdmin` + `SUPER_ACCESS` | Same as 7 | SAME `SUPER_ACCESS` sentinel — MCP must not become a `SUPER_ACCESS=false` bypass | Zero |
| 9 | Outbound push | PARTIAL — streamable-HTTP spoken, but no `resources` capability, GET 405, in-memory sessions with no SSE writer | MEDIUM — GET/SSE per session, resources methods, change emitter, session-registry `res` handle | Session↔key binding already enforced; SSE must not bypass auth; rate-limit per key applies | ZERO |

## Resolved architecture recommendation (items 7+8)

**Working assumption: option (b) — capability inheritance onto the key owner.** Keep `psk_live_` keys unchanged; in `authenticate` (mcp.js), after resolving the user, load `instance_roles` (same query the REST side runs) and expose `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}`. Tools 7/8 gate on those caps. Rationale: byte-identical guard semantics to the REST routes, zero schema, zero UI, zero new credential class, smallest diff against WINDOWS pins. Option (a) (`psk_ops_` instance keys) stays the pre-designed upgrade path if write-shaped ops actions ever arrive — explicitly out of scope.

**Hard constraint (anti-requirement):** under (b), `SUPER_ACCESS=false` composition must mirror `server.js:189-199` exactly — an admin keeps their powers but governance access is refused. If MCP's composition differs in any way, MCP becomes an accidental bypass of the owner's hardening switch. Governance reads additionally refuse unless `SUPER_ACCESS` is truthy at boot.

## Open questions (keep open for phase discuss)

1. **`run_view` blob semantics (item 2):** return the UI-shaped `viewOf()` blob verbatim (cheap, honest) or interpret common view keys server-side (scope creep)? Recommended starting position: blob-verbatim + a `describe` of supported keys.
2. **Prefs read-only (item 5):** `get_prefs` is clean, but any write-shaped tool needs a per-user prefs owner that does not exist today — confirm read-only (or defer) at phase discuss.

## Suggested phase split (4 phases, research ordering)

1. **Phase 1 — Tier A doc-surface tools (items 1, 2, 4, 5-read).** Zero schema, zero protocol change, all data owners present. Biggest tool-count win per unit of risk; establishes per-user scoping patterns reused later. No pin moves if verbs are reused.
2. **Phase 2 — Rich hybrid search (item 6).** Standalone, depends on nothing from Phase 1; isolated because the visibility-parity matrix (private projects × FTS hits) is the only real hazard.
3. **Phase 3 — Ops read-only surface (items 7+8) behind option (b).** Landed after 1–2 so the `authenticate` caps change is reviewed against a stable, larger tool surface. Adds `SUPER_ACCESS` composition + audit discipline. No schema, no UI.
4. **Phase 4 — Outbound push (item 9).** Last by dependency: it advertises new capabilities, opens the GET channel, and emits from `writeDoc`/`updateDoc` — the highest-blast-radius change, best done once the tool surface it notifies about is complete. Phases 1→3 are request/response-only; 4 is the only transport-touching phase, quarantining regression risk at milestone end.

**Dependency argument:** Tier A first because it is schema-free and builds the registry/scoping patterns; rich search next because it is independent; ops reads third so the guard change lands on a stable surface; push last because everything before it is protocol-neutral.

## Test & discipline plan

- **Test hosts:** items 1–6 → `test/mcp.test.mjs` (seeded server + JSON-RPC round-trips; search reuses `test/search-fts.test.mjs` fixtures). Items 7+8 → new `test/mcp-ops.test.mjs` (or extend mcp.test.mjs) + `test/backup-routes.test.mjs` fixtures. Item 9 → `test/mcp.test.mjs` with a streaming test client (Node built-ins suffice).
- **×5-locale rule:** only items 3 and 4 can introduce UI strings or new verbs. Item 3: a Settings label editor ⇒ every string ×5 locales (`settings.apikeys.*` pattern). Item 4: new `logActivity` verbs feed the `test/activity-verbs.test.mjs` writer-scanner (mcp.js is scanned) ⇒ `act.verb.*` keys ×5 locales + `i18n-vocab.test.mjs`. **Mitigation: reuse existing verbs or emit no activity entry.** All other items: tool descriptions are English wire text, never UI strings.
- **WINDOWS pins (zero-move plan):** pinned counts (data-a 634 / data-v 95 / data-r 64, verbs 86) live in `test/i18n-scan.test.mjs` and `test/activity-verbs.test.mjs`. Zero moves is achievable if items 1/2/6/7/8/9 emit no new verbs and no new UI strings; items 3/4 are the two that move data-a/data-v/verbs — every intentional move needs a named file:line reconciliation in the phase plan, reconciled at phase time.

## Confidence & gaps

Overall: HIGH — all claims grounded in a full source read of `mcp.js`, `server.js`, `templates.js`, `store.js`, `db-adapter.mjs` and test files this session. Gaps deliberately left open: `run_view` blob interpretation strategy; prefs write owner-model; SSE session-lifecycle details (idle reaper, write-lock vs pipelined POST — un-tested territory, Phase 4 risk).

## Sources

See MCP-V2.md §Sources: `mcp.js` (full read), `src/core/templates.js`, `src/core/store.js`, `server.js` (saved_views, instance_roles, SUPER_ACCESS, audit_log, backup runs, governance), `db-adapter.mjs` (task_fts), `test/mcp.test.mjs`, `test/search-fts.test.mjs`, `test/activity-verbs.test.mjs`, `test/i18n-scan.test.mjs`, `src/locales/*`.
