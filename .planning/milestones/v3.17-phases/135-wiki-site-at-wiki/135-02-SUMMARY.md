---
phase: 135-wiki-site-at-wiki
plan: 02
subsystem: wiki
tags: [wiki, server-routing, auth, caching, theming, zero-deps]
requires: [src/core/wiki-md.js, src/core/wiki-site.js (135-01), docs/wiki corpus (134)]
provides: [server.js /wiki branch, src/wiki/boot.js, src/wiki/wiki.css, wikiEtag/isPathContained/changedWikiSlugs helpers]
affects: [plan 03 search client (search-index.json route ready), plan 04 chrome additions (generalized chrome route ready), phase 136 assets]
tech-stack:
  added: []
  patterns: [auth-gate-first dispatch branch, mtime-keyed per-request stat cache, separator-aware path containment, content-hash ETag + no-cache for composed HTML]
key-files:
  created:
    - src/wiki/boot.js
    - src/wiki/wiki.css
  modified:
    - server.js
    - src/core/wiki-site.js
    - test/wiki-site.test.mjs
decisions:
  - chrome route generalized: any src/wiki/<name>.js/.css served under /wiki/ containment-guarded (ext restricted to .js/.css, never HTML) — plan 04's search.js arrives free; /wiki/tokens.css single-sources src/styles/tokens.css, no copy
  - pure glue helpers (wikiEtag, isPathContained, changedWikiSlugs) exported from wiki-site.js, not server.js — server.js spins up HTTP on import, tests must stay spin-up-free (locked test decision); counted as a plan-file addition, Rule 3-class
  - composed HTML gets its own content-hash ETag + Cache-Control: no-cache and never routes through the shared gzip file cache (Pitfall 12); chrome + search-index share the same no-cache class
  - assets route additionally rejects '/' '\\' '\0' inside the decoded remainder before containment (belt to the serveStatic-parity suspenders)
metrics:
  duration: ~1 session
  completed: 2026-12-01
status: complete
plan_head_before: 7ef2ad30
plan_head_after: cec24845
commits: 3
actuals:
  tokens: 11300   # chars/4 over the realized diff (~900 insertions, 45,200 chars)
  tasks: 3
  commits: 3
estimate:
  tokens: 80000
  tasks: 3
---

# Phase 135 Plan 02: Wiki Site Live Wiring Summary

**The 135-01 engine is live: a dedicated auth-gated `/wiki` branch in server.js serves the bilingual corpus as standalone server-rendered HTML — mtime-keyed dev-refresh cache, content-hash-ETag HTML, containment-guarded assets, generalized chrome route, external theme-boot script and token-based responsive stylesheet, zero new dependencies.**

## What Was Built

- **`src/wiki/boot.js`** (Task 1) — the EXTERNAL theme-boot script at `/wiki/boot.js` (CSP `script-src 'self'` forbids inline). Mirrors `applyPrefs` (src/core/theme.js): JSON-parses localStorage `projects.v2` (src/core/store.js STORE_KEY), applies `prefs.theme` to `data-theme` on `documentElement` when set and not `'system'`, plus `data-accent`/`data-density`/`data-motion` for visual parity. Unset/`'system'` falls through to tokens.css's `prefers-color-scheme` rule — the locked "not OS-only" decision: an explicit stored choice is applied, the media query is only the fallback. Same-origin localStorage read only; no cookie, no fetch.
- **`src/wiki/wiki.css`** (Task 1) — ~420 lines of tokens-only chrome (no hardcoded colors; verified: 104 `var(--` uses). `.wiki-layout` 260px-sidebar grid collapsing to one column under 900px (WIKI-06); sidebar section headers + page links with `.active`/`aria-current`; breadcrumbs; prev/next pager cards; bordered striped tables; Geist Mono `pre`/`code`; blockquote, inline code, search box + results styling (forward-compatible with plan 03). All labels come from the page HTML — zero CSS `content` strings. Neither file under `docs/wiki/assets/` (immutable-cache trap, Pitfall 9).
- **server.js `/wiki` branch** (Task 2, surgical — one wiki branch total, `grep -c handleWiki == 2`):
  - **Dispatch** before serveStatic (the SPA fallback would eat `/wiki/en/index`), GET/HEAD only (405 otherwise), independent of `dist/`.
  - **Auth gate FIRST** (T-135-03): logged-out document navigations (or no Fetch Metadata) 302 to `/login?next=<url.pathname>` — the byte-pattern copy of the file-GET route, path-only `next` with the leading-slash/same-origin assertion; fetch-style requests get JSON 401 `signInRequired`. Verified live: no wiki bytes pre-auth.
  - **Bare `/wiki`** → `redirectTarget(Accept-Language, user.locale)` → 302 `/wiki/{lang}/` with the LOCKED ordering (Accept-Language first, then users.locale, then `'en'` — verified live: `Accept-Language: fr` → `/wiki/fr/`). `/wiki/{lang}` normalizes to the trailing slash.
  - **Pages** with the mtime-keyed cache: every request stats `docs/wiki/{lang}/*.md`, rebuilds only changed slugs via `changedWikiSlugs`, and rebuilds nav + search index together with any rebuild (Pitfall 5 — nav never outlives its pages). Language switcher targets the same slug in the other language, disabled when missing. Unknown slug → full-chrome styled 404 ("Page not found"/"Page introuvable") listing section entry pages.
  - **`/wiki/{lang}/search-index.json`** — per-language cached JSON with a content-hash ETag, no-cache revalidation.
  - **`/wiki/assets/*`** → `docs/wiki/assets/` with the serveStatic-parity containment guard (T-135-04; `isPathContained` is separator-aware so `assets-backup`-style siblings fail), routed through `sendFile` so immutable caching falls out of the existing `/assets/` cacheControl rule.
  - **Generalized chrome route**: any `src/wiki/<name>.js`/`.css` served under `/wiki/` containment-guarded, ext restricted to `.js`/`.css`, never HTML — `/wiki/boot.js`, `/wiki/wiki.css` today; plan 04's `/wiki/search.js` needs no new route. `/wiki/tokens.css` single-sources `src/styles/tokens.css` (verified plain CSS — no copy). Chrome served no-cache like index.html.
  - **Composed HTML** carries its own `wikiEtag` + `Cache-Control: no-cache`; never routed through the shared gzip cache keyed on file path (Pitfall 12 — that cache assumes on-disk files).
  - **MIME map**: `.md` → `text/markdown; charset=utf-8` and `.gif` → `image/gif` (Pitfall 8).
- **`src/core/wiki-site.js`** (Task 2, additive) — three exported pure helpers the branch delegates to: `wikiEtag` (sha1-based weak validator), `isPathContained` (containment with the sibling-prefix bug fixed), `changedWikiSlugs` (sorted rebuild list: changed/added/removed).
- **`test/wiki-site.test.mjs`** (Task 3) — 3 new unit tests (23 total): ETag stability/discrimination, containment acceptance + traversal/sibling/empty rejection, and the mtime invalidation matrix (unchanged → empty diff = cache hit; changed/added/removed/multi detected). Pure, no server spin-up.

## Verification

- `node --test test/wiki-site.test.mjs` — 23/23 pass
- `npm test` — **3002 tests, 0 failures** (2999 baseline + 3 new; baseline holds)
- `grep -c handleWiki server.js` — exactly **2** (definition + dispatch call site); `.md` MIME entry present; `node --check server.js` clean
- **Live smoke** (booted server on :8137, smoke session then removed):
  - logged out `GET /wiki` → `302 /login?next=%2Fwiki`; `Sec-Fetch-Dest: empty` → `401 signInRequired`
  - logged in, `Accept-Language: fr` `/wiki` → `302 /wiki/fr/` (header-first ordering)
  - `/wiki/en/index` → 200 HTML with `<h1>Projects Studio Wiki</h1>`, `wiki-layout`, links to `/wiki/tokens.css`, `/wiki/wiki.css`, `/wiki/boot.js`
  - `/wiki/en/nope` → 200 styled 404 with full chrome + "Page not found"
  - `/wiki/boot.js`, `/wiki/wiki.css`, `/wiki/tokens.css` → 200; `/wiki/en/search-index.json` → 200 with ETag
  - traversal (`--path-as-is`, raw + `%2e%2e` + `..%2f..%2fserver.js`) → 404; nothing escaped `docs/wiki/assets/` (URL-normalized dot-segments resolve to auth-gated wiki routes, never files)

## Deviations from Plan

**1. [Rule 3 - Blocking] Glue helpers exported from wiki-site.js instead of server.js**
- **Found during:** Task 3 planning
- **Issue:** the plan's Task 3 wants unit tests for the assets-containment, ETag and cache-invalidation helpers "the new exported helpers handleWiki delegates to" — but helpers defined in server.js are untestable without import side effects (server.js starts HTTP on import), violating the locked no-spin-up test decision.
- **Fix:** the three helpers live in and are exported from `src/core/wiki-site.js` (pure, DOM-free); server.js imports them. One import + one export block beyond the plan's file list.
- **Files modified:** src/core/wiki-site.js, test/wiki-site.test.mjs — **Commit:** 6cce1500 / cec24845

**2. [Rule 2 - Hardening] Extra dot-segment guard in the assets route**
- **Found during:** Task 2 live smoke
- **Issue:** WHATWG URL normalization resolves raw/`%2e`-encoded `..` segments before the route sees them, so `../en/index.md` becomes `/wiki/en/index.md` (auth-gated, no leak — but the route never observed the attempt), and defense in depth should not depend on the URL parser.
- **Fix:** the decoded asset remainder additionally rejects `/`, `\` and NUL before the resolve + containment guard (assets are flat files; subdirectories are not a documented feature). Deep-encoding traversal (`%2e%2e%2f%2e%2e%2fserver.js`, `..%2f..%2fserver.js`) verified 404 live.
- **Files modified:** server.js — **Commit:** 6cce1500

## Known Stubs

None. `/wiki/assets/` currently serves 404s for everything (the directory holds only `.gitkeep`) — intentional: phase 136 fills screenshots, and the route is verified with the containment tests. All chrome rendered by the shell (135-01) is wired: tokens.css, wiki.css and boot.js resolve through the routes built here.

## Threat Model Check

- **T-135-03 (auth gate):** mitigated and smoke-verified — 302 login (path-only `next`) for document navigations, JSON 401 `signInRequired` for fetches; no content bytes pre-auth.
- **T-135-04 (assets traversal):** mitigated and unit-pinned (Task 3 containment tests) + smoke-verified (deep-encoded traversal 404s).
- **T-135-SC (no installs):** zero new npm dependencies — package.json untouched.

## Self-Check: PASSED

- FOUND: src/wiki/boot.js, src/wiki/wiki.css (outside docs/wiki/assets/), server.js /wiki branch, test/wiki-site.test.mjs
- FOUND: 74d017a7, 6cce1500, cec24845
- grep -c "handleWiki" server.js == 2; npm test 3002 pass / 0 fail
