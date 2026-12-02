---
phase: 135-wiki-site-at-wiki
plan: 01
subsystem: wiki
tags: [wiki, markdown, renderer, i18n, zero-deps]
requires: [docs/wiki corpus (134), scripts/i18n-scan.mjs, scripts/icons.mjs]
provides: [src/core/wiki-md.js, src/core/wiki-site.js, test/wiki-site.test.mjs]
affects: [server.js /wiki branch (plan 02+), wiki chrome assets (plan 04), search client]
tech-stack:
  added: []
  patterns: [escape-then-tag markdown rendering, position-based scanner exclusion classes, pure-helper unit testing without HTTP]
key-files:
  created:
    - src/core/wiki-md.js
    - src/core/wiki-site.js
    - test/wiki-site.test.mjs
  modified:
    - scripts/i18n-scan.mjs
    - scripts/icons.mjs
    - test/i18n-scan.test.mjs
decisions:
  - wiki-md.js is a sibling of template-md.js, not an extension — only the front-matter approach is ported; parseTemplateMarkdown byte-untouched (research Q2)
  - wiki chrome labels live in an in-file {en,fr} dict; the i18n scanner's EXCLUDED_FILES covers the module (same precedent class as seed.js/timezones.js)
  - the Lucide icon scan excludes the server-only wiki modules — the front-matter key 'section' collides with an icon name and would grow the frozen bundle
  - literal `<placeholders>` render as escaped text everywhere; HTML comments strip outside fences only (```markdown fences keep them)
metrics:
  duration: ~1 session
  completed: 2026-12-01
status: complete
plan_head_before: 853bc98928d69182c8dec393aaa4bbdf6ef05804
plan_head_after: 91ef5a33
commits: 4
actuals:
  tokens: 10400   # chars/4 over the realized diff (41,579 chars)
  tasks: 3
  commits: 4
estimate:
  tokens: 95000
  tasks: 3
---

# Phase 135 Plan 01: Wiki Engine Tracer Summary

**Pure wiki engine: zero-dependency markdown renderer + site logic (slug resolution, EN/FR negotiation, nav, search index, page shell), unit-tested against the real 62-page corpus with 27 green tests — template-md.js byte-untouched, no server wiring.**

## What Was Built

- **`src/core/wiki-md.js`** — dependency-free renderer for exactly the verified corpus construct set: flat front-matter schema (naive-parser discipline, returns null on breach), ATX headings with GitHub-compatible unicode anchors (`Labels — Writing` → `labels--writing`, `Équipes` → `équipes`, `-1/-2` dedup), pipe tables with alignment, fenced code as `<pre><code class="lang-x">` (content escaped, no highlighting, 9 languages), ordered/unordered/nested lists, blockquotes, hr, HTML-comment stripping outside fences (```markdown fences keep their comments), and an escape-then-tag inline pass (code, bold, italic, links — sibling `.md` links rewrite to `/wiki/{lang}/{slug}`, in-page anchors unchanged, externals get rel=noopener). Literal `<your-host>` / `<instance>` placeholders always survive as escaped text.
- **`src/core/wiki-site.js`** — pure helpers: `slugifyHeading` (GitHub algorithm, unicode kept), `resolveWikiPath` (locked URL scheme incl. bare-/wiki and home normalization), `redirectTarget` (Accept-Language FIRST, then user locale, then `en` — locked unusual ordering, mirroring i18n.js `negotiate()` subtag logic), `buildNav` (per-language section labels "User Guide"/"Guide utilisateur"/"Guide développeur" from an in-file dict), `prevNext`, `buildSearchIndex` (per-language `{slug,title,section,order,headings[],text}`, text tag-stripped + entity-decoded), `renderPage`/`shell` (standalone HTML: tokens.css + wiki.css links, Geist font tags, EXTERNAL `<script src="/wiki/boot.js" defer>` — no inline script per CSP `script-src 'self'`, sidebar + search box + breadcrumbs + prev/next + language switcher disabled when the slug is missing in the other language; "Projects Studio" naming, zero "gr8r").
- **`test/wiki-site.test.mjs`** — 20 unit tests + 3 full-corpus tests (23 total across tasks 1-2, 27 with wiki-structure counted together): render smoke, schema enforcement, slugifier corpus cases, URL scheme, negotiation order, nav/index/shell shapes; then the real corpus as fixture — every page parses, renders non-empty, **every in-page anchor resolves against generated ids** (unicode FR anchors included), 26 table pages / 30 fenced pages / 8 fence languages asserted, all `<placeholders>` escaped everywhere, zero "gr8r" in any rendered page.

## Verification

- `node --test test/wiki-site.test.mjs` — 23/23 pass
- `node --test test/wiki-structure.test.mjs` — 7/7 pass (D-08 SSO fence intact)
- `npm test` — **2999 tests, 0 failures** (baseline holds)
- `git diff 853bc989 -- src/core/template-md.js` — empty (byte-untouched)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] List items lacked the inline pass**
- **Found during:** Task 1 corpus run
- **Issue:** `renderList` emitted raw item text — bold/code/links inside list items would never render.
- **Fix:** run `inlinePass` per item before list assembly.
- **Files modified:** src/core/wiki-md.js — **Commit:** b9528f50

**2. [Rule 1 - Bug] Comment stripping ate comments inside ```markdown fences**
- **Found during:** Task 1 corpus run (mcp-concepts.md's AGENTS.md sample fence)
- **Issue:** stripComments ran before fence detection and removed the corpus's legitimate in-fence `<!-- … -->` sample.
- **Fix:** stripComments is fence-aware (verbatim passthrough inside fences).
- **Files modified:** src/core/wiki-md.js — **Commit:** b9528f50

**3. [Rule 3 - Blocking] i18n scan gate failed on wiki chrome literals (10 unlisted)**
- **Found during:** Task 3 (`npm test` — locale-registry-fixture + scanner contract tests)
- **Issue:** the scanner flags user-visible literals not in the src/locales catalogue; the wiki chrome's labels are an in-file `{en,fr}` dict by locked decision (decoupled from the SPA locale registry and its no-French-byte gate) — the dict IS the wiki's catalogue, but the scanner had no way to know.
- **Fix:** documented `EXCLUDED_FILES` entry for `src/core/wiki-site.js` in scripts/i18n-scan.mjs, same precedent class as seed.js/timezones.js; the scanner's own contract test updated.
- **Files modified:** scripts/i18n-scan.mjs, test/i18n-scan.test.mjs — **Commit:** 8ebd5435

**4. [Rule 3 - Blocking] Lucide icon-subset scan grew the frozen bundle ('section' → Section icon)**
- **Found during:** Task 3 (`npm test` — build-locales icon baseline tests, 185 → 186)
- **Issue:** scripts/icons.mjs sweeps every quoted token under src/; the wiki front-matter schema key `'section'` matches the Lucide "Section" icon and silently entered the shipped bundle. An interim string-split workaround was reverted as dishonest; the real fix is at the scanner.
- **Fix:** documented `EXCLUDED_FILES` guard in scripts/icons.mjs for the two server-only wiki modules (never reach the browser bundle; imported only by server.js and tests); schema stays plain `['title','section','order','lang','slug']`.
- **Files modified:** scripts/icons.mjs — **Commit:** 91ef5a33

**5. [Rule 1 - Test expectations] Test-fixture corrections during red/green**
- **Found during:** Task 1
- **Issue:** a few initial test expectations mis-measured the fixture (front-matter body leading newline; nav/prevNext fixtures mixed languages; table/fence page counts — the corpus's table files are shared across languages: 26 distinct files, 30 fenced).
- **Fix:** expectations aligned to the verified corpus inventory from 135-RESEARCH (26 table files, 30 fenced files — not per-language doubles).
- **Files modified:** test/wiki-site.test.mjs — **Commit:** b9528f50/49199f92

## Known Stubs

None — every exported helper is implemented and corpus-verified. The external assets the shell references (`/wiki/tokens.css`, `/wiki/wiki.css`, `/wiki/boot.js`) are intentionally not created here: they are later plans' scope (plan 02+ wires server routes; plan 04 ships chrome assets), and the shell references are the tracer's contract with them.

## Threat Model Check

- T-135-01 (escape-then-tag): mitigated and unit-pinned — literal placeholders survive as text corpus-wide (Task 2 test).
- T-135-02 (login redirect `next`): `resolveWikiPath`/`redirectTarget` operate on pathname only; the server plan builds `next` from `url.pathname` exclusively (its scope).
- T-135-SC (no installs): zero new npm dependencies — verified, package.json untouched.

## Self-Check: PASSED

- FOUND: src/core/wiki-md.js, src/core/wiki-site.js, test/wiki-site.test.mjs
- FOUND: b9528f50, 49199f92, 8ebd5435, 91ef5a33
- template-md.js byte-identical to plan-head-before (diff empty)
- npm test: 2999 pass / 0 fail
