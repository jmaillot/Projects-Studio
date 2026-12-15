---
phase: "186"
plan: "01"
subsystem: "server merge seam (notifications) + test suites"
tags: [security, med-04, notifications, doc-put, merge-integrity, red-first]
requires: ["mergeClientDoc notif merge anchor (server.js:2657)", "test/helpers/server.mjs harness"]
provides:
  - "server-derived notification attribution at the mergeClientDoc chokepoint (MED-04 / SEC-07)"
  - "test/doc-put-merge-integrity.test.mjs shared harness + Red-MED-04 / Red-MED-04b / Red-MED-04-control cells (reused by plans 186-02/03)"
  - "real second-actor fixture idioms in the four notification suites"
affects: ["queueNotifEmails input rows", "sendPushFor input rows", "test/push-server.test.mjs", "test/notif-i18n.test.mjs", "test/digest.test.mjs", "test/email-outbox.test.mjs"]
tech-stack:
  added: []
  patterns: ["coercion/pin/drop merge guard (no whole-PUT refusal)", "red-first regression cells (phase 185 precedent)", "INTENTIONAL CONTRACT UPDATE fixture rework"]
key-files:
  created:
    - test/doc-put-merge-integrity.test.mjs
  modified:
    - server.js
    - test/push-server.test.mjs
    - test/notif-i18n.test.mjs
    - test/digest.test.mjs
    - test/email-outbox.test.mjs
    - .planning/phases/186-doc-put-merge-integrity/186-VALIDATION.md
decisions:
  - "MED-04 mismatch policy is COERCION of `by` to the authenticated actor's member_id (research A1) — not refusal/drop of mismatched rows; legitimate clients and client-authored notifications keep working"
  - "`memberIds` authority = stored doc roster ∪ memberships rows ∪ incoming roster ONLY for workspace managers (admins may add doc-only members in the same PUT; a below-admin client roster is never trusted)"
  - "Existing stored notif rows are pinned to { ...prev, read } — only the boolean read toggle is client-mutable (T-186-02)"
  - "Notification `type` deliberately NOT whitelisted — MCP 'note' rows and client mention/assign kinds keep working (Pitfall 8)"
metrics:
  duration: ~6 minutes
  completed: 2026-12-15
  tasks: 3
  commits: 4
plan_head_before: 652c7b061eca2c90bfb33b4dbfaed51a9c5f60bf
plan_head_after: e618c239
actuals:
  tokens: 9250 # chars/4 over the realized diff (36.9k chars)
  tasks: 3
  commits: 4
status: complete
---

# Phase 186 Plan 01: Doc-PUT Notification Attribution (MED-04) Summary

Server-derived notification attribution at the `mergeClientDoc` merge seam: a client doc-PUT can no longer forge a notification's sender, retarget it to a non-member, or tamper with a stored row's content.

## What Was Built

1. **Server fix** (`server.js`, in `mergeClientDoc` immediately before `const notifHidden` / the `mergeList` call, therefore before the PUT handler's `newNotifs` diff at `:13676`): new notif rows get `by` forced to `membership.member_id`; rows whose `to` is outside `memberIds` (stored roster ∪ `memberships` rows ∪ manager-accepted incoming roster) are dropped; existing rows collapse to `{ ...prev, read }`. Coercion/pin/drop only — never a 403/400 (T-186-04); `queueNotifEmails` and `sendPushFor` are untouched and now render the server-derived sender (T-186-03).
2. **New red-first suite** `test/doc-put-merge-integrity.test.mjs` — module-level shared harness (`startServer({})`, owner login, real bob/carol accounts, ≤2 signups) with duplicated in-file helpers per D-128-4 (`putDoc`, `storedDoc`, `addMembership`, `createWorkspace`, `uploadFetch`, `fileFetch` — the latter two reserved for plan 186-03). Cells: `Red-MED-04`, `Red-MED-04b`, `Red-MED-04-control`.
3. **Fixture reworks** (INTENTIONAL CONTRACT UPDATE, Phase 186 MED-04 comments in all four suites) — real second authenticated actor sessions, never a weakened merge rule:
   - `test/push-server.test.mjs`: one cached sink Bob account (`push-sink-bob@test.local`, total sink signups 4 ≤ 5 throttle) + `addSinkMember`/`putNotifAs`; fan-out cells f1/f3/f4/f5 and gate-matrix (a)/(c) authored by Bob; `'Bob mentioned you'` preserved; `fxSelf` stays owner-authored (coercion keeps `by === to` → honest self-skip).
   - `test/notif-i18n.test.mjs`: `putNotifsAs(actor, ...)` helper; SC-1 split into owner → FR recipient and FR session → owner PUTs (FR/EN pair assertions unchanged).
   - `test/digest.test.mjs`: SC-3 mention+assign rows authored by real `digest-peer@test.local` (member id `m-peer-sc3`); `waitFor(smtp, 2, 'mention + assign emails')` preserved; `addPeerMember` (fake password hash) not used.
   - `test/email-outbox.test.mjs`: e2e `n-e2e-1` authored by real `outbox-peer@test.local` (member id `m-peer-out`) addressed to the owner; the whole dedup/delivery/backoff assertion chain preserved; the "no new notifications claims nothing new" cell stays owner-driven.
4. **`186-VALIDATION.md`** filled with real harness values (framework `node --test`, quick/full commands, runtimes), per-task verification map for plans 186-01..04 with T-186 threat refs, Wave 0 checked; `status: draft` and `nyquist_compliant: false` preserved.

## Red/Green Transcripts

**RED (pre-fix)** — commit `78393220`, transcript `/tmp/opencode/p186-t1-red.log`:

```
not ok 1 - Red-MED-04 [T-186-01] doc-PUT cannot forge notification sender attribution
not ok 2 - Red-MED-04b [T-186-01] existing notification rows pin attribution and content, only read toggles
ok 3 - Red-MED-04-control [T-186-01] a legitimate member-authored mention persists with server-derived sender
# tests 3 / # pass 1 / # fail 2
```

Red evidence: forged row stored with `by: 'm_victim'` (expected `m_bob`); tampered row stored with `by: 'm_attacker'` (expected `m_original`). Both cells correctly mis-aimed at the pre-fix behavior; control green pre-fix.

**GREEN (post-fix)** — commit `f8f91ee1`, transcript `/tmp/opencode/p186-t1.log`: `ℹ tests 3 / ℹ pass 3 / ℹ fail 0`.

**Task 2 suites** — commit `2ffaf573`, transcript `/tmp/opencode/p186-t2-suites.log`: `node --test test/push-server.test.mjs test/notif-i18n.test.mjs test/digest.test.mjs test/email-outbox.test.mjs test/doc-put-merge-integrity.test.mjs test/mcp.test.mjs test/due-reminders.test.mjs` → `ℹ tests 177 / ℹ pass 177 / ℹ fail 0` (MCP `note` rows and server reminder rows remain green per research A8).

## Commits

| Commit | Task | Content |
|--------|------|---------|
| `78393220` | T1 (red) | red-first MED-04 cells, intentionally red |
| `f8f91ee1` | T1 (fix) | `mergeClientDoc` server-derived attribution rewrite |
| `2ffaf573` | T2 | four notification suites reworked to real second actors |
| `e618c239` | T3 | 186-VALIDATION.md real Test Infrastructure values |

## Deviations from Plan

None — plan executed exactly as written. (One intra-task correction, not a plan deviation: the harness setup initially sat at module top level, which runs before node:test `before()` hooks; moved inside `before()` before the RED capture, so the recorded red transcript is genuine.)

## Known Stubs

None. `uploadFetch` / `fileFetch` helpers in the new suite are intentionally present-but-unused in plan 01 — plan 186-03 consumes them (marked with `void` to keep linters quiet); they are not stubs of behavior.

## Threat Flags

None — no security-relevant surface beyond the plan's `<threat_model>` was introduced. All mitigations for T-186-01..04 landed as planned; zero new dependencies (T-186-SC).

## Self-Check: PASSED

- `test/doc-put-merge-integrity.test.mjs` exists; `server.js` contains `storedNotifById` / `by: memberId` before `notifHidden`.
- Commits `78393220`, `f8f91ee1`, `2ffaf573`, `e618c239` all present in `git log`.
- Final re-run: `node --test test/doc-put-merge-integrity.test.mjs` → `ℹ fail 0`.
