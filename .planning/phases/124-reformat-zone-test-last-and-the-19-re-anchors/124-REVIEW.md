---
phase: 124-reformat-zone-test-last-and-the-19-re-anchors
reviewed: 2026-11-29T00:00:00Z
depth: deep
files_reviewed: 168
files_reviewed_list:
  - test/ (all 168 *.mjs files changed in 2a72210a; full list per `git diff 2a72210a^..2a72210a --name-only`)
  - .planning/phases/124-reformat-zone-test-last-and-the-19-re-anchors/notes/124-02-d124-6-added-lines-audit.txt
  - .planning/phases/124-reformat-zone-test-last-and-the-19-re-anchors/notes/124-02-fmt09-milestone-audit.txt
findings:
  critical: 0
  warning: 0
  info: 2
  total: 2
status: clean
---

# Phase 124: Code Review Report

**Reviewed:** 2026-11-29
**Depth:** deep
**Files Reviewed:** 168 test/*.mjs + 2 audit transcripts + 4 config/anchor checks
**Status:** clean

## Summary

This phase's claim is "pure prettier reflow of the entire test/ zone, zero behaviour change." I did not spot-check — I mechanically proved it over all 168 files.

### 1. Purity of style(124-01) — proven exhaustively, not sampled

Every one of the 168 files in commit 2a72210a was checked with `prettier(parent-blob) == HEAD-blob` (prettier 3.10.1, project `.prettierrc.json`, `--stdin-filepath`):

- **167/168 byte-equal** to prettier(parent). Since prettier output preserves the parent's tokens modulo whitespace, these files provably contain **zero** content changes — stronger than any 10-file spot check.
- **1/168** = `test/restore-source-param.test.mjs`, the documented prettier-non-idempotency deviation. Both halves of the strengthened criterion verified:
  - `prettier(HEAD) == HEAD` ✔ (HEAD is the fixed point)
  - `prettier(prettier(parent)) == HEAD` ✔

For the special file I additionally proved the stronger semantic claim directly: whitespace-normalizing both parent and HEAD blobs (and stripping `trailingComma: all` artifacts `,\]`, `,\)`, `,\}`) yields **byte-identical streams** — the only deltas are line joins/splits and trailing commas, which are grammar-innocuous. No identifier, string literal, template literal, or assertion value changed in any of the 168 files.

### 2. No-widening — all gates reproduced independently

| Gate | b4774cb1 / 5bd24a70 | HEAD | Verdict |
|---|---|---|---|
| Regex token-set identity over test/ diff (`comm -13 removed added`) | 125 added tokens | **0 novel** | PASS |
| `new RegExp` occurrences (test/) | 67 | 67 | PASS |
| Backslash-class multiset (`\d\s\S…`) | IDENTICAL | — | PASS |
| `.*` occurrence count | 111 | 111 | PASS |
| `.*` ±10-char context-fragment multiset | IDENTICAL | — | PASS |
| `.skip` occurrences (test/) | 41 (multiset identical per file) | 41 | PASS |
| Actual `.skip(` census | 3 (compose-config ×2, export-xlsx ×1, same messages) | 3 | PASS |
| `\btest(` occurrences | 2978 | 2978 | PASS |

On the adversarial question — **could the occurrence-count proof mask a NEW `.*` introduced alongside a reflowed one?** No: count equality alone could mask a swap, but the audit did not rely on count alone. The **fragment multiset** (context ±10 chars, `uniq -c` compared) rules out introduction *and* widening: every `.*` occurrence sits in byte-identical surrounding context at base and HEAD. The equivalent-intent replacement is sound and strictly stronger than the literal `grep '^+'` gate the reflow made unsatisfiable.

### 3. Audit transcripts — mechanically sound

- `124-02-d124-6-added-lines-audit.txt`: every command I re-ran reproduced the quoted numbers exactly (125/0 token set, 67=67, class multiset IDENTICAL, 111=111, fragment multiset IDENTICAL). The four-way proof is internally consistent and the round-trip leg (d) is independently verified in §1.
- `124-02-fmt09-milestone-audit.txt`: milestone `-w` diff = exactly **256 files** ✔; `src/lib/timezones.js` marker-splice line present at HEAD:433 and is a `.prettierignore` carve-out ✔; **all 12 cited RT-DIFF commits exist** (167c8f4e, 4f3becc6, 14b510ed, c4b9c547, d48b768a, 2062f429, f11d304b, 2ce3e830, d74b6b0e, 06197d1e, 410ad5e8, 954e98c6) with subjects matching the classifications. `git log b4774cb1..HEAD -- <path>` confirms each RT-DIFF file traces to its cited commit(s). No unclassified delta found: 124's own range (5bd24a70..HEAD) touches only `test/*.mjs`, which is round-trip-proven pure.

### 4. Standing constraints

- `.prettierrc.json` byte-identical to b4774cb1 (`git diff b4774cb1..HEAD` = empty) ✔
- `package.json`, `package-lock.json` untouched in 5bd24a70..HEAD ✔
- `--test-concurrency=2` unchanged in `package.json` test script ✔
- `.skip` census 3 = 3 at identical file locations ✔

### 5. Suite health gate

`node --test --test-concurrency=2 test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/i18n-core-features.test.mjs`:
**52 pass / 0 fail / 0 skipped** ✔

## Warnings

None.

## Info

### IN-01: RT-DIFF citation for scripts/gen-timezones.mjs is incomplete

**File:** `notes/124-02-fmt09-milestone-audit.txt:45`
**Issue:** The audit cites only `d48b768a fix(122-01)` for `scripts/gen-timezones.mjs`, but `git log b4774cb1..HEAD -- scripts/gen-timezones.mjs` also lists `2aea8f6e style(123-04)`. Both commits are sanctioned (the style commit is a prettier pass over a non-carve-out file), so the classification remains correct — but the citation is not exhaustive.
**Fix:** Advisory only. If the audit format is reused in Phase 125, cite all commits touching each RT-DIFF file, not the first match.

### IN-02: Token-set proof (a) is set-granularity, not multiset-granularity

**File:** `notes/124-02-d124-6-added-lines-audit.txt:32-39`
**Issue:** The added-regex-token proof compares sorted `-u` token *sets*: a new occurrence of an already-existing regex token would not register. This gap is fully closed by proof (d) (round-trip byte-equality over all 168 files) and by the `.*` fragment multiset, but the transcript's wording ("zero NEW regex content") slightly overstates what proof (a) alone establishes.
**Fix:** Advisory only. Note in the transcript that proof (a) is set-granular and that (d) supplies the multiset guarantee.

## Verdict

Phase 124's core claim survives adversarial review: the reformat is **provably** pure over the full 168-file scope (not sampled), the strengthened fixed-point criterion for `restore-source-param.test.mjs` holds, both equivalent-intent deviations are strictly sound, both audit transcripts reproduce mechanically, and all standing constraints are intact. Phase can close.

---

_Reviewed: 2026-11-29_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
**Count summary: 0 critical / 0 warning / 2 info**
