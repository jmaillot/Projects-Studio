# Phase 134: Docs Triage & Wiki Content Structure - Research

**Researched:** 2026-12-01
**Domain:** Documentation inventory, triage, and in-repo wiki content structure (Markdown + front-matter)
**Confidence:** HIGH (all inputs are in-repo; every claim below was read this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
1. **Wiki lives in-repo, served by gr8r itself** (phase 135). Pages are Markdown files on disk (e.g. `docs/wiki/`), one file per page with front-matter (title, order, section). Owner must be able to edit pages without touching code. In-repo (not GitHub `.wiki.git`) so docs survive a future repo migration — nothing may hardcode the current GitHub URL.
2. **Two guides, one corpus:** User Guide (end users) + Developer/Admin Guide (self-hosters). Inspiration: wiki.appdevclub.com docs-style — but gr8r's own design, not a foreign theme.
3. **Screenshots where convenient, always annotated** (phase 136): programmatic annotations from `locator.boundingBox()`, re-runnable script in `scripts/`, Playwright vs a throwaway instance seeded with demo data. Every screenshot visually verified.
4. **Wiki link placement:** sidebar Help & Resources popover (`src/shell/layout.js`, `data-pop="help"` area) — not a dedicated button, not both.
5. **Bilingual EN + FR** with a language switcher. FR follows `docs/i18n-fr-glossary.md`.
6. **Client-side full-text search** (phase 135) — zero infra.
7. **Zero new runtime npm dependencies** — markdown renderer is a phase-135 plan-time decision.
8. **SSO owner ruling (v3.16):** OIDC mode disclosure lives in DEPLOY.md + boot log only, never in the UI. The wiki must not invent SSO UI hints; the Developer Guide reuses the three-mode operator surface (per-mode checklists, env matrix, AADSTS table, rotation runbooks) from DEPLOY.md.

### the agent's Discretion
- Front-matter schema details, directory layout, split granularity (this research recommends; planner locks).

### Deferred Ideas (OUT OF SCOPE)
- `/wiki/*` server route, rendering, nav, search (phase 135)
- Screenshot pipeline (phase 136)
- `src/shell/layout.js` or README integration links (phase 137)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WIKI-01 | Triage recorded in `.planning/` for every `docs/` file + README | Full inventory with per-file classification below (§ Triage Inventory) |
| WIKI-02 | User Guide outline covering the real end-user surface | App surface enumerated from `src/` (routes, views, settings sections) below |
| WIKI-03 | Developer/Admin Guide reusing DEPLOY/MCP/POSTGRES/DEVELOPMENT + v3.16 OIDC operator surface | DEPLOY/MCP heading maps and split points below; OIDC sections located |
| WIKI-04 | Wiki pages as Markdown files with front-matter | Front-matter schema + directory layout recommended below |
</phase_requirements>

## Summary

This is a pure in-repo docs phase: no new dependencies, no code changes to serving. All research inputs were read directly from the repo this session, so confidence is HIGH across the board.

Three structural facts dominate the plan:

1. **DEPLOY.md is test-pinned and must not move or be rephrased.** Three test files read `docs/DEPLOY.md` from disk and assert exact content: `test/oidc-docs.test.mjs` (parses the OIDC sections — linking policy, guest carve-out, symptom table, checklists, env matrix, PKCE rationale, AADSTS table, rotation runbook), `test/totp-rewrap.test.mjs:399-470` (extracts the key-id one-liner and D-K13 query **out of DEPLOY.md** and runs them against fixtures), and `test/restore-created-by.test.mjs:116` (asserts a symptom-table row exists). Additionally `src/pages/auth.js:78` and `.env.example` reference `docs/DEPLOY.md` by path. **Consequence:** the wiki reuses DEPLOY content as new/adapted wiki pages while `docs/DEPLOY.md` stays in place as the test-pinned canonical source. Do NOT relocate, rename, or restructure it.
2. **MCP.md is already bilingual in one file** — lines 1–827 are French, lines 828–1646 are English, mirroring each other section-for-section (`# Projects Studio — Serveur MCP` / `# Projects Studio — MCP Server (English)`). This halves the bilingual work: split it at the language boundary and the EN/FR wiki page pair falls out naturally.
3. **`project-templates.md` is written in French only** while being a user-facing feature guide (`src/core/template-md.js:8` references its §import format). Its wiki counterpart needs EN+FR pages.

The User Guide is 100% new writing (confirmed: no end-user docs exist anywhere in `docs/`). The real app surface was enumerated from `src/` and `src/locales/en.json` so the outline covers actual features.

**Primary recommendation:** Wiki pages live in `docs/wiki/{en,fr}/<slug>.md` with a `---`-delimited front-matter block (`title`, `section`, `order`, `lang`, `slug`); DEPLOY/MCP/POSTGRES/DEVELOPMENT content is adapted into wiki pages while the originals stay canonical and test-pinned in `docs/`; the triage record lands in `.planning/phases/134-docs-triage-wiki-content-structure/134-TRIAGE.md`; User Guide pages get skeletons (front-matter + section headings + placeholder body marked "to write") — content depth is spread across execution, and screenshots stay out (phase 136 slots images into `docs/wiki/assets/`).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Triage record | Planning docs (`.planning/`) | — | Static classification, owner-facing record |
| Wiki page corpus | Filesystem (`docs/wiki/`) | — | Plain Markdown, owner-editable, no code |
| Front-matter parsing | Phase 135 server | — | Phase 134 only *defines* the schema |
| Canonical docs (DEPLOY etc.) | Filesystem (`docs/`) | Pinned by `test/` | Tests parse them — cannot move |

## Triage Inventory (WIKI-01) — read this session

All files in `docs/` + `README.md`, with size and disposition:

| File | Size (lines) | Disposition | Notes |
|------|-------------|-------------|-------|
| `docs/DEPLOY.md` | 2111 | **wiki-content** (Developer/Admin) | Test-pinned (`test/oidc-docs.test.mjs`, `test/totp-rewrap.test.mjs:408`, `test/restore-created-by.test.mjs:117`). Wiki reuses; original stays canonical. Sections 0–22 mapped below. |
| `docs/MCP.md` | 1646 | **wiki-content** (Developer/Admin) | Already bilingual: FR = lines 1–827, EN = lines 828–1646 [VERIFIED: docs/MCP.md:1,828]. Split at the language seam. |
| `docs/POSTGRES.md` | 102 | **wiki-content** (Developer/Admin) | TLS 3-mode quick-start + backups. Overlaps DEPLOY §14 — merge or cross-link, do not duplicate twice in the wiki. |
| `docs/DEVELOPMENT.md` | 58 | **wiki-content** (Developer/Admin) | Quick start, tests (`node --test`), CI. Thin — one wiki page. |
| `docs/project-templates.md` | 183 | **wiki-content** (Developer/Admin per owner list) | Written in French. `src/core/template-md.js:8` cites its §import as the format source of truth. Needs EN+FR wiki pages. |
| `docs/MCP-IDEAS.md` | 90 | **internal** | Working ideas doc — excluded (owner-confirmed). |
| `docs/MCP-TEMPLATE-PROMPT.md` | 159 | **internal** | Prompt template — excluded (owner-confirmed). |
| `docs/notification-audit.md` | 136 | **internal** | Audit working doc — excluded (owner-confirmed). |
| `docs/i18n-fr-glossary.md` | 245 | **internal** (tooling) | Referenced for FR translation, not a wiki page (owner-confirmed). |
| `docs/preview.png` | 541 KB | **internal** (asset) | README hero image; not wiki content. Candidate to keep as-is. |
| `README.md` | 148 | **mixed** | "What you can do with it" (feature list) feeds User Guide intro; Deploy section feeds Developer Guide intro; "What this fork adds" + structure + CI are repo-internal. Classified per-section in the triage record. |

**Gap confirmed:** no end-user documentation exists anywhere — User Guide is entirely new writing [VERIFIED: full docs/ listing].

Triage record goes to `.planning/phases/134-docs-triage-wiki-content-structure/134-TRIAGE.md` (this file, plus the table above copied/extended) and is reflected in the wiki outline.

## The Real End-User Surface (WIKI-02 input)

Enumerated from source this session — the User Guide outline must cover these, not guesses:

**Routes / pages** (`src/locales/en.json` `nav.route.*`, lines 345–366; `src/pages/`) [VERIFIED: src/locales/en.json:345-366]:
- **Home**, **Inbox**, **My Tasks**, **Favorites**, **Notifications**, **Search**, **Overview**, **Dashboard**, **Projects**, **Tasks**, **Calendar**, **Timeline**, **Members**, **Teams**, **Team**, **Activity**, **Settings**, **Archive**

**Project views** (`src/views/`): `project-overview`, `board`, `table`, `calendar`, `timeline`, `files` [VERIFIED: src/main.js:29-34] — plus saved views (`src/views/savedViewsUi.js`).

**Settings sections** — `SET_NAV` switch cases in `src/pages/settings.js:266-878` [VERIFIED: src/pages/settings.js:266-878]:
`workspace`, `appearance`, `language`, `datetime`, `members`, `teams`, `templates`, `projects`, `my-access`, `notif-email`, `notif-push`, `notif-mentions`, `profile`, `preferences`, `shortcuts`, `password`, `tfa` (two-factor), `apikeys`, `sessions`

**Other end-user features** (from `src/features/` + pages): subtasks & dependencies, comments, assignee/team pickers, file previews, project templates (user templates + MD import), install banner (PWA), task archive, governance page, backups page (`src/pages/backup.js`), mappings page, command palette (visible as `ap-item`/`ap-tabs` markup in `src/pages/settings.js:337-340`), labels, milestones, activity feed, invite links/email (DEPLOY §8), browser push notifications (VAPID), email unsubscribe (RFC 8058), i18n (en/fr/de/es/nl locales in `src/locales/` — wiki covers UI language switching, not extra wiki locales).

**Outline implication (User Guide, ~10–14 pages):** Getting started → Workspace home & navigation → Projects (overview, views: board/list/table/calendar/timeline/files, saved views) → Tasks (create/edit, subtasks, dependencies, comments, handoff, archive) → Members & roles → Teams → Notifications & inbox (email/push/mention settings) → Search & command palette → Favorites & My Tasks → Templates (built-in + MD import) → Settings walkthrough (tabs above) → Keyboard shortcuts → PWA install.

**Outline implication (Developer/Admin Guide, ~12–15 pages):** Self-hosting quick start (DEPLOY §0–§8) → Reverse proxy/DNS (§1–§4, Appendix Traefik) → SSO/OIDC three-mode operator guide (DEPLOY §5.287–550: per-mode checklists, env matrix, AADSTS table, rotation runbook — disclosure here only, never UI) → First-run & accounts (§7–§8) → Backups & restore (§9, §19: archives/volume) → Off-site destinations S3/FTP/SMB (§20–§22) → Updates & rollback (§10) → Troubleshooting & limits (§11–§12) → Key custody & TOTP/envelope rotation (§13) → Postgres backend (§14 + POSTGRES.md) → MCP server (§15 + MCP.md: connect agent, concepts, command manual, errors) → VAPID push keys (§16) → Webhooks (§17) → PWA deployment notes (§18) → Contributing/development (DEVELOPMENT.md).

**DEPLOY.md natural split points** (per-topic pages, not one long page): its own numbered sections 0–22 are the split seams [VERIFIED: docs/DEPLOY.md headings]. Group into the pages above; keep §13 (rotation) as one complete runbook page — tests parse it verbatim, and adaptation must preserve commands/queries exactly.

**MCP.md natural split points:** language seam at line 828; then `## 2. Connecter l'agent` / `## 4. Concepts` / `## 5. Manuel des commandes` / `## 6. Erreurs` / `## 7. Notes d'implémentation` [VERIFIED: docs/MCP.md:55,128,159,794,812]. Recommend 3 wiki pages per language: (1) Connect an agent (API key + client configs), (2) Concepts + linking a folder, (3) Command manual (one long reference page with TOC is fine — reference docs read better unsplit) — fold Errors + Implementation notes into it.

## Front-Matter Schema & Directory Layout (WIKI-04)

Minimal, owner-editable, trivially parseable without dependencies (phase 135 will parse with ~10 lines of JS — no YAML lib):

```
docs/wiki/
├── en/
│   ├── index.md            # wiki home (section: "", order: 0)
│   ├── getting-started.md
│   ├── projects-and-views.md
│   ├── ...
│   └── deploy-sso-oidc.md
├── fr/
│   ├── index.md
│   └── ...                 # same slugs as en/
└── assets/                 # phase 136 screenshots land here (annotated PNGs)
    └── ...
```

Front-matter (per file):

```markdown
---
title: Boards, Lists & Views
section: user-guide        # or: developer-guide
order: 3                    # position within section
lang: en                    # "en" | "fr" — matches filename directory
slug: projects-and-views    # matches the paired file in the other language
---

# Boards, Lists & Views
```

**Bilingual pairing rule (question 7): parallel directories + front-matter `lang` + shared `slug`.** `docs/wiki/en/<slug>.md` ↔ `docs/wiki/fr/<slug>.md`. This is the simplest mechanical pairing for phase 135's client-side language switcher (swap the directory, keep the slug), needs no lang-in-filename conventions, and the front-matter `lang` field remains the authority so a stray file can't silently break pairing. FR copy follows `docs/i18n-fr-glossary.md` terminology.

**Why this schema:** `title/section/order` are exactly what the owner locked and what phase 135 nav needs; `lang`+`slug` complete pairing/search indexing (search indexes per language); no nested YAML, no arrays — regex-parseable under the zero-dep convention.

**Anti-pattern to avoid:** putting `lang` in filenames (`page.fr.md`) and directories simultaneously — pick one (directories, recommended) so the slug stays identical across languages.

## Cross-Link / Pinning Map (question 6) — do not break these

Grep results this session [VERIFIED: grep over src/, test/, scripts/]:

| Referencing site | What it pins | Consequence for triage |
|---|---|---|
| `test/oidc-docs.test.mjs` (whole file, reads `docs/DEPLOY.md` at line 26) | Exact OIDC prose: linking policy, guest carve-out, symptom table, Object-ID copy-path, three-mode framing, env matrix, AADSTS rows, rotation runbook | DEPLOY.md OIDC content **cannot move or be rephrased** in docs/. Wiki pages adapt/copy it; DEPLOY.md stays. |
| `test/totp-rewrap.test.mjs:399-470` | Reads runbook one-liner + D-K13 query **out of DEPLOY.md** and executes them | Same — §13 commands are load-bearing. |
| `test/restore-created-by.test.mjs:116-117` | Symptom-table row existence in DEPLOY.md | Same. |
| `test/backup-smb-e2e.test.mjs:54`, `test/backup-ftp-e2e.test.mjs:22` | Comment references "docs/DEPLOY.md §21" | Section numbering in DEPLOY.md is referenced by tests — don't renumber. |
| `src/pages/auth.js:78` | Comment: disclosure lives in boot log + `docs/DEPLOY.md` | Path reference — keep DEPLOY.md at `docs/DEPLOY.md`. |
| `.env.example` (via oidc-docs test) | Comment must contain pointer `docs/DEPLOY.md` | Same. |
| `src/core/template-md.js:8` | `docs/project-templates.md` §import is the format spec | Keep file in place; wiki template page should link to it or restate identically. |
| `test/oidc-gates.test.mjs:199` | Notes future pins may extend on DEPLOY.md | Trend is more pinning, not less — reinforces "wiki copies, originals canonical". |

**Triage rule derived from this:** wiki pages for Developer/Admin content are *derived copies* of the canonical docs. The triage record should note this dual-source reality and (optionally, planner's call) a drift-risk note in each derived page's front-matter comment — but no build step to sync them in this phase (scope fence: no serving/build work).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Determining the app surface | Guessing features from memory | Read `src/locales/en.json` `nav.*` + `src/pages/` + `src/views/` | The locale catalogue + page files ARE the surface inventory |
| Bilingual MCP content | Translating MCP.md | Split at the existing FR/EN seam (line 828) | It's already bilingual, mirrored section-for-section |
| Feature list prose | Writing README-style copy anew | Reuse README "What you can do with it" for User Guide intro framing | Already accurate, already in repo |
| Front-matter format | YAML with nesting/arrays | Flat key-value block above | Phase 135 parses it dependency-free |

## Common Pitfalls

### Pitfall 1: Restructuring DEPLOY.md "while we're in there"
**What goes wrong:** 4+ test files fail on doc pins (`doc/test drift` errors) and the green-suite guarantee (WIKI-14 context) breaks.
**How to avoid:** wiki pages are new files under `docs/wiki/`; originals untouched. Fix outdated content *in wiki copies*; backport to canonical docs only when a test pin isn't affected.
**Warning signs:** any plan task that edits `docs/DEPLOY.md`, `docs/MCP.md` in place.

### Pitfall 2: Ordering pages by filename instead of front-matter `order`
**What goes wrong:** phase 135 nav ordering becomes filename-coupled; renaming a file reshuffles the wiki.
**How to avoid:** `order` in front-matter is the single ordering authority; filenames are slugs only.

### Pitfall 3: Inventing SSO UI content in the User Guide
**What goes wrong:** violates the v3.16 owner ruling (CONTEXT decision 8).
**How to avoid:** SSO/OIDC appears only in Developer/Admin Guide pages derived from DEPLOY.md; User Guide pages never mention SSO setup UI.

### Pitfall 4: Duplicating POSTGRES content (DEPLOY §14 vs POSTGRES.md)
**What goes wrong:** two wiki pages say slightly different things; drift begins immediately.
**How to avoid:** one Postgres wiki page; fold POSTGRES.md's TLS 3-mode quick-start into DEPLOY §14 content, cross-link from DEPLOY-derived pages.

### Pitfall 5: User Guide written from aspiration instead of the app
**What goes wrong:** pages describe features that don't exist or miss real ones (governance page, mappings, apikeys...).
**How to avoid:** every User Guide page in the outline maps to a route/section verified above; executor verifies against the running app before writing prose (CONTEXT: written new from the running app).

## Code Examples

### Wiki page skeleton (User Guide, EN)
```markdown
---
title: Notifications & Inbox
section: user-guide
order: 8
lang: en
slug: notifications-inbox
---

# Notifications & Inbox

<!-- Content written new from the running app (phase 134 execution).
     Screenshots: phase 136 inserts  docs/wiki/assets/*.png  here. -->
```

### Triage record format (`134-TRIAGE.md`)
```markdown
| File | Disposition | Wiki page(s) | Notes |
|------|-------------|--------------|-------|
| docs/DEPLOY.md | wiki-content (dev) | deploy-*.md (split) | canonical + test-pinned; wiki = derived copies |
```

## Validation Architecture

Phase 134 is a docs phase — verification is mechanical file/content checks, no runtime behavior. Existing suite: `node --test --test-concurrency=2 test/*.test.mjs` [VERIFIED: package.json:19]; baseline 0 documented failures must hold (no code is touched, so the suite should remain untouched-green).

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node built-in test runner (`node --test`) |
| Config file | none (convention: `test/*.test.mjs`) |
| Quick run command | `node --test test/oidc-docs.test.mjs test/totp-rewrap.test.mjs test/restore-created-by.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WIKI-01 | Triage record exists in `.planning/phases/134-.../134-TRIAGE.md` and lists every `docs/` file + README (completeness check: `ls docs/` entries all present in record) | unit (new test or scripted check) | `node --test test/wiki-structure.test.mjs` | ❌ Wave 0 |
| WIKI-04 | Every `docs/wiki/**/*.md` has front-matter with `title`, `section`, `order`, `lang`, `slug`; `en/` and `fr/` slug sets are 1:1 paired; sections limited to `user-guide`/`developer-guide`; `order` unique per section | unit (new test) | same file | ❌ Wave 0 |
| WIKI-02 | Outline's user-guide section covers the enumerated surface (pages exist for views, members, teams, notifications, settings, templates, command palette — slug list asserted against the verified surface list) | unit (new test asserting slug presence) | same file | ❌ Wave 0 |
| WIKI-03 | Developer-guide slugs exist for deploy quickstart, sso-oidc, backups, postgres, mcp, development; SSO content present in dev guide and **absent** from user-guide pages | unit (grep-style assertions) | same file | ❌ Wave 0 |
| Regression | Existing doc pins stay green (DEPLOY.md untouched) | existing tests | `node --test test/oidc-docs.test.mjs test/totp-rewrap.test.mjs test/restore-created-by.test.mjs` | ✅ |

### Sampling Rate
- **Per task commit:** quick run (pin tests + wiki-structure test)
- **Phase gate:** full `npm test` green

### Wave 0 Gaps
- [ ] `test/wiki-structure.test.mjs` — front-matter validity, slug pairing EN↔FR, outline coverage slugs, SSO-disclosure fence
- None else — no framework install needed (Node built-in runner).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Wiki pages should be *derived copies* with originals staying canonical (rather than moving docs/ content into the wiki) | Cross-Link Map | If owner prefers originals absorbed into wiki, tests must be re-pointed — planner should treat as a checkpoint question |
| A2 | User Guide page count ~10–14, Developer Guide ~12–15 | Triage Inventory | Granularity preference — planner/owner may want fewer, longer pages |
| A3 | Phase 136 screenshots land in `docs/wiki/assets/` | Directory Layout | If phase 135 prefers another asset path, rename is trivial (one dir) |

## Open Questions (RESOLVED)

1. **Canonical-vs-copy policy (A1)** — RESOLVED by owner ruling 9 (134-CONTEXT.md, 2026-12-01): originals stay canonical, wiki pages are derived copies; drift accepted and checked at phase 137.
2. **README disposition** — RESOLVED by owner ruling 10 (134-CONTEXT.md, 2026-12-01): README per-section in the triage record (feature list → wiki; fork/structure/CI → internal); wiki Home page is fresh writing, not derived from README. Superseded further by ruling 11: README is fully rewritten first (WIKI-16).

## Sources

### Primary (HIGH confidence)
- Direct reads this session: `docs/*.md` heading greps, `README.md`, `src/locales/en.json`, `src/pages/settings.js`, `src/main.js`, `src/pages/auth.js`, `src/core/template-md.js`, `test/oidc-docs.test.mjs`, `test/totp-rewrap.test.mjs`, `test/restore-created-by.test.mjs`, `package.json`

## Metadata

**Confidence breakdown:**
- Triage inventory: HIGH — every file listed and opened
- App surface: HIGH — read from locale catalogue and page/view sources
- Pinning map: HIGH — grep results quoted with paths/lines
- Layout/schema: MEDIUM-HIGH — recommendation, not measured fact (planner locks)

**Research date:** 2026-12-01
**Valid until:** 2026-12-31 (in-repo inputs; stable)
