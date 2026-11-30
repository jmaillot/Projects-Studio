# Phase 128 CONTEXT — MCP Ops Read-Only Surface

**Phase:** 128 — MCP Ops Read-Only Surface (v3.15 MCP v2)
**Discussed:** 2026-11-30
**Response language:** en

## Decisions (binding)

**D-128-1 — SUPER_ACCESS composition: DELIBERATE hardening on governance, byte-mirror on backup.** This decision AMENDS the "mirror EXACTLY" clause of the anti-requirement, because the REST reality diverges from the requirement text (verified at source, 2026-11-30): under `SUPER_ACCESS=false`, REST keeps instance-level governance powers for the admin (server.js:189-199 comment; the `/api/governance/group-mappings` GET guard at :9554 is `isInstanceAdmin` alone — SUPER_ACCESS gates WORKSPACE ENTRY at :1461, not governance reads). The owner chose **hardening**: MCP governance tools (`list_governance_findings`, `list_group_mappings`) refuse unless **`isInstanceAdmin` AND `SUPER_ACCESS` truthy at boot** — stricter than REST, and this difference is a DOCUMENTED FEATURE, not a defect. The exact-mirror obligation therefore splits:
  - **Backup tools** (`list_backup_runs`, `get_backup_status`, `verify_backup_checksum`): byte-identical mirror of `hasInstanceRole(user.id, CAP.BACKUP_MANAGE)` (server.js:6477, D-12 short-circuit + D-11 map via roles.js) — any composition difference here IS a defect.
  - **Governance tools**: `isInstanceAdmin` AND `SUPER_ACCESS` (the hardened composition the fixture matrix SC-2/SC-4 already pins). Under `SUPER_ACCESS=false`: an admin keeps workspace powers (MCP surface unchanged — keys are already workspace-scoped so there is no workspace-entry concept to mirror) and governance reads are REFUSED in MCP even though REST would allow them.
  - `ctx.caps = {BACKUP_MANAGE, RESTORE_USE, isInstanceAdmin, SUPER_ACCESS}` loads in `authenticate` per call (the exact `server.js:6470` query shape for instance_roles; D-14: DIRECT, no caching — a revocation applies on the very next tool call).

**D-128-2 — `list_governance_findings` = derived projection of the group-mappings rows.** No findings route exists in REST; the tool is a read-only projection computed from the SAME rows the group-mappings GET selects (server.js:9556-9569), flagging: dangling mapping (ws nonexistent or archived via `ws_exists`/`ws_archived`), orphaned mapping (`live_members = 0`), and kind/team_id inconsistency rows. One guard, one source of truth, zero new data. The tool returns the findings list (each with its underlying row fields) — it does NOT duplicate the full mapping dump (that is `list_group_mappings`'s job).

**D-128-3 — Response shapes: mirror REST data scope, D-19 strict for backup.** `list_group_mappings` returns ALL mappings with workspace names/slugs (cross-workspace instance data — legitimate: the admin already sees exactly this via REST; the hardening concerns the SUPER_ACCESS gate, not data scope). Backup tools carry the frozen D-19 payload fields ONLY (filename, whole-archive sha256, stage, scope, startedAt) + run history cap 50 like REST — **never** filesystem paths, destination credentials, or archive bytes; `verify_backup_checksum` takes a runId and reads the sha256 sidecar only. Caps: mappings/findings limit 200, runs 50 (REST parity).

**D-128-4 — Test host, key scope, audit discipline.** New `test/mcp-ops.test.mjs` (dedicated fixtures: instance_roles grants/revocations, SUPER_ACCESS env matrix, backup_runs rows + sidecar). Instance caps are **orthogonal to key scope**: both `read`- and `write`-scope keys reach the ops reads (caps come from the USER's instance_roles, exactly as REST — the credential is a bearer for the user). Every ops tool call lands an `audit_log` row under the existing MCP discipline — reads included, REFUSALS included (actor = key owner, target = the queried resource) — SC-5 proven by an audit-row assertion per tool, refusal cases included.

## Anti-goals (stated up front)

- NO operator write actions, NO instance restore, NO `psk_ops_` instance keys — option (a) is a pre-designed upgrade path only.
- NO filesystem paths, NO destination credentials, NO archive bytes in any response (D-19 frozen payload only).
- NO new schema, NO new key type, NO migration file — `psk_live_` keys authenticate unchanged (OPS-01).
- NO governance write surface, NO workspace-entry semantics (there is nothing to mirror — keys are workspace-scoped by construction).
- NO caching of `ctx.caps` between calls (D-14 discipline — revocation latency = one call).

## Inputs for downstream

- **Researcher:** the exact `authenticate` insertion point (mcp.js:130-136 — after user resolution, before ctx build), the `server.js:6470` instance_roles query to replicate, `capabilitiesFor`/CAP constants in roles.js, the D-19 frozen payload contract (`/api/backup/runs/current` server.js:10956-10988 + history :10996-11030), the checksum sidecar mechanics (server.js:422, test/backup-checksum.test.mjs), the group-mappings GET row shape (:9556-9569) including `ws_exists`/`ws_archived`/`live_members`, the audit_log write path (mcp.js:184-193), and how SUPER_ACCESS reaches mcp.js (it is a server.js const — confirm import/export or re-read pattern under the mcp.js↔server.js no-import wall).
- **Planner:** 5 tool entries (list_backup_runs, get_backup_status, verify_backup_checksum, list_governance_findings, list_group_mappings), the ctx.caps shape, the hardened governance gate, the findings projection spec, audit-per-call fixtures, and the fixture matrix from ROADMAP SC-2/SC-4: {admin, member, non-admin} × {SUPER_ACCESS true, false} + the boot-flag kill-switch fixture + the backup mirror matrix. Note the tools/list assertion +5 names (same-commit discipline from 126/127).
- **Open for plan-phase verification loop:** none — all gray areas decided.

## Deferred Ideas

- Option (a) `psk_ops_` instance keys: pre-designed upgrade path for a future milestone if write-shaped ops actions ever reach MCP.
