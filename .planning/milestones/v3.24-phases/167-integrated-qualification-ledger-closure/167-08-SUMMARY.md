---
phase: 167
plan: 08
subsystem: qualification-tooling
tags: [pg-contrast, dual-engine, d-08, redaction-audit, dsn-env-only, sealed-tool, qual-01]
requires:
  - 167-05 dispatch contract (qualify.mjs verb `contrast`, main(argv) verb-token drop — resolved lazily)
  - 167-DECISION-Q3.md `Runs:`/pair-line shape (written by 167-12's checkpoint, parsed at batch time)
  - 165 budgets.pgContrastRuns + 161/165 contrast-cell recipe (GSD_WAL_TRACE harness env contract)
  - eslint.config.js scripts/**/*.mjs Node-globals block (167-01)
provides:
  - scripts/qualify/pg-contrast.mjs — the sealed-by-Wave-1 dual-engine contrast batch tool (predeclared table or refuse, DSN env-only, declaration rows before observations, not-exercisable honest alternative, --audit-redaction leak scan)
  - test/qualify-contrast.test.mjs — offline deterministic suite (6 cases) proving every refusal path with zero PostgreSQL and zero real-evidence-tree contact
  - 167-12 can run the batch (and the audit) without editing any non-planning byte after the seal
affects:
  - 167-12 (runs the batch + the audit through this exact CLI; owns contrast.jsonl consumption)
  - 167-11 (its FLK artifacts fall under the same --audit-redaction scan)
  - 167-10 (asserts every declared qualify verb resolves — `contrast` now has its target module)
tech-stack:
  added: []
  patterns:
    - Named-error refusal contract (DeclarationError) — a post-hoc contrast table is structurally impossible
    - DSN-env-only discipline carried verbatim from copy-sqlite-to-pg.mjs (env read, lazy `pg` import, code-only error reasons, kinds-only audit output)
    - stdio captured as *.jsonl so the redaction audit scans it
key-files:
  created:
    - scripts/qualify/pg-contrast.mjs
    - test/qualify-contrast.test.mjs
  modified: []
key-decisions:
  - "Observed-row mapping: pair = the declared engine-pair token verbatim; direction = normalized `<source>-to-<target>`; engine = the pair's source engine, which selects the trace backend (replays the proven 161/165 contrast-cell recipe GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_BACKEND=<source>)"
  - "Rows file pinned to <out>/contrast.jsonl — 167-12's verify reads it there; the tool owns the single append"
  - "Candidate-vs-HEAD mismatch is recorded (headMatchesCandidate in contrast-summary) as evidence, never a refusal — the seal→batch sequencing in 167-12 must not be deadlocked by a hard check"
  - "pg probe failure rows carry err.code only, never err.message — no connection detail can reach a row or stdout (T-167-20)"
  - "stdio capture is a *.jsonl artifact so --audit-redaction scans what the harness child actually printed"
requirements-completed: [QUAL-01]
duration: 5 min
completed: 2026-12-09
status: complete
commits: 2
plan_head_before: b03474a680193f5d19312b5edf0c3ef685a6a862
plan_head_after: 091e9d0234eaee0868a31575501b6e24d0637984
estimate:
  tokens: 24800
  tasks: 2
actuals:
  tokens: 6410
  tasks: 2
  commits: 2
coverage:
  - id: D1
    description: "pg-contrast.mjs refuses an undeclared table: parseDeclaration throws a named DeclarationError when the `Runs:` line is absent or the pair-line count disagrees with it, and the CLI writes zero rows on refusal"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(a) a decision file with no Runs: line is refused — non-zero exit, no rows written"
        status: pass
      - kind: other
        ref: "PG_CONTRAST_TOOL_OK chain (node -e import: exports, declaration parse, no-Runs throw, scanner shapes, no false positive)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Declaration rows (kind:contrast-declaration) are appended before any observation row, one kind:contrast row per declared run plus a final contrast-summary; with no PG env every declared run is recorded not-exercisable with a non-empty reason and the tool exits 0 (D-08 honest alternative)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(b) a well-formed declaration writes declaration rows before any contrast row"
        status: pass
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(c) with no PG env, one not-exercisable row per declared run, each with a reason, exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "DSN env-only discipline + redaction audit: the DSN is read only from POSTGRES_TEST_URL/GSD_WAL_TRACE_PG_URL (never argv, never a row, never stdout — grep gate + test e), and --audit-redaction exits 1 on a DSN-bearing or uuid-bearing artifact, 0 on a clean one, printing file names and match kinds only (test d)"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(d) --audit-redaction exits 1 on poisoned artifacts and 0 on a clean one, kinds only"
        status: pass
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(e) a DSN supplied through env never reaches stdout, stderr or any row"
        status: pass
      - kind: other
        ref: "grep gate: ! grep -nE \"argv\\[[0-9]+\\].*(postgres|POSTGRES_TEST_URL)\" scripts/qualify/pg-contrast.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Offline deterministic suite (6 cases, spawnSync with explicit whitelist env) green in the ordinary gate with no PostgreSQL and no real-evidence-tree contact; scoped eslint + prettier green on both new files"
    requirement: QUAL-01
    verification:
      - kind: unit
        ref: "test/qualify-contrast.test.mjs#(f) a run batch without --out exits 2 with the usage line; --audit-redaction takes an explicit --out"
        status: pass
      - kind: other
        ref: "node --test test/qualify-contrast.test.mjs → 6/6 pass, 0 fail, 0 skipped; npx eslint + prettier --check green"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live dual-engine batch at the sealed candidate (PG-reachable path: pg probe via lazily imported driver, one proven contrast-cell harness run per declared pair, per-run artifact + sha256 rows)"
    requirement: QUAL-01
    verification: []
    human_judgment: true
    rationale: "Per plan design the ordinary-gate suite must not need PostgreSQL, so only the refusal/not-exercisable alternative is proven offline; the PG-reachable path is exercised by 167-12 at the sealed candidate using this exact CLI"
---

# Phase 167 Plan 08: PG Contrast Tool Summary

**Sealed-by-Wave-1 dual-engine contrast batch tool (`scripts/qualify/pg-contrast.mjs`) that refuses an undeclared table, reads the DSN from env only, writes declaration rows before observations, records not-exercisable-with-reason when PG cannot be started, and audits its own artifacts for DSN/uuid leaks — proven offline by a 6-case suite that needs no PostgreSQL.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-09T10:10:42Z
- **Completed:** 2026-12-09T10:15:24Z
- **Tasks:** 2
- **Files modified:** 2 (both created)

## Accomplishments

- **Task 1 — `scripts/qualify/pg-contrast.mjs`:** the D-08 batch tool. `parseDeclaration(text)` extracts the `Runs: <n>` count plus one entry per declared pair line (engine pair + what it discriminates) and throws a named `DeclarationError` when `Runs:` is absent or the pair-line count disagrees — a post-hoc table is structurally impossible, and the CLI writes zero rows on refusal. `scanForSecrets(text)` returns the offending matches for a raw uuid-shaped 36-char id and for `postgres(ql)://user:pass@`. Run batch (`--decision/--candidate/--out`, all mandatory): appends `kind:'contrast-declaration'` rows BEFORE any observation row, reads the DSN ONLY from `POSTGRES_TEST_URL`/`GSD_WAL_TRACE_PG_URL`, lazily imports `pg` only when a DSN is present, probes the server, and on absence/unreachability records per-run `{kind:'contrast', status:'not-exercisable', reason}` and exits 0 — never a silent skip, never a fabricated pass. When PG is reachable it replays the proven 161/165 contrast-cell recipe per declared run (one `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_BACKEND=<source> node --test test/wal-visibility-trace.test.mjs` child), appending `{engine, pair, direction, observed, exitCode, artifact, sha256}` rows plus a final `contrast-summary`. `--audit-redaction` scans every `*.jsonl`/`*.md` under `--out` (default: the 167 phase evidence dir, resolved from the pinned glob) and exits 1 on any hit, printing file names + match kinds only. Run batch without `--out` exits 2 with the usage line. `invokedDirectly` guard keeps the module import-safe; `main(argv)` drops a leading `contrast` token per the 167-05 dispatch contract.
- **Task 2 — `test/qualify-contrast.test.mjs`:** 6 offline cases in `mkdtempSync` temp dirs, driven through `spawnSync(process.execPath, [tool, …])` with an explicit whitelist env (no ambient variable can leak in): (a) no-`Runs:` refusal with zero rows written; (b) declaration rows before any contrast row with the count matching `Runs:`; (c) one not-exercisable row per declared run with a reason, exit 0; (d) audit exit 1 on a DSN-bearing and on a uuid-bearing artifact, 0 on a clean one, match text never printed; (e) a DSN supplied through env never reaches stdout, stderr or any row; (f) run batch without `--out` exits 2 with the usage line while the audit accepts an explicit `--out` (its no-`--out` default asserted only through the usage text, never exercised against the real evidence tree).

## Verification Results

- `node --test test/qualify-contrast.test.mjs` → **6/6 pass, 0 fail, 0 skipped** with no PostgreSQL available (ambient env verified free of `POSTGRES_TEST_URL`/`GSD_WAL_TRACE*`).
- Task 1 verify chain → `PG_CONTRAST_TOOL_OK` + grep gate (`argv[N]` never reads a postgres-ish source) + `node --check`.
- Live refusal spot-checks (plan-level): undeclared table → non-zero exit, zero rows; well-formed declaration → declaration row precedes the observation row, not-exercisable rows carry reasons; poisoned audit target → exit 1.
- Scoped `npx eslint` on both new files → exit 0; `npx prettier --check` → clean (167-02's format gate stays closed).
- `scripts/qualify.mjs` untouched by this plan (the `contrast` verb is declared in 167-05 and resolves lazily — two plans never write one file).

## Files Created/Modified

- `scripts/qualify/pg-contrast.mjs` - the dual-engine contrast batch tool (declaration parser, D-08 not-exercisable path, DSN-env-only discipline, per-run harness recipe, redaction audit)
- `test/qualify-contrast.test.mjs` - offline deterministic suite proving every refusal and leak path in temp dirs

## Decisions Made

- Observed-row mapping fixed (the Q3 decision file does not exist yet — its `Runs:`/pair-line shape IS the contract): `pair` = the declared engine-pair token verbatim, `direction` = normalized `<source>-to-<target>`, `engine` = the pair's source engine (the trace backend), `discriminates` rides along as metadata.
- Rows file pinned to `<out>/contrast.jsonl` — 167-12's verify reads it exactly there; the tool owns the single append.
- Candidate-vs-HEAD mismatch is recorded (`headMatchesCandidate` in `contrast-summary`) as evidence, never a refusal: a hard check could deadlock 167-12's seal→batch sequencing if the seal record is committed after the candidate is frozen.
- pg probe failure rows carry `err.code` only, never `err.message` — no connection detail can reach a row or stdout (T-167-20).
- Harness-child stdio is captured as a `*.jsonl` artifact so `--audit-redaction` scans what the harness actually printed.
- Harness child env is a filtered copy (`POSTGRES_TEST_URL`/`DB_URL`/`GSD_WAL_TRACE*` stripped, recipe vars set explicitly); the DSN is forwarded only to pg-backend children, only via env.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Block comment terminated early by a `*/` inside a glob literal**
- **Found during:** Task 1 (first `node --check`)
- **Issue:** The header comment contained `.planning/phases/167-*/evidence/`; the `*/` inside the glob terminated the block comment at `167-*`, producing a SyntaxError at line 29 — the same failure mode 167-01 hit.
- **Fix:** Rewrote the comment prose to describe the default audit directory in words (the literal glob stays in the `DEFAULT_AUDIT_GLOB` string constant and the usage template, where it is safe).
- **Files modified:** scripts/qualify/pg-contrast.mjs
- **Verification:** `node --check` clean; full Task 1 verify chain green after the fix.
- **Committed in:** 60c3f4fb (Task 1 commit)

**2. [Rule 1 - Bug] `no-useless-assignment` on the audit's fallback list initializer**
- **Found during:** Task 1 (scoped eslint)
- **Issue:** `let matches = []` before the `globSync` try/catch was dead in both paths (both branches reassign), an eslint error.
- **Fix:** Restructured into a `defaultAuditDir()` helper returning the resolved directory or `null`.
- **Files modified:** scripts/qualify/pg-contrast.mjs
- **Verification:** scoped eslint exit 0; full Task 1 verify chain re-run green.
- **Committed in:** 60c3f4fb (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs). **Impact:** none on plan semantics — comment wording and dead-initializer restructuring only; both surfaced through the task's own verify chain before commit.

## Issues Encountered

- Prettier flagged the initial formatting of both files; scoped `npx prettier --write` applied and both files now pass `--check` (keeps 167-02's format gate closed). Routine compliance, not a deviation.

## Known Stubs

None — the tool's not-exercisable path is D-08's designed honest alternative, not a stub; the PG-reachable batch path is fully implemented and exercised by 167-12 at the sealed candidate (tracked as coverage D5, human judgment deferred there).

## Authentication Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 167-12 can run the batch without editing any non-planning byte after the seal: `node scripts/qualify/pg-contrast.mjs --decision <Q3 decision> --candidate <sealed sha> --out <phase evidence dir>` then `node scripts/qualify/pg-contrast.mjs --audit-redaction` (default dir covers 167-08/11/12 artifacts).
- The `contrast` verb of `scripts/qualify.mjs` (declared in 167-05, not yet written at execution time) resolves to this module via the pinned `main(argv)` verb-token-drop contract.
- QUAL-01 stays open (declared by many sibling plans) — the shared-ID gate correctly left it unmarked; this plan closed only its tooling component.

---
*Phase: 167-integrated-qualification-ledger-closure*
*Completed: 2026-12-09*

## Self-Check: PASSED

- Both created files exist on disk: `scripts/qualify/pg-contrast.mjs`, `test/qualify-contrast.test.mjs`.
- All three commits found: `60c3f4fb` (feat, Task 1), `091e9d02` (test, Task 2), `cb382e84` (docs, plan metadata) — `git log --grep 167-08` returns all three.
- Frontmatter measured facts: `commits: 2` = `git rev-list --count b03474a6..091e9d02`; `plan_head_before`/`plan_head_after` recorded from the on-disk ledger.
- Acceptance re-run: Task 1 verify chain (`PG_CONTRAST_TOOL_OK` + grep gate), Task 2 verify chain (`PG_CONTRAST_TEST_OK` + forbidden-reference gate), plan-level V1–V5 all PASS (recorded above).
- Evidence-tree isolation re-asserted post-commit: the suite contains no reference to the real phase evidence rows file.
- Broken-windows ledger: no stubs, skipped tests, or unrun verify commands — nothing to append to `.planning/WINDOWS.md`.
