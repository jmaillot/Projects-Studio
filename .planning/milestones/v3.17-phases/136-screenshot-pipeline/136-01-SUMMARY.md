---
phase: 136-screenshot-pipeline
plan: 01
subsystem: wiki-renderer
tags: [markdown, figure, figcaption, xss, css-tokens, node-test]

# Dependency graph
requires:
  - phase: 135-wiki-site-at-wiki
    provides: src/core/wiki-md.js renderer, src/wiki/wiki.css token stylesheet, /wiki/assets/* route, the wiki test suites
provides:
  - Block-level image rule emitting <figure><a><img></a><figcaption><ol></ol></figcaption></figure>
  - Inline image rule so a mid-sentence image never leaks a literal "!"
  - imageSrc() two-form local whitelist (assets/, /wiki/assets/) with a flat kebab-case raster basename
  - collectListItems() shared list collector, reused by the list branch and the legend caption
  - Token-only .wiki-content figure/figcaption rules
  - test/wiki-images.test.mjs — the renderer image matrix
affects: [136-05 (corpus figures + legends), 136-04 (asset publish + .gitkeep fence retirement)]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 3033
  tasks: 3
  commits: 3
  plan_head_before: 8635584af444baee937e122f471e5e29ca59883a
  plan_head_after: 9d226f2b3e688cd3ed0dc6d108709a71d374c6f0

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Block rule for flow content: <figure> is emitted from blocks(), never from inlinePass()"
    - "Escape-then-tag preserved on the block path; inline path injects already-escaped alt without re-escaping"
    - "One collector for lists and legends — no second list parser"

key-files:
  created:
    - test/wiki-images.test.mjs
  modified:
    - src/core/wiki-md.js
    - src/wiki/wiki.css

key-decisions:
  - "Reject foreign schemes (https:, data:, //) outright rather than relying on the page CSP — an emitted-but-blocked src still discloses the request, and img-src 'self' data: would permit an inline SVG"
  - "Reject .svg deliberately: same-origin inline SVG is a script-capable surface and no wiki asset needs it"
  - "Only an ordered list after an image becomes the legend; an unordered list renders on its own"
  - "At most one blank line may separate the image from its legend; a two-paragraph gap detaches it"

patterns-established:
  - "imageSrc() is the single href→served-path gate for both the block and inline image rules"

requirements-completed: [] # WIKI-11 spans 136-01/02/04/05 and closes at 136-05
requirements-partial: [WIKI-11]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "An image line renders as a <figure> with a linked full-resolution <img> and a numbered ordered-list legend inside <figcaption>"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-images.test.mjs#image line plus ordered list renders one figure with a figcaption legend"
        status: pass
      - kind: unit
        ref: "test/wiki-images.test.mjs#a single blank line still joins the legend to the figure"
        status: pass
    human_judgment: false
  - id: D2
    description: "Hostile alt text, foreign schemes, traversal, nesting and .svg sources can never reach an <img> src or the DOM unescaped"
    requirement: WIKI-11
    verification:
      - kind: unit
        ref: "test/wiki-images.test.mjs#foreign schemes never reach an img src and the alt survives as text"
        status: pass
      - kind: unit
        ref: "test/wiki-images.test.mjs#traversal, nesting and non-raster extensions never reach an img src"
        status: pass
      - kind: unit
        ref: "test/wiki-images.test.mjs#alt text is HTML-escaped exactly once on the block path"
        status: pass
    human_judgment: false
  - id: D3
    description: "The 62 existing wiki pages render byte-identically and wiki.css stays token-only"
    verification:
      - kind: unit
        ref: "node --test test/wiki-site.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs"
        status: pass
    human_judgment: false

# Metrics
duration: 7min
completed: 2026-12-01
status: complete
---

# Phase 136 Plan 01: Wiki Image Rendering Summary

**The wiki renderer now turns `![alt](assets/x.png)` into a linked `<figure>` with a real ordered-list legend in `<figcaption>` — and refuses every foreign scheme, traversal and nesting form instead of mangling the line into `!<span class="wiki-bad-link">`.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-01T21:41:04Z
- **Completed:** 2026-12-01T21:47:49Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- Block-level image rule: `![alt](assets/<name>)` and `![alt](/wiki/assets/<name>)` emit `<figure><a href><img src loading="lazy"></a><figcaption><ol>…</ol></figcaption></figure>`; a bad src degrades to the same visible dead-text span the link rule uses.
- `imageSrc()` is the single whitelist gate for both rules: two local forms only, flat kebab-case raster basenames (`png|webp|jpe?g|gif`); `/`, `\`, `..`, `%`, query, fragment, `https:`, `data:`, `//` and `.svg` all rejected.
- Inline image rule sits before the link rule, so `See ![x](assets/i.png) mid-sentence.` renders an `<img>` and the literal `!` never leaks.
- The inlined list loop was hoisted into `collectListItems(lines, start)` — the list branch and the legend caption share one parser, including continuation lines and level normalisation.
- Four token-only rules (`.wiki-content figure`, `figure a`, `figcaption`, `figcaption ol`) added after the existing `img` rule; zero hex/rgb literals, WIKI-06 gate green.
- 10-case renderer matrix in `test/wiki-images.test.mjs`, including single-escape assertions on both paths.

## Task Commits

1. **Task 1: End-to-end image render (tracer)** — `71d6a28f` (feat)
2. **Task 2: Renderer test matrix** — `cafd65e4` (test)
3. **Task 3: Regression sweep** — `9d226f2b` (style)

**Plan metadata:** committed with the summary commit (docs).

## Files Created/Modified

- `src/core/wiki-md.js` — `imageSrc()` + `IMG_RE`/`IMG_NAME_RE`, inline image rule, `collectListItems()` extraction, block image rule with figcaption legend.
- `src/wiki/wiki.css` — figure / figure a / figcaption / figcaption ol rules, tokens only.
- `test/wiki-images.test.mjs` — 10-case image rendering matrix (new file).

## Decisions Made

- Foreign schemes are rejected in the renderer rather than left to CSP: an emitted-but-blocked src still discloses a request in some UAs, and `img-src 'self' data:` would otherwise admit an inline SVG payload.
- `.svg` is rejected deliberately — same-origin inline SVG is script-capable and no wiki asset needs it.
- Only an ordered list is a legend; an unordered list after an image renders on its own (the legend is numbered by definition).
- One blank line is tolerated between image and legend for corpus readability; two blank lines detach the caption.

## Deviations from Plan

None — plan executed exactly as written. The only post-task change was a Prettier `arrowParens` rewrite of the new test file's one arrow function, which is exactly what Task 3's format check demanded.

## Issues Encountered

None. Pre-existing lint posture untouched: `npx eslint src/core/wiki-md.js` reports exactly its two known errors (`no-control-regex` at the token-restore regex, `no-unused-vars` `'lang'` in `renderList`) — the same two that existed before this plan, now at lines 109 and 179.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: resource-load | src/core/wiki-md.js | New `imageSrc()` boundary is the first markdown path that produces a resource load; mitigated per T-136-02/T-136-03 (two-form whitelist, flat basename, no foreign schemes) and pinned by the test matrix |

## Known Stubs

None.

## Verification

```
node --test test/wiki-images.test.mjs test/wiki-site.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs
→ tests 62, pass 62, fail 0

npx eslint src/core/wiki-md.js → 2 problems (2 pre-existing errors, 0 warnings)
npx prettier --check src/wiki/wiki.css test/wiki-images.test.mjs → all files clean

npm test → tests 3071, pass 3039, fail 0, skipped 32
```

`git diff --stat 8635584a..HEAD` lists only `src/core/wiki-md.js`, `src/wiki/wiki.css`, `test/wiki-images.test.mjs`.

## Next Phase Readiness

- Plan 136-05 can now embed `![…](assets/<slug>.png)` with a numbered ordered list directly beneath it, in both EN and FR pages.
- Plan 136-04's asset publishing has a renderer that only accepts a flat `assets/<name>` path — matching the server's flat-only `/wiki/assets/*` route (D-16).
- **WIKI-11 is only partially discharged here** (the presentation half). The annotation half — DOM-box-derived boxes and numbered callouts — lands in 136-02/136-04, and the corpus figures in 136-05. `REQUIREMENTS.md` is deliberately left untouched (the project ticks requirement boxes at milestone end, per Phase 134/135 precedent).

---
*Phase: 136-screenshot-pipeline*
*Completed: 2026-12-01*

## Self-Check: PASSED

- All four artifacts exist on disk.
- All three task commits exist (71d6a28f, cafd65e4, 9d226f2b).
- Measured commits: `git rev-list --count 8635584a..HEAD` = 3.
