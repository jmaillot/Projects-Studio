# D-89 Occurrence Hunt Evidence — Phase 150 (150-02 Task 1)

**Outcome: HONEST NON-REPRODUCTION.** The D-89 pollDb timeout red did not occur under
the natural watch or the bounded stress loop (D-07 protocol). This is NOT a fix claim
(D-05 / ROADMAP criterion 4): the red at test/restore-instance.test.mjs:620 (60s
ceiling) remains RETAINED from the 147 deferred entry (CI run 47521563470).

## Protocol (D-07: instrument → stress, strictly)

Instrumentation landed first (150-01, commits `14561c3a` + `4a58ff6b`): both pollDb
copies self-diagnose on timeout — sanitized error ring (D-01), JSON evidence bundle on
the rejection (D-02), dual-connection WAL fork probe in the terminal timeout branch
only (D-03). Zero green-run cost was verified on every round below (no probe handles
opened, no log noise).

## Step 1 — Natural watch (instrument → stress gate)

| Field | Value |
|---|---|
| Timestamp | 2026-12-05T20:27:12Z |
| Git SHA | `fd73aee2` (docs commit atop instrumentation `4a58ff6b`) |
| Command | `node --test test/restore-instance.test.mjs test/restore-routes.test.mjs` |
| Exit code | 0 |
| Result | 32/32 pass, 0 fail (10 instance + 22 routes), 21.9s |
| Log | /tmp/opencode/150-natural-watch.log (ephemeral; counts recorded here) |

No pollDb timeout fired → no bundle captured → stress loop proceeded (D-07).

## Step 2 — Bounded stress loop (D-07 / v3.12–v3.13–147 protocol)

Pre-flight each round: stale `/tmp/projects-*` fixture dirs removed; zero product or
test-file changes at every round (`git diff --stat -- server.js db-adapter.mjs test/`
empty). No timeout extended, no retries added, no selector changed.

### Round A — isolated ×10 (fresh invocation each run, retries=0)

| Field | Value |
|---|---|
| Timestamps | 2026-12-05T20:27–20:29Z |
| Git SHA | `fd73aee2` |
| Command | `node --test --test-name-pattern='89-05 DR route phrase matrix' test/restore-instance.test.mjs` (×10) |
| Exit codes | 0 ×10 |
| Watched | Boot B phrase-matrix poll (:573 region, predicate `snapshot_tag === 'pre_restore'`, 60s ceiling UNTOUCHED) |

### Round B — concurrency-2 two-file load (T-45 hazard class), up to 3 rounds

| Round | Command | Exit | Result |
|---|---|---|---|
| 1 | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-instance.test.mjs test/restore-routes.test.mjs` | 0 | 32/32 pass |
| 2 | same | 0 | 32/32 pass |
| 3 | same | 0 | 32/32 pass |

Timestamps 2026-12-05T20:29–20:36Z, Git SHA `fd73aee2`. The known pre-existing
EADDRINUSE :35055 contention flake (test/groups-config-api.test.mjs, logged deferred
after 148/149) did not appear — out of scope for this suite selection anyway.

## Budget caps honored

10 isolated + 3 concurrency-2 rounds exactly; stopped on budget, not on capture.

## Consequence (per plan 150-02 Task 2)

No capture occurred → all four hypotheses in the disposition table
(`deferred-items.md`) are **UNRESOLVED** — evidence-only, no mechanism ruled in or out
from this run set. The named retained item carries the escalation. The instrumentation
is live: any future D-89 occurrence in CI or local runs produces the full evidence
bundle (writer/reader fork rows, checkpoint log counts, error ring, tick count) at the
existing 60s deadline, ready for Phase 152 remedy selection.
