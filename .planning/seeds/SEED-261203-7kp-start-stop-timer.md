---
id: SEED-261203-7kp
status: dormant
planted: 2026-12-03
planted_during: v3.18 (post-ship; next milestone not yet defined)
trigger_when: when logged data shows preset-based logging is underused (compliance gap) or timer demand appears
scope: medium — one phase (timer UX + server-side ticking state)
audit_acknowledged:
  milestone: v3.21
  at: 2026-12-05
  status: dormant
---

# SEED-261203-7kp: Start/stop timer for time logging

A start/stop timer on tasks as the lowest-friction alternative to manual
per-task minute presets. Deferred from the time-tracking core (D2 in the
exploration note, 2026-12-03): timers get abandoned running and need
pause/merge UX that phase 1 should not carry.

## Why This Matters

Per-task minute logging (the phase-1 model) relies on habit; its failure mode
is compliance — people forget to log. A timer removes the recall step. But it
introduces real UX weight: abandoned running timers, entries from a crashed
tab, merging timer spans into the entry model. It only earns its cost once
real usage shows presets are not enough.

## When to Surface

**Trigger:** when the time-tracking core has been in use long enough to judge
compliance — logged-entry volume clearly below expectation, or explicit demand
for timers. Do NOT surface before the core phase ships.

## Scope Estimate

**Medium** — one phase: client ticking state, "running" indicator on board/card
surfaces, abandon/merge handling, entries written through the server API (the
same server-side-write rule as all time entries — no client-only state, per
the recurrence lesson in the exploration note).

## Breadcrumbs

- `.planning/notes/time-tracking-exploration.md` — D2 (logging model decision)
- `src/actions/actions.js` — client-side action patterns (and the recurrence
  client-side-spawn caveat to avoid repeating)
- Related seed: SEED-261203-09i (time-tracking MCP tools)

## Notes

Captured via /gsd-explore → /gsd-capture --seed one-shot (2026-12-03).

**2026-12-05 (milestone v3.21 close):** dormancy reviewed at close-out. The
trigger remains unmet by design — the time-tracking core (Phase 143) and MCP
tools (Phase 144, v3.20) shipped 2026-12-04, so no meaningful logged-usage
evidence can exist yet. Deliberately kept dormant with unchanged trigger;
re-evaluate only once real usage data exists (weeks, not days). The seed will
be audit-acknowledged at each milestone close while its trigger stays unmet.
