# Phase 168: Qualify-Instrument Review Fixes - Context

**Gathered:** 2026-12-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Resolve the six info-severity review findings (IN-02..07 from the v3.24 Phase 167 REVIEW.md) in `scripts/qualify/` instruments: dead `--require-no-retries` knob (REVIEW-01), unguarded redaction asserts (REVIEW-02), fd leak in `executeSlot` (REVIEW-03), missing spawn timeouts (REVIEW-04), dropped `witness` text in `evaluateCausality` (REVIEW-05), and `parseArgs` flag-value confusion (REVIEW-06). Each fix is pinned by a named regression case in `test/qualify-gate-tools.test.mjs` (122-case suite). Strict scope: REVIEW-01..06 only — adjacent findings (IN-01 duplicate comment, verify-ledger note) are explicitly deferred.

</domain>

<decisions>
## Implementation Decisions

### REVIEW-01 — IN-02 flag disposition (proof-gate.mjs)
- **D-01:** Remove `--require-no-retries` entirely: usage header (lines 17 and 450), `BOOL_FLAGS` (line 471), and `bars.noRetries` (line 539). The retry-marker check stays structural (always applied). Regression case pins that the flag is rejected/unknown and that the usage text no longer lists it. Note: two existing suite cases pass the flag (test/qualify-gate-tools.test.mjs:284, :301) and the `--help` pinned-surface test (:301 area) — these must be updated as part of the fix.

### REVIEW-02 — IN-03 guard shape (lane-runner.mjs)
- **D-02:** Hoisted helper approach: introduce a single helper (e.g. `appendRedacted(rows, row)`) that wraps `assertRedacted` + append with the honest-stop path (report written, exit 1, rows retained). Refactor all six assert sites including the existing load-liveness try/catch at :539 to use it — one behavior, no duplication.

### REVIEW-03 — IN-04 fd closure mechanics (lane-runner.mjs executeSlot)
- **D-03:** Close the parent-side stdout/stderr fds in a `child.once('exit', ...)` handler (`fs.closeSync` on both handles), mirroring the existing SIGKILL timer cleanup style. Regression case: a long-running child shows no per-slot descriptor growth / fds are closed after exit.

### REVIEW-04 — IN-05 timeout policy and values (gate.mjs, pg-contrast.mjs)
- **D-04:** Fixed named constants (not CLI/env configurable). Values: **900_000 ms (15 min)** for the four npm gate commands in gate.mjs (`:287`); **240_000 ms** for the pg-contrast harness spawn (`:243-248`), matching lane-runner's `SLOT_TIMEOUT_MS` value. A SIGTERM (`signal: 'SIGTERM'`) result is recorded honestly as a red/timeout row — the run ends with a verdict, never a hang. Test cases cover both the bounded-timeout behavior and the honest-row recording.

### REVIEW-05 — IN-06 witness rendering (audit-sc1.mjs)
- **D-05:** Witness-first: `evaluateCausality` returns `witness: c.witness` in its result object; `laneMdSection` renders the registry's witness text, falling back to `cause` only when witness is absent. The cause must not appear twice.

### REVIEW-06 — IN-07 parseArgs hardening (audit-sc1.mjs)
- **D-06:** Mirror the other instrument parsers: `parseArgs` rejects a value starting with `--` with a clear fail-fast message (no more consuming a following flag as a flag value). Pinned by a test case.

### Test case conventions
- **D-07:** Per-fix grouping in `test/qualify-gate-tools.test.mjs`: one section per REVIEW-0x with explicit fix IDs in test names (e.g. `REVIEW-01: --require-no-retries is rejected`). One new case per fix (minimum six), easy audit trace fix → case.

### Scope discipline
- **D-08:** Strict REVIEW-01..06 only. IN-01 (duplicated Q7 Route A comment, audit-sc1.mjs:947-950) and the verify-ledger note are out of scope — recorded as deferred, not fixed opportunistically.

### the agent's Discretion
- Exact helper name for D-02 (`appendRedacted` or similar) and its internal structure.
- Exact constant names for D-04 (e.g. `GATE_CMD_TIMEOUT_MS`, harness constant) as long as they are named, greppable module-level constants.
- How the timeout row's "timeout" reason is worded in the rendered output, provided it distinguishes SIGTERM/timeout from ordinary red.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Review findings (source of truth for the six fixes)
- `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/REVIEW.md` — IN-02..07 findings with exact file:line references and suggested fixes; the Info section is the authoritative statement of each defect.

### Requirements and roadmap
- `.planning/REQUIREMENTS.md` — REVIEW-01..06 requirement definitions and QUAL-01 (suite must pass with new cases per fix).
- `.planning/ROADMAP.md` — Phase 168 goal and success criteria.

### Instruments under repair
- `scripts/qualify/proof-gate.mjs` — usage/BOOL_FLAGS/bars (REVIEW-01).
- `scripts/qualify/lane-runner.mjs` — runLane assert sites, executeSlot, SLOT_TIMEOUT_MS precedent (REVIEW-02, REVIEW-03).
- `scripts/qualify/gate.mjs` — spawnSync of four npm commands (REVIEW-04).
- `scripts/qualify/pg-contrast.mjs` — harness spawnSync (REVIEW-04).
- `scripts/qualify/audit-sc1.mjs` — evaluateCausality, laneMdSection, parseArgs (REVIEW-05, REVIEW-06).
- `test/qualify-gate-tools.test.mjs` — 122-case regression suite; existing cases pinning `--require-no-retries` (lines ~284, ~301) need updating with REVIEW-01.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- lane-runner's existing guarded load-liveness row (`:539-545`) — the honest-stop pattern to generalize into the D-02 helper.
- `SLOT_TIMEOUT_MS = 240_000` (lane-runner.mjs:103) — precedent for named timeout constants; pg-contrast reuses the same value.
- Other instruments' `parseArgs` implementations — the `--`-value rejection pattern REVIEW-06 should mirror.

### Established Patterns
- Honest-row philosophy: every instrument failure must end in a written verdict/row + exit 1, never a hang or stack trace — all six fixes preserve this.
- Fixtures-driven CLI tests via `runProofGate` + FIXTURES jsonl files in the test suite.
- Child processes already carry their own internal timeouts (`--test-timeout=120000`); the new outer timeouts bound the instruments themselves.

### Integration Points
- All changes stay inside `scripts/qualify/*.mjs` + `test/qualify-gate-tools.test.mjs`; no server, SPA, or DB surface touched.
- Sealed v3.24 evidence under `.planning/milestones/v3.24-phases/167-*/evidence/` is append-only — nothing in this phase rewrites it.

</code_context>

<specifics>
## Specific Ideas

- REVIEW-01 removal must keep the header text and behavior consistent — the usage line, BOOL_FLAGS, and bars map all change together in one edit pass.
- Test names carry the REVIEW-0x ID verbatim so the fix→case mapping is auditable from the suite output alone.

</specifics>

<deferred>
## Deferred Ideas

- IN-01: duplicated Q7 Route A comment block (audit-sc1.mjs:947-950) — trivial cleanup, deliberately excluded from this phase (D-08).
- verify-ledger UTF-16 prefix comparison defect — owner-gated deferred item from the 167 review, unchanged by this phase.
- Any configurable (flag/env) timeout surface for the instruments — considered and rejected for now (D-04); revisit only if fixed values prove wrong in practice.

</deferred>

---

*Phase: 168-Qualify-Instrument Review Fixes*
*Context gathered: 2026-12-10*
