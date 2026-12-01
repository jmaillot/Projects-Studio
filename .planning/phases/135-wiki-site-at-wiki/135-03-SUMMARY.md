---
phase: 135-wiki-site-at-wiki
plan: 03
subsystem: wiki-content
tags: [docs, wiki, links, content]
requires: [135-01]
provides: [zero dead repo-relative links in wiki corpus]
affects: []
key-files:
  created: []
  modified:
    - docs/wiki/en/development.md
    - docs/wiki/en/templates.md
    - docs/wiki/fr/development.md
    - docs/wiki/fr/templates.md
decisions:
  - "`../../DEPLOY.md` → deploy-quickstart.md (closest wiki deploy guide); `../../POSTGRES.md` → postgres-backend.md; `../../project-templates.md` → templates.md (same-file)"
  - Link text matched to target front-matter titles (EN/FR); dropped `docs/…` backtick labels as no longer meaningful in wiki context
metrics:
  duration: ~10 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 12000
  tasks: 1
  commits: 1
---

# Phase 135 Plan 03: Rewrite dead repo-relative wiki links Summary

Rewrote all 6 `](../../…)` links in the wiki corpus to existing wiki slugs (`](slug.md)` form the renderer rewrites to `/wiki/{lang}/slug`), leaving zero dead repo-relative links.

## What Was Done

- **en/development.md + fr/development.md** (lines 13-14): `docs/DEPLOY.md` → [deploy-quickstart](Self-Hosting Quick Start / Auto-hébergement : démarrage rapide); `docs/POSTGRES.md` → [postgres-backend](Postgres Backend / Backend Postgres). Prose adjusted minimally ("read the … guide").
- **en/templates.md + fr/templates.md** (lines 77/80): `docs/project-templates.md` → [Templates / Modèles](templates.md) — the wiki templates page itself (the template-import format details live there).
- No other content changed; no hardcoded GitHub URLs; FR files link with FR link text; slugs are 1:1 paired (same filename both languages).

## Verification

- `grep -rEn '\]\(\.\./\.\./' docs/wiki/ | wc -l` → **0**
- `node --test test/wiki-structure.test.mjs test/wiki-site.test.mjs` → 30 pass / 0 fail (D-01 and D-08 fences green)
- `npm test` clean run → **3002 tests / 0 fail** (baseline holds)
- `git diff` confined to the four corpus files, link lines only

## Deviations from Plan

None — plan executed exactly as written.

**Observation (out of scope, logged):** one `npm test` run showed 2 intermittent failures in `test/restore-overwrite.test.mjs` (flaky; pass on re-run, 0 fail in the clean final run). Not caused by this plan; corpus-only change.

## Commits

- d56b95ba: docs(135-03): rewrite 6 dead repo-relative wiki links to wiki slugs

## Self-Check: PASSED

- 4 corpus files modified and committed (d56b95ba verified in git log)
- Scoped grep gate = 0 verified
- Both wiki suites green; npm test baseline holds
