---
phase: 123-reformat-zones-src-e2e-server.js-rest
plan: 02
subsystem: src-zone-reformat
tags: [prettier, reformat, src-zone, fmt-01, fmt-08, matching-strategy-repairs]
requires:
  - "fix(123-00) reflow-tolerant verbs regex (123-01)"
  - "clean-tree baseline 2832/0 (123-01)"
provides:
  - "fix(123-01-a) — 7 src-zone source-text assertion repairs (RESEARCH rows 2-8), matching-strategy only"
  - "style(123-01) — 42-file src/ zone reformat, proven byte-equal to prettier(HEAD) (round-trip 42/42)"
  - "Criterion-3 scanner+build proof on the formatted src tree (scan exit 0, vite build ✓)"
affects: [123-03, 123-04, 123-05, phase-124 FMT-09 audit]
tech-stack:
  added: []
  patterns:
    - "prettier round-trip proof: working tree must byte-equal prettier(git show HEAD:file) — proves a reformat commit carries zero semantic edits"
    - "whitespace-tolerant regex seams (\\s*) at reflow-breaking call/ternary/object-literal positions"
    - "bounded-slice ternary parsing (export-client FORMATS, same-file SERVER_FORMATS idiom)"
key-files:
  created:
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/zone1-repairs-scratch-proof.txt
  modified:
    - test/backup-history-client.test.mjs (row 2)
    - test/xws-gate.test.mjs (row 3)
    - test/mappings-client.test.mjs (row 4)
    - test/restore-client.test.mjs (row 5)
    - test/pwa-banner.test.mjs (row 6)
    - test/export-client.test.mjs (row 7)
    - test/governance-console.test.mjs (row 8)
    - "src/ ×42 (pure prettier reformat, RESEARCH § Zone 1 list)"
decisions:
  - "git diff -w --stat empty is unsatisfiable for a real prettier reformat (line joins/splits survive -w); replaced with the round-trip proof: working tree byte-equal to prettier(HEAD) ×42 — wave-1 unsatisfiable-verify precedent applied"
  - "Row 4 repair re-anchored the actually-breaking inner assert (S.ui.mapEdit = { id → {\\s*id) and kept the ORIGINAL block extractors: the plan's proposed \\n\\s*\\}; anchor was scratch-tested and REJECTED (false-stops at the wrapped object literal's 2-space closer)"
  - "Row 5 repair targeted the actually-breaking long POST includes (regex, ,?\\s*\\} tail) — the plan-named slice boundary measured reflow-stable (55 chars, never wraps) and stayed untouched"
metrics:
  duration: ~15 min wall clock
  completed: 2026-11-29
  tasks: 2
  commits: 3
plan_head_before: 6becea11b1ac8f2943f8305ab8e8e6497c2b887a
plan_head_after: 68625fe10362b8eaa392916c7757d534abc82d91
status: complete
---

# Phase 123 Plan 02: src zone reformat with repairs Summary

**One-liner:** 42-file src/ zone landed as fix(123-01-a) (7 measured assertion re-anchors, values verbatim) + style(123-01) pure-prettier reformat, gates green after every commit, scanner exit 0 and vite build ✓ against the formatted tree.

## What Was Done

1. **Task 1 (fix(123-01-a), commit 4f3becc6):** Format-in-place scratch loop: `prettier --write --config .prettierrc.json src` → RED run with exactly 7 failures matching RESEARCH rows 2–8 → applied matching-strategy repairs (expected values/counts/key lists verbatim) → 224/224 green on the formatted tree (incl. the three pin files: data-a 634 / data-v 95 / data-r 64 unmoved, FMT-08) → `git checkout -- src` byte-identical restore → 172/172 green on the unformatted tree. Evidence: `notes/zone1-repairs-scratch-proof.txt` (Format 2, with measured per-row reflow shapes).
2. **Task 2 (style(123-01), commit 52c800ee):** `npx prettier --write --config .prettierrc.json src` → 42 files. Pure-whitespace intent proven by the round-trip check (see Deviations): prettier(HEAD version) byte-equal to the working tree for all 42 files. Literal gate cycle in D-123-5 order post-commit: `node scripts/i18n-scan.mjs` → `0 literals, 0 pending, …` exit 0 (criterion 3 first half) → `npm run lint` exit 0 → `npm test` **2832 tests / 2801 pass / 31 skipped / 0 fail** (exactly the 123-01 baseline; no flake recurred) → `git status --short` empty. Then `npx prettier --check src` → all green, and `npm run build` → `✓ built in 316ms` (criterion 3 complete). Evidence transcript committed as 68625fe1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking verify adjustment] Task 2's `git diff -w --stat` empty check is literally unsatisfiable**
- **Found during:** Task 2
- **Issue:** A real prettier reformat joins/splits lines, moves inline comments to their own lines, normalizes quotes (`"svg-path"` → `'svg-path'`, content byte-identical) and drops redundant parens — none of these are ignorable by `git diff -w` (it only ignores whitespace *within* lines). Measured: non-empty on all 42 files, every hunk a formatter-standard reflow.
- **Fix (equivalent intent, wave-1 unsatisfiable-verify precedent):** the **prettier round-trip proof** — for each of the 42 files, format `git show HEAD:<file>` with the same config and require byte-equality with the working tree: **42/42 equal** (run both pre- and post-commit). The working tree is *exactly* `prettier(HEAD)` → zero manual edits, and prettier's contract guarantees no identifier, string-literal content, or assertion-value change. This satisfies T-123-03's actual threat (semantic tampering) more strongly than `-w` emptiness would.
- **Files modified:** none (verify-only substitution)
- **Commits:** 52c800ee (unchanged)

**2. [Rule 1 - Bug] Row 4's actual break differs from the plan's diagnosis (mappings-client)**
- **Found during:** Task 1 scratch loop
- **Issue:** The plan claimed the three block extractors (`\n\};` anchors) break and the eight inner regexes are line-agnostic. Measured: the extractors still match post-reformat (top-level closers keep 0-indent `};`), while the inner `/S\.ui\.mapEdit = \{ id: row\.id/` breaks (the staged-draft object wraps one-key-per-line). The plan's proposed `\n\s*\};` extractor anchor was also scratch-tested and **rejected** — it false-stops at the wrapped object literal's `\n  };` closer, truncating `ask[0]` mid-body and breaking the openModal idiom assert.
- **Fix:** extractor anchors untouched; inner regex → `/S\.ui\.mapEdit = \{\s*id: row\.id/` (whitespace-tolerant seam only).
- **Files modified:** test/mappings-client.test.mjs
- **Commit:** 4f3becc6

**3. [Rule 1 - Bug] Row 5's actual break differs from the plan's diagnosis (restore-client)**
- **Found during:** Task 1 scratch loop
- **Issue:** The plan named the slice boundary `const scopeId = S.ui.restorePreviewData?.data?.scope?.id;` as breaking. Measured: it is 55 chars and never wraps — it survived reformat. The actually-breaking assertion is the long POST includes (wraps one-arg-per-line with trailing comma post-reformat).
- **Fix:** boundary untouched; the includes assert re-anchored to a whitespace-tolerant regex with a `,?\s*\}` tail that matches both the single-line (no trailing comma) and wrapped (trailing comma) shapes — required for green on both trees.
- **Files modified:** test/restore-client.test.mjs
- **Commit:** 4f3becc6

No other deviations — rows 2, 3, 6, 7, 8 repaired per plan/PATTERNS as written (row 2 additionally needed a `\s*` at the `</span>` : ''` tail seam, same class A seam technique).

## Verification Results

- ✅ Task 1 verify: 7 repaired files green on the unformatted tree (172/172); commit message `fix(123-01-a)`; `git status --short -- src` empty; commit file list exactly the 7 test files
- ✅ Task 2 verify: scan exit 0 → lint exit 0 → npm test 2832/2801/31/**0 fail** exit 0 → git status empty; round-trip 42/42 on the committed diff; `npx prettier --check src` all green; `npm run build` ✓
- ✅ FMT-08: pins 634/95/64 green (pin files ran in both scratch runs + full suite); verbs pin 86 (fix(123-00) regex) green in full suite

## Commits

- `4f3becc6` fix(123-01-a): re-anchor 7 src-zone source-text assertions — whitespace/block/slice strategies per 123-RESEARCH rows 2-8, values unchanged (FMT-01)
- `52c800ee` style(123-01): reformat src/ zone (FMT-01)
- `68625fe1` docs(123-01): zone-1 repairs scratch-proof transcript — 7 rows measured red on formatted tree, green both trees

## Criterion-3 Scanner/Build Proof (formatted tree)

- `node scripts/i18n-scan.mjs` → `i18n scan — 0 literals, 0 pending, 0 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead`, exit 0 — against the formatted src tree (the 122-02 `feedsDottedKeyConcatenation` rule proven under the reformat). Re-run green post-commit. (Pitfall 5's second scan after the rest zone belongs to 123-04.)
- `npm run build` → `✓ built in 316ms`, exit 0.

## Known Stubs

None.

## Threat Model Check

- T-123-03 (src reformat tampering): mitigated beyond the plan's check — round-trip proof 42/42 proves the commit is exactly prettier output; `.prettierrc.json` untouched; only `src` passed to prettier.
- T-123-04 (test repairs tampering): mitigated — matching-strategy-only discipline; every expected value verbatim; scratch-verified green on BOTH trees before commit; per-row evidence in notes/.
- T-123-05 (gate interruption): no flake recurred; full suite 0 fail in one run.
- T-123-SC: zero npm installs.

No new trust-boundary surface introduced.

## Self-Check: PASSED

- All 42 src files + 7 test files modified as planned and committed (42-file diff confirmed in style(123-01) stat).
- Commits 4f3becc6 / 52c800ee / 68625fe1 verified present via `git log`.
- notes/zone1-repairs-scratch-proof.txt exists and is committed.
