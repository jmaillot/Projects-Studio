---
phase: 133-docs-settings-surface-security-review
plan: 02
subsystem: testing
tags: [oidc, security-gates, fail-closed, fs-scan, no-oracle]
requires: [D-133-5a/b/c rulings, server.js OIDC callback region, test/oidc-sso.test.mjs dynamic rows]
provides: [test/oidc-gates.test.mjs gates (a)/(b)/(c) permanently in npm test]
affects: [future server.js/oidc.js edits (gates go red on violations), 133-03 (may extend pins)]
tech-stack:
  added: []
  patterns: [static fs-scan gates following test/oidc-docs.test.mjs idiom, whole-call-body paren-depth sink scanning]
key-files:
  created: [test/oidc-gates.test.mjs]
  modified: []
decisions:
  - "Gate (a) scans whole sink-call bodies (paren-depth balanced), not per-line, so multi-line log arguments cannot escape the scan; oidc.js's injected `log` sink is scanned alongside server.js logInfo/logWarn/logError"
  - "Gate (b) whitelist is exactly the two verified-legitimate shapes (mode-enum compare, null-presence check); comment mandates timing-safe wrapper (sha256-then-timingSafeEqual / timingSafeEq) for any future content compare, whitelistable only by explicit pattern"
  - "Gate (c) whitelist for callback-region Location targets: '/login?sso=error' (sole failure funnel), '/#tfa' (pending-2FA landing), ssoRedirect variable (init '/' plus '/#invitations' and '/login?sso=error' assignments) — no request-derived redirect target permitted"
  - "Vacuousness guards added to every gate (sink list non-empty, whitelisted shapes exist today, callback region contains funnel + success redirects)"
metrics:
  duration: ~15 min
  completed: 2026-11-30
status: complete
estimate:
  tokens: 45000
actuals:
  tokens: 2400
  tasks: 2
  commits: 2
plan_head_before: 8d24066afeb6c4ded98cd5981b51167662b78e3a
plan_head_after: d938063cc3de92c3bcf1855ebe431eb26c2486cd
---

# Phase 133 Plan 02: OIDC Security Gates Summary

**Permanent grep-gate suite `test/oidc-gates.test.mjs` — no credential material in any log sink, no direct `===`/`!==` on credential contents outside whitelisted shapes, `/login?sso=error` no-oracle funnel pinned — all enforced by `npm test` (D-133-5, OIDC-13 / SC5).**

## What Was Built

One new file, `test/oidc-gates.test.mjs` (166 lines, static fs-scan, no server spawn, zero new dependencies), following the `test/oidc-docs.test.mjs` idiom:

- **Gate (a) (D-133-5a):** scans every `logInfo`/`logWarn`/`logError` call body in server.js (217 sinks) and the injected `log` sink in oidc.js using whole-call-body paren-depth extraction — multi-line arguments (e.g. the server.js:6998 region) cannot escape. Bans the CRED identifier list (`clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem`) inside any sink. Pins the legitimate oidc.js:384 mode-enum boot log must survive.
- **Gate (b) (D-133-5b):** per-line ban on direct `===`/`!==` adjacent to a CRED identifier unless the line matches the mode-enum whitelist (`mode\s*===|===\s*mode`) or null-presence whitelist (`!= null` / `=== null`). Comment documents the sha256-then-timingSafeEqual house discipline (server.js:7531-7540, timingSafeHex :373, timingSafeEq oidc.js:304). Verified zero non-whitelisted hits today (only oidc.js:224-226/236/460, all whitelisted).
- **Gate (c) (D-133-5c):** pins the `errorRedirect` funnel (`Location: '/login?sso=error'`, server.js:6901-6905), scopes to the callback-handler region by handler boundaries, and requires every `Location:` target there to be a whitelisted server-controlled literal (sso=error funnel, `/#tfa`, `ssoRedirect`) — banning request-derived redirect targets. Also restricts `ssoRedirect` assignments to whitelisted literals. A DYNAMIC-ROWS comment block references the behavioral truth in test/oidc-sso.test.mjs (:865-892, :953-981, :1111-1117, :1320) without duplicating it, and notes 133-03 may extend these pins.

Every gate carries a vacuousness guard (non-empty sink list, whitelisted shapes exist today, callback region contains funnel + success redirects) so the gates cannot silently weaken.

## Verification Results

- `node --test test/oidc-gates.test.mjs` → 3 pass / 0 fail
- `node --test test/oidc-gates.test.mjs test/oidc-sso.test.mjs` → 61 pass / 0 fail
- `npm test` (full suite, run after each task) → **2931 pass / 0 fail / 32 skipped** (up from 2928: the 3 new gates)
- Negative sanity (per plan verification): appended `logInfo('debug: %s', config.clientSecret);` to server.js → gate (a) failed as required; file restored from backup, not committed; post-restore `git diff` clean

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1 — Gates (a)+(b) | 4f7eddce | test/oidc-gates.test.mjs (gates a+b, 114 lines) |
| 2 — Gate (c) | d938063c | test/oidc-gates.test.mjs (gate c + DYNAMIC-ROWS comment, +52 lines) |

## Deviations from Plan

None — plan executed as written. Two execution notes (not deviations):
- Gates (a)+(b)+(c) were drafted in one pass, then split across the two task commits (Task 1 commit amended to contain only gates a+b; gate c committed separately) to honor per-task atomicity.
- oidc.js's injected `log` sink was added to gate (a)'s scan alongside server.js's logInfo/logWarn/logError — the plan's `read_first` notes oidc.js:384 goes through the injected sink that server.js passes as logInfo, so scanning it is required for the D-133-5a intent (Rule 2: completeness of the invariant, zero false positives — the mode-enum template passes).

## Self-Check: PASSED

- test/oidc-gates.test.mjs exists on disk: FOUND
- Commits 4f7eddce and d938063c exist in git log: FOUND
- Full suite green post-commit (2931 pass / 0 fail): VERIFIED
