# Phase 158 — Deferred items (out-of-scope discoveries)

## DEF-158-01: `walReplay` sibling-completion heuristic false negative (driver.mjs, not fixed)

> **RESOLVED 2026-12-07** (milestone close, owner-directed): the heuristic was fixed and the
> driver re-sealed under manifest reseal v2 (see `diagnostics/manifest.json` → `reseal`). The
> fix detects the sibling suite by its stable leading test name
> (`unauthenticated GET → 401 before any data read`) or by the `ℹ tests` tally ≥ 31
> (30 sibling + 1 WAL harness) — never by file path. Anchor seal moved to the owner-qualified
> candidate `7a6eb2a4` (159-03 hygiene repair; prior seal `91f0fc8f`/driver `16b1de35` preserved
> in `priorSeal`). Post-reseal checks green: `PREFLIGHT_OK watchSlots=30 walHistorical=40+4`,
> `CONTROLS_OK` 60/60, `AUDIT_D89_OK`/`AUDIT_WAL_OK` routes, eslint/prettier exit 0.
> The historical WAL-PAIR `sibling-tests-NOT-visible-in-tap` ledger row is untouched and remains
> attributed to its launch-time driver identity, per the original disposition below.

## DEF-158-01 (original): `walReplay` sibling-completion heuristic false negative (driver.mjs, not fixed)

- **Status:** resolved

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
