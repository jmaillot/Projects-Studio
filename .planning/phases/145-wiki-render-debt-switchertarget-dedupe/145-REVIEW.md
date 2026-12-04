---
phase: 145-wiki-render-debt-switchertarget-dedupe
reviewed: 2026-12-04T15:20:38Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - server.js
  - src/core/wiki-site.js
  - test/wiki-i18n.test.mjs
  - test/wiki-phase-gate.test.mjs
  - test/wiki-site.test.mjs
  - test/wiki-mobile-menu.test.mjs
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: issues_found
---

# Phase 145: Code Review Report

**Reviewed:** 2026-12-04T15:20:38Z
**Depth:** standard
**Files Reviewed:** 6
**Status:** issues_found

## Summary

Scope: the two production/fixture commits `1ca836e7` and `e376cf07` (`git diff d25fc3fd..e376cf07` over `server.js`, `src/core/wiki-site.js`, and four `test/wiki-*.test.mjs` files).

The core dedupe is sound and I could not break it for any real corpus route. `handleWiki` now sources the switcher target exclusively from the tested `switcherTarget` helper, `renderPage` emits that URL verbatim, and the eligibility predicate is semantically equivalent to the removed inline ternary for every slug that actually resolves to a page (the gate's 66/66 byte-parity claim holds). The migrated test fixtures keep independent literal assertions (e.g. `wiki-phase-gate.test.mjs:220-221` asserts both the helper's return value *and* the literal rendered href), so the tests are not tautological, and no production caller of `renderPage`/`shell` was left passing a bare slug.

Two concerns are worth the team's attention, both around what the dedupe did **not** cover rather than what it broke:

1. The dedupe hardened the switcher's `otherPages` lookup (`switcherTarget` uses `hasOwnProperty`) but left the structurally identical page lookup `pages[resolved.slug]` (server.js:14632) as a raw bracket access on a plain `{}`. For the one `Object.prototype` name the route grammar admits — `constructor` — this diverges: the switcher output for `/wiki/{en,fr}/constructor` changed from a live link to a disabled span, and neither route is in the 66-URL parity gate, so the change was not verified.
2. `renderPage` now emits a fully caller-supplied href verbatim and unescaped, where the old code structurally enforced the `/wiki/{other}/` prefix. This is a defense-in-depth reduction on an exported, publicly-rendered function (not currently reachable with attacker data).

One pre-existing info-level dead expression sits inside the changed `renderPage`.

## Warnings

### WR-01: Dedupe leaves `constructor` slug divergent — unguarded page lookup + ungated behavior change

**File:** `server.js:14632` (root cause, pre-existing, adjacent to the changed line 14642)
**Issue:** The page lookup `const page = pages[resolved.slug];` is a raw bracket access on a plain object (`wikiCache.pages[lang] = {}`, server.js:14443; `const wikiCache = { …, pages: {}, … }`, server.js:14423). The route grammar `/^\/wiki\/(en|fr)\/([a-z0-9-]+)$/` admits exactly one `Object.prototype` member as a slug: `constructor` (verified — every other prototype member contains uppercase or `_`, which `[a-z0-9-]+` rejects). Empirically:

- `resolveWikiPath('/wiki/en/constructor')` → `{lang:'en', slug:'constructor'}`
- `pages['constructor']` → `Object.prototype.constructor` (a function → **truthy**)

So `if (!page) return wikiNotFoundPage(...)` is skipped and `handleWiki` renders a full-chrome page with `page.title`/`page.section`/`page.html` all `undefined` → **HTTP 200 with empty content instead of the styled 404**. This root bug is pre-existing and untouched by the diff.

The diff interacts with it: `switcherTarget` correctly rejects the prototype key via `hasOwnProperty`, so for `/wiki/{en,fr}/constructor` the switcher changed from the old behavior (`otherPages['constructor']` truthy → live link to `/wiki/{fr,en}/constructor`) to a **disabled span**. Verified:
```
switcherTarget('constructor','en',{})            -> null            (new: disabled)
({})['constructor'] ? 'constructor' : null       -> 'constructor'   (old: live link)
```
The 66-route byte-parity gate only probes real corpus slugs, so this behavior change on the two `constructor` routes is **not covered** by the gate and was not asserted anywhere. The parity claim "behavior byte-identical" is therefore true for the corpus but incomplete for the full reachable route grammar.

**Fix:** Guard the page lookup the same way the helper already guards `otherPages`, which makes `constructor` 404 correctly and restores consistency between the two lookups:
```js
// server.js:14632
const page = Object.prototype.hasOwnProperty.call(pages, resolved.slug) ? pages[resolved.slug] : undefined;
if (!page) return wikiNotFoundPage(req, res, lang);
```
Or build the per-language maps with a null prototype (`wikiCache.pages[lang] = Object.create(null)`) so no `Object.prototype` member can ever masquerade as a page. Then add `/wiki/en/constructor` (assert 404) to the parity/gate route inventory so the grammar edge is pinned.

### WR-02: `renderPage` emits the switcher href verbatim, unescaped and without a prefix guard

**File:** `src/core/wiki-site.js:212`
**Issue:** The anchor arm now does `'<a class="wiki-lang-switch" href="' + langSwitchTarget + '" …'`. This is the only href in `renderPage` whose **entire** value is supplied by the caller — every other URL in the function (nav links, prev/next, `sectionHome`, the home link) is built inside `renderPage` from the regex-constrained `lang` and `slug`. It is also the only dynamic attribute value in the function **not** passed through `escapeHtml` (titles, labels, and section names all are; `escapeHtml` escapes `& < > " '`).

The pre-dedupe code structurally enforced safety: it built `href="/wiki/' + other + '/' + langSwitchTarget + '"`, so even a garbage `langSwitchTarget` was confined after the `/wiki/{other}/` prefix (e.g. `javascript:…` became the harmless `/wiki/en/javascript:…`). The new verbatim contract removes that structural guarantee and relocates it entirely to the caller. Not reachable today — the sole production source is `switcherTarget`, which only ever returns a regex-constrained `/wiki/{en,fr}/{slug}` URL or `null`, and the docblock documents the contract — but `renderPage` is exported (and aliased as `shell`) and renders on the public, anonymous surface, so this is a real defense-in-depth reduction and is in mild tension with the project's own note in `145-RESEARCH.md:157` ("do not let arbitrary URL/HTML data reach the anchor"). A future caller wiring attacker-influenced data could produce attribute injection or a `javascript:` URI.

**Fix:** Escape the value on emission (legitimate `/wiki/en/tasks` URLs pass through unchanged, so byte-parity is preserved), and optionally re-assert the root-relative `/wiki/` prefix to keep the structural guarantee inside the renderer:
```js
// src/core/wiki-site.js:211-212
const switcher = langSwitchTarget
  ? '<a class="wiki-lang-switch" href="' + escapeHtml(langSwitchTarget) + '" hreflang="' + other + '">' + escapeHtml(labels.otherLang) + '</a>'
  : /* …unchanged disabled span… */;
```
If the verbatim/no-guard contract must stay byte-exact, at minimum add an assertion or dev-time check that `langSwitchTarget` starts with `/wiki/` so a misuse fails loudly rather than rendering an arbitrary href.

## Info

### IN-01: No-op ternary for `sectionHome` inside the changed `renderPage`

**File:** `src/core/wiki-site.js:209`
**Issue:** `const sectionHome = sectionId ? '/wiki/' + lang + '/' : '/wiki/' + lang + '/';` — both branches are byte-identical, so the ternary is dead logic. Pre-existing and not touched by this diff, but it sits in the changed function and is already noted in `.planning/research/ARCHITECTURE.md`. Logged as an observation only (out of this plan's scope).
**Fix:** Collapse to `const sectionHome = '/wiki/' + lang + '/';` (or, per ARCHITECTURE.md, distinguish the 404 breadcrumb case if the empty-anchor issue is ever addressed).

---

_Reviewed: 2026-12-04T15:20:38Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
