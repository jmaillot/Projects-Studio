---
phase: 148-wiki-ux-search-empty-state-404-breadcrumb
verified: 2026-12-06T12:35:04Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - .planning/phases/148-wiki-ux-search-empty-state-404-breadcrumb/148-01-PLAN.md
  - .planning/phases/148-wiki-ux-search-empty-state-404-breadcrumb/148-01-SUMMARY.md
  - .planning/phases/148-wiki-ux-search-empty-state-404-breadcrumb/148-02-PLAN.md
  - .planning/phases/148-wiki-ux-search-empty-state-404-breadcrumb/148-02-SUMMARY.md
  - e2e/wiki.spec.mjs
  - scripts/i18n-scan.mjs
  - server.js
  - src/core/wiki-site.js
  - src/wiki/search.js
  - src/wiki/wiki.css
  - test/i18n-scan.test.mjs
  - test/wiki-search.test.mjs
  - test/wiki-site.test.mjs
covered_digest: "v2:sha256:25df14073c9b767666b85f12217bd1b78e340c79baa7fa25e54b11943eda66f7"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 148: Wiki UX — Search Empty State & 404 Breadcrumb — Verification Report

**Phase Goal:** A wiki user who searches for something that doesn't exist gets honest, localized, accessible feedback instead of silence; a user who hits a 404 gets a usable same-language breadcrumb back home.
**Verified:** 2026-12-06T12:35:04Z
**Status:** passed
**Re-verification:** No — initial verification

> **RETROACTIVE VERIFICATION.** This report was produced after the fact against the current tree (released candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` + planning-only commits). Phase 148's closure was carried by the **Phase 153 close-out gate** (153-EVIDENCE.md §3, live-verified in 153-VERIFICATION.md SC-2). Per that gate's protocol, the 66-route corpus comparison and the 10× Playwright wiki fence were **NOT re-run here** — the recorded gate evidence is cited, and its live-verifiable seams (CI job status at the exact SHA, spec case count, gate flags) were independently re-checked. All source-level checks (SC-1, SC-2) were re-executed from scratch against the code, not the SUMMARYs: `git diff feefd23b..HEAD` over every covered product file is empty, so the tree inspected here is byte-identical to the released candidate for all Phase 148 surfaces.

## Goal Achievement

### ROADMAP Success Criteria (the contract)

| SC | Criterion | Status | Evidence |
|----|-----------|--------|----------|
| SC-1 | Zero-hit search in EN and FR renders a polite live-region empty state naming the query with a browse-all recovery path; focus stays in the searchbox; idle/pending/error never mistaken for misses; hit→miss→hit and clear invalidate stale async results | ✓ VERIFIED | **Re-executed against source.** `src/wiki/search.js`: `SEARCH_COPY` in-file `{en,fr}` catalogue (lines 125–136) with distinct `emptyFor`/`browseAll`/`unavailable` copy per language; `renderEmpty` (181–191) echoes the query via `textContent` only (T-135-06 — never innerHTML) and appends a real `a.wiki-search-empty-browse` → `/wiki/{lang}/` (D-10); element children respect the `:empty{display:none}` trap. `aria-live="polite"` is stamped shell-side from first paint (`src/core/wiki-site.js:327`) — polite, no focus manipulation anywhere in search.js (`grep "focus("` → zero hits), so focus stays in the searchbox. State honesty: empty query clears the zone (`onInput` 216–219 — idle ≠ miss); error renders the distinct `.wiki-search-error` class, never `.wiki-search-empty` (199–205, D-04); monotonic `seq` token per dispatch with discard-on-stale in BOTH the then and catch legs (211–231) — a late-resolving older fetch can never overwrite a newer render; fetch failure resets `indexPromise = null` FIRST (229, D-05) so the next keystroke refetches. **Unit pins live-run by this verifier:** `node --test test/wiki-search.test.mjs test/wiki-site.test.mjs` → **53/53 pass, 0 fail** (23 search + 30 site), including: zero-hit EN (query echoed as plain text, `/wiki/en/` browse anchor), zero-hit FR (`Parcourir toutes les pages du wiki` → `/wiki/fr/`), rejection → error-not-empty, non-OK resolve → error, fetch-call-count retry proof (`calls === 2`, line 352), stale-guard hit→newer-query (older dispatch never renders), empty-query clear, `aria-live` positive shell pin (line 160), SEARCH_COPY catalogue both-languages-distinct pin (line 428). |
| SC-2 | A real HTTP 404 wiki page renders a breadcrumb whose home link is a named same-language anchor (Home / Accueil) — never empty — followed by the non-link current page | ✓ VERIFIED | **Re-executed against source.** `server.js wikiNotFoundPage(req, res, lang, slug = '')` (14490) terminates in `sendWikiHtml(…, 404)` — real HTTP 404, status semantics unchanged (default `status = 200` only on the page path, 14468). `crumbHomeLabel: lang === 'fr' ? 'Accueil' : 'Home'` (14528) is passed from this **only** call site — repo-wide `grep crumbHomeLabel` returns exactly wiki-site.js (definition), server.js:14528 (sole emitter), and test pins; **no `|| labels.home` fallback exists** — the renderPage chain is `escapeHtml(sectionLabel || opts.crumbHomeLabel || '')` (wiki-site.js:346), so the default stays `''` for every other caller and no section-less live page can gain a Home crumb. Anchor target `sectionHome` = `/wiki/{lang}/` (line 211, D-08); tail is `<span>` + `escapeHtml(doc.title)` = "Page not found"/"Page introuvable" non-link (D-06). Slug sentence built ONLY for truthy slugs with `escapeHtml` on both lang and slug (14497–14504, T-148-03 reflected-XSS mitigation); grammar-miss caller (14679) passes no slug → intro without the sentence. **Unit leak-contrast pins** in `test/wiki-site.test.mjs`: both-language literal crumbs (`<a href="/wiki/en/">Home</a>`, `<a href="/wiki/fr/">Accueil</a>`, `<span>Page not found</span>` / `<span>Page introuvable</span>`) + the contrast test asserting a no-opt section-less render keeps `<a href="/wiki/en/"></a>` + tail-escape pin — all in the live 53/53 run. **E2e literals** in `e2e/wiki.spec.mjs`: FR missing-slug twin asserts `twin.status() === 404` + `<h1>Page introuvable</h1>` + `<a href="/wiki/fr/">Accueil</a>` + `<span>Page introuvable</span>` (80–84); EN constructor asserts 404 + `<h1>Page not found</h1>` + `<a href="/wiki/en/">Home</a>` + `<span>Page not found</span>` + `The page /wiki/en/constructor does not exist.` (88–96). |
| SC-3 | All 64 successful wiki page bodies remain byte-identical; corpus comparison shows exactly the two audited 404-breadcrumb deltas + the sanctioned `aria-live` attribute carve-out; HTTP 404 status, indexing, ranking and SPA localization unchanged | ✓ VERIFIED (recorded gate evidence) | **Cited from 153-EVIDENCE.md §3c/§3d — NOT re-run** (gate protocol; D-07 single-qualifying-run discipline). Ledger at frozen candidate `feefd23b` vs milestone baseline `f326fde1` (peeled v3.21.5, last shipped pre-148 renderer): **66 routes (64×200 + 2×404), manifests deepEqual, verdict PASS — 66/66 normalized bodies byte-equal, `attributeDeltas: 66, audited404Deltas: 2, mismatches: []`**, literal byte-splice-only reversal of exactly the sanctioned deltas (the ` aria-live="polite"` shell attribute on all 66 bodies — the ROADMAP-recorded third delta — plus the two named 404 crumb/slug-paragraph fragments, tabulated per route with two-sided occurrence counts; per-route raw SHA-256 both sides in §3d; comparator script SHA-256 + verbatim source in §3a/§3f). The first-compare FAIL (comparator bug, not candidate drift) is preserved and diagnosed in the ledger — honest re-run, nothing masked. Indexing/ranking untouched: `rankResults`/`matchEntry`/`topN`/`findLanguage` carry no Phase 148 delta (the diff adds only SEARCH_COPY + the three render/guard paths). SPA localization untouched: copy lives in the in-file wiki catalogue; `src/wiki/search.js` added to `i18n-scan` `EXCLUDED_FILES` with the documented `wiki-site.js` rationale — **live-re-run by this verifier: `node scripts/i18n-scan.mjs` → exit 0, "0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead"**. |
| SC-4 | The existing Playwright wiki fence (extended for both locales, real 404 + recovery navigation, settled/stale search) passes 10× consecutive at retries=0 | ✓ VERIFIED (recorded gate evidence + live CI re-check) | **Ledger 153-EVIDENCE.md §3e** (cited, not re-run): fresh detached candidate build at `feefd23b`, default gate `npm run e2e:wiki` → **80/80 passed (29.2s), exit 0, banner `mode=gate --repeat-each=10 --retries=0 --workers=1`**, zero ✘ / zero retries. **Live-verifiable seams independently re-checked by this verifier:** `e2e/wiki.spec.mjs` contains exactly **8 `test(` cases** (8×10=80): locale switcher, missing-twin 404 + FR breadcrumb literals, constructor 404 + EN literals + slug sentence, hit-search, zero-hit empty state (`.wiki-search-empty` **visibility** assertion — the `:empty` trap — + browse-all href/text literals), recovery-navigation click → `waitForURL('…/wiki/en/')` + landed-page assertion, route.abort error path → `.wiki-search-error` visible → unroute → next-keystroke refetch (D-05 browser-side), settled/stale case (newer zero-hit query deterministically replaces the older hit render). `e2e/run-wiki.mjs:101` hardcodes the gate flags `['--repeat-each=10', '--retries=0', '--workers=1']`. **CI at the exact SHA (live `gh`):** run **47635835715** (tag v3.22) — headSha `feefd23b…`, success, **wiki-fence job green** (all 5 jobs green); run **47635835842** (main push) — headSha `feefd23b…`, **wiki-fence job green** (the run-level `build` failure is the retained D-89 storage site, adjudicated by owner override in 153-VERIFICATION — orthogonal to the wiki fence, which passed). No workflow change was needed (extensions ride the existing spec). |

### Observable Truths (merged PLAN frontmatter must_haves — 2 plans, 10 truths)

| # | Truth (source plan) | Status | Evidence |
|---|---------------------|--------|----------|
| 1 | Zero-hit search in EN/FR renders localized "No results for …" + browse-all link inside `#wiki-search-results`, visible despite the `:empty` trap (01) | ✓ VERIFIED | `renderEmpty` appends element children (`<p>` + `<a>`), search.js:181–191; unit pins EN+FR in the live 53/53 run; e2e visibility assertion (`toBeVisible()`) in the recorded 80/80 fence. |
| 2 | Failed index fetch renders a distinct localized "search unavailable" state; next keystroke refetches (indexPromise reset) (01) | ✓ VERIFIED | `renderError` + catch-leg `indexPromise = null`, search.js:199–231; unit pins: both rejection shapes, `calls === 2` retry proof; e2e route.abort → error → unroute → refetch case. |
| 3 | A stale in-flight render can never overwrite a newer query's output (01) | ✓ VERIFIED | Monotonic `seq` token, discard in then AND catch legs (211–231). Behavior-dependent truth — proven behaviorally: the named stale-guard unit test (deferred-resolve harness) **executed live in this verification's 53/53 run**, complemented by the browser-side settled/stale fence case in the recorded 80/80. |
| 4 | `#wiki-search-results` carries `aria-live="polite"` from first paint, pinned positively (01) | ✓ VERIFIED | wiki-site.js:327 (shell-rendered attribute); positive pin `assert.match(html, /id="wiki-search-results" aria-live="polite"/)` at test/wiki-search.test.mjs:160 — in the live run. |
| 5 | Empty/error states styled by sibling CSS classes, muted, no hover, no inline styles (01) | ✓ VERIFIED | `.wiki-search-empty` (263), `.wiki-search-empty-browse` (269), `.wiki-search-error` (278) in `src/wiki/wiki.css`; `grep "transition: all"` → zero hits; no inline styles in the render paths (createElement/textContent only). |
| 6 | 404 renders named same-language home anchor (Home/Accueil → `/wiki/{lang}/`) + localized non-link tail; real HTTP 404 (02) | ✓ VERIFIED | SC-2 row: wiki-site.js:340–348 chain, server.js:14528 sole emitter, `sendWikiHtml(…, 404)`; unit literal pins both languages + e2e 404-status + literal assertions. |
| 7 | Slug appears escaped in BODY copy only, never in the crumb; grammar-miss 404 omits the sentence (02) | ✓ VERIFIED | `slugSentence` gated on truthy slug, `escapeHtml(lang)` + `escapeHtml(slug)` (server.js:14497–14504, T-148-03); crumb tail is `escapeHtml(doc.title)` = static not-found label; defaulted 4th param (`slug = ''`) keeps the grammar-miss caller (14679) safe; e2e pins the EN sentence literal, unit pins tail-escaping. |
| 8 | No leak: no section-less live page's crumb gained a "Home" label (explicit opt, not `\|\|` fallback) (02) | ✓ VERIFIED | Repo-wide grep: `crumbHomeLabel` emitted at exactly one call site (the 404); leak-contrast unit pin asserts `<a href="/wiki/en/"></a>` persists without the opt — in the live 53/53 run. Census (148-02-SUMMARY): 62/62 corpus docs carry `section:`. |
| 9 | 404 render pinned unit-side both languages (D-12) + e2e literal FR/EN breadcrumbs & body copy (D-13); fence passes 10× at retries=0 (02) | ✓ VERIFIED | D-12 pins live-run (53/53); D-13 literals present in e2e/wiki.spec.mjs:82–96; fence 80/80 per §3e + wiki-fence CI job green at the exact SHA in both runs (live gh). |
| 10 | Zero-hit empty state + fetch-failure path pinned e2e-side, completing WUX-01's fence (02) | ✓ VERIFIED | Zero-hit (visibility + literals + browse-all href), recovery navigation (click → `/wiki/en/` → landed assertion), route.abort error + recovery, settled/stale — 4 dedicated cases among the 8-case spec; all inside the recorded 80/80 gate run. |

**Score:** 10/10 truths verified (0 present, behavior-unverified — the stale-guard invariant is exercised by a passing named behavioral test executed live in this verification, satisfying the behavior-dependent-truth rule; 0 overrides)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/wiki/search.js` | empty-state branch + error branch + stale guard + indexPromise reset + SEARCH_COPY | ✓ VERIFIED | 255 lines, all four mechanisms substantive (read in full); auto-start tail guarded for test imports |
| `src/core/wiki-site.js` | `aria-live="polite"` shell attribute + `crumbHomeLabel` opt | ✓ VERIFIED | Lines 327, 342–346; default chain preserved (`''` fallback, no leak) |
| `src/wiki/wiki.css` | `.wiki-search-empty` / `.wiki-search-error` sibling rules | ✓ VERIFIED | Lines 263/269/278; muted token colors, no hover, no `transition: all` |
| `server.js` | `wikiNotFoundPage` defaulted slug param, escaped sentence, sole `crumbHomeLabel` caller, 404 status | ✓ VERIFIED | Lines 14490–14533; callers at 14658 (slug) and 14679 (grammar-miss, no slug) |
| `test/wiki-search.test.mjs` | zero-hit / error / retry / stale-guard / aria-live / catalogue pins | ✓ VERIFIED | 23 tests, live-run green in this verification |
| `test/wiki-site.test.mjs` | D-12 both-language crumb pins + leak contrast + tail escape | ✓ VERIFIED | 30 tests, live-run green in this verification |
| `e2e/wiki.spec.mjs` | D-13 literals + zero-hit visibility + recovery nav + error path + settled/stale | ✓ VERIFIED (spec inspected; run cited) | 8 literal-string cases; no sleeps/networkidle/derived strings; 80/80 per §3e (not re-run, per gate protocol) |
| `scripts/i18n-scan.mjs` / `test/i18n-scan.test.mjs` | search.js exclusion with rationale + updated exclusion-set pin | ✓ VERIFIED | EXCLUDED_FILES line 54 with documented wiki rationale; live scan exit 0, zero findings |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `search.js` render paths | `#wiki-search-results` | createElement/textContent only (T-135-06) | ✓ WIRED | No innerHTML anywhere in the file; query echo rides `textContent` (line 184) |
| `wiki-site.js` shell container | `search.js` auto-start | `document.getElementById('wiki-search'/'wiki-search-results')`, guarded for tests | ✓ WIRED | Lines 251–255; ids match the shell emission (line 322/327) |
| `server.js wikiNotFoundPage` | `renderPage crumbHomeLabel` | the ONLY caller passing the opt | ✓ WIRED | server.js:14528; repo-wide grep confirms uniqueness |
| new CSS classes | existing token family | `--text-3` etc. in the `.wiki-search-hit` sibling family | ✓ WIRED | wiki.css:263–283 |
| e2e zero-hit case | browse-all recovery navigation | click `a.wiki-search-empty-browse` → `waitForURL('/wiki/en/')` | ✓ WIRED | e2e/wiki.spec.mjs:134–141 |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| All SC-1/SC-2 unit pins (zero-hit EN/FR, error, retry count, stale guard, aria-live, catalogue, D-12 crumbs, leak contrast, tail escape) | `node --test test/wiki-search.test.mjs test/wiki-site.test.mjs` | **53 tests, 53 pass, 0 fail** (282 ms) — executed live by this verifier | ✓ PASS |
| i18n gate (SPA localization unchanged; wiki exclusion registered) | `node scripts/i18n-scan.mjs` | exit 0 — "0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead" | ✓ PASS |
| Candidate identity of inspected tree | `git diff --stat feefd23b -- <all 9 covered product files>` | empty diff — HEAD product bytes == released candidate for every Phase 148 surface | ✓ PASS |
| E2e fence case count / gate flags | `grep -c "^test(" e2e/wiki.spec.mjs`; `grep repeat-each e2e/run-wiki.mjs` | 8 cases; gate flags `--repeat-each=10 --retries=0 --workers=1` hardcoded at run-wiki.mjs:101 | ✓ PASS |
| wiki-fence CI at the exact SHA | `gh run view 47635835715 / 47635835842` | both headSha `feefd23b…`; **wiki-fence job `success` in both runs** (47635835715 fully green; 47635835842's `build` failure is the retained, owner-adjudicated D-89 storage site — unrelated to wiki) | ✓ PASS |
| 66-route corpus comparison | NOT re-run — gate protocol | 153-EVIDENCE.md §3c: `attributeDeltas: 66, audited404Deltas: 2, mismatches: []`, PASS | ✓ PASS (cited) |
| 10× browser fence | NOT re-run — gate protocol | 153-EVIDENCE.md §3e: 80/80, exit 0, gate banner matches hardcoded flags | ✓ PASS (cited) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| WUX-01 | 148-01 (+148-02 e2e) | Localized (EN/FR) zero-hit empty state: polite live-region announcement that does not steal focus, "no results for {query}" naming the query, browse-all recovery path; indexing/ranking/SPA localization unchanged | ✓ SATISFIED | SC-1 row + truths 1–5: SEARCH_COPY both languages, `renderEmpty` query echo (textContent), browse-all → `/wiki/{lang}/`, shell-side `aria-live="polite"` (no focus manipulation — polite region announces without stealing focus), error/idle/stale states kept distinct; rankResults & friends untouched; i18n scan live-green. REQUIREMENTS.md marks WUX-01 Complete (Phase 148). |
| WUX-02 | 148-02 | Real HTTP 404 (status unchanged) renders a named same-language breadcrumb home anchor (Home/Accueil), never empty; all 64 successful page bodies byte-identical (only the two localized 404 crumbs may change) | ✓ SATISFIED | SC-2/SC-3 rows + truths 6–9: sole-caller `crumbHomeLabel` opt with leak-contrast pin, `sendWikiHtml(…, 404)`, escaped body-only slug; byte-parity per the §3c ledger (66/66 normalized byte-equal, exactly the two audited 404 deltas + the sanctioned attribute carve-out, `mismatches: []`). REQUIREMENTS.md marks WUX-02 Complete (Phase 148). |

No orphaned requirements: REQUIREMENTS.md maps exactly WUX-01 + WUX-02 to Phase 148, both claimed by plans (148-01: `[WUX-01]`; 148-02: `[WUX-02, WUX-01]`).

### Anti-Patterns Found

Scanned all phase-changed files (`src/wiki/search.js`, `src/core/wiki-site.js`, `src/wiki/wiki.css`, `server.js`, `test/wiki-search.test.mjs`, `test/wiki-site.test.mjs`, `test/i18n-scan.test.mjs`, `scripts/i18n-scan.mjs`, `e2e/wiki.spec.mjs`):

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | Zero TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER markers in any phase-changed file; no empty implementations, no `transition: all`, no innerHTML in the render paths, no derived expected strings in the e2e fence | — | Clean |

ℹ️ **Info (pre-existing, non-blocking):** `src/core/wiki-site.js:211` — `const sectionHome = sectionId ? '/wiki/' + lang + '/' : '/wiki/' + lang + '/'` is a redundant ternary (both branches identical). Pre-dates Phase 148 (D-08 relied on it being "already free"); harmless, noted for a future tidy-up, not touched per out-of-scope discipline.

### Human Verification Required

None. All truths resolved programmatically: SC-1/SC-2 pins were live-executed by this verifier; SC-3/SC-4 rest on the immutable Phase 153 gate ledger whose live-verifiable seams (CI job conclusions at the exact SHA, spec case count, hardcoded gate flags, candidate-identity diff) were independently re-checked.

ℹ️ Note for the record (not an open item): the FR copy strings shipped as D-11 `[ASSUMED]` drafts («Aucun résultat pour « {q} »», «Parcourir toutes les pages du wiki», «La recherche est momentanément indisponible. Retapez pour réessayer.», «Accueil», «La page … n'existe pas.») were carried into the published v3.22 release under the owner's Phase 153 blocking-human publication approval ("Accept & close out" + `approve feefd23b… v3.22`), which supersedes the per-phase UAT checkpoint.

### Gaps Summary

No gaps. All four ROADMAP success criteria and all ten merged plan truths are verified against the codebase: the empty/error/stale-guard mechanisms exist, are substantive, are wired into the shell and the input pipeline, and are pinned by behavioral tests this verifier executed live (53/53); the 404 breadcrumb is an explicit single-caller opt with leak-contrast pins and real 404 status; byte-parity and the 10× fence stand on the recorded, live-corroborated Phase 153 gate evidence (66 routes, `mismatches: []`; 80/80 at retries=0; wiki-fence CI green in both runs at `feefd23b`). The inspected tree is byte-identical to the released candidate for every Phase 148 surface.

---

_Verified: 2026-12-06T12:35:04Z (retroactive — carried by the Phase 153 close-out gate evidence)_
_Verifier: the agent (gsd-verifier)_
