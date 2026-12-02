---
phase: 135-wiki-site-at-wiki
plan: 05
subsystem: wiki
tags: [wiki, i18n, language-switcher, glossary-fidelity, zero-deps]
requires: [src/core/wiki-site.js (135-01), server.js /wiki branch (135-02), docs/i18n-fr-glossary.md, docs/wiki corpus (134)]
provides: [switcherTarget helper, test/wiki-i18n.test.mjs (13 tests: unit + corpus-wide bilingual fidelity)]
affects: [phase 136 assets, phase 137 sidebar/README integration]
tech-stack:
  added: []
  patterns: [slug-keyed switcher-target derivation, disabled-not-redirect locked behavior, mechanical cross-language label-leak corpus scan]
key-files:
  created:
    - test/wiki-i18n.test.mjs
  modified:
    - src/core/wiki-site.js
decisions:
  - switcherTarget exported from wiki-site.js (pure helper) mirroring the exact inline logic server.js already uses at its renderPage call site — server.js deliberately untouched (constraint)
  - disabled switcher = <span> with aria-disabled="true" + --disabled class; a null target NEVER renders a link or a redirect (locked behavior, unit-tested + corpus smoke-tested)
  - FR chrome dict pinned verbatim to docs/i18n-fr-glossary.md (Guide utilisateur / Guide développeur; U+2019 apostrophes enforced by test)
metrics:
  duration: ~25 min
  completed: 2026-12-01
status: complete
plan_head_before: c1ef652f
plan_head_after: 1d0d59ee
commits: 2
actuals:
  tokens: 2700   # chars/4 over the realized diff (10,748 chars)
  tasks: 2
  commits: 2
estimate:
  tokens: 50000
  tasks: 2
---

# Phase 135 Plan 05: Bilingual Chrome Fidelity + Language Switcher Summary

**Same-slug EN⇄FR switcher with the locked disabled-not-redirect behavior, plus a mechanical corpus-wide proof that all 62 wiki pages render chrome-pure in their language with glossary-exact FR labels — zero new dependencies.**

## What Was Built

- **`switcherTarget(slug, fromLang, pagesOtherLang)`** (src/core/wiki-site.js) — pure helper returning `/wiki/{other}/{slug}` when the twin slug exists in the other language's slug-keyed page map, `null` when missing (tolerates null/undefined maps). This is the canonical form of the exact logic server.js's renderPage call site already performs; server.js was NOT touched (plan constraint — the live wiring behavior was already correct from plan 02).
- **test/wiki-i18n.test.mjs** (new, 13 tests):
  - Unit (Task 1, TDD RED→GREEN): switcherTarget happy path (both directions, corpus-shaped maps) + null-when-missing (the locked behavior); renderPage emits a live `<a class="wiki-lang-switch" href="/wiki/{other}/{slug}" hreflang>` when the target exists vs `<span class="wiki-lang-switch wiki-lang-switch--disabled" aria-disabled="true">` when missing (asserted no link ever renders); switcher direction (EN page offers "Français", FR page offers "English"); FR chrome dict pinned to the glossary verbatim (Guide utilisateur / Guide développeur / Accueil / Précédent / Suivant / Rechercher dans le wiki / Fil d’Ariane / Navigation du wiki / Projects Studio) with a U+2019-no-U+0027 sweep; EN dict unchanged; "Projects Studio" naming + no "gr8r" in rendered output.
  - Corpus (Task 2): renders all 31 FR + 31 EN pages through the real shell (renderDocument corpus load, buildNav nav) and asserts fully-language chrome with a mechanical leak scan — 9 EN label strings forbidden on FR pages, 9 FR strings forbidden on EN pages — plus `<html lang>`/`data-lang`, verbatim glossary section headers on every FR page, and every page's switcher href pointing at its twin slug. Unpaired-slug disabled-path smoke test included. The 1:1 pairing makes a disabled state rare, so the disabled path is exercised via a synthetic unpaired slug, unit- and corpus-tested.

## Verification

- `node --test test/wiki-i18n.test.mjs` — 13/13 pass (RED first: switcherTarget missing at RED, 13 green after implementation)
- `node --test test/wiki-i18n.test.mjs test/wiki-site.test.mjs test/wiki-structure.test.mjs` — **43/43 pass** (wiki-structure pairing fence stays green)
- `npm test` — **3030 tests, 0 failures** (3017 baseline + 13 new; 32 skips are pre-existing environment-conditional skips). Known flakes (backup-scheduler, restore-overwrite) run 37/37 green in isolation — recorded, not chased.
- Mechanical fidelity: FR page HTML contains "Guide utilisateur"/"Guide développeur" and zero of the 9 EN strings; EN page the reverse (corpus tests assert this per page).
- `git grep gr8r src/core/wiki-site.js test/wiki-i18n.test.mjs` — comment/regex-text mentions only; never in rendered output (test-enforced).

## Deviations from Plan

**1. [Process] Task 1 commit initially included Task 2's corpus tests; re-split into two atomic commits**
- **Issue:** the first commit (later discarded via `git reset` before any further work) landed unit + corpus tests together, breaking per-task atomicity.
- **Fix:** reset (no further commits had landed), truncated the file to the 8 Task-1 unit tests, committed Task 1 (`3ed72ac6`), then restored the corpus block and committed Task 2 (`1d0d59ee`). Net history is per-task atomic; final file content identical to the plan's intent.
- **Commits:** 3ed72ac6, 1d0d59ee

## Known Stubs

None. The switcher is fully wired: server.js's renderPage call site (plan 02) already passed `langSwitchTarget: otherPages[resolved.slug] ? resolved.slug : null` — this plan pinned that behavior behind an exported, tested helper and the corpus proof.

## Threat Model Check

- **T-135-07 (switcher same-slug mapping):** mitigated — switcherTarget unit-tested against both directions + corpus-shaped maps; missing slug renders disabled (never a link/redirect, asserted negatively); pairing fence in wiki-structure.test.mjs green.
- **T-135-SC (no installs):** zero new npm dependencies — package.json untouched.

## Self-Check: PASSED

- FOUND: src/core/wiki-site.js (switcherTarget + switcher markup), test/wiki-i18n.test.mjs
- FOUND: 3ed72ac6, 1d0d59ee
- npm test: 3030 total / 0 fail; 43/43 across the three wiki suites
