---
phase: "185"
slug: "mcp-residual-gates"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-15"
---

# Phase 185 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| MCP bearer key → `/mcp` request funnel | Archived workspace must freeze every MCP verb even though the key itself stays live | workspace archived state / member credentials |
| MCP caller → stored workspace doc projections | Aggregate read tools project raw-doc arrays; caller-controlled visibility decides disclosure | activity/notification/label rows (hidden-private project content) |
| authenticate select → session registry ctx | Per-request workspace row is retained for the session lifetime | workspace document |
| MCP caller → session registry | Repeated initialize inserts registry entries living up to the 30-min idle sweep | memory / session state |
| Browser user → POST /api/keys | Members mint API keys; unbounded active keys grow the auth surface | api_keys table |
| Server error code → client i18n catalogue | New `tooManyKeys` literal resolved via `tErr` → `err.<code>` | locale catalogues |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-185-01 | Tampering / Information Disclosure | mcp.js `authenticate()` archived workspace | high | mitigate | 403 `mcpWorkspaceArchived` gate after the 401 existence/membership refusal (`mcp.js:374`), in the auth-first funnel covering initialize, tools/call, GET SSE, DELETE; unarchive re-reads per request and restores the same key (test Red-MED-01, 4 paths) | closed |
| T-185-02 | Information Disclosure | `list_activity` / `list_notifications` / `list_labels` raw-doc projections | high | mitigate | Two-term `visibleRow` predicate (`readableProjectIds` + task→project map, `mcp.js:2635-2691`) applied BEFORE the limit slice; `list_labels` iterates `visibleTasks` (`mcp.js:1786`); member parity cells Red-MED-02a–d green | closed |
| T-185-03 | Information Disclosure | archived vs missing-membership refusal oracle | medium | mitigate | 401 `API key no longer valid` strictly before the 403 archived check (REST order); identical 403 body for every archived member key | closed |
| T-185-04 | Information Disclosure | workspace document retained in `ctx.ws` per session | medium | mitigate | Column-limited select `id, slug, name, color, archived from workspaces where id = ?` (`mcp.js:365`); doc never loaded into `ctx.ws`; static source pin cell green | closed |
| T-185-05 | Denial of Service | `dispatch` initialize session registry growth | high | mitigate | `MAX_SESSIONS_PER_KEY = 32` (`mcp.js:178`) counted by `e.ctx.key.id`; refusal HTTP 429 JSON-RPC -32000, no session header (`mcp.js:3505`); DELETE/sweep/scope-drop free slots (test Red-MED-03a) | closed |
| T-185-06 | Denial of Service / Elevation | `POST /api/keys` unbounded active keys per user | medium | mitigate | `API_KEY_MAX_PER_USER = 64` exported (`mcp.js:187`); live-key count after membership check; 409 `tooManyKeys` (`server.js:9563`); revoke frees a slot (test Red-MED-03b) | closed |
| T-185-07 | Information Disclosure / spoofing of limitation semantics | session-cap 429 body shape vs rate-limit 429 | low | mitigate | JSON-RPC error body (-32000) and no `mcp-session-id` header on refusal, pinned by Red-MED-03a; documented distinctly in docs/MCP.md §6 | closed |
| T-185-08 | Tampering (i18n contract) | new `tooManyKeys` server code missing from a locale catalogue | medium | mitigate | `err.tooManyKeys` in all five catalogues same-commit; statically enforced by test/error-codes.test.mjs + test/i18n-core-features.test.mjs (84/84 green) | closed |
| T-185-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new dependencies this phase; Node built-ins only (milestone standing constraint) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-185-01 | T-185-06 | Count-then-insert TOCTOU window on the per-user key cap (review finding WR-02): concurrent `POST /api/keys` can transiently exceed 64; bound is a resource-hygiene cap, not a security isolation boundary; keyed throttle already limits mint rate. Tracked open in 185-REVIEW-DISPOSITION.md | user (via review disposition) | 2026-12-15 |
| AR-185-02 | T-185-01 | Archived re-check is request-time only (no writeDoc tx re-check) — REST parity; TOCTOU window accepted per plan Open Question 3 | executor (plan-resolved) | 2026-12-15 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-15 | 9 | 9 | 0 | gsd-secure-phase (L1 grep verification, ASVS L1 short-circuit — register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-15
