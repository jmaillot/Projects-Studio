---
phase: 150-d-89-diagnosis-on-the-unchanged-storage-baseline
plan: 02
subsystem: planning-diagnostics
tags: [D-89, evidence, disposition-table, retain-and-escalate, occurrence-hunt]
requires: ["150-01 instrumentation (14561c3a, 4a58ff6b)"]
provides: ["D89-EVIDENCE.md provenance-stamped non-reproduction", "four-hypothesis disposition table", "named retained D-89 item with live evidence seam"]
affects: ["Phase 152 remedy selection (gated on this evidence)"]
tech-stack:
  added: []
  patterns: ["retain-and-escalate (D-05)", "bounded stress protocol (v3.12/v3.13/147)"]
key-files:
  created: [".planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md", ".planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md"]
  modified: []
decisions:
  - "all four hypotheses dispositioned UNRESOLVED per D-05 (no capture occurred); static file:line notes recorded per row so the next capture has named fields to check"
metrics:
  duration: "~20 min"
  completed: 2026-12-05
status: complete
estimate:
  tokens: 48000
actuals:
  tokens: 20000
  tasks: 2
  commits: 2
plan_head_before: fd73aee2
plan_head_after: 9d35e8d3
commits: 2
---

# Phase 150 Plan 02: Occurrence Hunt + Hypothesis Disposition Table Summary

Completed the FLK-02 diagnostic half: the instrumented suites ran under the D-07 protocol (natural watch → bounded stress) with an **honest non-reproduction** — no D-89 occurrence, no evidence bundle captured — so all four hypotheses are dispositioned UNRESOLVED with citations, and the red is RETAINED with a named item and owner ping. Zero fix claims anywhere.

## Task results

### Task 1 — Occurrence hunt — commit `8faaddd8` (evidence artifact)
- **Natural watch** (2026-12-05T20:27:12Z, SHA `fd73aee2`): both instrumented suites, exit 0, 32/32 — no occurrence → stress loop proceeded per D-07.
- **Round A ×10 isolated** (named 89-05 phrase-matrix selector, fresh invocation each, retries=0): exit 0 ×10. Boot B poll (predicate `snapshot_tag === 'pre_restore'`, 60s ceiling untouched) green every run.
- **Round B ×3 concurrency-2** (`--test-concurrency=2 --test-timeout=120000`, both files — the T-45 hazard class): exit 0 ×3, 32/32 each.
- Pre-flight `/tmp/projects-*` fixture cleanup every round; product+test diff gate empty at every round; budget caps honored exactly (10 + 3, stopped on budget).
- Full provenance (timestamps, SHA, commands, exit codes): `D89-EVIDENCE.md`.

### Task 2 — Disposition table + retain-and-escalate — commit `9d35e8d3`
- `deferred-items.md` carries the four-row table — **producer failed/delayed / observer error / wrong run/DB identity / WAL invisibility: each UNRESOLVED** (no capture) — grounded with static file:line citations (writer seam server.js:4292-4333, D-01 ring in the instrumented pollDb, identity chain at the D-89 site, D-03 fork signature requirements).
- Named retained item: **`D-89 pollDb timeout — evidence-instrumented, awaiting next occurrence`** — references D89-EVIDENCE.md and the bundle shape; states explicitly the red is RETAINED, not fixed.
- **OWNER PING: @jmaillot** — the next CI or local red in either restore family now self-reports its writer/reader fork evidence bundle; feed that bundle to Phase 152's remedy selection (adapter-level WAL remedy remains Phase 152's job, gated on this phase's and Phase 151's evidence).

## Verification

- D89-EVIDENCE.md exists with provenance-stamped non-reproduction; `git diff --stat -- server.js db-adapter.mjs test/` empty at the Task 1 gate.
- deferred-items.md contains all four hypothesis tokens (producer/wal/observer/identity) — verify greps passed.
- Language discipline: no fixed/resolved claims anywhere in D89-EVIDENCE.md or deferred-items.md.

## Deviations from Plan

None — plan executed exactly as written. No stubs. No threat-surface changes (both files are planning records; T-150-04 provenance satisfied, T-150-05 green-reruns-not-resolution honored).

## Self-Check: PASSED
- D89-EVIDENCE.md on commit 8faaddd8: FOUND
- deferred-items.md on commit 9d35e8d3: FOUND
- Product diff gate empty across the whole phase: VERIFIED
