# 167-DECISION-Q3 — Owner decision: PG contrast batch shape (predeclared)

Decision: A
Date: 2026-12-09
Runs: 6

Rationale: Route A is ratified — predeclare SIX dual-engine runs, aligned with
the sealed 165 budget (`budgets.pgContrastRuns: 6`). Each row names the engine
pair and what it discriminates. The table below is fixed BEFORE the first
launch and is NEVER extended after seeing results; extending it mid-run
invalidates the batch. It supports SC1's cross-engine claim without inventing
new scope. Engine naming: D-01 = sqlite, D-02 = pg.

The contrast harness per declared run is the sealed recipe replayed by
`scripts/qualify/pg-contrast.mjs` (GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1
GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0, fresh
GSD_WAL_TRACE_OUT, backend = the pair's source engine; the Postgres DSN is
read from env only and forwarded to pg-source children only).

## Predeclared run table

- pg->sqlite: does the sealed WAL-02 commit-and-fresh-reader contract hold end-to-end on D-02 (pg) at the sealed candidate — outcome normal with identity-complete operands (distinct backend PIDs per reader role, D-25 strict bar)?
- pg->sqlite: is `held.afterTxEnd = 1` on D-02 — the committed row is present to the held reader after the writer transaction ends, with the held backend PID stable across the re-read?
- pg->sqlite: does the D-02 fresh reader see exactly the committed row (count = 1, no phantom, no lost commit) after the writer's API confirms the insert?
- pg->sqlite: does the D-02 rollback control hold — the writer's rolled-back insert is never visible to the held reader while the committed row remains visible?
- sqlite->pg: does the D-01 (sqlite) baseline still classify outcome normal at the sealed candidate — so a D-02 anomaly is attributable to the engine, not the harness shape?
- sqlite->pg: do repeated runs at the sealed candidate reproduce the identical outcome classification across the batch — separating an engine effect from a shape-specific one-off, which a two-run batch cannot do?

This table is the entire batch. There is no run 7; there is no post-hoc row.
