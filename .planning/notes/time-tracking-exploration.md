---
title: Time tracking exploration
date: 2026-12-03
context: /gsd-explore session following the competitor comparison (OpenProject, Plane, Kaneo, Vikunja, Taiga, PLANKA, WeKan, Kanboard, Huly). Time tracking is the only near-universal competitor feature Projects Studio lacks; everything else checked (deps, recurrence, saved views, SSO) is already covered or niche.
---

# Time tracking exploration — decisions

Four design decisions settled in the session, each with rationale:

## D1 — Primary user: capacity/insight-driven

The feature optimizes for **team leads answering "where did capacity go?"**, not for billing
(agency/invoicing) and not for solo self-tracking. Consequence: the **rollup surface is the
product**; entry mechanics only need to be low-friction enough that people actually log.

## D2 — Logging model: per-task minutes, no timer (phase 1)

Members log minutes against tasks as they work — quick presets (15m/30m/1h) + custom amount,
plus an optional date and note. A start/stop timer is deliberately deferred (seeded separately):
timers get abandoned running and need pause/merge UX that phase 1 should not carry.

## D3 — Reporting scope: core rollups

Entries list + per-project / per-member rollups + date filter + xlsx export
(`@office-kit/xlsx` is already a dependency). No dashboard widgets in phase 1; MCP tools are
deferred to their own seed so the UI slice stays coherent.

## D4 — Data model: subtree rollup (the risky-but-right call)

Time is loggable on subtasks as well as top-level tasks; **parent totals include the subtree**.
This matches how leads actually ask ("how long did this feature take" = the whole tree), but it
puts double-count discipline at the center:

- Rollups must sum **leaves** (or per-node own-minutes + subtree-minutes as two explicit
  figures), never parent+children naively.
- The table-view Time column, the Time page rollups, and any future MCP output must share ONE
  definition of "effective minutes" — single shared helper, not per-surface arithmetic.
- The subtasks pattern (embedded array on the task doc, normalize-in-place, no migration) is the
  storage precedent to follow: `timeEntries: [{ id, memberId, minutes, date, note }]` on both
  task and subtask docs.

## Verified codebase anchors

- Subtasks embedded on the task document: `server.js` `normalizeTaskAssignees` recurses
  `t.subtasks` (server.js:1641) — same shape works for time entries.
- Timeline already draws dependency arrows (src/views/timeline.js:133–179); table has a deps
  column precedent for adding a Time column (src/views/table.js:21).
- Recurrence precedent for "field + vocabulary + i18n keys" pattern: RECUR in
  src/overlays/popovers.js:37.
- Known caveat from exploration: recurrence spawns client-side on completion — same class of
  server-side gap must NOT be replicated for time logging; entries are written through the
  server API, never client-only state.

## Competitive context (from the web comparison, 2026-12-03)

Time tracking is near-universal across the self-hosted field; Vikunja gates it behind a paid Pro
tier, which signals demand without universality. For PS's positioning (multi-workspace, roles,
SSO = team/org tool), it is the feature that answers "can I run my business on this?". The
differentiator angle: no competitor has an MCP/agent layer, so time data flowing through the
MCP server (seeded, post-core) would let agents answer capacity questions directly — unmatched
in the field.
