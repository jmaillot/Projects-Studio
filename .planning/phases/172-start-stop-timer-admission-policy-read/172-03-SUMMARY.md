---
phase: 172-start-stop-timer-admission-policy-read
plan: 03
subsystem: server/admin-api
tags: [admission-policy, admin-namespace, authz, payload-minimization, domains]
requires:
  - domains.js tri-state Sets (SIGNUP_DOMAINS / INVITE_DOMAINS / isWildcardList, boot-frozen at :338)
  - currentUser + isInstanceAdmin D-112 flag gate (server.js:7186/:7212)
  - keyed fail() refusal idiom (existing codes notFound / operatorOnly — zero new locale keys)
provides:
  - GET /api/admin/admission-policy — the first route in the NEW /api/admin namespace (D-06)
  - payload contract { signup: {allowed, domains}, invite: {allowed, domains} } — booleans + two plain arrays, '*' verbatim (D-05)
  - test/admission-policy.test.mjs — 9 pins (404/403 scoping, exact shape, wildcard, deny-all, no-email scan, /api/config custody)
affects:
  - Phase 173 byte-pin work (this route's bytes are final)
  - future /api/admin.* reads (the namespace now exists)
tech-stack:
  added: []
  patterns:
    - silent currentUser() actor resolve (not requireUser) so anonymous reads 404 — no namespace oracle
    - boot-frozen Set → payload mapping via isWildcardList (never a fresh env re-parse)
    - deliberate sameOrigin waiver for read-only GET (recorded plan deviation)
key-files:
  created:
    - test/admission-policy.test.mjs
  modified:
    - server.js
decisions:
  - "Anonymous → keyed 404 (notFound) via silent currentUser() instead of requireUser's 401 — workspace-viewer redaction parity; the namespace itself leaks nothing (T-172-10)."
  - "The 403 reuses the existing operatorOnly key (operator-route precedent) — a keyed refusal with zero new locale catalogue entries."
  - "Tri-state mapping per plan: null (door off) and empty Set (deny-all) both report {allowed:false, domains:[]}; wildcard passes '*' verbatim; real lists emitted sorted (Set insertion order is not a contract)."
  - "sameOrigin deliberately waived on this read-only GET (plan-recorded PATTERNS deviation) — no state change, no CSRF surface; deviation commented at the route."
  - "INVITE_DOMAINS inheritance is visible in the payload (unset invite reports the signup list verbatim) — the effective policy, not the env echo."
metrics:
  duration: 14 min
  completed: 2026-12-11T10:02Z
  tasks: 2
  files: 2
status: complete
actuals:
  tokens: 2533
  tasks: 2
  commits: 1
commits: 1
plan_head_before: 1b84d4ec8318429e585f8965e8139c3e1db90d88
plan_head_after: 256cd55a0cc2a079efcf4b23dd5dd83c3c9a6019
---

# Phase 172 Plan 03: Admission Policy Admin Read Summary

`GET /api/admin/admission-policy` — the first route in a new `/api/admin` namespace: instance-admin-only, answering the effective admission policy as booleans plus the two verbatim domain lists, with deliberate payload minimization and the full authz/shape/custody surface pinned by test.

## What Was Built

- **Task 1 (tracer)** — the route beside the timer route in the house dispatcher: `pathname.match(/^\/api\/admin\/admission-policy$/)` + GET; anonymous resolved via silent `currentUser()` → keyed 404 `notFound`; authenticated non-admin → keyed 403 `operatorOnly` via `isInstanceAdmin` (D-112 DB-flag-only gate). Payload derived from the boot-frozen `SIGNUP_DOMAINS`/`INVITE_DOMAINS` Sets through the imported `isWildcardList` — `{ signup: {allowed, domains}, invite: {allowed, domains} }` and nothing else; `/api/config` untouched (D-06 custody, only a comment mention in the diff). `test/admission-policy.test.mjs`: 9 pins — anonymous 404, non-admin 403, exact unset shape, sorted real list + invite inheritance, independent invite list, wildcard `["*"]` verbatim (incl. mixed doors), deny-all empty-string, no-email negative scan over the serialized response, and the `/api/config` carries-no-domain-data custody pin.
- **Task 2 (gate)** — custody re-check: `git diff` shows zero touches to the `/api/config` handler block and zero log lines added (no email can leak through logging). Full suite green at the re-frozen wave baseline (see Verification).

## Verification

- Tracer gate: `node --test test/admission-policy.test.mjs` — **9/9 pass, exit 0**, re-run end-to-end after the commit (automated-only verify; no checkpoint).
- Full suite: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — **exit 0, 3611 tests / 3577 pass / 0 fail / 34 skipped** (baseline after 172-02: 3602/3568/34; +9 = exactly this plan's pins, skip multiset unchanged). Note: the plan text's Task-2 baseline (3576/3542/34) predates waves 1–2; the operative carried baseline is the 172-02 gate row (3602/3568/34), which this run extends by exactly the new tests.
- Prettier 160-col clean on both touched files; `git status` clean (no untracked artifacts).

## Deviations from Plan

None — plan executed exactly as written. (The sameOrigin waiver and the operatorOnly key reuse are plan-sanctioned choices, documented above as decisions, not deviations. The Task-2 baseline figure drift is a planning-time staleness noted in Verification, not an execution deviation.)

## Known Stubs

None — the route is wired end-to-end against the real boot-frozen domain Sets; no placeholder payloads, no skipped tests, no unrun verifies.

## Self-Check: PASSED

- Commit 256cd55a present in `git log 1b84d4ec..HEAD` (server.js +31, test/admission-policy.test.mjs +150).
- Both files exist with the changes described; working tree clean at SUMMARY time.
- Task 2 is a verification gate — it produced no file changes and therefore no commit (commits: 1 is the honest measured count).
