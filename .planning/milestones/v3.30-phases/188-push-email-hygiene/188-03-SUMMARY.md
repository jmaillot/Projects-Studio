---
phase: 188
plan: 03
subsystem: push-email-hygiene
tags: [push, ssrf, email-outbox, security, gap-closure]
requires:
  - 188-01 (push surface: budgets, cap, screening)
  - 188-02 (email claim lease + schema)
provides:
  - CR-01 route ordering — screening behind pushSubscriptionWorkspace on POST + /test (no non-member DNS oracle)
  - WR-07 deny-list — IPv4-mapped normalization, CGNAT 100.64/10, 6to4 2002::/16, site-local fec0::/10
  - WR-02 gated fail-closed fake-DNS seam — PUSH_TEST_DNS_MODE=1 boot gate, no public fallback, trailing-dot normalization
  - WR-01 POST budget + 3 s lookup timeout race
  - WR-03 claim-time lease clock, WR-04 attempt-guarded dead write, WR-05 tx-scoped device cap, WR-06 client unsubscribe on refusal
  - IN-01 keyed test-toast error, IN-02 formal German device-limit copy
affects:
  - verifier (LOW-05, LOW-07 requirement completion)
tech-stack:
  added: []
  patterns: [fail-closed guard ladder, tx-scoped capacity check with pg for-update lock, injectable-clock lease]
key-files:
  created: []
  modified:
    - server.js
    - webhook-ssrf.js
    - src/core/push.js
    - src/actions/actions.js
    - src/locales/de.json
    - test/helpers/server.mjs
    - test/push-email-hygiene.test.mjs
    - test/webhook-ssrf.test.mjs
    - test/browser-push.test.mjs
decisions:
  - CR-01: resolveEndpointSafe runs AFTER pushSubscriptionWorkspace on both routes (POST: only when !existing, IN-03 refresh stays DNS-independent)
  - WR-02: PUSH_TEST_DNS_MAP honored only under PUSH_TEST_DNS_MODE=1 (boot hard-fails otherwise); map fail-closed, no public fallback
  - WR-05: device-cap count+insert is one db.tx; pg takes user-row `for update` first
  - WR-03: lease stamps at per-row claim time unless a test `now` is injected (deterministic lease cells unchanged)
metrics:
  duration: 21 min
  completed: 2026-12-16
  tasks: 3
status: complete
estimate:
  tokens: 70000
actuals:
  tokens: 78000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 34d52987942c078da87658e42596c579cd11799b
plan_head_after: 98636afa61a8b9a9a5329241353f141bf1ce2f7c
requirements-completed: []
requirements-note: LOW-05 / LOW-07 remain verifier-owned — gap-closure plans do not mark requirements complete.
---

# Phase 188 Plan 03: Gap Closure — CR-01 Route Ordering, Screening Hardening, Warning Sweep Summary

Push endpoint screening moved behind the workspace/membership gate on both routes (no non-member DNS oracle), the resolved-IP deny-list hardened against IPv4-mapped/CGNAT/6to4/site-local bypasses, and the test-only fake-DNS seam became explicit and fail-closed with a boot gate.

## What Was Built

**Task 1 — Red-first regressions (commit c1672a96, test-only)**
- CR-01 cell: non-member POST + /test on a private-resolving endpoint must answer the uniform 404 `workspaceNotFound` (pre-fix red: 400 vs 404 DNS oracle).
- WR-07: LOW-07 cell gains mapped-loop/mapped-private/CGNAT/6to4 hostnames; SSRF unit suite gains `::ffff:` dotted/hex deny cases, CGNAT boundary (100.64.0.1 / 100.127.255.254), 6to4, site-local fec0::/10 deny + `100.128.0.1` / `::ffff:8.8.8.8` pass cases.
- WR-02: unmapped/trailing-dot fail-closed cells + boot-gate cell (PUSH_TEST_DNS_MAP without PUSH_TEST_DNS_MODE=1 must hard-fail).
- helpers BASE_ENV: PUSH_TEST_DNS_MODE=1 + explicit `push.example.com` map entry (fail-closed default, no public fallback).
- Red check: 26 tests, 21 pass, **5 fail** — all five gaps red on assertions against untouched production code.

**Task 2 — GREEN: ordering + seam + deny-list (commit d5eb2687)**
- **CR-01**: `resolveEndpointSafe` runs AFTER `pushSubscriptionWorkspace` on both routes — POST: after existing/foreign lookups and only when `!existing` (IN-03: an existing-endpoint refresh stays DNS-independent); /test: after the membership select. Non-member answers are the uniform 404 for private- and public-resolving endpoints alike.
- **WR-01/T-188-16**: POST budget `tooMany('pushsub|'+user.id, 20, 15 min)` before `readJson`; `resolveEndpointSafe` races `ssrfOk` against a 3 s timer (cleared on settle) → `lookup-timeout` denial.
- **WR-02/T-188-15**: PUSH_TEST_DNS_MAP honored only under PUSH_TEST_DNS_MODE=1 (main() hard-fails at boot otherwise); fail-closed map — unmapped/malformed hostname entries deny, trailing-dot hostnames normalize to the map key, bad JSON returns `bad-test-dns-map`; no public fallback.
- **WR-07/T-188-14**: `deniedIp` normalizes IPv4-mapped IPv6 (dotted, hex, uncompressed `0:0:0:0:0:ffff:` tails; unparsable tail fails closed) and denies CGNAT 100.64/10, 6to4 2002::/16, site-local fec0::/10.
- Targeted suites: 69/69 pass, fail 0.

**Task 3 — Warning sweep + phase gate (commit 98636afa)**
- **WR-03**: email lease stamps from the per-row CLAIM clock; an explicitly injected `now` (Date/finite) keeps the constant pass clock so D-10 lease cells hold unchanged; without injection a slow backlog pass can no longer hand out expired leases.
- **WR-04**: malformed-ctx dead UPDATE guarded by `and attempt = ?` — a newer attempt's outcome can no longer be clobbered.
- **WR-05**: device-cap count + insert inside one `db.tx` with scoped ops; pg takes `select 1 from users … for update` first; keyed refusal still answers 409 `pushDeviceLimit`; existing replacement stays 200.
- **WR-06**: `enablePush` unsubscribes the local PushManager subscription best-effort on `!r.ok`; browser-push regression cell asserts the cleanup ran once.
- **IN-01**: `pushTest` surfaces the keyed `r.error` toast. **IN-02**: `de.json` `err.pushDeviceLimit` in the formal register.
- Phase gate: `npm test` 3792 tests / 3758 pass / **fail 0**, exit 0; `format:check` exit 0; package.json/package-lock.json untouched.

## Coverage (plan gaps → commits)

| Gap | Commit | Evidence |
|-----|--------|----------|
| CR-01 (LOW-05) | c1672a96 + d5eb2687 | new cell green; ordering verified by grep (`resolveEndpointSafe` after gate at 9076/9151) |
| WR-07 (LOW-07) | c1672a96 + d5eb2687 | SSRF deny-list unit test + LOW-07 hostname cells green |
| WR-02 (LOW-07) | c1672a96 + d5eb2687 | fail-closed + trailing-dot + boot-gate cells green |
| WR-01 (T-188-16) | d5eb2687 | POST budget + lookup-timeout race; existing webhook suites green |
| WR-03/04 (T-188-17) | 98636afa | lease cells (D-10) unchanged green; attempt guard in malformed-ctx UPDATE |
| WR-05 | 98636afa | cap cells green (8-device cap intact, D-03); tx-scoped |
| WR-06 | 98636afa | new browser-push regression cell |
| IN-01/02/03 | d5eb2687 + 98636afa | pushTest keyed toast; formal de copy; POST screening only when !existing |

## Deviations from Plan

None — plan executed as written. One test-authoring adjustment inside Task 1 (no production impact): the WR-02 boot-gate cell initially swallowed its own `assert.fail` inside the try/catch; restructured so the boot failure is asserted in the catch and the fail-open signal is asserted outside it.

**Note on the TDD red-evidence checker:** `gsd check tdd-red-evidence` rejected both evidence formats after 2 attempts (record-schema mismatch) — the gate is not enforced (`workflow.tdd_mode: false`); red evidence is this SUMMARY's red-check line (26/21/5, all failing on planned gap assertions).

## Auth Gates

None.

## Known Stubs

None — all flagged gaps are fully wired; no placeholder code introduced.

## Threat Flags

No new security surface outside the plan's threat model — all changes tighten existing screening/guard surfaces in server.js, webhook-ssrf.js and src/core/push.js.

## Self-Check: PASSED

All 9 modified files exist on disk; all 3 task commits (c1672a96, d5eb2687, 98636afa) found in git log; commits measured via ledger `gsd-plan-head-before-188-03` (34d52987) → `git rev-list --count` = 3.

