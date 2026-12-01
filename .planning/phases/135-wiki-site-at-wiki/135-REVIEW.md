---
phase: 135-wiki-site-at-wiki
reviewed: 2026-12-01T00:00:00Z
depth: standard
scope: 853bc989..HEAD (excluding .planning/, docs/wiki/ prose)
files_reviewed: 13
files_reviewed_list:
  - src/core/wiki-md.js
  - src/core/wiki-site.js
  - src/wiki/boot.js
  - src/wiki/search.js
  - src/wiki/wiki.css
  - server.js (wiki branch + MIME map + dispatch placement)
  - scripts/i18n-scan.mjs
  - scripts/icons.mjs
  - test/wiki-site.test.mjs
  - test/wiki-search.test.mjs
  - test/wiki-i18n.test.mjs
  - test/wiki-phase-gate.test.mjs
  - test/i18n-scan.test.mjs
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
status: issues_found
---

# Phase 135: Code Review Report

**Reviewed:** 2026-12-01 (diff 853bc989..HEAD)
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found (2 warnings, 4 info; no critical findings)

## Summary

The wiki engine (wiki-md.js, wiki-site.js), the server branch (handleWiki + dispatch placement + MIME additions), the client chrome (boot.js, search.js) and 4 test files were reviewed at standard depth, including full-corpus verification (all 116 wiki/i18n tests pass against HEAD).

The security posture is solid: the auth gate runs first in handleWiki, the 302 `next` is built only from `url.pathname` with encodeURIComponent plus redundant `//`/`\`/`://` assertions (open redirect structurally impossible), the assets route rejects `/`, `\`, and NUL after a single decodeURIComponent and then applies resolve + separator-aware containment (double-encoding, dot-segments and sibling-prefix attacks all 404 — verified by trace), the chrome route is restricted to `[A-Za-z0-9_-]+\.(js|css)` with containment, search-index.json is served strictly post-auth, and the HTML paths apply escape-then-tag consistently — except for the two warnings below. The search results DOM is createElement/textContent only (no innerHTML anywhere in src/wiki). The composed HTML correctly bypasses the shared gzip cache and carries its own content-hash ETag. Dispatch placement (after /api/, before serveStatic) does not alter any existing route; the MIME additions (.md, .gif) are inert for existing routes.

Both warnings exploit content that would have to enter the repo corpus/chrome — trusted, code-reviewed content — so they are hardening findings, not exploitable-today vulnerabilities. No critical issues found.

## Warnings

### WR-01: Unescaped `p.title` in the styled 404 page — escape-then-tag discipline broken

**File:** `server.js:14070` (also mirrored verbatim in `test/wiki-phase-gate.test.mjs:84-86`, so the phase-gate test reproduces the bug rather than catching it)
**Issue:** `wikiNotFoundPage` interpolates `p.title` raw into the link list HTML: `'<li><a href="...">' + p.title + '</a></li>'`. Titles come from corpus front matter parsed by `parseWikiDoc`'s `/^([a-z]+):\s*(.*)$/` regex, which allows arbitrary characters — including `<img src=x onerror=...>`. Every other title interpolation in the codebase (renderPage title, nav, pager) goes through `escapeHtml`; this one path does not. Not exploitable today (title values in the corpus are plain prose), but it is exactly the hole the renderer's stated discipline exists to close, and a future corpus edit silently reopens it.
**Fix:**
```js
.map((p) => '<li><a href="/wiki/' + lang + '/' + p.slug + '">' + escapeHtml(p.title) + '</a></li>')
```
(`p.slug` is safe — it passed `^[a-z0-9-]+$` validation — but escaping it too would not hurt.) Mirror the fix in the phase-gate test's `renderWiki404` and add an assertion that a hostile title renders escaped.

### WR-02: Markdown link renderer does not restrict URL schemes — `javascript:` hrefs pass through

**File:** `src/core/wiki-md.js:89-95`
**Issue:** The inline link pass escapes quotes (blocking attribute injection — the escape-then-tag order holds), but the emitted `href` value is whatever follows `](` with no scheme validation. `[click](javascript:alert(1))` renders `<a href="javascript:alert(1)">`, which executes on click; `data:text/html;...` similarly. Attribute-escaping neutralizes quotes, but `javascript:alert&#40;1&#41;`-style payloads decode back in attribute context and run. The current corpus contains no such links, but the renderer is the security boundary for the whole corpus, and it currently trusts the URL field of every link it renders.
**Fix:** whitelist schemes in the link pass, treating anything else as dead text or a relative path:
```js
const safe = /^(https?:\/\/|\/|#|mailto:)/i.test(url);
if (!safe) return keep('<span class="wiki-bad-link">' + text + '</span>');
```

## Info

### IN-01: `headingsFromHtml` only indexes h1–h4

**File:** `src/core/wiki-site.js:159`
**Issue:** The regex `<h[1-4]` silently drops h5/h6 headings from the search index; body-tier matching still catches their text, so a heading match degrades to tier 2 instead of tier 1. Cosmetic ranking drift only.
**Fix:** widen to `<h[1-6]` (or document the h1–h4 cap).

### IN-02: `findLanguage` fallback regex can false-match `hreflang`

**File:** `src/wiki/search.js:87`
**Issue:** The string fallback `/lang="(en|fr)"/` matches inside `hreflang="fr"` (the switcher attribute). Harmless in practice because the shell always stamps `data-lang` on `<body>` (matched first), but the fallback is a substring match, not an attribute match.
**Fix:** anchor it: `/\blang="(en|fr)"/` still matches hreflang; use `/[<\s]lang="(en|fr)"/` or parse only the `<html …>` tag.

### IN-03: ETag revalidation uses exact string equality on If-None-Match

**File:** `server.js:14132-14136`, `14184-14188`, `14217-14221` (three branches) and `src/core/wiki-site.js:277-280`
**Issue:** Comparing `req.headers['if-none-match'] === etag` does not handle comma-separated etag lists, `W/` prefix variance from proxies, or `*`. RFC 7232 says the comparison should be weak-comparison over the list. In practice browsers echo the etag back verbatim, so behavior is correct for the intended clients; this is standards-strictness only.
**Fix:** split on `,`, strip `W/` and quotes, compare against `*` too — or accept and document the limitation.

### IN-04: Legacy `RegExp.$1` usage

**File:** `src/wiki/search.js:87`
**Issue:** `RegExp.$1` is a deprecated (Annex B) global; it also silently depends on the preceding `exec` on the same line. Works today, but fragile under refactoring.
**Fix:** capture the match object: `const m2 = /lang="(en|fr)"/.exec(root); raw = m2 ? m2[1] : null;`

## Verified-clean items (focus list)

- **Path traversal (`/wiki/assets/*`):** airtight. Single `decodeURIComponent` (double-encoding is inert: `%252e%252e%252f` decodes once to literal text with no separator, then stats to 404); `/`, `\`, NUL rejected post-decode; `..` → resolve lands outside root → `isPathContained` separator-aware check rejects (the startsWith-sibling bug is correctly avoided); WHATWG URL normalizes `%2e` dot-segments in `url.pathname` before the handler sees them. Chrome route additionally constrained to a no-dot, no-slash filename class.
- **Auth gate:** `currentUser` is awaited before any wiki byte or index is served, including search-index.json and assets. 302/401 split matches the established `/w/:slug/file` pattern. No pre-auth leakage found.
- **Open redirect:** `next` is `encodeURIComponent(url.pathname)` — query excluded, and the four redundant assertions (`/`-prefix, no `//`, no `\`, no `://`) hold; `/login?next=...` is always path-only.
- **XSS in renderer:** escape-then-tag holds for text, code spans, fences, tables, headings (slugs strip quotes), placeholders, and all shell interpolations except WR-01; attribute values are escaped or schema-validated; search DOM is textContent-only; CSP `script-src 'self'` with zero inline scripts (test-pinned).
- **server.js integration:** `/wiki` branch placed after `/api/` and before serveStatic; no existing route modified; composed HTML never touches gzipCache; HEAD handled everywhere; mtime stat-then-read TOCTOU is benign for a docs corpus (worst case: one stale render, corrected next request); cache invalidation correctly rebuilds nav + index when any page changes and drops removed slugs.
- **Tests:** the four wiki test files assert real behavior (corpus-wide render, traversal rejection, no-inline-script gate, index shape/language isolation, bilingual fidelity) and would not pass on trivially broken code — except that the 404 mirror in wiki-phase-gate.test.mjs copies the WR-01 bug verbatim, so that specific path is unguarded.

---

_Reviewed: 2026-12-01_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE
