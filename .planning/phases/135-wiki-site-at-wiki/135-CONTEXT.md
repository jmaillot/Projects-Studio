# Phase 135: Wiki Site at /wiki/ - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Serve the bilingual wiki corpus built in Phase 134 (`docs/wiki/{en,fr}/*.md`, 31 pages each) as an in-app documentation site at `/wiki/*`, rendered by gr8r's own Node server with zero new runtime npm dependencies. Includes: routing, markdown→HTML rendering, page chrome (sidebar nav, breadcrumbs, prev/next, language switcher), client-side full-text search, and theming via the app's design tokens + dark mode.

**Out of scope (later phases):** screenshots (136), sidebar Help-popover link + README link integration (137), quality/audit wave (137).

**Carried forward from Phase 134 rulings (binding):**
- D-01: no hardcoded GitHub URLs
- D-08: SSO operator disclosure stays out of user-guide content (enforced by test/wiki-structure.test.mjs fence)
- Project is named **Projects Studio** — "gr8r" never appears in user-facing pages (owner ruling 2026-12-01)
- Zero new runtime npm dependencies (project convention)
</domain>

<decisions>
## Implementation Decisions

### URL scheme & routing
- **URL scheme:** `/wiki/{en,fr}/<slug>` — language in the path, mirroring the `docs/wiki/{en,fr}/` layout 1:1. — **Reversibility:** reversible (pure route mapping)
- **Bare `/wiki`:** redirects to the language home — Accept-Language first, then session/user preference; explicit `/wiki/en/` and `/wiki/fr/` always work
- **Routing locus:** dedicated `/wiki` branch in server.js, checked before serveStatic — wiki is NOT part of the SPA; no `public/` copies of wiki files
- **Assets:** served at `/wiki/assets/*` from `docs/wiki/assets/` (phase 136 fills screenshots; the dir exists with .gitkeep)

### Access & rendering locus
- **Auth:** `/wiki/*` requires an authenticated session like the rest of the app — it is in-app documentation (deploy/SSO operator content must not be public)
- **Render locus:** standalone server-rendered HTML pages (full page: shell + tokens + sidebar + content). Not inside the SPA shell. Links back to the app point at `/`

### Markdown rendering & theming
- **Parser:** extend/adapt `src/core/template-md.js` for the wiki corpus (front-matter, tables, fenced code) — one parser family, zero new deps
- **Render timing:** parse at boot / first request with an mtime-keyed in-memory cache — content changes on next request without restart (dev-friendly; docs-as-source)
- **Look & feel:** shared tokens — wiki HTML reuses the app's stylesheet/tokens and the `data-theme` dark-mode mechanism; wiki has its own page layout (sidebar + content), not the app shell. Dark mode follows the app theme (via cookie or inline theme-boot script), falling back to `prefers-color-scheme` — not OS-only

### Client-side search
- **Corpus:** server builds a per-language JSON index at boot from the cached rendered content (slug/title/section/order/text); client fetches `/wiki/search-index.json` once, search is instant after that
- **UX:** search box in the wiki sidebar with live results as you type (ranked title/heading/body matches, click navigates). No in-page highlight in this phase. NOT a Ctrl+K modal
- **Language:** one index per language; the client searches the language of the page being viewed

### Navigation furniture
- **Full nav set:** sidebar with section headers (User Guide / Developer Guide) and pages in front-matter `order`; active page highlighted; prev/next footer links in the global order; breadcrumbs (Section / Page) above the title
- **Language switcher:** EN⇄FR toggle in the wiki header swaps to the same slug in the other language; if the slug is missing there, the control is disabled/greyed — never a silent redirect

### Caching & CSP
- **HTML caching:** ETag + revalidation (`no-cache` semantics) for wiki HTML; `/wiki/assets/*` immutable long-cache like `public/assets`
- **CSP:** keep the existing CSP unchanged — wiki pages ship no inline JS beyond the theme boot, which fits within current policy (research may verify; no tightening planned)

### 404 & slug drift
- **Unknown slug:** wiki-styled 404 — full chrome (sidebar + search) with a "page not found" body listing section entry pages
- **Renamed slugs:** no redirect map — wiki slugs ARE the `docs/wiki/` filenames; renames naturally change URLs, nav/search stay current, stale bookmarks hit the styled 404

### Dev workflow & tests
- **Dev refresh:** mtime-keyed cache (above) — edit a page, refresh browser, see it
- **Tests:** Node built-in test runner: route unit tests (redirect logic, slug resolution, 404, auth-gating, search-index shape) + a render smoke test (front-matter → HTML contains title). No full HTTP e2e server spin-up in tests
</decisions>

<canonical_refs>
## Canonical Refs

- `docs/wiki/en/index.md` + `docs/wiki/fr/index.md` — the served corpus (31 pages per language, front-matter schema locked)
- `docs/wiki/assets/` — asset dir served at `/wiki/assets/` (screenshots land here in phase 136)
- `test/wiki-structure.test.mjs` — corpus enforcement (front-matter schema, pairing, SSO fence, coverage gate) — wiki serving must stay compatible with it
- `src/core/template-md.js` — markdown parser to extend
- `server.js:13830+` — static serving, MIME map, CSP, gzip cache, SPA fallback, RESERVED_SLUGS (line ~382) — the routing surface the wiki branch joins
- `src/core/theme.js` + app stylesheet tokens — the data-theme dark-mode mechanism to follow
- `docs/i18n-fr-glossary.md` — FR terminology (nav labels, section names)
- `.planning/phases/134-docs-triage-wiki-content-structure/134-CONTEXT.md` — the 11 binding owner rulings (D-01..D-11)
- `.planning/phases/134-docs-triage-wiki-content-structure/134-OUTLINE.md` — slug/section/order source of truth for nav
- `.planning/REQUIREMENTS.md` — WIKI-05..09 (this phase's requirement IDs)
</canonical_refs>

<code_context>
## Codebase Context

- `server.js` is a hand-rolled `http.createServer` (no express): route branches → `serveStatic` → SPA fallback. The wiki branch slots in before serveStatic, same pattern as `/api`
- `sendFile()` already provides ETag/304/gzip — wiki HTML can reuse or mirror it
- `src/core/template-md.js:79 parseTemplateMarkdown()` exists — the extension base
- Theme: `data-theme` attribute on `<html>` (`src/core/theme.js`); CSP allows inline styles
- Auth/session: existing session checks in server.js request pipeline; wiki branch must gate the same way other authenticated pages do
- Node built-in test runner is the project convention (`node --test`)
</code_context>

<specifics>
## Specifics

- Sidebar sections labeled "User Guide" / "Developer Guide" (FR: "Guide utilisateur" / "Guide développeur") matching 134-OUTLINE sections
- Search matches ranked: title > headings > body
- The wiki header carries: home link, language toggle; the app itself is reached via the existing in-app help popover (phase 137 — do NOT touch `src/shell/layout.js` here)
</specifics>

<deferred>
## Deferred Ideas

(none — all suggestions stayed within phase scope)
</deferred>
