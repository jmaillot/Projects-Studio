---
phase: 122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair
plan: 02
subsystem: build-tooling
tags: [i18n-scanner, tdd, regression-test, prettier-reflow, evidence-notes]
requires:
  - scanSource export (scripts/i18n-scan.mjs)
  - 122-01 carve-outs (src/pages/inbox.js is NOT carved out)
provides:
  - narrow dotted-prefix-concatenation lookup rule guarding isDisplayTableObject + the DISPLAY_TABLE_CONST path (SCN-01)
  - revert-verified regression case + negative control in test/i18n-scan.test.mjs (SCN-02)
  - criterion-4 scratch proof (scanner exits 0 on the reformatted inbox.js)
affects: [phase-123-reformat]
tech-stack:
  added: []
  patterns: [dotted-prefix-concatenation evidence rule, red-run transcript in phase notes, swap-in-place scratch proof]
key-files:
  created:
    - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/notes/red-run-prettier-inbox-lookup.txt
    - .planning/phases/122-reformat-pre-flight-carve-outs-scanner-e2e-gate-repair/notes/scratch-scan-reformatted-inbox.txt
  modified:
    - scripts/i18n-scan.mjs
    - test/i18n-scan.test.mjs
decisions:
  - "Rule fires on the DISPLAY_TABLE_CONST path too (Rule 1 deviation): the misfire actually routes through DISPLAY_TABLE_CONST ('tName' matches /(names?|labels?|titles?|headings?)$/i), not through isDisplayTableObject — the exemption guards both."
metrics:
  duration: ~13 min
  completed: 2026-11-29
status: complete
commits: 1
plan_head_before: 78a0e6cfe7376ec4c5b99282713b245abfef94b3
plan_head_after: f11d304b3a6f8a4bd850d590ccd4f672cf117a58
actuals:
  tokens: 41000
  tasks: 3
  commits: 1
---

# Phase 122 Plan 02: Scanner Misfire Repair — Paren-Stripped Lookup Rule Summary

**One-liner:** A narrow `feedsDottedKeyConcatenation` rule makes the scanner treat `'notif.burst.' + tName`-fed lookups as catalogue keys (proven by a revert-verified red run), the real prettier-formatted inbox.js now scans clean (criterion 4), and the allow-list stays empty.

## Tasks Completed

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | Regression RED → narrow rule GREEN (SCN-01/02) | f11d304b | test/i18n-scan.test.mjs, scripts/i18n-scan.mjs, notes/red-run-prettier-inbox-lookup.txt |
| 2 | Criterion-4 scratch proof vs the real formatted inbox.js (SCN-01, D-122-3) | f11d304b | notes/scratch-scan-reformatted-inbox.txt |
| 3 | Full-suite and gates unchanged + the plan's single fix(122-02) commit (SCN-02/03) | f11d304b | — (gates only) |

Per the plan's explicit commit shape ("Commit shape for this task is folded into the plan's single `fix(122-02)` commit; the red transcript is committed alongside"), Tasks 1–3 share one commit — it is independently green per D-122-13.

## TDD Tracer (Task 1)

- **RED:** both tests added under the `rule families` section first; `node --test test/i18n-scan.test.mjs` pre-fix → 44 tests, 43 pass, 1 fail; the regression test failed with exactly 2 `ruleDisplayName` findings (`dueReminder`, `pastDue`). Raw transcript saved to `notes/red-run-prettier-inbox-lookup.txt` and grep-gated on `ruleDisplayName` (anti-fabrication gate passed).
- **GREEN:** `node --test test/i18n-scan.test.mjs` → 44/44 pass after the rule; REAL_INSTANCES excerpts stayed green (Pitfall 3 guard).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The misfire routes through DISPLAY_TABLE_CONST, not isDisplayTableObject**
- **Found during:** Task 1 (GREEN step — first implementation of the isDisplayTableObject-only guard still left the suite red)
- **Issue:** `DISPLAY_TABLE_CONST = /(names?|labels?|titles?|headings?)$/i` matches the const name `tName` itself, so `displayPosition` (scripts/i18n-scan.mjs:975) returns `ruleDisplayName` before `isDisplayTableObject` is ever consulted. The plan's assumed insertion point was incomplete.
- **Fix:** the `feedsDottedKeyConcatenation` exemption now guards BOTH the DISPLAY_TABLE_CONST check and `isDisplayTableObject` (defense in depth; both fire only on dotted-prefix concatenation evidence, never blanket — T-122-04 mitigations intact).
- **Files modified:** scripts/i18n-scan.mjs
- **Commit:** f11d304b

**2. [Rule 1 - Bug] Negative control counted wrong in the plan (2 findings, not 1)**
- **Found during:** Task 1 (RED step — the plan's `assert.equal(found.length, 1)` failed pre-fix for the wrong reason)
- **Issue:** a genuine immediately-indexed display table `{ owner: 'Owner', admin: 'Admin' }[g]` emits one finding PER display value (2), not 1.
- **Fix:** assertion corrected to `assert.deepEqual(texts(found), ['Admin', 'Owner'])` — green pre- and post-fix as the plan requires.
- **Files modified:** test/i18n-scan.test.mjs
- **Commit:** f11d304b

## Verification Results

- Red transcript in notes/ contains the 2 `ruleDisplayName` findings (D-122-2 revert-verified evidence).
- Scratch proof in notes/: scanner exit 0, "0 unlisted" against the genuinely prettier-formatted inbox.js (swap-in-place, restored byte-identical — `git status --short` empty); prettier's diff on the file is exactly the 2 predicted hunks (D-122-3, ROADMAP criterion 4).
- `npm run i18n:scan` on the current tree: exit 0, 0 unlisted.
- `npm test`: **2832 tests, 0 fail, 0 documented failures, 31 skipped** — above the 2829 baseline (the +3 delta: the 2 new scanner tests plus a pre-existing +1 not attributable to this plan; plan gate was "≥ 2829 with 0 documented failures"). `--test-concurrency=2` unchanged.
- `npm run lint` exit 0; `npm run build` exit 0.
- `test/fixtures/i18n-pending.json` still exactly `[]` (SCN-03 — the rule suppresses, the allow-list absorbs nothing).
- `git diff --name-only` at commit time touched only scripts/i18n-scan.mjs + test/i18n-scan.test.mjs — zero src/ or server.js paths.

## Decisions Made

1. Rule guards the DISPLAY_TABLE_CONST path as well as isDisplayTableObject (the actual firing path, discovered empirically).
2. Negative control asserts the true finding multiplicity (2 display values), keeping it green pre- and post-fix.

## Self-Check: PASSED

- Found: scripts/i18n-scan.mjs, test/i18n-scan.test.mjs, notes/red-run-prettier-inbox-lookup.txt, notes/scratch-scan-reformatted-inbox.txt
- Found commit: f11d304b (fix(122-02))
- Scanner suite re-run on the committed tree: 44/44 green
