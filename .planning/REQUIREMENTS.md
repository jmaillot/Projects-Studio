# Requirements: Projects Studio — v3.17 Documentation Wiki

**Defined:** 2026-12-01
**Core Value:** Self-hosted, zero-dependency, multi-tenant project-management workspace.
**Sources:** Owner-confirmed milestone summary (2026-12-01 conversation) + docs/ + README.md inventory. No research pass needed — all inputs are in-repo (docs, source, design tokens).

## v3.17 Requirements

Requirements for this milestone. Each maps to roadmap phases (traceability below).

### Triage & Content

- [ ] **WIKI-01**: Docs triage is recorded — every file in `docs/` + `README.md` classified as wiki content (near-verbatim reuse), internal working doc (excluded), or gap; recorded in `.planning/` and reflected in the wiki outline
- [ ] **WIKI-02**: User Guide exists and covers the end-user surface from the app itself (boards/list/table/calendar/timeline/files views, members, teams, notifications, settings, templates, command palette) — this content is written new, not copied, since no end-user docs exist
- [ ] **WIKI-03**: Developer/Admin Guide exists, reusing triaged docs (DEPLOY, MCP, POSTGRES, DEVELOPMENT) restructured for self-hosters — includes the v3.16 three-mode OIDC operator surface (per-mode checklists, env matrix, AADSTS table, rotation runbooks)
- [ ] **WIKI-04**: Wiki pages are Markdown files in the repo (e.g. `docs/wiki/`), one file per page with front-matter (title, order, section), so the owner can edit them without touching code

### Wiki Site

- [ ] **WIKI-05**: gr8r serves the wiki at `/wiki/*` — markdown read from disk and rendered server-side (on the fly or build step, decided at plan time with justification); works self-hosted behind the existing Docker setup with zero new runtime npm dependencies
- [ ] **WIKI-06**: Wiki UI uses gr8r's existing design (design tokens, dark mode support, responsive) — styled as a first-party surface, not a foreign theme
- [ ] **WIKI-07**: Navigation: left sidebar matching the User Guide / Developer Guide split, prev/next page links, breadcrumb
- [ ] **WIKI-08**: Client-side full-text search across all wiki pages
- [ ] **WIKI-09**: Bilingual EN + FR with a language switcher; FR follows the glossary in `docs/i18n-fr-glossary.md`

### Screenshots

- [x] **WIKI-10**: Re-runnable screenshot script (in `scripts/`) captures wiki screenshots via Playwright against a throwaway gr8r instance seeded with realistic demo data (projects, boards, tasks — no private info)
- [x] **WIKI-11**: Annotations are drawn programmatically from DOM bounding boxes (`locator.boundingBox()`) — red boxes and numbered callouts pointing at the exact UI element described; never eyeballed coordinates (arrows deferred by D-05: the box plus the numbered legend already identifies the target, and an arrow adds an ambiguity surface without adding information)
- [x] **WIKI-12**: Every generated screenshot is visually verified and iterated until annotations land correctly; vision-heavy subtasks may be delegated to DeepSeek V4.1 Flash Images (`inferhub/cb/deepseek-v4.1-flash-sg`) — GLM 5.3 Flash stays the default for all non-vision work

### Integration & Quality

- [ ] **WIKI-13**: A "Wiki" link opens `/wiki/` from the sidebar Help & Resources popover (`src/shell/layout.js`); README links to the wiki too
- [ ] **WIKI-14**: Wiki route and rendering are covered by automated tests; the existing suite stays green (baseline 0 documented failures)
- [ ] **WIKI-15**: Owner rulings respected: SSO mode disclosure stays in DEPLOY.md + boot log only — the wiki must not invent SSO UI hints (v3.16 owner ruling); CHANGELOG.md and project docs updated at milestone end

### Canonical Docs Refresh (Phase 134)

- [ ] **WIKI-16**: Canonical docs are refreshed against the current app before wiki content is derived — every file in `docs/` + `README.md` reviewed (v3.15 MCP v2 surface, v3.16 three-mode OIDC operator surface, current UI routes/settings); outdated statements, links, and feature lists corrected; README.md fully rewritten (feature list, quickstart, install); DEPLOY.md stays test-pinned (its doc tests stay green)

## Future Requirements

- Additional locales beyond EN/FR
- Server-side search if the corpus grows beyond client-side comfort
- Wiki edits via MCP surface (agent-maintainable docs)

## Out of Scope

- GitHub wiki (`.wiki.git`) — superseded by the in-app wiki; wiki pages stay in-repo so they survive repo migration
- External static-site generator hosting (MkDocs/Docusaurus on Vercel) — the app serves it
- New npm dependencies at runtime (markdown renderer chosen at plan time under the zero-dep convention)
- Rewriting internal working docs (MCP-IDEAS.md, notification-audit.md, MCP-TEMPLATE-PROMPT.md) — they stay internal
