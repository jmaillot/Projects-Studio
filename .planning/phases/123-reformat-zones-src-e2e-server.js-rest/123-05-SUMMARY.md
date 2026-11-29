---
phase: 123-reformat-zones-src-e2e-server.js-rest
plan: 05
subsystem: rest-zone-reformat
tags: [prettier, reformat, rest-zone, fmt-04, fmt-08, criterion-1, criterion-5, scanner-self-proof]
requires:
  - "style/fix(123-01..03) waves 1–4 — src, e2e, server.js zones closed; verbs regex fix 123-00 landed"
  - "123-RESEARCH.md row 11 — the 1 rest-caused assertion repair map"
provides:
  - "fix(123-04-a) — row-11 whitespace-tolerant dispatch regex re-anchor, exactly-once count preserved, green on formatted AND unformatted export/restore.js"
  - "style(123-04) — rest remainder (22 files incl. scripts/i18n-scan.mjs itself) reformatted; round-trip-proven pure prettier output"
  - "criterion 1 proven: repo-wide prettier --check warn list = 168 files, ALL under test/ (zero non-test paths)"
  - "criterion 3 completed: scanner exits 0 FROM its own reformatted source"
  - "criterion 5 audited per-commit across all four zone commits (round-trip precedent)"
  - "notes/criterion-1-check.txt, notes/criterion-5-diffw-audit.txt — evidence transcripts"
affects: [phase-124 FMT-09 audit (test/ re-anchors), /gsd-ship gate]
tech-stack:
  added: []
  patterns:
    - "prettier round-trip proof (waves 2–4 precedent), applied retroactively per commit for criterion 5"
    - "whitespace-tolerant regex re-anchor with arg-list comma-seam tolerance (`\\s*,\\s*` + optional trailing comma)"
key-files:
  created:
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/criterion-1-check.txt
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/notes/criterion-5-diffw-audit.txt
    - .planning/phases/123-reformat-zones-src-e2e-server.js-rest/123-05-SUMMARY.md
  modified:
    - test/backup-smb-restore-gates.test.mjs (RESEARCH row 11 repair)
    - export/, scripts/, mailer.js, mcp.js, groups.js, domains.js, db-adapter.mjs, vite.config.js, eslint.config.js, webhook-ssrf.js, search-terms.mjs, integrations/ (22-file rest reformat)
decisions:
  - "git diff -w --stat empty unsatisfiable (4th consecutive wave, 205 hunks under -w); round-trip precedent applied: prettier(HEAD content) byte-equal to tree for all 22 files, and retroactively per-commit across all four zone commits (85 file-commits, 0 mismatches)"
  - "Row-11 arg list needed comma-seam tolerance beyond the plan's \\s* seams: prettier splits the args one-per-line with a trailing comma — regex extended to \\s*,\\s* between args + ,? before the close paren; matching-strategy only, exactly-once count verbatim"
  - "export/cron.js and vite.config.js are -w-EMPTY (indentation-only reindent) — literal criterion 5 holds for those two files"
metrics:
  duration: ~22 min wall clock (incl. two full npm test runs)
  completed: 2026-11-29
  tasks: 3
  commits: 2
plan_head_before: aca9af6de8b3471443de886f6cc0941c2837b2d8
plan_head_after: 2aea8f6ef32ae6ca57f6b6973a2ad6605bdcb68e
status: complete
---

# Phase 123 Plan 05: rest-zone reformat + final proofs Summary

**One-liner:** rest remainder (22 files, incl. scripts/i18n-scan.mjs itself) reformatted as pure-prettier style(123-04) with row-11's whitespace-tolerant repair landed ahead as fix(123-04-a); scanner re-run green from its own reformatted source; criterion 1 proven (168 warns, all test/) and criterion 5 audited per-commit across all four zone commits.

## What Was Done

1. **Task 1 (fix(123-04-a), commit c4b9c547):** RESEARCH row 11 applied to `test/backup-smb-restore-gates.test.mjs:150` — the exact one-line dispatch regex replaced with a whitespace-tolerant form (`\s*` at the `=` / `(` / ternary `?` / `:` seams, PLUS `\s*,\s*` arg seams + optional trailing comma — prettier splits the arg list one-per-line with a trailing comma, which plain `\s*` does not absorb). The `.length === 1` assertion and its message are verbatim. Scratch-verify: formatted `export/restore.js` in place → 12/12 green → `git checkout -- export/restore.js` → 12/12 green on the unformatted tree. Commit touches only the test file (`grep -cv test/` = 0), message is fix(123-04-a).
2. **Task 2 (style(123-04), commit 2aea8f6e):** `npx prettier --write --config .prettierrc.json export scripts mailer.js mcp.js groups.js domains.js db-adapter.mjs vite.config.js eslint.config.js webhook-ssrf.js search-terms.mjs integrations` → 22 files. Pure-whitespace intent via round-trip proof (all 22 byte-equal). Full literal gate cycle in D-123-5 order, **scanner run from its own reformatted source** (Pitfall 5 / criterion 3 completion): `node scripts/i18n-scan.mjs` exit 0 (0 literals / 0 pending / 0 unlisted / 0 stale / 0 unresolved / 0 placeholder-mismatch / 0 dead) → `npm run lint` exit 0 → `npm test` 2832/2801/31/**0 fail** → `git status --short` empty → `npx prettier --check <zone>` exit 0. **No e2e run** (D-123-7). `.prettierrc.json` sha256 `ac7d1ee5…` byte-identical to b4774cb1 throughout; pins 634/95/64 unmoved (full suite green).
3. **Task 3:** Criterion 1 — zone-list check exit 0; repo-wide `npx prettier --check .` warn list = **168 file paths, every one under `test/`**, zero non-test paths (verbatim transcript in notes/criterion-1-check.txt; matches RESEARCH's measured 168). Criterion 5 — `git diff -w --stat` run per-commit (never batched) on all four zone commits + round-trip proof per commit (85 file-commits byte-equal, 0 mismatches; notes/criterion-5-diffw-audit.txt). Zone commits confirmed distinct (52c800ee / 916cf7f6 / e1ebecfa / 2aea8f6e); server.js commit carries exactly `server.js`.

## Phase annotations (record-don't-rewrite — ROADMAP criterion text never edited)

- **2832-vs-2829 stale figure:** the ROADMAP criterion's "2829" is stale by 3 (122's post-baseline additions). Clean-tree actual is **2832 tests / 2801 pass / 31 skipped / 0 fail** (123-01 baseline, re-confirmed at every zone gate incl. this plan). Invariant enforced: 0 documented failures + count stability; figure NOT rewritten.
- **FMT-08 verbs reconciliation:** the reflow-tolerant regex `/call\(\s*'(\w+)'/g` (fix 123-00, `test/i18n-core-features.test.mjs:166`) counts **86** on the reformatted tree; the triggering site is the dashboard GET call whose body wraps after prettier — **`src/core/api.js:718`** (`async dashboard(activityWindow, { signal } = {})` → `return call(`), the Phase 60 DASH-01 client half. Pin value 86 never edited (D-123-1). Measured live this session: 86.
- **FMT-08 / D-123-6 e2e actuals:** the single e2e run (spent at the e2e zone, 123-03) measured **159 executed / 154 passed / 5 failures, same signatures** as 122-E2E-BASELINE.md (`expect(locator).toBeVisible() failed`, `catalogue key missing in en: settings.operator.title` family). ROADMAP's 155/149/6 figures are superseded by the 122 baseline; recorded-don't-rewritten. No e2e run in this plan (D-123-7 — the one run was spent once).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking verify adjustment] `git diff -w --stat` empty unsatisfiable (fourth consecutive wave)**
- **Found during:** Task 2 verify
- **Issue:** Measured non-empty on the committed diff (205 hunks, 1259+/589− under `-w`) — line joins/splits survive `-w`. Identical finding to waves 2, 3, 4.
- **Fix (equivalent intent, established precedent):** round-trip proof — prettier(`git show HEAD:<file>`, `--config .prettierrc.json`) byte-equal to the working tree for all 22 files; extended retroactively to all four zone commits for the criterion-5 audit (85 file-commits, 0 mismatches). Note: `export/cron.js` and `vite.config.js` ARE `-w`-empty (indentation-only) — the literal check holds for those two.
- **Files modified:** none (verify-only substitution)
- **Commits:** 2aea8f6e (unchanged)

**2. [Rule 1 - Bug in the plan's repair recipe] Row-11 regex needed arg-list comma seams**
- **Found during:** Task 1 scratch-verify (first run red, count 0 ≠ 1)
- **Issue:** The plan's literal spec ("`\s*` at the `=` / `(` / ternary `?` / `:` seams") is insufficient: prettier splits the arg list one-arg-per-line with a trailing comma after `restoreStagingDir(),` — plain `\s*` between comma-separated args never matches the formatted tree.
- **Fix:** args separated with `\s*,\s*` and an optional trailing comma `,\s*` before the close paren. Same intent (whitespace/line-break tolerance), count semantics untouched.
- **Files modified:** test/backup-smb-restore-gates.test.mjs
- **Commits:** c4b9c547

**3. [Rule 3 - Blocking verify adjustment] Task 3 verify's per-commit loop message-grep miss**
- **Found during:** Task 3 verify
- **Issue:** The verify's `git log --grep` matched 3 of 4 zone commits (src commit message is "reformat src/ zone", not "reformat src zone"); also `git diff -w` non-empty per the standing deviation.
- **Fix:** commits enumerated explicitly (52c800ee / 916cf7f6 / e1ebecfa / 2aea8f6e), each audited individually; round-trip substitution per precedent.
- **Files modified:** none (verify-only substitution)

### Documented flake (Pitfall 3 — not a deviation, recorded per record-don't-skip)

- **`test/restore-overwrite.test.mjs` ("the lock released" family):** failed ONCE in the first post-commit `npm test` run (2800/1), green on immediate re-run (exact baseline 2832/2801/31/0). Known park-family contention flake at `--test-concurrency=2`; src/rest reformat cannot reach server behaviour. Not "repaired"; documented.

## Verification Results

- ✅ Task 1 verify: 12/12 green on formatted AND unformatted tree; commit msg fix(123-04-a); commit carries zero non-test paths
- ✅ Task 2 verify: scanner exit 0 FROM reformatted source → lint exit 0 → npm test 2832/2801/31/**0 fail** exit 0 → git status empty; round-trip byte-equal (22 files); `npx prettier --check <zone>` exit 0
- ✅ Criterion 1: repo-wide warn list = 168 paths, all `test/`, zero non-test (grep -v exit 1)
- ✅ Criterion 5: per-commit audit, 4 commits, 85 file-commits byte-equal, 0 mismatches
- ✅ D-123-5 full literal cycle; ✅ D-123-7 no e2e run; ✅ `.prettierrc.json` == b4774cb1 (sha256 ac7d1ee5…); pins 634/95/64 unmoved
- ✅ Zero npm installs (T-123-SC)

## Commits

- `c4b9c547` fix(123-04-a): re-anchor backup-smb-restore-gates dispatch regex — whitespace-tolerant, exactly-once count preserved (FMT-04)
- `2aea8f6e` style(123-04): reformat rest remainder (FMT-04)

## Known Stubs

None.

## Threat Model Check

- T-123-10 (rest-zone reformat incl. the scanner): mitigated — round-trip byte-equality proves exactly-prettier output; scanner re-run FROM its own reformatted source exits 0; `test/i18n-scan.test.mjs` green inside the full npm test at baseline.
- T-123-11 (row-11 repair): mitigated — matching-strategy only (seam tolerance), count `=== 1` and message verbatim, inline RESEARCH-row comment added; green pre- and post-reformat (12/12 both trees).
- T-123-12 (criterion evidence): mitigated — both transcripts carry verbatim command output; per-commit audit, never batched.
- T-123-SC: zero npm installs.

## Self-Check: PASSED

- FOUND: notes/criterion-1-check.txt, notes/criterion-5-diffw-audit.txt
- FOUND: commits c4b9c547, 2aea8f6e in git log
- FOUND: style(123-04) carries exactly 22 paths; fix(123-04-a) carries exactly 1 test path
- FOUND: repo-wide warn list all-test (168); all four zone commits distinct and green at baseline
