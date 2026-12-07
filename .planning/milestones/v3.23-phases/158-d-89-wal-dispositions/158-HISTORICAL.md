# 158-HISTORICAL.md — Phase 158 shared historical provenance index

Frozen: 2026-12-06 (Wave 0, task 158-01-02). Canonical protocol:
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
(cited verbatim per P8). This file is **provenance-only**: nothing in it is a Phase 158
observation, a new denominator, or credit of any kind (P4/P5/P7). The file's SHA-256 is
sealed in `diagnostics/manifest.json` (`historicalSha256`) and every audit refuses drift.

Separation rule (D-10, P4/P5): historical rows, embedded controls, calibration/synthetic
controls, fresh Phase 158 replays and proof slots are **five distinct cohorts** and are
never blended — not into each other, not into any new denominator.

---

## Section A — D-89 provenance (restore-instance pollDb 60 s timeout)

### A.1 Original red (first attempt, P4)

| Field | Value |
|---|---|
| CI run | `47521563470` |
| Named case | `89-05 DR route phrase matrix` (test/restore-instance.test.mjs, 60 s pollDb site) |
| Failing stage | `pollDb timeout — ` at `timeoutMs: 60000` (ceiling untouched) |
| Commit class | docs-only commit at the time (timing/environment-class, not code-class) |
| Owner/stage/boot identity | **not recorded in cited archive** — unknown metadata stays unknown, never backfilled |
| Source | `.planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md` |

### A.2 Phase 150 honest non-reproduction (all green — provenance, never a clean negative for 158)

| Item | Value |
|---|---|
| Natural watch ×1 | 2026-12-05T20:27:12Z, SHA `fd73aee2`, `node --test test/restore-instance.test.mjs test/restore-routes.test.mjs`, exit 0, 32/32 |
| Isolated ×10 | SHA `fd73aee2`, `node --test --test-name-pattern='89-05 DR route phrase matrix' test/restore-instance.test.mjs`, exit 0 ×10 |
| Concurrency-2 ×3 | SHA `fd73aee2`, `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs test/restore-routes.test.mjs`, exit 0 ×3 |
| Source | `.planning/milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md` |

Greens are observations, never resolution (P4): the red above stays RETAINED.

### A.3 Degraded CI recurrence (provenance-only, never isolation evidence — D-03)

Run `47635835842`, headBranch `main`, attempt 1, `build` job `146038681600`,
head SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. Quoted verbatim from
`.planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md`
§6d, **including the archived ellipses** (unknown payload content stays unknown):

> Error (verbatim from log): `Error: pollDb timeout — {"predicate":"restore_runs row (trigger 'instance') with snapshot_tag === 'pre_restore'","errors":[],"writer":{"row":null,"error":{"message":"db.get is not a function"},…},"reader":{…same…},"dbPath":"/tmp/projects-studio-dr-route-88v1Sy/projects.db","deadlineMs":60000,"ticks":1492}` — the 60 s poll deadline exhausted (1492 ticks), the historical D-89 load/timing signature on the unchanged storage baseline.

Both probe legs degraded (`db.get is not a function` — pre-shim capture); the still-valid
signal (`errors: []` across 1492 ticks) is context only. This bundle is degraded
provenance: it routes nothing by itself and is never isolation evidence.

### A.4 Seam-repair provenance (commit `40d7655a`, verified ancestor of the milestone anchor `91f0fc8f17d33a61ff33d4a0232fbc09da882537`)

The `asReaderApi` shim (test/restore-instance.test.mjs) repaired the probe legs; the
post-repair induced smoke of 2026-12-06 proved the bundle carries `row` + `checkpoint` +
`journal_mode` on both legs (writer `log:19/checkpointed:19` vs reader `log:0`,
`journal_mode: wal`). That smoke is **seam provenance only** — shape validation and
routing evidence, never P1 fail-first and never a Phase 158 measurement.

---

## Section B — WAL provenance (Phase 147 observation + Phase 151 replays)

### B.1 The Phase 147 observation (retained, never deleted)

Phase 147's CI trace
(`.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md:99-103`)
documented a committed `skipped_overlap` row invisible to a cross-process `withDb` read
inside the held-upload window until the server's next checkpoint: **reader
`wal_checkpoint(PASSIVE)` → `log: 0` vs writer `wal_checkpoint(FULL)` → `log: 4,
checkpointed: 4`** (deterministic 5/5 with the hold). This divergence pair is the
reproduction-signature target's provenance — **a threshold reference, never a required
value** of the current harness's terminal-only post-hoc probe (the standing instrument
intentionally emits a single after-observation FULL row).

### B.2 Phase 151 replay archive — 40 qualifying + 4 historical controls, indexed by file, line and invocation

The `run` field **resets** between invocations, so rows are indexed by archive file,
line number and invocation — never by `run` alone.

| Archive file (in `.planning/milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/`) | Lines | Cohort | Invocation | Count |
|---|---|---|---|---|
| `wal-trace-runs.jsonl` (sha256 sealed at freeze) | 1 | historical control (1 of the 1+3 verification set) | Plan 151-01 verification, sequential | 1 |
| `wal-trace-runs.jsonl` | 2–4 | historical controls (3) | Plan 151-01 verification, sequential | 3 |
| `wal-trace-runs.jsonl` | 5–24 | **historical qualifying** (declared 20-run sequential batch, `run` 1..20) | `GSD_WAL_TRACE=1` sequential | 20 |
| `wal-trace-runs-concurrency2.jsonl` | 1–20 | **historical qualifying** (`run` 1..20) | `--test-concurrency=2` paired with `test/group-mappings-api.test.mjs` | 20 |

Totals: **40 historical qualifying + 4 historical controls** (`walHistorical=40+4`),
all `outcome: normal`, fresh reader saw the committed row on every run. Driver constant:
`loadHistoricalWal()` re-classifies all 44 rows on every preflight/audit and refuses if
any row no longer validates or the file bytes drift from the sealed hashes.

### B.3 Cohort boundaries (never blended)

1. **Historical** rows above (A.2/B.2) — provenance only, never a new denominator.
2. **Historical controls** (B.2 lines 1–4) — demo the 1+3 verification shape; never batch members.
3. **Synthetic calibration controls** (`driver.mjs controls`) — spawn nothing, write no campaign rows, carry zero credit.
4. **Fresh Phase 158 replay rows** — new JSONL under `evidence/wal/raw/<LAUNCH-ID>/`, classified by `classifyWalBatch`, distinct DB paths per run.
5. **Proof slots** (only if a fix route opens) — separate qualification ledgers, never mixed with diagnosis.
