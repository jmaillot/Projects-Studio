# Phase 151: WAL-Visibility Reproduction or Refutation - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Settle the Phase 147 WAL-visibility observation: either reproduce the divergence (committed row invisible to a fresh cross-process reader until a writer checkpoint) at the application level with a two-process controlled trace, or honestly refute it with a bounded non-reproduction record. Zero product change — pure diagnostic. The finding (either way) is documented with file:line evidence and gates Phase 152's remedy selection. Separate from the D-89 track (Phase 150) unless tracing connects them.

</domain>

<decisions>
## Implementation Decisions

### Trace structure
- **D-01:** Replay → shrink — start with a faithful replay of 147's exact triggering interleaving (held loopback S3 sink, backup scheduler sweep, full-suite concurrency at 2, same boot/handle topology); only after reproduction succeeds, shrink with one-factor-at-a-time variants to isolate the causal factor. Not a factor-matrix-first sweep (risks missing the uncontrolled trigger). — **Reversibility:** reversible
- **D-02:** Refutation bar — a non-reproduction counts as refuted only with: the faithful replay failing to reproduce across a declared bounded N-run budget (≥20 attempts, same machine, same Node 24.21.0 / SQLite versions, captured at runtime), the fresh-reader control showing immediate committed-row visibility on every control run, and environmental suspects (DB/WAL/SHM file identities, FS type, resource limits) checked and logged per run. All run outcomes recorded. — **Reversibility:** reversible

### Isolation depth
- **D-03:** On successful reproduction, factor isolation is an explicit sub-goal — shrink to the minimal triggering shape (connection open order, SHM identity/attach timing, handle-close ordering, held-window duration, concurrency level). The isolated causal factor feeds Phase 152's remedy choice directly (post-commit checkpoint hook vs connection-policy change hinge on which factor proves causal). — **Reversibility:** reversible

### Harness home
- **D-04:** Permanent skipped-by-default gated test file in `test/` (env gate, e.g. `GSD_WAL_TRACE=1`) — zero suite-time cost, rerunnable forever, and its fresh-reader assertion half is reusable by Phase 152's regression test. Not a throwaway (the watch-item outcome needs a standing harness; see D-06). — **Reversibility:** reversible

### pg parity
- **D-05:** Documentation-only parity — record the SQLite-WAL-vs-pg-MVCC visibility contract in the finding doc; no pg runtime observation this phase. pg verification becomes an obligation only if Phase 152 ships an adapter change (STO-02's own requirement). — **Reversibility:** reversible

### Refuted-outcome routing
- **D-06:** Refuted closes STO-01 as "reproduction failed at app level" AND plants an environmental watch item in deferred-items — the 147 observation stays named (not deleted), the gated harness (D-04) stands ready to catch any CI recurrence live. — **Reversibility:** reversible

### FS forensics depth
- **D-07:** Roadmap criterion-1 list only — DB/WAL/SHM file paths + inode identity, handle-close ordering timeline, both connections' `pragma journal_mode` + WAL log counts per probe. No syscall tracing (strace-class machinery) unless a successful reproduction specifically points there. — **Reversibility:** reversible

### the agent's Discretion
- N-run budget exact value (≥20 per D-02), trace output artifact format, gated test file naming, whether variants run sequentially or in a driver loop.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 151 section (3 success criteria: two-process trace contents, fresh-vs-held separation + no-checkpoint-shortcut rule, honest reproduced/refuted labeling)
- `.planning/REQUIREMENTS.md` — STO-01 + STO-02's conditional linkage

### Evidence & research (the anchor)
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` — the original observation (5-step trace: committed INSERT, reader sees 1 row, reader PASSIVE log:0 vs writer FULL log:4, post-checkpoint visibility) — the exact interleaving D-01 replays
- `.planning/research/STACK.md` — the two-process control that FAILED to reproduce (fresh reader saw committed rows without checkpoint; held snapshot stays old) — the refutation prior this phase must reconcile
- `.planning/research/ARCHITECTURE.md` — blast-radius map, writer-side post-commit hook vs policy options for 152
- `.planning/research/PITFALLS.md` — checkpoint-storm and held-snapshot pitfalls; verify visibility from a separate process before any test-triggered checkpoint

### Code surfaces (primary)
- `db-adapter.mjs` — adapter topology: `sqlite = new DatabaseSync(...)` singleton (line ~1017), `sqliteRun`/`sqliteTx` commit boundary; read-only this phase
- `test/backup-scheduler.test.mjs` — the held-upload overlap test (hold/release S3 sink, future-window clock) whose interleaving D-01 replays
- `server.js` `runBackupSchedulerPass` — the writer path (read-only this phase)
- `test/db-adapter.test.mjs` — existing adapter contract pins (D-10) the trace must not violate

### Constraints inherited
- No test-triggered checkpoint as diagnosis shortcut, no writer-shutdown-ordering proof (ROADMAP criterion 2)
- Findings label: reproduced-defect or refuted — never "probably fixed" (criterion 3)

</canonical_refs>

<code_context>
## Codebase Notes

- node:sqlite `DatabaseSync` (Node 24.21.0, SQLite 3.53.4 verified locally) — WAL mode default per adapter; pragmas readable via SQL through existing connections.
- 147's trigger shape: writer connection long-lived (server), reader fresh per `withDb` call; held S3 sink keeps the interleaving window open; full-suite concurrency (2) changes WAL/SHM interleaving — isolated runs didn't reproduce during 147's tracer series.
- The two-process fork diagnostic from Phase 150's D-03 (dual-conn log-count probe) is reusable here — same primitives, different harness (server-backed vs standalone).
- SHM/WAL files live beside the DB file; inode identity is checkable via `fs.statSync` — cheap, per-run.

</code_context>

<deferred>
## Noted for Later

- pg runtime observation — only if Phase 152 ships an adapter change (its own requirement then).
- Syscall-level (strace) forensics — only if reproduction points there.
- Adapter remedy selection — Phase 152's scope, gated on this phase's finding.

</deferred>
