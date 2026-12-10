---
phase: 169-webhook-hardening-broken-windows-disposition
plan: 01
subsystem: webhooks
tags: [security, timing-safe, webhooks, regression-pins]
requires: [HARD-03 helper (pass-token.mjs, Phase 166)]
provides: [HARD-01 — timing-safe compare on the webhook /test token gate, two HARD-01 regression pins]
affects: []
tech-stack:
  added: []
  patterns: [shared timing-safe helper reuse (D-01), structural source-scan regression pin]
key-files:
  created: []
  modified:
    - server.js
    - test/webhook-routes.test.mjs
    - test/pass-token.test.mjs
decisions:
  - "Two-statement gate form (`testTokenRejected` → `tokenOk`) so the MJ-01 regex sees the precheck-first helper line; D-01 shape-match with the five precedent gates"
  - "Valid-token clock assertion deliberately omitted (30 s runWebhookDeliveryPass race); override-honoured direction pinned by the existing real-pipeline case"
metrics:
  duration: ~30 min
  completed: 2026-12-10
status: complete
actuals:
  tokens: 16000
  tasks: 2
  commits: 2
plan_head_before: 014ccd24
plan_head_after: cf2d7a49
---

# Phase 169 Plan 01: Webhook /test Token Gate Timing-Safe Swap Summary

Replaced the raw inline `===` token comparison on `POST /api/workspaces/:slug/projects/:pid/webhooks/:hookId/test` with the shared `passTokenOk` helper (SHA-256 both sides + `crypto.timingSafeEqual`), and pinned the gate with two named `HARD-01:` regression cases — zero authorization-outcome change.

## What Was Done

### Task 1 — tracer: swap the gate (a6764d75)

`server.js` `/test` route: the single inline-comparison line became the two-statement form — `const testTokenRejected = !process.env.WEBHOOK_TEST_TOKEN || !passTokenOk(req.headers['x-webhook-token'], process.env.WEBHOOK_TEST_TOKEN);` (precheck first, exactly like server.js:7250) followed by `const tokenOk = !testTokenRejected;`. The three override gates (`fetchFn` / `lookup` / `atMs`) are byte-identical to before. `grep -c 'passTokenOk(' server.js` = 6 (five precedent gates + this one).

### Task 2 — pin the gate (cf2d7a49)

- **Case A** (`test/webhook-routes.test.mjs`): wrong token and absent header both answer HTTP 200 / `ok:false` / ssrf refusal with `next_attempt_at` > 1 h away from `NOW + 60_000` — the clock override was not honoured. Private IP-literal hook URL (`https://10.0.0.1/w`) → zero DNS, zero network. Valid-token `next_attempt_at` deliberately unasserted (see Deviations note below — documented in-file).
- **Case B** (`test/pass-token.test.mjs`): exactly two `WEBHOOK_TEST_TOKEN` lines call `passTokenOk` (webhook-pass entry guard + /test second layer), each with the precheck-first regex. Red-before/green-after discriminator.

## Verification

- Task 1: `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs` → 21 pass / 0 fail; 6 helper call sites.
- Task 2: TAP count `ok N - HARD-01: ` = exactly 2; no `not ok` lines; 23 pass / 0 fail in the two suites.
- Per-wave: `npm test` (full suite) → **3576 tests, 3542 pass, 0 fail, 34 skipped** (pre-existing skips), 18 suites, ~9.4 min.

## Test-Count Delta (baseline gate)

| File | Before | After |
|------|--------|-------|
| test/webhook-routes.test.mjs | 13 | 14 |
| test/pass-token.test.mjs | 10 | 11 |

**Net: +2 cases.** Phase 170 (QUAL-01) must re-freeze the baseline at 3576 tests (3542 passing, 34 skipped) — the previous baseline was 3574/3540.

> **[Annotation, 2026-12-10 — review finding IN-06, corrected without rewriting the original]:** the per-file cells above are off by one — measured values are `grep -c '^test('` → `12 → 13` (test/webhook-routes.test.mjs) and `9 → 10` (test/pass-token.test.mjs). The run total `13 + 10 = 23` and the net `+2` are unchanged, so the 3576/3542/34 baseline re-freeze is unaffected.

## Deviations from Plan

None — plan executed exactly as written. (The valid-token clock assertion omission is *in-plan*, documented as an in-file comment per the plan's explicit instruction; not a deviation.)

## Notes

- **No release-tag bump made by this plan** — per AGENTS.md, release tagging is a ship-time step with an owner-chosen bump class; this plan only hardens a gate and adds tests.
- Threat model: T-169-01 (timing side channel) and T-169-02 (unset-env empty-vs-empty) both mitigated and pinned by the two HARD-01 cases; T-169-03 (test integrity, no network) honoured via the private IP literal; T-169-SC not applicable (no dependency installs).
- No stubs, no skipped tests, no unmet verifies introduced by this plan.

## Self-Check: PASSED

- server.js, test/webhook-routes.test.mjs, test/pass-token.test.mjs modified — FOUND on disk and in commits a6764d75 / cf2d7a49.
- Commits verified via `git log`: `a6764d75 fix(169-1)`, `cf2d7a49 test(169-1)`.
- Success criteria checklist: all five boxes satisfied (verified by the task commands above).
