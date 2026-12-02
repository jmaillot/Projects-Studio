---
phase: 134-docs-triage-wiki-content-structure
plan: 05
subsystem: docs-planning
tags: [triage, wiki-outline, coverage-gate, sentinel]
requires: ["134-02 (README refresh)", "134-03 (DEPLOY refresh)", "134-04 (MCP/POSTGRES/templates refresh)"]
provides:
  - 134-TRIAGE.md — every docs/ file + README classified (wiki-content / internal / gap), completeness-checked by script
  - 134-OUTLINE.md — ordered bilingual inventory: 13 user-guide + 17 developer-guide slugs + fresh Home
  - test/wiki-structure.test.mjs extended with sentinel-gated coverage assertions (134-COVERAGE-GATE)
affects: ["134-06..134-10 (write pages against the outline)", "134-11 (commits the sentinel, hard-enforces coverage)", "135 (serves the corpus)"]
tech-stack:
  added: []
  patterns: [sentinel-gated test enforcement, verify-then-write planning artifacts]
key-files:
  created:
    - .planning/phases/134-docs-triage-wiki-content-structure/134-TRIAGE.md
    - .planning/phases/134-docs-triage-wiki-content-structure/134-OUTLINE.md
  modified:
    - test/wiki-structure.test.mjs
decisions:
  - "project-templates.md reconciliation explicit: research grouped it under Developer/Admin, its content lands as the User Guide templates page (§import feeds templates.md) — recorded in TRIAGE and outline"
  - "Wiki Home (index.md) excluded from coverage slug lists: fresh writing per D-10, its front-matter section wiring decided at write time (plans 06/07)"
  - "Dev slug 'development' adopted from plan-01 scaffold instead of plan's suggested 'contributing-development' — renaming a test-validated scaffolded page would break EN/FR pairing for no gain"
metrics:
  duration: ~20 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 32000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: baa81d11
plan_head_after: 3f232010
---

# Phase 134 Plan 05: Triage Record + Wiki Outline + Coverage Gate Summary

**One-liner:** every docs/ file + README classified in a script-completeness-checked triage record, a 30-slug ordered bilingual wiki outline (13 user-guide + 17 developer-guide + fresh Home), and sentinel-gated coverage assertions wired into the structure test (green now, hard-fail at the plan-11 phase gate).

## What Was Built

### Task 1 — 134-TRIAGE.md (commit 7e160514)

Classification of all 11 entries in `docs/` + README.md against the post-refresh corpus (line counts re-checked live: DEPLOY 2114, MCP 2515, seam 1266):

| Disposition | Files |
|---|---|
| wiki-content (dev) | DEPLOY.md (12 derived pages), MCP.md (3 per language, FR 1–1265 / EN 1266–2515), POSTGRES.md (folded into one `postgres-backend` page), DEVELOPMENT.md |
| wiki-content (user) | project-templates.md → **User Guide `templates` page** (explicit reconciliation, checker INFO), README.md **per-section only** (D-10: feature list → user intro, deploy → dev intro, fork/structure/CI internal; wiki Home is fresh writing, NOT README-derived) |
| internal | MCP-IDEAS.md (partially consumed by history), MCP-TEMPLATE-PROMPT.md, notification-audit.md (frozen audit), i18n-fr-glossary.md (FR terminology source, not a page), preview.png, docs/wiki/ (target dir, listed for ls-completeness) |
| gap | No end-user documentation exists — User Guide is new writing from the running app |

D-09 (derived copies, originals canonical + test-pinned), D-08 (SSO operator content dev-guide-only) and ruling 11 (triage ran on refreshed sources) recorded in the notes. `<automated>` verify green: `triage-complete`.

### Task 2 — 134-OUTLINE.md + sentinel-gated coverage (commit 3f232010)

**Outline:** ordered tables with slug / EN title / FR title / section / order / source.
- User Guide (13 content slugs + index): getting-started, workspace-navigation, projects-and-views, tasks, members-roles, teams, notifications-inbox, search-command-palette, favorites-my-tasks, templates, settings, keyboard-shortcuts, pwa-install. Every page maps to the verified surface (18 nav routes, 7 views + saved views, 19 SET_NAV sections) — nothing invented, nothing orphaned. SSO absent by construction.
- Developer/Admin Guide (17 slugs): deploy-quickstart, deploy-proxy-dns, deploy-sso-oidc (three-mode operator surface, documentation-only per D-08), deploy-first-run-accounts, deploy-backups-restore, deploy-backup-destinations, deploy-updates-rollback, deploy-troubleshooting-limits, deploy-key-custody-totp (byte-exact runbook), postgres-backend (POSTGRES folded in, single page), deploy-vapid-push, deploy-webhooks, deploy-pwa, mcp-connect-agent, mcp-concepts, mcp-command-manual (61 tools), development. DEPLOY §0–§22 fully mapped.
- Home (index.md) listed separately: fresh writing per D-10, written by plans 134-06/07.

**Test extension:** `REQUIRED_USER_SLUGS` (13) + `REQUIRED_DEV_SLUGS` (17) asserted only when `.planning/phases/134-docs-triage-wiki-content-structure/134-COVERAGE-GATE` exists. Without it: skip with "coverage pending" note. With it: hard-fail listing every missing slug per language and per section.

## Deviations from Plan

**1. [Rule 3 - Blocking] Dev guide slug `contributing-development` → `development`**
- **Found during:** Task 2 outline writing
- **Issue:** plan 134-01's scaffold already committed `docs/wiki/{en,fr}/development.md` with valid paired front-matter; the plan's suggested slug would require renaming a test-validated page.
- **Fix:** outline + coverage list adopt the existing `development` slug; deviation recorded in 134-OUTLINE.md.
- **Files modified:** 134-OUTLINE.md, test/wiki-structure.test.mjs (coverage list)
- **Commit:** 3f232010

## Verification

- Task 1 `<automated>`: `triage-complete` (all `ls docs/` entries + README present; reconciliation present).
- Task 2 `<automated>`: `outline-complete`; `node --test test/wiki-structure.test.mjs` → 6 pass / 0 fail / 1 skipped (coverage pending).
- Sentinel spot-check (not committed): with sentinel → 1 fail listing 87 missing pages; sentinel removed → green again.
- Full `npm test` baseline: **2979 tests, 2946 pass, 0 fail, 33 skipped** — documented baseline holds.

## Self-Check: PASSED

- [x] 134-TRIAGE.md committed (7e160514); completeness check `triage-complete` green
- [x] 134-OUTLINE.md + test extension committed (3f232010); outline check `outline-complete` green
- [x] Structure test green without sentinel (6 pass / 1 skip "coverage pending"); hard-fails with sentinel (spot-check, sentinel removed)
- [x] Full `npm test`: 0 failures
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
- [x] SUMMARY.md committed below
