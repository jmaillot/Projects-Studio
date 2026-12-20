---
phase: 195
review: 195-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Block-scalar scanner mishandles inline sequence-item `- run: |` headers and lets comment lines skip block termination"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Quote stripping happens before comment splitting, rejecting valid quoted `uses:` references with a trailing comment"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "Per-file \"at least one uses reference\" assertion is applied to every workflow YAML, so a legitimate uses-less workflow breaks the guard"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "`d89-proof.yml` still interpolates `${{ matrix.slot }}` directly into a `run:` shell script, contradicting the repo's shell-injection hardening"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "The allow-list test re-implements `uses:` parsing instead of reusing a shared helper"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "Version comment is not tied to the pinned SHA; cross-major SHA swaps within one action pass silently"
open: 0
total: 6
recorded: 2026-12-19T09:34:06.511Z
---

# Phase 195: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | Plan 196-02 Task 1, commit `770bd506` — fixture cells for the inline `- run: \|` sibling-key `uses:` line and the dedented-comment block termination in test/ci-action-pinning.test.mjs (observed RED `0 !== 1` before the fix), plus the scanner fix: effective `keyIndent` (dash-aware) and block-scalar termination moved before the comment early-return |
| WR-02 | warning | fixed | Plan 196-02 Task 1, commit `770bd506` — quoted-ref + trailing `# v7.0.1` acceptance fixture cell (observed RED) and the fix: comment marker split at the last `#` before quote stripping, quotes stripped from the ref only (fully-quoted values unwrapped first) in `parseUsesRef` |
| WR-03 | warning | fixed | Plan 196-02 Task 1, commit `770bd506` — per-file non-empty assertion scoped to `WORKFLOW_FILES.includes(name)` inside the extracted `scanWorkflow(name, text)` helper, with a uses-less `notify.yml` fixture cell (observed RED when the assertion was unscoped) |
| WR-04 | warning | fixed | Plan 196-02 Task 2, commit `df5b535d` — `.github/workflows/d89-proof.yml` routes `matrix.slot` through step `env: PROOF_SLOT` with `${PROOF_SLOT}` / quoted `"$PROOF_SLOT"` in the run body (no direct `${{ matrix.slot }}` interpolation remains in the script); upload-artifact line re-measured 66→68 and `195-SEMGREP-CLOSURE.md` row 22 updated with an annotate-only note |
| IN-01 | info | fixed | Plan 196-02 Task 1, commit `770bd506` — shared `parseUsesRef(raw)` helper (returns `{ ref, action, sha, comment, exempt }`) used by both `pinViolations()` and the allow-list counting loop; duplicated parsing removed and a missing `@` no longer slices at -1 |
| IN-02 | info | fixed | Plan 196-02 Task 1, commit `770bd506` — comment regex tightened to three-part `/^v\d+\.\d+\.\d+$/` with a bare `# v7` rejection fixture cell (observed RED), and the test header documents that the version comment is not cross-checked against the pinned SHA |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
