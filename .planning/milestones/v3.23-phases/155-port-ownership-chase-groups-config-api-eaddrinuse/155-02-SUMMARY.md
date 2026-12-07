---
phase: 155
plan: "02"
subsystem: evidence/diagnosis-route
tags: [flk-03, eaddrinuse, port-ownership, bounded-diagnosis, p6-stop, owner-review, keep-open, wave-blocked]
requires:
  - 155-01 (capture overlay, sidecar sampler, driver diagnose/audit-diagnosis, calibration)
  - 154-evidence-intake-proof-protocol (PROTOCOL.md P1–P9, D-14 bounded stop)
  - FLK-03.md red record + 155-HISTORICAL.md (indeterminate classification)
  - anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537 (byte-equivalence invariant)
provides:
  - evidence/attempts.jsonl (append-only diagnosis manifest: 17 attempts, 51 rows)
  - 155-ROUTE.md (route: owner-review frozen at the P6/D-14 stop + recorded keep-open owner decision)
  - 15 immutable per-attempt slot files (evidence/diagnosis-diag-c*-iso-*.jsonl)
  - cycle-1 full-suite negative result at anchor bytes (3384/3351/0/33 exit 0, byte-identical to the Phase 153 reference)
affects:
  - 155-03 (BLOCKED — audit-diagnosis --require-route intentionally exits nonzero ROUTE_BLOCKED; cannot advance until the chase reopens or is replanned)
  - Phase 159 close-out (consumes the route/decision as an unresolved, owner-adjudicated record)
tech-stack:
  added: []            # T-155-SC: zero packages; Node built-ins + preinstalled ss only
  patterns:
    - predeclared two-cycle diagnosis budget with driver-enforced caps (15/cycle, 30 total isolated; 1 loaded/cycle)
    - occupied-port control shape explicitly excluded from serving as a deterministic red
    - append-only route decisions; audit joins evidence links from -raw rows instead of rewriting rows
key-files:
  created:
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/evidence/attempts.jsonl
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/evidence/diagnosis-diag-c1-iso-01..10.jsonl
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/evidence/diagnosis-diag-c2-iso-11..15.jsonl
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-02-SUMMARY.md
  modified:
    - .planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs (two Rule-1 fixes: dispatch argv, audit evidence-link join; no helper/runtime bytes)
decisions:
  - route: owner-review frozen at the bounded stop (2 completed cycles, no named mechanism; earlier than the 30-isolated cap)
  - the two loaded-replay EADDRINUSE events are the designed T-147-01 decoy refusal (occupied-port control shape) — never a red
  - unknown ≠ zero: 41 partial-coverage samples and per-isolated-attempt observer limits recorded, never zeroed
  - owner decision keep-open (option 3) recorded with reference/date; no exception granted, no proof credit, helper bytes unchanged
metrics:
  duration: ~1h05m (executor sessions, excluding the human checkpoint wait)
  completed: 2026-12-06
  tasks: 2
status: complete
commits: 4
plan_head_before: f3d0346d1ddf1e265f121408e1627591bedf4cd6
plan_head_after: e708d7f215b6aa4c56230ac62bc373cd53d20c6d
actuals:
  tasks: 2
  commits: 4
  note: keep-open leaves Phase 155 Wave 3 (155-03) intentionally blocked; the proof batch reserve (155-03 prerequisite) must NOT be created while the route is blocked
---

# Phase 155 Plan 02: Bounded Port-Ownership Diagnosis & Route Summary

Spend-only-the-calibrated-budget diagnosis of FLK-03: 2 loaded replays + 15 traced
isolated attempts under the predeclared P6/D-14 caps, **zero leakage instances in
722 boots**, no mechanism, `route: owner-review` frozen at the bounded stop, and the
immediate @jmaillot checkpoint resolved as **keep-open** — the chase stays open and
Phase 155 Wave 3 is intentionally blocked.

## What Was Built

**Task 1 — bounded replay + isolated attempts + route (commits 39ae2c03, c1f0f32f, 8737f001, e708d7f2)**
- Predeclaration recorded before the first invocation (cycle caps, stop rule,
  anchor-equivalent attestation with overlay hash recorded separately). The main
  working tree is the anchor-equivalent checkout (`git diff --exit-code 91f0fc8f… -- . ':!.planning'` clean at every run).
- **Cycle 1 loaded replay** (`test/*.test.mjs`, conc 2, 534s): exit 0 —
  **3384/3351/0/33, byte-identical to the Phase 153 pre-chase gate reference**
  (measured at feefd23b, separately attributed, not a fresh claim about that SHA);
  the historical-red named case passed at 885ms under full load.
- **Cycle 2 loaded replay** (groups-config + group-mappings subset, 20s): exit 0,
  no EADDRINUSE; **worker overlap proved** in the event stream (two workers with
  intersecting boot windows, 29 + 8 boots).
- **15 isolated exact-name attempts** (10 c1 + 5 c2, within the 15/cycle and 30
  total caps): all TAP-qualified passes; NOT proof credit.
- **The only two EADDRINUSE events** (one per loaded replay, ports 46633/40813):
  fully attributed to the designed T-147-01 decoy refusal
  (`group-mappings-api.test.mjs:427` holds the port; the owned-readiness gate
  rejects `/did not start/`; `assert.rejects` passes as designed). Occupied-port
  control shape — excluded from serving as a red by the plan.
- **Counts (separate counters, unknown ≠ zero):** complete 17/17 attempts;
  leakage **0** (no stale holder / predecessor-pending / live-sibling / external
  owner in 722 boots); unknown: 41 ss→/proc start-race samples (classified
  inaccessible, never counted as owner) + per-isolated-attempt observer limits
  (kernel join on 1 of 2 boots; no independent post-exit sidecar sample —
  independent join+release for this exact case exists from the Wave-1 tracer ×3);
  unrun 0; 15 isolated reservations + 1 loaded slot per cycle remain unspent.
- `155-ROUTE.md` freezes the predeclaration, attempt ledger, counts, the archived
  red × replay join (distinctions preserved: indeterminate stays indeterminate),
  the reopening trigger, and the owner decision.
- Two Rule-1 driver fixes (diagnostic tooling only, both surfaced by first real use):
  - **39ae2c03** — `handler(...argv)` spread `--cycle 1` into a string param, so
    every `diagnose` invocation died at `cycle must be 1 or 2` before any ledger
    append (verified: ledger untouched, anchor clean).
  - **c1f0f32f** — `runAttempt` never wrote `traceLinks` on interpreted outcome
    rows (only the paired `-outcome-raw` row carries `rawStorage`), so the audit
    failed all 15 valid isolated attempts; the audit now joins the link by
    attempt id (append-only — no ledger byte rewritten) and `runAttempt` records
    links going forward (Wave-3 proof slots).

**Task 2 — immediate @jmaillot checkpoint (owner-review) → keep-open**
- Blocking-human checkpoint presented with the full attempts log, counts, stop
  condition, coverage/leakage counts, historical+replay links, unknowns, and the
  proposed reopening trigger. **Owner decision: keep-open (option 3),
  @jmaillot, 2026-12-06** — appended to 155-ROUTE.md with reference/date. No
  exception granted; acknowledgement of the missing historical identity does not
  satisfy the locked D-03 bar. No further attempts spent; no immutable row rewritten.

## Verification Results

| Check | Result |
|---|---|
| `driver.mjs audit-diagnosis` | **DIAGNOSIS_AUDIT_OK (loaded c1=1 c2=1; isolated total=15/30)** — after every ledger write, and at close |
| `driver.mjs audit-diagnosis --require-route` (task 2 verify) | **Intentional failure, gate working as designed:** `DIAGNOSIS_AUDIT_OK (loaded c1=1 c2=1; isolated total=15/30)` then `ROUTE_BLOCKED: route=owner-review — owner-review/keep-open cannot advance Wave 3 (PROTOCOL.md P6); an exception cannot earn a fixed result` — **EXIT_CODE=1** (recorded verbatim; not "fixed") |
| `git diff --exit-code 91f0fc8f… -- . ':!.planning'` | clean before, between and after all runs; clean at close (anchor invariant held) |
| Helper/runtime bytes | unchanged — Helper-semantic-change for Phase 156 handoff: **NONE** |
| append-only discipline | attempts.jsonl written intent-before-invocation and raw-outcome-before-interpretation for all 17 attempts; no rerun, no replacement, no rewrite |

## Phase-Blocked Status (Wave 3)

**Phase 155 Wave 3 (155-03) is blocked.** `audit-diagnosis --require-route`
exits nonzero ROUTE_BLOCKED by design for the keep-open route. The 155-03
prerequisites (audit-contrast / reserve-batch / proof / audit-proof /
audit-closure) must NOT be exercised until the chase reopens via the recorded
trigger — a traced same-signature red at anchor-equivalent bytes, or
independently verifiable Phase 149 raw logs (`provide-historical-trace`) — or
until an explicit replan resolves the chase differently.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] driver dispatch rejected every diagnose invocation**
- **Found during:** Task 1 (first `diagnose --cycle 1` dispatch)
- **Issue:** `handler(...process.argv.slice(3))` spread the argv array into
  `cmdDiagnose(args = [])`'s single parameter as a string; `Number('-')` → NaN →
  `cycle must be 1 or 2`, exit 2 before any ledger append.
- **Fix:** pass `process.argv.slice(3)` whole, matching every subcommand's array signature.
- **Files modified:** diagnostics/driver.mjs — **Commit:** 39ae2c03

**2. [Rule 1 - Bug] audit-diagnosis failed all valid isolated outcomes**
- **Found during:** Task 1 (post-attempt audit)
- **Issue:** `runAttempt`'s interpreted outcome rows lacked `traceLinks` (the
  evidence link lives on the paired `-outcome-raw` row's `rawStorage`); the
  audit checked only the interpreted row → 15 false `no trace link` problems.
- **Fix:** audit joins `rawStorage` by attempt id from the `-raw` row
  (append-only, no row rewritten); `runAttempt` records `traceLinks`+`rawStorage`
  on interpreted outcome rows going forward.
- **Files modified:** diagnostics/driver.mjs — **Commit:** c1f0f32f

### Auth gates
None.

## Known Stubs

None. All ledger rows are real runs; no placeholder evidence, no mock outcomes.
(The unspent budget reservations are recorded capacity, not stubs.)

## Threat Flags

None — no new network endpoints, auth paths, file-access patterns or schema
changes; the only writes are `.planning/**` evidence ledgers and private `/tmp`
scratch (T-155-03 mitigations honored: independently joined observations, trace
uncertainty + first outcomes recorded, actual owner sign-off captured).

## Self-Check: PASSED

- FOUND: evidence/attempts.jsonl (51 rows, 17 attempts), 155-ROUTE.md, 15 slot files, 155-02-SUMMARY.md
- FOUND: commits 39ae2c03, c1f0f32f, 8737f001, e708d7f2 (git log verified); measured f3d0346d..e708d7f2 = 4
- FOUND: route audit verbatim — `ROUTE_BLOCKED: route=owner-review — owner-review/keep-open cannot advance Wave 3 (PROTOCOL.md P6); an exception cannot earn a fixed result` (EXIT_CODE=1)
- FOUND: owner decision keep-open recorded in 155-ROUTE.md with reference/date (@jmaillot, 2026-12-06)
- FOUND: anchor diff clean outside .planning at close
