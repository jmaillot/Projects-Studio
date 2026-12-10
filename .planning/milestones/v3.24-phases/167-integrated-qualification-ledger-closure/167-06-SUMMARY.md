---
phase: 167-integrated-qualification-ledger-closure
plan: 06
subsystem: qualify
tags: [proof-gate, tap, jsonl, sha256, append-only, redaction, allowlist, negative-fixtures, evidence]
requires:
  - phase: 167-05
    provides: frozen qualify.mjs verb map + dispatch contract (verb kept in argv; proof-gate selects on `proof`, others drop their token; main(argv) + invokedDirectly guard)
  - phase: 161-wal-02-commit-fresh-reader-contract
    provides: manifest proof-row vocabulary (batch/attempt/exitCode/stdoutSha256/artifact/operands)
  - phase: 163-flk-04-restore-lock-lifecycle
    provides: outcome-row vocabulary (slotKind/slotConsumed/exit.code/tap.summary/countsToward)
  - phase: 164-flk-06-upload-completion-cleanup
    provides: proof-outcome vocabulary + cmdAuditProof acceptance-bar semantics (tapSingleCase, problems[]→exit 1)
  - phase: 165-d89-01-ci-restore-readiness
    provides: assertRedacted idiom (raw 36-char id + credentialed DSN = hard error) and the audit-only lane vocabulary
provides:
  - scripts/qualify/proof-gate.mjs — exported main(argv)/gateLane/tapSingleCase; lane mode over the four vocabularies (wal-02/flk-04/flk-06/d89-01) with the seven pinned bar flags; `proof --audit` aggregate mode appending ONE kind:proof-verdict row with cohortSeparation:'167-requal-*'
  - scripts/qualify/retire.mjs — exported main(argv)/KINDS/assertRedacted/assertArtifactPaths/locateVerbatim/buildRetirementRow; verbatim-trigger retirement writer joined to the recomputed source sha256
  - scripts/qualify/verify-ledger.mjs — exported main(argv)/verifyLedger/artifactProblems/sealedPrefix; read-only append-only ledger proof emitting {ok, appendOnly, pathSafety, redaction, kinds, rows}
  - test/qualify-gate-tools.test.mjs — 54 negative-fixture tests (owned by 167-06; 167-05's and 167-09's suites untouched)
  - test/fixtures/qualify/ — four negative fixtures (nineteen-of-twenty, retry-marker, two-case-tap, foreign-kind)
affects:
  - phase: 167-07/08
    needs: proof-gate lane mode (gate.mjs and lane-runner.mjs call the same bar flags)
  - phase: 167-10
    needs: seals the three modules' CLI surface — no flag may be invented later
  - phase: 167-11/12/13
    needs: pinned lane + aggregate invocations (verified against this plan's usage text)
  - phase: 167-14
    needs: retire.mjs (three retirement rows) and verify-ledger --file/--out (close gate)
  - phase: 167-15
    needs: verify-ledger --sealed-prefix-file (post-commit re-assertion hook)
tech-stack:
  added: [] # zero installs — node: built-ins only (T-167-SC)
  patterns: [problems-array-to-exit-1, lane-registry-field-maps, shared-kind-allowlist-import, sealed-prefix-from-git-show, whitespace-tolerant-verbatim-location]
key-files:
  created:
    - scripts/qualify/proof-gate.mjs
    - scripts/qualify/retire.mjs
    - scripts/qualify/verify-ledger.mjs
    - test/qualify-gate-tools.test.mjs
    - test/fixtures/qualify/nineteen-of-twenty.jsonl
    - test/fixtures/qualify/retry-marker.jsonl
    - test/fixtures/qualify/two-case-tap.jsonl
    - test/fixtures/qualify/foreign-kind.jsonl
  modified: []
decisions:
  - Aggregate mode scopes bars per lane (167-11's flk-04/flk-06 sets, 167-12's wal-02 set) instead of applying every bar to every lane — the load-liveness bar belongs to flk-06's wave, and the 161 vocabulary records no TAP.
  - locateVerbatim records the RAW source slice even when the supplied text only matched after whitespace normalization, so 167-14's re-read (src.includes(triggerTextVerbatim)) always matches byte-for-byte.
  - verify-ledger gained --sealed-prefix-file (prefix source override) — needed to make truncation/rewrite testable without committing, and it is the hook 167-15 uses to re-assert the recorded prefix after the close commit makes the HEAD comparison vacuous.
  - Retire.mjs is not in the frozen verb map (167-14 calls it directly) but drops a leading `retire` token anyway, so both spellings parse identically.
metrics:
  duration: 16m
  completed: 2026-12-09T11:59:38Z
  tasks: 3
  files: 8
status: complete
actuals:
  tokens: 35297 # chars/4 over the realized diff (141188 bytes); estimate was 44100
  tasks: 3
  commits: 3 # measured: git rev-list --count 8b7739aa..HEAD
plan_head_before: 8b7739aa7dc81594cdb6819f7075143274163259
plan_head_after: fe73e38317f08fdf426e99003ed662aad8ef3ff1
---

# Phase 167 Plan 06: Verification Instruments — Proof Gate, Retirement Writer, Ledger Verifier Summary

**One-liner:** Three verification instruments committed before the seal — a four-vocabulary 20/20 proof gate with cohort-keyed aggregate verdicts, a verbatim-trigger retirement writer joined to recomputed source digests, and a read-only append-only ledger verifier — proven by 54 negative-fixture tests with zero new dependencies.

## What Was Built

1. **`scripts/qualify/proof-gate.mjs`** (05dfb178) — lane mode normalizes the four heterogeneous vocabularies (161 manifest proof rows, 163 outcome rows, 164/167 proof-outcome rows, 165 audit-only rows) to one slot tuple `(lane, cohort, candidateSha, slot, attempt, exitCode, tap, selectorVerified, rawSha256)`. Structural refusals always apply (slot outside 1..20, duplicate slot, `attempt≠1`, replaced/retryOf markers, multi-case TAP, raw artifact missing or digest not re-matching, foreign kind); the seven pinned bars (`--require-20-first-attempt`, `--require-no-retries`, `--require-selector-verified`, `--require-tap-single-case`, `--require-load-liveness`, `--require-ledger-separation`, `--require-raw-logs`) are flag-gated. The `proof` verb gates three lane files plus every SC1 audit lane verdict and appends ONE `kind:proof-verdict` row (`{candidateSha, lanes, aggregate:{lanes:3,slots:120}, audit:'holds', d89:{slots:0,auditOnly:true}, cohortSeparation:'167-requal-*', wall}`), refusing with nothing written on any failure. Aggregates are keyed by `(lane, cohort, candidateSha)` — a 167 cohort can never be summed into a 164 cohort (D-18); every cohort label must match `^167-requal`.
2. **`scripts/qualify/retire.mjs`** (46850e13) — writes `{kind:'retirement', trigger, source, triggerTextVerbatim, joinedDigest, ownerReceipt, candidateSha, at}` rows. The supplied text must resolve to a RAW substring of the sealed source (whitespace-only slop is tolerated for locating; the raw slice is what gets recorded); `joinedDigest` recomputes the source's sha256 and `--expected-digest` joins the receipt to the upstream sealed digest; `assertRedacted` (165 idiom) and artifact-path confinement are hard refusals; upstream phase manifests are refused as write targets; `--dry-run` prints without appending. Exports `KINDS` — the 12-kind 167-LOCAL allowlist (`seal, proof-slot, gate, retirement, receipt, contrast, contrast-declaration, contrast-summary, sc1-audit, sc1-audit-lane, hygiene, proof-verdict`) — as the single shared constant.
3. **`scripts/qualify/verify-ledger.mjs`** (fe73e383) — read-only close-gate instrument: `appendOnly` compares the sealed prefix (`git show HEAD:<file>`, empty for uncommitted files; `--sealed-prefix-file` override for tests and 167-15's post-commit re-assertion) byte-for-byte against the current file's first N bytes; `pathSafety` confines every `artifact`/`artifacts` path to relative-under-phase-dir; `redaction` reports `clean`/`hit` via the redaction assert imported from retire.mjs; `kinds` validates against the imported `KINDS` (never a copy). Emits `{ok, appendOnly, pathSafety, redaction, kinds, rows}` as one pretty JSON verdict to `--out`; writes exactly one file (its verdict) and leaves the verified ledger byte-identical (proven by sha256 in the suite).
4. **`test/qualify-gate-tools.test.mjs` + four fixtures** — 54 tests: every negative fixture refused for its own reason (`nineteen-of-twenty` → 19/20; `retry-marker` → `attempt:2`/`replaced:true`; `two-case-tap` → TAP tests:2; `foreign-kind` → cross-budget kind), a clean 20/20 batch passing every bar, cohort-keyed aggregates that never blend, aggregate refusal leaving the manifest empty, verbatim/digest/redaction/path/artifact refusal paths, and behavioral CLI runs (exit codes 0/1/2, sha256-unchanged ledger, verdict-file-only write boundary). Fixtures use the real 163 vocabulary (`countsToward: "proof budget (D-10) slot N/20"`).

## Coverage

- All three tasks executed and committed atomically; both plan `<verify>` blocks ran verbatim and passed (`FIXTURES_PRESENT`/`PROOF_GATE_MAIN_OK`/`RETIRE_OK`/`VERIFY_LEDGER_OK`/`HELP_*_OK`).
- `node --test test/qualify-gate-tools.test.mjs`: 54/54 pass, 0 fail, 0 skipped.
- `npx eslint` scoped green on all three modules + the test file (repo-wide lint is 167-01's job).
- Dispatch contract honored end-to-end: `main(['proof',…])` → aggregate, `main(['verify-ledger',…])` / `main(['retire',…])` drop their tokens, flag-first argv reaches the same parsers as direct CLI calls.
- Consumer invocations checked against 167-11/12/13 plans: every pinned flag (`--lane`, `--file`, `--candidate`, `--cohort`, all seven `--require-*`, `--audit`, `--manifest`, `--manifest-dir`, `--out`) exists in the usage text.
- Zero installs: `node:` built-ins only; fixtures are static JSONL; reserved row stays.

## Requirements Completed

- **QUAL-01** — proof-stage gate machinery exists: four-vocabulary normalization, 164 bar semantics, cohort-keyed aggregate verdict, negative-fixture proof of every bar.
- **QUAL-02** — disposition-closure machinery exists: verbatim-trigger retirement writer (joined digests, owner receipts) and the append-only close-gate verifier 167-14 requires.

## Deviations from Plan

None at the contract level — plan executed as written. Two implementation-internal corrections were made while building Task 1 before its commit (both Rule 1 on freshly written code, both caught by the suite):

1. Aggregate mode initially applied every bar to every lane; the suite showed the load-liveness bar (flk-06's wave) and the TAP bar (vocabularies that record no TAP) refused valid lanes. Bars are now scoped per lane to exactly the sets 167-11/12 pin.
2. The P5 ledger-separation check initially ran after the lane allowlist, so a diagnosis-family row hit the foreign-kind message instead of the conflation verdict; the check now precedes the allowlist so `--require-ledger-separation` reports its own fault.

Task 3 added `--sealed-prefix-file` beyond the plan's flag list (documented as a decision above): without a prefix source override, truncation/rewrite refusals are untestable in temp dirs (uncommitted files have an empty sealed prefix), and 167-15 needs the hook once the close commit makes the HEAD comparison vacuous. No pinned consumer flag changed.

## Known Stubs

None. All three modules are fully wired: no placeholder returns, no TODO/FIXME, every export consumed by tests and/or downstream plans.

## Self-Check: PASSED

- scripts/qualify/proof-gate.mjs — FOUND
- scripts/qualify/retire.mjs — FOUND
- scripts/qualify/verify-ledger.mjs — FOUND
- test/qualify-gate-tools.test.mjs — FOUND
- test/fixtures/qualify/{nineteen-of-twenty,retry-marker,two-case-tap,foreign-kind}.jsonl — FOUND
- Commits 05dfb178, 46850e13, fe73e383 — FOUND in git log (plan range 8b7739aa..fe73e383 = exactly 3 commits, working tree clean)
