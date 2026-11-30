# Phase 126 CONTEXT — MCP Doc-Surface Tools

**Phase:** 126 — MCP Doc-Surface Tools (v3.15 MCP v2)
**Discussed:** 2026-11-30
**Response language:** en

## Decisions (binding)

**D-126-1 — run_view: blob verbatim + describe.** `run_view` returns the stored `viewOf()` blob exactly as saved (no server-side interpretation, no resolved tasks) plus a `describe` object enumerating the supported view keys (project, status, assignee, labels, …). The `readableProjectIds` re-check applies to the blob's project references — out-of-visibility projects are redacted from the response, never executed. (VW-02; research open question 1 resolved to the recommendation.)

**D-126-2 — prefs: read-only, point.** `get_prefs` returns the effective preferences (DEFAULT_PREFS ∩ doc.prefs merge) for the key owner. No write-shaped prefs tool ships — there is no per-user server-side data owner (per-user overrides are client-side localStorage by Phase 57 design) and none is created. Not deferred, not a Deferred Idea: the need does not exist. (PREF-01; research open question 2 resolved.)

**D-126-3 — labels: lazy materialization on first write.** The first `create_label`/`update_label` materializes `doc.data.labels` (copy of the `MCP_LABELS` constant + delta). Reads stay dual-shape: table present → table; absent → constant fallback. No boot-time migration, no doc diff at deploy. The constant remains the export/fallback for never-written workspaces. (LBL-01/02.)

**D-126-4 — notifications: zero activity entries.** `mark_notification_read` and `send_notification` write `doc.data.notifs` WITHOUT calling `logActivity` — consistent with the existing design (client `notifyMembers` and server reminders write notifs with no activity entry; notifs are not activity). Consequence: **the `verbs 86` pin does not move and no `act.verb.*` ×5 locale keys are introduced by this phase.** The roadmap's "sanctioned movers" note for NTF is void — NTF moves nothing.

**D-126-5 — tool surface: 10 tools, verbatim names.** `list_templates`, `create_task_from_template`, `create_project_from_template`, `list_views`, `run_view`, `create_label`, `update_label`, `mark_notification_read`, `send_notification`, `get_prefs`. Argument schemas use the existing hand-rolled mini-schema (s/n/enum/arr/nullable — D-12, no zod), same shape as the current TOOLS registry entries.

**D-126-6 — labels admin-gate (confirmation).** `create_label`/`update_label` require write scope + role ≥ admin (same gate shape as `update_workspace`) — strict, per REQUIREMENTS LBL-01/02. Member-role and read-scope keys are refused. This conditions the gate tests in the plan.

## Non-goals (anti-goals stated up front)

- The workspace boundary never loosens: per-user scoping comes from the key's `user_id`; a seeded second user's views never appear for the key owner (cross-user fixture).
- `run_view` does NOT interpret or execute view blobs server-side (out of scope per REQUIREMENTS.md).
- No write-shaped prefs tool without a data owner — D-126-2 closes this: none ships.
- No boot-time migration for labels (D-126-3: lazy only).
- No new activity verbs, no WINDOWS pin moves (D-126-4 voids the NTF mover; LBL's data-a/data-v mover also voids — labels are doc-shape, not UI-scan surface; zero pin moves expected at phase close).

## Inputs for downstream

- **Researcher:** map the exact `normalizeTemplatesData` funnel contract (src/core/templates.js), the `saved_views` row shape + `viewOf()` whitelist (server.js :2395 area), `doc.data.notifs` row contract (store.js notifyMembers + server.js reminder shape — id/to/type/by/task/project/snippet/at/read/ts), the effective-prefs merge (store.js DEFAULT_PREFS + hydration), and where the 10 tools slot into the TOOLS registry + canWrite/ROLE_RANK gate pattern (mcp.js).
- **Planner:** gate matrix per tool (read = any key; write = canWrite; label write = canWrite + admin; notif mark-read = self-scope only; notif send = `to` resolves to live membership), transaction discipline (label rename re-points task labels[] in ONE transaction; template instantiation = one transaction, one activity entry reusing the existing create paths' verbs), test hosts (test/mcp.test.mjs JSON-RPC round-trips; fixtures: cross-user views, private-project leakage, cross-recipient notif, dead-user refusal, dual-shape label read).
- **Open for plan-phase verification loop:** none — all gray areas decided.

## Deferred Ideas

*(none — D-126-2 explicitly declined to defer the prefs write owner-model)*
