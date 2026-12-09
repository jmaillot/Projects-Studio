---
phase: 166-hardening-carried-debt
plan: 01
subsystem: server-security
tags: [hardening, timing-safe, constant-time, definite-assignment, hard-03, hard-02]
requires: [Phase 159 review IN-01/IN-02 findings]
provides: [passTokenOk shared timing-safe helper (pass-token.mjs), 5 hardened pass routes, claimsEligible total-expression]
affects: []
tech-stack:
  added: []
  patterns: [sha256+timingSafeEqual fixed-digest compare, total-expression definite assignment (IIFE claim closure)]
key-files:
  created: [pass-token.mjs, test/pass-token.test.mjs]
  modified: [server.js]
decisions:
  - passTokenOk lives in its own root module (pass-token.mjs) because server.js boots a real server on import — the Wave-0 unit test imports the module directly (Rule 3 deviation, matches existing root-module pattern db-adapter.mjs/search-terms.mjs)
  - unset-env existence prechecks stay at call sites, outside the helper (not secret-dependent; keeps production timing channel closed)
  - claimsEligible restructured as awaited IIFE returning on all paths; catch returns false explicitly, no bare `= false` default (D-03)
metrics:
  duration: 12 min
  completed: 2026-12-09
status: complete
commits: 3
plan_head_before: d8850e921dd5a6bf08c5bc628daee4eab03dfa9d
plan_head_after: e7e71a9a47fa942f2f88f57f07d8e633b797e0ba
actuals:
  tokens: 52000
  tasks: 3
  commits: 3
---

# Phase 166 Plan 01: Hardening & Carried Debt (server seams) Summary

**One-liner:** All 5 internal pass-route token compares now flow through one shared SHA-256 + timingSafeEqual helper (`passTokenOk`), and `claimsEligible` is a total-expression definite assignment — zero behavior change, existing suites green.

## What Was Done

### Task 1 — passTokenOk helper + reminder-pass tracer slice (tracer, TDD)
- **RED first:** `test/pass-token.test.mjs` created importing `../pass-token.mjs` — failed as required (module did not exist; fail-first evidence captured).
- **GREEN:** `pass-token.mjs` created — SHA-256 both sides (`String(x ?? '')` coercion), `crypto.timingSafeEqual` on fixed 32-byte digests; no secret-dependent prechecks, no length compare. Follows the oidc-clock precedent (server.js CR-fix 132 M-01).
- reminder-pass guard rewired to `!process.env.REMINDER_TEST_TOKEN || !passTokenOk(...)` — unset→404 precheck stays first and outside the helper.
- **Tracer gate:** verify re-run end-to-end (unit + due-reminders suites) — 28/28 green, lint clean on touched files. Expanding.

### Task 2 — remaining 4 pass routes
- webhook-pass (`x-webhook-token`), email-pass (`x-email-token`), backup-scheduler-pass + backup-rotation-pass (`x-backup-token`, one env var) all route through `passTokenOk`. Helper call count: 5.
- restore-probe and all oidc gates untouched (D-05). No package installs.

### Task 3 — claimsEligible restructure (HARD-02, D-03)
- `settleRestoreRunTerminal`: `let claimsEligible` + partial try/catch replaced by `const claimsEligible = await (async () => { try { return await db.tx(...) } catch (err) { logWarn(...); await db.run(terminalSql, terminalParams).catch(() => {}); return false; } })();`
- Catch preserves the 156-03 logWarn + best-effort terminal re-land verbatim; no bare `= false` initializer; post-commit kick still fires only on the eligible committed outcome. Behavior byte-identical (restore-overwrite + email-outbox suites: 54/54).

## Verification

- `node --test test/pass-token.test.mjs test/due-reminders.test.mjs` — 28/28 pass
- webhook/email/backup route suites — 51/51 pass
- `node --test test/restore-overwrite.test.mjs test/email-outbox.test.mjs` — 54/54 pass
- Full `npm test`: **3418 tests / 3384 pass / 0 fail / 34 skipped** — pass count above the frozen baseline (3351 pass / 0 fail, STATE.md frozen reference); fail count 0. Skipped delta +1 vs baseline is environmental (no skips added by this change; skipped tests fluctuate with optional-backend availability).
- `npm run lint`: 0 problems in all touched files (server.js, pass-token.mjs, test/pass-token.test.mjs). 118 pre-existing errors exist solely under `.planning/**/diagnostics/` — out of scope (scope boundary), recorded in deferred-items.
- `npx prettier --check server.js test/pass-token.test.mjs` — clean (read-only check used; no live reformat).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Helper placed in new root module `pass-token.mjs` instead of server.js**
- **Found during:** Task 1
- **Issue:** The plan's Wave-0 unit test requires importing `passTokenOk`, but server.js runs `main()` at import time (boots DB + HTTP listener) — it cannot be imported by a test.
- **Fix:** Helper created as `pass-token.mjs` (plain Node ESM, zero dependencies), imported by server.js and the test. Matches the existing root-module pattern (`db-adapter.mjs`, `search-terms.mjs`). The plan's `files_modified` list did not include the new module; behavior and API are exactly as specified.
- **Files:** pass-token.mjs (new), server.js (import line)
- **Commit:** e681ec0c

No other deviations. Plan executed as written otherwise.

## Deferred Issues

- Pre-existing `npm run lint` failure (118 errors) in `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs` — unrelated to this plan, not fixed (scope boundary).

## Known Stubs

None.

## Threat Flags

None — implemented surface matches the plan's threat model exactly (T-166-01 mitigated: fixed-size digest compare, no secret-dependent prechecks; T-166-02 mitigated: total-expression assignment; T-166-SC: zero package installs).

## Self-Check: PASSED

- pass-token.mjs, test/pass-token.test.mjs exist — FOUND
- Commits e681ec0c, a32fa6c4, e7e71a9a present on HEAD — FOUND (git rev-list d8850e92..HEAD = 3)
