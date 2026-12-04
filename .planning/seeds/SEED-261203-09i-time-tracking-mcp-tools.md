---
id: SEED-261203-09i
status: surfaced (trigger met 2026-12-04 — Phase 143 shipped; selected as milestone v3.20)
planted: 2026-12-03
planted_during: v3.18 (post-ship; next milestone not yet defined)
trigger_when: when the time-tracking core phase (see ROADMAP, Phase 143) ships
scope: medium — one phase (MCP tools + contract tests)
---

# SEED-261203-09i: Time-tracking MCP tools

Agent-facing time tools for the MCP server: `log_time`, `task_time`,
`workspace_time_report`. This is the differentiator angle from the exploration
session (2026-12-03): no competitor in the self-hosted field has an agent
layer, so time data flowing through MCP lets an agent answer capacity questions
("how many hours did we sink into project X this month?") that no other tool
can serve.

## Why This Matters

The exploration session established Projects Studio's real competitive edge is
the MCP server (61 tools, keyed agents). Time-tracking data without agent
access leaves the strongest angle on the table; with it, capacity/insight —
the primary user goal (D1 in the exploration note) — is answerable in chat
instead of through the UI.

## When to Surface

**Trigger:** when the time-tracking core phase ships (`timeEntries` on task
docs, subtree rollup, Time page with core rollups). The tools must read the
settled data model — especially the ONE shared "effective minutes" (subtree
rollup) definition — so they consume the shared helper, never re-derive
arithmetic per-tool.

## Scope Estimate

**Medium** — one phase. New MCP tools plus their contract tests, following the
existing keyed-agent harness patterns. No new UI.

## Breadcrumbs

- `.planning/notes/time-tracking-exploration.md` — the four design decisions (D1–D4)
- `mcp.js` — MCP server, wsResourceUri/session registry patterns
- `test/mcp.test.mjs`, `test/mcp-ops.test.mjs` — contract-test precedents
- Related seed: SEED-261203-7kp (start/stop timer)

## Notes

Captured via /gsd-explore → /gsd-capture --seed one-shot (2026-12-03).
