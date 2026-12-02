---
phase: "137"
slug: "integration-quality"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 137 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 built-in `node:test` (no config file) |
| **Config file** | none — the runner is `node --test` with `test/*.test.mjs` |
| **Quick run command** | `node --test test/wiki-route.test.mjs test/wiki-phase-gate.test.mjs test/release-identity.test.mjs` |
| **Full suite command** | `npm test` (`node --test --test-concurrency=2 test/*.test.mjs`) — orchestrator-owned |
| **Estimated runtime** | quick run ~1.1 s; eleven-suite wiki run ~0.9 s; full suite ~288 s |

---

## Sampling Rate

- **After every task commit:** Run the quick run command (34 tests, one server boot).
- **After every plan wave:** Run the eleven-suite wiki run plus the catalogue/i18n contracts.
- **Before `/gsd-verify-work`:** Full suite must be green at 0 failures.
- **Max feedback latency:** ~25 s (the catalogue/i18n six-suite run is the slowest targeted batch).

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 137-01-01 | 01 | 1 | WIKI-13 | T-137-01 / T-137-02 | Help popover renders a real `/wiki/` anchor, first item, label from the catalogue | unit (real module graph) | `node --test test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 137-01-02 | 01 | 1 | WIKI-13 | T-137-03 | README Documentation section names `/wiki/` and links `docs/wiki/` | unit (section-scoped) | `node --test test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 137-01-03 | 01 | 1 | WIKI-13 | T-137-SC | Catalogue parity + i18n scan + 185-icon baseline unchanged | unit | `node --test test/catalogue.test.mjs test/build-locales.test.mjs test/i18n-*.test.mjs` | ✅ | ✅ green (146/146) |
| 137-02-01 | 02 | 1 | WIKI-14 | T-137-05 | Auth gate: 302 pathname-only `next`, 401 `signInRequired` | integration (real HTTP) | `node --test test/wiki-route.test.mjs` | ✅ | ✅ green |
| 137-02-02 | 02 | 1 | WIKI-14 | T-137-04 / T-137-06 / T-137-07 / T-137-12 | Redirects, 200/404, ETag/304, index, assets + containment, 405/HEAD | integration (real HTTP) | `node --test test/wiki-route.test.mjs` | ✅ | ✅ green (10/10) |
| 137-02-03 | 02 | 1 | WIKI-14 | T-137-SC | Additive only: every existing wiki suite unchanged and green | integration | eleven-suite wiki run | ✅ | ✅ green (145/145) |
| 137-03-01 | 03 | 2 | WIKI-15 | T-137-08 / T-137-10 / T-137-11 | SSO disclosure stated EN+FR; no page advertises the mode; probes proven alive | unit (corpus scan + negative control) | `node --test test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 137-03-02 | 03 | 2 | WIKI-15 | T-137-09 | Four version surfaces agree at 3.17.0 | value | `node --test test/release-identity.test.mjs` | ✅ | ✅ green (1/1) |
| 137-03-03 | 03 | 2 | WIKI-15 | T-137-11 | DEVELOPMENT documents the wiki contract; record content accurate | unit (this audit, `test/wiki-validation-137.test.mjs`) | `node --test test/wiki-validation-137.test.mjs` | ✅ | ✅ green (6/6) |
| 137-03-04 | 03 | 2 | WIKI-14 | — | Full suite at 0 failures, delta explained | aggregate | `npm test` | ✅ | ⚠️ delegated to orchestrator (see below) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/wiki-route.test.mjs` — real-HTTP route contract (shipped by 137-02)
- [x] `test/wiki-phase-gate.test.mjs` — render-level fences + SSO fences (shipped by 135-06 / 137-01 / 137-03)
- [x] `test/wiki-validation-137.test.mjs` — **added by this audit**: WIKI-13 reachability (trigger → dispatcher → popover state → drawer → live HTTP) and the mechanical WIKI-15 record checks
- [x] `test/helpers/server.mjs` — `startServer` + `login`, existing

*Existing infrastructure covered everything except the two gaps filled below.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Aggregate suite total `3117 / 3085 / 0 / 32` (now `3123` with this audit's 6 tests) | WIKI-14 | The audit is forbidden from running the full suite; the orchestrator owns the sweep | `npm test 2>&1 \| tail -20` → `ℹ fail 0`; totals must be 3123 tests / 3091 pass / 0 fail / 32 skipped |
| Visual appearance of the Help-menu row | WIKI-13 | No new CSS; the row reuses `.mi` | Open Help & Resources in a browser; "Wiki" is the first row, same styling as its siblings |

*No behaviour in WIKI-13/14/15 is otherwise left to human judgment — the record checks that were human in `137-VERIFICATION.md` are now mechanical.*

---

## Nyquist Gap Findings

### Per-requirement classification

| Requirement | Gap derived by the audit | Resolution | Evidence |
|-------------|--------------------------|------------|----------|
| **WIKI-13** | The shipped fence proves only that `popHtml({type:'help'})` *returns a string* containing the anchor, plus a source grep for the layout trigger. Nothing drove the trigger's `data-*` through the click dispatcher into the popover state and the drawer, and nothing resolved the rendered href over HTTP. | **FILLED** | `test/wiki-validation-137.test.mjs`: trigger dataset (from the real `renderSidebar()`) → `A[dataset.a]` → `S.ui.pop.type === 'help'` → `renderLayer()` contains `<a class="mi" href="/wiki/">` before `data-a="shortcuts"`; then the extracted href is fetched from a live server → 302 `/wiki/en/` → 200 `<article class="wiki-content">` |
| **WIKI-13** | The README fence asserts the string `](docs/wiki/)` but never checks the target exists. | **FILLED** | Same file: resolves the link, asserts `docs/wiki/` is a directory with EN and FR pages |
| **WIKI-14** | "Suite stays green, delta accounted for exactly" was asserted only by the executor's own `npm test`. | **FILLED (caveat)** | Delta reconciles from the tree: `git diff --stat 778acf67..HEAD -- test/` touches only `wiki-phase-gate` (+2 tests), `wiki-route` (+10) and `release-identity` (version pin only) → 3105 + 12 = 3117. Baseline provenance: commit `4cb1fa1c` records `npm test 3105/3073/0/32`; `STATE.md`'s 3098/3066 predates that commit, which added exactly 7 tests. The aggregate figure itself is not re-run here by rule. |
| **WIKI-15** | "CHANGELOG.md and project docs updated" was human judgment: `release-identity` pins only the CHANGELOG's first heading, and the DEVELOPMENT section was read by hand. | **FILLED** | `test/wiki-validation-137.test.mjs`: `[3.17.0]` section content (phase span, 27 plans, all four phase bullets, `WIKI-01..16`, Full-detail line), every relative link target resolves on disk, `[Unreleased]` is empty, the DEVELOPMENT section sits between `## Tests` and `## Continuous integration`, names the corpus paths/front-matter/commands, and `npm run wiki:screenshots` exists in `package.json` |
| **WIKI-15** | "Disclosure stays in DEPLOY.md + boot log only" had no mechanical carrier check; the audit's probe families and the fence's probe list were compared by eye. | **FILLED** | Same file: DEPLOY.md states "exactly one of three mutually exclusive modes" and names `pkce`/`secret`/`cert`; `oidc.js:406` emits `oidc: mode=${config.mode}`; the three probe names appear in both `137-SSO-AUDIT.md` and `test/wiki-phase-gate.test.mjs` |

**Escalations: none.** No implementation defect was found; no assertion was weakened.

### Coverage-ref audit (summaries vs. reality)

| Summary ref | Holds? | Note |
|-------------|--------|------|
| `test/wiki-phase-gate.test.mjs#FENCE: the Help popover renders a real wiki link (WIKI-13)` | ✅ | Exact title, line 441 |
| `test/wiki-phase-gate.test.mjs#FENCE: README.md links the wiki from its Documentation section` | ✅ | Exact title, line 518 |
| `test/wiki-phase-gate.test.mjs#FENCE: the SSO pages state the disclosure rule (EN + FR)` | ✅ | Exact title, line 544 |
| `test/wiki-phase-gate.test.mjs#FENCE: no wiki page advertises the SSO mode in the UI` | ✅ | Exact title, line 574 |
| `test/wiki-route.test.mjs#unknown slug and unsupported language answer a real 404 with the styled page in place` | ✅ | Exact title, line 122 |
| `test/wiki-route.test.mjs#auth gate: signed-out document navigation / fetch-style` (137-02 D2) | ⚠️ imprecise | No test has that title; the behaviour is covered by two tests (`…302s to /login with a pathname-only next`, `…fetch-style requests answer 401 JSON signInRequired…`). Coverage real, ref a paraphrase. |
| `test/wiki-route.test.mjs (8 remaining cells)` (137-02 D3) | ⚠️ imprecise | The suite has 10 tests; excluding the 2 gate tests, the page cell and the 404 cell, **6** remain (language negotiation, revalidation, index, assets, chrome, methods). The count is wrong; the coverage is not. |
| `six-suite run — 144/144` (137-01 D3) | ✅ time-relative | Now 146/146: the same six files, +2 SSO fences added by 137-03 after the measurement. |
| `eleven-suite wiki run — 143/143` (137-02 D3) | ✅ time-relative | Now 145/145: +2 SSO fences. |
| `npm test — 3117/3085/0/32` (137-03 D3) | ⚠️ not re-run | Component delta verified (10 + 2 = 12 over a 3105 baseline recorded in commit `4cb1fa1c`); aggregate is the orchestrator's sweep. With this audit's 6 tests the expected total is **3123 / 3091 / 0 / 32**. |
| `audit verdict table ≥18 pipe lines` | ✅ | Measured 20. |

### Mutation evidence for the new tests

All mutations were applied in a scratch `git archive` copy at `/tmp/opencode/gr8r-mut137` (HEAD + this test file), never in the working tree; each was restored and the baseline re-run green (6/6).

| # | Mutation | Result |
|---|----------|--------|
| M1 | remove the wiki anchor from `src/overlays/popovers.js` | 2 failures (chain + live resolution) |
| M2 | point the sidebar trigger at `data-pop="user"` | 1 failure (chain) |
| M3 | README link target → `docs/wiki-missing/` | 1 failure |
| M4 | CHANGELOG `27 plans` → `24 plans` | 1 failure |
| M5 | remove `.planning/REQUIREMENTS.md` (a CHANGELOG link target) | 1 failure |
| M6 | move the DEVELOPMENT wiki section after `## Continuous integration` | 1 failure |
| M7 | drop the mode from the boot log line in `oidc.js` | 1 failure |
| M8 | rename a probe family in `137-SSO-AUDIT.md` (drift from the fence) | 1 failure |

### Commands run

| Command | Result |
|---------|--------|
| `node --test test/wiki-validation-137.test.mjs` | tests 6 / pass 6 / fail 0 |
| `node --test test/wiki-route.test.mjs test/wiki-phase-gate.test.mjs test/release-identity.test.mjs` | tests 34 / pass 34 / fail 0 |
| `node --test test/wiki-phase-gate.test.mjs test/catalogue.test.mjs test/build-locales.test.mjs test/i18n-scan.test.mjs test/i18n-overlays.test.mjs test/i18n-core-features.test.mjs` | tests 146 / pass 146 / fail 0 |
| eleven-suite wiki run (route + figures + i18n + images + mobile-menu + phase-gate + screenshot-overlay + screenshots + search + site + structure) | tests 145 / pass 145 / fail 0 |
| four-surface check (`package.json`, lock root, lock `packages[""]`, CHANGELOG first heading) | all `3.17.0` |
| `grep -v '^#' 137-SSO-AUDIT.md \| grep -c "\|"` | 20 (floor 18) |
| `npx eslint test/wiki-validation-137.test.mjs` | exit 0 |
| `npx prettier --check test/wiki-validation-137.test.mjs` | clean |
| 8 mutations in `/tmp/opencode/gr8r-mut137` | 8/8 caught |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 25 s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-02 (Nyquist audit)
