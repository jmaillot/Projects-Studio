---
phase: 176-v3-27-debt-closure
plan: 04
subsystem: e2e-testing
tags: [e2e, playwright, timer-bar, verification-record, debt-closure]
requires:
  - "@playwright/test ^1.65.1 main API-backed config (e2e/playwright.config.mjs)"
  - "e2e/helpers/setup.mjs fixture machinery (withAcmeDoc, acceptInvite, apiClient)"
  - "shipped timer bar (src/components/timer-bar.js, src/shell/render.js, src/main.js IN-06 boot ordering)"
provides:
  - "e2e/time-timer-flows.spec.mjs — permanently executable pin for the two former 172-02-02 human items (4 cases)"
  - "172-VERIFICATION.md closed at 29/29, behavior_unverified: 0, zero human_needed tokens under .planning/milestones/v3.27-phases/"
affects:
  - "Phase 177 evidence/re-seal reads the closed 172 record"
  - "Phase 178 gate re-freeze inherits the green e2e suite"
tech-stack:
  added: []
  patterns:
    - "in-page MutationObserver window (3.5 s) for tick discipline instead of a 90 s wait"
    - "cookie-clearing fresh sign-in per flow; API-first timer state via memberClient()"
key-files:
  created:
    - e2e/time-timer-flows.spec.mjs
  modified:
    - .planning/milestones/v3.27-phases/172-start-stop-timer-admission-policy-read/172-VERIFICATION.md
key-decisions:
  - "Tick discipline proven by mutation scope + server-derived readout equality (owner-approved D-17 amendment) — fmtMinutes renders '1m' across 1..59, so monotonicity is false on the product's own rounding"
  - "Intra-workspace return honestly asserted bar-absent with row START (owner-approved D-15 refinement); the re-mount leg is proven by the reload path (a real workspace-entry hydrate)"
  - "document.hidden pause documented as a platform limitation citing the await-access precedent — never hacked, never faked"
  - "Throwaway member account via acceptInvite (real membership, T-176-07); no helper file touched"
requirements-completed: [DEBT-03]
estimate:
  tokens: 80000
  raw_tokens: 40000
  tasks: 3
  confidence: low
actuals:
  tokens: 184000
  tasks: 3
  commits: 3
  plan_head_before: 63d09da2790f834c0ba1c18adfd405879233ed27
  plan_head_after: 2931696cc370fd4f256a040bca426df38ca99f3c
duration: ~30 min (18:27–18:58 UTC 2026-12-12, including browser install + 5 full e2e runs)
completed: 2026-12-12
status: complete
---

# Phase 176 Plan 04: Timer Human-Flow e2e Pin + 172 Record Closure Summary

**One-liner:** Four-case Playwright spec (`e2e/time-timer-flows.spec.mjs`) pins the running timer bar's live flows — deep-link F5 remount, tab-switch teardown/re-mount, visibilitychange resume, mutation-scope tick discipline — green under the standard `npm run e2e`, and `172-VERIFICATION.md` closes at 29/29 with zero residual human items.

## Coverage

| Deliverable | Verification | Human judgment |
|---|---|---|
| Flow 1: deep-link F5 remount + row STOP | `npm run e2e -- time-timer-flows` → 1 passed (Task 1, run twice), then part of 4 passed / 0 failed (Task 2, twice) | false |
| Flow 2: tab-switch keeps / other-project teardown / honest intra-workspace bound / reload remount | same runs — 4 passed / 0 failed, twice | false |
| Flow 3: visibilitychange resume from server epoch | same runs — 4 passed / 0 failed, twice | false |
| Flow 4: mutation-scope tick discipline (3.5 s window, 2..6 records, server-derived readout) | same runs — 4 passed / 0 failed, twice | false |
| 172-VERIFICATION.md closed at 29/29 | automated verify chain green (behavior_unverified: 0, items [], 2 covered_by, status passed, no PRESENT_BEHAVIOR_UNVERIFIED, 29/29 in frontmatter + body); zero human_needed tokens under v3.27-phases | false |

All verification is non-empty and all-pass; no entry requires human judgment. The one platform limitation (Playwright cannot flip `document.hidden` — only the resume path is provable in-browser) is documented verbatim in the spec header and the record's closure section, with the pause pinned at unit level (`test/time-timer-client.test.mjs`).

## Task Commits

| Task | Commit | Description |
|---|---|---|
| 1 | 680093eb | test(176-04): deep-link F5 remount flow for the running timer bar (172-02-02) |
| 2 | 78f5d25d | test(176-04): tab-switch teardown, resume path, and mutation-scope tick flows (172-02-02) |
| 3 | 2931696c | docs(176-04): close 172-VERIFICATION.md at 29/29 on the e2e pin (D-19/T-176-08) |

## Files Created / Modified

**Created:**
- `e2e/time-timer-flows.spec.mjs` — 4-case spec in the main API-backed config (no config change, no helper change)

**Modified:**
- `.planning/milestones/v3.27-phases/172-start-stop-timer-admission-policy-read/172-VERIFICATION.md` — five coordinated surfaces: frontmatter (score 29/29, behavior_unverified 0, items []), human_verification (covered_by + proof, why_human dropped), status prose → passed, truth rows 10/11 → verified with spec-flow evidence, closure section + Gaps Summary

## Deviations from Plan

**1. [Rule 1 - Bug] Strict-mode violation on the row STOP locator (Task 1)**
- **Found during:** Task 1 first e2e run
- **Issue:** `button[data-a='timerStop'][data-id=...]` matched BOTH the task-row button and the bar's own stop button (timer-bar.js renders the same data-a), so `toBeVisible()` failed on strict-mode ambiguity — the flow itself worked
- **Fix:** scoped the row assertion to `.first()` (the board row precedes the bar in DOM order), documented in a comment and in the shared `rowStop()` helper
- **Files modified:** e2e/time-timer-flows.spec.mjs
- **Commit:** 680093eb (initial) / 78f5d25d (helper consolidation)

**2. [Rule 3 - Blocker] Pinned Playwright browser absent (Task 1, planned-for)**
- The plan's precondition anticipated this: `browsers.json` pins chromium 1255, cache held 1243/1248/1259. `npx playwright install chromium` downloaded the official build; launch probe printed `CHROMIUM_OK`. No registry package added; `git status --porcelain` stayed clean apart from planned files (T-176-SC satisfied).
- **Commit:** n/a (environment step, no file change)

**Edit-tooling note (not a tree deviation):** one intermediate SUMMARY-adjacent edit to the verification record briefly duplicated an `overrides_applied` line and collapsed the human_verification block; caught and repaired within the same task before commit — the committed diff contains only the five intended surfaces.

## Issues Encountered

- Server emits `login failed` WARN unconditionally for every login attempt that passes the throttle check (server.js:8424 logs BEFORE credential verification) — investigated, confirmed as log noise on successful logins, not a flake source.
- No flakiness observed across 5 full e2e runs of the spec (two 1-passed runs for Task 1, three 4-passed runs for Task 2's verify, all deterministic). The 2..6 cadence band and two-candidate readout comparison absorbed all timing jitter.

## Threat Model Outcomes

- **T-176-07 (Spoofing):** mitigated — the browser session is a real acme member created through `acceptInvite` (signup → invite → accept); SUPER_ACCESS=false.
- **T-176-08 (Repudiation):** mitigated — zero `human_needed` tokens remain under `.planning/milestones/v3.27-phases/`; both covered_by proofs name the spec and its exact case names plus the recorded run outcome.
- **T-176-09 (DoS/test integrity):** accepted per plan — cadence band + candidate comparison; 5/5 runs green.
- **T-176-SC (Tampering):** mitigated — sole network fetch was the official Playwright chromium build for the pinned revision from its own browsers.json; no `npm install`, no package.json/lockfile change.

## Next Phase Readiness

- DEBT-03 is closed: the "no test executes the interval plus DOM" claim is retired by an executable, green, in-config spec.
- Phase 177 (records-only) can read the 172 record as sealed evidence at 29/29; the e2e suite gained one spec and one browser install, no config drift.
- No product byte moved (verified: `git diff 63d09da2..HEAD` touches only the spec and the record).

## Self-Check: PASSED

Re-run of every task's acceptance criteria and the plan-level verification (all commands executed this session, results cited above):

- [x] Spec exists; imports only `@playwright/test`, `./helpers/setup.mjs`, en catalogue — VERIFIED
- [x] Header comment states the four cases + document.hidden limitation with the await-access citation — VERIFIED
- [x] All four case names match the plan verbatim; `npm run e2e -- time-timer-flows` → 4 passed / 0 failed, run multiple times — VERIFIED
- [x] Flow 4 asserts bar-node identity, mutation scope, 2..6 cadence, server-derived readout equality — VERIFIED
- [x] Flow 2 asserts teardown + honest intra-workspace bound + reload remount — VERIFIED
- [x] No `waitForTimeout` ≥ 60 s; no `document.hidden` assignment — VERIFIED (grep clean)
- [x] `behavior_unverified: 0`, `behavior_unverified_items: []`, frontmatter + body score 29/29, 2 covered_by, `**Status:** passed`, no PRESENT_BEHAVIOR_UNVERIFIED — VERIFIED
- [x] `grep -rl human_needed .planning/milestones/v3.27-phases/` → 0 files — VERIFIED
- [x] Both files tracked (`git ls-files`); no Playwright artifact under `.planning` — VERIFIED
- [x] Commits exist: 680093eb, 78f5d25d, 2931696c — VERIFIED via `git log`

Files on disk confirmed: `e2e/time-timer-flows.spec.mjs` (420 lines), `172-VERIFICATION.md` (modified, 20+/22−). STATE.md/ROADMAP.md/REQUIREMENTS.md untouched by this executor (STATE.md's pre-existing modification belongs to the orchestrator).
