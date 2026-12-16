---
phase: 188-push-email-hygiene
plan: 01
subsystem: push-email-fanout
tags: [security, push, med-07, med-08, low-05, low-06, low-07, ssrf, rate-limit]
requires: [PUSH_SINK_MODULE seam, ssrfOk (webhook-ssrf.js), tooMany throttle, PUSH_TEST_DNS_MAP seam]
provides: [push /test budget (10/15min per user), 8-device per-(ws,user) cap with 409 pushDeviceLimit, 10s send deadline on every push send, detached doc-PUT push fan-out, uniform /test 200 + last_seen_at dropped from GET, resolved-IP screening at POST + /test, MED-08 spoof pin tests (push title + email ctx.by)]
affects: [server.js push routes, sendPushFor, doc-PUT post-commit block, src/core/push.js, src/actions/actions.js, 5 locale catalogues, test/push-server.test.mjs sink module]
tech-stack:
  added: []
  patterns: [budget-per-guarded-resource (tooMany), post-commit fire-and-forget with .catch(logWarn), ssrfOk reuse with injectable fake-DNS lookup, explicit-cap-no-eviction refusal]
key-files:
  created:
    - test/push-email-hygiene.test.mjs
  modified:
    - server.js
    - src/core/push.js
    - src/actions/actions.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/es.json
    - src/locales/de.json
    - src/locales/nl.json
    - test/push-server.test.mjs
    - test/helpers/server.mjs
key-decisions:
  - "PUSH_TEST_DNS_MAP map values are ARRAYS (webhookTestLookup contract); read at call time in resolveEndpointSafe, never consulted when unset (production real DNS), malformed JSON degrades to real DNS"
  - "Screening order at registration POST: validation 400 → resolveEndpointSafe 400 → foreign 409 → device cap 409 → insert; /test budget sits between the PUSH.enabled gate and readJson so refused calls consume the budget"
  - "Cap check only when !existing — a re-POST at the cap replaces its own row (created_at preserved), no eviction path exists"
  - "D-04 detach flipped the existing push-server fan-out tests from synchronous reads to polling (waitForSends + sweep polling + existsSync guard) — the tests now observe a fire-and-forget pass"
requirements-completed: [MED-07, MED-08, LOW-05, LOW-06, LOW-07]
duration: 10 min
completed: 2026-12-16T10:28:10Z
status: complete
commits: 3
plan_head_before: 9dace55e467323775cf562191e61c56b9555bcd6
plan_head_after: 7d08a2105d82f55f2a13722ab915e8c8e8f7b0ff
actuals:
  tokens: 12000   # chars/4 over the realized diff (507 changed lines ≈ 48k chars)
  tasks: 3
  commits: 3
estimate:
  tokens: 80000
  tasks: 3
---

# Phase 188 Plan 01: Push surface hygiene (MED-07/MED-08/LOW-05/LOW-06/LOW-07) Summary

**One-liner:** Push test route budgeted 10/15min per user, 8-device per-workspace cap with explicit 409 `pushDeviceLimit`, a 10 s transport deadline on every push send, detached doc-PUT fan-out, uniform `/test` 200 with `last_seen_at` dropped, and `ssrfOk` resolved-IP screening at the member-supplied routes — each behavior pinned by a red-first regression cell.

## Accomplishments

- **D-01 (MED-07):** `/api/me/push-subscriptions/test` budgeted via `tooMany('pushtest|'+user.id, 10, 15*60*1000)` — the 11th call within 15 minutes returns 429 `tooManyAttempts`; refused calls consume the budget (budget gate sits before `readJson`).
- **D-03 (MED-07):** registration POST counts the caller's rows per (workspace, user); the 9th distinct endpoint is refused 409 `pushDeviceLimit` with no eviction and no row write; a re-POST of an existing endpoint at the cap still replaces (200). Client maps the code to `deviceLimit` and toasts `err.pushDeviceLimit` (all 5 catalogues).
- **D-02/D-13 (MED-07/LOW-06):** every `sendPushFor` send passes `{ timeout: 10_000 }` as the web-push third argument — a `#hang` sink endpoint no longer holds the `/test` response beyond the deadline; the sink captured `timeout === 10000`.
- **D-04 (LOW-06):** the doc-PUT push fan-out is post-commit fire-and-forget `sendPushFor(row, next, newNotifs).catch(err => logWarn(\`push post-commit fan-out: ...\`))` — a `#delay4000` sink no longer delays the PUT (< 1.5 s measured) and the send is still recorded afterwards.
- **D-05/D-06 (MED-08):** two pin tests assert a forged client `by` renders the authenticated actor in the push payload title AND the email outbox `ctx.by`; green pre-fix by design (no production change).
- **D-07 (LOW-05):** `/test` answers uniform `200 {ok:true}` for unknown and other-member endpoints with zero sends (row-lookup 404 removed); GET subscription projection drops `last_seen_at`; the non-member workspace 404 is kept.
- **D-08/D-09 (LOW-07):** `resolveEndpointSafe` (new, next to `pushEndpointOk`) resolves the endpoint hostname through `ssrfOk` with the test-only `PUSH_TEST_DNS_MAP` fake-DNS seam; loopback/RFC1918/link-local/ULA/unspecified are refused 400 `invalidSubscription` at registration POST and `/test`; DELETE stays on the synchronous check. No per-send re-resolution (TOCTOU accepted per D-09).

## Verification (commands + results)

- `node --test --test-reporter=tap test/push-email-hygiene.test.mjs` against the **pre-fix** server → **6 `not ok`** (budget, cap, latency, deadline, oracle, screening red; MED-08 pins green by design) — commit `20ccf19c`.
- `node --test test/push-email-hygiene.test.mjs test/push-server.test.mjs` post-fix → **25 tests / 25 pass / fail 0, exit 0** — commit `18ed67ce`.
- `node --test test/error-codes.test.mjs test/catalogue.test.mjs test/i18n-core-features.test.mjs` → **77/77 pass, fail 0, exit 0** — commit `7d08a210`.
- Adjacent suites touched by the detach change: `node --test test/doc-put-merge-integrity.test.mjs test/email-outbox.test.mjs test/browser-push.test.mjs` → **68/68 pass, fail 0, exit 0**.

## Coverage

```yaml
coverage:
  - deliverable: "/test budget 10/15min (D-01)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#MED-07 D-01", status: pass }
    human_judgment: false
  - deliverable: "8-device cap, explicit 409, no eviction (D-03)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#MED-07 D-03", status: pass }
    human_judgment: false
  - deliverable: "10s send deadline via options.timeout (D-02/D-13)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#MED-07 D-02/D-13", status: pass }
    human_judgment: false
  - deliverable: "detached doc-PUT fan-out (D-04)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#LOW-06 D-04", status: pass }
    human_judgment: false
  - deliverable: "MED-08 server-derived sender pins, push + email consumers (D-05/D-06)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#MED-08 D-05/D-06 pin", status: pass }
    human_judgment: false
  - deliverable: "uniform /test 200 + GET projection drop + non-member 404 (D-07)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#LOW-05 D-07", status: pass }
    human_judgment: false
  - deliverable: "resolved-IP screening at POST + /test, DELETE unscreened (D-08/D-09)"
    verification: { kind: tests, ref: "test/push-email-hygiene.test.mjs#LOW-07 D-08/D-09", status: pass }
    human_judgment: false
  - deliverable: "existing push-server suite keeps passing under the new contract (f6 flip, sink emulation)"
    verification: { kind: tests, ref: "test/push-server.test.mjs", status: pass }
    human_judgment: false
```

## Deviations from Plan

**1. [Rule 3 - Blocking] Existing push-server fan-out tests raced the now-detached fan-out**
- **Found during:** Task 2 (post-fix run)
- **Issue:** D-04's detach is the intended behavior change, but `f1`/`f3`/`f4` in `test/push-server.test.mjs` read `sends.jsonl` / swept rows synchronously after the doc-PUT — the PUT now resolves before the fire-and-forget pass lands its sends (`f1` failed with ENOENT / missing records).
- **Fix:** added `waitForSends(count, ms)` polling + a dead-row sweep poll in `f4` + an `existsSync` guard in `sinkSends()`; assertion strength unchanged (a missing send still fails, just bounded by a 5 s poll).
- **Files modified:** test/push-server.test.mjs
- **Commit:** 18ed67ce

**Total deviations:** 1 auto-fixed. **Impact:** test-harness-only; production diff matches the plan exactly.

## Known Stubs

None. All cells are wired to real server/DB/sink behavior; no placeholder or skipped tests.

## Threat Flags

None — the shipped surface matches the plan's `<threat_model>` exactly (T-188-01..T-188-08 mitigations all present; no new surface introduced).

## Decisions Made

- `PUSH_TEST_DNS_MAP` values are arrays honoring the `webhookTestLookup` contract; read at call time, never consulted when unset; malformed JSON degrades to real DNS instead of crashing.
- Screening/refusal order at registration POST: validation 400 → screening 400 → foreign 409 → cap 409 → insert.
- Detached-fan-out consequence: fan-out assertions poll (bounded 5 s) rather than read synchronously.

## Self-Check: PASSED

- test/push-email-hygiene.test.mjs exists and is git-tracked (created in `20ccf19c`).
- Commits verified in `git log`: `20ccf19c`, `18ed67ce`, `7d08a210`.
- All `<acceptance_criteria>` from Tasks 1–3 re-checked (greps + suite runs logged above).
