# Phase 135 Discussion Log

**Date:** 2026-12-01
**Mode:** default (interactive)

## Session Summary

All 8 gray areas discussed in 4 question-turns each (2 questions per turn). All decisions unanimous with the recommended option.

## Areas Discussed

### URL scheme & routing
- Presented: path-language vs query-language; redirect vs EN landing; dedicated branch vs public/ fallback; assets location.
- Selected: `/wiki/{en,fr}/<slug>`; `/wiki` redirects via Accept-Language/cookie; dedicated server.js branch; `/wiki/assets/` from docs/wiki/assets/.

### Access & rendering locus
- Presented: behind login vs public; standalone server pages vs SPA shell.
- Selected: behind login; standalone server-rendered pages.

### Markdown rendering & theming
- Presented: extend template-md vs new parser; boot/cache vs per-request vs client; shared tokens vs standalone CSS.
- Selected: extend template-md; boot/mtime-keyed cache; shared tokens + own layout; dark mode follows app theme.

### Client-side search
- Presented: boot-built index vs fetch-pages; sidebar live results vs modal palette.
- Selected: boot-built per-language JSON index; sidebar live results.

### Navigation furniture
- Presented: full nav set vs sidebar only; same-slug lang swap vs other-lang home.
- Selected: full nav set (sidebar + prev/next + breadcrumbs); same-slug swap, disabled when missing.

### Caching & CSP
- Presented: ETag revalidate vs no-store; no CSP change vs tighten.
- Selected: ETag revalidate for HTML, immutable assets; no CSP change.

### 404 & slug drift
- Presented: wiki-styled 404 vs plain; no redirects vs redirect map.
- Selected: wiki-styled 404; no redirects (slugs = filenames).

### Dev workflow & tests
- Presented: mtime-keyed cache vs boot-only; unit+smoke vs server integration.
- Selected: mtime-keyed cache; unit + render smoke tests.

## Agent Discretion Items
- Search match ranking (title > headings > body), exact wiki header contents, breadcrumb rendering details, test file layout — left to research/planning.

## Deferred Ideas
- None.
