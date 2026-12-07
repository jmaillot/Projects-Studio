# Phase 158 — Deferred items (out-of-scope discoveries)

## DEF-158-01: `walReplay` sibling-completion heuristic false negative (driver.mjs, not fixed)

- **Found during:** Task 158-03-02 (WAL-PAIR replay, 2026-12-07).
- **Observation:** The sealed driver's sibling-detection heuristic
  (`/group-mappings-api/.test(stdout)`) recorded
  `siblingCompletion: "sibling-tests-NOT-visible-in-tap"` for the WAL-PAIR launch even
  though both suites provably ran (raw tap: `ℹ tests 31 / pass 31 / skipped 0` — 30
  sibling test names + the WAL harness test at 75.9 s). Cause: Node ≥20's spec reporter
  prints test names, not file paths, so the filename regex never matches for piped
  stdout.
- **Why not fixed:** the driver is sealed (`driverSha256` in `diagnostics/manifest.json`)
  and the WAL evidence was produced by exactly that sealed version; resealing after the
  fact would decouple the recorded evidence from the driver identity that produced it and
  offers no measurement benefit (the replay is complete, classification is independent of
  this field). The false-negative string stays in the immutable ledger; the independent
  sibling-completion proof is documented in `158-ROUTE-WAL.md` (observed outcomes).
- **Disposition:** dormant observation only — no source change, no evidence rewrite.
  If a future phase reuses `wal-replay`, fix the heuristic (e.g. match the harness test
  name `WAL visibility trace` or ℹ tallies ≥ expected) BEFORE any new launch, under a
  fresh seal.
