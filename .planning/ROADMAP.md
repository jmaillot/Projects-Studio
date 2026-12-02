# Roadmap: Projects Studio

## Milestones

- 🚧 **v3.17 Documentation Wiki** (in progress, phases 134–137) — bilingual in-app wiki at `/wiki/*`
- ✅ **v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (shipped 2026-12-01, phases 130–133) — [archive](milestones/v3.16-ROADMAP.md) · [requirements](milestones/v3.16-REQUIREMENTS.md) · [audit](v3.16-MILESTONE-AUDIT.md)
- ✅ **v3.15 MCP v2 — the Complete Agent Surface** (shipped 2026-11-30, phases 126–129)

*(full shipped-milestone history lives in PROJECT.md + CHANGELOG.md)*

---

**v3.16 OIDC Multi-Mode Token Auth — Secret-less by Default** (shipped 2026-12-01): self-hosters get a boot-derived, fail-closed auth mode — secret-less PKCE by default, secret mode byte-identical (pinned before refactor), cert mode via PS256 private_key_jwt (golden-proven, live-Entra validated) — with PKCE-always across all modes, consume-once flow state proven e2e against a mock IdP, and the operator surface completed (DEPLOY.md per-mode checklists + env matrix + live-validated AADSTS table + rotation runbooks, permanent credential grep-gates, sanitized AADSTS log surfacing). Zero deps / zero DDL / zero pin moves; milestone-end human UAT: 3 PASS + 1 owner disposition. Full detail: [milestones/v3.16-ROADMAP.md](milestones/v3.16-ROADMAP.md).

---

## Milestone v3.17 Documentation Wiki (phases 134–137)

**Goal:** A bilingual (EN+FR) in-app documentation wiki at `/wiki/*` — User Guide + Developer/Admin Guide built from README + docs/, with annotated screenshots, client-side search, and a Help-popover link — served by gr8r itself with zero new runtime npm dependencies.

**Standing constraints:**
- Zero new runtime npm dependencies; markdown renderer choice is a plan-time decision with justification (zero-dep convention).
- SSO mode disclosure stays in DEPLOY.md + boot log ONLY — the wiki must not invent SSO UI hints (v3.16 owner ruling); `/api/config oidcMode` has no UI consumer and none may be created here.
- Screenshot annotations use DOM bounding boxes (`locator.boundingBox()`), never eyeballed coordinates.
- Wiki works self-hosted behind the existing Docker setup.
- Bilingual EN + FR; FR follows `docs/i18n-fr-glossary.md`.
- Owner rulings (WIKI-15): respected across all phases; CHANGELOG.md updated at milestone end.

### Phase Checklist

- [x] **Phase 134: Docs Refresh, Triage & Wiki Content Structure** — refresh all canonical docs + full README rewrite, classify every doc, define the wiki page inventory and outline
- [x] **Phase 135: Wiki Site at /wiki/** — serve + render markdown, Projects-Studio-styled UI, nav, search, EN/FR switcher
- [x] **Phase 136: Screenshot Pipeline** — re-runnable Playwright script, seeded demo instance, DOM-box annotations, visual verification (completed 2026-12-02)
- [x] **Phase 137: Integration & Quality** — Help-popover + README links, tests, owner rulings check, CHANGELOG (completed 2026-12-02)

### Phase Details

### Phase 134: Docs Refresh, Triage & Wiki Content Structure

**Goal**: The canonical docs (all of `docs/` + `README.md`) are refreshed against the current app, every doc has a recorded disposition, and the wiki has a complete, ordered page outline ready to be written and served.
**Depends on**: Nothing (first phase)
**Requirements**: WIKI-01, WIKI-02, WIKI-03, WIKI-04, WIKI-16
**Success Criteria** (what must be TRUE):
  1. A triage record in `.planning/` classifies every file in `docs/` + `README.md` as wiki-content / internal / gap, with the classification reflected in the wiki outline (WIKI-01).
  2. Every file in `docs/` + `README.md` is reviewed against the current app (v3.15 MCP v2 surface, v3.16 three-mode OIDC operator surface, current UI routes/settings) and outdated statements, links, and feature lists are corrected; README.md is fully rewritten (feature list, quickstart, install aligned with the current app); `docs/DEPLOY.md` stays test-pinned (test/oidc-docs.test.mjs, test/totp-rewrap.test.mjs, test/restore-created-by.test.mjs stay green after the refresh) (WIKI-16).
  3. The wiki outline shows a User Guide section covering the end-user surface (views, members, teams, notifications, settings, templates, command palette) — content written new from the running app, not copied (WIKI-02).
  4. The wiki outline shows a Developer/Admin Guide section reusing the refreshed DEPLOY, MCP, POSTGRES, DEVELOPMENT, including the v3.16 three-mode OIDC operator surface as content (checklists, env matrix, AADSTS table, rotation runbooks) — disclosed as documentation, never as UI (WIKI-03, WIKI-15).
  5. Wiki pages exist as Markdown files in the repo (e.g. `docs/wiki/`) with front-matter (title, order, section), editable by the owner without touching code (WIKI-04).

**Plans**: 11 plans
- [x] 134-01-PLAN.md — Tracer: wiki scaffold + front-matter schema + structure test + DEVELOPMENT refresh → derived page pair (WIKI-04, WIKI-16)
- [x] 134-02-PLAN.md — README.md full rewrite against the current app (WIKI-16)
- [x] 134-03-PLAN.md — DEPLOY.md refresh with pin discipline (WIKI-16)
- [x] 134-04-PLAN.md — MCP/POSTGRES/project-templates refresh + internal-docs review (WIKI-16)
- [x] 134-05-PLAN.md — Triage record + ordered bilingual wiki outline + sentinel-gated coverage assertions (WIKI-01, WIKI-02, WIKI-03)
- [x] 134-06-PLAN.md — User Guide EN pass: fresh Home + 13 slugs (WIKI-02, WIKI-04)
- [x] 134-07-PLAN.md — User Guide FR pass: 14 mirrors (WIKI-02, WIKI-04)
- [x] 134-08-PLAN.md — Developer Guide core: quickstart→backup destinations incl. three-mode OIDC (EN+FR) (WIKI-03, WIKI-04)
- [x] 134-09-PLAN.md — Developer Guide ops (EN pass): updates→contributing + merged postgres page (WIKI-03, WIKI-04)
- [x] 134-10-PLAN.md — MCP wiki pages derived at the language seam (EN+FR) (WIKI-03, WIKI-04)
- [x] 134-11-PLAN.md — Phase gate: coverage sentinel + full enforcement run (WIKI-04)
- [x] 134-12-PLAN.md — Developer Guide ops FR pass: 8 mirrors (WIKI-03, WIKI-04)

### Phase 135: Wiki Site at /wiki/

**Goal**: A self-hosted, gr8r-styled bilingual wiki is browsable at `/wiki/*` with navigation, search, and language switching.
**Depends on**: Phase 134 (content exists to serve)
**Requirements**: WIKI-05, WIKI-06, WIKI-07, WIKI-08, WIKI-09
**Success Criteria** (what must be TRUE):
  1. Visiting `/wiki/<page>` renders the markdown page (served by gr8r itself, zero new runtime npm dependencies, behind the existing Docker setup — renderer decided at plan time with justification) (WIKI-05).
  2. The wiki looks like a first-party gr8r surface: existing design tokens, dark mode, responsive layout (WIKI-06).
  3. A visitor can navigate the wiki via a left sidebar matching the User Guide / Developer Guide split, prev/next links, and breadcrumbs (WIKI-07).
  4. Full-text search finds pages by words in their content (client-side) (WIKI-08).
  5. Every page is available in EN and FR via a language switcher; FR follows `docs/i18n-fr-glossary.md` (WIKI-09).

**Plans**: 6 plans
- [x] 135-01-PLAN.md — Tracer: pure wiki engine — markdown renderer + site logic + unit suite (WIKI-05)
- [x] 135-02-PLAN.md — server.js /wiki branch: auth, routing, chrome files, boot.js, wiki.css, assets (WIKI-05, WIKI-06)
- [x] 135-03-PLAN.md — Corpus fix: rewrite 6 dead repo-relative links to wiki targets (WIKI-05, WIKI-09)
- [x] 135-04-PLAN.md — Client-side search: ranked sidebar live search + per-language index wiring (WIKI-08)
- [x] 135-05-PLAN.md — Language switcher + FR chrome fidelity per glossary (WIKI-09)
- [x] 135-06-PLAN.md — Phase gate: rendered smoke both languages, scope fences, full suite (WIKI-05..09)

**UI hint**: yes

### Phase 136: Screenshot Pipeline

**Goal**: Re-runnable annotated screenshots of the real app illustrate the wiki, generated deterministically from DOM geometry.
**Depends on**: Phase 135 (pages exist to embed screenshots; also benefits from 134's outline)
**Requirements**: WIKI-10, WIKI-11, WIKI-12
**Success Criteria** (what must be TRUE):
  1. Running the script in `scripts/` spins up a throwaway gr8r instance seeded with realistic demo data (projects, boards, tasks — no private info) and produces wiki screenshots via Playwright (WIKI-10).
  2. Re-running the script reproduces screenshots; annotations (red boxes and numbered callouts) are drawn from `locator.boundingBox()` on the described element — never eyeballed coordinates (WIKI-11; arrows deferred by D-05).
  3. Every generated screenshot has been visually verified and iterated until annotations land on the intended element; vision-heavy verification may use DeepSeek V4.1 Flash Images, with GLM 5.3 Flash as the default for non-vision work (WIKI-12).

**Plans:** 6/6 plans complete

Plans:
- [x] 136-01-PLAN.md — renderer: block + inline image rule, figure/figcaption styling, image test matrix (WIKI-11)
- [x] 136-02-PLAN.md — manifest of the 12 captures + static contract suite + `npm run wiki:screenshots` (WIKI-10, WIKI-11)
- [x] 136-03-PLAN.md — orchestrator: fail-closed preflight, throwaway seeded instance, login, fixtures, 12 raw PNGs (WIKI-10)
- [x] 136-04-PLAN.md — SVG overlay from `boundingBox()`, pixel-delta guard, publish 12 PNGs, retire the `.gitkeep` fence (WIKI-11, WIKI-12)
- [x] 136-05-PLAN.md — figures + numbered legends in 12 EN + 12 FR pages, corpus↔manifest↔assets contract (WIKI-11)
- [x] 136-06-PLAN.md — vision pass over the 12 PNGs + committed expected-vs-observed review record (WIKI-12)

### Phase 137: Integration & Quality

**Goal**: The wiki is discoverable from the app and README, protected by automated tests, and the milestone record is complete.
**Depends on**: Phases 134–136
**Requirements**: WIKI-13, WIKI-14, WIKI-15
**Success Criteria** (what must be TRUE):
  1. A "Wiki" link in the Help & Resources popover (`src/shell/layout.js`) opens `/wiki/`; README links to the wiki too (WIKI-13).
  2. Wiki route + rendering are covered by automated tests; the full suite stays green at baseline 0 documented failures (WIKI-14).
  3. A milestone-end audit confirms the wiki contains no SSO mode UI hints (disclosure remains DEPLOY.md + boot log only), and CHANGELOG.md + project docs are updated (WIKI-15).

**Plans:** 3 plans

Plans:
- [x] 137-01-PLAN.md — WIKI-13 discovery: Help-popover wiki anchor + `popover.wiki` in 5 catalogues + README bullet; retires the two phase-135 fences (WIKI-13)
- [x] 137-02-PLAN.md — WIKI-14 route coverage: `test/wiki-route.test.mjs` over one real server (public access, redirects, cache, 404 page, index, assets, methods) (WIKI-14)
- [x] 137-03-PLAN.md — WIKI-15 milestone record: SSO audit artifact + fence, CHANGELOG [3.17.0] + version bump, DEVELOPMENT wiki section, full-suite sweep (WIKI-15, WIKI-14)

### Traceability — v3.17

| Requirement | Phase | Status |
|-------------|-------|--------|
| WIKI-01 | Phase 134 | Complete |
| WIKI-02 | Phase 134 | Complete |
| WIKI-03 | Phase 134 | Complete |
| WIKI-04 | Phase 134 | Complete |
| WIKI-05 | Phase 135 | Complete |
| WIKI-06 | Phase 135 | Complete |
| WIKI-07 | Phase 135 | Complete |
| WIKI-08 | Phase 135 | Complete |
| WIKI-09 | Phase 135 | Complete |
| WIKI-10 | Phase 136 | Complete |
| WIKI-11 | Phase 136 | Complete |
| WIKI-12 | Phase 136 | Complete |
| WIKI-13 | Phase 137 | Complete |
| WIKI-14 | Phase 137 | Complete |
| WIKI-15 | Phase 137 | Complete |
| WIKI-16 | Phase 134 | Complete |

**Coverage:** 16/16 requirements mapped (phases 134–137), no orphans.

### Progress Table

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 134. Docs Triage & Wiki Content Structure | 12/12 | Complete | 2026-12-01 |
| 135. Wiki Site at /wiki/ | 6/6 | Complete | 2026-12-01 |
| 136. Screenshot Pipeline | 6/6 | Complete | 2026-12-02 |
| 137. Integration & Quality | 3/3 | Complete | 2026-12-02 |
