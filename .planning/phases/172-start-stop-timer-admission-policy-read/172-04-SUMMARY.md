---
phase: 172-start-stop-timer-admission-policy-read
plan: 04
subsystem: server-timer
tags: [timer, timer-state-read, over-cap-switch, discard-guard, abandoned-retirement, lost-race-409, gap-closure]
requires: ["172-01 timer routes (POST /api/workspaces/:slug/timer, time_timers table, partial unique index)"]
provides:
  - "GET /api/workspaces/:slug/timer — { running: timerPayload|null, abandoned: taskId[] }, scoped (workspace_id, user_id)"
  - "Over-cap switch keep/discard decision surface on start (same timerOverCap refusal as stop)"
  - "Sub-cap discard refusal (400 timerInvalidRequest, row preserved)"
  - "Abandoned-row retirement on successful start ('retired' status value — no DDL)"
  - "Lost-race null re-read → 409 timerConflict (never a 500)"
affects: ["172-06 SPA hydrate plan (wave 2 — consumes the GET)", "172-07 client plan (wave 3)"]
tech-stack:
  added: []
  patterns: ["house route skeleton beside the POST timer route; free-text status value (no DDL); keyed-throw inside db.tx → global catch"]
key-files:
  created: []
  modified:
    - server.js
    - test/time-timer.test.mjs
decisions:
  - "sameOrigin waived on the read-only timer GET — no CSRF surface (same recorded deviation as the /api/admin GET)"
  - "No member_id gate on the GET (unlike the POST): a super-access viewer reading their own workspace timer state is harmless — no entry write to attribute"
  - "'retired' is a plain free-text status value — zero DDL, zero index change, invisible to every status-shaped reader by construction"
  - "Retirement scoped to the STARTING task + this user only — a switched-away discard keeps its flag"
metrics:
  duration: ~17 min
  completed: 2026-12-11T16:23:51Z
  tasks: 3
  commits: 3
  plan_head_before: f80ba06fbfbaea61d1c23e5aa49608c8678f78a3
  plan_head_after: b594dd1c6dcfb1c921ade9dd031c05bfd1ac5037
actuals:
  tokens: 6846
  tasks: 3
  commits: 3
status: complete
---

# Phase 172 Plan 04: Timer-State Read + Over-Cap Switch Decision + Abandoned Lifecycle Summary

**One-liner:** Workspace-scoped `GET /api/workspaces/:slug/timer` ({running, abandoned}) plus four guarded timer fixes: over-cap switch keep/discard, sub-cap discard refusal, abandoned-row retirement on start, and lost-race 409 — closing CR-01/WR-03/WR-04/WR-07 from 172-VERIFICATION.md.

## What Was Built

1. **Timer-state read** (`server.js`, TIMER-ROUTE block): `GET /api/workspaces/:slug/timer` answers `{ running: timerPayload(openRow) | null, abandoned: sorted-deduped-taskIds }` from two scoped reads against `time_timers`. `running` uses `timerPayload` verbatim so the shape matches the start/stop responses the client already consumes. No email/member PII. The abandoned list is server-authoritative and shrinks via the retirement step — documented in the route comment.
2. **Over-cap switch decision** (CR-01): `timerStart(ctx, taskId, body)` now accepts `decision` — bare over-cap switch still refuses with `timerOverCap` + `decision: ['keep','discard']` + the A payload; `keep` closes A through the capped stop path (1440 max, same as timerStop's keep) then starts B; `discard` abandons A with no entry then starts B — all inside the existing single `db.tx`.
3. **Sub-cap discard guard** (WR-04): `timerStop` throws keyed `timerInvalidRequest` 400 before the claim when `decision === 'discard'` and `spanMinutes <= TIME_MAX_MINUTES` — the row stays open.
4. **Abandoned-row retirement** (D-04 lifecycle): after a successful start insert, the tx flips that task's own `status='abandoned'` rows to `'retired'` (scoped workspace+user+task). No DDL — free-text status column. A re-timed task drops out of the GET's abandoned list; a switched-away discard keeps its flag. Schema comment enumerates `'retired'`.
5. **Lost-race 409** (WR-07): the plain-start lost-race re-read's null branch throws `timerConflict` 409 instead of `timerPayload(undefined)` → 500.

**Tests:** cases (p)-(s) — read states, boot-swept abandonment client-visible (gap-2 closure proof) incl. the 1439-min boundary, cross-user isolation; (t)-(v) — switch refusal/keep/discard, sub-cap discard refusal, retirement + flag retention; (w) — source-shaped lost-race guard pin (race not deterministically reproducible live, stated in the test).

## Verification

- `node --test test/time-timer.test.mjs`: 22/22 pass
- Full suite `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`: **3619 tests / 3585 pass / 0 fail / 34 skipped, exit 0** — baseline (172-03: 3611/3577/34) +8 for the new cases, skip multiset unchanged
- `git diff --stat f80ba06..HEAD`: only `server.js` + `test/time-timer.test.mjs`
- `data-a` count in server.js: 0 (byte-stable); `TIME_ACTIONS` / client untouched

## Deviations from Plan

None — plan executed exactly as written.

## Commits

| Task | Commit | Content |
|------|--------|---------|
| 1 | a5b31355 | Timer-state GET route + cases (p)-(s) |
| 2 | 73f21e28 | Switch decision forwarding + sub-cap guard + retirement + cases (t)-(v) |
| 3 | b594dd1c | Lost-race 409 guard + source pin (w) |

## Self-Check: PASSED

- server.js, test/time-timer.test.mjs modified and committed (3 commits above HEAD~3)
- All five must-have truths pinned by tests: read surface (p)-(s), retirement lifecycle (v), switch decision (t), sub-cap refusal (u), lost-race guard (w)
- No stubs introduced; no threat-surface additions beyond the plan's threat model (T-172-12..15/26 mitigations all present and test-pinned)
