# Phase 135: Wiki Site at /wiki/ - Research

**Researched:** 2026-12-01
**Domain:** zero-dependency server-side markdown serving in a hand-rolled `http.createServer` app
**Confidence:** HIGH (all claims below are read from the live tree this session, with file:line evidence)

## Summary

Phase 135 joins a new `/wiki/*` route family into `server.js`'s existing dispatch chain, renders `docs/wiki/{en,fr}/*.md` to standalone HTML pages, and adds client-side search — all with zero new runtime deps. The codebase already provides almost every primitive: `sendFile()` (ETag/304/gzip/headers, server.js:13870-13902), the security-headers/CSP block (server.js:13851-13862), `parseCookies`/`currentUser` session machinery (server.js:6443-6521), the login-redirect pattern for document navigations (server.js:14474-14483), and the `cacheControl()` assets rule that will serve `/wiki/assets/*` as immutable for free (server.js:13904-13908).

Two research findings materially change the plan shape:

1. **`src/core/template-md.js` is not a markdown renderer.** It parses template *drafts* (offset headings → subtask trees, `parseTemplateMarkdown` → a template object). Its output shape is useless for wiki HTML. The correct move within the locked "one parser family, zero new deps" decision is a **new sibling module** (`src/core/wiki-md.js` + `src/core/wiki-site.js`) that reuses the front-matter approach (template-md.js:44-58 and the reference implementation in test/wiki-structure.test.mjs:19-39) while `parseTemplateMarkdown` stays byte-untouched — zero regression risk to template import, which is exactly what its test coverage pins.
2. **The CSP blocks inline scripts.** `script-src 'self'` (server.js:13858) with no `'unsafe-inline'` — the theme-boot snippet must ship as an **external JS file**, not an inline `<script>`. The 135-CONTEXT assumption ("theme boot fits within current policy") holds only for external scripts and inline *styles* (`style-src 'unsafe-inline'` is present). One deviation flag for the planner below.

**Primary recommendation:** add a `/wiki` `else if` branch in the request chain (server.js:14441-14507) before `serveStatic`; a new `src/core/wiki-md.js` renderer for the verified construct set; a new `src/core/wiki-site.js` owning routing helpers, nav/search-index assembly and page shell; tokens served from `src/styles/tokens.css` (plain CSS, no build syntax) + a small `wiki.css`; external `wiki-boot.js` for theme; per-language search index JSON; pure helper exports so all tests are `node --test` unit tests with no server spin-up.

<user_constraints>
## User Constraints (from CONTEXT.md)

All serving decisions in `135-CONTEXT.md` §Implementation Decisions are LOCKED (URL scheme, auth, render locus, parser family, mtime cache, tokens+data-theme, search shape, nav set, caching/CSP, 404, tests). This research validates the HOW only. Binding carried rulings: D-01 (no hardcoded GitHub URLs), D-08 (SSO operator disclosure out of user-guide content — enforced by test/wiki-structure.test.mjs), "Projects Studio" naming, zero new runtime npm dependencies.

Deviation flag (one, narrow): the locked "no inline JS beyond the theme boot" works only if the theme boot is an **external** script — CSP `script-src 'self'` (server.js:13858) forbids inline scripts. This does not change any user-visible decision; planner should note it in PLAN.md.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WIKI-05 | Serve wiki at `/wiki/*`, server-side markdown render, zero new runtime deps | Q1 routing slot + sendFile reuse; Q2 renderer design; dispatch chain evidence server.js:14441-14507 |
| WIKI-06 | gr8r design tokens, dark mode, responsive | Q3: tokens.css served raw, `data-theme` mechanism, external boot script, Geist font links from dist/index.html:17-22 |
| WIKI-07 | Sidebar (User/Developer Guide), prev/next, breadcrumb | Q2/Q4: front-matter `section`+`order` (locked schema, test/wiki-structure.test.mjs:9-11) drives nav; 134-OUTLINE is slug/section/order source of truth |
| WIKI-08 | Client-side full-text search | Q4: per-language index `{slug,title,section,order,headings,text}`, ~170-200 KB/language pre-gzip |
| WIKI-09 | EN+FR switcher, FR per glossary | Q5 redirect logic + switcher: same slug cross-language (1:1 pairing pinned by test/wiki-structure.test.mjs:75-85); chrome labels per-language dict |
</phase_requirements>

## Findings per research question

### Q1 — server.js routing, auth, assets, MIME, CSP

**Routing slot.** The request pipeline is a flat `async` chain inside `http.createServer` at server.js:14441-14507: upload POST → `/w/:slug/file/:id` GET → `/unsubscribe` → logo routes → `/mcp` → `/api/` → **`else serveStatic`**. The wiki branch slots as one more `else if (url.pathname.startsWith('/wiki'))` anywhere before the final `else` (simplest: right before the `/api/` branch or right after it — before `serveStatic` either way). `serveStatic` (server.js:13910-13946) maps paths under `ROOT = dist/` (server.js:159) and SPA-fallbacks extensionless GETs to `dist/index.html` — the wiki must intercept first or `/wiki/en/index` would render the SPA. Quote from the decision: "wiki is NOT part of the SPA; no `public/` copies" — satisfied by the dedicated branch.

**Auth pattern to copy.** Session = cookie `projects_session` (`COOKIE = 'projects_session'`, server.js:351), opaque token hashed into the `sessions` table. `currentUser(req)` (server.js:6503-6521) parses cookies and does the `sessions join users` lookup. For API routes, `requireUser` answers JSON 401 — wrong shape for a top-level wiki navigation. The pattern to copy is the **file-GET document-navigation redirect** at server.js:14474-14483: unauthenticated + `Sec-Fetch-Dest: document` (or absent) → `302 Location: /login?next=<url.pathname>`, built from `url.pathname` only (never query, path-only by construction, leading-slash asserted — open redirect structurally impossible). Unauthenticated *fetch* requests (Sec-Fetch-Dest empty/fetch from the search client) → JSON 401 `signInRequired`. This also matches the T-12-13 contract comment: "Do not touch requireUser/requireWorkspace themselves".

**Assets sub-serving.** `/wiki/assets/*` maps to `docs/wiki/assets/` with a path-containment check identical to serveStatic's `file.startsWith(ROOT + path.sep)` guard (server.js:13925). Routing the file through `sendFile(req, res, file, stat)` gives, for free: weak ETag from size+mtime (server.js:13872), 304 handling, gzip with an mtime-keyed cache (server.js:13886-13897), `securityHeaders`, and — via `cacheControl()` — `'public, max-age=31536000, immutable'` for anything whose path contains `/assets/` (server.js:13905). **The immutable long-cache for `/wiki/assets/*` falls out of the existing rule automatically** if the on-disk path contains `docs/wiki/assets/` — no new cache logic needed.

**MIME map gaps (verified, server.js:13831-13847).** Present: `.html .js .mjs .css .json .map .svg .png .jpg .jpeg .webp .ico .woff2 .txt .webmanifest`. **Missing: `.md`** (and `.gif`). `.md` matters only if raw markdown is ever served from `/wiki/assets/`; phase 136 will put screenshots there (png/webp — covered). Add `.md: 'text/markdown; charset=utf-8'` to the MIME map as cheap future-proofing; `.gif` too if desired. The generated wiki HTML is not served through `sendFile` (it is composed, not read from disk) — see Q4/caching for its header approach.

**CSP compatibility.** `securityHeaders()` (server.js:13851-13862): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'`. Implications for the wiki page shell:
- External scripts (theme boot, search) from `/wiki/*` or `/assets/*`: ✅ `'self'`.
- **Inline `<script>`: ❌ blocked.** The theme-boot must be `<script src="/wiki/boot.js" defer>` (or served from dist). This is the one deviation from the context's phrasing, flagged in User Constraints.
- Inline `<style>` blocks: ✅ `'unsafe-inline'` in style-src. A small inline `<style>` for page CSS is allowed; alternatively a `/wiki/wiki.css` link — both work.
- Google-font `<link>` tags: ✅ style-src/font-src already whitelist fonts.googleapis.com/gstatic.com (the app loads Geist via those, dist/index.html:17-22).
- Images `img-src 'self' data:`: ✅ screenshots at phase 136.
- `connect-src 'self'`: ✅ `fetch('/wiki/en/search-index.json')`.
- `X-Frame-Options: DENY` applies — fine, wiki pages are never framed in this phase.

**Auth/session evidence for the redirect:** `parseCookies` (server.js:6443-6457), `setSessionCookie` attributes (`Path=/; HttpOnly; SameSite=Lax`, server.js:6461-6467). The wiki needs no new cookie.

### Q2 — template-md.js capabilities audit & minimal extension

**What template-md.js actually is.** `parseTemplateMarkdown(text)` (src/core/template-md.js:79-201) returns a *template draft* object (`kind/name/icon/color/body.subtasks`), not HTML or prose. Its heading handling is domain-specific (`## +3d Fix the login` → day offsets, template-md.js:60-65), its "notes" collection (lines 66-77) is not a paragraph model, and it has **no tables, no fenced-code handling, no inline formatting, no link handling at all**. The only genuinely reusable piece is the front-matter approach: `frontMatter()` (template-md.js:44-58, ~15 lines, flat `key: value` lines between leading `---` markers) — and the *contract-grade* reference implementation is `parseFrontMatter` in test/wiki-structure.test.mjs:19-39, which pins the schema (REQUIRED_KEYS `['title','section','order','lang','slug']`, integer `order`, kebab-case slug, flat key:value only — "anything a naive parser could not read must fail here", test line 15-18).

**Verified construct inventory of the actual corpus** (62 files scanned this session):

| Construct | Present? | Evidence |
|---|---|---|
| Front-matter `---` block | every page | docs/wiki/en/index.md:1-7 (title/section/order/lang/slug) |
| ATX headings `#`..`####` | all 31 EN pages have exactly one `# ` h1 | grep `^# ` = 31 files |
| **Tables** (`\|` rows) | **26 files** | grep `^|` — needs full pipe-table support |
| **Fenced code** | **30 files**, 9 fence languages | `json`(184), `sh`(94), `dotenv`, `yaml`, `bash`, `sql`, `markdown`, `cron`, bare — renderer must not syntax-highlight (no deps) and must escape content |
| Inline code, bold, italic | throughout | standard inline rules |
| Ordered/unordered/nested lists | throughout | index.md:13-20 sample |
| Links — relative page links | many, `](slug.md)` form | e.g. index.md → `getting-started.md` |
| Links — in-page anchors | many, incl. **unicode FR anchors** | `](#équipes)`, `](#labels--écriture)`, `](#erreurs-errors)` |
| Links — external https | exactly 2 | `https://lucide.dev` in mcp-command-manual.md:657 / fr:663 |
| Links — **repo-relative** | **5 occurrences, dead under /wiki** | `](../../DEPLOY.md)`, `](../../POSTGRES.md)`, `](../../project-templates.md)` in en+fr templates.md:77/80, development.md:13-14 |
| Images | **ZERO** (`![` and `<img` = 0 matches) | phase 136 introduces them |
| Inline HTML tags | **ZERO real tags** | the only `<...>` sequences are literal placeholders like `https://<your-host>` (deploy-sso-oidc.md:73,233) and `<instance>-<scope>` archive names (deploy-backups-restore.md:199-202) — **these must be HTML-escaped, never parsed as tags** |
| HTML comments | 6 files | `<!-- Derived from docs/DEPLOY.md §N … -->` provenance comments (deploy-pwa.md:9, deploy-sso-oidc.md:9, …) — strip at render |
| Blockquotes | 6 files | `^>` |
| Bare URLs in text | yes (`https://<domain>/mcp` etc.) | escape angle brackets, autolink optional |

**Recommended extension approach (satisfies the locked "one parser family" decision):**
- **Do not modify `src/core/template-md.js` at all.** Its behavior is pinned by template tests; touching it is pure regression risk with zero upside.
- New `src/core/wiki-md.js`: a ~200-line dependency-free renderer covering exactly the verified set above — front-matter strip (port of the 15-line `frontMatter` approach), block parser (tables, fences, lists, blockquotes, headings), inline pass (code/bold/italic/links) with **everything HTML-escaped before tag insertion**. Fence languages are rendered as `<pre><code class="lang-json">` with no highlighting.
- New `src/core/wiki-site.js` (or same file): heading anchor IDs + link rewriting + nav/index assembly.
- **Anchor IDs must match GitHub's slug algorithm** because the corpus was authored against it: lowercase; strip punctuation (keep unicode letters); spaces → `-`; consecutive punctuation collapses to `-` (visible in the corpus: `#labels--writing` from "Labels — Writing", `#backups--governance` from "Backups & Governance", `#erreurs-errors` from "Erreurs (Errors)"). FR anchors carry raw unicode (`#équipes`) — the `id` attribute and the `text` used for slugifying must both be the unicode string.
- **Link rewriting** (render time): `](slug.md)` → `/wiki/{lang}/slug`; `](#anchor)` unchanged (anchor ids generated per above); the 5 repo-relative links (`../../DEPLOY.md` etc.) have no in-app target — recommend a small corpus edit in this phase rewriting them to the corresponding wiki pages (D-01 forbids GitHub URLs, and serving raw repo paths is out of scope); planner should make this an explicit content task, not a silent renderer behavior.
- **Regression safety:** template import path untouched (no edit to template-md.js); new module gets its own unit tests mirroring the wiki-structure.test.mjs discipline.

### Q3 — Page shell: tokens, data-theme, wiki.css

**Token source.** `src/styles/tokens.css` is **plain CSS with no `@import`/`@apply`/Tailwind syntax** (verified: grep of the file returns no at-rule imports; 161 lines) — it can be served raw at `/wiki/tokens.css` without Vite. Structure verified: light palette on bare `:root` (tokens.css:5-…), dark fallback `:root:not([data-theme='light'])` at tokens.css:101 (system-dark when the attribute is absent), explicit `:root[data-theme='dark']` at tokens.css:141. `--accent` is swappable via `data-accent`; density/side/motion ride `data-side`/`data-density`/`data-motion` attributes.

**How the app sets the theme today.** `applyPrefs()` in src/core/theme.js:6-20 sets `data-theme` on `documentElement` from `S.prefs.theme` (`'system'` → attribute removed; otherwise the value). **The app persists prefs in `localStorage` under `STORE_KEY = 'projects.v2'` (src/core/store.js:9), not in any cookie** — verified: no `theme` cookie exists anywhere in server.js, and store.js:44/230/254 read/write `localStorage.getItem('projects.v2')`. A server-rendered page cannot read localStorage at HTML-build time; hence the boot script.

**Recommended theme boot (CSP-safe, matches the locked "cookie or inline theme-boot, falling back to prefers-color-scheme"):**
- External static file served by the wiki branch (e.g. `/wiki/boot.js`, a ~15-line file — source it at `src/wiki/boot.js` or `docs/wiki/assets/`… note: `docs/wiki/assets/` is phase-136 screenshots territory and gets `immutable` caching from `cacheControl()`; the boot script should instead live at a no-cache path, e.g. served like `index.html` with `'no-cache'`).
- It mirrors `applyPrefs` exactly: `try { const d = JSON.parse(localStorage.getItem('projects.v2')); const t = d?.prefs?.theme; if (t && t !== 'system') document.documentElement.setAttribute('data-theme', t); } catch {}`. When unset/`'system'`, tokens.css's `:root:not([data-theme='light'])` rule already falls back to `prefers-color-scheme` (tokens.css:101) — the "not OS-only" requirement is met because an explicit stored choice is applied, and 'system' follows the OS as the app itself does.
- Same-origin localStorage is readable from a wiki page (no cookie needed); a Set-Cookie mirror is unnecessary. If the planner prefers a cookie anyway, `document.cookie` writes from `boot.js` would work but add state — recommend the localStorage read.
- `data-accent`/`data-density` can be copied the same way in the same script (2 extra lines) for full visual parity.

**Font.** dist/index.html:17-22 loads Geist + Geist Mono from fonts.googleapis.com with `media="print"` swap trick; CSP already whitelists both hosts. Copy the same three tags (`preconnect` ×2 + stylesheet) into the wiki shell.

**wiki.css (minimal).** ~150-250 lines using tokens only: `.wiki-layout` grid (sidebar 260px + content, collapsing to single column under ~900px for responsiveness), sidebar section headers + page links (`.active` state via `--accent-soft`), breadcrumbs, prev/next footer, `table` borders (`--border`, striped `--surface-2`), `pre` blocks (`--surface-3`/`--border`, mono font Geist Mono), `blockquote`, `code` inline styling. Ship as a second stylesheet link (`/wiki/wiki.css`); inline `<style>` is also CSP-legal if the planner prefers one file fewer.

### Q4 — Search index

**Recommended data shape (per language, one JSON file):**
```json
[
  { "slug": "tasks", "title": "Tasks", "section": "user-guide", "order": 4,
    "headings": ["Statuses", "Subtasks", "Dependencies"],
    "text": "…stripped body text…" }
]
```
- `headings` as an array enables the locked ranking (title > headings > body) with three simple substring/word-match passes client-side; no scoring library needed.
- **Text source: the rendered HTML, tags stripped.** Reasons: (a) it is already computed and cached per page (no second markdown pass); (b) it matches what the user actually sees (fence languages, table cell text included; front-matter and HTML comments excluded); (c) stripping is one regex replace of `<[^>]+>` over the body fragment plus entity decode. Raw md would leak fence syntax and link targets into the index.
- **Size estimate (measured):** EN corpus = 188,136 bytes of raw markdown across 31 files (measured via `wc -c docs/wiki/en/*.md`); FR slightly larger (~244/268 KB on-disk incl. FS block overhead). Stripped text ≈ 140-170 KB per language; JSON escaping +15%; **≈ 160-200 KB per language, ~45-55 KB gzipped** — trivially one fetch, exactly as decided. (Search index ships without gzip by default unless routed through sendFile-like compression; either fine.)
- Built at boot/first-request from the mtime-keyed page cache, cached with its own ETag; the decision's "server builds a per-language JSON index at boot from the cached rendered content" maps 1:1.
- Serve at `/wiki/{en,fr}/search-index.json` (per-language URL keeps the client fetch trivial: the page knows its language) or a single `/wiki/search-index.json?lang=` — per-language path recommended; decision text names the bare URL but "one index per language" is the locked semantics, and the path-per-language form satisfies both readings.
- Client: sidebar search box, `input` → filter/rank in memory (title hit > heading hit > body hit), render top ~8 results as links. No highlight, no modal (locked).

### Q5 — Bare `/wiki` redirect

- Parse `Accept-Language` (e.g. `fr-CA,fr;q=0.9,en;q=0.8;q=…`): split on `,`, take each tag's base subtag before `-`, first entry whose subtag is `en` or `fr` wins (simple prefix rule; q-weight ordering only matters if the first supported entry is not first overall — the project's own client negotiation does exactly this: `negotiate()` in src/core/i18n.js:116-130, "first supported entry of the preference list wins", subtag prefix, clamped to registry — mirror it server-side).
- **Order per the locked decision: Accept-Language first, then session/user preference.** The user's stored locale exists: `currentUser()` selects `u.*` and `users.locale` is a real column (additive migration, server.js:1201 `adapterEnsureColumn('users', 'locale', 'text')`); the language "lives on the account (users.locale), never in the shared document" (src/core/store.js:24). So: `Accept-Language` match → else `user.locale` when it is `en`/`fr` → else `'en'`. (Note the unusual ordering — normally the account pref outranks the browser — but it is locked verbatim: "Accept-Language first, then session/user preference".)
- Response: `302` (temporary, so future preference logic stays free) `Location: /wiki/{lang}/` — redirecting to the *home page* of that language, per "redirects to the language home". `/wiki/` (trailing slash) and bare `/wiki` both enter the same helper. `/wiki/{lang}` without trailing slash: normalize to `/wiki/{lang}/` (the home page is `index` slug, decision-compatible: "explicit `/wiki/en/` and `/wiki/fr/` always work").
- Auth note: the redirect decision happens **after** the auth gate (unauthenticated users hit the login redirect first — the wiki is in-app documentation). `currentUser()` is needed anyway for the preference fallback, so one lookup serves both.

### Q6 — Test approach

**What exists.** The project convention is `node --test` with two families:
1. **startServer e2e** (94 files import `startServer` from test/helpers/server.mjs; e.g. test/backup-routes.test.mjs, test/unsubscribe-route.test.mjs boots a real server, signs up, logs in, `fetch()`es routes with `redirect: 'manual'`).
2. **Pure unit tests** reading files/exports with plain asserts (test/wiki-structure.test.mjs is exactly this shape: `import { test } from 'node:test'`, fs/path, no server).

**The locked decision excludes family 1**: "No full HTTP e2e server spin-up in tests." Therefore the wiki module must be built as **pure, exported helpers** so every behavior is unit-testable:

| Helper (export from src/core/wiki-site.js / wiki-md.js) | Unit test |
|---|---|
| `renderMarkdown(body)` | smoke: `# T` → `<h1>`, table → `<table>`, fence escaped (`<your-host>` survives as text), comments stripped |
| `parseFrontMatter(raw)` | schema enforcement mirroring test/wiki-structure.test.mjs:19-39 |
| `slugifyHeading(text)` | `Labels — Writing` → `labels--writing`; `Équipes` → `équipes` (unicode kept) |
| `resolveWikiPath(pathname)` | `/wiki`, `/wiki/`, `/wiki/en`, `/wiki/en/tasks` → `{lang, slug}` or null |
| `redirectTarget(acceptLang, userLocale)` | negotiation order per Q5, fallback `en` |
| `buildNav(pages, lang)` / `prevNext(slug)` | order/section assembly from front-matter |
| `buildSearchIndex(pages)` | shape `{slug,title,section,order,headings,text}`, text has no tags/entities |
| `wikiGate(req)`-style pure gate | given `{method, secFetchDest, hasSession}` → `{redirect: '/login?next=…'}` or `{pass}` — unit-tests auth-gating without a server |
| render-page smoke | full front-matter doc → HTML contains `<title>`/h1, nav contains section labels |

This mirrors the *shape* of test/wiki-structure.test.mjs (fs + asserts, fast, no fixtures) and satisfies the decision verbatim. The one behavior left unverified mechanically is the wiring inside the `server.js` dispatch chain itself (that the branch is reached before serveStatic) — same exposure every existing handler branch has; a single manual curl in verification covers it.

### Q7 — Pitfalls (corpus + implementation)

See "Known Pitfalls" below for the full list; the top corpus facts (all verified this session): 26 table-bearing files, 30 fenced-code files with 9 languages, **zero images**, **zero real inline HTML**, **literal `<placeholders>` that must be escaped**, 6 provenance HTML comments, unicode FR anchors, 5 dead repo-relative links, ~188 KB EN raw markdown.

## Recommended Architecture

```
Request (GET/HEAD /wiki/*)
  │
  ├─ auth gate ── no session + document nav ──▶ 302 /login?next=/wiki/…
  │                no session + fetch ────────▶ 401 JSON signInRequired
  │
  ├─ /wiki            ──▶ language negotiation ─▶ 302 /wiki/{en|fr}/
  ├─ /wiki/{lang}/    ──▶ render index page
  ├─ /wiki/{lang}/{slug}
  │      ├─ slug known ─▶ page cache (mtime-keyed) ─▶ HTML (ETag/no-cache)
  │      └─ unknown    ─▶ styled 404 (full chrome + section entry list)
  ├─ /wiki/{lang}/search-index.json ─▶ cached JSON (ETag)
  ├─ /wiki/assets/*   ─▶ path-contained file under docs/wiki/assets/ ─▶ sendFile (immutable cache)
  ├─ /wiki/boot.js, /wiki/wiki.css, /wiki/tokens.css ─▶ static chrome files
  └─ anything else /wiki/* ─▶ styled 404

Boot/first-request: scan docs/wiki/{en,fr}/*.md → front-matter + mtime
  ─▶ per-page cache {html, text, headings, meta}
  ─▶ nav model (sections × order) + per-language search index
```

**File layout (all new files; no existing file edited except the dispatch chain + MIME map in server.js):**
```
src/core/wiki-md.js        # md→HTML renderer + front-matter (pure, exported)
src/core/wiki-site.js      # slug resolution, redirect target, nav, search index, page shell (pure, exported)
src/wiki/boot.js           # external theme-boot (reads projects.v2 localStorage, sets data-theme)
src/wiki/wiki.css          # wiki layout using tokens (served with tokens.css)
server.js                  # + /wiki branch in dispatch chain, + .md/.gif MIME entries
test/wiki-site.test.mjs    # unit suite per Q6
```
Note: `src/styles/tokens.css` is served as-is (verified plain CSS) — no build step, no copy; keeps tokens single-source.

**Dev-mode note:** the wiki branch is independent of `dist/` (`STATIC_DIR`), so it works with or without a built SPA — docs-as-source editing works even while running `vite` dev for the app.

## Validation Architecture

Test framework: Node built-in runner (`node --test`), zero new dev deps.

| Req | Behavior | Test type | Command | File exists? |
|-----|----------|-----------|---------|--------------|
| WIKI-05 | routing/slug resolution, 404, assets path containment | unit | `node --test test/wiki-site.test.mjs` | ❌ Wave 0 |
| WIKI-05 | markdown render smoke (front-matter→HTML contains title; tables; fences escaped) | unit | same | ❌ Wave 0 |
| WIKI-06 | boot.js mirrors applyPrefs; tokens served; theme fallback | unit (read file + assert attribute logic shape) | same | ❌ Wave 0 |
| WIKI-07 | nav order/sections from front-matter; prev/next; breadcrumbs | unit | same | ❌ Wave 0 |
| WIKI-08 | index shape + ranking inputs + text stripped | unit | same | ❌ Wave 0 |
| WIKI-09 | redirect negotiation order; switcher cross-lang slug mapping | unit | same | ❌ Wave 0 |
| D-01/D-08 | corpus fence stays green | regression | `node --test test/wiki-structure.test.mjs` | ✅ |
| templates untouched | template-md behavior | regression | `node --test test/` (template tests) | ✅ |

- **Per task commit:** `node --test test/wiki-site.test.mjs test/wiki-structure.test.mjs`
- **Per wave / phase gate:** full `npm test` (or project's suite command) — must stay green including template-import and SSO-fence tests.

## Known Pitfalls

1. **Inline theme-boot script is CSP-blocked.** `script-src 'self'` (server.js:13858) forbids `<script>` without `src`. Ship boot as an external file. (The context's assumption was wrong in this one detail.)
2. **`<your-host>`-style placeholders are real text, not HTML.** A permissive inline pass would eat them as tags. Escape-then-tag discipline: escape everything, then inject allowed tags.
3. **GitHub-compatible heading slugs.** Corpus anchors use `--` for em-dash/`&` headings (`#labels--writing`, `#backups--governance`) and raw unicode (`#équipes`). A naive `lowercase-replace-spaces` slugifier breaks ~10 existing in-page links.
4. **5 dead repo-relative links** (`../../DEPLOY.md`, `../../POSTGRES.md`, `../../project-templates.md` ×2 langs ×2 files). Renderer must not crash on them; corpus edit to point at wiki equivalents is the D-01-safe fix.
5. **Cache invalidation must cover nav + search index, not just pages.** Editing one page changes the sidebar (order/title), prev/next and the search index. Simplest correct scheme: every `/wiki` HTML/index request stats all 62 files (cheap, `fs.statSync` on 62 paths ≈ <1 ms local), rebuilds any page whose mtime moved, and rebuilds nav+index when any page rebuilt.
6. **Auth-gate shape.** JSON 401 (`requireUser`) is wrong for top-level document navigation — use the file-GET 302-to-login pattern (server.js:14474-14483) with `next` built from `url.pathname` only.
7. **Redirect order is locked and unusual:** Accept-Language *before* the account's `users.locale` (server.js:1201 confirms the column exists; src/core/store.js:24 confirms the language lives there). Implement exactly as decided.
8. **MIME map gaps:** `.md` (and `.gif`) missing from `MIME` (server.js:13831-13847). Add `.md` even though the wiki renders HTML — phase 136 assets or future raw serving would otherwise answer `application/octet-stream`.
9. **`docs/wiki/assets/` gets immutable caching automatically** (`cacheControl`, server.js:13905, path-contains-`/assets/` rule) — good for screenshots, but **do not** put the boot script or wiki.css there (they would become year-long cached). Serve chrome files from a non-`assets` path with `'no-cache'` like index.html.
10. **Chrome labels: per-language dict, not src/locales reuse.** The client locale bundles (src/locales/*.json) are UI-catalogue files consumed by the SPA build; importing them into the wiki shell couples the docs site to the app's locale registry (and the no-French-byte build gates noted in template-md.js:203-210). The wiki chrome needs ~10 labels × 2 languages — hardcode a `{en:{…}, fr:{…}}` dict in `wiki-site.js`, terms per docs/i18n-fr-glossary.md ("Guide utilisateur" / "Guide développeur"). Verified precedent: server.js already imports locale JSON directly for emails (server.js:118) when it *does* need shared terms — either is defensible; the inline dict is smaller and decoupled.
11. **`RESERVED_SLUGS` is a red herring.** server.js:382 governs *workspace* slugs (`/w/:slug`); `wiki` need not be added there. Workspace routes are `/w/…`, not `/{slug}`, so no collision exists.
12. **`sendFile` reads synchronously and its gzip cache keys on file path+mtime** — fine for `/wiki/assets` and chrome files; composed HTML pages should get their own lightweight ETag (`hash of html string`) + `Cache-Control: no-cache` per the decision, and skip the shared gzip cache (or thread the rendered string through a small per-language cache).

## Confidence ratings

| Area | Level | Basis |
|------|-------|-------|
| Routing/auth/assets integration | HIGH | all code paths read this session with line evidence (server.js:13830-13946, 14441-14507, 6443-6521) |
| Corpus construct inventory | HIGH | grep+scan of all 62 files this session |
| template-md non-reuse conclusion | HIGH | full file read (210 lines) |
| Theming mechanism | HIGH | theme.js, tokens.css, store.js read; CSP read |
| Search index sizing | MEDIUM-HIGH | measured byte counts; stripped-text estimate is arithmetic, not measured post-render |
| Anchor-slug algorithm fidelity | MEDIUM | inferred from corpus examples; GitHub algorithm known from training, exact edge cases (e.g. `_` handling) unverified — unit tests against the corpus's own anchors will catch drift |
| Boot.js localStorage shape | MEDIUM-HIGH | STORE_KEY + prefs.theme read in store.js/theme.js; the exact persisted JSON shape of `prefs` under `projects.v2` not exercised in a live browser this session |

## RESEARCH COMPLETE
