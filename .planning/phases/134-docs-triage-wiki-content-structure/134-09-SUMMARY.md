---
phase: 134-docs-triage-wiki-content-structure
plan: 09
subsystem: docs-wiki
tags: [docs, wiki, deploy, derive, fidelity, rotation, postgres]
requires: ["134-03 (refreshed DEPLOY.md — canonical source)", "134-05 (outline — slugs/orders authoritative)", "134-01 (front-matter schema + structure test)"]
provides:
  - 7 Developer/Admin Guide ops slugs (EN + FR pairing stubs): deploy-updates-rollback, deploy-troubleshooting-limits, deploy-key-custody-totp, postgres-backend, deploy-vapid-push, deploy-webhooks, deploy-pwa
  - single merged postgres-backend page (DEPLOY §14 + POSTGRES.md TLS 3-mode quick-start folded in)
  - byte-exact TOTP/envelope rotation runbook copy (§13, 35 fenced lines verified identical)
affects: ["134-10 (mcp-* pages)", "134-11 (coverage gate)", "134-12 (FR mirrors — replaces the stubs)", "135 (serving)"]
tech-stack:
  added: []
  patterns: [derived-copy discipline with drift-note comments, byte-exact fenced-line fidelity, single-page merge with cross-links instead of duplication]
key-files:
  created:
    - docs/wiki/en/deploy-updates-rollback.md
    - docs/wiki/en/deploy-troubleshooting-limits.md
    - docs/wiki/en/deploy-key-custody-totp.md
    - docs/wiki/en/postgres-backend.md
    - docs/wiki/en/deploy-vapid-push.md
    - docs/wiki/en/deploy-webhooks.md
    - docs/wiki/en/deploy-pwa.md
    - docs/wiki/fr/deploy-updates-rollback.md
    - docs/wiki/fr/deploy-troubleshooting-limits.md
    - docs/wiki/fr/deploy-key-custody-totp.md
    - docs/wiki/fr/postgres-backend.md
    - docs/wiki/fr/deploy-vapid-push.md
    - docs/wiki/fr/deploy-webhooks.md
    - docs/wiki/fr/deploy-pwa.md
  modified: []
decisions:
  - "'development' slug NOT rewritten: plan 134-01's scaffold already committed docs/wiki/{en,fr}/development.md (order 100) — outline deviation adopted, 7th task slug satisfied by the existing page"
  - "FR pairing stubs written for the 7 new slugs (134-06 precedent) — the structure test's 1:1 pairing requirement leaves no other option; marked STUB (134-09) pointing at plan 134-12"
  - "postgres-backend merges DEPLOY §14 + POSTGRES.md (sslmode table + 3-mode Docker recipe); overlap (fail-closed, quick start, backups) stated once with cross-links — Pitfall 4"
  - "deploy-troubleshooting-limits covers §11–§12 only; §19 has no symptom table (plan text inaccuracy) — restore symptoms cross-link to deploy-backups-restore, no duplication"
  - "Task 2's inline verify script bounded §13 at end-of-file; corrected to bound at the next '## ' heading (§13 alone, per the task's own 'all code-fence lines in DEPLOY §13' intent)"
metrics:
  duration: ~35 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 13500
  tasks: 2
  commits: 2
commits: 2
plan_head_before: c759b76f
plan_head_after: d41f37ff
---

# Phase 134 Plan 09: Developer Guide Ops Pages EN Pass (WIKI-03/04) Summary

**One-liner:** seven DEPLOY/POSTGRES-derived operations pages written in EN (updates/rollback, troubleshooting/limits, byte-exact key-custody & TOTP rotation runbook, merged single-page Postgres backend, VAPID, webhooks, PWA) plus FR pairing stubs, with all 35 §13 fenced lines verified byte-identical to the canonical runbook.

## What Was Built

### Task 1 — 7 EN ops pages + FR stubs (commit 6ef0ba4c)

| Order | Slug | Source | Notes |
|-------|------|--------|-------|
| 7 | `deploy-updates-rollback` | DEPLOY §10 | update sequence + rollback commands verbatim; cross-links to backups-restore |
| 8 | `deploy-troubleshooting-limits` | DEPLOY §11–§12 | symptom table, `unable to open database file` fix, account-listing one-liner, full operational-limits list |
| 9 | `deploy-key-custody-totp` | DEPLOY §13 | ONE complete runbook page — generation/injection, key-id discovery, rotation, D-K7 no-re-wrap recovery, zero-stale-envelope query, rollback, retirement, compromise guidance — copied byte-exact (35 fenced lines) |
| 10 | `postgres-backend` | DEPLOY §14 + POSTGRES.md | single merged page: fail-closed boot, auto schema/migrations, `db:init`, compose profile quick-start, DSN-as-secret, TLS 3-mode table + per-mode Docker recipe, SQLite→PG copy runbook, pg_dump backups |
| 11 | `deploy-vapid-push` | DEPLOY §16 | key creation, restart behavior, env override, fail-absent, rotation, single-instance rule |
| 12 | `deploy-webhooks` | DEPLOY §17 | Teams-only target, 8 event types, delivery/retry semantics, HMAC signature, SSRF guard |
| 13 | `deploy-pwa` | DEPLOY §18 | root-domain-only, iOS limits, strictly-online stance, sw.js pin, Lighthouse checklist; links to user-guide pwa-install |

The plan's 8th slug `contributing-development` was satisfied by the existing `development` page (scaffolded by 134-01, outline deviation recorded in 134-05) — not rewritten.

FR mirrors are stubs per the pairing-test requirement, each carrying the `<!-- STUB (134-09) -->` marker pointing at plan 134-12 (134-06 precedent).

### Task 2 — rotation-command fidelity (verify-only, no commit needed)

Section-bounded check: every non-empty fenced line in DEPLOY §13 (35 lines) present byte-identically in `docs/wiki/en/deploy-key-custody-totp.md` → `rotation-fidelity-ok`. Exactly one postgres wiki page exists in the corpus (`postgres-backend.md`, both languages). Canonical files untouched (`git status` clean; totp-rewrap + restore-created-by pin tests green — 17 pass / 0 fail).

## Verification

- `node --test test/wiki-structure.test.mjs` — 6 pass / 0 fail / 1 skip (coverage pending, sentinel absent).
- `node --test test/totp-rewrap.test.mjs test/restore-created-by.test.mjs` — 17 pass / 0 fail (DEPLOY.md pins untouched).
- §13 fidelity check — `rotation-fidelity-ok (35 fenced lines)`; single postgres page confirmed.
- Full `npm test`: **2979 tests, 2946 pass, 0 fail, 33 skipped** — documented baseline holds.

## Deviations from Plan

**1. [Rule 1 - Bug] Task 2's verify script over-captured §13→EOF**
- **Found during:** Task 2
- **Issue:** the inline script slices from `## 13` to end of file, which would demand every fenced line of §14–§22 inside the key-custody page — unsatisfiable and contrary to the stated intent ("all code-fence lines in DEPLOY §13").
- **Fix:** bounded the section at the next `^## ` heading (§14). Check green: 35 fenced lines, zero drift.
- **Files modified:** none (verify-only correction).

**2. [Rule 3 - Blocking] 8th slug (`contributing-development`) not written — already exists**
- **Found during:** Task 1
- **Issue:** plan 134-01's scaffold committed `docs/wiki/{en,fr}/development.md`; the outline (134-05) already adopted that slug as a recorded deviation.
- **Fix:** left the existing page untouched; plan's 8-page target satisfied by 7 new pages + the existing `development` page.
- **Files modified:** none.

**3. [Rule 2 - Critical] FR pairing stubs required (134-06 precedent)**
- **Issue:** the structure test's 1:1 EN/FR pairing fails the moment EN-only slugs land; the plan deferred FR to plan 12 but did not account for the pairing test.
- **Fix:** 7 FR stub pages with valid front-matter, `STUB (134-09)` markers, pointer to the EN page and to plan 134-12.
- **Files modified:** docs/wiki/fr/{deploy-updates-rollback,deploy-troubleshooting-limits,deploy-key-custody-totp,postgres-backend,deploy-vapid-push,deploy-webhooks,deploy-pwa}.md — commit 6ef0ba4c.

## Concurrent-executor note

While this plan ran, a parallel executor (plan 134-10, commit d41f37ff naming sweep + mcp-* pages) committed on the same tree. Mid-flight, the wiki pairing test transiently failed (one language's mcp slugs present before the other's); after 134-10's write pass settled, the suite returned to 6 pass / 0 fail. This plan's own slugs were 1:1 paired at every check.

## Known Stubs

| Stub | File | Reason |
|------|------|--------|
| FR mirror stubs (×7) | docs/wiki/fr/{deploy-updates-rollback,deploy-troubleshooting-limits,deploy-key-custody-totp,postgres-backend,deploy-vapid-push,deploy-webhooks,deploy-pwa}.md | FR pass delegated to plan 134-12 (per plan constraints); stubs carry the `STUB (134-09)` marker |

## Self-Check: PASSED

- [x] 14 files created (7 EN pages + 7 FR stubs); commits 6ef0ba4c present in `git log`
- [x] Structure test green; pin tests green; §13 fidelity check green (35/35 fenced lines byte-identical)
- [x] Single postgres wiki page; canonical DEPLOY.md/POSTGRES.md byte-unchanged
- [x] Full `npm test`: 0 failures (baseline holds)
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
- [x] SUMMARY.md committed
