---
phase: 134-docs-triage-wiki-content-structure
plan: 02
subsystem: docs
tags: [readme, docs-refresh, wiki-16]
requires: ["134-01 (triage/RESEARCH — end-user surface)"]
provides: ["README.md fully rewritten against the current app"]
affects: ["phase-135 wiki content derivation (README is repo-internal only, ruling 10)"]
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified:
    - README.md
decisions:
  - "Feature list built from verified surface: src/locales/en.json nav.route.* (home/inbox/mytasks/favorites/notifications/search/overview/dashboard/projects), src/pages/*.js, src/views/*.js (overview/board/list/table/calendar/timeline/files) — no aspirational features"
  - "Quickstart/install mirror docs/DEPLOY.md §0–§8 facts verbatim (env vars PRJSTUDIO_HOST/ADMIN_*/WORKSPACE_*/ALLOW_SIGNUP/SEED_DATA, docker compose up -d --build, /api/health, ports 80/443 public, :8080 internal, --add-user CLI); DEPLOY.md itself untouched (pin-race avoidance with 134-03)"
  - "Fork-notice/upstream GitHub URLs kept as historical references only, never load-bearing (D-01); local-dev section added (Node 24, .nvmrc)"
metrics:
  duration: ~25 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 22000
  tasks: 1
  commits: 1
plan_head_before: 040d9241
plan_head_after: d1e94d45
commits: 1
---

# Phase 134 Plan 02: README Full Rewrite Summary

**Full README.md rewrite against the verified app surface (WIKI-16, ruling 11):** features traceable to src/, quickstart/install mirroring DEPLOY §0–§8, hero image preserved.

## What was done

- **Task 1 — Rewrite README.md (commit d1e94d45):** Replaced the 148-line README with a restructured version: What-it-is, verified feature list, Quickstart (env vars + two commands + CLI), Install (self-hosted / local dev / demo mode), Data & backends, fork-comparison table, project structure, CI, documentation pointer.
- Every feature claim verified before writing:
  - Nav routes from `src/locales/en.json` `nav.route.*`: home, inbox, my tasks, favorites, notifications, search, overview, dashboard, projects — favorites **added** to the feature list (page exists: `src/pages/favorites.js`; old README omitted it).
  - Project views from `src/views/` + `src/pages/project.js` tab list: overview, board, list, table, calendar, timeline, files (7 views; old README said 6, missing overview).
  - Members/teams/invitations (`src/pages/members.js`, `features/`), templates, saved views (`src/views/savedViewsUi.js`), webhooks (`src/overlays/webhooks-settings.js`), MCP 35 tools + `integrations/` (opencode, claude-code, deepseek-harness), admin/governance + operator console, backups (S3/FTP/FTPS destinations per DEPLOY §18–§22) — all present.
  - Quickstart/install mirror DEPLOY §0–§8 exactly: `PRJSTUDIO_HOST`, `ADMIN_EMAIL/PASSWORD`, `WORKSPACE_NAME/SLUG`, `ALLOW_SIGNUP=false`, `SEED_DATA`; `cp .env.example .env` → `docker compose up -d --build` → `curl /api/health`; ports 80/443 open, container publishes no host port (internal `:8080`); `node server.js --add-user`.
- Constraints honored: `preview.png` hero kept; `docs/DEPLOY.md` untouched (verified `git diff --stat` empty); no wiki integration links; `src/shell/layout.js` untouched; fork/upstream GitHub URLs kept only as historical references, never load-bearing (D-01).

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- `<automated>` verify: `ok` (Install/Quickstart/features sections present, length fine).
- `npm test`: **2978 tests, 2946 pass, 0 fail**, 32 skipped — documented-failure baseline holds.
- `docs/DEPLOY.md` unmodified (empty diff).

## Commits

- `d1e94d45` — docs(134-02): fully rewrite README.md against the current app (WIKI-16, ruling 11)

## Self-Check: PASSED

- [x] README.md rewritten (105 insertions, 46 deletions vs previous)
- [x] Commit d1e94d45 exists in git log
- [x] docs/DEPLOY.md untouched; STATE.md/ROADMAP.md untouched (orchestrator-owned)
