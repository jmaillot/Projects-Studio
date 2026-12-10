---
phase: 167-integrated-qualification-ledger-closure
plan: 04
subsystem: docs
tags: [deploy-docs, mailer, compose, receipt, carry-list]

# Dependency graph
requires:
  - phase: 167 (plans 02 and 03)
    provides: MN-01 compose tag-or-digest guard (test/compose-config.test.mjs) that makes the old §10 sentence false; test/helpers/fake-smtp.mjs (the MN-04 fix) whose digest the receipt cites
  - phase: 166-hardening-carried-debt
    provides: review carry-list MN-04/06/07 dispositions (166-REVIEW-DISPOSITION.md)
provides:
  - DEPLOY.md §Configure SMTP MAIL_REPLY_TO bullet describing the real mailer-disabled-at-boot behaviour (MN-06 closed against code)
  - DEPLOY.md §10 with one authoritative production update path (published image) and the real MN-01 tag-or-digest guard named (MN-07 closed)
  - evidence/carry-list-receipt.json — all three D-10 carry-list items as terminal `fixed` dispositions with live-read sha256 digests, ready for 167-14's ledger
affects: [167-14 (ledger), 167 gate (QUAL-01)]

# Actuals (#2632)
actuals:
  tokens: 1538    # chars/4 over the realized diff (DEPLOY.md + receipt)
  tasks: 2
  commits: 2      # measured: git rev-list --count d6e4499e..HEAD

# Tech tracking
tech-stack:
  added: []
  patterns: [receipt-with-digests (pre/post sha256 pair per touched file), docs-derived-from-read-code-not-review-paraphrase]

key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/carry-list-receipt.json
  modified:
    - docs/DEPLOY.md

key-decisions:
  - "MN-06 rewrite grounded in the code paths, not the review paraphrase: mailer.js:279 error string, server.js:15760 startup warning, MAILER.enabled enqueue gates at server.js 3290/3418/4415/4804/7182"
  - "MN-07 resolved prose-only: one authoritative pull path named in prose; the existing --build recipe fenced block left byte-identical and reframed as the local compose/Dockerfile development path (plan constraint: touch no fenced snippet)"
  - "QUAL-01 NOT marked complete — shared-ID gate: sibling plans 05–15 declare it without SUMMARYs yet (requirements.ready-ids returned blocked)"

patterns-established:
  - "Carry-list receipt schema: {wall, deployPreSha256, deploySha256, helperSha256, items:[{id, disposition, files, sha256, note, fixedBy}]} — digests read from disk at write time, notes name the exact sentence/symbol that changed"

requirements-completed: []  # QUAL-01 declared but shared-ID-gated until plans 05–15 land their SUMMARYs

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "DEPLOY.md §Configure SMTP MAIL_REPLY_TO bullet describes the actual code behaviour: invalid address → mailer disabled at boot, startup log names the exact error, invitation email not sent, notification/alert kinds skipped because every enqueue is gated on MAILER.enabled (MN-06)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "command: ! grep -q 'sending is refused with' docs/DEPLOY.md"
        status: pass
      - kind: unit
        ref: "test/email-outbox.test.mjs#MAIL_REPLY_TO pins (mailer.js:279 error string asserted at Phase 166 DEBT-01)"
        status: pass
      - kind: unit
        ref: "test/oidc-docs.test.mjs (26/26 green — pinned prose/snippets byte-unchanged)"
        status: pass
    human_judgment: false
  - id: D2
    description: "DEPLOY.md §10 names ONE authoritative production update path (backup + docker compose pull && docker compose up -d, the published image), frames --build as local compose/Dockerfile development only, and replaces the false 'compose config test asserts the repo prefix only, never a tag value' sentence with the real 167-02 MN-01 tag-or-digest guard (MN-07)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "command: grep -q 'docker compose pull && docker compose up -d' docs/DEPLOY.md"
        status: pass
      - kind: unit
        ref: "command: ! grep -q 'asserts the repo prefix only, never a tag value' docs/DEPLOY.md"
        status: pass
      - kind: unit
        ref: "test/compose-config.test.mjs (26/26 green incl. both docker compose config cases and the MN-01 guard discrimination tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "evidence/carry-list-receipt.json records MN-04/06/07 as terminal fixed dispositions with file digests read from disk at write time, ready for 167-14's ledger hygiene section (D-10)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "command: node -e receipt check → CARRY_LIST_RECEIPT_OK (3 ids, all fixed, live helper sha256 present, deploySha256 + wall present)"
        status: pass
    human_judgment: false

# Metrics
duration: 1 min
completed: 2026-12-09
status: complete
---

# Phase 167 Plan 04: DEPLOY.md Corrections + Carry-List Receipt Summary

**DEPLOY.md MN-06/MN-07 corrected against the read code paths (mailer-disabled-at-boot behaviour, one authoritative pull update path, real MN-01 tag guard) and the D-10 carry-list receipted as three terminal `fixed` dispositions with live-read sha256 digests**

## Performance

- **Duration:** 1 min
- **Started:** 2026-12-09T11:24:40Z
- **Completed:** 2026-12-09T11:26:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- MN-06 closed against the code: the Configure SMTP `MAIL_REPLY_TO` bullet no longer claims "sending is refused" — it now states that an invalid address leaves the mailer disabled at boot (`mailer.js:279` error string), the startup log names that exact error (`server.js:15760` — `invite email: disabled — <error>`), the invitation email is not sent, and notification/alert kinds are silently skipped because every enqueue is gated on `MAILER.enabled` (server.js 3290/3418/4415/4804/7182)
- MN-07 closed: §10 names ONE authoritative production update path (backup, then `docker compose pull && docker compose up -d` — the published image), frames `--build` as the local compose/Dockerfile development path only, and replaces the false "compose config test asserts the repo prefix only, never a tag value" sentence with the real 167-02 MN-01 guard (explicit `:tag` or `@sha256:` digest required; stale `:3.18` pin refused)
- D-10 carry-list closed with one artifact: `evidence/carry-list-receipt.json` lists MN-04/06/07 as terminal `fixed` with the pre/post sha256 pair of `docs/DEPLOY.md`, the live sha256 of `test/helpers/fake-smtp.mjs` (MN-04's fix from 167-03), and a wall timestamp — every digest read from disk at write time, every note naming the exact sentence/symbol that changed

## Task Commits

Each task was committed atomically:

1. **Task 1: MN-06 + MN-07 — correct DEPLOY.md against the code** - `b923e785` (docs)
2. **Task 2: Carry-list receipt — MN-04/06/07 as terminal dispositions with digests** - `ac24c7b0` (chore)

## Files Created/Modified

- `docs/DEPLOY.md` - MAIL_REPLY_TO bullet rewritten to the real disabled-at-boot/skipped-kinds behaviour; §10 one authoritative pull path + real tag-or-digest guard sentence (prose only — zero fenced snippets touched)
- `.planning/phases/167-integrated-qualification-ledger-closure/evidence/carry-list-receipt.json` - three terminal carry-list dispositions with live-read digests, ready for 167-14's ledger hygiene section

## Decisions Made

- MN-06 prose grounded in the actual code paths read before writing (mailer.js:279, server.js:15760, the five `MAILER.enabled` gates), not the review's paraphrase — per the plan's threat model T-167-07
- MN-07 resolved strictly prose-only: the authoritative pull path is named in prose and the existing `--build` recipe fenced block was left byte-identical, reframed as the local compose/Dockerfile development path (honours the plan's "touch no fenced snippet" constraint and keeps `test/oidc-docs.test.mjs` byte-pins safe)
- QUAL-01 left unmarked in REQUIREMENTS.md — `requirements.ready-ids` returned it as blocked (sibling plans 05–15 declare the same ID without SUMMARYs yet); the shared-ID gate (#2388) forbids marking it before the last declaring plan finishes

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. All automated verifies passed first attempt: the three grep gates (refusal claim gone, pull path present, false sentence gone) and both doc-sensitive suites (`test/oidc-docs.test.mjs` + `test/compose-config.test.mjs`, 26/26 with 0 skipped — both `docker compose config` cases ran live).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- MN-04/06/07 now carry one receipt artifact each for 167-14's ledger hygiene section (D-10 satisfied for these three items)
- QUAL-01 remains correctly open until the remaining 167 plans land; this plan's deliverables are inputs to the ordinary gate and the append-only ledger close
- No OIDC-pinned snippet and no proof-input test file was touched (`git diff d6e4499e..HEAD` contains only `docs/DEPLOY.md` and the receipt)

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*
