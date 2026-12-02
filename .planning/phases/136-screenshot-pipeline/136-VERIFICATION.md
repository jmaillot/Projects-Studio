---
phase: 136-screenshot-pipeline
verified: 2026-12-02T00:21:45Z
status: passed
score: 34/34 must-haves verified
behavior_unverified: 0
overrides_applied: 0
covered_files:
  [
    .planning/phases/136-screenshot-pipeline/136-01-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-01-SUMMARY.md,
    .planning/phases/136-screenshot-pipeline/136-02-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-02-SUMMARY.md,
    .planning/phases/136-screenshot-pipeline/136-03-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-03-SUMMARY.md,
    .planning/phases/136-screenshot-pipeline/136-04-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-04-SUMMARY.md,
    .planning/phases/136-screenshot-pipeline/136-05-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-05-SUMMARY.md,
    .planning/phases/136-screenshot-pipeline/136-06-PLAN.md,
    .planning/phases/136-screenshot-pipeline/136-06-SUMMARY.md,
    docs/wiki/assets/deploy-backups-restore.png,
    docs/wiki/assets/deploy-key-custody-totp.png,
    docs/wiki/assets/deploy-webhooks.png,
    docs/wiki/assets/mcp-connect-agent.png,
    docs/wiki/assets/members-roles.png,
    docs/wiki/assets/notifications-inbox.png,
    docs/wiki/assets/projects-and-views.png,
    docs/wiki/assets/search-command-palette.png,
    docs/wiki/assets/settings.png,
    docs/wiki/assets/tasks.png,
    docs/wiki/assets/teams.png,
    docs/wiki/assets/templates.png,
    docs/wiki/en/deploy-backups-restore.md,
    docs/wiki/en/deploy-key-custody-totp.md,
    docs/wiki/en/deploy-webhooks.md,
    docs/wiki/en/mcp-connect-agent.md,
    docs/wiki/en/members-roles.md,
    docs/wiki/en/notifications-inbox.md,
    docs/wiki/en/projects-and-views.md,
    docs/wiki/en/search-command-palette.md,
    docs/wiki/en/settings.md,
    docs/wiki/en/tasks.md,
    docs/wiki/en/teams.md,
    docs/wiki/en/templates.md,
    docs/wiki/fr/deploy-backups-restore.md,
    docs/wiki/fr/deploy-key-custody-totp.md,
    docs/wiki/fr/deploy-webhooks.md,
    docs/wiki/fr/mcp-connect-agent.md,
    docs/wiki/fr/members-roles.md,
    docs/wiki/fr/notifications-inbox.md,
    docs/wiki/fr/projects-and-views.md,
    docs/wiki/fr/search-command-palette.md,
    docs/wiki/fr/settings.md,
    docs/wiki/fr/tasks.md,
    docs/wiki/fr/teams.md,
    docs/wiki/fr/templates.md,
    package.json,
    scripts/wiki-screenshot-overlay.mjs,
    scripts/wiki-screenshots.manifest.mjs,
    scripts/wiki-screenshots.mjs,
    src/core/wiki-md.js,
    src/wiki/wiki.css,
    test/wiki-figures.test.mjs,
    test/wiki-images.test.mjs,
    test/wiki-phase-gate.test.mjs,
    test/wiki-screenshot-overlay.test.mjs,
    test/wiki-screenshots.test.mjs,
  ]
covered_digest: "v2:sha256:e0e3dc39b4bd6a4b39def27ba9f31330f16660f16f19973ae49bdbd46787969b"
re_verification:
  previous_status: null
  previous_score: null
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 136: Screenshot Pipeline Verification Report

**Phase Goal:** Re-runnable annotated screenshots of the real app illustrate the wiki, generated deterministically from DOM geometry.
**Verified:** 2026-12-02T00:21:45Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | **WIKI-10 / SC-1:** one command in `scripts/` boots a throwaway instance seeded with realistic demo data and produces wiki screenshots via Playwright | ✓ VERIFIED | Live run: `node scripts/wiki-screenshots.mjs` printed `instance ready — workspace projects-studio, 6 projects, 8 members, 10 notifications` then `captured 12/12 in 10.0s`. `scripts/wiki-screenshots.mjs` (628 L) boots two phases on a `mkdtemp` DATA_DIR with an allowlisted child env |
| 2 | **WIKI-11 / SC-2:** re-running reproduces the screenshots; annotations are drawn from `locator.boundingBox()` on the described element, never eyeballed | ✓ VERIFIED | Two independent runs produced the same 12 filenames at 2880×1800 (my run: 378/430/358/393/299/361/224/389/373/257/292/261 KB vs the committed 391/437/366/402/306/369/229/407/374/262/299/267 KB — same geometry, clock-dependent pixels). `scripts/wiki-screenshots.mjs:380` is the only source of coordinates: `page.locator(target.selector).first().boundingBox()`. No literal x/y anywhere in the manifest or the orchestrator. **"Arrows" are absent by an owner-approved amendment — see Acknowledged scope decisions** |
| 3 | **WIKI-12 / SC-3:** every generated screenshot is visually verified and iterated until annotations land on the intended element | ✓ VERIFIED | `136-VISUAL-REVIEW.md` carries 12 badge-by-badge rows, a page↔image table, a privacy sweep and the verdict line `WIKI-12: satisfied — twelve images inspected, 4 corrected, 8 clean`. Independently re-verified: I opened all 12 committed PNGs myself and matched every badge to its legend (see Behavioral Spot-Checks) |
| 4 | An image line renders as a `<figure>` whose `<a href>` and `<img src>` both point at `/wiki/assets/<slug>.png` (D-11) | ✓ VERIFIED | Rendered `docs/wiki/en/projects-and-views.md`: `<figure><a href="/wiki/assets/projects-and-views.png"><img src="/wiki/assets/projects-and-views.png" …></a><figcaption><ol>…` |
| 5 | The numbered legend renders as a real `<ol>` inside `<figcaption>` — plain text, never rasterised (D-05) | ✓ VERIFIED | Same render: `<figcaption><ol><li><strong>View tabs</strong> …` — and `textFromHtml` of each of the 24 pages contains the first legend item's text |
| 6 | A non-local, non-asset or traversal-bearing image src never becomes an `<img src>`; the alt survives as escaped text | ✓ VERIFIED | Probed the renderer directly: `https://`, `data:`, `assets/../../etc/passwd.png`, `assets/a.svg`, `/wiki/assets/sub/dir.png` all render as `<span class="wiki-bad-link">x</span>`; `![<img src=x onerror=alert(1)>](assets/ok.png)` yields `alt="&lt;img src=x onerror=alert(1)&gt;"` |
| 7 | Alt text is HTML-escaped exactly once on both the block and inline paths | ✓ VERIFIED | Block path above; inline path `text ![inline](assets/ok.png) tail` → `<p>text <img src="/wiki/assets/ok.png" alt="inline"> tail</p>` (no `&amp;lt;` double-escape). `test/wiki-images.test.mjs` green (65 tests across the five suites, 0 fail) |
| 8 | `src/wiki/wiki.css` stays token-only — zero hex/rgb literals after the figure rules | ✓ VERIFIED | `grep -nE '#[0-9a-fA-F]{3,8}\|rgba?\(\|hsla?\(' src/wiki/wiki.css` → none. Figure rules at :360-377 use `var(--s-5)`, `var(--s-2)`, `var(--fs-sm, 12.5px)`, `var(--text-2)` |
| 9 | A pure-data manifest declares the 12 captures (D-15), each with slug, route, UI state and numbered targets (D-06) | ✓ VERIFIED | `node scripts/wiki-screenshots.mjs --list` prints exactly 12 slug/route pairs. Targets per slug: eleven with 3, `deploy-key-custody-totp` with 2 |
| 10 | The manifest is import-free, so `npm test` can load it without Playwright or a browser (D-08) | ✓ VERIFIED | `grep -E '^import\|require\(' scripts/wiki-screenshots.manifest.mjs` → none; `test/wiki-screenshot-overlay.test.mjs` asserts the same for the overlay module and passes |
| 11 | The manifest is keyed by language from day one, `lang: 'en'` on every entry (D-07) | ✓ VERIFIED | `[...new Set(SHOTS.map(s => s.lang))]` → `['en']`; `test/wiki-screenshots.test.mjs` asserts it per entry |
| 12 | `npm run wiki:screenshots` exists and `npm test` does not reference screenshots (D-08) | ✓ VERIFIED | `package.json` scripts: `wiki:screenshots: node scripts/wiki-screenshots.mjs`, `test: node --test --test-concurrency=2 test/*.test.mjs`. No `screenshot` substring in the test script; no test file spawns `scripts/wiki-screenshots.mjs` (only reads it as text) |
| 13 | Every target selector uses the codebase's own attribute vocabulary, never a test-id attribute the app does not emit | ✓ VERIFIED | `grep -rn data-testid scripts/ test/wiki-*.test.mjs` → one comment line only, zero selectors. Phase-136 diff adds no `data-testid`. Suite enforces a positive `data-a/data-in/data-r/data-sec/data-tab/data-v/data-k/data-id` whitelist |
| 14 | One command boots a throwaway instance on loopback with a cold database, so the app's own seed fires (D-10) | ✓ VERIFIED | Live run output above; `mkdtempSync(os.tmpdir(), 'wiki-shots-')` DATA_DIR + forced `DB_PATH`, `DB_URL: ''`, and a two-phase boot so `backfillMemberships()` rewrites the membership id to `m1` |
| 15 | The run refuses to start when the gitignored `seed.json` is absent or the workspace it boots is not seeded | ✓ VERIFIED | Live: with `seed.json` moved away → `wiki-screenshots: seed.json missing — run \`npm run seed:json\``, exit 1. `assertSeededWorkspace()` throws below 5 projects / 8 members / 0 visible notifications |
| 16 | The run authenticates as the seeded owner and captures 1440×900 @2x light-theme English-UI screenshots (D-09) | ✓ VERIFIED | `POST /api/auth/login` → `projects_session` cookie from `getSetCookie()`; `VIEWPORT = {1440, 900, deviceScaleFactor: 2}`; every committed PNG IHDR reads 2880×1800 |
| 17 | Every capture lands in `docs/wiki/assets/<slug>.png` (or `WIKI_SHOTS_OUT`) and is a real 2880×1800 PNG | ✓ VERIFIED | Default run wrote 12 files; `WIKI_SHOTS_OUT=/tmp/opencode/wiki-verify` wrote the same 12 there and left the repo clean (`git status --porcelain` empty). All 12 IHDR = 2880×1800, PNG signature `89504e470d0a1a0a` |
| 18 | The child server is always stopped and the temp data directory always removed — including on failure | ✓ VERIFIED (behavioral) | SIGINT probe: started a run, `kill -INT` after 3 captures → process exited, `/tmp/wiki-shots-*` none, port 4319 free. Failure paths (missing seed, stale dist, occupied port, unknown slug) all exit 1 with no leftover temp dir and a clean tree. `cleanup()` is a memoised promise awaited by both the signal handler and the main `finally` |
| 19 | A missing or stale `dist/` fails closed with the exact fix, and never rebuilds the tree | ✓ VERIFIED | Corrupted `build-stamp.json` hash → `wiki-screenshots: dist/ stale — run \`npm run build\`.`, exit 1. `assertFreshBuild()` recomputes sha256 of `dist/.vite/manifest.json`; the script never invokes `npm run build` |
| 20 | Every red box and numbered badge is derived from `locator.boundingBox()` — no coordinate typed by hand (D-04) | ✓ VERIFIED | `overlayShapes(boxes, viewport)` is pure geometry over measured boxes; `PAD`/`BADGE_RADIUS` are the only constants, and they are padding/radius, not positions. `test/wiki-screenshot-overlay.test.mjs` covers padding, corner clamp, right/bottom clamp, order, JSON round-trip |
| 21 | The overlay is injected with `page.evaluate`, never `addScriptTag`, which the wiki CSP blocks | ✓ VERIFIED | `scripts/wiki-screenshot-overlay.mjs:100` `await page.evaluate(payload => {…})`; `grep -rn addScriptTag scripts/` returns only the two comment lines explaining why it is not used |
| 22 | A shot whose overlay changed no pixel fails the run instead of committing a clean PNG | ✓ VERIFIED | `assertOverlayDrew({ before, after, clipBefore, clipAfter })` compares the full frame **and** a crop over the first target's padded rect (locality). Unit cases: "an overlay that changed nothing fails the run", "ink that landed outside the first target fails the run", "both regions changing passes" |
| 23 | A target measured outside the 1440×900 frame fails the run instead of drawing an invisible box | ✓ VERIFIED | `overlayShapes` throws `RangeError` for `x<0`, `y<0`, `x+w>vw`, `y+h>vh`, zero-size, and non-finite input; covered by the geometry matrix. `boundingBox() === null` throws `target <selector> is not visible` |
| 24 | `docs/wiki/assets/` holds exactly one real 2880×1800 PNG per manifest entry, no orphans, `.gitkeep` retained | ✓ VERIFIED | 12 PNGs + `.gitkeep`; sorted manifest slugs `deepEqual` sorted `*.png` basenames → true; missing `[]`, orphans `[]`; total 3.93 MB; smallest 229 080 B (224 KB) |
| 25 | The phase-135 fence asserting the directory holds only `.gitkeep` is REPLACED in the same commit that first writes a PNG | ✓ VERIFIED | `git show --stat c8cf10d9` adds all twelve PNGs **and** the rewritten `test/wiki-phase-gate.test.mjs` in one commit. The old deep-equal-empty assertion is gone; the new fence asserts signature, IHDR dimensions, a 60 KB content floor, exact two-way coverage, `.gitkeep` and an 8 MB ceiling |
| 26 | Each of the twelve capture pages carries exactly ONE figure (D-03), pointing at `assets/<slug>.png` | ✓ VERIFIED | `grep -c '^!\[' docs/wiki/en/*.md docs/wiki/fr/*.md` → twelve `:1` in each language, twelve pages each, 12 images each, zero pages with 2+ |
| 27 | Every figure carries a numbered legend whose item count and numbering match the manifest targets (D-05) | ✓ VERIFIED | Rendered all 24 pages through `renderMarkdown` and compared `<li>` counts to `SHOTS.targets.length`: 0 mismatches; EN lead phrase == manifest `label` for every item (the suite pins this per item) |
| 28 | The legend is real ordered-list text inside `<figcaption>` — searchable, translatable, never baked into the PNG | ✓ VERIFIED | `figcaption` contains `<ol>` on all 24 pages; stripped text contains the first legend item; PNGs contain no legend text (the overlay draws only rects, circles and the digit) |
| 29 | The French page of every slug shows the SAME PNG with a French legend (D-16) | ✓ VERIFIED | All 12 FR pages reference `assets/<slug>.png` (no `-fr` asset exists); FR legend arity equals EN on every slug; FR text is translated (e.g. `Portée` / `Lancer la sauvegarde` / `Historique`) |
| 30 | No page gains a second image, a lightbox, or any client script (D-11) | ✓ VERIFIED | All 24 rendered bodies: exactly 1 `<img>`, 1 `<figure>`, no `<script`, no `onclick`, no `data-lightbox`, no `style=` inside the figure. CSS gives `max-width: 100%` and a block-level link — no JS |
| 31 | Every one of the twelve PNGs is opened and looked at, not assumed correct from a green run (WIKI-12) | ✓ VERIFIED | I opened all twelve committed files with `read` myself and checked each badge against its legend line — e.g. `templates` box 3 wraps the whole "Bug report" row (star/pencil/bin inside), `deploy-webhooks` box 2 is on a **filled** `https://hooks.example.com/projects-studio` field, `mcp-connect-agent` box 3 is on a key row showing `psk_live_efKUDnVc…` |
| 32 | For each badge, the element inside the red box is compared with that number's legend sentence, recorded as expected vs observed (D-12) | ✓ VERIFIED | `136-VISUAL-REVIEW.md` has one row per slug naming the element actually boxed, quoting the legend line, with `verdict`/`action`; `badges expected` vs `badges observed` on all twelve |
| 33 | Any correction is made in the manifest and the page is re-shot, so the committed PNG and the committed legend agree | ✓ VERIFIED | `git log --follow docs/wiki/assets/templates.png` and `…/deploy-webhooks.png` both show `08352217 fix(136-06): correct two boxes and two legends found by reading the pictures` on top of the publish commit — the re-shots are committed, and the legends were corrected in both languages for the two sentence-wrong cases |
| 34 | The record also states that no secret, password or private datum is visible, and that run-to-run timestamp drift is known and acceptable | ✓ VERIFIED | Privacy sweep per slug (all `clean`); the API-key plaintext is discarded unread (`apiPost` ends with `await res.arrayBuffer()`), the TFA shot is the OFF state with no QR/secret/recovery code, the webhook URL is `hooks.example.com`. Non-determinism section names seeded relative timestamps + today's date and states that filenames, dimensions and box geometry are what hold |

**Score:** 34/34 truths verified (0 present, behavior-unverified)

### Acknowledged scope decisions

**`arrows` in WIKI-11 / ROADMAP SC-2 are deliberately not shipped.** D-05 — a locked, user-approved discuss-phase decision — shipped **red boxes plus numbered badges** and deferred directional arrows, because an arrow needs a second geometry input (a source point) per target and adds nothing the numbered legend does not already disambiguate. `136-CONTEXT.md` §deferred records this explicitly ("deferred rather than silently dropped"), and no overlay code contains a `marker`, `polygon` or `line` construct.

This is **not** a phase failure: the criterion was consciously amended by the owner before planning. Every other clause of SC-2 — re-runnability, `locator.boundingBox()` provenance, no eyeballed coordinates — is verified above. Arrows remain available as a follow-on (a `from` point per target in the manifest plus a `marker-end` path).

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `scripts/wiki-screenshots.mjs` | Orchestrator: preflight, two-phase boot, login, fixtures, capture loop, cleanup | ✓ VERIFIED | 628 L; all guards present and exercised live |
| `scripts/wiki-screenshots.manifest.mjs` | 12 frozen capture declarations, import-free | ✓ VERIFIED | 215 L; `--list` prints 12; zero imports |
| `scripts/wiki-screenshot-overlay.mjs` | Pure geometry + CSP-safe mount/remove + pixel-delta guard | ✓ VERIFIED | 218 L; `overlayShapes` / `mountOverlay` / `removeOverlay` / `assertOverlayDrew` / `assertPng` |
| `src/core/wiki-md.js` | Block + inline image rule, shared list collector, escaped alt | ✓ VERIFIED | `IMG_RE` handled before `LIST_RE`; `collectListItems()` shared by the list branch and the caption |
| `src/wiki/wiki.css` | figure/figcaption rules, tokens only | ✓ VERIFIED | :360-377; zero literals |
| `docs/wiki/assets/*.png` | 12 annotated 2880×1800 PNGs + `.gitkeep` | ✓ VERIFIED | 3.93 MB total; min 224 KB |
| `docs/wiki/{en,fr}/*.md` | 24 pages, one figure + legend each | ✓ VERIFIED | 12 EN + 12 FR, arity matched to the manifest |
| `test/wiki-images.test.mjs` | Renderer image matrix | ✓ VERIFIED | part of the 65 green tests |
| `test/wiki-figures.test.mjs` | Corpus ↔ manifest ↔ assets contract | ✓ VERIFIED | arity, per-item label, both-way asset coverage, no machinery |
| `test/wiki-screenshots.test.mjs` | Static manifest contract | ✓ VERIFIED | completeness, routes, targets, selector vocabulary, purity, npm wiring |
| `test/wiki-screenshot-overlay.test.mjs` | Geometry + guard matrix, no browser | ✓ VERIFIED | 12 cases incl. purity and pixel-delta |
| `test/wiki-phase-gate.test.mjs` | `.gitkeep` fence replaced by manifest-completeness fence | ✓ VERIFIED | strictly stronger; old assertion removed |
| `.planning/…/136-VISUAL-REVIEW.md` | Per-image expected-vs-observed record | ✓ VERIFIED | 12 rows + page↔image + privacy + non-determinism + verdict |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `boundingBox()` viewport coords | `position:fixed` SVG sized to the viewport | same origin, same scroll offset | ✓ WIRED | `capture()` asserts `window.scrollY === 0` before measuring; `mountOverlay` sets `viewBox` from `innerWidth/innerHeight` inside the page |
| overlay shapes (pure JSON) | `page.evaluate` mount | CSP-safe injection | ✓ WIRED | single `page.evaluate`; no `addScriptTag` |
| manifest `steps`/`waitFor` | Playwright locator/selector waits | declarative, no `?tab=` | ✓ WIRED | `runSteps()` clicks/fills/waits; tabs are clicked, never set by query string |
| manifest `SHOTS` | `docs/wiki/assets/<slug>.png` naming | flat, one file per slug | ✓ WIRED | `deepEqual(sorted slugs, sorted *.png)` true |
| manifest `targets[].n` | legend item number in the corpus | per-item label assertion | ✓ WIRED | `test/wiki-figures.test.mjs` "legend text tracks the manifest label, item by item (EN)" |
| `assets/<name>` | `/wiki/assets/<name>` | `imageSrc()` → flat-only route | ✓ WIRED | Live server: `GET /wiki/assets/projects-and-views.png` → 200 `image/png` 391 369 B, `cache-control: public, max-age=31536000, immutable`; `%2e%2e%2f` traversal → 404 |
| figure markdown | rendered page | `renderMarkdown` → `wiki-site` shell | ✓ WIRED | Live: `GET /wiki/en/projects-and-views` → 200 with `<figure>`, the asset `src`, and `<figcaption><ol>`; FR page the same asset |
| fence → test suite | `SHOTS` import | import-free data | ✓ WIRED | `import { SHOTS, VIEWPORT } from '../scripts/wiki-screenshots.manifest.mjs'` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `docs/wiki/assets/*.png` | pixels | live seeded app + `locator.boundingBox()` | yes — live run reproduced 12 non-empty captures (224–430 KB) from a cold seeded instance | ✓ FLOWING |
| rendered wiki page | `<figure>` / `<img src>` / `<figcaption><ol>` | corpus markdown → `renderMarkdown` | yes — 24 pages render one real figure each | ✓ FLOWING |
| `/wiki/assets/<slug>.png` | served bytes | `docs/wiki/assets/` via `sendFile` | yes — 200, 391 369 B, correct content-type | ✓ FLOWING |
| overlay geometry | `rects` / `badges` | measured DOM boxes | yes — pixel-delta guard proved ink landed inside the first target's rect on all 12 | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Inventory prints 12 slugs without booting | `node scripts/wiki-screenshots.mjs --list` | 12 lines, e.g. `projects-and-views  /w/{slug}/project/WEB` | ✓ PASS |
| Full pipeline re-runs end to end | `WIKI_SHOTS_OUT=/tmp/opencode/wiki-verify node scripts/wiki-screenshots.mjs` | `instance ready — … 6 projects, 8 members, 10 notifications`; `captured 12/12 in 10.0s`; exit 0; repo left clean | ✓ PASS |
| Phase test suites | `node --test test/wiki-images.test.mjs test/wiki-figures.test.mjs test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs` | `tests 65 / pass 65 / fail 0` | ✓ PASS |
| Full suite at baseline | `npm test` | `tests 3105 / pass 3073 / fail 0 / skipped 32` (baseline was 3061/3029/0/32) | ✓ PASS |
| Missing `seed.json` fails closed | move `seed.json` aside, run | `seed.json missing — run \`npm run seed:json\``, exit 1; file restored | ✓ PASS |
| Stale `dist/` fails closed | corrupt `build-stamp.json` hash, run | `dist/ stale — run \`npm run build\`.`, exit 1; stamp restored, hash re-verified true | ✓ PASS |
| Occupied port fails closed | bind 4319, run | `port 4319 already in use (EADDRINUSE) — set WIKI_SHOTS_PORT`, exit 1 | ✓ PASS |
| Unknown slug rejected | `--only=nope` | lists the 12 valid slugs, exit 1, no temp dir left | ✓ PASS |
| SIGINT cleans up | start run, `kill -INT` mid-capture | process exited, no `/tmp/wiki-shots-*`, port 4319 free | ✓ PASS |
| Hostile image sources | `renderMarkdown` on 7 adversarial inputs | all foreign/traversal/`.svg`/nested sources → `wiki-bad-link`; alt escaped once | ✓ PASS |
| Twelve PNGs, right dimensions | node IHDR read over `docs/wiki/assets/` | all 12 = 2880×1800, PNG signature OK, 3.93 MB total | ✓ PASS |
| One figure per page | `grep -c '^!\[' docs/wiki/{en,fr}/*.md` | 12 files × `:1` per language, 0 others | ✓ PASS |
| Visual inspection | `read` on each of the 12 committed PNGs | badges on the intended controls (see truth 31); legend text matches | ✓ PASS |

### Probe Execution

Not applicable — no `scripts/*/tests/probe-*.sh` exists and no PLAN references a probe. (Step 7c: SKIPPED, no probes declared.)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| **WIKI-10** | 136-02, 136-03 | Re-runnable screenshot script in `scripts/` capturing wiki screenshots via Playwright against a throwaway instance seeded with realistic demo data, no private info | ✓ SATISFIED | Live run boots a cold seeded instance (`projects-studio`, 6 projects, 8 members, 10 notifications) and captures 12/12; `npm run wiki:screenshots`; zero new runtime deps; privacy sweep clean |
| **WIKI-11** | 136-01, 136-02, 136-04, 136-05 | Annotations drawn programmatically from DOM bounding boxes — red boxes, arrows, numbered callouts; never eyeballed coordinates | ✓ SATISFIED (arrows deferred by D-05) | Red boxes + numbered callouts from `boundingBox()` on all 12; 24 pages carry the legend; no coordinate literal anywhere. Arrows: owner-amended, see Acknowledged scope decisions |
| **WIKI-12** | 136-04, 136-06 | Every generated screenshot visually verified and iterated until annotations land correctly | ✓ SATISFIED | `136-VISUAL-REVIEW.md` 12 rows, 4 corrections, 0 FAIL; independently re-inspected all 12 PNGs |

No orphaned requirements: `REQUIREMENTS.md` maps only WIKI-10/11/12 to Phase 136, and all three appear in plan frontmatter.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in any phase-136 file | ℹ️ Info | Debt-marker gate clean |
| — | — | No `return null` / `return {}` / empty-handler stub in the new modules | ℹ️ Info | No stubs |
| — | — | No `data-testid` introduced | ℹ️ Info | App attribute vocabulary preserved |
| — | — | No orphan PNG, no `-fr` asset | ℹ️ Info | Asset set matches the manifest exactly |
| `src/core/wiki-md.js` | 218 | `no-unused-vars: 'lang' is defined but never used` | ℹ️ Info (pre-existing) | `git blame` → `b9528f50` (phase 135); the function body is byte-identical to the pre-phase version. **Not a phase-136 regression** |
| `test/wiki-phase-gate.test.mjs` | 315 | 3 × `no-unused-vars` (`order`, `==`, `index`) | ℹ️ Info (pre-existing) | `git blame` → `9915c228` (phase 135). **Not a phase-136 regression** |

Lint was judged as "no NEW errors in phase-136 files": `npx eslint .` reports 26 errors / 0 warnings repo-wide, and every error in a phase-136-touched file lands on a line introduced by phase 135. The 26 is a pre-existing baseline (the brief cited 27; the one-error delta is unrelated to this phase and changes no verdict).

### Advisory observations

Neither of these is a gap; both were already adjudicated in `136-VISUAL-REVIEW.md` and the box→legend mapping holds.

1. **`settings`** — box 1 is on the **Workspace** nav entry while the content pane shows **Appearance** (the page's default section). Legend item 1 describes the Workspace section's contents, which are not in frame. The box is on the control the sentence names, so the mapping is correct, but a reader sees a nav label rather than the section it describes.
2. **`members-roles`** — box 2 encloses only the active **Members** tab; the legend says "Tabs — Members, Teams and Roles & permissions split the page into three registers." The other two tabs are visible but outside the box. A group-wide box would read better; the leading phrase still matches the boxed control.

### Human Verification Required

None. Every truth was verified against the codebase, the live pipeline, the test suites, and my own inspection of all twelve committed images. The phase's own vision pass (`136-VISUAL-REVIEW.md`) is independently corroborated, not merely accepted.

### Gaps Summary

No gaps. The phase delivers what the roadmap promised:

- **Re-runnable** — one command, two independent runs, same 12 filenames and geometry; fail-closed on stale build, missing seed, occupied port; cleans up on success, failure and SIGINT.
- **Annotated from DOM geometry** — every box and badge comes from `locator.boundingBox()`; the overlay is a viewport-fixed SVG injected through `page.evaluate`; a shot that changed no pixel, or a target outside the frame, fails the run rather than shipping.
- **Illustrates the wiki** — 12 annotated PNGs, one per page, embedded as `<figure>` with a numbered `<ol>` legend inside `<figcaption>` on both the EN and FR page, with the legend pinned to the manifest item by item.
- **Deterministic and verified** — a committed per-image expected-vs-observed record, a privacy sweep, and an explicit statement of what does and does not vary between runs.

The single deviation from the roadmap's literal wording — **arrows** — is an owner-approved amendment (D-05) recorded before planning, not a shortfall discovered at verification.

---

_Verified: 2026-12-02T00:21:45Z_
_Verifier: the agent (gsd-verifier)_
