---
phase: 196-campaign-close
plan: 05
subsystem: ci-guard-and-release-identity
tags: [gap-closure, code-review, red-first, supply-chain-pinning, release-identity]
requires:
  - 196-REVIEW.md (5 findings WR-01..WR-03, IN-01, IN-02)
  - 196-04 (v3.31.0 tag pushed, immutable)
provides:
  - closed 196-REVIEW-DISPOSITION.md (open: 0 / total: 5, all fixed, commit-backed)
  - fail-closed split-uses scanner + full block-scalar header recognition + single-scalar parseUsesRef
  - dynamic rel01Message() + EXPECTED_VERSION in test/release-identity.test.mjs
  - IN-02 archive-repoint obligation in .planning/v3.31-MILESTONE-AUDIT.md Residual / Follow-up Ledger
affects:
  - 196-06 / 196-07 (v3.31.1 patch release owns the version bump, CHANGELOG edit and tag)
tech-stack:
  added: []
  patterns: [red-first fixture cells, fail-closed scanner shape, single-scalar quote unwrap]
key-files:
  created: []
  modified:
    - test/ci-action-pinning.test.mjs
    - test/release-identity.test.mjs
    - .planning/v3.31-MILESTONE-AUDIT.md
    - .planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md
key-decisions:
  - WR-02 fixed fail-closed (empty raw ref → @(none) violation), never by reading the following-line scalar
  - WR-03 fixed by widening the header regex to the full indicator set + optional trailing comment, not by weakening the block-scalar skip
  - IN-01 fixed by a single-scalar unwrap predicate (first same-quote after position 0 is the final character); quotes stripped from rawRef only
  - WR-01 fixed with EXPECTED_VERSION + rel01Message(expected); release history moved to a comment, no version literal left in the message
  - IN-02 recorded as an archive-time repoint obligation in the residual ledger; CHANGELOG link deliberately unchanged (the archived path does not exist yet)
requirements-completed: [CLOSE-01]
status: complete
duration: 4 min
completed: 2026-12-19
commits: 4
plan_head_before: 14d088e5f96e50c7e1f3cf2ce9592b3c11b870d9
plan_head_after: caec3f29
actuals:
  tokens: 5200 # chars/4 over the realized diff (155 ins / 25 del across 4 files)
  tasks: 3
  commits: 4
coverage:
  - deliverable: WR-02 fail-closed split-uses scanner
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs#CI-02 red-first", status: pass }]
    human_judgment: false
  - deliverable: WR-03 block-scalar header comment/indicator recognition
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs#CI-02 red-first", status: pass }]
    human_judgment: false
  - deliverable: IN-01 single-scalar quote unwrap in parseUsesRef
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs#CI-02 red-first", status: pass }]
    human_judgment: false
  - deliverable: WR-01 dynamic REL-01 message with no stale version literal
    verification: [{ kind: tests, ref: "test/release-identity.test.mjs#REL-01: the manifest assertion message derives from the version under test", status: pass }]
    human_judgment: false
  - deliverable: IN-02 archive-repoint obligation recorded in the residual ledger
    verification: [{ kind: command, ref: "grep '| 196 review | IN-02 |' .planning/v3.31-MILESTONE-AUDIT.md", status: pass }]
    human_judgment: false
  - deliverable: 196-REVIEW-DISPOSITION.md closed to open: 0 with commit-backed Source cells
    verification: [{ kind: command, ref: "grep open:/total:/disposition: + git cat-file -t on every cited SHA", status: pass }]
    human_judgment: false
  - deliverable: Guard invariants preserved (26/19/3/4 counts, EXPECTED_SHAS 8 actions / 10 SHAs, discrimination + SC4 cells)
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs (all 4 tests)", status: pass }]
    human_judgment: false
---

# Phase 196 Plan 05: 196-REVIEW Gap Closure Summary

**One-liner:** All five 196-REVIEW findings (WR-01..WR-03, IN-01, IN-02) fixed red-first — fail-closed split-`uses:` scanner, full block-scalar header recognition, single-scalar `parseUsesRef` unwrap, dynamic REL-01 message, recorded archive-repoint obligation — and `196-REVIEW-DISPOSITION.md` closed to `open: 0 / total: 5` with commit-backed Source cells, closing the 196-VERIFICATION SC4 gap.

**Duration:** 4 min (18:31Z → 18:35Z) · **Tasks:** 3/3 · **Commits:** 4 · **Files:** 4

## What Was Done

| Task | Finding(s) | Commits | Evidence |
|------|-----------|---------|----------|
| 1 (tracer) | WR-02, WR-03, IN-01 | `1a70c4c2` (test), `2373b0b5` (fix) | fixture cells `196 WR-02` / `196 WR-03` / `196 IN-01` observed RED, then scanner/parser hardened; suite 4/4 GREEN, eslint + prettier clean |
| 2 | WR-01, IN-02 | `c63b9ecb` | dynamic-message cell observed RED (`ReferenceError: rel01Message is not defined`), then `EXPECTED_VERSION` + `rel01Message(expected)`; IN-02 residual row appended; suite 3/3 GREEN |
| 3 | disposition close | `caec3f29` | ledger `open: 0 / total: 5`, five `fixed` rows citing plan 196-05 + resolving commit SHAs + observed RED; every cited SHA resolves `git cat-file -t` → commit |

## Verbatim RED Observations

**Guard fixtures (node --test test/ci-action-pinning.test.mjs, pre-fix):**

```
✖ CI-02 red-first: the pin guard rejects mutable, short, and uncommented refs and accepts pinned refs
  AssertionError [ERR_ASSERTION]: 196 WR-02: a split multi-line uses scalar is reported (fail closed, exactly one hit)
  0 !== 1
```

(The runner aborts at the first failure; WR-03/IN-01 RED was probed directly against the pre-fix scanner/parser, verbatim:)

```
WR-03 `| # shell` violations: ["<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)"]
WR-03 `|2-` violations: ["<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)"]
WR-03 `|+2` violations: ["<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)"]
IN-01 parsed action: "actions/checkout" | parsed sha: "3d3c42e5aac5ba805825da76410c181273ba90b1'"
IN-01 violations: ["<fixture>:2: actions/checkout must use a 40-hex commit SHA (found @3d3c42e5...90b1')"]
RED CONFIRMED for 196 WR-03 and 196 IN-01 against the pre-fix scanner/parser
```

**Release-identity RED cell (helper-missing state reconstructed from HEAD + the new cell):**

```
✖ REL-01: the manifest assertion message derives from the version under test (no stale literal)
  ReferenceError: rel01Message is not defined
```

## Exact Scanner/Parser Edits

- `scanUsesLines` header regex → `/\b(run|script):\s*[|>](?:[1-9][-+]?|[-+][1-9]?)?\s*(?:#.*)?$/` (covers `|`, `>`, `|-`, `|+`, `|2-`, `|-2`, `|+2`, trailing `# comment`).
- Fail-closed split shape after the single-line match: `if (/^\s*(?:-\s+)?uses:\s*$/.test(line)) { hits.push({ file, lineNo, raw: '' }); return; }` — the following-line scalar is never read; `pinViolations` reports `found @(none)`.
- `parseUsesRef` unwraps the whole value only when it is a single quoted scalar (first same-quote after position 0 is the final character); splits on the LAST `#`; strips quotes from `rawRef` only. The fully-quoted accepted form (`'ref # v7.0.1'`) still works (existing cell green).
- Header comment documents the fail-closed split-shape behavior and header comment/indicator support.

## IN-02 Residual Row

`.planning/v3.31-MILESTONE-AUDIT.md` Residual / Follow-up Ledger gained: `| 196 review | IN-02 | v3.31.0 CHANGELOG audit link points at the .planning root, not the archive | fixed by 196-05 | Archive-time obligation recorded: repoint the [3.31.0] and [3.31.1] CHANGELOG Milestone audit links to .planning/milestones/v3.31-MILESTONE-AUDIT.md at v3.31 archive time ...`. The Disposition Ledger and Integrated Gate sections were not touched. CHANGELOG.md is unchanged (`git diff --quiet HEAD -- CHANGELOG.md` verified).

## Disposition Ledger Final State

`196-REVIEW-DISPOSITION.md`: frontmatter `open: 0 / total: 5`, all five `disposition: fixed`; every table row `fixed`; every Source cell cites `Plan 196-05` + `commit <sha>` (`2373b0b5` for WR-02/WR-03/IN-01, `c63b9ecb` for WR-01/IN-02) plus the observed RED evidence; all cited SHAs resolve as git commits. No disposition gate was re-run (Source cells preserved).

## Source Audit

- **GOAL:** ROADMAP SC4 second clause — code-review findings dispositioned (0 open). Closed by Task 3.
- **REQ:** CLOSE-01 — this plan completes the review-disposition clause; the requirement row was already ticked at the v3.31 close.
- **RESEARCH:** 196-RESEARCH/PATTERNS informed the red-first fixture style (195 WR-01a/WR-02/WR-03/IN-02 precedents reused for the 196 cells).
- **CONTEXT:** No 196-CONTEXT.md (spec-less gap-closure plan); anchored on 196-REVIEW fix guidance and the verified line anchors in the plan context block.
- **GAP:** The single 196-VERIFICATION gap (`gaps_found`, 28/29) — the disposition ledger at `open: 5` — is now closed.

## Invariants Preserved (prohibition compliance)

- Guard counts pinned: 26 total / 19 ci.yml / 3 d89-proof.yml / 4 pages.yml; `EXPECTED_SHAS` 8 actions / 10 SHAs; hidden block-scalar/comment discrimination cell and SC4 preservation test all green (grep-verified per the plan `<verify>`).
- No version bump, no CHANGELOG edit, no tag (`v3.31.1` absent), no dependency change, no `.planning/milestones/` or NEEDS-VALIDATION write (diff-verified empty).
- v3.31.0 tag untouched; code-bearing fixes ride the follow-up patch release owned by 196-06/196-07.

## Deviations from Plan

None — plan executed exactly as written. (The red-first order was honored: the REL-01 RED run was observed against a reconstructed helper-missing state built from HEAD + the new test cell, because the working-tree edit had applied both together; the RED output is verbatim and the helper did not exist in the observed state.)

## Authentication Gates

None.

## Known Stubs

None — no placeholder/TODO/stub patterns introduced; all scanner/parser changes are fully wired with test cells.

## Self-Check: PASSED

- Files on disk: `test/ci-action-pinning.test.mjs` ✓, `test/release-identity.test.mjs` ✓, `.planning/v3.31-MILESTONE-AUDIT.md` (IN-02 row) ✓, `196-REVIEW-DISPOSITION.md` (open: 0) ✓.
- Commits resolve: `1a70c4c2`, `2373b0b5`, `c63b9ecb`, `caec3f29` ✓ (4 commits from plan base `14d088e5`).
- Both touched suites: 7 tests / 7 pass / 0 fail ✓.
