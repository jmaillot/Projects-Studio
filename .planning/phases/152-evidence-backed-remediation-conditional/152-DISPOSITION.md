# Phase 152 Disposition — STO-02 Collapse + FLK-02 Retention (Evidence Record, Zero Product Diff)

**Status:** STO-02 branch recorded (Task 1) — FLK-02, watch ledger, criteria table and Phase 153 handoff finalized in Task 2 below.
**Tested SHA:** `4ca6e8747ac33c49a9614915e404c818b26c0854` (= phase-start HEAD `BASE`; no execution commits precede the run)
**Recorded:** 2026-12-06 (UTC)
**Executor:** GSD phase-152 executor (per 152-01-PLAN, D-01–D-05)

---

## 1. Provenance — D-05 fresh-tree harness sanity run

| Field | Value |
|---|---|
| Tested SHA | `4ca6e874` (phase-start `BASE`, combined tree) |
| Run timestamp (UTC) | 2026-12-06T06:59:43Z–06:59:59Z (TAP duration ≈ 24.1 s) |
| Exact command (run exactly once) | `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=5 GSD_WAL_TRACE_OUT="$SCRATCH/runs.jsonl" GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_HELD_MODE=tx node --test test/wal-visibility-trace.test.mjs >"$SCRATCH/tap.log" 2>&1` |
| Exit status | `HARNESS_RC=0` (captured even though green TAP alone is not proof — the JSONL was validated independently) |
| Runtime | Node `v24.21.0`, bundled SQLite `3.53.4` |
| Filesystem | tmpfs (`os.tmpdir()`), block size 4096, ~4.38 GiB free, 913164 inodes free at run time |
| Raw output location | Private out-of-tree scratch dir (`/tmp/opencode/phase152-wal.XPoUv7/`, created with `mktemp -d /tmp/opencode/phase152-wal.XXXXXX`, verified outside the checkout). The scratch path is **not durable evidence**; only the sanitized summary below is retained. No repository artifact was appended and no second gated batch was run. |

### Independent JSONL validation (not TAP-dependent)

All five records parsed and asserted with `node:assert/strict` against the plan's row contract: sequential `run` 1–5, `writerApiConfirmedRow === true`, `writerApiConfirmedCount === 1`, `freshReaderSawCommittedRow === true`, `freshReader.count === 1`, `freshReader.journal_mode === 'wal'`, `rollbackControlClean === true`, `rollbackControl.freshReaderCount === 0`, `outcome === 'normal'`, `heldReader.heldReRead === 0`, `heldReader.afterTxEnd === 1`, `postHocCheckpoint` present. The same validator re-confirmed Phase 151's historical artifacts unchanged (24 + 20 rows). **Result: 5/5 validated, zero reproductions.**

### Five-row summary (writer / fresh / rollback, journal mode, outcome)

| Run | Writer API confirmed | Fresh reader count | Journal mode | Rollback control (fresh count) | Outcome |
|---|---|---|---|---|---|
| 1 | 1 | 1 | wal | 0 | normal |
| 2 | 1 | 1 | wal | 0 | normal |
| 3 | 1 | 1 | wal | 0 | normal |
| 4 | 1 | 1 | wal | 0 | normal |
| 5 | 1 | 1 | wal | 0 | normal |

**Held snapshot control (recorded separately, never part of the visibility verdict):** on all five runs the held read transaction saw `heldReRead = 0` while pinned and `afterTxEnd = 1` once its transaction ended (`heldMode: 'tx'`) — normal WAL fixed-per-read-snapshot semantics, identical to Phase 151's Comparison 2 control.

**Terminal `postHocCheckpoint` diagnostics:** `{busy: 0, log: 0, checkpointed: 0, journal_mode: 'wal'}` on all five runs. These are recorded as terminal evidence only; the committed row was visible to every fresh reader **before** any checkpoint, so no visibility is attributed to the checkpoint operation.

### Post-wave-A data point

Phase 151 refuted application-level WAL invisibility with 40 faithful-replay attempts (zero reproductions). This five-run fresh-tree control confirms immediate committed-row visibility **still holds on the current combined tree** (`4ca6e874`, which includes the post-151 formatting commit `98bde3d1` to the harness), strengthening the collapse against "the tree changed since 151" objections.

---

## 2. STO-02 disposition — selected branch: **no adapter change required**

**Criterion 1: N/A — adapter correction not selected.** STO-01's Phase 151 trace reproduced nothing: `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md:78-85` (Comparison 1: 40/40 faithful-replay attempts show immediate committed-row visibility) and `:108-115` (verdict `refuted` — "reproduction failed at app level"; STO-02 collapses to "no adapter change required"). The corrective branch of ROADMAP criterion 1 never activates because its premise (a reproduced visibility defect attributable to the adapter) is false.

**Criterion 2: MET — "no adapter change required" recorded with Phase 151 evidence + this phase's fresh-tree witness + zero product diff.**

- Evidence: `151-WAL-TRACE-FINDING.md:78-85,108-115`; both historical JSONLs (accounting below); the five-run D-05 witness in §1; zero non-planning diff against `BASE` (§7).
- Current witness: five fresh cross-process readers on the tested tree each saw the writer-API-confirmed committed row immediately (`freshReader.count === 1` before any checkpoint), with a clean rollback negative control on every run (§1).

### Historical evidence accounting (Phase 151 artifacts, read-only)

| Artifact | Rows | Content |
|---|---|---|
| `wal-trace-runs.jsonl` | 24 physical rows | Lines **5–24** are the 20-run faithful-replay primary block (zero reproductions); lines **1–4** are earlier harness-control runs (1 + 3 verification runs) |
| `wal-trace-runs-concurrency2.jsonl` | 20 physical rows | Lines **1–20**, the H-D concurrency-2 faithful replays (zero reproductions) |

That is **44 physical rows total, all `outcome: 'normal'`**, of which **40 are faithful-replay attempts** (20 sequential + 20 concurrency-2) with zero reproductions and 4 are earlier controls. Phase 151's finding cites internally inconsistent totals (`44+20`, `×64`) in some sections; per the plan, this disposition uses the artifact-index accounting above and **does not propagate the conflicting totals nor rewrite Phase 151**.

### H-A status and the Phase 147 watch

- **H-A (commit-boundary race)** — 147's diagnostic compared pending writer state against a correct fresh read — is the reading **best supported** by the evidence (`151-WAL-TRACE-FINDING.md:88-102`); it is **not a proven retrospective reconstruction** (the original 147 trace line is gone).
- **Phase 147's original observation is preserved as a distinct environmental watch** — a committed `skipped_overlap` row invisible to a cross-process read until the writer's next checkpoint, `147-BACKUP-EVIDENCE.md:91-109` — retained verbatim in `151-wal-visibility-reproduction-or-refutation/deferred-items.md:7-13`. It is **not** a D-89 cause, **not** evidence of an adapter defect confirmed by Phase 151, and **not** one of the four Task-2 transient watches. No evidence links the D-89 and WAL investigations.

### Counterfactual — what criterion 1 would have required had reproduction succeeded

The smallest proven adapter-level fix that (a) preserves the existing handle topology, the adapter API surface and the `sqliteOnly` gate; (b) is proven by an independent fresh-reader test from a **separate process** with no test-triggered checkpoint and no writer-shutdown ordering; (c) verifies PostgreSQL behavior **without porting SQLite checkpoint mechanics**; (d) carries blast-radius regression proof for scheduled/manual overlap, export/CLI snapshot integrity, and restore locks/revocation; and (e) measures WAL growth and checkpoint latency if checkpoint policy changed. None of this ships: the defect did not reproduce at the application level, and any such change would add checkpoint pressure to fix a defect that does not exist (`151-WAL-TRACE-FINDING.md:108-115`).

---

*(Sections 3–8 — FLK-02 retention, transient watch ledger, criteria table, zero-diff audit, Phase 153 handoff — are appended by Task 2.)*
