# 147 — PATCH ladder red trace evidence (147-01 Task 1)

Root-cause evidence for the group-mappings PATCH ladder flake, per D-01
(throwaway trace → sanitized evidence → instrumentation removed) and D-02
(test-only fix surface). Task 1 deliverable; committed on its own with runtime
and test sources byte-identical to the pre-fix HEAD.

## Red trace

**Historical red (natural-evidence anchor).** GitHub Actions run
[47284043410](https://github.com/jmaillot/Projects-Studio/actions/runs/47284043410),
SHA `700d5e211b7339062721dd56713ee8a2c27d57dd`: `AssertionError: 409 !== 201`
at `test/group-mappings-api.test.mjs:431:12` — the **signup** assertion, not a
PATCH 429. Corroborating second signature: run
[47410020295](https://github.com/jmaillot/Projects-Studio/actions/runs/47410020295)
— `no such table: workspaces` immediately after `startServer` in
`test/groups-sso.test.mjs:216-218`. Both signatures are reproduced by the
traced mechanism below.

**Local reproduction session.**

- **Date:** 2026-12-05
- **Tested code SHA (pre-fix HEAD):** `bc6dbfdfd2c7b4086652590c4ee9a93d9dfdfd6e`
- **Exact command (natural attempt):**
  `node --test --test-concurrency=2 test/group-mappings-api.test.mjs test/groups-sso.test.mjs`
  run 21 times serially (bounded two-file concurrent load, two isolated node
  workers per round), wall budget ~7 min.
- **Exact command (controlled reproduction):**
  `node --test --test-name-pattern='147-TRACE-CONTROL' test/group-mappings-api.test.mjs`
- **Outcome:** 21/21 natural rounds green (≈2,700 isolated boots, zero port
  double-assignments observed on this host today); the labeled startup-order
  control reproduced the **same upstream assertion** (`409 !== 201` at signup,
  `code=accountExists`) with the trace connecting every observed event to that
  outcome — counted per the plan's control rule, and reported as a CONTROL,
  distinct from natural evidence (which the historical CI run anchors).

### Throwaway instrumentation (all removed before this commit)

1. `test/helpers/server.mjs` — per-boot trace: spawn (harness pid, child pid,
   probed port, fixture-dir basename), child exit (code/signal + filtered
   interesting output), readiness result (`childAlive`, `listened` = the
   child's own "Projects Studio listening" output present, elapsed ms) or
   boot-failure equivalent.
2. `server.js` `tooMany()` — per-call trace: pid, key kind + sha256-8-hex key
   hash (full key never logged), prior count n, max, wall clock, Map size.
3. `test/group-mappings-api.test.mjs` ladder — pre-signup DB presence probe
   (`select count(*) … where email = 'plain@test.local'`), signup
   status/code echo. Assertions untouched.
4. `startServer` gained a labeled test-only `tracePort` seam + a labeled
   `[147-TRACE-CONTROL]` test forcing the port double-assignment.

### Controlled-red timeline (verbatim sanitized trace, run 2)

```
wall=2026-12-05T11:26:13.245Z boot    harness=2163814 child=2163821 port=40285 db=projects-test-QoUfX2 owned=true
wall=2026-12-05T11:26:13.614Z ready   harness=2163814 child=2163821 port=40285 childAlive=true listened=true elapsed=372ms
wall=2026-12-05T11:26:13.614Z [C] A-UP harness=2163814 port=40285                      (signup plain@test.local → 201 on A)
wall=2026-12-05T11:26:13.668Z boot    harness=2163814 child=2163830 port=40285 db=projects-test-NBsboN owned=true   ← B probes A's BOUND port
wall=2026-12-05T11:26:13.670Z ready   harness=2163814 child=2163830 port=40285 childAlive=true listened=false elapsed=4ms   ← adopted in 4 ms; B's own child never printed its listen line
wall=2026-12-05T11:26:13.670Z [C] B-RESULT base=http://127.0.0.1:40285 ownDb=projects.db ownDbQueryFailed="no such table: users" signupStatus=409 signupCode=accountExists
wall=2026-12-05T11:26:13.677Z exit    harness=2163814 child=2163830 port=40285 code=null signal=SIGTERM   ← B's child, still mid-boot, killed by b.stop()
wall=2026-12-05T11:26:13.687Z exit    harness=2163814 child=2163821 port=40285 code=0   ← A's child output shows BOTH signups reached pid 2163821:
      [147-TRACE-T] pid=2163821 kind=signup keyHash=252f6cf0 priorN=0 max=5 wall=1796469973622 mapSize=0
      [147-TRACE-T] pid=2163821 kind=signup keyHash=252f6cf0 priorN=1 max=5 wall=1796469973672 mapSize=1
✖ [147-TRACE-CONTROL] … → AssertionError: 409 !== 201   (signup, code=accountExists)
```

### Causal chain (traced, not presumed)

1. `freePort()` **probe-releases** the ephemeral port; the spawned child binds
   it only ~400–480 ms later (observed boot elapsed across all rounds). That
   is a wide window in which the kernel may reassign the released port to a
   concurrent `freePort()` caller — the natural race under CI's
   `--test-concurrency=2` file workers.
2. `startServer`'s readiness gate accepts **any** ok `/api/config` response on
   the probed port — no ownership proof. Observed: adoption at `elapsed=4ms`
   with `listened=false`. `childAlive=true` is insufficient: the loser child
   is alive-but-unbound at adoption time (it dies at its bind attempt —
   EADDRINUSE — after the harness already returned).
3. The loser harness then drives the **winner's** child and DB:
   - the signup hits the winner's already-populated `users` table →
     `409 accountExists` → `409 !== 201` (CI run 47284043410), and/or
   - a fixture-DB query on the loser's own `dbPath` hits the never-migrated
     database → `no such table` (CI run 47410020295).
   Both historical signatures are two failure points of the same mechanism.
4. The throttle `Map` is module-scoped per process and dies with its child —
   **no cross-boot state leak is possible**. The trace shows both signups
   served by ONE process (A, pid 2163821, n 0→1→2, mapSize ≤ 1). The PATCH
   limiter (`group-mapping-edit|<operator id>`, per-process) is upstream-
   uninvolved in the red — the red fires at signup, before any PATCH.

### Throttle correlation (D-02 disposition)

No throttle defect exists: the red is upstream of the PATCH limiter, the
signup throttle behaved correctly (n 0→1→2, both calls on one live process),
and the observed wrong-child mechanism cannot leak limiter state across boots
(a dead child's Map dies with it). **`server.js` stays byte-identical; the fix
is test-harness-only (D-02 test-only preference).**

### Sanitization

Captured material contains only: ISO wall times, monotonic ms, PIDs, ports,
fixture-dir basenames, HTTP status/code, and sha256-8-hex anonymized throttle
keys. No cookies, tokens, credentials, or raw signup payloads were recorded.
Raw trace logs lived at `/tmp/opencode/147-trace/` (untracked) and were
deleted after this evidence was recorded.

### D-10 note

tfa-multi-factor T2 did not fire in any run during this session. No occurrence
to record as deferred debt; the standing deferral is unchanged.

## Trace removal proof

All four throwaway surfaces removed after capture:

```
$ git diff --exit-code HEAD -- test/group-mappings-api.test.mjs test/helpers/server.mjs server.js
$ echo $?
0
```

`grep -rn '147-TRACE' test/ server.js` → 0 matches. Runtime and test sources
are byte-identical to the pre-fix HEAD `bc6dbfdf`; the only delta in this
commit is this evidence file.

## Green proof (targeted, pre-147-03)

Deferred to Task 2 / 147-03 per plan (trace-free ladder green footers and the
×20 isolated proof are recorded after the fix lands and at the merged-tree
proof respectively).
