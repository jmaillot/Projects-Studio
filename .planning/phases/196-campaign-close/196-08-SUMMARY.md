---
phase: 196-campaign-close
plan: 08
subsystem: ci-guard-and-review-ledger
tags: [gap-closure, code-review, red-first, supply-chain-pinning, disposition]
requires:
  - 196-REVIEW.md (WR-04, open: 1 / total: 6)
  - 196-07 (v3.31.1 shipped; tags immutable)
provides:
  - WR-04 fixed red-first — USES_LINE / USES_SPLIT / BLOCK_HEADER accept whitespace-before-colon and quoted `uses` keys; spaced/quoted `run` block-scalar headers recognized
  - flow-mapping limitation documented in the guard suite header + audit residual row (deferred)
  - 196-REVIEW-DISPOSITION.md closed (open: 0 / total: 6, six fixed rows, commit-backed)
affects:
  - 196-09 (v3.31.2 patch release owns the version bump, CHANGELOG edit and tag)
tech-stack:
  added: []
  patterns: [red-first fixture cells, (?:^|\s) quoted-key regex anchoring, documented-not-enforced limitation doctrine]
key-files:
  created: []
  modified:
    - test/ci-action-pinning.test.mjs
    - .planning/v3.31-MILESTONE-AUDIT.md
    - .planning/phases/196-campaign-close/196-REVIEW-DISPOSITION.md
key-decisions:
  - BLOCK_HEADER anchored `(?:^|\s)` not the reviewer's `\b` — `\b` before a quoted key preceded by whitespace fails on `  - "run": |`; the `(?:^|\s)` form matches every review case
  - flow-style `{ uses: ... }` mappings kept out of scanner scope — documented not enforced (suite header + audit residual row, per 196-REVIEW WR-04 guidance)
  - disposition closed by hand (no disposition-gate tool run — it overwrites Source cells); WR-04 SHA cited bare (`commit 9aa3d2ed`) so the plan's `commit [0-9a-f]{7,40}` token grep resolves it
requirements-completed: [CLOSE-01]
status: complete
duration: 3 min
completed: 2026-12-19
commits: 3
plan_head_before: d1ec330d9d22a1c03774b2defba5d005db2a49b1
plan_head_after: c1926959
actuals:
  tokens: 2754 # chars/4 over the realized diff (56 ins / 6 del across 3 files)
  tasks: 2
  commits: 3
coverage:
  - deliverable: WR-04 uses-key spellings reported (spaced/quoted keys, inline + split)
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs#CI-02 red-first (196 WR-04 cells)", status: pass }]
    human_judgment: false
  - deliverable: spaced/quoted run block-scalar headers recognized, shell uses text skipped
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs#CI-02 red-first (196 WR-04 header cells)", status: pass }]
    human_judgment: false
  - deliverable: guard invariants preserved (26/19/3/4 counts, EXPECTED_SHAS 8 actions / 10 SHAs, discrimination + SC4)
    verification: [{ kind: tests, ref: "test/ci-action-pinning.test.mjs (all 4 tests)", status: pass }]
    human_judgment: false
  - deliverable: flow-mapping limitation documented (suite header + audit residual row)
    verification: [{ kind: command, ref: "grep flow-style test/ci-action-pinning.test.mjs && grep '| 196 review | WR-04 follow-up |' .planning/v3.31-MILESTONE-AUDIT.md", status: pass }]
    human_judgment: false
  - deliverable: disposition ledger terminal at open: 0 / total: 6 with resolving commit SHA
    verification: [{ kind: command, ref: "grep open:/total:/disposition: + git cat-file -t 9aa3d2ed", status: pass }]
    human_judgment: false
---

# Phase 196 Plan 08: WR-04 Uses-Key Spellings + Disposition Close Summary

**One-liner:** 196-REVIEW WR-04 fixed red-first — the pin guard now reports `uses :` / `"uses":` / `'uses':` YAML spellings (inline and fail-closed split) and recognizes spaced/quoted `run` block-scalar headers via USES_LINE / USES_SPLIT / BLOCK_HEADER with the `(?:^|\s)` anchor — with the flow-mapping `{ uses: ... }` limitation documented in the suite header and the audit residual ledger, and `196-REVIEW-DISPOSITION.md` hand-closed to `open: 0 / total: 6`.

**Duration:** 3 min (21:10Z → 21:14Z) · **Tasks:** 2/2 · **Commits:** 3 · **Files:** 3

## What Was Done

| Task | Work | Commits | Evidence |
|------|------|---------|----------|
| 1 (tracer) | WR-04 red-first fixtures + scanner regex widening | `18517b3c` (test), `9aa3d2ed` (fix) | five `196 WR-04` cells observed RED (probe + suite), then USES_LINE / USES_SPLIT / BLOCK_HEADER wired in; suite 4/4 GREEN, eslint + prettier clean |
| 2 | flow-mapping caveat + audit residual row + disposition close | `c1926959` | suite-header bullet beside the cross-major SHA-comment caveat; audit Residual / Follow-up Ledger `WR-04 follow-up` (deferred); disposition ledger `open: 0 / total: 6`, WR-04 fixed citing commit 9aa3d2ed |

## Verbatim RED Observations

**Probe against the pre-fix scanner (verbatim HEAD code, before any edit):**

```
spaced uses key | scan: [] | violations: []
double-quoted uses key | scan: [] | violations: []
single-quoted uses key | scan: [] | violations: []
spaced run header | scan: [{"file":"<fixture>","lineNo":3,"raw":"actions/checkout@v7"}] | violations: ["<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)"]
quoted run header | scan: [{"file":"<fixture>","lineNo":3,"raw":"actions/checkout@v7"}] | violations: ["<fixture>:3: actions/checkout must use a 40-hex commit SHA (found @v7)"]
```

(the three uses-key spellings bypass the guard entirely — 0 hits, no violations; both spaced/quoted headers produce false-positive violations)

**Suite RED after adding the fixture cells (`node --test test/ci-action-pinning.test.mjs`, pre-fix scanner):**

```
✖ CI-02 red-first: the pin guard rejects mutable, short, and uncommented refs and accepts pinned refs (2.378839ms)
  AssertionError [ERR_ASSERTION]: 196 WR-04: a uses key with whitespace before the colon is reported

  0 !== 1
```

**GREEN:** `node --test test/ci-action-pinning.test.mjs` → 4 tests / 4 pass / 0 fail; `npx eslint` clean; `npx prettier --check` clean.

## Exact Scanner Edits

Three local consts above `scanUsesLines`, replacing the inline regexes at the old lines 79 / 83 / 91:

- `USES_LINE = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*(.+?)\s*$/` — optional whitespace before the colon, optional single/double-quoted key.
- `USES_SPLIT = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*$/` — same spellings for the fail-closed split shape (still pushes `{ file, lineNo, raw: '' }`; following-line scalar never read).
- `BLOCK_HEADER = /(?:^|\s)(?:"run"|'run'|run|"script"|'script'|script)\s*:\s*[|>](?:[1-9][-+]?|[-+][1-9]?)?\s*(?:#.*)?$/` — quoted/bare key, optional pre-colon whitespace, full indicator set, trailing comment. Uses `(?:^|\s)` rather than the reviewer's `\b` prefix: `\b` before a quoted key preceded by whitespace fails on `  - "run": |`; the `(?:^|\s)` form matches every review case.

Early-return order unchanged (block-scalar termination → comment skip → header → inline `uses:` → split fail-closed); `m[1]` capture unchanged. Suite header gained the flow-style caveat beside the cross-major SHA-comment caveat.

## Audit Residual Row

`.planning/v3.31-MILESTONE-AUDIT.md` Residual / Follow-up Ledger gained one row after `| 196 review | IN-02 |`: `| 196 review | WR-04 follow-up | Pin-guard scanner does not scan YAML flow-mapping uses ({ uses: actions/... }) | deferred | Documented not-enforced limitation in the test/ci-action-pinning.test.mjs suite header beside the cross-major SHA-comment caveat (per 196-REVIEW WR-04 guidance); the pinned workflows use block-style mappings only; a future hardening phase could extend the scanner to flow mappings |`. The v3.31.0 / v3.31.1 sections and the Disposition Ledger were not touched.

## Disposition Ledger Final State

`196-REVIEW-DISPOSITION.md`: frontmatter `open: 0 / total: 6`, all six `disposition: fixed`; table row WR-04 `fixed` citing `Plan 196-08 Task 1, commit 9aa3d2ed` plus the observed RED evidence; prior five rows and all titles byte-identical (diff-verified: only the WR-04 row changed); every cited `commit <sha>` resolves via `git cat-file -t` → `commit`. No disposition gate was re-run (Source cells preserved — hand-edited per the 196-05 precedent).

## Source Audit

- **GOAL:** ROADMAP SC4 — code-review findings dispositioned (0 open) for the incremental 196 review round; WR-04 was the only open finding.
- **REQ:** CLOSE-01 — completes the incremental-review disposition clause; the requirement row was already ticked at the v3.31 close.
- **RESEARCH:** 196-REVIEW WR-04 fix guidance (suggested regexes + flow-mapping documentation note) and the 196-05 red-first fixture/commit precedent.
- **CONTEXT:** No 196-CONTEXT.md (spec-less gap-closure plan); anchored on the verified line anchors in the plan context block.
- **GAP:** The single open row of the 196-REVIEW-DISPOSITION increment (`open: 1 / total: 6`) is now closed; the residual flow-mapping edge is recorded as a deferred follow-up, not an open finding.

## Invariants Preserved (prohibition compliance)

- Guard counts pinned: 26 total / 19 ci.yml / 3 d89-proof.yml / 4 pages.yml; `EXPECTED_SHAS` 8 actions / 10 SHAs (grep-gated per the plan `<verify>`); hidden block-scalar/comment discrimination cell and SC4 preservation test all green; fail-closed split shape preserved.
- No version bump, no CHANGELOG edit, no tag (`v3.31.2` absent), no push, no dependency change (`git diff d1ec330d..HEAD -- .planning/milestones/ CHANGELOG.md package.json package-lock.json` is empty); nothing under `.planning/milestones/` or `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` touched.
- No claim of unobserved evidence: RED recorded verbatim (probe + suite), fix SHA `9aa3d2ed` real and resolving.

## Deviations from Plan

1. **[Style fix, plan-conformant] WR-04 Source cell SHA cited bare (`commit 9aa3d2ed`)** — **Found during:** Task 2 verify. **Issue:** the first write used the prior rows' backticked style (`commit \`9aa3d2ed\``), which the plan's own token check (`grep -oE 'commit [0-9a-f]{7,40}'`) cannot match; the plan's Source template specifies the bare form. **Fix:** removed the backticks and amended the docs commit (`2922dea9` → `c1926959`). **Verification:** token grep resolves and `git cat-file -t 9aa3d2ed` = `commit`. **Files modified:** 196-REVIEW-DISPOSITION.md.
2. **[Rule 3] One prettier --write pass after the Task 1 fix commit** — the hand-written BLOCK_HEADER const wrapped differently than prettier expects; `npx prettier --write test/ci-action-pinning.test.mjs` ran before the fix commit (formatting only, included in `9aa3d2ed`).

**Total deviations:** 2 auto-fixed (1 style conformance, 1 formatting). **Impact:** none on behavior or evidence integrity.

## Authentication Gates

None.

## Known Stubs

None — no placeholder/TODO/stub patterns introduced; the scanner change is fully wired with test cells, and the flow-mapping out-of-scope edge is a documented limitation (suite header + audit residual row), not a stub.

## Post-plan advisory follow-up (orchestrator)

Plan-checker advisory 1 (196-08 Task 1): no fixture exercised the widened `USES_SPLIT` with a hardened key spelling (the existing split fixture used bare `uses:` and passed pre-fix). Added split-form fixtures in `test/ci-action-pinning.test.mjs` — `- "uses":`, `- 'uses':`, `- uses :` with the value on the next line — asserting one hit with an empty raw ref and a `must use a 40-hex commit SHA` violation. RED observed against the pre-fix `USES_SPLIT` shape (`196 WR-04: a split double-quoted uses key fails closed` — 4 tests / 3 pass / 1 fail), GREEN 4/4 after restoring the widened regex; eslint + prettier clean. Committed with this note (`test(196-08): add split-form red-first fixtures for hardened uses-key spellings`).

## Self-Check: PASSED

- Files on disk: `test/ci-action-pinning.test.mjs` (WR-04 cells + USES_LINE/USES_SPLIT/BLOCK_HEADER + flow-style caveat) ✓, `.planning/v3.31-MILESTONE-AUDIT.md` (WR-04 follow-up row) ✓, `196-REVIEW-DISPOSITION.md` (open: 0 / total: 6) ✓.
- Commits resolve: `18517b3c`, `9aa3d2ed`, `c1926959` ✓ (3 commits from plan base `d1ec330d`) + orchestrator follow-up fixture commit.
- Guard suite: 4 tests / 4 pass / 0 fail ✓; eslint + prettier clean ✓.
