---
phase: 137-integration-quality
plan: 02
subsystem: wiki-route
tags: [http, status-code, etag, containment, node-test, defect-fix]

# Dependency graph
requires:
  - phase: 135-wiki-site-at-wiki
    provides: handleWiki, sendWikiHtml, wikiNotFoundPage, the /wiki/assets/* route
  - phase: 136-screenshot-pipeline
    provides: the 12 committed PNGs the asset cells serve
provides:
  - sendWikiHtml(req, res, html, status = 200) — the not-found page answers a real 404
  - test/wiki-route.test.mjs — the /wiki/* HTTP contract on one booted server
affects: [137-03 (full-suite sweep), any future /wiki route change]

actuals:
  tokens: 3600
  tasks: 3
  commits: 1
  plan_head_before: 479004d8
  plan_head_after: 34c6ee2e

tech-stack:
  added: []
  patterns:
    - "Redirect assertions need `redirect: 'manual'` — a following client reports the destination's status, not the 302"
    - "A route suite boots ONE server for the file and reuses it across every cell"

key-files:
  created:
    - test/wiki-route.test.mjs
  modified:
    - server.js

key-decisions:
  - "D-13 (owner): unknown slugs answered 200 — a defect, not a contract. Fixed rather than pinned: the suite would otherwise encode the wrong status forever."
  - "The status is defaulted, so every existing caller of sendWikiHtml stays byte-identical and only the not-found path changes."
  - "The 304 short-circuit stays ahead of the status branch: a revalidated 404 still answers 304, which is correct."

patterns-established:
  - "Route-level coverage as a sibling to renderer-level coverage: the renderer suites prove markup, this suite proves status, headers, redirects and containment"

requirements-completed: [WIKI-14]

coverage:
  - id: D1
    description: "An unknown slug, an unsupported language segment and a chrome-route traversal all answer a real 404 with the styled page in place"
    requirement: WIKI-14
    verification:
      - kind: integration
        ref: "test/wiki-route.test.mjs#unknown slug and unsupported language answer a real 404 with the styled page in place"
        status: pass
      - kind: mutation
        ref: "removing the 404 argument → 2 failures (verified)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The auth gate answers 302 for document navigation (pathname-only next) and 401 signInRequired for fetch-style requests, on pages and the index alike"
    requirement: WIKI-14
    verification:
      - kind: integration
        ref: "test/wiki-route.test.mjs#auth gate: signed-out document navigation / fetch-style"
        status: pass
    human_judgment: false
  - id: D3
    description: "Language negotiation, trailing-slash normalization, 304 revalidation, the search index shape, asset immutability and containment, chrome serving, and the 405/HEAD method set"
    requirement: WIKI-14
    verification:
      - kind: integration
        ref: "test/wiki-route.test.mjs (8 remaining cells)"
        status: pass
      - kind: unit
        ref: "eleven-suite wiki run — 143/143"
        status: pass
    human_judgment: false

duration: 45min
completed: 2026-12-02
status: complete
---

# Phase 137 Plan 02: Wiki Route Contract Summary

**The `/wiki/*` route now has HTTP-level coverage — and the coverage found a real defect on the way in: an unknown slug answered 200 with a "Page not found" body, because `sendWikiHtml()` hardcoded `writeHead(200)`.**

## Accomplishments

- `sendWikiHtml` takes a defaulted status; `wikiNotFoundPage` passes 404. Both `handleWiki` not-found paths (unresolvable slug, unresolvable path) funnel through that one function, so one change covers both; every other composed page keeps 200 and the 304 branch still runs first.
- `test/wiki-route.test.mjs` boots one real server and covers: the auth gate in both shapes, language negotiation (`fr` header, `en` fallback, unsupported language), trailing-slash normalization, 200 HTML with `no-cache` + weak ETag, 304 revalidation on HTML and on `search-index.json`, the styled 404 in EN and FR plus an unsupported language segment, asset serving with the immutable cache and a PNG signature, four asset rejections, chrome-module serving, chrome traversal never reaching source, and the 405/HEAD method set.

## Deviations

- **The plan-checker caught a real defect and the owner approved fixing it (D-13).** The original plan pinned the observed 200; the suite would have enshrined it. The fix is one defaulted parameter plus one argument.

## Verification

- `node --test test/wiki-route.test.mjs` — 10/10.
- Eleven-suite wiki run — 143/143.
- Mutation test: reverting the 404 argument fails exactly the two cells that assert it.
- eslint + prettier clean on the new file. `server.js` carries pre-existing prettier drift (verified at HEAD) and was not reformatted.
