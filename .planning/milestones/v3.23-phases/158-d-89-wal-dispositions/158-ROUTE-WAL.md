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

## Observed outcomes (append-only) — Phase 158 replay (2026-12-07)

Cohort separation (D-06/D-10): these are the **fresh Phase 158 replay** results,
reported separately from the 40 historical qualifying + 4 historical controls
(provenance only, never blended — see `158-HISTORICAL.md` §B). Classification is per
invocation by the external validator (`classifyWalBatch` recomputing every row from
operands); green TAP alone never decides (D-07).

### WAL-SEQ — sequential launch (Task 158-03-01)

- Invocation: driver `wal-replay --shape sequential`, sealed recipe `WAL-SEQ` (exact env
  `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0`,
  fresh absolute initially-nonexistent `GSD_WAL_TRACE_OUT`), 600 s outer watchdog (never
  fired), cross-lane lock held, no lingering processes.
- Source identity: intent recorded at head `27a568ca`; protected-source seals revalidated
  at reservation (manifest drift check passed).
- Raw evidence (hash-linked, immutable): `evidence/wal/raw/WAL-SEQ/` — `stdout.tap`
  sha256 `cb6624164d74dc6f5be0e3d4a208ba9d5a39eef5bb8a299d720c119cb0ae3c60`,
  `stderr.txt` sha256 `e3b0c442…` (empty),
  `wal-trace-runs.jsonl` sha256 `e4cdbe97e690bfe447ddb4cdd01d04f9cbd6ca20ec9e94caedc8bf149cff942d`;
  immutable copy at `evidence/wal-trace-runs.jsonl` (identical hash).
- Result: exit 0, duration 81.5 s. Verdict **`complete-qualifying-negative`** —
  20/20 qualifying normals, 0 reproductions, 0 invalid, 0 missing (runs 1..20 in order,
  distinct DB paths, uniform runtime node v24.21.0 / sqlite 3.53.4).
- Audit: `audit-wal --stage batch` → `AUDIT_WAL_OK`, exit 0 (commit `8aeeaff1`).

### WAL-PAIR — the exact Phase 147 paired load shape (Task 158-03-02)

- Invocation: driver `wal-replay --shape paired`, sealed recipe `WAL-PAIR`
  (`node --test --test-concurrency=2 test/wal-visibility-trace.test.mjs
  test/group-mappings-api.test.mjs`, same pinned four WAL variables, fresh absolute
  initially-nonexistent `GSD_WAL_TRACE_OUT`), 600 s outer watchdog (never fired), no
  lingering processes.
- Source identity: intent recorded at head `8aeeaff1` (evidence-only delta since WAL-SEQ;
  protected-source seals revalidated at reservation).
- Raw evidence (hash-linked, immutable): `evidence/wal/raw/WAL-PAIR/` — `stdout.tap`
  sha256 `4f44e47123941d8ec9b40cb2837b72914f0fd12fee0fe787e7bc9cd8c5462c50`,
  `stderr.txt` sha256 `e3b0c442…` (empty),
  `wal-trace-runs.jsonl` sha256 `e924dcb07f173b4babd10189aaed943d3e7369e0051802d12b9dddb2809f1260`;
  immutable copy at `evidence/wal-trace-runs-concurrency2.jsonl` (identical hash).
- Sibling completion — **independently proven from the raw tap**: the ledger's heuristic
  field reads `sibling-tests-NOT-visible-in-tap` because the spec reporter prints no file
  names; the tap itself proves both files ran — `ℹ tests 31 / pass 31 / fail 0 /
  skipped 0`, comprising the 30 ✔ `group-mappings-api` test names (the sibling suite
  registers exactly 30 tests) plus ✔ `WAL visibility trace: 147 held-upload replay,
  fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20) (75975.9 ms)`.
  Paired is a **launch shape only** — no per-iteration overlap is claimed or measured.
- Result: exit 0, duration 81.1 s. Verdict **`complete-qualifying-negative`** —
  20/20 qualifying normals, 0 reproductions, 0 invalid, 0 missing.
- Audit: `audit-wal` (replay+route) → `AUDIT_WAL_OK stage=replay rows=6`, exit 0.

### DEC-158-WAL — explicit final decision (predeclared bounded-negative branch, P6/P7)

- Evidence basis: **20 + 20 = 40 new qualifying normals** — both launches
  `complete-qualifying-negative`; every row operand-revalidated (`classifyWalRow`):
  `writerApiConfirmedRow === true` / `writerApiConfirmedCount === 1`, fresh cross-process
  reader count 1, held-snapshot (`heldMode: tx`, `baseline === heldReRead === 0`,
  `afterTxEnd === 1`) and rollback controls valid and clean, post-hoc checkpoint rows
  present, finite ordered timings, DB/WAL/SHM identity accounted. Zero invalid rows, zero
  missing rows, zero retries, zero refunds of any attempt.
- Decision: **permanent bounded non-fix — the full Phase 147 signature is NOT REPRODUCED
  under these exact conditions (local machine, anchor-equivalent bytes, node
  v24.21.0 / sqlite 3.53.4, 20 sequential + 20 concurrency-2 paired with
  group-mappings-api). NOT fixed; no candidate exists; zero proof credit on the negative
  lane (P6/P7).** No runtime-side qualification opens; no fix ships.
- Cause class (exactly one, P7): **`environment-class`** — confidence **high**; basis:
  the two complete-qualifying negative batches above (40/40 valid normals).
- Standing Phase 151 watch trigger, verbatim (canonical unquoted form; punctuation
  preserved): if any future CI run shows a fresh cross-process reader missing a
  writer-API-confirmed committed row, run the standing harness on the same machine/CI
  runner before any adapter change; never label such a finding "probably fixed"
- **Full local recurrence of the same signature is actionable too** — this decision does
  not retire the standing watch; it remains active after this phase. This decision never
  claims "probably fixed" and never applies a checkpoint as a remedy.
- Scope: STO-02 stays closed (no adapter change re-litigated); no db-adapter, pg/schema,
  standing-harness or default-off skip-flag change; zero product source edits in this
  decision.

### Observed — WAL TERMINAL closure (2026-12-07T00:54:30Z, Task 158-04-02)

- **Independent terminal record sealed** (never inferred from D-89 or exit codes): the
  predeclared bounded-negative branch is admitted — **40 separately accounted valid new
  normals** (WAL-SEQ 20/20 + WAL-PAIR 20/20, zero reproductions, zero invalid, zero
  retries, verdicts operand-recomputed from `wal-trace-runs.jsonl` rows) — so
  **DEC-158-WAL closes as a permanent bounded non-fix**: `candidateSha=null`,
  `proofCredit=none`, **zero qualification invocations** (`qualify` never invoked on
  lane wal — no red/green/proof/guards slots exist), **no runtime edit** (db-adapter.mjs,
  pg/schema, server.js runtime paths, the standing harness and the named default-off
  skip all untouched; STO-02 stays closed).
- Cause class (exactly one, P7): `environment-class`, confidence **high** — basis = the
  two complete-qualifying negative batches (raw hash-linked: WAL-SEQ stdout
  `cb662416…3c60` / jsonl `e4cdbe97…942d`; WAL-PAIR stdout `4f44e471…2c50` / jsonl
  `e924dcb0…f1260`; attempts ledger `3c3800d1…d4770`).
- Standing Phase 151 watch trigger, verbatim (canonical unquoted form; punctuation
  preserved; also sealed in the closure-record `trigger` field): if any future CI run
  shows a fresh cross-process reader missing a writer-API-confirmed committed row, run
  the standing harness on the same machine/CI runner before any adapter change; never
  label such a finding "probably fixed"
- **Full local recurrence of the same signature remains actionable; the standing watch
  is NOT retired.** This decision never claims "probably fixed" and never applies a
  checkpoint as a remedy.
- Audit: `driver.mjs audit-wal --stage terminal` → `AUDIT_WAL_OK stage=terminal rows=6`
  (exit 0; protected-source identities revalidated in the same gate).
