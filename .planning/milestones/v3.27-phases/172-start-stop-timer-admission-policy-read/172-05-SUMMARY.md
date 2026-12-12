---
phase: 172-start-stop-timer-admission-policy-read
plan: 05
subsystem: api
tags: [admission-policy, adm-02, cr-03, tri-state, payload-minimization]
requires: ["172-04 (server.js ordering edge)", "172-03 (admission route + test suite)"]
provides: ["truthful tri-state admission policy read — null door reports allowed:true"]
affects: ["GET /api/admin/admission-policy payload"]
tech-stack:
  added: []
  patterns: ["tri-state (null / empty Set / wildcard Set / Set) mapped to a truthful { allowed, domains } pair — off and deny-all distinguished by the allowed boolean alone, no third field (D-05 literal)"]
key-files:
  created: []
  modified:
    - server.js # listShape mapping fix (:14286-14291) + D-05 comment block (:14260-14281)
    - test/admission-policy.test.mjs # unset-door pin corrected false→true with emailDomainRefusal fail-open sanity assertion
decisions:
  - "Corrected the MAP, not the contract: null → {allowed:true, domains:[]}, empty Set → {allowed:false, domains:[]} — the `allowed` boolean alone separates off from deny-all, so no `mode` field is added (D-05 locked payload: booleans + two arrays)"
  - "Pinned the fail-open truth in-test via a direct emailDomainRefusal('a@totally-open.example', null) === null assertion — the reported allowed matches domains.js behavior"
metrics:
  duration: 12 min
  completed: 2026-12-11
  tasks: 2
status: complete
actuals:
  tokens: 1000 # chars/4 over the realized diff (4027 diff chars)
  tasks: 2
  commits: 1
commits: 1
plan_head_before: 250172f0bf89f6ec4e9ba88d92b439e62433c1d0
plan_head_after: ffa5ea0a
---

# Phase 172 Plan 05: CR-03 listShape truthfulness fix Summary

**One-liner:** Fixed the inverted tri-state mapping in the admission-policy read — an unset (fail-open) door now truthfully reports `{ allowed: true, domains: [] }` while deny-all keeps `{ allowed: false, domains: [] }`, distinguishing the two with no payload widening (D-05 literal).

## What Was Built

- **`listShape` (server.js):** `null` (door off — `emailDomainRefusal` returns null, every domain admitted) now maps to `{ allowed: true, domains: [] }`; an empty Set (deny-all) stays `{ allowed: false, domains: [] }`; wildcard → `{ allowed: true, domains: ['*'] }`; real list → `{ allowed: true, domains: [...sorted] }`. Top-level `{ signup, invite }` shape unchanged; no third field per door.
- **D-05 comment block (server.js):** rewritten to record the truthful tri-state mapping and state that the payload contract is UNCHANGED (no amendment note needed — D-05 is satisfied literally).
- **test/admission-policy.test.mjs:** the inverted "both doors unset report allowed:false" pin corrected to `allowed: true`, with an in-test sanity assertion that `emailDomainRefusal('a@totally-open.example', null) === null` (the domains.js fail-open contract the `allowed:true` mirrors). The deny-all case already existed (from 172-03) and was left untouched — the boolean pair is precisely what separates it from the unset door.

## Tasks Completed

| Task | Name | Commit | Result |
| ---- | ---- | ------ | ------ |
| 1 (tracer) | Truthful tri-state listShape + corrected unset-door pin | ffa5ea0a | 9/9 admission tests green; every door expectation carries exactly `allowed` + `domains` |
| 2 | Wave gate — full suite + custody re-check | (verification only, no file changes) | Full suite exit 0 |

## Verification

- `node --test test/admission-policy.test.mjs` — 9/9 pass (tracer gate re-run: green before expansion)
- Full suite: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` — **exit 0, 3619 tests / 3585 pass / 0 fail / 34 skipped** (baseline 3611/3577/34; +8 tests from plans 172-04/172-05)
- `git diff 250172f0..HEAD --stat` — only server.js + test/admission-policy.test.mjs
- Custody: `git diff server.js` does not touch the `/api/config` block (:236-253); the only `/api/config` mention is the pre-existing D-06 comment line. No domain/email values in the diff.
- No door-shaped `assert.deepEqual` expectation carries a key beyond `allowed`/`domains` (D-05 verified by inspection of all 14 door expectations).

## Deviations from Plan

None — plan executed exactly as written. One no-op note: the plan's "Add a deny-all case" was already satisfied by the existing 172-03 case (`set-but-empty ALLOW_SIGNUP_DOMAINS (deny-all) reports allowed:false`, :125-135), so no new case was written. Line numbers in the plan were stale after 172-04 landed; the actual listShape sits at server.js:14286-14291 and the route block at :14283-14294 — located by content, not line.

## Auth Gates

None.

## Known Stubs

None.

## Threat Model Notes

- T-172-16 (Information Disclosure): mitigated — payload stays booleans + two plain arrays; the no-email negative scan and /api/config custody pins remain green. No new surface beyond the plan's threat model.
- T-172-17 (Repudiation): mitigated — the misreported `allowed` is corrected (null→true/off, empty→false/denyAll); the old inverted pin is replaced by the truthful pin.

## Self-Check: PASSED

- SUMMARY exists at `.planning/phases/172-start-stop-timer-admission-policy-read/172-05-SUMMARY.md`
- Commit `ffa5ea0a` (fix) and `26862d28` (docs) verified in `git log`
- Full suite exit 0 (3619/3585/34 skipped); working tree clean
