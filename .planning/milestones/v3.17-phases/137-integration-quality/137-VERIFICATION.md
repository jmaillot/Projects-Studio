---
phase: 137-integration-quality
verified: 2026-12-02T07:14:12Z
status: passed
score: 20/20 must-haves verified
behavior_unverified: 0
overrides_applied: 0
covered_files:
  [
    .planning/phases/137-integration-quality/137-01-PLAN.md,
    .planning/phases/137-integration-quality/137-01-SUMMARY.md,
    .planning/phases/137-integration-quality/137-02-PLAN.md,
    .planning/phases/137-integration-quality/137-02-SUMMARY.md,
    .planning/phases/137-integration-quality/137-03-PLAN.md,
    .planning/phases/137-integration-quality/137-03-SUMMARY.md,
    .planning/phases/137-integration-quality/137-CONTEXT.md,
    .planning/phases/137-integration-quality/137-SSO-AUDIT.md,
    CHANGELOG.md,
    README.md,
    docs/DEVELOPMENT.md,
    package-lock.json,
    package.json,
    server.js,
    src/locales/de.json,
    src/locales/en.json,
    src/locales/es.json,
    src/locales/fr.json,
    src/locales/nl.json,
    src/overlays/popovers.js,
    test/release-identity.test.mjs,
    test/wiki-phase-gate.test.mjs,
    test/wiki-route.test.mjs,
  ]
covered_digest: "v2:sha256:3a71963476eea6e149c0f62ddd6308fa06da1aec55aa8d416ceeadac48d09e41"
re_verification:
  previous_status: gaps_found
  previous_score: 19/20
  gaps_closed:
    - "CHANGELOG.md:12 plan count corrected from 24 to 27 in commit 69353187 — the milestone has 12 + 6 + 6 + 3 = 27 plans across phases 134–137"
  gaps_remaining: []
  regressions: []
---

# Phase 137: Integration & Quality Verification Report

**Phase Goal:** The wiki is discoverable from the app and README, protected by automated tests, and the milestone record is complete.
**Verified:** 2026-12-02T07:14:12Z
**Status:** passed
**Re-verification:** Yes — after gap closure (commit `69353187`)

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | **WIKI-13 / SC-1:** the Help & Resources popover renders exactly one real anchor to `/wiki/` as its first item, before Keyboard shortcuts | ✓ VERIFIED | `test/wiki-phase-gate.test.mjs` "FENCE: the Help popover renders a real wiki link (WIKI-13)" passes on the real module graph (`popHtml({ type: 'help' })`), asserting `anchors.length === 1`, `>Wiki<`, and `indexOf('href="/wiki/"') < indexOf('data-a="shortcuts"')`. Mutation 1 — anchor deleted from `src/overlays/popovers.js`: `✖ exactly one wiki anchor in the Help menu, 0 !== 1`. Mutation 2 — anchor moved after the shortcuts button: `✖ the wiki link is the first item, before Keyboard shortcuts (D-02)`. Both restored; working tree clean |
| 2 | The anchor is a native link (no `data-a`), so middle-click / new-tab / keyboard work and the click delegation does not swallow it | ✓ VERIFIED | Rendered markup `<a class="mi" href="/wiki/">` carries no `data-a`; the test asserts `!anchor.includes('data-a=')`. `src/actions/events.js:17-33`: `closest('[data-a]')` returns `null` for the anchor and `if (!el) return;` fires before any `preventDefault`, so the browser follows the href. `src/shell/render.js:223` excludes `<a>` from the synthetic-role pass |
| 3 | The link is reachable through the real chain: sidebar trigger → `A.pop` → `openPop` → `S.ui.pop.type='help'` → `popHtml` → drawer | ✓ VERIFIED | `src/shell/layout.js:242` still carries `data-a="pop" data-pop="help"` (test asserts it); `src/actions/actions.js:457` `A.pop` → `openPop(el)`; `src/overlays/popovers.js:46-63` sets `type: d.pop`; `src/overlays/drawer.js:40` `if (u.pop) h += popHtml(u.pop)`. `layout.js` is byte-untouched by the phase (`git diff --stat 778acf67..HEAD` lists it nowhere) |
| 4 | The label resolves from the new `popover.wiki` key in all five catalogues, at the same position, identical in every locale | ✓ VERIFIED | `git show 479004d8` adds `"popover.wiki": "Wiki"` immediately after `"popover.addFilter"` in en/fr/de/es/nl. `node --test test/catalogue.test.mjs test/build-locales.test.mjs test/i18n-scan.test.mjs test/i18n-overlays.test.mjs test/i18n-core-features.test.mjs` → `tests 123 / pass 123 / fail 0` (FR key-order mirror, forbidden characters, 185-icon baseline) |
| 5 | README's Documentation section carries the wiki bullet naming `/wiki/` and linking `docs/wiki/` | ✓ VERIFIED | `git show 479004d8 -- README.md` adds one bullet as the first entry of `## Documentation`; the section-scoped fence passes. Mutation — bullet removed: `✖ the section names the served wiki at /wiki/`. Restored |
| 6 | Both phase-135 fences are **replaced** (not deleted, not duplicated) by stronger assertions in the same commit that ships the links | ✓ VERIFIED | `git show 479004d8 -- test/wiki-phase-gate.test.mjs` deletes `FENCE: src/shell/layout.js untouched — zero wiki additions` and `FENCE: README.md has no /wiki link` and adds the two render/section-scoped tests in the same hunk set. Net test count unchanged (21 → 21); no second test was added beside either |
| 7 | **WIKI-14 / SC-2:** a real-HTTP suite covers the `/wiki/*` route: auth gate (302 pathname-only `next`, 401 `signInRequired`), language negotiation, trailing-slash normalization, 200 HTML + weak ETag + `no-cache`, 304 revalidation, styled 404, search index, assets + containment, 405/HEAD | ✓ VERIFIED | `node --test test/wiki-route.test.mjs` → `tests 10 / pass 10 / fail 0` in 606 ms on one booted server. Read all 211 lines: every cell uses `redirect: 'manual'`, asserts exact `Location` values, the PNG signature `89 50 4e 47 0d 0a 1a 0a`, and `!body.includes('function handleWiki')` on both traversal paths |
| 8 | An unknown slug, an unsupported language segment and a chrome-route traversal answer a **real 404** (D-13 defect fix), with the styled page intact and the 304 branch still first | ✓ VERIFIED | `server.js:14046` `sendWikiHtml(req, res, html, status = 200)`; the not-found call site passes `404` (server.js:14080-14084); the 304 short-circuit precedes `writeHead` (14047-14049). Mutation — `404` argument removed: `✖ unknown slug → 404, not 200 and not a redirect (actual: 200)` and `✖ chrome modules … traversal` → exactly 2 failures. Restored |
| 9 | The 404 change is minimal: every other `sendWikiHtml` caller keeps 200, and both `handleWiki` not-found paths funnel through the one function | ✓ VERIFIED | `grep -n "sendWikiHtml(" server.js` → 3 sites: definition, the `404` call inside `wikiNotFoundPage`, and `server.js:14228` (page path) with no status argument. `wikiNotFoundPage(` has 3 sites: definition + `server.js:14217` (unresolvable slug) + `server.js:14230` (unresolvable path) |
| 10 | WIKI-14 is additive: the ten existing wiki suites are unchanged and still green | ✓ VERIFIED | `node --test` over the 9 pre-existing wiki suites + the route suite → `tests 122 / pass 122 / fail 0`. No pre-existing suite file appears in any phase commit (`git diff --stat 778acf67..HEAD` lists only `test/wiki-phase-gate.test.mjs` and the new `test/wiki-route.test.mjs` under `test/`) |
| 11 | The full suite is green at 0 failures, and the delta against the documented baseline is explained by the new tests | ✓ VERIFIED | `npm test` (re-run by me): `tests 3117 / suites 17 / pass 3085 / fail 0 / cancelled 0 / skipped 32 / todo 0`, 288 s. Baseline 3105/3073/0/32 → +12 = 10 route tests + 2 SSO fences, net of the 2 fences replaced in 137-01. The arithmetic reconciles exactly: 3117 − 10 − 2 = 3105 |
| 12 | **WIKI-15 / SC-3:** the audit artifact carries re-runnable evidence and a per-page verdict for every SSO/OIDC-mentioning page, EN and FR | ✓ VERIFIED | Re-ran all three recorded commands: command 1 reproduces `11/2/45/1/1` EN and `10/2/46/1/1` FR exactly; command 2 reproduces the same 5 `oidcMode` hits; command 3 reproduces the same 4 carrier hits (CHANGELOG line number shifted to :71 because the 3.17 entry was inserted above — expected). The per-page table has one row per returned page (5 EN + 5 FR); the artifact has 20 pipe-bearing lines (plan floor: 18). Corpus size 31+31 = 62 files, confirmed |
| 13 | The audit is **honest** about `docs/DEPLOY.md`: it does not claim a disclosure sentence DEPLOY.md does not carry | ✓ VERIFIED | `grep -niE "mode disclosure\|never in the UI\|jamais dans" docs/DEPLOY.md` → exit 1, zero hits. The audit states exactly that (lines 65-70: "`docs/DEPLOY.md` does **not** carry this sentence (zero hits) … The audit records that finding rather than asserting a DEPLOY.md statement the evidence does not show"). DEPLOY.md does document the mode *operator* surface (`:296-370` "Choosing a mode", env matrix, boot-log validation errors), so the roadmap's "disclosure remains DEPLOY.md + boot log only" is substantively true; only the literal sentence is absent, and the audit says so |
| 14 | The SSO pages state the disclosure rule in EN and FR, enforced whitespace-normalised | ✓ VERIFIED | `test/wiki-phase-gate.test.mjs` "FENCE: the SSO pages state the disclosure rule (EN + FR)" green. Mutation — the EN sentence deleted: `✖ EN states that the mode disclosure lives in the documentation and the boot log only`. Restored. The normalisation is necessary and real: `docs/wiki/en/deploy-sso-oidc.md:16-17` is hard-wrapped |
| 15 | No wiki page advertises the SSO mode in the UI, and the probes are proven alive by a negative control | ✓ VERIFIED | Fence green over 62 files. Mutation — `The sign-in page shows the OIDC mode.` appended to `docs/wiki/en/settings.md`: `✖ en/settings.md … (probe ui-display-mode matched "sign-in page shows the OIDC mode")`. Restored. Independently re-ran the three probes over the six synthetic violations: each probe matches at least one, 6/6 caught; both legitimate sentences (EN disclosure, FR `l'interface ne montre que …`) match nothing. `oidcMode` has no render consumer: `grep -rn "api\.oidcMode\|\.oidcMode" src/` returns only the state field, its getter, the `/api/config` assignment and the phase-133 comment |
| 16 | The audit and the fence name the same three probe families | ✓ VERIFIED | `ui-display-mode`, `mode-badge`, `mode-visible-in-ui` appear in both `137-SSO-AUDIT.md` (§Probe families) and `test/wiki-phase-gate.test.mjs` (`SSO_UI_PROBES`) |
| 17 | The release identity holds on all four surfaces, and the Unreleased entries fold into `[3.17.0]` with `[Unreleased]` left empty | ✓ VERIFIED | `node --test test/release-identity.test.mjs` → `tests 1 / pass 1 / fail 0`; `package.json`, `package-lock.json` (`version` + `packages[""].version`) and the CHANGELOG's first `## [x.y.z]` all read `3.17.0`. `CHANGELOG.md:8` `## [Unreleased]` is immediately followed by `:10` `## [3.17.0]`, and the former Unreleased `### Fixed` (2 bullets) / `### Added` (1 bullet) now sit under 3.17.0 (compared against `git show 34c6ee2e:CHANGELOG.md`) |
| 18 | The `[3.17.0]` Full-detail links resolve to files that exist | ✓ VERIFIED | `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md` and `.planning/phases/137-integration-quality/137-SSO-AUDIT.md` all exist on disk. No `milestones/…` targets were copied from the 3.16 entry (which links a root `milestones/` that does not exist) |
| 19 | **The `[3.17.0]` record is factually accurate about the milestone** | ✓ VERIFIED | **Closed by `69353187`.** `CHANGELOG.md:12` now reads `4 phases (134–137), 27 plans`. Independently recounted: `ls .planning/phases/13{4,5,6,7}*/*-PLAN.md \| wc -l` → **27** (134: 12, 135: 6, 136: 6, 137: 3), matching the previous verification's finding and the ROADMAP plan bullets. `git show 69353187 --stat --oneline` → `CHANGELOG.md \| 2 +-` (one file, one line, 1 insertion / 1 deletion); the diff is exactly `24 plans` → `27 plans` and nothing else on the line moved (`128 commits`, `252 files +27595/−293`, `d52342cf..HEAD` all unchanged; encoding of the em-dash and minus sign intact, no trailing whitespace). The rest of the line was already exact at 34c6ee2e and the 404 paragraph is accurate |
| 20 | `docs/DEVELOPMENT.md` documents the wiki contract (where pages live, front-matter, adding a page, screenshots, tests) between `## Tests` and `## Continuous integration` | ✓ VERIFIED | `grep -n "^## " docs/DEVELOPMENT.md` → 36 `## Tests`, 56 `## Documentation wiki`, 78 `## Continuous integration`. Claims checked against the corpus: `section:` values are exactly `user-guide` (14) / `developer-guide` (17); all 31 EN `slug:` values equal the filename stem (0 mismatches); `package.json` `wiki:screenshots` = `node scripts/wiki-screenshots.mjs`; `test/wiki-structure.test.mjs:16` requires `title, section, order, lang, slug` |

**Score:** 20/20 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/overlays/popovers.js` | `case 'help'` opens with the wiki anchor | ✓ VERIFIED | `:292` — one line changed, anchor before the shortcuts button, `file-text` icon |
| `src/locales/{en,fr,de,es,nl}.json` | `popover.wiki: "Wiki"` at the same offset | ✓ VERIFIED | 1 line each, identical position, no forbidden characters |
| `README.md` | One Documentation bullet | ✓ VERIFIED | 2 lines added, first in the list, `](docs/wiki/)` link |
| `test/wiki-phase-gate.test.mjs` | 2 fences replaced + 2 SSO fences + negative control | ✓ VERIFIED | 23 tests, 23 pass; old fences gone, no debt markers, no `.skip` |
| `test/wiki-route.test.mjs` | New real-HTTP suite, one server | ✓ VERIFIED | 211 lines, 10 tests, 10 pass, 0.6 s, no `dist/`/seed/browser dependency, no fixture writes (not circular) |
| `server.js` | Defaulted status on `sendWikiHtml`, `404` from the not-found path | ✓ VERIFIED | +11/−3, only the signature, `writeHead` argument, and one call site |
| `CHANGELOG.md` | `[3.17.0]` above `[Unreleased]`, four phase bullets, SSO bullet, Full detail | ✓ VERIFIED | Structure and links correct; plan count corrected to 27 in `69353187` (truth 19) |
| `docs/DEVELOPMENT.md` | `## Documentation wiki` section | ✓ VERIFIED | 22 lines, correct placement, all five required points present |
| `package.json` / `package-lock.json` | 3.17.0 on all fields | ✓ VERIFIED | `npm version`-shaped edit; dependencies byte-equal to `d52342cf` |
| `test/release-identity.test.mjs` | REL pin → 3.17.0 | ✓ VERIFIED | Two lines; 1/1 green |
| `.planning/phases/137-integration-quality/137-SSO-AUDIT.md` | Evidence, verdict table, probes, residual risk | ✓ VERIFIED | 125 lines, 20 pipe lines, no secret/tenant/credential material (`grep` clean) |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `layout.js:242` trigger | `popHtml({type:'help'})` anchor | `data-a="pop"` → `A.pop` → `openPop` → `S.ui.pop.type` → `drawer.js:40` | ✓ WIRED | Every hop read in source; the render test exercises the last hop |
| anchor `href="/wiki/"` | `/login?next=%2Fwiki%2F` for anonymous users | `handleWiki` auth gate | ✓ WIRED | Route test asserts the exact `Location`, and that it starts with `/` and not `//` |
| anchor `href="/wiki/"` | `/wiki/en/` | 302 language negotiation | ✓ WIRED | Route test: `/wiki/` → `/wiki/en/`, `/wiki` + `fr-FR` → `/wiki/fr/` |
| `popover.wiki` key | 5 catalogues | `tMsg('popover.wiki')` | ✓ WIRED | Catalogue parity suite green; rendered `>Wiki<` asserted |
| `sendWikiHtml(…, status)` | styled 404 | `wikiNotFoundPage` call site | ✓ WIRED | Mutation removing the argument fails exactly the 2 404 cells |
| `SSO_UI_PROBES` | `137-SSO-AUDIT.md` probe families | same three names | ✓ WIRED | Names compared; negative control proves each is live |
| CHANGELOG first heading | `package.json` ↔ lockfile ×2 | `test/release-identity.test.mjs` | ✓ WIRED | 1/1 green |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Help popover anchor | `href` / label | static literal `/wiki/` + catalogue `popover.wiki` | yes — rendered from the real catalogue, not a hardcoded string in markup | ✓ FLOWING |
| `/wiki/en/` page | HTML body | `docs/wiki/en/*.md` read from disk | yes — 200 with `<article class="wiki-content">`, sidebar and nav; 31 pages | ✓ FLOWING |
| `/wiki/en/search-index.json` | 31 entries | corpus | yes — 31 entries with the 6-key shape; ETag/304 | ✓ FLOWING |
| `/wiki/assets/tasks.png` | bytes | committed capture | yes — 200, `image/png`, immutable, real PNG signature | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| The three phase suites | `node --test test/wiki-phase-gate.test.mjs test/wiki-route.test.mjs test/release-identity.test.mjs` | `tests 34 / pass 34 / fail 0` | ✓ PASS |
| Full suite at baseline | `npm test` | `tests 3117 / pass 3085 / fail 0 / skipped 32` | ✓ PASS |
| Ten wiki suites | `node --test` over the 9 pre-existing wiki suites + route | `tests 122 / pass 122 / fail 0` | ✓ PASS |
| Catalogue + i18n contracts | `node --test test/catalogue.test.mjs test/build-locales.test.mjs test/i18n-*.test.mjs` (5 files) | `tests 123 / pass 123 / fail 0` | ✓ PASS |
| Anchor removal is caught | mutate `popovers.js`, run the popover fence | `✖ 0 !== 1` | ✓ PASS (fence live) |
| Anchor reordering is caught | move the anchor after the shortcuts button | `✖ the wiki link is the first item` | ✓ PASS (fence live) |
| README bullet removal is caught | delete the bullet, run the README fence | `✖ the section names the served wiki at /wiki/` | ✓ PASS (fence live) |
| The 404 fix is load-bearing | remove the `404` argument, run the route suite | `✖ unknown slug → 404 … actual: 200` + `✖ chrome traversal` | ✓ PASS (fence live) |
| EN disclosure deletion is caught | delete the EN sentence, run the SSO fence | `✖ EN states that the mode disclosure lives…` | ✓ PASS (fence live) |
| A UI mode claim is caught | append a violation to `settings.md` | `✖ … probe ui-display-mode matched "sign-in page shows the OIDC mode"` | ✓ PASS (fence live) |
| Probes are individually live | node over the 6 synthetic violations + 2 legitimate sentences | 6/6 caught, 3/3 probes used, 0 false positives | ✓ PASS |
| Lint on touched files | `npx eslint src/overlays/popovers.js test/wiki-route.test.mjs test/wiki-phase-gate.test.mjs test/release-identity.test.mjs` | 3 errors, all the pre-existing `no-unused-vars` at `wiki-phase-gate:316` (was :315, shifted by one import line) | ✓ PASS |
| Format on touched files | `npx prettier --check` (route suite, DEVELOPMENT, CHANGELOG, README, en.json) | `All matched files use Prettier code style!` | ✓ PASS |
| Zero new runtime deps | deep-compare `dependencies`/`devDependencies` vs `d52342cf` | `true` / `true` | ✓ PASS |

All mutations were made in a scratch `git archive` copy under `/tmp/opencode/gr8r-mut` and restored; `git status --porcelain` on the working tree is empty.

### Probe Execution

Not applicable — `find scripts -path '*/tests/probe-*.sh'` returns nothing and no PLAN declares a probe. (Step 7c: SKIPPED.)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| **WIKI-13** | 137-01 | "Wiki" link opens `/wiki/` from the Help & Resources popover; README links the wiki | ✓ SATISFIED | Truths 1-6. The roadmap parenthetical names `src/shell/layout.js`; D-01 (locked) places the menu body in `popovers.js` and keeps `layout.js` as the trigger — the behavioural fence proves trigger → rendered anchor, which is strictly stronger than a file grep. The anchor is a real link and the route gate accepts it |
| **WIKI-14** | 137-02, 137-03 | Wiki route and rendering covered by automated tests; suite green at 0 documented failures | ✓ SATISFIED | Truths 7-11. Route contract: 10 HTTP cells on one booted server; rendering: the 9 pre-existing suites (122 green with the route suite); full suite 3117/3085/0/32 |
| **WIKI-15** | 137-03 | Owner rulings respected (no SSO mode UI hints); CHANGELOG + project docs updated | ✓ SATISFIED | Truths 12-18, 20. Audit is re-runnable and honest about DEPLOY.md; both fences are mutation-live; release identity green; DEVELOPMENT section accurate. The record-accuracy defect (plan count on `CHANGELOG.md:12`) is closed by `69353187` — see truth 19 |

No orphaned requirements: `REQUIREMENTS.md` maps exactly WIKI-13/14/15 to Phase 137, and all three appear in plan frontmatter. `REQUIREMENTS.md` checkboxes for 13/14/15 remain `[ ]` and `ROADMAP.md` still marks the three plans `[ ]` — expected at verify time; both are closed by the orchestrator/milestone step, not by the phase.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `test/wiki-route.test.mjs` | WIKI-14 | 10 | 0 | No (writes no fixtures) | Behavioral (status + headers + body + revalidation round-trip) | ✓ PASS |
| `test/wiki-phase-gate.test.mjs` | WIKI-13, WIKI-15 | 23 | 0 | No | Behavioral (renders the real popover; scans the real corpus) | ✓ PASS |
| `test/release-identity.test.mjs` | WIKI-15 | 1 | 0 | No (reads the four surfaces independently) | Value (exact equality on 4 surfaces) | ✓ PASS |

**Disabled tests on requirements:** 0. **Circular patterns detected:** 0 (no `writeFileSync`/`writeFile` in the route suite; the gate reads files read-only). **Insufficient assertions:** 0. Negative controls are present where a lexical probe could pass vacuously (the SSO fence), and the three 404 cells are proven by mutation rather than observation.

### Decision Coverage

All 13 trackable `137-CONTEXT.md` decisions are honored by shipped artifacts (`gsd_run query check.decision-coverage-verify` → `{total: 13, honored: 13, not_honored: []}`).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` in any phase-137 file (code, tests, audit, docs) | ℹ️ Info | Debt-marker gate clean |
| — | — | No stub (`return null`, empty handler, placeholder markup) introduced by the phase | ℹ️ Info | The `return null` hits in `server.js` (1304+) and the `placeholder=` attribute in `popovers.js:112` are pre-existing, unrelated lines |
| `test/wiki-phase-gate.test.mjs` | 316 | 3 × `no-unused-vars` (`order`, `==`, `index`) | ℹ️ Info (pre-existing) | Produced by the `/* global order == index order */` directive; count unchanged at 3, not a phase-137 regression |
| `CHANGELOG.md` | 12 | Stated plan count did not match the repository (`24` vs `27`) | ✅ Resolved in `69353187` | Corrected to `27 plans`; re-verified against a fresh `*-PLAN.md` count (27). No longer a blocker — see truth 19 |

### Human Verification Required

N/A — no new visual design. The one user-visible element (a menu row) reuses the existing `.mi` class already worn by its five siblings; the phase touches no CSS file (`git diff --stat 778acf67..HEAD` lists none under `src/styles`, `src/wiki/wiki.css` or any `.css`), and the row's markup, order, label and destination are all asserted mechanically. There is no behaviour whose correctness grep cannot see: the link's destination is proven by the route suite and the 404/304 semantics by mutation.

### Gaps Summary

The phase delivers its three success criteria. The wiki is reachable from the product and the repository through a native anchor rendered by the real popover module (mutation-proven), the `/wiki/*` route now has HTTP-level coverage that found and fixed a real defect (unknown slugs answered `200`; they now answer `404`), the full suite is green at `3117 / 3085 / 0 fail / 32 skipped` with the +12 delta fully accounted for, and the SSO ruling is audited with re-runnable evidence, honestly corrected where the phase context was wrong about `docs/DEPLOY.md`, and fenced by probes with a live negative control.

**No open gaps.** The single gap from the initial verification — `CHANGELOG.md:12` reporting **24 plans** for a milestone that has **27** (12 + 6 + 6 + 3, phase 137's own three plans omitted from the sum) — is **closed by commit `69353187`** ("docs(137): correct the milestone plan count (27, not 24)").

Closure evidence, gathered independently of the SUMMARY:

- `git show 69353187 --stat --oneline` → `CHANGELOG.md | 2 +-` / `1 file changed, 1 insertion(+), 1 deletion(-)`. The change is confined to the one number; no other file and no other token on the line moved.
- `git show 69353187 -- CHANGELOG.md` → the sole hunk is `4 phases (134–137), 24 plans` → `4 phases (134–137), 27 plans`. `128 commits`, `252 files +27595/−293` and the `d52342cf..HEAD` parenthetical are byte-identical before and after.
- Recount from the tree: `ls .planning/phases/13{4,5,6,7}*/*-PLAN.md | wc -l` → **27** (134: 12, 135: 6, 136: 6, 137: 3), matching the corrected figure.
- No regression from the edit: `node --test test/release-identity.test.mjs` → `tests 1 / pass 1 / fail 0`; `npx prettier --check CHANGELOG.md` → `All matched files use Prettier code style!`.

It was a one-token correction, not a structural problem: every other figure on that line reproduces exactly against the tree state before the record commit (`252 files +27595/−293`, `128 commits`), and the 404 paragraph and the SSO paragraph are both accurate.

**Minor, non-blocking:** the parenthetical `d52342cf..HEAD` is a moving range — it resolves to 130 commits today because the record commit and the summaries commit landed after the count was taken. If the intent is a reader-reproducible figure, the boundary should be stated as the pre-record revision. This matches the house pattern in `[3.16.0]` and does not by itself change the verdict.

---

## Re-verification (2026-12-02T07:14:12Z)

Gap-closure round after commit `69353187`. The single gap from the initial verification (CHANGELOG plan count) is closed; the fix was re-checked from the commit diff and from a fresh count of the repository rather than from the SUMMARY. No regression was introduced: `test/release-identity.test.mjs` is 1/1 green and `CHANGELOG.md` still passes Prettier. All 20 truths now verify, so the status moves `gaps_found` → **`passed`** at 20/20.

---

_Verified: 2026-12-02T07:14:12Z_
_Verifier: the agent (gsd-verifier)_
