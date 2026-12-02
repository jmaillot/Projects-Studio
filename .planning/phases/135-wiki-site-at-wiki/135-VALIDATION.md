---
phase: "135"
slug: "wiki-site-at-wiki"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 135 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

**Audit method:** every plan's `<verify>` block and every WIKI-05..09 sentence was mapped to an existing test by reading the suites, then each mapping was re-checked for *behaviour vs shape*. Gaps that only proved a helper's shape (or proved nothing) were closed in the additive suite `test/wiki-validation-135.test.mjs`. No implementation file and no pre-existing test file was modified.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 built-in `node:test` (`node --test`) |
| **Config file** | none — test discovery is by filename |
| **Quick run command** | `node --test test/wiki-validation-135.test.mjs` (~1 s) |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) — orchestrator-owned |
| **Estimated runtime** | new suite ~1 s; wiki family ~2 s; full suite ~290 s |

---

## Sampling Rate

- **After every task commit:** Run the touched suite (e.g. `node --test test/wiki-site.test.mjs`)
- **After every plan wave:** Run the wiki family:
  `node --test test/wiki-site.test.mjs test/wiki-search.test.mjs test/wiki-i18n.test.mjs test/wiki-mobile-menu.test.mjs test/wiki-phase-gate.test.mjs test/wiki-route.test.mjs test/wiki-validation-135.test.mjs`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 seconds (wiki family, incl. one HTTP server boot)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 135-01-01 | 01 | 1 | WIKI-05, WIKI-07 | T-135-01 | escape-then-tag: literal `<placeholders>` never become tags | unit | `node --test test/wiki-site.test.mjs` | ✅ | ✅ green |
| 135-01-02 | 01 | 1 | WIKI-05 | T-135-01 | all 62 corpus pages render; every in-page anchor resolves | integration (corpus) | `node --test test/wiki-site.test.mjs` | ✅ | ✅ green |
| 135-01-03 | 01 | 1 | WIKI-05, WIKI-07 | — | N/A | regression | `node --test test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 135-02-01 | 02 | 2 | WIKI-06 | — | tokens-only stylesheet; external boot script (CSP) | static contract + vm | `node --test test/wiki-validation-135.test.mjs` | ✅ | ✅ green |
| 135-02-02 | 02 | 2 | WIKI-05 | T-135-03 / T-135-04 | auth gate first; 302 `next` path-only; assets containment | integration (HTTP) | `node --test test/wiki-route.test.mjs` | ✅ | ✅ green |
| 135-02-03 | 02 | 2 | WIKI-05 | T-135-04 | traversal/sibling-prefix rejected; ETag stable; mtime rebuild | unit | `node --test test/wiki-site.test.mjs` | ✅ | ✅ green |
| 135-03-01 | 03 | 2 | WIKI-05 | T-135-05 | zero dead repo-relative links (D-01) | integration (corpus) | `node --test test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 135-04-01 | 04 | 3 | WIKI-08 | T-135-06 | results rendered textContent-only, never innerHTML | unit | `node --test test/wiki-search.test.mjs` | ✅ | ✅ green |
| 135-04-02 | 04 | 3 | WIKI-08 | T-135-06 | shell emits search box + external module; per-language fetch | integration (seam) + DOM fake | `node --test test/wiki-search.test.mjs test/wiki-validation-135.test.mjs` | ✅ | ✅ green |
| 135-05-01 | 05 | 4 | WIKI-09 | T-135-07 | missing twin slug → disabled control, never a redirect | unit | `node --test test/wiki-i18n.test.mjs` | ✅ | ✅ green |
| 135-05-02 | 05 | 4 | WIKI-09 | T-135-07 | all 31 FR pages chrome-pure; switcher → twin slug | integration (corpus) | `node --test test/wiki-i18n.test.mjs` | ✅ | ✅ green |
| 135-06-01 | 06 | 5 | WIKI-05..09 | T-135-08 | gate asserts rendered bytes, not intentions | smoke (62 pages) | `node --test test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 135-06-02 | 06 | 5 | WIKI-05 | T-135-SC | zero new runtime npm deps | static fence + import scan | `node --test test/wiki-phase-gate.test.mjs test/wiki-validation-135.test.mjs` | ✅ | ✅ green |
| 135-06-03 | 06 | 5 | all | — | N/A | full suite | `npm test` (orchestrator) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Requirement Coverage Audit (this pass)

Each requirement was first mapped to the *existing* suites, then classified. The "gap closed by" column is the behavioural test added in `test/wiki-validation-135.test.mjs`; nothing was accepted on the strength of a shape-only assertion.

| Requirement | Pre-audit status | Evidence found | Gap closed by (new test) |
|-------------|------------------|----------------|--------------------------|
| **WIKI-05** `/wiki/*`, markdown from disk rendered server-side, zero new runtime deps | **PARTIAL** | Routing/auth/redirect/ETag/304/404/assets/methods proven live (`test/wiki-route.test.mjs`); renderer proven against the corpus (`test/wiki-site.test.mjs`). **Missing:** nothing proved the *served* article text came from the `.md` on disk (the route test asserted chrome only); "zero deps" was a `package.json` diff vs `HEAD` — a committed dependency would pass. | `WIKI-05: the served article carries the markdown text that is on disk (en + fr)` (HTTP, derives an 8-word probe from `docs/wiki/{en,fr}/index.md`); `WIKI-05: wiki runtime modules import only relative paths or node: builtins` (scan of all 5 wiki runtime modules) |
| **WIKI-06** design tokens, dark mode, responsive | **PARTIAL** | Tokens-only stylesheet (no hex/rgb), external `boot.js`, breakpoint order + mobile ergonomics pinned (`test/wiki-phase-gate.test.mjs`, `test/wiki-mobile-menu.test.mjs`). **Missing:** dark mode was never proven to work — the gate's own check is vacuous (`assert.ok(html.includes('data-theme') \|\| true)` at `wiki-phase-gate.test.mjs:173`), and the `wiki.css` "data-theme" assertion at line 278 matches a *comment*. No test proved the tokens wiki.css consumes are defined or that the dark blocks redefine them. | `WIKI-06: boot.js applies the stored theme to data-theme…` (executes the real `boot.js` in a `vm` sandbox: dark/light/system/unset/malformed JSON, accent/density/motion); `WIKI-06: every token wiki.css consumes is defined, and the dark blocks redefine the surface/text set` (CSS block extraction: 30 used tokens all in `:root`; 12 colour tokens redefined in both `:root[data-theme='dark']` and the `prefers-color-scheme` fallback, which yields to `[data-theme='light']`) |
| **WIKI-07** left sidebar (User/Developer split), prev/next, breadcrumb | **PARTIAL** | Labels, front-matter order, single active link, breadcrumbs above the article, prev/next incl. endpoints — all asserted per page in both languages (`test/wiki-phase-gate.test.mjs`). **Missing:** "left" was never asserted — neither DOM order (sidebar before article) nor the grid's first track. | `WIKI-07: the served sidebar precedes the article and is the layout grid's first column` (HTTP-fetched page + stylesheet contract) |
| **WIKI-08** client-side full-text search across all pages | **PARTIAL** | Ranking (title > headings > body), AND semantics, top-8, case-insensitivity, snippets, language isolation, index shape/route — all covered (`test/wiki-search.test.mjs`, `test/wiki-phase-gate.test.mjs`, `test/wiki-route.test.mjs`). **Missing:** "across all wiki pages" was sampled with probe words, never proven for all 62 pages; the client wiring (`initSearch`) and the module's page-load auto-start were untested (no DOM in bare Node). | `WIKI-08: every page is reachable by searching its own title (en + fr)` (all 62 pages); `WIKI-08: the client fetches the page-language index once and renders ranked hits without innerHTML` (DOM fakes + `innerHTML` trap; one fetch across two queries; empty query clears); `WIKI-08: loading search.js on a page auto-wires the search box and derives the language from data-lang` (cache-busted import exercises the auto-start tail) |
| **WIKI-09** bilingual EN+FR, language switcher, FR follows glossary | **PARTIAL** | `switcherTarget` both directions + missing-slug disabled path; corpus-wide chrome-purity and twin-slug targets (`test/wiki-i18n.test.mjs`). **Missing:** the *live server's* switcher wiring (`server.js` builds its own target map) was only mirrored in tests, never observed over HTTP; glossary fidelity was pinned to hardcoded strings, not to `docs/i18n-fr-glossary.md`. | `WIKI-09: the served switcher maps the same slug in both directions` (HTTP: `/wiki/en/tasks` ↔ `/wiki/fr/tasks`, FR chrome purity); `WIKI-09: the glossary's defined term for "breadcrumb" is the term the FR chrome uses` (parses the glossary row, case-insensitive, apostrophe-strict) |

**Result:** 0 MISSING, 5 PARTIAL → all 5 closed. No BLOCKER; no implementation change was needed or made.

### WARNING findings (not blockers)

1. **Vacuous gate assertion** — `test/wiki-phase-gate.test.mjs:173` ends in `|| true`, so it can never fail. It is superseded by the new boot.js/token tests. The pre-existing file is read-only in this pass; flagged for a follow-up cleanup.
2. **Comment-matching gate assertion** — `test/wiki-phase-gate.test.mjs:278` reads `wiki.css` and asserts it contains `data-theme`; the only occurrence is in the header comment, so it proves nothing about the mechanism. Same disposition as (1).
3. **Glossary scope** — `docs/i18n-fr-glossary.md` defines only **breadcrumb → fil d'Ariane** among the wiki chrome labels; "Guide utilisateur" / "Guide développeur" come from the 134-OUTLINE section names, not the glossary. The requirement's "FR follows the glossary" is therefore machine-checkable only for the overlapping term (now tested) plus the typography rule (already pinned by `test/wiki-i18n.test.mjs`).
4. **`headingsFromHtml` caps at h1–h4** (`src/core/wiki-site.js:163`, review IN-01) — an h5/h6 heading match degrades to a body-tier hit. Ranking drift only; corpus has no h5/h6 headings today. Recorded, not escalated.
5. **Dependency fence is HEAD-relative** — `wiki-phase-gate.test.mjs:616` compares `dependencies` to `git show HEAD:package.json`; a dependency committed in the same commit would pass. The new import scan closes the code-level invariant for the wiki modules.

---

## Wave 0 Requirements

- [x] No new framework or fixtures needed — Node built-in runner and the shared `test/helpers/server.mjs` harness already exist.
- [x] `test/wiki-validation-135.test.mjs` added (10 behavioural tests) for the five PARTIAL requirements.

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Dark-mode and responsive **rendering** (contrast, paint before first frame, single-column feel at phone widths) | WIKI-06 | `node:test` has no layout engine; the contract (boot.js behaviour + token resolution + breakpoint order) is automated, the visual result is not | Load `/wiki/en/` with `prefs.theme: dark` in `projects.v2`: `data-theme="dark"` and a dark body before first paint; resize to 390/320/768/1280 px: one column ≤900 px, two above, no horizontal overflow. Executed 2026-12-01 (135-UAT item 2, Playwright, five viewports) — PASSED |
| Live search interaction in a real browser (typing, ranked hits, click-through, no CSP console errors) | WIKI-08 | Requires a browser + the real module loader; unit tests use DOM fakes | Sign in, open `/wiki/en/`, type a body-only word (`checkpoint`) in the sidebar box: ranked hits appear, the first navigates, the console shows no CSP violation. Executed 2026-12-01 (135-UAT item 3) — PASSED |
| Real-time dev refresh (edit a `.md`, refresh, see the change without restart) | WIKI-05 | Requires mutating the served corpus on a running instance; `changedWikiSlugs` is unit-tested but the edit→stat→rebuild loop is an operator workflow | With the server running, append a sentence to `docs/wiki/en/index.md`, refresh `/wiki/en/`, confirm the sentence appears, then revert. |
| Self-hosted deployment behind the existing Docker setup | WIKI-05 | Requires a container build/runtime, outside the unit/HTTP harness | `docker compose up`, sign in, open `/wiki`, confirm the redirect and a rendered page. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5 s (wiki family)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-02
