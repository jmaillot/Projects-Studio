---
phase: 148-wiki-ux-search-empty-state-404-breadcrumb
plan: 01
subsystem: wiki
tags: [wiki, search, a11y, i18n, empty-state, error-handling]
requires: []
provides:
  - localized zero-hit empty state in wiki search (EN/FR) with browse-all recovery link
  - distinct localized fetch-error state with retry-on-next-input (indexPromise reset)
  - stale-async guard (monotonic token) in initSearch
  - aria-live="polite" on #wiki-search-results shell container (sanctioned third byte-parity delta)
affects:
  - 148-02 (e2e fence extensions ride the classes/copy this plan pinned)
tech-stack:
  added: []
  patterns:
    - wiki in-file {en,fr} catalogue dict (SEARCH_COPY) — mirrors wiki-site.js chromeLabels
    - createElement/textContent-only rendering (T-135-06, preserved)
key-files:
  created: []
  modified:
    - src/wiki/search.js
    - src/core/wiki-site.js
    - src/wiki/wiki.css
    - test/wiki-search.test.mjs
    - scripts/i18n-scan.mjs
    - test/i18n-scan.test.mjs
decisions:
  - "Search copy lives in an in-file SEARCH_COPY {en,fr} dict (wiki decoupled-catalogue discipline), not SPA t() keys"
  - "src/wiki/search.js added to i18n-scan EXCLUDED_FILES with the wiki-site.js rationale"
  - "Stale guard = monotonic token captured at each onInput dispatch; late resolves discard silently"
metrics:
  duration: ~35 min
  completed: 2026-12-05
status: complete
actuals:
  tokens: 40000
  tasks: 3
  commits: 3
plan_head_before: 13c3272293dbf91af22fcbd388972782d4e23498
plan_head_after: 89a1bfa8a2a6dd070200c895cee31b01a8fd8bbd
commits: 3
requirements: [WUX-01]
---

# Phase 148 Plan 01: Search Empty State & Error Path Summary

**One-liner:** Localized (EN/FR) zero-hit empty state with browse-all recovery link, distinct fetch-error state with retry-on-next-input, stale-async guard, and the sanctioned `aria-live="polite"` shell attribute on `#wiki-search-results` — all pinned unit-side.

## What Was Built

- **Task 1 (tracer):** Zero-hit path wired end-to-end. `search.js` renders a `<p class="wiki-search-empty">` echoing the query (textContent only, T-135-06) plus a real browse-all anchor to `/wiki/{lang}/` (D-01/D-02/D-10); `wiki-site.js` shell emits `aria-live="polite"` on the results container from first paint (D-09, sanctioned third byte-parity delta); `wiki.css` gains `.wiki-search-empty`/`.wiki-search-empty-browse` sibling rules (muted, no hover, D-03). Element children are mandatory — the `.wiki-search-results:empty { display:none }` trap is respected.
- **Task 2 (TDD):** RED→GREEN. The silent catch was replaced by: reset `indexPromise = null` FIRST (D-05), then render `<p class="wiki-search-error">` with distinct localized copy (D-04). Stale-async guard: monotonic `seq` token per dispatch; a late-resolving promise whose token is not current discards its render (hit → miss → hit stays honest). Tests pin all three rejection shapes (TypeError reject, non-OK resolve), the fetch-call-count retry proof, the stale-guard, and empty-query clearing.
- **Task 3:** Parity sweep — full unit suite green (3379 tests / 3347 pass / 0 fail / 32 skipped, baseline 3371/3339/0/32 held and improved); CSS contains both new sibling classes and zero `transition: all`.

## Deviations from Plan

**1. [Rule 3 - Blocking] i18n scan gate tripped by the new user-visible literals**
- **Found during:** Task 3 parity sweep
- **Issue:** The EN/FR copy literals tripped `scripts/i18n-scan.mjs` (6 unlisted findings, exit 1 — the build gate would fail CI; 4 i18n-scan tests went red).
- **Fix:** Restructured the copy into an in-file `SEARCH_COPY` `{en,fr}` catalogue dict (the wiki's decoupled-catalogue discipline, mirroring `wiki-site.js`'s `chromeLabels` — importing `src/locales` would violate the no-French-byte gate), and added `src/wiki/search.js` to `EXCLUDED_FILES` with the same documented rationale. Updated the exclusion-set pin in `test/i18n-scan.test.mjs`; added a catalogue unit pin asserting both languages carry distinct full copy sets.
- **Files:** src/wiki/search.js, scripts/i18n-scan.mjs, test/i18n-scan.test.mjs, test/wiki-search.test.mjs
- **Commit:** 89a1bfa8

## Test Evidence

- `node --test test/wiki-search.test.mjs`: 23 tests, 23 pass, 0 fail (was 17 before this plan)
- `npm test` (full suite): **3379 tests / 3347 pass / 0 fail / 32 skipped** — baseline 3371/3339/0/32 held; +8 new pins, zero regressions
- i18n scan: exit 0, zero findings
- Note: one transient flake in `test/restore-overwrite.test.mjs:1003` (backup outbox, unrelated to wiki) passed in isolation and in the final full run.

## FR Copy

FR strings are drafts per D-11, flagged [ASSUMED] for owner UAT validation: «Aucun résultat pour « {q} »», «Parcourir toutes les pages du wiki», «La recherche est momentanément indisponible. Retapez pour réessayer.»

## Self-Check: PASSED

- Commits ec0ae3da, 4138bbf6, 89a1bfa8 all present in `git log`.
- All modified files exist on disk; suite green after final run.
