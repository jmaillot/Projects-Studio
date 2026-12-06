---
phase: 148-wiki-ux-search-empty-state-404-breadcrumb
plan: 02
subsystem: wiki
tags: [wiki, 404, breadcrumb, e2e, playwright, i18n]
requires: [148-01 (aria-live attribute, empty/error classes + copy)]
provides:
  - named same-language 404 breadcrumb (Home/Accueil → /wiki/{lang}/) with localized non-link tail
  - escaped slug body sentence on slug-bearing 404s (omitted for grammar-miss 404s)
  - D-12 unit pins (both languages + leak contrast + tail escape)
  - D-13 e2e fence extensions: breadcrumb literals, zero-hit visibility, error path, recovery navigation, settled/stale
affects: []
tech-stack:
  added: []
  patterns:
    - explicit crumbHomeLabel opt (never an || fallback — no leak onto section-less live pages)
    - literal-string e2e assertions, route.abort for simulated failure only
key-files:
  created: []
  modified:
    - src/core/wiki-site.js
    - server.js
    - test/wiki-site.test.mjs
    - e2e/wiki.spec.mjs
decisions:
  - "crumbHomeLabel is an explicit opt threaded only from wikiNotFoundPage; census confirmed zero corpus docs lack section:, the opt keeps it impossible to leak regardless"
  - "wikiNotFoundPage's 4th slug param defaults to '' — the grammar-miss caller (:14658) passes nothing"
  - "Settled/stale browser coverage uses the newer query's own zero-hit state as the deterministic settle signal — no sleeps; browser-side pin complements 148-01's unit stale-guard"
metrics:
  duration: ~25 min
  completed: 2026-12-05
status: complete
actuals:
  tokens: 30000
  tasks: 2
  commits: 2
plan_head_before: 2d47b603148b7790bde16b95884d55d39d41c4f8
plan_head_after: 4513a5369e2380f8727bfb399afafc99f452e9ec
commits: 2
requirements: [WUX-02, WUX-01]
---

# Phase 148 Plan 02: 404 Breadcrumb & E2E Fence Extensions Summary

**One-liner:** Named same-language breadcrumb home anchors (Home/Accueil → /wiki/{lang}/) on wiki 404s with the escaped slug in body copy only, pinned unit-side (D-12) and e2e-side (D-13) with zero-hit/error/stale browser fences — HTTP 404 status unchanged, 64 successful page bodies byte-identical.

## What Was Built

- **Task 1 (tracer):** Census first — `grep` of `docs/wiki/{en,fr}/*.md` front matter: 62/62 docs carry a `section:` value (34 developer-guide, 28 user-guide), so no section-less corpus doc exists; the explicit `crumbHomeLabel` opt was implemented anyway so a future section-less page can never gain a Home crumb. `renderPage` gained the opt (default chain stays `''`, `sectionHome` already `/wiki/{lang}/` per D-08); `server.js` `wikiNotFoundPage` gained a DEFAULTED 4th slug param (grammar-miss caller safe), builds the escaped slug body sentence only for truthy slugs (D-07), and is the only caller passing `crumbHomeLabel`. Unit pins: both-language literal crumbs + leak-contrast (`<a href="/wiki/en/"></a>` without the opt) + tail-escape.
- **Task 2:** E2e fence extensions, all literal expected strings, no sleeps/networkidle/weakened assertions: FR missing-slug breadcrumb literals, EN constructor literals + slug sentence, zero-hit `.wiki-search-empty` visibility assertion (mandatory vs the `:empty` display:none trap) + browse-all anchor, recovery navigation click → `/wiki/en/` → h1 "Projects Studio Wiki", route.abort error path → `.wiki-search-error` visible → unroute → next keystroke refetches (D-05 browser-side), settled/stale case (newer zero-hit query deterministically replaces the older hit render). 80/80 pass (8 cases × 10 runs at retries=0).

## Deviations from Plan

None — plan executed exactly as written. (148-01's i18n-gate deviation is documented in that plan's SUMMARY; this plan inherits the resulting `SEARCH_COPY` catalogue.)

## Test Evidence

- `node --test test/wiki-site.test.mjs`: 30 tests, 30 pass (was 27)
- `npm test` (full suite): **3382 tests / 3350 pass / 0 fail / 32 skipped** — baseline 3371/3339/0/32 held and improved (+11 pins, zero regressions); corpus fence untouched, zero failures naming wiki pages
- `npm run e2e:wiki`: 80/80 pass (10 repetitions, retries=0)
- One transient flake observed once in an intermediate full-suite run (unrelated to wiki; final two full runs fully green)

## Parity Carve-out (for the Phase 153 gate)

The corpus comparison shows the SANCTIONED third delta: 66 one-attribute deltas (148-01's shell `aria-live="polite"` on `#wiki-search-results`, attribute-only, corpus-invariant-substring-safe per research Q1) plus the two audited 404 breadcrumb/body deltas. Byte-content identity of the 64 successful pages is preserved — attribute drift on all other pages is expected and sanctioned, not a regression.

## FR Copy

FR drafts per D-11 flagged [ASSUMED] for owner UAT validation: «Accueil» crumb, «La page /wiki/{lang}/{slug} n’existe pas.» body sentence (U+2019 apostrophe).

## Self-Check: PASSED

- Commits 6cd2bb42, 4513a536 present in `git log`; all modified files exist; unit + e2e suites green.
