---
phase: 196
review: 196-REVIEW.md
titles: json
findings:
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Pin-guard scanner misses valid YAML spellings of the `uses` key (guard bypass)"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "REL-01 assertion message advertises a stale expected version"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Pin guard silently misses a multi-line `uses:` scalar (guard bypass)"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "Block-scalar header regex produces false-positive violations on valid YAML"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Quote-unwrapping regex mis-parses when the comment is itself quoted"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "New v3.31.0 CHANGELOG link points at the .planning root, not the archive"
open: 0
total: 6
recorded: 2026-12-19T21:00:32.416Z
---

# Phase 196: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-04 | warning | fixed | Plan 196-08 Task 1, commit 9aa3d2ed — the `196 WR-04` fixture cells (`uses : actions/checkout@v7`, `"uses": actions/checkout@v7`, `'uses': actions/checkout@v7`, `run : \|`, `"run": \|`) in test/ci-action-pinning.test.mjs were observed RED before the fix (0 hits for the three uses-key spellings — silent bypass; false-positive `must use a 40-hex commit SHA (found @v7)` violations from the spaced/quoted run headers, probed against the pre-fix HEAD scanner; suite RED `0 !== 1` on the spaced-key cell); `scanUsesLines` now uses USES_LINE / USES_SPLIT / BLOCK_HEADER accepting optional whitespace before the colon and quoted keys, so a whitespace/quote variant cannot bypass the guard and spaced/quoted block-scalar headers are skipped; flow-mapping limitation documented in the suite header |
| WR-01 | warning | fixed | Plan 196-05 Task 2, commit `c63b9ecb` — `const EXPECTED_VERSION = '3.31.0'` + `rel01Message(expected)` helper in test/release-identity.test.mjs; the REL-01 assertion uses `rel01Message(EXPECTED_VERSION)`; a dynamic-message test cell was observed RED before the fix (`ReferenceError: rel01Message is not defined`) and is GREEN after; the stale `must be 3.29.12` leading claim is gone (grep-verified absent) and the release history lives in a comment block above the test (not in the current review) |
| WR-02 | warning | fixed | Plan 196-05 Task 1, commit `2373b0b5` — the `196 WR-02` multi-line `uses:` fixture cell in test/ci-action-pinning.test.mjs was observed RED before the fix (`0 !== 1` — scanUsesLines returned 0 hits for a split `uses:` value); the fix adds the fail-closed split shape in `scanUsesLines` (a `uses:` line with no same-line value pushes `{ raw: '' }`), so `pinViolations` reports `must use a 40-hex commit SHA (found @(none))` and a mutable multi-line value cannot bypass the guard (not in the current review) |
| WR-03 | warning | fixed | Plan 196-05 Task 1, commit `2373b0b5` — the `196 WR-03` fixture cells (`run: \| # shell`, `run: \|2- # indented`, `run: \|+2`) were observed RED before the fix (false-positive `must use a 40-hex commit SHA (found @v7)` violations on shell text, probed against the pre-fix scanner); the block-scalar header regex now accepts the full indicator set and an optional trailing comment (`/\b(run\|script):\s*[\|>](?:[1-9][-+]?\|[-+][1-9]?)?\s*(?:#.*)?$/`), so valid YAML block scalars no longer produce violations (not in the current review) |
| IN-01 | info | fixed | Plan 196-05 Task 1, commit `2373b0b5` — the `196 IN-01` quoted-comment fixture was observed RED before the fix (parse of `'actions/checkout@<sha>' # 'v7.0.1'` produced the quote-carrying sha fragment `<sha>'` and a bogus 40-hex violation); `parseUsesRef` now unwraps the whole value ONLY when it is a single quoted scalar (first same-quote after position 0 is the final character) and strips quotes from `rawRef` only — the parsed action is `actions/checkout` with the correct 40-hex sha and no bogus violation (not in the current review) |
| IN-02 | info | fixed | Plan 196-05 Task 2, commit `c63b9ecb` — archive-repoint obligation recorded in `.planning/v3.31-MILESTONE-AUDIT.md` Residual / Follow-up Ledger (`196 review \| IN-02` row): when v3.31 is archived to `.planning/milestones/`, repoint the [3.31.0] and [3.31.1] CHANGELOG Milestone audit links to `.planning/milestones/v3.31-MILESTONE-AUDIT.md`; the CHANGELOG link is unchanged and resolves today (release-identity link sweep green) (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
