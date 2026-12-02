# Phase 134 — Wiki Content Outline (WIKI-02, WIKI-03)

**Produced by:** plan 134-05, Task 2 · **Date:** 2026-12-01
**Corpus target:** `docs/wiki/{en,fr}/<slug>.md` — front-matter `title`, `section`, `order`, `lang`, `slug` (schema locked in `test/wiki-structure.test.mjs`). `order` is the single ordering authority (filenames are slugs only). Every slug exists in EN and FR; FR follows `docs/i18n-fr-glossary.md`.

Sections: `user-guide`, `developer-guide`.

**Wiki Home:** `docs/wiki/{en,fr}/index.md` — fresh writing, NOT derived from README (D-10). Written by plans 134-06/07; excluded from the coverage-assertion slug lists (its front-matter section wiring is decided at write time).

## User Guide (~14 entries — new writing from the running app, WIKI-02)

Sources: routes from `src/locales/en.json` `nav.route.*` (home/inbox/mytasks/favorites/notifications/search/overview/dashboard/projects/tasks/calendar/timeline/members/teams/activity/settings/archive); 7 project views from `src/views/` (overview, board, list, table, calendar, timeline, files) + saved views; 19 settings sections from `src/pages/settings.js` SET_NAV. No invented features; every route/view/settings section is claimed by exactly one page below.

| Order | Slug | EN title | FR title | Source |
|-------|------|----------|----------|--------|
| 1 | `getting-started` | Getting Started | Premiers pas | New writing (accounts, first login, workspace basics; README feature list → intro framing per D-10) |
| 2 | `workspace-navigation` | Workspace Home & Navigation | Accueil et navigation de l'espace | New writing (home, dashboard, overview, activity, sidebar, help popover) |
| 3 | `projects-and-views` | Projects & Views | Projets et vues | New writing (project lifecycle; the 7 views: overview, board, list, table, calendar, timeline, files; saved views) |
| 4 | `tasks` | Tasks | Tâches | New writing (create/edit, subtasks, dependencies, comments, assignee/team pickers, labels, milestones, start/due dates, archive) |
| 5 | `members-roles` | Members & Roles | Membres et rôles | New writing (members page, role tiers, invitations via links/email — no SSO UI, D-08) |
| 6 | `teams` | Teams | Équipes | New writing (teams page, team membership, team-project assignment) |
| 7 | `notifications-inbox` | Notifications & Inbox | Notifications et boîte de réception | New writing (inbox page, notifications page, email/push/mention settings, unsubscribe, web push opt-in) |
| 8 | `search-command-palette` | Search & Command Palette | Recherche et palette de commandes | New writing (search route, command palette, advanced search) |
| 9 | `favorites-my-tasks` | Favorites & My Tasks | Favoris et Mes tâches | New writing (favorites route, my-tasks route) |
| 10 | `templates` | Templates | Modèles | **Sourced from `docs/project-templates.md` per the triage reconciliation** (built-in catalog + Markdown import; §import format restated identically to satisfy `src/core/template-md.js:8`; user templates, save-as, hide-starters preference) — EN written new, FR adapts the FR original |
| 11 | `settings` | Settings Walkthrough | Visite guidée des paramètres | New writing (all 19 SET_NAV sections: workspace, appearance, language, datetime, members, teams, templates, projects, my-access, notif-email, notif-push, notif-mentions, profile, preferences, shortcuts, password, tfa, apikeys, sessions) |
| 12 | `keyboard-shortcuts` | Keyboard Shortcuts | Raccourcis clavier | New writing (settings › shortcuts section is the source of truth) |
| 13 | `pwa-install` | Install as an App (PWA) | Installer comme application (PWA) | New writing (install banner, browser install flows) |
| — | `index` | gr8r Wiki | Wiki gr8r | Fresh writing, D-10 (not from README) — written by plans 134-06/07 |

Coverage guarantees: 18 nav routes (design-system/system-states are internal-only, excluded), all 7 views + saved views, all 19 settings sections, templates, command palette — nothing orphaned. **No SSO/OIDC content anywhere in this section** (D-08, enforced by the test's SSO fence).

## Developer/Admin Guide (~17 entries — derived copies per D-09, WIKI-03)

Sources: `docs/DEPLOY.md` §0–§22 (canonical, test-pinned; derived pages may fix stale details but §13 commands/queries and pinned anchors survive verbatim), `docs/MCP.md` (seam at line 1266: FR 1–1265, EN 1266–2515), `docs/POSTGRES.md`, `docs/DEVELOPMENT.md`.

| Order | Slug | EN title | FR title | Source |
|-------|------|----------|----------|--------|
| 1 | `deploy-quickstart` | Self-Hosting Quick Start | Auto-hébergement : démarrage rapide | DEPLOY §0, §6 (env vars, docker compose, /api/health) |
| 2 | `deploy-proxy-dns` | Reverse Proxy, DNS & Domains | Reverse proxy, DNS et domaines | DEPLOY §1–§5 + Appendix Traefik (admission doors, `*` wildcard, domain matrix log) |
| 3 | `deploy-sso-oidc` | SSO / OIDC (Three-Mode Operator Guide) | SSO / OIDC (guide opérateur trois modes) | DEPLOY §5.287–550: per-mode checklists, env matrix, AADSTS table, rotation runbook — **documentation only, never UI (D-08)** |
| 4 | `deploy-first-run-accounts` | First Run & Accounts | Premier démarrage et comptes | DEPLOY §7–§8 (boot checks, --add-user, workspaces, SMTP) |
| 5 | `deploy-backups-restore` | Backups & Restore | Sauvegardes et restauration | DEPLOY §9, §19 (legacy --backup vs in-app v1, archive location/volume) |
| 6 | `deploy-backup-destinations` | Off-Site Backup Destinations (S3/FTP/FTPS/SMB) | Destinations de sauvegarde distantes (S3/FTP/FTPS/SMB) | DEPLOY §20–§22 (3-var S3 gate, optional S3_ENDPOINT, FTPS hardening) |
| 7 | `deploy-updates-rollback` | Updates & Rollback | Mises à jour et retour arrière | DEPLOY §10 |
| 8 | `deploy-troubleshooting-limits` | Troubleshooting & Operational Limits | Dépannage et limites opérationnelles | DEPLOY §11–§12 |
| 9 | `deploy-key-custody-totp` | Key Custody & TOTP Rotation | Garde des clés et rotation TOTP | DEPLOY §13 — one complete runbook page; commands/queries byte-exact (test-executed) |
| 10 | `postgres-backend` | Postgres Backend | Backend Postgres | DEPLOY §14 + `docs/POSTGRES.md` folded in — ONE page, no duplicate (Pitfall 4); TLS 3-mode table |
| 11 | `deploy-vapid-push` | Web Push Keys (VAPID) | Clés de notifications web (VAPID) | DEPLOY §16 |
| 12 | `deploy-webhooks` | Webhooks | Webhooks | DEPLOY §17 (8 event types) |
| 13 | `deploy-pwa` | PWA Deployment Notes | Notes de déploiement PWA | DEPLOY §18 |
| 14 | `mcp-connect-agent` | MCP — Connect an Agent | MCP — Connecter un agent | MCP.md §2 (API key, `psk_live_`, expiry rules, client configs) |
| 15 | `mcp-concepts` | MCP — Concepts | MCP — Concepts | MCP.md §4 (concepts, linking a folder) |
| 16 | `mcp-command-manual` | MCP — Command Manual (61 Tools) | MCP — Manuel des commandes (61 outils) | MCP.md §5 + §6 + §7 folded in (one reference page per language; 22 read / 39 write tools) |
| 17 | `development` | Development & Contributing | Développement et contribution | `docs/DEVELOPMENT.md` (quick start, `node --test`, CI) — page already scaffolded by plan 134-01 |

Coverage guarantees: DEPLOY §0–§22 fully mapped (§15 MCP intro folded into the mcp-* pages; no section unmapped); MCP 3 pages per language per the research split recommendation; POSTGRES single-page (no duplication); the v3.16 three-mode OIDC operator surface lives in `deploy-sso-oidc` only. Slugs unique across the whole corpus; `order` unique within (section, lang).

## Deviation note (recorded)

The plan text named the development page slug `contributing-development`, but plan 134-01's scaffold already committed `docs/wiki/{en,fr}/development.md` (slug `development`, front-matter valid, 1:1 paired). The outline adopts the existing slug rather than renaming a scaffolded, test-validated page.

## Mechanical enforcement (sentinel-gated)

`test/wiki-structure.test.mjs` carries `REQUIRED_USER_SLUGS` (13 content slugs) and `REQUIRED_DEV_SLUGS` (17 slugs) mirroring the tables above. They are checked **only when the sentinel file `.planning/phases/134-docs-triage-wiki-content-structure/134-COVERAGE-GATE` exists**:

- **Without the sentinel (wave 3 — now):** the coverage test skips with a "coverage pending" note — the suite stays green.
- **With the sentinel (plan 134-11 phase gate):** any missing slug hard-fails the suite, listing exactly which EN/FR pages plans 134-06–10 have not yet written.
