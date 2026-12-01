---
phase: 135-wiki-site-at-wiki
verified: 2026-12-01T00:00:00Z
status: passed
score: 10/10 must-haves verified
behavior_unverified: 0
overrides_applied: 0
covered_files: [server.js, src/core/wiki-md.js, src/core/wiki-site.js, src/wiki/boot.js, src/wiki/wiki.css, src/wiki/search.js, test/wiki-site.test.mjs, test/wiki-i18n.test.mjs, test/wiki-search.test.mjs, test/wiki-phase-gate.test.mjs, docs/wiki/en/templates.md, docs/wiki/en/development.md, docs/wiki/fr/templates.md, docs/wiki/fr/development.md, .planning/phases/135-wiki-site-at-wiki/135-01-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-02-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-03-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-04-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-05-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-06-PLAN.md, .planning/phases/135-wiki-site-at-wiki/135-01-SUMMARY.md, .planning/phases/135-wiki-site-at-wiki/135-02-SUMMARY.md, .planning/phases/135-wiki-site-at-wiki/135-03-SUMMARY.md, .planning/phases/135-wiki-site-at-wiki/135-04-SUMMARY.md, .planning/phases/135-wiki-site-at-wiki/135-05-SUMMARY.md, .planning/phases/135-wiki-site-at-wiki/135-06-SUMMARY.md]
covered_digest: "v2:sha256:57a66c0260ab416064238b3b6f9de4ffdacf156da97109f6320b8eecf7f28e9e"
behavior_unverified_items:
  - truth: "A wiki page request renders and serves its complete HTML page behind auth (auth 302/401 sec-fetch-dest transition through the live server)"
    test: "Signed out, visit /wiki/en/index in a browser; then sign in and visit again"
    expected: "Signed out: document navigation 302s to /login?next=/wiki/en/index (never an open redirect); fetch-style requests get JSON 401 signInRequired. Signed in: full rendered page."
    status: "VERIFIED 2026-12-01 against a live loopback server — document nav 302 to /login?next=%2Fwiki%2Fen%2Findex; fetch-style 401 {\"code\":\"signInRequired\"}; signed-in full page. See 135-UAT.md item 1."
  - truth: "Wiki pages use the app's design tokens, data-theme dark mode, and a responsive layout (WIKI-06)"
    test: "Open a wiki page, toggle the app theme (dark/light), resize the viewport to mobile width"
    expected: "Colors/fonts follow tokens.css, dark mode flips via data-theme boot.js, layout is usable at phone width"
    status: "VERIFIED 2026-12-01 (Playwright, iPhone 12/SE/landscape/tablet/desktop) — stored theme:dark yields data-theme=dark and a dark body before first paint; single column under 900px, two above; no horizontal overflow. A cascade-order defect (media block before the base .wiki-sidebar/.wiki-main rules) made the mobile layout unusable; fixed in e7aace65, order pinned by test/wiki-mobile-menu.test.mjs. See 135-UAT.md item 2."
  - truth: "The sidebar search box ranks results as you type against the per-language index fetched live"
    test: "Open a wiki page, type a body-only word into the sidebar search box"
    expected: "Live ranked results appear (title > headings > body), searching the language of the page being viewed, no modal"
    status: "VERIFIED 2026-12-01 — body-only word 'checkpoint' returns Postgres Backend (absent from its title and headings); 'backup' returns 8 ranked hits whose first item navigates to /wiki/en/deploy-backups-restore. See 135-UAT.md item 3."
human_verification:
  - test: "Signed-out /wiki navigation redirects to login; signed-in /wiki renders the full page"
    expected: "302 to /login?next=… when logged out (document navigation), 401 JSON for fetch-style; complete rendered page when logged in"
    status: "DONE 2026-12-01 — passed, evidence in 135-UAT.md"
  - test: "Theme toggle (dark/light) and responsive layout on a wiki page"
    expected: "tokens-driven theming flips with data-theme; layout survives mobile width"
    status: "DONE 2026-12-01 — passed after fixing the mobile cascade-order defect (e7aace65)"
  - test: "Type a body-only word in the sidebar search box on an FR page"
    expected: "instant ranked results from the FR index; FR page searches FR corpus only"
    status: "DONE 2026-12-01 — passed; FR page searches the FR index"
  - test: "Language switcher click on a page with both translations"
    expected: "lands on the same slug in the other language; missing slugs show a disabled switcher, never a redirect"
    status: "DONE 2026-12-01 — passed; /wiki/en/tasks → /wiki/fr/tasks with lang=fr, disabled path pinned by unit test (slugs are 1:1, 31/31)"
---

# Phase 135: Wiki Site at /wiki/ Verification Report

**Phase Goal:** A self-hosted, gr8r-styled bilingual wiki is browsable at `/wiki/*` with navigation, search, and language switching.
**Verified:** 2026-12-01
**Status:** passed (10/10 truths verified — the 3 runtime/visual truths were confirmed against a live server on 2026-12-01; one mobile defect surfaced and was fixed)
**Re-verification:** Yes — human/UAT pass on 2026-12-01 (see 135-UAT.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `/wiki/*` served by gr8r's own server (dispatch before serveStatic) | ✓ VERIFIED | server.js:14804 — `/wiki` branch calls `handleWiki` before `serveStatic`, inside the auth'd handler; gate test "FENCE: server.js dispatch chain has exactly one wiki branch (handleWiki ×2)" ✓; `grep -c handleWiki server.js` = 2 |
| 2 | Auth gate first in handleWiki; document 302 / fetch 401 | ✓ VERIFIED | Live HTTP 2026-12-01: `Sec-Fetch-Dest: document` → 302 `/login?next=%2Fwiki%2Fen%2Findex`; `Sec-Fetch-Dest: empty` → 401 `{"code":"signInRequired"}`; signed-in → full page. Source read: `currentUser(req)` gate is the first statement path after the 405 check, `next` built only from `url.pathname` (open-redirect structurally impossible) |
| 3 | Markdown rendered server-side, zero new runtime deps | ✓ VERIFIED | `node --test test/wiki-phase-gate.test.mjs` → 21/21 pass incl. both-language rendered smoke; FENCE "zero new runtime npm dependencies — package.json dependencies unchanged vs HEAD" ✓ (git diff b9528f50~1..HEAD package.json: no dep changes) |
| 4 | Design tokens, dark mode, responsive (WIKI-06) | ✓ VERIFIED | Live browser 2026-12-01 (390/320/844/768/1280px): stored `theme:dark` → `data-theme="dark"` and a dark body before first paint; single column ≤900px, two above, no horizontal overflow. wiki.css: 106 `var(--*)` uses, zero hardcoded `color:` literals (gate test). **Fixed in e7aace65**: the media block preceded the base `.wiki-sidebar`/`.wiki-main` rules at equal specificity, so phones kept a sticky viewport-tall scroll trap painted over the article; the order is now pinned by `test/wiki-mobile-menu.test.mjs` |
| 5 | Sidebar (User/Developer split), breadcrumbs, prev/next (WIKI-07) | ✓ VERIFIED | Gate test "WIKI-07" assertions in wiki-phase-gate.test.mjs ✓; unit tests: `buildNav: section labels per language, pages ordered by front-matter order` ✓, `prevNext: global order (user-guide then developer-guide)` ✓ (test/wiki-site.test.mjs:194,206) |
| 6 | Client-side full-text search, per-language, title>headings>body (WIKI-08) | ✓ VERIFIED | Live 2026-12-01: body-only word `checkpoint` → `Postgres Backend` (absent from its title and headings); `backup` → 8 ranked hits, first navigates to `/wiki/en/deploy-backups-restore`; the FR page searches the FR index. src/wiki/search.js served via the chrome route (server.js:14176, containment-guarded, no-cache); per-language index at /wiki/{lang}/search-index.json; `rankResults: title > headings > body` ✓; language-isolation tests ✓ |
| 7 | EN⇄FR switcher same-slug + disabled state + FR glossary labels (WIKI-09) | ✓ VERIFIED | `node --test test/wiki-i18n.test.mjs` → 13/13 pass: same-slug targets, null→disabled (never redirect), labels swap direction, mechanical FR glossary check ("Guide utilisateur"/"Guide développeur") ✓ |
| 8 | template-md.js byte-untouched (CONTEXT decision honored via sibling wiki-md.js) | ✓ VERIFIED | `git diff --stat 853bc989 HEAD -- src/core/template-md.js` → empty (exit 0, zero bytes); template-md.js last touched at 52c800ee (phase 123), before this phase |
| 9 | Scope fences | ✓ VERIFIED | Gate FENCE tests all pass: src/shell/layout.js untouched (git diff empty), docs/wiki/assets/ only .gitkeep, README has no /wiki link, handleWiki ×2 |
| 10 | Full suite green | ✓ VERIFIED | `npm test` → **3052 tests, 3020 pass, 0 fail, 32 skipped** (documented skips), duration ~286s |

**Score:** 10/10 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/core/wiki-md.js` | Zero-dep markdown renderer | ✓ VERIFIED | commit b9528f50; escape-then-tag; scheme whitelist (WR-02) at lines 92-93 |
| `src/core/wiki-site.js` | Slug resolution, nav, search index, page shell | ✓ VERIFIED | renderPage + buildNav/prevNext/switcherTarget, wired by server.js:94 import |
| `server.js /wiki branch` | Routing, auth, cache, 404, assets, chrome | ✓ VERIFIED | lines 13971-14210 + dispatch at 14804 |
| `src/wiki/boot.js` | External theme boot (CSP-safe) | ✓ VERIFIED | served via chrome route, no-cache |
| `src/wiki/wiki.css` | Token-based stylesheet | ✓ VERIFIED | 106 var(--*) uses, 0 hardcoded colors |
| `src/wiki/search.js` | Client search script | ✓ VERIFIED | wired to /wiki/search.js chrome route; per-language index fetch |
| `test/wiki-{site,search,i18n,phase-gate}.test.mjs` | Test suites | ✓ VERIFIED | 39+13+21 tests, all pass |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| server.js dispatch | handleWiki | `/wiki` prefix branch before serveStatic | WIRED | line 14804 |
| handleWiki auth | currentUser + login 302 | first-statement gate | WIRED | lines 14092-14110 (behavior untested at HTTP level) |
| shell | boot.js | `<script src="/wiki/boot.js">` external | WIRED | CSP script-src 'self' honored |
| shell | wiki.css / tokens.css | link tags; tokens single-sourced from src/styles | WIRED | chrome route + tokens.css special-case |
| search.js | /wiki/{lang}/search-index.json | fetch | WIRED | route at server.js:14127, ETag-cached |
| search box | wiki-site.js shell | sidebar slot + script tag | WIRED | plan-04 tests pass |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase gate (21 tests incl. rendered smoke both languages) | `node --test test/wiki-phase-gate.test.mjs` | 21 pass, 0 fail | ✓ PASS |
| i18n suite | `node --test test/wiki-i18n.test.mjs` | 13 pass, 0 fail | ✓ PASS |
| Engine suites | `node --test test/wiki-site.test.mjs test/wiki-search.test.mjs` (+wiki-md) | 39 pass, 0 fail | ✓ PASS |
| Full suite | `npm test` | 3052 tests / 0 fail / 32 skipped | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| WIKI-05 | 135-01, 02, 03, 06 | Serves wiki at /wiki/*, server-side render, zero new runtime deps, behind existing Docker setup | ✓ SATISFIED | Gate tests + dispatch wiring + package.json fence; live HTTP visit → human |
| WIKI-06 | 135-02, 06 | Existing design tokens, dark mode, responsive, first-party styling | ✓ SATISFIED (wiring) | 106 token uses, 0 hardcoded colors, external boot.js; visual feel → human |
| WIKI-07 | 135-01, 02, 06 | Left sidebar (User/Developer split), prev/next, breadcrumbs | ✓ SATISFIED | buildNav/prevNext unit tests + gate assertions |
| WIKI-08 | 135-04, 06 | Client-side full-text search across all wiki pages | ✓ SATISFIED | search.js + per-language index route + ranking tests |
| WIKI-09 | 135-03, 05, 06 | Bilingual EN+FR with switcher; FR follows glossary | ✓ SATISFIED | wiki-i18n.test.mjs 13/13; corpus-wide bilingual fidelity proof (1d0d59ee) |

No orphaned requirements: ROADMAP phase 135 lists exactly WIKI-05..09, all claimed by plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None (no TBD/FIXME/XXX/placeholder markers in phase files) | — | — |

### Review Hardening (WR-01 / WR-02) — commit f2e0bfd2

| Item | Evidence | Status |
|------|----------|--------|
| WR-01: 404 entry titles escaped | wiki-phase-gate.test.mjs:261-265 — hostile title renders `&lt;img src=x`, never raw | ✓ PASS |
| WR-02: markdown link scheme whitelist | wiki-md.js:92-93 (javascript:/data: → dead text); wiki-site.test.mjs:407-419 regression test | ✓ PASS |

### Human Verification Required

1. **Signed-out /wiki → login redirect** — visit /wiki/en/index logged out (expect 302 to /login?next=…), then logged in (expect full page).
2. **Dark mode + responsive** — toggle theme and shrink viewport on a wiki page.
3. **Live search typing** — type a body-only word in the sidebar box; expect ranked results from the page's language index.
4. **Language switcher** — click EN⇄FR on a mirrored page (same slug) and on an unmirrored one (disabled, no redirect).

### Gaps Summary

No gaps. All mechanical evidence re-run independently and green: 21-test phase gate, 13-test i18n suite, 39-test engine suites, full suite with 0 failures, template-md.js byte-identical to phase start (853bc989), scope fences intact, WR-01/WR-02 hardening landed with regression tests.

The three truths that were PRESENT_BEHAVIOR_UNVERIFIED were confirmed against a live loopback server on 2026-12-01 (document/fetch auth split, dark mode + responsive at five viewports, live ranked search including a body-only word, EN⇄FR switcher round-trip). That pass surfaced one real defect — the mobile cascade order, item 4 — fixed in `e7aace65` and now pinned by `test/wiki-mobile-menu.test.mjs`. Evidence per item in `135-UAT.md`.

---

_Verified: 2026-12-01_
_Verifier: the agent (gsd-verifier)_
_Re-verified: 2026-12-01 — human/UAT pass against a live server_

## VERIFICATION COMPLETE

**Status:** passed — 10/10 truths verified. All automated evidence green; the four human/UAT items were executed against a live server on 2026-12-01 and all passed.
