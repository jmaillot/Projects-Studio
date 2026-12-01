---
phase: 134-docs-triage-wiki-content-structure
plan: 03
subsystem: docs
tags: [docs, deploy, refresh, test-pins]
requires: [134-01]
provides:
  - refreshed docs/DEPLOY.md (WIKI-16) with all four test pins green
  - per-section review notes (below) consumed by plan 05's triage record
affects: [134-05 (triage), 134-07+ (derived deploy wiki pages)]
tech-stack:
  added: []
  patterns: [verify-then-edit doc refresh, pin-test gate after each edit batch]
key-files:
  created: []
  modified:
    - docs/DEPLOY.md
decisions:
  - 'MAIL_REPLY_TO deliberately NOT documented in DEPLOY.md: it exists only in server.js:38 header comment and is never read by the code — documenting it would document a non-existent feature (reported as deferred finding)'
  - '§13 and the whole OIDC operator surface left byte-identical (pin discipline); review confirmed them current'
metrics:
  duration: ~40 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 26000
  tasks: 1
  commits: 1
commits: 1
plan_head_before: a03313dd
plan_head_after: e9fe006d
---

# Phase 134 Plan 03: DEPLOY.md Refresh (WIKI-16) Summary

**One-liner:** section-by-section review of the 2111-line deploy guide against the current app; 4 stale spots corrected, all four test pins and the full suite green.

## What Was Built

`docs/DEPLOY.md` reviewed section 0–22 against the running code (server.js consts, domains.js, oidc.js pins, mcp.js, Dockerfile, docker-compose.yml, .env.example, scripts/, package.json). Corrections (content only — no renumbering, no pinned-anchor rephrasing, file stays at `docs/DEPLOY.md`):

1. **§4 deploy key / clone (stale):** repository renamed — `--repo jmaillot/projects` → `jmaillot/gr8r`, clone URL `projects-github:jmaillot/projects.git` → `…/gr8r.git` (verified via `git remote -v`).
2. **§5 admission doors (stale):** doc claimed "no suffix or wildcard matching is performed", but `domains.js` (UAT G-75-5 follow-up) treats a lone `*` as an explicit allow-every-domain wildcard, and `.env.example:51` documents it. Prose corrected to keep the exact-membership rule (no suffix matching) while acknowledging the `*` wildcard; the boot-log `domains: door matrix` explanation now documents the `*` state (`domainListLog`, server.js:14749).
3. **§6 boot-log example (stale):** "projects studio listening on …" → actual log casing `Projects Studio listening on http://0.0.0.0:8080` (server.js:14736).
4. **§20 S3 destination (stale ×2):** enable gate is **three** env vars (`S3_BUCKET` + `S3_ACCESS_KEY_ID` + `S3_SECRET_KEY`, server.js:402), not "two"; and `S3_ENDPOINT` is **optional** — absent = AWS native host derived from `S3_REGION` (server.js:218–226, .env.example:220). Table row and prose corrected.

## Per-Section Review Notes (for plan 05 triage)

| Section | Verdict |
|---|---|
| §0 What you need | current (Docker 24+, Traefik labels match docker-compose.yml) |
| §1–3 DNS/Docker/firewall | current |
| §4 Get the code | **stale → fixed** (repo renamed to gr8r) |
| §5 Configure + OIDC three-mode surface | **stale ×2 → fixed** (domain wildcard; doors matrix log); OIDC operator surface (modes, activation, boot validation, checklists, env matrix, PKCE rationale, AADSTS table, rotation runbooks) verified current — UAT-dated 2026-12-01, test-pinned, untouched |
| §6 Start it | **stale → fixed** (boot log casing) |
| §7 First-run checks | current (cookie attrs, set-password CLI verified) |
| §8 Accounts/workspaces/SMTP | current (verified against server.js CLI flags, SMTP vars; MAIL_REPLY_TO deliberately omitted — see deferred) |
| §9 Backups (legacy --backup vs in-app v1) | current |
| §10 Updates/rollback | current |
| §11 Troubleshooting | current |
| §12 Operational limits | current (CSP Google Fonts verified server.js:13858) |
| §13 Key custody & rotation | current, byte-exact — test-executed commands untouched (totp-rewrap green) |
| §14 Postgres | current (`npm run db:init`, `--db-init`, copy-sqlite-to-pg.mjs verified) |
| §15 MCP | current (`psk_live_`, protocolVersion 2025-06-18 verified) |
| §16 VAPID | current (env names + custody semantics verified server.js:2519–2554) |
| §17 Webhooks | current (8 event types verified webhook-events.js) |
| §18 PWA | current |
| §19 Archive location/volume | current |
| §20 S3 destination | **stale ×2 → fixed** (3-var gate; optional endpoint) |
| §21 FTP destination + SMB | current (env vars verified server.js:236–283; §21 numbering preserved — backup e2e tests reference it) |
| §22 FTPS hardening | current |
| Appendix Traefik | current (v3.6 pin) |

## Tasks Completed

| Task | Name | Commit |
|------|------|--------|
| 1 | Refresh DEPLOY.md without breaking test pins | e9fe006d |

## Verification

- Pin tests after the edit batch: `node --test test/oidc-docs.test.mjs test/totp-rewrap.test.mjs test/restore-created-by.test.mjs test/backup-smb-e2e.test.mjs test/backup-ftp-e2e.test.mjs` — 33 pass, 0 fail (6 skipped = docker-gated e2e, expected).
- Full `npm test`: **2946 pass, 0 failures** (32 skipped/todo) — baseline unchanged.
- Section numbering 0–22 intact; file still `docs/DEPLOY.md` (src/pages/auth.js:78 and .env.example pointers valid).

## Deviations from Plan

None — plan executed as written. One in-flight correction: `MAIL_REPLY_TO` was briefly added to the §8 SMTP block, then **reverted** when verification showed the var is never read by the code (server.js:38 header comment only). Recording a non-existent variable would have introduced a fresh inaccuracy.

## Deferred Issues (out of plan scope — DEPLOY.md-only)

- **server.js:36–38 header comment lists `MAIL_REPLY_TO`** but no code reads it. Either implement the Reply-To seam or drop the header line. (Also absent from .env.example.)
- **docker-compose.yml still pins `image: projects-studio:1.1.1`** while package.json is 3.16.0 — not a doc issue, but the compose image tag looks stale for operators pulling fresh builds. Flagged for the owner; not touched (other plans' scope).

## Known Stubs

None — no placeholders introduced.

## Self-Check: PASSED

- [x] docs/DEPLOY.md modified and committed (e9fe006d), still 0–22 numbering, 2112 lines
- [x] Pin tests green post-edit (33 pass / 0 fail)
- [x] npm test baseline: 0 failures
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
