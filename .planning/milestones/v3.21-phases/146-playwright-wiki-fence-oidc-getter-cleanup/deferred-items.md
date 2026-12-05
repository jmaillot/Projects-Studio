
## Plan 146-02 (2026-12-04) — out-of-scope discoveries (not fixed here)

> **2026-12-05 — BOTH items resolved by Phase 147 (superseded, kept for history):**
> (1) `test/backup-scheduler.test.mjs:171` was root-caused (cross-connection SQLite
> WAL-visibility lag — committed INSERT invisible to other processes' connections until
> the writer checkpoints) and stabilized test-only with a deterministic hold/release
> barrier; ×20 isolated proof 20/20 green (147-BACKUP-EVIDENCE.md, 147-GATES-EVIDENCE.md
> Series 2); the adapter-level WAL-visibility finding is deferred to its own owner-decision
> entry in 147's deferred-items.md. (2) The baseline was refreshed to the observed close-out
> triple 3371 tests / 3339 pass / 0 fail / 32 skipped (improve-only from 3368; ROADMAP +
> PROJECT synced, 147-EVIDENCE.md).

1. **Flaky unit test (pre-existing, unrelated to this phase):**
   `test/backup-scheduler.test.mjs:171` — "a sweep fire during an active run records
   skipped_overlap and never starts a second export (D-06, 86-D-10)".
   AssertionError `0 !== 1` ("exactly one row for the refused fire") at line 208 under
   full-suite load; passes 3/3 in isolation. 2 of 3 full `npm test` runs hit it.
   Timing-sensitive sweep-deadline test; no retry/check changes allowed by this plan.
   → Candidate for a Phase 147/deferred-suite fix.

2. **Stale baseline expectation:** plan expected `npm test` totals 3368 tests /
   3336 pass; actual composition at the phase-start anchor is 3370 tests (test/ is
   byte-identical to anchor 37c8284 — zero test diffs this phase). The +2 delta
   predates Phase 146; ROADMAP baseline number (3368/3336/32) should be refreshed.
  status: acknowledged
