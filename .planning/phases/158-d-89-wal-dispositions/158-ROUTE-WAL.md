# 158-ROUTE-WAL.md — WAL-02 scoped replay route (Phase 158)

Frozen (predeclaration): 2026-12-06, before the first replay invocation. Canonical protocol:
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
(cited verbatim per P8). Historical provenance: [158-HISTORICAL.md](158-HISTORICAL.md)
(Section B — the 40 historical qualifying + 4 historical controls are provenance only and
never enter any new denominator). Driver: `diagnostics/driver.mjs` (recipes sealed in
`diagnostics/manifest.json`; the standing harness `test/wal-visibility-trace.test.mjs` is
invoked, never modified; STO-02 stays closed — no adapter change is re-litigated here).

route: pending-replay (20 sequential + 20 concurrency-2, then the explicit final decision)

## Predeclaration (frozen before the first invocation)

### Launch recipes (exact, sealed in the manifest)

- `WAL-SEQ` — sequential:
  `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<unique absolute initially nonexistent> node --test test/wal-visibility-trace.test.mjs`
- `WAL-PAIR` — the exact 147 load shape:
  `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<unique absolute initially nonexistent> node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs`
- Each invocation carries a **600 s outer watchdog** (a 120 s file limit is never used
  as the whole-replay budget); partial evidence is preserved on failure; output
  destinations are unique, absolute, initially nonexistent and never overwritten.
- Campaigns run serially (cross-lane execution lock); paired load is a **launch shape**,
  not proof of per-iteration overlap — sibling completion is recorded, overlap is
  reported only if measured.

### Decision bar (D-07 — full 147 signature, no looser bar)

- **Reproduction** = writer-API-confirmed committed row (`writerApiConfirmedRow === true`,
  `writerApiConfirmedCount === 1`) + a fresh cross-process reader NOT seeing it
  (`freshReader.count === 0`) + held-snapshot and rollback controls behaving as expected.
  Checkpoint rows are captured post-hoc only, never applied as a remedy. NORMAL WAL
  snapshot staleness is already explained by 151 and is **not** a defect; "any reader
  miss" is never the bar.
- Validation recomputes every verdict from operands (`classifyWalRow`/`classifyWalBatch`):
  writer-unconfirmed, dirty markers, control failures, misordered/missing evidence,
  duplicate/stale/truncated/malformed rows and inconsistent flags are **separate
  classes** — never clean negatives. A valid fresh-count-0 miss is a reproduction **even
  when TAP is green**; count 1 with valid controls is a qualifying normal.
- Classification is per invocation (one invocation ≠ 20 isolated proof processes).

### Explicit final decision (predeclared both ways)

- **Bounded negative** is supported ONLY by **20+20 valid normals** (both batches
  complete-qualifying): disposition = not reproduced under these exact conditions, no fix
  shipped, with the standing Phase 151 trigger verbatim (canonical unquoted form follows):
  if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed"
- **Qualifying miss** → runtime-side cause isolation before any remedy (never the
  db-adapter — STO-02 closed; never schema/pg code); if only an out-of-scope remedy is
  supported, the evidence is recorded and the gap escalated immediately.
- Partial or control-invalid runs are not an honest 40-run negative — stop and surface
  the gap. Zero P2 credit on the negative lane. Runtime isolation is predeclared for a
  qualifying miss (isolated one-run invocations with distinct raw outputs and no extra
  load sibling).

### Evidence layout (D-09/D-10)

- Lane ledger: `evidence/wal-attempts.jsonl`; raw per launch: `evidence/wal/raw/<id>/`
  (immutable copies + SHA-256 linkage). The D-89 lane stays fully distinct — cross-lane
  credit is refused.
- New results are reported **separately** from the 40 historical qualifying replays.

## Attempt ledger

Append-only via `evidence/wal-attempts.jsonl`. Human-readable summary rows are appended
below the marker as they close.

<!-- observed-outcomes: append-only below this line -->
