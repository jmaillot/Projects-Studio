---
phase: 152-evidence-backed-remediation-conditional
plan: 01
subsystem: evidence-disposition
tags: [sqlite, wal, d89, retention, evidence, docs-only]
requires:
  - ".planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md (refutation verdict)"
  - "test/wal-visibility-trace.test.mjs (standing gated harness)"
  - ".planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md (non-reproduction record)"
provides:
  - "152-DISPOSITION.md — single STO-02 + FLK-02 disposition, watch ledger, criteria table, Phase 153 handoff"
  - "REQUIREMENTS.md traceability synchronized (STO-02 Complete/no-adapter-change; FLK-02 annotated diagnosed-and-retained)"
  - "Post-wave-A five-run fresh-tree WAL witness (private scratch, summarized in the disposition)"
affects:
  - "Phase 153 (close-out gate reads the disposition directly; skip-cap reconciliation + escalations routed)"
tech-stack:
  added: []
  patterns: ["provenance-header evidence record (147-BACKUP-EVIDENCE pattern)", "out-of-tree scratch evidence with sanitized in-repo summary"]
key-files:
  created:
    - .planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md
  modified:
    - .planning/REQUIREMENTS.md
    - .planning/ROADMAP.md
    - .planning/STATE.md
decisions:
  - "STO-02 branch recorded: no adapter change required — Phase 151 refutation + 5/5 fresh-tree witness; criterion 1 N/A with explicit counterfactual"
  - "Historical accounting normalized: 44 physical rows (40 faithful attempts + 4 earlier controls), zero reproductions; Phase 151's conflicting totals NOT propagated, Phase 151 NOT rewritten"
  - "FLK-02 diagnosed-and-retained: all four hypotheses UNRESOLVED, red live with instrumentation, escalation to @jmaillot; poll contract re-affirmed 3/0 + 1/2"
  - "Upload-transient isolation explicitly 'not documented' — evidence gap handed to Phase 153 rather than backfilled"
metrics:
  duration: ~21 min
  completed: 2026-12-06
status: complete
actuals:
  tokens: 13500
  tasks: 2
  commits: 2
plan_head_before: 4ca6e8747ac33c49a9614915e404c818b26c0854
plan_head_after: b788688c
commits: 2
---

# Phase 152 Plan 01: WAL Control, No-Change Disposition, D-89 Retention, Phase 153 Handoff Summary

Docs-only evidence disposition: STO-02 recorded "no adapter change required" with a 5/5 fresh-tree WAL witness, FLK-02 closed diagnosed-and-retained with all four hypotheses unresolved and escalation live, four-entry transient watch ledger + skip-cap reconciliation handed to Phase 153 — zero product diff.

## What Was Done

### Task 1 — Fresh-tree WAL control + STO-02 disposition (commit `1bc78f3c`)

- Preconditions verified: Phase 151 finding + both historical JSONLs present and unchanged (24 + 20 rows), working tree free of product deltas, tmpfs with 4.2 GiB free / 913k inodes free.
- `BASE = 4ca6e874` (phase-start SHA, also the tested SHA) recorded; scratch dir `mktemp -d /tmp/opencode/phase152-wal.XXXXXX` created outside the checkout.
- Harness run **exactly once**: `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs` → `HARNESS_RC=0`, ~24.1 s. Scratch path retained in session notes; no second gated batch, no default-path appends.
- JSONL validated **independently of TAP**: 24 historical + 20 concurrency-2 + 5 fresh rows, all passing the plan's row contract (writer-API confirmation ×1, fresh reader count 1 on `wal` journal, clean rollback control, outcome `normal`; fresh rows additionally held 0→1 + terminal `postHocCheckpoint`). **5/5 fresh-tree records: immediate committed-row visibility, zero reproductions.**
- Disposition created with full provenance (tested/base SHA, UTC timestamp, exact command, exit status, Node/SQLite/fs), the five-row summary, held-snapshot control recorded separately, checkpoint diagnostics summarized without visibility attribution, criterion 1 N/A with counterfactual, criterion 2 evidence, historical accounting (40 faithful attempts + 4 earlier controls = 44 rows, all normal), H-A best-supported-not-proven, Phase 147 observation kept as a distinct environmental watch.

### Task 2 — D-89 retention, watch ledger, Phase 153 handoff, zero-diff proof (commit `b788688c`)

- FLK-02 recorded **diagnosed-and-retained** with full provenance: CI run `47521563470`, selector `89-05 DR route phrase matrix`, current case `test/restore-instance.test.mjs:617`, Boot B `pre_restore` poll `:640-660`, instrumentation commits `14561c3a` + `4a58ff6b`; Phase 150 attempt record (1 natural 32/32 + 10 isolated + 3 concurrency-2, no timeout capture); all four hypotheses (`Producer failed/delayed`, `Observer error`, `Wrong run/DB identity`, `WAL invisibility`) individually **UNRESOLVED**; poll-contract greps re-affirmed (`timeoutMs: 60000` = 3/0, `setTimeout(tick, 40)` = 1/2; routes zero is the expected no-match — `pollRestoreCurrent` helper); retained item kept live, next terminal bundle escalates to `@jmaillot`; diagnostic shape/provenance only, no raw data; no reruns or masking.
- Four-entry watch ledger with tracked file:line + upstream citations: groups-config-api `:195` (EADDRINUSE, isolated 8/8), restore-overwrite `:882` (claimed_by, isolated 24/24 + green rerun), restore-overwrite `:1003` (one suite red AND one isolated red, then 3/3 + green rerun), upload `:36` (413, main CI red at `55e62896` vs identical-byte `v3.21.9` tag pass — isolation **not documented**, gap handed to Phase 153). Uniform routing rule: recurrence → chase root-cause-not-mask; silent through close-out → close the watch as environment-class without fix claims. D-89 and the Phase 147 WAL watch are expressly outside this rule.
- Criteria table (D-04): 1 N/A + counterfactual, 2 met, 3 correction N/A + retention applies, 4 N/A + counterfactual (Phase 150 induced smoke explicitly not fail-first proof).
- Phase 153 handoff: intentional default-off WAL skip, wave-A counts 3401/3368/0/33, `≤32 skip cap` reconciliation obligation (compare actual `npm test` enumeration + skip identities; no cap/harness change; no gate-success claim).
- REQUIREMENTS.md synchronized: STO-02 checked + traceability row `Complete — no adapter change required` linked to the disposition; FLK-02 row annotated `diagnosed-and-retained` with the same link; requirement contract text untouched.

## Verification Results

All `<automated>` checks run and green:

1. Historical evidence present, ≥20 lines — OK.
2. Independent JSONL validation of 24/20/5 rows + `HARNESS_RC=0` — OK (re-run end-to-end at the tracer gate; harness NOT re-run).
3. Poll-contract counts exactly `3, 1, 0, 2` — OK.
4. Disposition content greps (both branch verdicts, `@jmaillot`, four UNRESOLVED rows, four watch seams) — OK.
5. Zero-diff audit vs `BASE`: `git diff --check` clean; committed/working-tree/untracked paths restricted to the planning-only allowlist — OK (run pre- and post-commit).
6. REQUIREMENTS traceability greps (STO-02 checked/Complete/linked; FLK-02 checked/Complete/diagnosed-and-retained/linked) — OK.

## Deviations from Plan

None — plan executed exactly as written. (One execution note: the disposition initially ended with a stray blank line at EOF, caught by `git diff --check` in Task 2's audit and fixed before commit — whitespace hygiene, not a behavior deviation.)

**Ledger note:** no stubs, skipped tests, or unrun verifies exist. The upload-isolation evidence gap is plan-directed behavior recorded in the disposition (§4) and routed to Phase 153; a WINDOWS.md append was prepared but **intentionally reverted** because the plan's zero-diff allowlist names only REQUIREMENTS/ROADMAP/STATE + the two 152 docs, and the gap is not one of the ledger's enumerated defect kinds. Phase 153's direct input is the disposition itself, which carries the gap explicitly.

## Known Stubs

None — this phase ships no code.

## Phase 153 Input (single source: 152-DISPOSITION.md)

- §2 STO-02 collapse + §5 criteria table — no re-derivation needed.
- §3 live D-89 item with `@jmaillot` escalation; §4 four-entry watch ledger + upload isolation gap.
- §7 skip-cap reconciliation obligation and escalation routing.

## Self-Check: PASSED

- `152-DISPOSITION.md` exists (committed `1bc78f3c`, extended `b788688c`) — FOUND.
- Commits `1bc78f3c`, `b788688c` present in `git log` — FOUND.
- Post-commit zero-diff audit vs `BASE` green — VERIFIED.
