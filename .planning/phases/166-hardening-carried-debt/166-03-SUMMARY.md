---
phase: 166-hardening-carried-debt
plan: 03
subsystem: deploy-docs-tests
tags: [mail-reply-to, docker-compose, seed-reconciliation, oidc-census, verify-only]
requires:
  - mailer.js readConfig MAIL_REPLY_TO validation (mailer.js:278-279, shipped)
  - Phase 146 oidcMode client removal
  - v3.16 milestone (Phases 130–133) shipped proof
provides:
  - MAIL_REPLY_TO behavior tests (Wave 0 gap closed, test/email-outbox.test.mjs)
  - compose `:latest` tag convention documented in DEPLOY.md §10
  - SEED-261130 status reconciled to shipped (v3.16)
affects:
  - Phase 167 gate (lint green — pre-existing diagnostics lint errors still open, see deferred-items.md)
tech-stack:
  added: []
  patterns:
    - loopback fake-SMTP peer reuse (test/notif-email-link.test.mjs pattern) for header-level mail verification
key-files:
  created: []
  modified:
    - test/email-outbox.test.mjs
    - test/compose-config.test.mjs
    - docker-compose.yml
    - docs/DEPLOY.md
    - .planning/REQUIREMENTS.md
    - .planning/seeds/SEED-261130-oidc-token-auth-modes.md
decisions:
  - MAIL_REPLY_TO verified via real loopback SMTP send (header observed in DATA payload), not just config-shape asserts — stronger D-10 "cheap live behavior check"
  - compose-config image assertion pins repo prefix only, never a tag value — keeps `:latest` passing and future explicit-tag pinning untouched
  - Seed sweep found the other 5 seeds consistent with shipped records — no further reconciliation needed
metrics:
  duration: ~10m
  completed: 2026-12-09
status: complete
estimate:
  tokens: 60000
  tasks: 3
actuals:
  tokens: 2900 # chars/4 over realized diff (11435 chars)
  tasks: 3
  commits: 3
commits: 3
plan_head_before: b7a64b89a5f0f19df1108975557bc4f9398c16a7
plan_head_after: 3f33f9f06ed90dd7585599014bf5f945bdcdc308
---

# Phase 166 Plan 03: Hardening & Carried Debt — carried-debt closes Summary

MAIL_REPLY_TO verified-implemented with behavior tests + DEPLOY.md documentation; compose switched to `:latest` with the tag convention documented; oidcMode census clean and SEED-261130 reconciled to shipped (v3.16).

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | MAIL_REPLY_TO behavior tests + compose-config scope check | 2bf36e9e | test/email-outbox.test.mjs, test/compose-config.test.mjs |
| 2 | Compose `:latest` + DEPLOY.md docs + REQUIREMENTS wording | 4d9fac87 | docker-compose.yml, docs/DEPLOY.md, .planning/REQUIREMENTS.md |
| 3 | oidcMode census + seed reconciliation (verify-only) | 3f33f9f0 | .planning/seeds/SEED-261130-oidc-token-auth-modes.md |

## Verify-only census results (recorded per D-08/D-09/D-10)

### DEBT-02 — oidcMode census

Command: `git grep -n -w oidcMode -- src test e2e` (e2e/ EXISTS in this repo — 35 spec files; the command succeeded on first form, no fallback needed).

Result — zero executable client refs, exactly the expected shape:

- `src/core/api.js:231` and `:235` — comment-only (inside the Phase 146 D-06/D-07 removal comment block)
- `src/pages/auth.js:92` — comment-only
- `test/oidc-sso.test.mjs:904,935,939,952-954` — server-contract test evidence (/api/config boot-frozen oidcMode enum-or-null)

Flags intact: `git grep -c -w -e oidcEnabled -e oidcSsoOnly -e oidcIdp -- src` → actions.js:1, api.js:8, auth.js:7, layout.js:2 — all three present. Server `/api/config` field untouched: server.js:7381 `oidcMode: OIDC.enabled ? OIDC.config.mode : null`. Nothing reimplemented.

### DEBT-03 — seed sweep

`grep -H "^status:" .planning/seeds/*.md` — 6 files:

- SEED-261130-oidc-token-auth-modes.md → **fixed this plan**: `planned-next` → shipped (v3.16, Phases 130–133, release 2026-12-01, proof links to v3.16-ROADMAP / v3.16-phases/130..133 / 146-VERIFICATION.md)
- backup-restore-operators.md → implemented (v3.3, 92/93) ✓
- SEED-261119-f3w-domain-admission-rules.md → implemented (v3.0, 75-76) ✓
- SEED-261203-09i-time-tracking-mcp-tools.md → shipped (v3.20, 144) ✓
- SEED-261203-7kp-start-stop-timer.md → dormant ✓ (intentional, not stale)
- super-admin-console-role-first-listing.md → implemented (v3.3, 90-01) ✓

Sweep clean — no other stale statuses.

### DEBT-01 — MAIL_REPLY_TO verification

Verified implemented, not reimplemented (D-06): mailer.js:278-279 reads/validates; 7 emission sites (621/762/858/999/1149/1244/1330). New tests prove all three behaviors against a real loopback SMTP peer: configured → `Reply-To: <replies@test.local>` observed in the DATA payload; unset → no Reply-To header line; invalid (`not-an-email`) → mailer disabled with the exact error `MAIL_REPLY_TO must be a valid email address`.

Compose-config whole-file scope check (A2): the file contains NO image-tag assertion — tag-agnostic by construction. Added an explicit repo-prefix test so the guarantee is pinned going forward.

## Verification

- `node --test test/email-outbox.test.mjs test/compose-config.test.mjs` → 22 pass / 0 fail (docker layer ran: `docker compose config -q` OK with required vars set)
- Full suite: `npm test` → **3423 tests, 3389 pass, 0 fail, 34 skipped** (skip delta vs frozen 33 baseline is the environmental optional-backend skip already recorded at 166-01)
- Lint: `npm run lint` fails with 118 pre-existing errors, all in `.planning/phases/16{2..5}*/diagnostics/` — none in files touched by this plan (recorded in deferred-items.md; out of scope)
- `gsd_run` CLI was unavailable; state updates applied by direct edits (per dispatch note)

## Deviations from Plan

None — plan executed exactly as written. (Minor liberty: added a 4th MAIL_REPLY_TO test pinning bareAddress `<addr>` normalization — verify-only hardening within the same behavior contract, Rule-2-consistent.)

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: test/email-outbox.test.mjs (4 new MAIL_REPLY_TO tests), test/compose-config.test.mjs (repo-prefix test)
- FOUND: docker-compose.yml `:latest` line; DEPLOY.md MAIL_REPLY_TO row + §10 tag-convention section
- FOUND: SEED-261130 shipped status; census/sweep outputs above
- FOUND: commits 2bf36e9e, 4d9fac87, 3f33f9f0 (3 commits from ledger base b7a64b89)
