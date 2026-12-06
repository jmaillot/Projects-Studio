# Phase 151 Deferred Items

> **v3.22 close-out resolution record (2026-12-06).** All three items below were
> resolved-by-decision at milestone close (owner-selected "repair now, chase next
> milestone"): the WAL watch item is DECIDED (standing instrument + watch condition are
> the final disposition — no further action open on this file); the two transient flakes
> (:1003 outbox claims, uploadTooLarge 413) are ROUTED to the next milestone's
> suite-stabilization chase (v3.12/147 root-cause-not-mask protocol), together with the
> sibling transients groups-config-api EADDRINUSE :35055 (Phase 149) and
> restore-overwrite :882 restore_lock (Phase 150). They stop being open decisions here;
> the records below are retained as the chase's starting evidence.

## Transient flake observed during the Plan 02 protocol (out of scope, logged only) — ROUTED to next milestone 2026-12-06

- **test/restore-overwrite.test.mjs:1003** — `claims.length 0 !== 2` (restore-alert outbox claims) red once during a full-suite run and once in isolation, then passed 3/3 consecutive isolated runs and the follow-up full suite (0 fail). Not one of the two documented 148/149/150 flakes; same file family as the documented `restore_lock claimed_by` flake at :882. File untouched by this milestone; zero product diff — logged per the out-of-scope discovery rule, investigation: timing-dependent outbox claim assertion, passes deterministically on retry.
  status: acknowledged

## WAL-visibility watch item (D-06 — 147 observation retained, refuted at app level) — DECIDED 2026-12-06 (standing instrument is the final disposition; watch condition active)

- **Status:** acknowledged
- **Named observation (retained, not deleted):** Phase 147's CI trace (`.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md:99-103`) documented a committed `skipped_overlap` row invisible to a cross-process `withDb` read inside the held-upload window until the server's next checkpoint (reader `PASSIVE log:0` vs writer `FULL log:4`), deterministic 5/5 with the hold. The shipped test reads history through the server's own API for this reason (`test/backup-scheduler.test.mjs:274-283`).
- **Disposition:** STO-01 closed as "reproduction failed at app level" — the faithful two-process replay (all 8 elements of `test/backup-scheduler.test.mjs:174-318`, writer-API commit confirmation first, rollback negative control, separate fresh-reader and held-reader child processes, checkpoint rows captured post-hoc only) never reproduced the divergence across 40 attempts (20 sequential + 20 under the exact 147 concurrent-load shape `--test-concurrency=2`). The fresh cross-process reader saw the committed row immediately on every run; the held reader showed only NORMAL WAL snapshot staleness (stale until its own transaction ends). Full evidence: `151-WAL-TRACE-FINDING.md` + `wal-trace-runs.jsonl` / `wal-trace-runs-concurrency2.jsonl` in this directory.
- **Standing instrument:** the gated harness `test/wal-visibility-trace.test.mjs` (`GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=<N> node --test test/wal-visibility-trace.test.mjs`; skipped by default, zero suite cost) is permanent (D-04) and ready to catch any CI recurrence live — run it with `GSD_WAL_TRACE_RUNS=20` (plus the `--test-concurrency=2 test/wal-visibility-trace.test.mjs test/group-mappings-api.test.mjs` variant) if the 147-style lag is ever observed again.
- **Watch condition:** if any future CI run shows a fresh cross-process reader missing a writer-API-confirmed committed row, run the standing harness on the same machine/CI runner before any adapter change; never label such a finding "probably fixed".

## CI transient (post-wave-A, logged 2026-12-05) — ROUTED to next milestone 2026-12-06

- **test/ (uploadTooLarge 413)** — "oversize upload rejected mid-stream" red ONCE on the main-branch CI run of commit 55e62896 while the v3.21.9 tag run of the IDENTICAL bytes passed all jobs (build/wiki-fence/e2e/docker-publish green). Load-class contention flake: same-SHA divergent outcome, not a code regression. Fourth documented transient of the wave (after groups-config-api EADDRINUSE :35055, restore-overwrite :882 lock, restore-overwrite :1003 outbox claims). File untouched by wave A; watch item for the Phase 153 close-out gate — if it recurs, chase it with the same root-cause-not-mask protocol.
  status: acknowledged
