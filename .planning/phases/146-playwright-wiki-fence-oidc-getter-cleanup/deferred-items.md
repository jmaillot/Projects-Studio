
## Plan 146-02 (2026-12-04) — out-of-scope discoveries (not fixed here)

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
