---
phase: 167-integrated-qualification-ledger-closure
plan: 09
subsystem: qualify
tags: [audit, sc1, tap, jsonl, evidence, sha256, causality, lanes, read-only]
requires:
  - phase: 161-wal-02-commit-fresh-reader-contract
    provides: 80-slot proof manifest (161-EVIDENCE-MANIFEST.jsonl) with artifact+digest retention and the operands causality witness
  - phase: 163-flk-04-restore-lock-lifecycle
    provides: 20 outcome rows (proof-attempts.jsonl) with tap summaries, exit records and the clean-release classification witness
  - phase: 164-flk-06-upload-completion-cleanup
    provides: 20 sealed proof-outcome rows with embedded rawTail, seam stages and the fixContractOrderHolds witness
  - phase: 165-d89-01-ci-restore-readiness
    provides: retained audit-only rows (d89-attempts.jsonl)
provides:
  - scripts/qualify/audit-sc1.mjs — exported LANES lane registry, auditLane(rows, opts) decision engine, parseTap, and main(argv) with the `audit-sc1` dispatch verb
  - pinned CLI `--all --candidate <sha> --out <dir> [--evidence <dir>]` writing sc1-audit.jsonl (kind sc1-audit per slot + sc1-audit-lane per lane) and sc1-audit.md with the literal audit-only §D89-01 section
  - test/qualify-audit.test.mjs — 9-test offline contract suite (five refusals a–e, clean 20-slot batch, read-only proofs, E2E CLI run)
affects: [167-05 qualify.mjs verb registry, 167-10 tree seal, 167-11 batch rows + raw retention, 167-13 SC1 report consumer, gsd-verify-work]
tech-stack:
  added: []
  patterns:
    - lane registry declaring per-vocabulary slot extraction, raw retention vocabulary, and causality witness
    - decision engine (auditLane) separated from lane assembly (runAudit) so completeness bars pool every source
    - read-only guarantee asserted by test — no process-launching import, byte-identical tree snapshots
key-files:
  created:
    - scripts/qualify/audit-sc1.mjs
    - test/qualify-audit.test.mjs
  modified: []
key-decisions:
  - "Evidence root defaults to the repository root; --evidence re-roots ALL registry source resolution — the plan's '.planning/phases/167-*/evidence/' default is honored as the 167 batch rows' registry home, and the usage text spells this out"
  - "Each lane's own raw retention vocabulary decides rawPresent: 161 file+digest re-match, 167 rawPath+sha, 164 embedded rawTail hashed into rawSha256, 163 digest-only resolved through the lane rawRoot"
  - "minSlots completeness is enforced at lane assembly (runAudit), not inside auditLane — the decision engine audits the rows it is given, so a single-source unit batch can pass"
  - "161 manifest 'attempt' is the slot index within a batch, not a launch counter; the launch-attempt key is registry-declared (flk-06 only)"
  - "d89-01 is pinned slots:0 auditOnly:true with causality unclaimed (holds:false, claimed:false) — audit-only rows are counted, never converted to slots"
patterns-established:
  - "Lane registry pattern: sources/minSlots/selector/launchAttemptKey/rawRoot/batchCohorts/causality declared per lane, every path repo-relative and re-rootable via --evidence"
  - "Honest-refusal pattern: a refused slot or lane still writes both output files and exits non-zero, so a refusal is inspectable rather than silent"
requirements-completed: [QUAL-01, QUAL-02]
coverage:
  - id: D1
    description: "Read-only four-lane SC1 auditor with the pinned CLI producing sc1-audit.jsonl and sc1-audit.md"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "test/qualify-audit.test.mjs#end-to-end CLI: --all --candidate --out over a synthesized evidence tree"
        status: pass
      - kind: unit
        ref: "AUDIT_TOOL_OK verify chain (exports, launch-free source, usage flags, output file names, audit-only literal)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Offline contract suite proving the four per-slot bars refuse zero-match selectors, SKIP lines, attempt:2/replaced slots, sha256 mismatches and audit-only-as-slot rows, while a clean 20-slot batch passes"
    requirement: QUAL-02
    verification:
      - kind: unit
        ref: "node --test test/qualify-audit.test.mjs (9/9 pass, 0 fail)"
        status: pass
    human_judgment: false
commits: 4
plan_head_before: 17b0ee423fa802f6a983fdf5868b025af8b11b15
plan_head_after: 4c8325d8e88f8ed8211c8817c980cbd62d827aaa
duration: 36min
completed: 2026-12-09
status: complete
actuals:
  tokens: 15419
  tasks: 2
  commits: 4
---

# Phase 167 Plan 09: Integrated Qualification — Read-Only Four-Lane SC1 Auditor Summary

**Read-only four-lane SC1 auditor (`scripts/qualify/audit-sc1.mjs`) that audits 160 proof slots across wal-02/flk-04/flk-06 with four per-slot bars (selectorVerified, firstExitIntegrity, rawPresent, cohortKey) and per-lane red→green causality, pins d89-01 to slots:0 audit-only, and writes the sc1-audit.jsonl + sc1-audit.md contract 167-13 consumes — plus a 9-test offline suite proving every refusal path, a clean pass, and byte-level read-only behavior.**

## Performance

- **Duration:** 36 min
- **Started:** 2026-12-09T10:27:10Z
- **Completed:** 2026-12-09T11:03:31Z
- **Tasks:** 2/2
- **Files modified:** 2 created (795 + 535 lines, 1354 insertions)

## Accomplishments

- `scripts/qualify/audit-sc1.mjs`: the four-lane auditor with a registry-pinned lane table (wal-02 ← 161 manifest, flk-04 ← 163 outcomes + 167 batch, flk-06 ← 164 sealed 20 + 167 batch, d89-01 ← 165 audit-only rows), per-lane slot extraction honoring each vocabulary, the four per-slot decisions, per-lane causality against each lane's OWN carried red record, and the pinned CLI (`--all --candidate <sha> --out <dir> [--evidence <dir>]`; missing required flags → usage to stderr + exit 2; `--help` → exit 0; refusals → exit non-zero with both output files still written).
- Hard audit-only separation (T-167-24): d89-01 is `slots:0 auditOnly:true` by construction — its rows are counted under `auditOnly` and never enter a slot denominator, so the proof aggregate cannot be reached by counting them; `sc1-audit.md` carries the literal `audit-only` §D89-01 section stating no slot exists and no causality is claimed.
- Raw-evidence integrity per retention vocabulary (T-167-23): referenced files must exist and their sha256 must re-match the recorded digest; a digest-mismatched TAP is untrusted and never verifies the selector; 164's embedded rawTail is hashed into `rawSha256`; 163's digest-only rows resolve through the lane rawRoot — honestly `rawPresent:false` when nothing re-matches.
- Read-only by construction (T-167-SC): the module imports nothing that can launch a process (verified by grep on the source), and the test proves `auditLane` leaves the evidence tree byte-identical. Zero installs — node: built-ins only.
- `test/qualify-audit.test.mjs`: 9 deterministic offline tests — the five pinned refusals (a zero selector matches, `# SKIP`, attempt:2/replaced:true, sha256 mismatch, audit-only rows offered as slots), the clean 20-slot `slots:20 auditOnly:0` pass, the read-only assertions (no process-launching import, snapshot diff empty), and one E2E CLI run over a fully synthesized evidence tree (80 wal-02 + 40 flk-04 + 40 flk-06 slots + audit-only rows) asserting exactly two output files, 160 slot rows, 4 lane rows, every slot passing, and the `audit-only` mark — all paths derived from the imported LANES registry, fixtures confined to `fs.mkdtempSync` temp dirs, real phase evidence never touched.

## Task Commits

Each task was committed atomically:

1. **Task 1: Build the read-only four-lane SC1 auditor** - `516a7369` (feat)
2. **Task 1 fix (Rule 1):** digest-mismatched TAP refuses selector verification - `9ab1eaa6` (fix)
3. **Task 1 fix (Rule 1):** three lane-semantics bugs caught by the new suite - `762ddcb9` (fix)
4. **Task 2: Build the offline contract test suite** - `4c8325d8` (test)

**Plan metadata:** committed as `docs(167-09)` immediately after this summary (atomic write+commit).

## Files Created/Modified

- `scripts/qualify/audit-sc1.mjs` — the auditor: LANES registry, TAP parsing, per-lane slot extraction, the four per-slot decisions, causality evaluation, auditLane/main exports, JSONL+MD report rendering.
- `test/qualify-audit.test.mjs` — the offline contract suite: five refusals, clean batch, read-only proofs, E2E CLI run, usage exit-2 check.

## Decisions Made

1. **Evidence-root re-rooting:** registry sources are repository-relative; the default root is the repo root (where 167-13 runs the pinned CLI) and `--evidence <dir>` re-roots ALL source resolution, which is what lets the test mirror the whole tree under a temp dir. The plan's "`--evidence` defaults to `.planning/phases/167-*/evidence/`" is honored as the 167 batch rows' registry home (`evidence/proof-flk04.jsonl`, `evidence/proof-flk06.jsonl`, `evidence/proof/flk-04/`, `evidence/proof/flk-06/`); the usage text states the default explicitly. Documented as a deliberate design deviation, not a bug.
2. **Raw retention is per-lane vocabulary** (RESEARCH Finding F): file-ref + digest re-match → digest-only rawRoot lookup → embedded rawTail, in that priority order — never a global rule, because each phase retained evidence differently.
3. **Decision engine vs lane assembly:** `auditLane(rows, opts)` audits exactly the rows it is given (per-row bars + (cohort, slot) uniqueness); `minSlots` completeness and source-presence refusals are enforced in `runAudit` where all sources are pooled. This keeps `auditLane` unit-testable on a single-source batch.
4. **161's `attempt` field is the slot index** (1..20 per batch), not a launch counter — first-exit integrity for wal-02 rests on (cohort, slot) uniqueness + absence of replaced/retryOf/retry/relaunch markers + exit 0; only flk-06's vocabulary declares a numeric launch-attempt key (`launchAttemptKey: 'attempt'`).
5. **d89-01 causality encoding:** `causality: null` in the registry renders as `holds:false, claimed:false` with an explicit "no causality claimed" cause — because 167-13's verify requires a boolean `holds` on every lane row, absence of a claim must still be a well-formed boolean.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A digest-mismatched retained TAP no longer verifies the selector**
- **Found during:** Task 2 (designing refusal (d))
- **Issue:** the module comment promised "an untrusted (digest-mismatched) TAP never verifies", but `decideSelectorVerified` read the TAP file without gating on the digest result — verifying a selector against tampered bytes would manufacture a green (T-167-23).
- **Fix:** when the retained TAP's digest check failed, selectorVerified is false with an explicit untrusted-log reason.
- **Files modified:** scripts/qualify/audit-sc1.mjs
- **Verification:** refusal (d) test asserts both rawPresent:false AND selectorVerified:false
- **Committed in:** `9ab1eaa6`

**2. [Rule 1 - Bug] Markdown renderer crashed on healthy lanes**
- **Found during:** Task 2 (E2E CLI run)
- **Issue:** `laneMdSection` read `sourceMissing.length` but only the source-missing path set the property — every healthy lane threw TypeError during report rendering.
- **Fix:** `sourceMissing` defaults to `[]` and the renderer uses a local `missing` binding.
- **Files modified:** scripts/qualify/audit-sc1.mjs
- **Verification:** E2E run renders the md report for all four lanes
- **Committed in:** `762ddcb9`

**3. [Rule 1 - Bug] 161's `attempt` field misread as a launch counter**
- **Found during:** Task 2 (E2E CLI run)
- **Issue:** `decideFirstExitIntegrity` refused any row with `attempt !== 1`, but the 161 manifest's `attempt` is the SLOT index (1..20 within a batch) — 76 of 80 wal-02 slots were falsely refused as retries.
- **Fix:** the registry declares which vocabulary carries a numeric launch-attempt key (`launchAttemptKey: 'attempt'` on flk-06 only, null elsewhere); wal-02 integrity rests on uniqueness + markers + exit 0.
- **Files modified:** scripts/qualify/audit-sc1.mjs
- **Verification:** E2E run reports wal-02 slots=80 ok=true
- **Committed in:** `762ddcb9`

**4. [Rule 1 - Bug] minSlots fired inside auditLane, blocking a clean unit batch**
- **Found during:** Task 2 (clean 20-slot batch test)
- **Issue:** `auditLane` marked any lane short of `minSlots` as not-ok, so a legitimate 20-row single-source batch could never pass — the completeness bar belongs where all sources are pooled.
- **Fix:** minSlots enforcement moved to `runAudit` (lane assembly); `auditLane` decides only the rows it is given.
- **Files modified:** scripts/qualify/audit-sc1.mjs
- **Verification:** clean-batch test passes slots:20 auditOnly:0; E2E still enforces the 80/40/40 minimums at assembly
- **Committed in:** `762ddcb9`

---

**Total deviations:** 4 auto-fixed (all Rule 1 - Bug) + 1 documented design deviation (evidence-root re-rooting semantics, Decisions Made #1)
**Impact on plan:** All auto-fixes were correctness bugs in the new auditor itself, caught by the plan's own test suite before commit of Task 2 — no scope creep, no plan-file edits, no extra tasks.

## Issues Encountered

- **163 historical raw logs are unrecoverable (known gap, honestly reported).** Verified during recon: 0 of the 20 recorded `stdoutSha256` digests on 163's outcome rows match any surviving artifact (`/tmp/phase163-raw-*` gone, nothing under the phase dir). The auditor resolves digest-only rows through the lane rawRoot and re-matches digests; when nothing matches it reports `rawPresent:false` with an explicit reason. Consequence for the real tree: those 20 flk-04 historical slots will honestly refuse rawPresent, so 167-13's all-slots-rawPresent verify will stop unless the raw logs materialize under `.planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/flk-04/`. The auditor stays strict — no manufactured green. Logged to the broken-windows ledger as an unmet-truth.
- No other issues; both verify chains printed their gates on first full run after the fixes (`AUDIT_TOOL_OK`, `AUDIT_TEST_OK`, `ESLINT_BOTH_OK`).

## Known Stubs

None. The stub-pattern scan hit only TAP `todo` counter vocabulary (a TAP summary field name), not placeholder code. Every output is fully wired: both output files are written on every run, refusals carry reasons, and no component receives empty or mock data.

## User Setup Required

None - no external service configuration required (zero installs, node: built-ins only).

## Next Phase Readiness

- 167-05 can declare the `audit-sc1` verb in `scripts/qualify.mjs` and lazily resolve this module's `main` (the leading-verb-token drop contract is implemented and tested).
- 167-10 can seal `scripts/qualify/audit-sc1.mjs` + `test/qualify-audit.test.mjs` bytes; 167-13 can run the pinned CLI unchanged.
- 167-11's batch rows must record `rawPath` + `rawSha256` (or `stdoutPath`/`raw.sha256`) and, for the `167-requal-*` cohorts, their candidate SHA — the auditor refuses batch-cohort rows that don't key to `--candidate` (T-167-24).
- Open dependency: the 163 raw-log gap above (see Issues Encountered + broken-windows ledger).

## Self-Check: PASSED

- `scripts/qualify/audit-sc1.mjs` exists on disk; `test/qualify-audit.test.mjs` exists on disk.
- Commits `516a7369`, `9ab1eaa6`, `762ddcb9`, `4c8325d8` all found in `git log --all`.
- Task 1 verify chain re-run green (`AUDIT_TOOL_OK` + `CHAIN_OK`); Task 2 chain green (`node --test` 9/9 pass, `AUDIT_TEST_OK` keyword+rejection grep, eslint clean on both files).
- Repo-wide gates: `npm run lint` exit 0, `npm run format:check` exit 0.
- Commits measured via the plan ledger `$(git rev-parse --git-dir)/gsd-plan-head-before-167-09`: `git rev-list --count 17b0ee42..HEAD` = 4 (plan_head_before `17b0ee42`, plan_head_after `4c8325d8`).
- `scripts/qualify.mjs` untouched (file still absent — owned by 167-05).

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*
