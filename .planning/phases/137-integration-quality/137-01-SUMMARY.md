---
phase: 137-integration-quality
plan: 01
subsystem: wiki-discovery
tags: [popover, i18n-catalogue, readme, phase-gate, fence-replacement]

# Dependency graph
requires:
  - phase: 135-wiki-site-at-wiki
    provides: the /wiki/* route and the phase-135 scope fences in test/wiki-phase-gate.test.mjs
  - phase: 136-screenshot-pipeline
    provides: the shipped corpus and asset fence
provides:
  - Help & Resources popover entry — a real <a class="mi" href="/wiki/"> as the first item
  - popover.wiki catalogue key in all five locales
  - README Documentation bullet linking docs/wiki/ and naming /wiki/
  - Render-level fence replacing the phase-135 layout fence
  - Section-scoped README fence replacing the phase-135 negative fence
affects: [137-03 (milestone record), any future Help-menu work]

actuals:
  tokens: 3100
  tasks: 3
  commits: 1
  plan_head_before: 778acf67
  plan_head_after: 479004d8

tech-stack:
  added: []
  patterns:
    - "Real anchors for navigations out of the app — middle-click and open-in-new-tab work; data-a is for JS actions only"
    - "Fence replacement: a scope guard becomes a behavioural assertion, never a deletion"

key-files:
  created: []
  modified:
    - src/overlays/popovers.js
    - src/locales/en.json
    - src/locales/fr.json
    - src/locales/de.json
    - src/locales/es.json
    - src/locales/nl.json
    - README.md
    - test/wiki-phase-gate.test.mjs

key-decisions:
  - "The menu content lives in src/overlays/popovers.js, not src/shell/layout.js — layout.js only renders the trigger, and stays byte-untouched (D-01)"
  - "A real anchor, not a data-a action: navigation semantics come free and no JS handler can break them (D-02)"
  - "The label is a proper noun identical in every locale; catalogue parity is position-sensitive, so the key is inserted at the same offset in all five files (D-03)"
  - "The README links the repository directory, never a served /wiki/ URL — GitHub cannot render it (D-04)"

patterns-established:
  - "Popover rendering is testable in bare Node: register the virtual:icons loader, stub the browser globals, import render.js FIRST to resolve the popovers↔modals RECUR cycle, then popHtml()"

requirements-completed: [WIKI-13]

coverage:
  - id: D1
    description: "The Help & Resources popover offers exactly one wiki anchor, first in the menu, labelled from the catalogue, carrying no JS action"
    requirement: WIKI-13
    verification:
      - kind: unit
        ref: "test/wiki-phase-gate.test.mjs#FENCE: the Help popover renders a real wiki link (WIKI-13)"
        status: pass
      - kind: mutation
        ref: "removing the anchor from popovers.js → 1 failure (verified)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The README Documentation section names /wiki/, names docs/wiki/ and links it"
    requirement: WIKI-13
    verification:
      - kind: unit
        ref: "test/wiki-phase-gate.test.mjs#FENCE: README.md links the wiki from its Documentation section"
        status: pass
      - kind: mutation
        ref: "removing the bullet from README.md → 1 failure (verified)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Catalogue parity, i18n scan and the icon baseline stay green"
    verification:
      - kind: unit
        ref: "node --test test/wiki-phase-gate.test.mjs test/catalogue.test.mjs test/build-locales.test.mjs test/i18n-scan.test.mjs test/i18n-overlays.test.mjs test/i18n-core-features.test.mjs — 144/144"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-12-02
status: complete
---

# Phase 137 Plan 01: Wiki Discovery Links Summary

**The wiki is now reachable from the product: a native anchor in the Help & Resources popover and a Documentation bullet in the README — and the two phase-135 fences that forbade exactly that are replaced by behavioural assertions that fail when the links disappear.**

## Accomplishments

- `src/overlays/popovers.js` `case 'help'` opens with `<a class="mi" href="/wiki/">` using the `file-text` icon (already in the Lucide subset — the 185-icon baseline does not move).
- `popover.wiki: "Wiki"` added at the same position in all five catalogues, so the FR key-order mirror stays satisfied.
- README Documentation section gains one bullet naming `/wiki/` and linking [`docs/wiki/`](docs/wiki/).
- The layout fence (asserting layout.js contained zero wiki references) became a render-level test: the popover is rendered through the real client modules and must contain exactly one anchor, before the shortcuts entry, with no `data-a`.
- The README fence (asserting no `/wiki` link) became a section-scoped positive assertion; the slice runs to EOF because `## Documentation` is the last heading.

## Deviations

- None. The plan's import-priming warning held: entering the module graph at `popovers.js` throws `Cannot access 'RECUR' before initialization`; importing `render.js` first resolves it.

## Verification

- `node --test test/wiki-phase-gate.test.mjs` — 21/21.
- Six-suite catalogue/i18n run — 144/144.
- eslint: the 3 pre-existing `no-unused-vars` at `wiki-phase-gate` only; prettier clean on README and the five catalogues.
- Both fences mutation-tested: removing the anchor or the bullet each turns the suite red.
