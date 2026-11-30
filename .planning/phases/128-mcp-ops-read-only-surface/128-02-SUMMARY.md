---
phase: 128-mcp-ops-read-only-surface
plan: 02
subsystem: mcp
tags: [mcp, governance, group-mappings, super-access, audit, d128]
requires: [ctx.caps per-call channel (plan 01), tool.auditTarget dispatch threading (plan 01), group_mappings table (server.js:799), memberships.provenance, workspaces.doc data.teams]
provides: [list_group_mappings, list_governance_findings, governanceMappingRows one-query loader, docTeamNames hand mirror, requireGovernanceCaps hardened gate]
affects: [tools/list registry (61 names), verifier phase-close (SC-2/SC-4/SC-5 complete)]
tech-stack:
  added: []
  patterns: [deliberate REST divergence as documented feature (D-128-1), derived-projection findings (one query, JS projection), 5-line constant hand-mirror discipline (docTeamNames), auditTarget per-tool resource threading]
key-files:
  created: []
  modified: [mcp.js, test/mcp-ops.test.mjs, test/mcp.test.mjs]
decisions:
  - "Governance gate = isInstanceAdmin AND SUPER_ACCESS truthy at boot — deliberately STRICTER than REST's isInstanceAdmin-alone guard (server.js:9556); divergence documented in the tool description, gate comment and test comments (D-128-1: NEVER fix to match REST)"
  - "findings = derived projection of governanceMappingRows() — the same one query list_group_mappings uses, projection computed in JS; evidence-only finding objects, never the full dump (D-128-2/T-128-05)"
  - "docTeamNames hand-mirrored as a 5-line pure fn (server.js:4843 verbatim) — keeps the mcp.js no-import-of-server.js wall; NO json_extract (pg parity)"
  - "Audit targets for the list tools = 'mcp:<name>:all' via tool.auditTarget (no id-bearing arg exists); runId threading for verify_backup_checksum already landed in plan 01"
  - "Internal row loader returns {mappings, raw}: the REST GET projection for the wire, the raw rows (ws_archived etc.) for the findings rules — wire shape stays byte-identical to REST"
metrics:
  duration: ~35m
  completed: 2026-11-30
status: complete
actuals:
  tokens: 11000 # chars/4 over the realized diff (440 insertions / 0 deletions across mcp.js, test/mcp-ops.test.mjs, test/mcp.test.mjs)
  tasks: 2
  commits: 2
plan_head_before: 600fa4aa3d30b5e9f2ea244c94f07feee159c449
plan_head_after: 5834a65a
---

# Phase 128 Plan 02: Governance pair — hardened gate + derived findings + full fixture matrix Summary

**One-liner:** `list_group_mappings` and `list_governance_findings` shipped behind the D-128-1 hardened gate (`isInstanceAdmin` AND `SUPER_ACCESS` at boot — deliberately stricter than REST's admin-alone guard, pinned as a documented feature), the mappings query replicated VERBATIM from server.js:9559-9571 (LEFT JOIN + exact-equality provenance count, never a fuzzy match), the REST GET camelCase projection byte-mirrored including `docTeamNames` hand-mirror and dead/deadReason semantics, findings derived from the SAME rows with evidence-only objects (no second query, no dump), and the full fixture matrix — {admin, member, non-admin} × {flag true/false} across all 5 ops tools, kill-switch, boot-refuse, scope-orthogonality and per-tool audit assertions — proving MCP is not a SUPER_ACCESS bypass.

## What was built

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 3 | Governance pair — hardened gate + verbatim query + findings projection | 5c2fae7c | mcp.js, test/mcp-ops.test.mjs, test/mcp.test.mjs |
| 4 | Full fixture matrix — kill-switch, boot-refuse, scope orthogonality, per-tool audit | 5834a65a | test/mcp-ops.test.mjs |

### Task 3 — governance pair
- `list_group_mappings`: hardened gate via `requireGovernanceCaps(ctx)`; query is the verbatim replica of REST's (exact-equality `provenance = 'group:' || gm.group_guid` correlated count — never a fuzzy pattern-match); camelCase projection mirrors server.js:9573-9607 field-for-field; cap 200 (D-128-3).
- `list_governance_findings`: consumes the SAME rows (`governanceMappingRows()` — one query total, projection in JS). Rules: dangling (dead → `workspace-deleted`/`workspace-archived`), orphaned (`liveMembers === 0`), team-missing, operator-kind-with-team (defensive — dormant kind), archived-workspace-with-team. Findings carry only `id, groupGuid, workspaceId, kind, teamId, reason` + the specific evidence — asserted to contain NO dump fields.
- `docTeamNames`: 5-line pure hand mirror of server.js:4843, comment-cited; one doc parse per distinct live workspace with team_id; zero JSON-in-SQL.
- Divergence documented in the tool description, the gate comment AND the test comment block — never "fixed" to REST.
- tools/list deepEqual +2 names same-commit (59 → 61).
- Tests: hardened-gate matrix (admin+flag OK; backup_operator member refused; plain refused), row-shape fixtures (dead/archived/team-live/team-gone, exact live_members), cap-200 truncation (205 seeded → count 200), findings evidence-only shape + clean-row-absent, per-tool audit rows incl. refusals with `mcp:<name>:all` targets.

### Task 4 — full matrix
- Audit target threading: governance tools thread `mcp:<name>:all` through `tool.auditTarget` on success AND refusal; `verify_backup_checksum`'s runId threading landed in plan 01 (re-asserted); `get_backup_status` has no id-bearing arg (current-state read) — default target stands.
- Matrix flag=true: admin passes ALL 5 tools (capabilitiesFor short-circuit grants backup caps to the admin); backup_operator member passes the backup trio only; plain refused everywhere.
- Kill-switch boot (`SUPER_ACCESS='false'`): governance REFUSED for admin AND member — the SC-2 core cell (REST would allow that admin; the divergence is pinned, not fixed) — while backup tools keep working (flag gates governance ONLY, T-128-01).
- Boot-refuse fixture: `SUPER_ACCESS='yes'` → `startServer` rejects with "server did not start" (server.js:293-297 parity).
- Caps orthogonal to key scope (D-128-4): a WRITE-scope key reaches the ops reads via the USER's instance_roles; a write key without roles is still refused — the credential is a bearer.
- SC-5 per-tool: all 5 ops tools asserted to carry BOTH a success (`mcp.<name>`) and a refusal (`mcp.<name>.error`) audit row, actor = key owner.
- Revocation extension: governance caps are `is_instance_admin` + boot flag, not instance_roles — no additional revocation cell applies beyond plan 01's T-128-03 fixture (per-call recompute re-proven there and reused by the matrix cells).

## Verification (all run, all passing)

- `node --test test/mcp-ops.test.mjs` — 19/19 pass (9 from plan 01 + 10 new).
- `node --test test/mcp.test.mjs` — 56/56 pass, tools/list deepEqual at 61 names.
- `node --test test/backup-checksum.test.mjs` — 6 pass / 1 env-gated skip (REST surface untouched).
- Full suite `npm test` (--test-concurrency=2) — **2863 tests / 2831 pass / 0 fail / 32 skipped**: 0 failed, 0 new-skipped (32 unchanged); the total grew by exactly this plan's +10 mcp-ops tests.
- `prettier --check mcp.js test/mcp-ops.test.mjs` — clean.
- Grep canaries — all green on mcp.js: `list_governance_findings` ≥1, `list_group_mappings` ≥1, `isInstanceAdmin` ≥2 (7), exact `group:' || gm.group_guid` == 1, `LIKE` == 0, no `json_extract`, `docTeamNames` ≥1. Test-file canaries: `SUPER_ACCESS` ≥6, `audit_log` ≥5.
- Pin discipline verified on the plan diff (`600fa4aa..HEAD`): zero `logActivity` additions, zero src/locales/.prettierrc.json lines, zero `.skip`/`.only` additions.

## Deviations from Plan

**1. [Rule 3 - Blocking fix] Task 4 verify: `! grep -n 'logActivity' mcp.js` unsatisfiable — replaced with a plan-diff check**
- **Found during:** Task 4 verification
- **Issue:** mcp.js legitimately defines and calls `logActivity` (~30 pre-existing sites, unrelated to this plan); a bare grep can never pass. The intent — "a logActivity verb NOT ADDED anywhere in this plan's diff" — is what the fails_when actually pins.
- **Fix:** Equivalent-intent check: `git diff 600fa4aa..HEAD -- mcp.js | grep -c '^\+.*logActivity'` == 0. Also verified zero locale/prettierrc diff lines and zero `.skip`/`.only` additions the same way.
- **Files modified:** none (verification method only)
- **Commit:** n/a — recorded per the plan-01 unsatisfiable-verify precedent.

**2. [Rule 1 - Bug] Two test-fixture bugs found and fixed during Task 3 runs (not implementation bugs)**
- **Found during:** Task 3 test iteration
- **Issue:** (a) seeded group-provenance membership collided with fixture users' existing memberships (PK workspace+user) — fixed by seeding a dedicated `groupmember@test.local` user; (b) the 205 cap-truncation rows shared `created_at` with the shape fixtures, pushing them outside the 200-row slice — fixed with older explicit timestamps; (c) one wrong assertion: REST keeps `workspaceName` for an ARCHIVED workspace (`ws_exists` still 1 — server.js:9580 nulls it only for a deleted ws); the verbatim-mirror obligation wins, the test now pins that exact REST behavior.
- **Fix:** test/mcp-ops.test.mjs fixtures corrected; no product code changed.
- **Files modified:** test/mcp-ops.test.mjs
- **Commit:** 5c2fae7c

No other deviations — the hardened gate, verbatim query, projection shapes, derived findings and all matrix cells landed exactly as planned.

## Auth gates

None.

## Known Stubs

None — both tools are wired to live data via the one-query loader; no placeholders, no TODOs.

## Threat Flags

None — no surface beyond the plan's threat model: the only new network-reachable behavior is the two planned read tools on the existing /mcp boundary, gated by the D-128-1 hardened composition with the kill-switch matrix proving it.

## Self-Check: PASSED

- Files exist: mcp.js, test/mcp-ops.test.mjs, test/mcp.test.mjs — FOUND
- Commits exist: 5c2fae7c, 5834a65a — FOUND via git log (600fa4aa..5834a65a = 2 commits, measured)
- tools/list at 61 names — FOUND (deepEqual green, 56/56)
- mcp-ops suite 19/19, full suite 0 fail / 32 skip — FOUND
