---
phase: 135-wiki-site-at-wiki
plan: 04
subsystem: wiki
tags: [wiki, search, client-side, csp, zero-deps, i18n]
requires: [src/core/wiki-site.js buildSearchIndex (135-01), server.js /wiki chrome route (135-02), /wiki/{lang}/search-index.json (135-02)]
provides: [src/wiki/search.js (/wiki/search.js), rankResults/matchEntry/topN/findLanguage pure exports, initSearch DOM wiring, shell search slot + data-lang]
affects: [phase 136 (none), phase 137 help-popover entry point]
tech-stack:
  added: []
  patterns: [tier-scoring substring ranking (title=0/headings=1/body=2), AND-semantics per word with worst-tier aggregation, lazy single-fetch index promise, createElement/textContent-only DOM rendering, module script for CSP script-src 'self']
key-files:
  created:
    - src/wiki/search.js
    - test/wiki-search.test.mjs
  modified:
    - src/core/wiki-site.js
    - src/wiki/wiki.css
decisions:
  - search.js is an ES module loaded via <script src="/wiki/search.js" type="module"> — exports serve the node --test suite directly; module scripts defer by default and satisfy CSP script-src 'self' (no inline, no bundling)
  - entry tier = WORST field any query word matched — a title hit dragged down by a body-only second word keeps multi-word ranking honest
  - language derived from data-lang on <body> (added by the shell this plan); findLanguage accepts an HTML string so the suite pins it without a DOM
  - snippet extracted from the (already tag-stripped) index text around the first body-matching word; rendered via textContent — T-135-06 held
metrics:
  duration: ~1 session
  completed: 2026-12-01
status: complete
plan_head_before: 6bf04dda
plan_head_after: d1293ec3
commits: 2
actuals:
  tokens: 5900
  tasks: 2
  commits: 2
estimate:
  tokens: 60000
  tasks: 2
---

# Phase 135 Plan 04: Client-Side Wiki Search Summary

**CSP-safe external search module at /wiki/search.js — sidebar live ranked results (title > headings > body, AND semantics, top-8 {slug,title,snippet}) fed by one lazy fetch of the per-language index, zero dependencies, createElement/textContent rendering throughout.**

## What Was Built

- **`src/wiki/search.js`** (Task 1) — served at `/wiki/search.js` through plan 02's generalized chrome route (src/wiki/, containment-guarded, `.js`/`.css` only — no new server code needed; verified the route covers `src/wiki/` at server.js:14170). Pure DOM-free exports: `matchEntry` (case-insensitive tier 0 title / 1 headings / 2 body / −1 miss), `topN`, `rankResults` (AND semantics — every whitespace-separated word must match somewhere; entry tier is the worst field any word matched; ties break on index order; top-8 `{slug,title,snippet}`), `findLanguage` (data-lang → html lang → 'en'; accepts an HTML string so the suite pins it without a DOM). `initSearch({inputEl, resultsEl, lang})` fetches `/wiki/{lang}/search-index.json` once (lazy promise on first non-empty query), listens to `input`, renders results as links with `createElement`/`textContent` only (T-135-06 — query and index text never touch innerHTML), clears on empty query and on pointer-down outside (pointerdown, not click, so choosing a hit before blur wins). Auto-starts via a document-guarded tail when loaded as the page module. Loaded as `<script src="/wiki/search.js" type="module">` — module scripts defer by default, CSP `script-src 'self'` clean.
- **`src/core/wiki-site.js` shell additions** (Task 1) — `data-lang="{en,fr}"` stamped on `<body>` (the language source the client derives its fetch path from), `<div class="wiki-search-results" id="wiki-search-results">` after the existing sidebar search input (which plan 01 already emitted with per-language labels), and the external module script tag next to boot.js.
- **`src/wiki/wiki.css`** — one additive rule for `.wiki-search-hit-snippet` (the locked results carry a snippet; plan 02's stylesheet had title/section but no snippet class).
- **`test/wiki-search.test.mjs`** — 15 tests: ranking order (title > headings > body), case-insensitivity, empty/whitespace query → empty, AND semantics, top-8 cap with stable tiebreak, snippet shape (plain text, no tags), `matchEntry` tiers, `topN` purity, `findLanguage` (string/DOM/fallbacks), shell wiring per language (input + results container + external script + data-lang + per-language labels), zero inline `<script>` in shell output, and the integration layer: the real 31-page corpus through `buildSearchIndex` → `rankResults` finds a body-only word's page in **both** languages, language isolation (an FR-only word never matches the EN index and vice versa), and the fetch path derived from the shell's own data-lang.

## Verification

- `node --test test/wiki-search.test.mjs test/wiki-site.test.mjs test/wiki-structure.test.mjs` — 45/45 pass
- `npm test` — **3017 tests, 0 failures** (3002 baseline + 15 new; baseline holds). 32 skips are pre-existing environment-conditional skips (docker compose unavailable, monitorEventLoopDelay, coverage sentinel not armed) — present before this plan, not caused by it.
- Chrome route coverage: `server.js:14170` generalized chrome route serves any `src/wiki/<name>.js` under `/wiki/` containment-guarded — `/wiki/search.js` arrives free, as planned in 135-02.
- CSP discipline asserted by test: every `<script>` tag in shell output carries `src` (boot.js + search.js), zero inline scripts.

## Deviations from Plan

**1. [Rule 3 - Blocking] One additive CSS rule for the snippet**
- **Found during:** Task 1
- **Issue:** the locked result shape is `{slug,title,snippet}`, but plan 02's wiki.css styled only `.wiki-search-hit-title`/`.wiki-search-hit-section` — a snippet rendered into the DOM would be unstyled (collapsed into the title line).
- **Fix:** one 5-line `.wiki-search-hit-snippet` rule (block, xs font, text-3 color, tokens only).
- **Files modified:** src/wiki/wiki.css — **Commit:** 32102b47

## Known Stubs

None. Every export is implemented and corpus-verified; the search UI is fully wired (input → index fetch → ranked links). Manual browser smoke (load a page, type a body word, click a result) remains for the verification step — the client behaviors it covers are pinned by unit tests without a DOM.

## Threat Model Check

- **T-135-06 (results DOM tampering):** mitigated and unit-pinned — rendering uses `createElement`/`textContent` exclusively; snippet is plain text (asserted tag-free); no innerHTML anywhere in search.js.
- **T-135-SC (no installs):** zero new npm dependencies — package.json untouched.

## Self-Check: PASSED

- FOUND: src/wiki/search.js, test/wiki-search.test.mjs
- FOUND: 32102b47, d1293ec3
- npm test: 3017 total / 0 fail; shell inline-script test green
