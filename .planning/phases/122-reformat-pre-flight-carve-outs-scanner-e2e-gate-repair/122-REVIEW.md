---
phase: 122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair
reviewed: 2026-11-29T00:00:00Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - .prettierignore
  - scripts/gen-timezones.mjs
  - scripts/i18n-scan.mjs
  - src/lib/timezones.js
  - test/i18n-scan.test.mjs
  - e2e/await-access.spec.mjs
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
status: issues_found
---

# Phase 122: Code Review Report

**Reviewed:** 2026-11-29
**Depth:** standard
**Files Reviewed:** 6
**Status:** issues_found

## Summary

All six changed files were read in full and each review-focus question was verified against actual source, not the summaries. Core claims hold:

- **Scanner rule (focus 1):** `feedsDottedKeyConcatenation` (scripts/i18n-scan.mjs:1030-1041) guards both firing paths — the `DISPLAY_TABLE_CONST` check (line 979) and `isDisplayTableObject` (line 1007) — and fires only on an adjacent `'dotted.prefix.' + ident` token triple matching the const name. It is never blanket. The regression test genuinely pins the shape (const name `tName` matches `DISPLAY_TABLE_CONST`, so the DISPLAY_TABLE_CONST path — the empirically-verified firing path — is what the test exercises), and the negative control is genuine (`{ owner: 'Owner', admin: 'Admin' }[g]` stays reported; re-ran the suite: 44/44 green). No dead-key collection side effects: the rule is a pure boolean predicate over tokens; the allow-list (`test/fixtures/i18n-pending.json`) is untouched per SCN-03.
- **Generator marker-splice (focus 2):** fail-loud checks are real — missing marker exits 1 with re-add instructions (lines 70-77), empty/truncated tail exits 1 (79-82), marker not directly after `];` exits 1 (83-86), unlocatable list start exits 1 (87-91). Idempotent: `head` + `body.slice(HEADER.length)` + `handTail` is a fixed point (verified structurally; summary records a double-run byte-identical proof). Hand edits after the marker and before the list start survive; edits inside the generated list are overwritten by design.
- **E2E wrap (focus 3):** the key×catalogue loop executes *inside* `test(...)` (e2e/await-access.spec.mjs:46-62) — no module-top-level assertions remain. Key list is 9 entries and verified correct: `settings.operator.demoteNote` and `demoteConfirmBody` exist at src/locales/en.json:1494,1498 and in fr/nl/de/es at the same lines; the suite ran green in the recorded baseline.
- **.prettierignore (focus 5):** four entries with per-entry comments citing measured values that match `notes/measure-deltas.txt` exactly (sw.js 64, timezones.js 838, README 32, docs/ 269 across 5 files).
- **WR-01 precedent (focus 6):** no comment carries a stale code line ref; two measured-line phrasings are imprecise (IN-02 below).

No critical issues found. Two warnings (generator head-splice ergonomics; file-scoped rule matching) and three info items.

## Warnings

### WR-01: Generator can no longer bootstrap a missing artifact; HEADER constant is dead weight and silently frozen

**File:** `scripts/gen-timezones.mjs:17-21, 68, 97`
**Issue:** The marker-splice rewrite makes the generator hard-depend on the existing artifact: `fs.readFileSync(OUT)` at line 68 throws a raw `ENOENT` before any of the friendly fail-loud messages if `src/lib/timezones.js` is absent (fresh checkout of a subdirectory, deliberate deletion, rename). Additionally, `body` is built as `HEADER + …` (line 54) but then written as `body.slice(HEADER.length)` (line 97) — the generator's `HEADER` constant is computed and immediately discarded; the artifact's real header comes exclusively from the hand head, so any future edit to `HEADER` silently never propagates to the emitted file.
**Fix:** Fail loud and early for the bootstrap case, and make the dead-header situation explicit:

```js
if (!fs.existsSync(OUT)) {
  console.error(`refusing to write: ${path.relative(process.cwd(), OUT)} does not exist; the marker-splice generator can only repair an existing artifact (recreate it once with the generated HEADER + list + marker by hand, then re-run).`);
  process.exit(1);
}
```

and delete `HEADER` from `body` (build the list body directly), with a comment stating the artifact header is hand-owned.

### WR-02: `feedsDottedKeyConcatenation` matches file-wide, not scoped to the lookup's frame

**File:** `scripts/i18n-scan.mjs:1030-1041`
**Issue:** The predicate scans *all* tokens of the file for `'prefix.' + constName`; a single occurrence anywhere suppresses `ruleDisplayName` for that const name everywhere in the file, including a genuinely display-shaped immediately-indexed table under the same name in an unrelated scope. The new negative control only covers a single-statement file, so this failure mode is unpinned. The same adjacency-only matching also means paren-wrapped or template-literal concatenation forms (`'prefix.' + (tName)`, `` `prefix.${tName}` ``) are not recognized — the next reflow shape may re-trigger the misfire (accepted per D-122-1, but worth recording).
**Fix:** Acceptable as-is for this heuristic engine, but add a second negative control pinning the file-wide scope boundary, e.g. a file where a genuine display table named `xLabels` coexists with an unrelated `'a.b.' + xLabels` concat, and assert the intended verdict once decided. That locks today's behaviour against accidental widening/narrowing.

## Info

### IN-01: `test.expect` vs bare `expect` inconsistency in the new test body

**File:** `e2e/await-access.spec.mjs:59`
**Issue:** The new WSG-11 loop uses `test.expect(...)` while every other assertion in the same spec (and the imported `expect` binding at line 31) uses bare `expect`. Both work (Playwright attaches `expect` to `test`), but the mixed style inside one file is noise.
**Fix:** Use bare `expect(...)` for consistency with the rest of the spec.

### IN-02: `.prettierignore` measured-line phrasing conflates delta with line count

**File:** `.prettierignore:7, 9`
**Issue:** The comments say prettier "would rewrite 64 lines" / "reflow all 838 list lines", but `notes/measure-deltas.txt` measures `grep -c '^[<>]'` over a diff — i.e. 64 and 838 are removed+added *delta* lines (so ~419 changed list lines for timezones.js, not 838 list lines; the artifact's list is ~431 lines). The numbers match the evidence file, but the prose overstates what they count.
**Fix:** Reword to "would change 838 diff lines (removed+added)" or cite the per-side count; values stay traceable to measure-deltas.txt either way.

### IN-03: The same concatenation rationale is duplicated three times in the scanner

**File:** `scripts/i18n-scan.mjs:975-978, 1002-1006, 1024-1029`
**Issue:** The dotted-prefix-concatenation explanation appears as three near-identical comment blocks (call site, `isDisplayTableObject` guard, and the predicate itself). Each is locally accurate today; the risk is drift if the rule evolves and only one copy is updated.
**Fix:** Keep the full rationale at the predicate (1024-1029) and one-line pointers at the two call sites.

## Review-focus verdicts (direct answers)

| Focus question | Verdict |
| --- | --- |
| 1. Scanner exemption narrow? | Yes — guards both paths, evidence-gated, never blanket; regression pins the actual firing path (DISPLAY_TABLE_CONST); negative control genuine; no dead-key side effects; suite re-run green 44/44. File-wide matching = WR-02. |
| 2. gen-timezones fail-loud? | Yes for all four pre-emit checks (verified at lines 70-91); idempotent. But no-bootstrap ENOENT + dead HEADER = WR-01. |
| 3. E2E wrap inside test()? | Yes (lines 46-62); 9 keys verified present in all 5 catalogues (en.json:1494/1498 confirmed; others same lines). |
| 4. Regression test quality? | Pins the paren-stripped/compact shape with a DISPLAY_TABLE_CONST-matching const name; `assert.deepEqual(found, [])` with the pre-fix red count documented inline. Negative control is real and order-pinned. |
| 5. .prettierignore entries? | All four present with per-entry comments (D-122-10); values match measure-deltas.txt; prose imprecision only (IN-02). |
| 6. WR-01 precedent (stale line refs)? | No stale code line refs found in any new comment; IN-02 is a measured-value phrasing issue, not a line-ref staleness. |

---

_Reviewed: 2026-11-29_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
