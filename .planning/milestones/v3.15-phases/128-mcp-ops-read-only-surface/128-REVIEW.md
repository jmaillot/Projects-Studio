---
phase: 128-mcp-ops-read-only-surface
reviewed: 2026-11-30T12:51:27+01:00
depth: standard
files_reviewed: 4
files_reviewed_list:
  - mcp.js
  - server.js
  - test/mcp-ops.test.mjs
  - test/mcp.test.mjs
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
status: issues_found
---

# Phase 128: Code Review Report

**Reviewed:** 2026-11-30T12:51:27+01:00
**Depth:** standard
**Files Reviewed:** 4 (mcp.js, server.js, test/mcp-ops.test.mjs, test/mcp.test.mjs — docs/.planning excluded from review scope)
**Status:** issues_found

## Summary

Adversarial review of the Phase 128 MCP ops read-only surface. Every gate composition was cross-checked against the REST source anchors, every D-19 payload path traced field-by-field, and the caps/audit plumbing traced through the JSON-RPC handle. All 75 tests in `test/mcp-ops.test.mjs` + `test/mcp.test.mjs` pass locally (`node --test`, 75 pass / 0 fail); prettier is clean on all four files; the phase diff adds zero DDL, zero `.skip`/`.only`, zero locale lines, zero `logActivity` additions, and touches no `package.json`.

**Security verdict — the phase's core holds.**

- **D-128-1 gate implemented exactly as decided.** `requireGovernanceCaps` (mcp.js:410) demands `isInstanceAdmin === true && SUPER_ACCESS === true` — deliberately stricter than REST's `isInstanceAdmin`-alone guard (server.js:9556-9558), with the divergence documented in the code comment AND the tool description AND pinned by the kill-switch fixture (admin × `SUPER_ACCESS=false` → refused, backup tools unaffected). No silent alignment to REST.
- **No caps-less path to any of the 5 tools.** All 5 `run` fns check `ctx.caps` first; `ctx.caps` is recomputed per request in `handle` (mcp.js:2915-2918) before any method branch — never read from the `sessions` Map entry. The revocation fixture (`delete from instance_roles` → same session, no re-handshake → next call refused, then re-grant passes) pins the sessions-Map trap shut. `computeCaps` is a verbatim replica of REST's `userCapabilities` (server.js:6469) including the D-12 admin short-circuit — so admin/backup-gate parity holds byte-for-byte.
- **D-19 holds.** All run-row/status/checksum payloads are built field-by-field; the test's `FORBIDDEN_KEYS` list carries all nine forbidden keys and the forbidden-shape regexes cover `s3://`, `ftp`, `smb`, absolute paths; a seeded poisoned row (`error: 's3://bucket/secret ftp://user:pass@host … /var/backups/x'`) is asserted absent from the response text. `scope` is parsed server-side and only `{kind, id}` crosses. `verify_backup_checksum` runId is schema-regex'd `^[A-Za-z0-9_-]{1,64}$` (`../x` refused, pinned); the verify primitive (server.js:14304-14310) touches only `sha256AndSize` on the local file — the S3/FTP/SMB ladder is structurally unreachable from MCP.
- **Gate composition byte-parity verified at source.** status = `BACKUP_MANAGE` alone (mirror of server.js:10974's D-22 guard); history/checksum = `BACKUP_MANAGE ∥ RESTORE_USE` (mirror of :11001/:12213). `list_backup_runs`'s per-run `visible()` is a line-for-line replica of REST's fail-closed `visible()` (server.js:11052-11075) through the deps-injected `membershipOf` + the `isInstanceAdmin && SUPER_ACCESS` union (D-128-5), including drop-never-error on foreign/unparseable scopes; the archived-workspace `workspaceName` retention is pinned by the wave-2 fixture (`ws_exists=1` → name kept, only deleted ws nulls it).
- **Findings projection** is computed in JS from the SAME one-query row set (`governanceMappingRows` — the verbatim replica of the REST group-mappings query, exact-equality provenance count, no `json_extract`/LIKE), no dump duplication (pinned by the ALLOWED-keys assertion).
- **SC-5 audit discipline** holds on both paths: success and `mcpToolError` refusals both land `audit_log` rows via the existing `audit()` funnel; `auditTarget` threads the queried `runId` on both paths (pinned), and the governance list tools carry `mcp:<name>:all`.

The single warning below is a corner-case semantics gap in the checksum-verify primitive — not a security hole.

## Warnings

### WR-01: verifyChecksum returns a false mismatch signal (ok:false, no persistence) when the local archive file is missing — diverging from REST's persist-both-outcomes semantics that the deps comment claims

**File:** `server.js:14304-14310` (deps-injected `verifyChecksum`), consumed at `mcp.js:2657-2668`

**Issue:** The deps comment states the primitive persists `checksum_ok`/`checksum_checked_at` "identically to REST". It does so only for the local-file-present outcomes. When `row.filename` exists but the local file is gone (e.g., cleaned up after a remote-only mirror), the primitive short-circuits to `{ ok: false, checkedAt: null }` **without writing anything**. REST's verify route (server.js:12261-12280) treats a missing local file as a trigger for the remote ladder (or a keyed `restoreArchiveMissing` refusal) — it never reports an unverifiable run as `ok:false`. From MCP, an ops agent therefore receives `ok:false, checksumOk:false, checksumCheckedAt:null` — indistinguishable from a genuine digest mismatch at first glance, and nothing is persisted, so REST's UI badge and the MCP answer can disagree about the same run. The 128-01-PLAN Task-1 text ("persists … identically to REST") is over-claimed for this branch, and no test covers the missing-local-file case.

**Fix:** Make the unverified state honest — either (a) persist the attempt with a distinguishable state (e.g., keep `checksum_ok` untouched and return `{ ok: false, checkedAt: null, verified: false }` so the tool can answer `"could not verify — local archive missing"` instead of a bare `ok:false`), or (b) refuse keyed (`throw toolError('That backup archive is gone from both destinations')` — the same message the tool already uses for a missing `filename`), matching REST's refusal semantics. Add a fixture: seeded row with `filename` pointing at a nonexistent file → assert the response is not a bare `ok:false` mismatch result and the persisted state is documented.

## Info

### IN-01: `const superAccess` inside `list_backup_runs` shadows the deps-injected `superAccess` binding

**File:** `mcp.js:2591`

**Issue:** `const superAccess = ctx.caps.isInstanceAdmin && ctx.caps.SUPER_ACCESS;` inside the tool's `run` closure shadows the `superAccess` dep destructured at `createMcp` scope (mcp.js:180). Behavior is correct here (the local const is exactly what's wanted and mirrors REST's local), but the shadowing invites a future edit to grab the wrong binding.

**Fix:** Rename the local to `superAccessUnion` (or `callerSuperAccess`) to keep the mirror without the name collision.

### IN-02: `verify_backup_checksum` re-queries the run row that `verifyChecksum` re-queries again

**File:** `mcp.js:2655` and `server.js:14305`

**Issue:** The tool does `select id, sha256, filename from backup_runs where id = ?` for the existence/`filename` check and response fields, then the deps-injected primitive runs the identical query again inside `verifyChecksum`. Two round-trips for one verify; also `row.sha256`/`row.filename` in the tool response come from a different read than the one hashed against.

**Fix:** Have `verifyChecksum` accept the already-fetched `{ id, sha256, filename }` (or return the row it verified) so one read serves both the gate check and the response.

### IN-03: team-doc resolution uses a raw `select doc` instead of the plan's `loadDoc`

**File:** `mcp.js:368` (`governanceMappingRows`)

**Issue:** 128-02-PLAN Task-3 specifies "doc via mcp.js's own loadDoc — one parse per distinct live workspace with team_id"; the implementation does `db.get('select doc from workspaces where id = ?')` + `docTeamNames` (which performs its own defensive parse). Behavior is identical to the REST anchor (server.js:9567-9571, which also does a raw doc read), so the implementation is right and the plan text is the stale side. No action needed beyond a plan-note.

### IN-04: an archived workspace carrying a team emits three overlapping findings for one root cause

**File:** `mcp.js:2710-2716`

**Issue:** For a row with `team_id` on an archived workspace, the projection emits `dangling`, `team-missing` (because resolution is deliberately skipped for archived workspaces, so `teamMissing` is true by REST's definition), and `archived-workspace-with-team`. This is plan-conformant (D-128-2 rule iii defines all three) and the test pins the two named findings, but the `team-missing` evidence overstates: the team may well exist in the archived doc — it was never consulted. Not a correctness bug; a signal-noise consideration for consumers of the findings list.

**Fix (optional):** Restrict the `team-missing` reason to live workspaces (`!r.dead && r.teamMissing`) since `archived-workspace-with-team` already covers the archived case, or document the overlap in the tool description.

## Constraint checklist (verified on the phase diff)

| Constraint | Result |
|---|---|
| Zero deps — `package.json` untouched | ✅ no diff |
| No DDL (`instance_roles`/`backup_runs` pre-exist) | ✅ no CREATE/ALTER in diff |
| No `.skip`/`.only` added | ✅ |
| Prettier clean | ✅ `npx prettier --check` — all 4 files pass |
| No UI/locale strings | ✅ no `src/` diff |
| No `logActivity` additions in mcp.js diff | ✅ 0 added lines |
| `tools/list` at 61 | ✅ deepEqual set pinned in `test/mcp.test.mjs` (5 added) |
| Caps via `roles.js` import; no `server.js` import; no `process.env.SUPER_ACCESS` re-read in mcp.js | ✅ `import { CAP, capabilitiesFor } from './roles.js'`; flag rides deps only |
| Error style `toolError` | ✅ all refusals route through `toolError` → `mcpToolError` |
| Limits 50 (runs) / 200 (mappings) per D-128-3 | ✅ `limit 50` SQL; `slice(0, 200)` both tools |
| Test suites pass | ✅ `node --test test/mcp-ops.test.mjs test/mcp.test.mjs` → 75 pass, 0 fail |

---

_Reviewed: 2026-11-30T12:51:27+01:00_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
