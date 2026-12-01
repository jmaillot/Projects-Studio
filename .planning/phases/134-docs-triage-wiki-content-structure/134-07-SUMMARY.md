---
phase: 134-docs-triage-wiki-content-structure
plan: 07
subsystem: docs-wiki-user-guide-fr
tags: [user-guide, wiki-fr, translation, glossary-conformant, app-verified]
requires: ["134-06 (EN pass — the mirrored source)", "134-01 (scaffold + front-matter schema)", "docs/i18n-fr-glossary.md (terminology)"]
provides:
  - docs/wiki/fr/ complete User Guide FR pass: fresh Home (index.md, order 0) + 13 user-guide slugs mirroring the EN pass slug-for-slug, section-for-section (D-05)
  - 1:1 EN↔FR slug pairing restored (WIKI-04)
affects: ["134-11 (coverage gate)", "135 (serves the corpus)"]
tech-stack:
  added: []
  patterns: [glossary-conformant translation, UI-label-verified prose, D-04 typography]
key-files:
  created: []
  modified:
    - docs/wiki/fr/index.md
    - docs/wiki/fr/getting-started.md
    - docs/wiki/fr/workspace-navigation.md
    - docs/wiki/fr/projects-and-views.md
    - docs/wiki/fr/tasks.md
    - docs/wiki/fr/members-roles.md
    - docs/wiki/fr/teams.md
    - docs/wiki/fr/notifications-inbox.md
    - docs/wiki/fr/search-command-palette.md
    - docs/wiki/fr/favorites-my-tasks.md
    - docs/wiki/fr/templates.md
    - docs/wiki/fr/settings.md
    - docs/wiki/fr/keyboard-shortcuts.md
    - docs/wiki/fr/pwa-install.md
decisions:
  - "Slugs follow the 134-06 EN pass / outline list (workspace-navigation, members-roles, settings), matching plan 07's must_haves artifacts — the plan's files_modified variants (workspace-home-navigation, members-and-roles, settings-walkthrough) were the pre-06 naming"
  - "FR settings page uses one ### per SET_NAV area (24 headings ≥ 19 required) in the same order as the EN page, keeping the 19-area coverage mechanically checkable"
  - "UI labels copied verbatim from src/locales/fr.json, not re-translated (gabarits intégrés, vue enregistrée, Boîte de réception, Panneau latéral, Rouvrir, Marquer comme terminée, Notifications push…)"
  - "Typography applied per glossary D-04 via a throwaway normalizer script (U+2019, NBSP before :, fine NBSP before ;!?, « » padding, …) — outside code fences and inline code"
metrics:
  duration: ~35 min
  completed: 2026-12-01
status: complete
actuals:
  tokens: 26000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 3df84ccf
plan_head_after: 9a6aa3ab
---

# Phase 134 Plan 07: User Guide FR Pass Summary

**One-liner:** the complete FR User Guide — 14 real FR pages replacing the 134-06 pairing stubs, mirroring the EN pass slug-for-slug and section-for-section, glossary-conformant, with UI labels verified against src/locales/fr.json and the D-04 typography rules applied.

## What Was Built

### Task 1 — The 14 FR mirrors (commit 4f7ea3fa)

- **index.md** written fresh (D-10): two-guide orientation, 13-entry FR user-guide table of contents, developer-guide pointer — not translated README content.
- **getting-started, workspace-navigation, projects-and-views, tasks, members-roles, teams, notifications-inbox, search-command-palette, favorites-my-tasks, templates, settings, keyboard-shortcuts, pwa-install**: full FR mirrors of the 134-06 EN pages — same slugs, same sections, same order, same tables, adapted to natural FR documentation prose. Technical identifiers (`kind:`, `+3d`, `####`, `…/w/`) and file paths stay untranslated.
- Terminology per docs/i18n-fr-glossary.md: statuts À faire/En cours/À valider/Terminé, priorités Urgente→Basse, vue enregistrée, jalon, chronologie, tiroir, sous-tâche, échéance, lien d'invitation, résumé quotidien, notification push, vouvoiement, sentence case.
- UI labels verbatim from src/locales/fr.json: Boîte de réception, Tableau de bord, Vue d'ensemble, Archives, Panneau latéral, Table, Assigner à…, Bloquée par, Marquer comme terminée, Rouvrir, Déplacer vers le projet…, Changer de rôle…, Quitter l'espace de travail, Supprimer l'espace de travail, Tout marquer comme lu, Envoyer un test, Navigateur bloqué, Masquer les gabarits intégrés, Importer .md, Enregistrer comme modèle, Installer l'application, Sur l'écran d'accueil, Connexion en deux étapes, Déconnecter les autres sessions, Clés API, plus every settings.nav label.
- SSO fence (D-08) respected: no OIDC operator markers anywhere in the FR user-guide pages; FR index keeps only the pointer sentence about the developer guide's SSO/OIDC coverage.
- No "gr8r" string in any FR page (verified by grep).

### Task 2 — Settings coverage + fence compliance (commit 9a6aa3ab)

- FR settings-walkthrough structured as one `###` section per SET_NAV area: **24 `##`/`###` headings** (≥ 19 required) covering all 19 ids in the EN page's order — `fr-settings-complete: 24`.
- SSO fence re-run across the whole FR corpus: the only marker hits are in `docs/wiki/fr/deploy-sso-oidc.md` (developer-guide section — the fence only applies to user-guide pages, which are clean).
- UI-name sweep found one mismatch: the FR prose said « Enregistrer la vue actuelle… » but fr.json `modal.saveTableView` is « Enregistrer la vue actuelle » (no ellipsis) — fixed (Rule 1).

## Deviations from Plan

**1. [Deviation - documented] Slugs follow the outline/EN-pass naming, not the plan's file list**
- The plan's front-matter `files_modified` names `workspace-home-navigation`, `members-and-roles`, `settings-walkthrough`; the authoritative slug list (134-OUTLINE.md + test REQUIRED_USER_SLUGS, used by the committed EN pass in 134-06) uses `workspace-navigation`, `members-roles`, `settings`. The must_haves artifacts list in this same plan names the outline slugs. Outline slugs used; no test change needed — same reconciliation as 134-06 deviation 2.

No Rules 1–3 fixes beyond the single UI-label correction above; the 14 stubs were replaced as planned.

## Verification

- `node --test test/wiki-structure.test.mjs`: **6 pass / 0 fail / 1 skip** (coverage pending — sentinel not armed) — including the 1:1 EN↔FR pairing assertion, front-matter schema, order uniqueness, GitHub-URL ban, and the SSO fence on FR user-guide pages.
- Settings-coverage node check: `fr-settings-complete: 24` (≥ 19 SET_NAV areas).
- `grep -l "STUB" docs/wiki/fr/{14 user-guide files}` → no matches (stubs fully replaced).
- `grep -rln "gr8r" docs/wiki/fr/` → no matches.
- SSO operator markers in FR corpus: only `deploy-sso-oidc.md` (developer-guide — out of fence scope).
- Full `npm test` baseline: **2946 pass, 0 fail, 33 skipped** — documented baseline holds.

## Known Stubs

None in this plan's scope. (Remaining FR STUB markers in `docs/wiki/fr/` are developer-guide pages owned by plan 134-09/134-12 — out of scope here.)

## Self-Check: PASSED

- [x] 14 FR pages exist with valid front-matter, lang: fr, orders 0–13 mirroring EN
- [x] Commits 4f7ea3fa, 9a6aa3ab present in git log
- [x] Structure test green (pairing + schema + fence); fr-settings coverage 24 ≥ 19
- [x] No "gr8r", no SSO markers, no "gr8r" in FR user-guide corpus; npm test baseline 0 failures
- [x] STATE.md / ROADMAP.md untouched (orchestrator-owned)
- [x] SUMMARY.md committed
