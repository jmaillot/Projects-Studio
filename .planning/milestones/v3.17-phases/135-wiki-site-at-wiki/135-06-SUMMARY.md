---
phase: 135-wiki-site-at-wiki
plan: 06
subsystem: wiki
tags: [wiki, phase-gate, smoke, scope-fences, zero-deps]
requires: [135-01..135-05 artifacts (engine, routes, search, i18n), docs/wiki corpus]
provides: [test/wiki-phase-gate.test.mjs (21 mechanical gate tests), live smoke record]
affects: [phase 136 assets, phase 137 layout/README integration (fences pin their boundaries)]
key-files:
  created:
    - test/wiki-phase-gate.test.mjs
  modified: []
decisions:
  - gate renders through the real engine at the unit seam (renderDocument → renderPage mirroring server.js's page branch exactly) — no HTTP spin-up per locked test decision; server.js is read as TEXT in fence tests (import boots HTTP)
  - search-index "no tags" is placeholder-aware: the corpus's literal angle-bracket placeholders (<code>, <your-host>, …) are escaped text by design, so the gate asserts every surviving <...> in index text exists ESCAPED in the source html — real rendered elements could never pass that check
  - pager/empty-slot and entity-escaped title comparisons fixed during red/green (gate-infrastructure expectation fixes, not feature changes)
metrics:
  duration: ~40 min
  completed: 2026-12-01
status: complete
plan_head_before: b489a0394174f3fecdf0e56aba7fc0b467b68cbf
plan_head_after: f1e10876
commits: 2
actuals:
  tokens: 3900   # chars/4 over the realized diff (~15,500 chars)
  tasks: 3
  commits: 2
---

# Phase 135 Plan 06: Phase Gate Summary

**Mechanical hard-close of the wiki phase: 21 gate tests prove WIKI-05..09 against the real rendered bytes of all 62 pages (both languages), five scope fences pin phase-136/137 boundaries, and the full suite plus a live server smoke are green at 0 documented failures.**

## What Was Built

- **`test/wiki-phase-gate.test.mjs`** (Tasks 1-2, 21 tests) — pure unit seam (render via wiki-md.js + wiki-site.js exactly the way server.js's `/wiki` branch does; server.js read as text, never imported):
  - **Task 1 — rendered smoke (16 tests):** per language (en + fr), every one of the 31 pages rendered through the full shell and asserted: non-empty body; front-matter title in `<title>` (— Projects Studio) and in the content h1 (entity-decoded compare); links `/wiki/tokens.css` + `/wiki/wiki.css` + Geist fonts; EXTERNAL `<script src="/wiki/boot.js" defer>` + `<script src="/wiki/search.js" type="module">` with **zero inline `<script>`** (CSP `script-src 'self'`); sidebar shows both section labels with pages in front-matter order and exactly one active link (this page); breadcrumbs (Section / Page) above the article; prev/next footer correct per `prevNext` (endpoints test: first page empty prev → second page, middle both neighbors, last penultimate → empty next); switcher href = twin slug (WIKI-09); "Projects Studio" present, **zero "gr8r" (case-insensitive)**. wiki.css: no hex/rgb colors, tokens only; tokens.css keeps `data-theme`. WIKI-05 helpers re-pinned: ETag stable/discriminating, mtime cache rebuild matrix, assets containment (traversal/sibling/empty rejected). WIKI-08: per-language index of 31 entries in global order, shape `{slug,title,section,order,headings,text}`, entity-decoded text, every surviving `<...>` proven to be a literal escaped placeholder in the source; `buildSearchIndex`+`rankResults` finds a body-only word in BOTH languages (result shape `{slug,title,snippet}`, plain-text snippet); language isolation (a language-unique word never matches the other index).
  - **Task 2 — scope fences (5 tests):** `grep handleWiki server.js` == 2 (definition + dispatch); `src/shell/layout.js` contains zero "wiki" references AND no pending diff (phase 137 owns it); `docs/wiki/assets/` holds only `.gitkeep` (screenshots are 136); README.md has no `/wiki` link (137); `package.json` runtime `dependencies` deep-equal `git show HEAD:package.json` (zero new npm deps — T-135-SC).

## Verification

- `node --test test/wiki-phase-gate.test.mjs` — **21/21 pass**
- `npm test` — **3051 tests, 0 failures** (3030 baseline + 21 gate; 32 skips are pre-existing environment-conditional skips). Gate suite green again standalone.
- Known flakes recorded, not chased: `backup-scheduler` + `restore-overwrite` run together flaked once (restore-overwrite overwrite-route timing assert, actual 0 vs 1); **in isolation: restore-overwrite 24/24 pass, backup-scheduler 13/13 pass.** Also 0 failures in the full-suite run.
- **Live smoke** (server booted on :8137 with a temp DATA_DIR, smoke admin + session, both removed afterwards):
  - logged out `GET /wiki` → `302 → /login?next=%2Fwiki`
  - logged in, bare `/wiki` → `302 → /wiki/en/`; with `Accept-Language: fr` → `302 → /wiki/fr/` (header-first locked ordering)
  - `/wiki/en/index` → 200 `text/html` with `<h1 id="projects-studio-wiki">Projects Studio Wiki</h1>`
  - `/wiki/fr/index` → 200 `text/html`, "Guide utilisateur" present
  - `/wiki/en/nope` → 200 styled 404 with "Page not found" + full `wiki-sidebar` chrome
  - `/wiki/en/search-index.json` → 200 `application/json`, `ETag: W/"eda934094782450f3d24"`, 31 entries, first `index`
  - `/wiki/boot.js`, `/wiki/search.js`, `/wiki/wiki.css`, `/wiki/tokens.css` → all 200 with correct MIME
  - zero "gr8r" in any served page

## Deviations from Plan

**1. [Gate infrastructure] Test-expectation fixes during red/green (no feature changes)**
- **Issue:** four initial gate expectations mis-measured the real artifacts: pager empty-slot class strings (`wiki-pager-prev--empty` is actually `wiki-pager-prev wiki-pager-link--empty`), entity-escaped titles in breadcrumbs/footer (`&amp;`), rankResults carrying an internal `tier` field alongside `{slug,title,snippet}`, and the index "no tags" check colliding with the corpus's literal escaped placeholders (`<code>`, `<your-host>` — text by design, not elements).
- **Fix:** expectations aligned to the rendered bytes (gate-infrastructure corrections; no fence weakened — the placeholder check got STRICTER: every surviving `<...>` must exist escaped in the source html).
- **Files modified:** test/wiki-phase-gate.test.mjs — commits 9915c228 / f1e10876

No scope fences weakened; no feature gaps found — all prior-plan artifacts passed the gate as built.

## Known Stubs

None. The gate tests every exported helper and the full rendered corpus; the live smoke confirms the wiring end-to-end.

## Threat Model Check

- **T-135-08 (gate vs actual behavior):** mitigated — the gate asserts rendered bytes (62 pages × both languages, index payloads, 404 chrome), not unit-helper mocks; fences documented per requirement; the server.js fence reads the shipped source text.
- **T-135-SC (npm tampering):** mitigated — fence test deep-equals runtime dependencies against HEAD; zero installs performed this plan.

## Self-Check: PASSED

- FOUND: test/wiki-phase-gate.test.mjs
- FOUND: 9915c228, f1e10876
- npm test: 3051 total / 0 fail; gate suite 21/21; live smoke recorded above
