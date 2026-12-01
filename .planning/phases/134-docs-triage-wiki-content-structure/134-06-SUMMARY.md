---
phase: 134-docs-triage-wiki-content-structure
plan: 06
subsystem: docs-wiki-user-guide
tags: [user-guide, wiki-en, fresh-writing, app-verified]
requires: ["134-01 (scaffold + front-matter schema)", "134-02 (README refresh)", "134-05 (triage + outline)"]
provides:
  - docs/wiki/en/ complete User Guide EN pass: fresh Home (index.md, order 0) + 13 user-guide slugs, orders 1–13 per the outline
  - FR pairing stubs (14) so the 1:1 slug-pairing test stays green until plan 134-07 replaces them
affects: ["134-07 (FR pass replaces the stubs)", "134-11 (coverage gate)", "135 (serves the corpus)"]
tech-stack:
  added: []
  patterns: [app-verified prose, pairing-stub placeholder, zero-dependency docs]
key-files:
  created:
    - docs/wiki/en/index.md
    - docs/wiki/en/getting-started.md
    - docs/wiki/en/workspace-navigation.md
    - docs/wiki/en/projects-and-views.md
    - docs/wiki/en/tasks.md
    - docs/wiki/en/members-roles.md
    - docs/wiki/en/teams.md
    - docs/wiki/en/notifications-inbox.md
    - docs/wiki/en/search-command-palette.md
    - docs/wiki/en/favorites-my-tasks.md
    - docs/wiki/en/templates.md
    - docs/wiki/en/settings.md
    - docs/wiki/en/keyboard-shortcuts.md
    - docs/wiki/en/pwa-install.md
    - docs/wiki/fr/{14 pairing stubs}
  modified: []
decisions:
  - "Slugs follow 134-OUTLINE.md (workspace-navigation, members-roles, settings), not the plan's files_modified variants (workspace-home-navigation, members-and-roles, settings-walkthrough) — the outline + test REQUIRED_USER_SLUGS are the authoritative slug list"
  - "FR pairing stubs added (one per EN page) — Rule 3: the wiki-structure pairing test hard-requires EN and FR slug sets to be 1:1, so an EN-only corpus cannot pass; stubs are marked STUB (134-06) and point to the EN original, to be replaced by 134-07"
  - "Wiki Home front-matter wired as section: user-guide, order: 0 (the write-time decision 134-05 deferred to this plan)"
metrics:
  duration: ~45 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 46000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 9dab211f
plan_head_after: 3df84ccf
---

# Phase 134 Plan 06: User Guide EN Pass Summary

**One-liner:** the complete EN User Guide — fresh wiki Home + 13 user-guide pages written new from the running app (18 nav routes, 7 views, 19 SET_NAV sections, real shortcuts) — with FR pairing stubs keeping the structure test's 1:1 pairing green until plan 07's FR pass.

## What Was Built

### Task 1 — Core four EN pages (commit 1ca7e6cf)

- **getting-started**: sign-up → email verification → onboarding wizard (use case → workspace name/URL) → first project → invite. Regular accounts only (D-08: no SSO UI invented).
- **workspace-navigation**: sidebar, Home, and the shared routes table (My Tasks, Inbox, Favorites, Notifications, Search, Overview, Dashboard, Activity, Archive), Help & resources pointer, G-then-key jumps.
- **projects-and-views**: create/organize, visibility, the six views (Board, List, Table, Calendar, Timeline, Files) + Overview + saved views (Save current…/Replace).
- **tasks**: statuses 1–5 (Backlog/To Do/In Progress/Review/Done), priority, assignee/team pickers, labels, milestones, dates, estimates, Blocked-by dependencies, subtasks (5-level nesting, inherited dates), comments with @mentions, bulk actions, archive.
- + 4 FR pairing stubs.

### Task 2 — Remaining 9 EN pages + fresh Home (commit e6705df4)

- **index.md** written FRESH (D-10, not README-derived): two-guide orientation + where to start. Front-matter: section user-guide, order 0.
- **members-roles** (invite links/email, four roles with their in-app descriptions, My access, Governance), **teams**, **notifications-inbox** (Inbox conversation view, email toggles incl. 08:00 daily digest, web push per-device with Send test, unsubscribe, mention settings), **search-command-palette** (Ctrl+K three-mode palette, Tab mode switch, / Search page with Recent + via-subtask excerpts), **favorites-my-tasks**, **templates** (six built-in starters, hide-starters, due offsets, **Import .md** restating the §import format from docs/project-templates.md identically), **settings** (all 19 SET_NAV sections covered — mechanically checked), **keyboard-shortcuts** (from SHORTCUTS in src/overlays/modals.js + src/actions/keyboard.js), **pwa-install** (install banner, iOS hint, standalone, push note).
- + 10 FR pairing stubs.

### Task 3 — Cross-verification sweep (commit 3df84ccf)

Swept all 14 EN pages against src/. Found and fixed one invented claim (Rule 1): Favorites holds **projects and tasks** (src/pages/favorites.js reads `p.fav` / `t.fav`), not saved views — corrected in workspace-navigation.md, favorites-my-tasks.md and projects-and-views.md. Structure test, SSO fence, order uniqueness and the 19/19 settings-coverage check all green.

## Deviations from Plan

**1. [Rule 3 - Blocking] FR pairing stubs added**
- **Found during:** Task 1 verify
- **Issue:** the plan says "FR pass is plan 07's job — do NOT write FR pages", but `test/wiki-structure.test.mjs` asserts EN and FR slug sets are exactly 1:1; adding any EN page without an FR counterpart fails the verify.
- **Fix:** one minimal FR stub per EN page (locked front-matter + pointer to the EN original, marked STUB 134-06). Plan 134-07 replaces them with real FR content (FR templates page adapts the FR original of project-templates.md per the triage reconciliation).
- **Files modified:** docs/wiki/fr/*.md (14 stubs)
- **Commits:** 1ca7e6cf, e6705df4

**2. [Deviation - documented] Slugs follow the outline, not the plan's file list**
- The plan's front-matter `files_modified` names `workspace-home-navigation`, `members-and-roles`, `settings-walkthrough`; the authoritative slug list (134-OUTLINE.md + test REQUIRED_USER_SLUGS, declared authoritative by the plan brief) uses `workspace-navigation`, `members-roles`, `settings`. The outline slugs were used; no test change needed.

## Verification

- `node --test test/wiki-structure.test.mjs`: 6 pass / 0 fail / 1 skip (coverage pending — sentinel not armed) after every task.
- Settings-coverage node check: `settings-complete` (19/19 ids present).
- SSO fence: green — no operator markers in any user-guide page; index.md's one-sentence mention that the Developer Guide covers SSO/OIDC is a pointer, not operator content.
- `grep -rln "user-guide" docs/wiki/en/*.md | wc -l` → 14/14.
- Full `npm test` baseline: **2979 tests, 2946 pass, 0 fail, 33 skipped** — documented baseline holds.

## Known Stubs

The 14 FR pages under `docs/wiki/fr/` are deliberate pairing stubs (marked `STUB (134-06)`), resolved by plan 134-07. This is the documented plan-level arrangement, not an omission.

## Self-Check: PASSED

- [x] 14 EN pages + 14 FR stubs exist with valid front-matter; orders 0–13 unique in user-guide
- [x] Commits 1ca7e6cf, e6705df4, 3df84ccf present in git log
- [x] Structure test green; full npm test baseline holds (0 failures)
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
- [x] SUMMARY.md committed below
