---
phase: 134-docs-triage-wiki-content-structure
plan: 04
subsystem: docs
tags: [docs, mcp, refresh, bilingual]
requires: [134-01]
provides:
  - refreshed docs/MCP.md — documented surface now matches the v3.15 MCP v2 implementation (61 tools) in BOTH language halves, section-for-section mirrored
  - review notes for the four internal docs (below) consumed by plan 05's triage record
  - verified-current verdicts for docs/POSTGRES.md and docs/project-templates.md
affects: [134-05 (triage), 134-10 (seam-based wiki derivation of MCP.md)]
tech-stack:
  added: []
  patterns: [verify-then-edit doc refresh, mirrored FR/EN halves, seam-based derivation input]
key-files:
  created: []
  modified:
    - docs/MCP.md
    - docs/MCP-IDEAS.md
    - docs/MCP-TEMPLATE-PROMPT.md
decisions:
  - 'MCP.md documented as 61 tools (22 read / 39 write) — counted from the mcp.js TOOLS registry, not estimated'
  - 'POSTGRES.md and project-templates.md verified current against code and DEPLOY §14 — deliberately zero edits (refresh ≠ churn)'
  - 'MCP-TEMPLATE-PROMPT.md "unknown ids are refused" corrected: labels are stored, not catalog-validated (create_task schema has no catalog check)'
metrics:
  duration: ~55 min
  completed: 2026-12-01
  status: complete
status: complete
actuals:
  tokens: 64000
  tasks: 1
  commits: 1
commits: 1
plan_head_before: 5eaa530a
plan_head_after: 679051fd
---

# Phase 134 Plan 04: MCP/POSTGRES/project-templates Refresh + Internal Doc Review Summary

**One-liner:** MCP.md brought from the stale 35-command surface to the real 61-tool MCP v2 implementation, mirrored across both language halves (seam 828 → 1266); the three other canonical docs verified current with zero edits; two of four internal docs had stale facts corrected.

## What Was Built

### 1. docs/MCP.md — refreshed against mcp.js (v3.15 MCP v2 surface)

Verified every documented claim against the implementation (`mcp.js`, 3148 lines: `TOOLS` registry lines 801–2828, `PROMPTS` 742–795, auth/rate-limit/session code 260–330, 3040–3130). Findings and corrections, applied **section-for-section mirrored** in both halves:

- **Tool count was the big drift:** doc said "35 commandes / 12 outils de lecture"; the registry actually exposes **61 tools — 22 read, 39 write** (counted from the `TOOLS` object; read = no `write: true`). Header, §1 permissions line and both TOCs corrected.
- **26 tools were entirely undocumented** and are now in the manual, all with verified params/limits/return shapes from their `schema` + `run` code:
  - Context additions: `get_prefs`, `list_invites` (admin/owner gate)
  - Tasks—reading: `search_tasks_advanced` (Phase 127 D-127 pipeline: fixed order, no unfiltered fallback, rank-ordered)
  - **Teams** section: `create_team`, `update_team`, `delete_team`, `add_team_member`, `remove_team_member` (definition in doc, membership in `team_members` SQL table)
  - **Members & invitations**: `invite_member` (one-time URL, viewer-invite project gate), `update_member` (owner-tier rules, last-owner guard), `remove_member`
  - **Labels — writing**: `create_label`, `update_label` (lazy catalog materialization D-126-3, `newId` re-point T-126-04)
  - **Templates**: `list_templates`, `create_task_from_template`, `create_project_from_template` (Phase 126 instantiation builders, `<KEY>-201+` keys)
  - **Notifications — writing**: `mark_notification_read` (self-scope), `send_notification` (note-only, anti-spoof sender, in-place refresh, in-app delivery only)
  - **Saved views**: `list_views`, `run_view` (whitelisted blob, project-filter re-redaction per call)
  - **Workspace**: `update_workspace` (admin gate, slug sanitize rules)
  - **Backups & governance** (Phase 128): `get_backup_status`, `list_backup_runs`, `verify_backup_checksum` (`ok:false` as result), `list_group_mappings` / `list_governance_findings` (D-128-1 hardened gate: instance admin AND `SUPER_ACCESS`)
- **Corrected stale shapes/params on existing entries:** `list_labels` response `{id, name, color?, count}` (doc showed `{id, tasks}`); `create_task` gains `start`, `subtasks[]`, `position`; `create_project` gains `start`/`due`/`icon`/`color`/`lead`/`teams`.
- **Verified-accurate, left as-is:** error table (`mcpUnauthorized`/`mcpSessionStale`/`mcpTooManyRequests`/`mcpInvalidRequest`/`methodNotAllowed` — all confirmed in mcp.js:3051–3130 + server.js:14341), 60 req/min rate limit, mandatory 30/90/365-day expiry (`API_KEY_DAYS`, mcp.js:158), `psk_live_` + 43 chars (32 bytes base64url, mcp.js:163-164), streamable-HTTP handshake + 405-GET posture, prompts trio (args and two-step confirmations match `PROMPTS`).
- **Seam note for plan 134-10:** the FR→EN language seam moved from **line 828 to line 1266** (file now 2515 lines, FR 1–1265, EN 1266–2515). Halves remain section-for-section mirrored.

### 2. docs/POSTGRES.md — verified current, zero edits

Every claim checked against code/DEPLOY: fail-closed boot (no silent SQLite fallback), `npm run db:init` / `node server.js --db-init` (package.json:16, server.js:14608), the TLS 3-mode table (disable / require / verify-full+sslrootcert — plain `sslmode` in `DB_URL`, environment config, never code), the three Docker modes, `pg_dump` backup (server.js `--backup` is SQLite-only, as stated). **No drift vs DEPLOY §14** — plan 03's refresh already aligned them; nothing to note back to plan 03's record.

### 3. docs/project-templates.md — verified current, zero edits

§import format description checked line-by-line against `src/core/template-md.js` (the parser's own header cites this doc's §import): front-matter keys (kind/name/icon/color/priority, defaults layers/lowercase), `+Nd`/`-Nd`/`Nd` offsets (D-08: missing offset = no date), 2–4-level nesting rules per kind (orphan `###`/`####` dropped, consecutive `####` siblings), indented note lines. Feature statements verified: `TEMPLATES` catalog ids in `modals.js:166-167`, `prefs.hideStarters` toggle (`template-ui.js:94`), import/example toolbar controls (`template-ui.js:89`), save-as actions (`templates.js`). No stale statements found.

### 4. Internal docs review (per ruling 11; one-line notes for triage)

| Doc | Verdict / action |
|---|---|
| `docs/MCP-IDEAS.md` | **Fixed:** counts 35→61; §4 (outgoing webhooks) and §6 (invites/roles) marked "implémenté depuis" — the code now has `webhook-events.js` + `DEPLOY §17` and `invite_member`/`update_member`/`remove_member`/`list_invites` tools, contradicting the doc's premise. Sections kept as historical review trace. |
| `docs/MCP-TEMPLATE-PROMPT.md` | **Fixed:** icon default `folder`→`none` (create_project stores `null`, no default); label-catalog wording corrected — the 20 ids are the built-in catalog, extendable via `create_label`, and uncatalogued ids are **stored, not refused** (create_task schema validates size only; `list_labels` puts strays in `other`). |
| `docs/notification-audit.md` | **No edits.** Dated Phase-61 audit that self-disclaims citation drift ("input, not gospel"); its rulings tables are historical records — editing them would falsify the audit trail. Line-number citations were spot-checked and remain in the right neighborhoods. |
| `docs/i18n-fr-glossary.md` | **No edits.** Terminology verified live against `src/locales/fr.json` (task.status.todo="À faire", task.priority.none="Aucune priorité", project.status.active="En cours", guest="Invité" — all match). Additive-only by its own rules; nothing broken. |

## Tasks Completed

| Task | Name | Commit |
|------|------|--------|
| 1 | Refresh MCP, POSTGRES, project-templates; review internal docs | 679051fd |

## Verification

- `node --test test/oidc-docs.test.mjs test/totp-rewrap.test.mjs test/restore-created-by.test.mjs` — **31 pass, 0 fail** (DEPLOY pins intact).
- `grep -c "^## " docs/MCP.md` → 18 — section structure intact (T-134-04 mitigation).
- Tool count cross-checked: 35 documented + 26 newly documented = 61 = `TOOLS` registry size.
- `git status` at commit time: **docs/DEPLOY.md untouched** by this plan (acceptance criterion met); STATE.md/ROADMAP.md untouched (orchestrator-owned).
- No new npm dependencies (T-134-SC).

## Deviations from Plan

**1. [Rule 3 - Blocking] MCP.md drift was larger than planned ("correct outdated entries" → 26 missing tools)**
- **Found during:** Task 1 step 1 (surface verification against `mcp.js`)
- **Issue:** the plan anticipated stale entries; verification showed 26 of 61 tools absent from the manual and the headline count off by 26. Documenting them was required to meet the must-have truth "documented surface matches the implementation".
- **Fix:** full mirrored manual additions + count/shape corrections (detail in What Was Built).
- **Files modified:** docs/MCP.md
- **Commit:** 679051fd

Otherwise the plan executed as written. POSTGRES.md and project-templates.md deliberately unmodified: verification found them current, and rewriting verified-correct prose would be churn, not refresh.

## Notes for Later Plans in This Phase

- **Plan 134-10:** derive the MCP wiki pages from the **post-refresh** file; the FR→EN seam is now **line 1266** (was 828). FR half 1–1265, EN half 1266–2515.
- **Plan 134-05 triage:** `MCP-IDEAS.md` §4/§6 now describe implemented features — the triage record should classify the doc as "partially consumed by history"; `notification-audit.md` is a frozen audit (do not treat its `proposed` statuses as open work).
- `MCP-TEMPLATE-PROMPT.md` remains a useful agent-facing artifact and matches the current tool params (checked icon/labels/dates/subtasks/position).

## Known Stubs

None — no placeholders, TODOs, or unwired content introduced.

## Threat Flags

None — no new security-relevant surface (docs-only change; T-134-04 mirroring maintained and heading check green).

## Self-Check: PASSED

- [x] docs/MCP.md refreshed, 18 `## ` sections, seam at 1266, FR/EN mirrored
- [x] docs/MCP-IDEAS.md + docs/MCP-TEMPLATE-PROMPT.md corrected; other two internal docs reviewed, notes recorded above
- [x] docs/POSTGRES.md + docs/project-templates.md verified current (zero-edit verdicts documented)
- [x] Pin tests 31/31 green; DEPLOY.md untouched
- [x] Commit 679051fd present in `git log`
- [x] STATE.md / ROADMAP.md untouched
