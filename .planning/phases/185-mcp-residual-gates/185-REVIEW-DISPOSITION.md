---
phase: 185-mcp-residual-gates
recorded: 2026-12-15T13:35:00Z
source: 185-REVIEW.md
status: issues_found
counts:
  critical: 0
  warning: 3
  info: 2
  total: 5
open: 0
deferred: 2
---

# Phase 185 — Review Finding Disposition

One row per finding from `185-REVIEW.md` (commit `40568d68`). Default disposition: `open` — no REVIEW-FIX.md run in this phase, no prior dispositions to preserve.

| Finding | Severity | Location | Summary | Disposition |
|---------|----------|----------|---------|-------------|
| WR-01 | warning | mcp.js:2633-2642, 2678-2687, 1786 | `visibleRow` reuses `readableProjectIds`, which excludes archived projects — activity/notifications/label counts silently drop archived-project history for all principals and drop unknown/deleted project ids while keeping unknown task ids (redactDoc parity divergence) | fixed (`40f76796`, 185-REVIEW-FIX.md) |
| WR-02 | warning | server.js:9562-9566 | Count-then-insert across two awaits — TOCTOU window; concurrent `POST /api/keys` can exceed the 64-key cap | fixed (`4d1e1b02`, 185-REVIEW-FIX.md) |
| WR-03 | warning | src/actions/actions.js:2797 | `toast(tErr(res))` passes the result object instead of a code — `409 tooManyKeys` renders an empty toast; locale strings never reach the UI | fixed (`e3a9863c`, 185-REVIEW-FIX.md) |
| IN-01 | info | src/locales/*.json:1874 | `err.tooManyKeys` hardcodes "64" instead of interpolating `API_KEY_MAX_PER_USER` | deferred — `err.tooManyKeys` copy hardcodes the 64 cap; interpolating `API_KEY_MAX_PER_USER` is a locale/copy follow-up with no runtime impact |
| IN-02 | info | docs/MCP.md:1335 (+ EN/FR manuals) | Browser-route `409 tooManyKeys` placed inside the MCP endpoint error table | deferred — browser-route `409 tooManyKeys` placement in the MCP error table is a docs-layout follow-up (docs/MCP.md + EN/FR manuals) with no runtime impact |
