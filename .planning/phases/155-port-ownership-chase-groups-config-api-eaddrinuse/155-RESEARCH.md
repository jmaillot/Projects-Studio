# Phase 155: Port Ownership Chase — Research

<user_constraints>

## User Constraints (from CONTEXT.md)

<!-- DATA_A7fK2vQ9_START -->
### Bind-ownership mechanism
- **Evidence first**: build the listener/child-identity discriminator before choosing any mechanism. No pre-commitment to parent-held lease, atomic child-side bind, or bounded retry.
- Retry-masking approaches are presumptively excluded — they violate PROTOCOL.md's zero-retry/zero-masking rule.

### Helper API compatibility
- **Backward-compatible seam**: internals of `test/helpers/server.mjs` may change freely, but `startServer`/`freePort`/`stop` keep their exact current signatures and observable behavior. All 107 consumer call sites remain untouched.

### Exception-path bar
- **Protocol cap + identity evidence**: the chase may close as owner-reviewed exception only when the discriminator has run on the historical red AND isolated reproductions show zero leakage instances, with the bounded attempt log (~30 attempts cap per PROTOCOL.md D-14), presented via the immediate `@jmaillot` checkpoint before closure. Never batch the review to Phase 159.

### Requalification scope
- **Scoped consumer subset**: groups-config-api (historical red), migration/reboot double-boot suites, explicit-port seam tests, plus a representative sample of boot-heavy suites. NOT all 107 files individually.
- Full ordinary gate (3384 tests) stays deferred to Phase 159 integrated qualification on the candidate SHA.

### Deferred Ideas (OUT OF SCOPE)
- (none — no scope creep proposed)
<!-- DATA_A7fK2vQ9_END -->

</user_constraints>

## Project Constraints (from AGENTS.md)

- A session that pushes commits to `main` must also push a single new release tag on the pushed revision: patch for fixes/docs, minor for features; check the latest tag, never reuse or move an existing tag, sync `package.json` version, and confirm `docker-publish` succeeds. Report failure without deleting or retagging unless asked. This research is a local docs commit, not a push or release. [VERIFIED: AGENTS.md:3–39]
- No new runtime dependencies, DDL, pin moves, retry masking, or assertion weakening. Coordinate the shared helper edit lane with Phase 156; the Phase 155 SUMMARY should name any semantics that changed, even with unchanged signatures. [VERIFIED: .planning/REQUIREMENTS.md:3–5; .planning/STATE.md:52–55; 155-CONTEXT.md:40–44]

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|---|---|---|
| FLK-03 | groups-config-api EADDRINUSE :35055 transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 149) [VERIFIED: .planning/REQUIREMENTS.md:11] | Owner identity timeline, bounded diagnosis, evidence-gated correction or immediate owner checkpoint, matched load contrast and isolated proof, scoped consumer gate. |

</phase_requirements>

<canonical_refs>

- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — controlling protocol; copy this exact path into each PLAN's `canonical_refs` and cite it in every fix task (P8).
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md` — immutable historical intake; append or link new evidence without rewriting the original outcome.
- `.planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md` and `149-T2-EVIDENCE.md` (same directory, §3) — first local red and separately attributed corroboration.
- `.planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md` — comparison only, not a phase gate.
- `test/helpers/server.mjs`, `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`, `server.js` — lifecycle source and contract tests.

</canonical_refs>

## Summary

**Researched:** 2026-12-06 · **Domain:** Node test process/TCP listener ownership · **Confidence:** HIGH in source and protocol; MEDIUM in proposed capture design; no confidence claim about historical cause. No reproductions or proof slots ran during research.

The default helper selects a number by opening and closing a probe, so it does not own the port during child startup. This is a real race window in the code, **not** proof that it caused the archived collision. The normal `stop()` path waits for child exit; failed startup sends `SIGKILL` but does not await terminal exit before cleanup and rejection. Signal termination can also leave `exitCode` null, so an exit listener installed by a second `stop()` may miss the only event. These are distinct lifecycle edges worth measuring, not reasons to bundle speculative fixes. [VERIFIED: test/helpers/server.mjs:32–39, 48–72, 84–136] [CITED: https://nodejs.org/docs/latest-v24.x/api/child_process.html]

**Primary recommendation:** plan a diagnostics-only first wave, then a hard decision gate. Instrument the unfixed bytes, replay with concurrency 2 and without load, and choose a correction only if the timing and identity match a specific mechanism. Otherwise stop under P6 and checkpoint immediately. Keep the full-load replay and the exact-name ×20 batch separate. [VERIFIED: PROTOCOL.md:10–46; 155-CONTEXT.md:24–36]

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Attempt orchestration and boot identity | Test runner / worker | Shared helper | Runner supplies case/load, helper knows probe, spawn, readiness, and terminal edges. |
| Actual bind and release | Server child / OS socket table | Test helper | Child initiates bind/shutdown; kernel supplies endpoint and independent owner evidence. |
| Same-DB reboot correctness | API integration test / SQLite fixture | Server child | Preserve caller-owned directory and all original survivor/warn/health assertions. |
| Proof and closure | Phase evidence and owner | Phase 156/159 | Record cause and exact verification SHA or signed exception; do not substitute an integrated run for local evidence. |

## Standard Stack

| Runtime/tool | Use |
|---|---|
| Node `>=24` (`v24.21.0` observed), `node:test`, built-in `net`, `child_process`, `fs` | Existing process runner, fixture server and diagnostics; no install. [VERIFIED: package.json:20–29; test/helpers/server.mjs:4–9; local `node --version`] |
| Linux `ss` plus read-only `/proc` | Observe listen/bound state independently of child logs; use only for the chase, not a runtime or default-test dependency. [VERIFIED: local `ss --help`, proc TCP table readable] |
| Optional scoped `strace` or `lsof` | Use when snapshot timing or attribution is inadequate; preflight privileges/visibility with owned controls, not `sudo`. A traced run is changed load, not an undisturbed gate. [VERIFIED: local `strace --version`, `lsof -v`] |

## Architecture Patterns

### 1. Apply a single timeline/discriminator to archive and replay

**Archive first:** create a separate historical-reconstruction row before touching code. The frozen anchor is `91f0fc8f17d33a61ff33d4a0232fbc09da882537`; the imported ordinary-gate reference is `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, `3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0`; the red is a third coordinate. The archive states `EADDRINUSE 127.0.0.1:35055` during the named case at full-suite concurrency 2 and isolated file `8/8, exit 0`. It does not identify contender, listener PID/inode, boot ordinal, or historical SHA/ref/event. Search linked records and ask for raw historical artifacts if available. Apply the same discriminator fields to them; use `not recorded in cited archive` where missing, never backfill from replay. If nothing stronger is recovered, offline classification is **indeterminate**, not a captured historical identity or a disproved leak. The owner must resolve any remaining historical-identity acceptance gap explicitly; do not silently deem the literal roadmap criterion met. [VERIFIED: FLK-03.md:7–31, 38–46; 149 deferred-items.md:9–16; 149-T2-EVIDENCE.md:56–67; .planning/ROADMAP.md:32–40]

**Live capture:** keep hooks diagnostic-only (off by default) and log event records to per-attempt/per-worker JSONL, e.g.:

```text
runner / named case + boot ordinal
  → worker probe acquire → probe close callback → spawn requested/actual PID
  → child pre-bind → bound endpoint OR collision + owner snapshot
  → owned readiness → stop requested → signals → child exit + stdio close
  → listener released? → stop/failed-boot return → same-directory reboot
```

- Use an attempt ID, worker PID/PPID and suite/case, child PID plus start identity (Linux `/proc/<pid>/stat` start time when visible), sanitized fixture correlation ID, boot ordinal/call site, socket family/IP/port, wall timestamp plus monotonic ordering. Join across workers by endpoint, time and inode (or a socket cookie if reported), not merely port, PID, temp-dir text, or `200 OK`. A same-DB restart need not reuse the same port. At the target, use the two `startServer({ dataDir: dir })` call sites to distinguish boot 1 from boot 2; diagnostic annotations must not change test assertions or shipped consumer calls. [VERIFIED: test/groups-config-api.test.mjs:195–232; test/helpers/server.mjs:32–72]
- At probe and spawn in `test/helpers/server.mjs`, record probe assigned endpoint/close callback, requested vs effective target, child PID registration, spawn/exit/error/close with both code and signal, owned readiness, failed-start kill and rejection, stop entry/SIGTERM/escalation/return, and directory cleanup ordering. Register listeners at spawn so early exit is not lost. At the existing `server.listen(PORT, HOST, …)` seam in `server.js`, record before listen and actual `server.address()` on listening, plus bind errno/endpoint before normal failure cleanup (e.g. use `errorMonitor` rather than a normal handler that changes unhandled-error behavior). At `server.close` record close request/callback and DB/exit edges. For optional instrumentation prefer a temporary overlay/preload or replay-only patch with a recorded diff. Don't await slow snapshots inside timing-sensitive edges; collect side evidence and record sampling latency. [VERIFIED: test/helpers/server.mjs:32–136; server.js:15481–15483, 15540–15567] [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html; https://nodejs.org/docs/latest-v24.x/api/child_process.html]
- Independently snapshot before cleanup/other processes move on: query `ss -Hltnpe 'sport = :<port>'` for listener tuples/process/inode, including wildcard listeners and v4/v6; inspect bound-inactive and non-LISTEN states when needed. Join `/proc/net/tcp{,6}` socket inode to `/proc/<pid>/fd` where visible; record process-start identity to avoid PID reuse. Take snapshots near release, bind refusal and stop/reject boundaries, or sample relevant tuples from a sidecar. If snapshot misses a brief holder, use a separately logged, narrowly scoped syscall timeline of the test's descendants (bind/listen/close/exit timestamps); it cannot identify external processes by itself. Distinguish empty, inaccessible and too-late samples. Prove same-user coverage against a known owned child and a known foreign-to-worker local fixture. A fixture holding an explicit port validates attribution/fail-closed behavior, **not** FLK-03 fail-first. If visibility is insufficient, log unknown and escalate; neither missing PID nor `TIME_WAIT` alone proves stale listener leakage. [VERIFIED: local `ss --help`; test/group-mappings-api.test.mjs:417–452] [CITED: https://man7.org/linux/man-pages/man8/ss.8.html; https://docs.kernel.org/networking/proc_net_tcp.html; https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html]

### 2. Require positive evidence for each branch

| Discriminator outcome | Evidence required at the failed bind | Route |
|---|---|---|
| Stale-child leak | Holder matches an earlier child identity (or tracked descendant/duplicate FD) and still owns the endpoint **after** its applicable stop/failed-boot completion boundary. A child still listening while shutdown is in progress is not a leak by itself. | Trace missing terminal cleanup/handle release to the path that allowed completion; correct that invariant. |
| Teardown handoff gap | Next bind is attempted while predecessor still legitimately owns the same endpoint, then that owner releases it on the expected terminal path; show the ordering mistake and rule out permanent retention. | Align endpoint/next-use handoff with observed owner release; do not sleep or retry. |
| Probe-to-child acquisition gap / live sibling | Successful probe release, then a different live worker's server or fixture acquires that endpoint before this child's refused bind; candidate teardown is not the owner. | Correct the default allocation handoff if the trace maps it to the helper; do not mislabel this as stale-child leakage or a same-DB shutdown error. |
| External/bound kernel contender or unknown | Link exact conflicting tuple/state to independent identity/evidence; failed bind alone does not establish what held it. | If evidence is incomplete, stay unresolved; if external ownership is proved, present it to the owner rather than attributing it to the helper. |

### 3. Replay under the right load and keep separate counters

1. Before running, predeclare two bounded diagnosis cycles (e.g. initial capture and one refined discriminator replay), isolated-attempt cap and finite number of loaded invocations, fixture/runtime/OS/load, hypothesis, trigger, and per-attempt IDs. Verify phase executable bytes against the frozen anchor. Use a detached checkout if approved or equivalent known anchor bytes plus a separately recorded diagnostics overlay; record checkout SHA and overlay hash/diff on the matrix. Set up append-only paths before run 1. [VERIFIED: PROTOCOL.md:4–7, 10–17, 34–46]
2. Exact historical-load command shape: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (or `npm test`) with capture on. This is a **diagnostic replay**, not ordinary-gate qualification. Do not filter all files to the target name: that removes sibling load. For iteration, predeclare a narrow real-file replay with the complete groups-config-api file and a measured overlapping boot-heavy worker (start with `test/group-mappings-api.test.mjs`, verify overlap in the event stream); record exact list/order and distinguish synthetic or subset load from true full-suite load. The historical port number is an observed ephemeral value, not an input: compare address, failure stage as known, and ownership mechanism; do not force `35055` just to reproduce the string. [VERIFIED: package.json:20; FLK-03.md:11–24] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html]
3. Run fresh isolated named-case diagnosis separately using the validation selector below. Count all predeclared diagnosis invocations in the ledger; track the isolated threshold independently from loaded and calibration rows, and record per slot whether ownership coverage was adequate. Count observed leaks and unknown/incomplete coverage separately; `0 observed with inadequate capture` is not proof of no leakage. Preserve exact first outcomes, conditions, SHA/ref/event/job/attempt when relevant, logs, endpoints, stages and exits (P4–P5). [VERIFIED: PROTOCOL.md:34–46]
4. Gate correction on a named, supported mechanism and P1 evidence. A deterministic red/green event-barrier regression is acceptable only when explicitly mapped to actual evidence from the archive/replay, preserving the failing stage, fixture, assertion semantics, and both sides' load/trigger. A generic decoy or artificial port collision only calibrates the discriminator. For a load-dependent mechanism retain a matched loaded red/green artifact separately from isolated slots. If unresolved or discriminator disproved, stop at the **earlier** of ~30 isolated reproductions or two full session cycles, and open an immediate `@jmaillot` checkpoint with complete attempt log, known/unknown identity, coverage and zero-leakage evidence if established. Do not auto-close on budget exhaustion; if historical identity remains unsatisfied, report it and await explicit decision. Record exactly one of `test-bug`, `product-bug`, `environment-class`, `unresolved`, plus confidence, disposition, fix SHA if any, owner/decision and reopening trigger (e.g. next same-signature red with complete identity trace). Don't mark an owner exception as a proven fix or award ×20 credit. [VERIFIED: PROTOCOL.md:10–28, 42–57; 155-CONTEXT.md:24–36]

### 4. Candidate corrections — choose only after the discriminator

| Candidate | Evidence that would justify it | Proof obligations / tradeoffs |
|---|---|---|
| Child-side atomic auto-allocation | Trace shows the default probe releases before a live contender obtains the port. | Child binds once with `PORT=0`, reports **actual** endpoint after listening through a validated child-owned channel, then parent checks its readiness at that endpoint. Today `PORT = Number(process.env.PORT || 8080)` already accepts string `'0'`, but the existing listen log prints configured `${PORT}`, not `server.address().port`. A direct-boot fixture sets `PORT: '0'` but checks refusal, not a positive actual-port contract. Preserve log/readiness and non-test fixed-port boot behavior, environment precedence and explicit override. Atomic auto-binding does not fix a leaked old child. [VERIFIED: server.js:197–198, 15481–15483; test/creation-gate.test.mjs:17–42; test/helpers/server.mjs:48–102] [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html] |
| Parent-held lease with actual handle adoption | Same acquisition gap, plus evidence that a concrete endpoint must be known before child binds and handle transfer is feasible on supported runtimes/platforms. | Never close a reservation and rebind by number. Transfer the already bound/listening socket and acknowledge application ownership before dropping parent's copy; IPC send callback is not receipt. Verify neither parent nor unintended child answers readiness, test rejection/timeout/early-exit/failed transfer cleanup and prove no duplicate handle keeps the endpoint alive. Verify the exact Node patch/platform API before selecting it; `listen({fd})` is not supported on Windows and don't rely on private `_handle`. A cooperating lock only serializes peers using that lock, not unrelated contenders. [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html; https://nodejs.org/docs/latest-v24.x/api/child_process.html] |
| Teardown/ownership barrier | Retained earlier child/FD after completion or next start while predecessor still owns the intended socket. | Share one terminal state/promise installed at spawn, check signal as well as exit code, retain bounded TERM/KILL escalation, and do not return/reject or delete owned fixture while the child's proved cleanup is still outstanding. Preserve caller-owned DB. `exit` is child termination and `close` also accounts for stdio; neither proves another process released a duplicate socket. Test repeated stop, refusal/early exit and the specific observed failing edge. [VERIFIED: test/helpers/server.mjs:84–136; server.js:15542–15567] [CITED: https://nodejs.org/docs/latest-v24.x/api/child_process.html] |
| Bounded retry, bind sleep, reuse flags, hard-coded ports or suite serialization | None as a remedy under this contract. | They do not establish ownership or preserve unchanged load and first outcome; exclude. [VERIFIED: PROTOCOL.md:10–32; 155-CONTEXT.md:24–29] |

## Code Examples

Use the listener and bound-inactive queries together when a listener-only sample does not explain a bind refusal. Here `port` is a validated numeric port from the attempted bind event, not a forced port or a discovery scan. Archive both query outputs and their elapsed times. [CITED: https://man7.org/linux/man-pages/man8/ss.8.html]

```sh
ss -Hltnpe "sport = :$port"
ss -HBtnpe "sport = :$port"
```

For an append-only event schema, make the clocks explicit: use a per-producer sequence to order events within a process; use a common observer clock or establish cross-process clock alignment before ordering close and bind events separated by less than timestamp uncertainty. Include network namespace in endpoint correlation. If two snapshots can’t order the edges, label the attempt indeterminate rather than choosing a branch.

## Don't Hand-Roll / Common Pitfalls

- Use the kernel's socket allocation or documented handle APIs **if justified**; do not invent a userspace port allocator. Keep public `freePort()`'s numeric probe contract for other callers (`e2e-server-guard` calls it directly); solve any proved default-start race in that path, not by secretly returning a reservation or changing caller signatures. Preserve `startServer({ dataDir = null, env = {}, port = null } = {})`, result fields and `async stop()`, env override/undefined stripping (including DB_URL/DB_PATH behavior), test-owned directory cleanup, and falsey versus explicit positive `port` behavior. [VERIFIED: test/helpers/server.mjs:32–72, 119–136; test/e2e-server-guard.test.mjs:103–144]
- Preserve wrong-child rejection: a `200` or an uncorrelated listen log isn't ownership. Derive any announced endpoint on the child-owned channel; validate host/port, and only poll the established intended endpoint. Keep existing health polling and bounds; don't add bind attempts or stretch timeouts. A failed-start path and a repeated `stop()` are useful checks but do not by themselves explain the archive. [VERIFIED: test/helpers/server.mjs:76–136; test/group-mappings-api.test.mjs:417–452]
- Avoid high-overhead synchronous observer commands inside hooks, PID-only matching, counting samples where owner visibility was denied, counting no-match runner wrappers, and changing only the green-side workload. Keep proof run code equivalent to the shipped candidate, not instrumented with a different bind/teardown path. [VERIFIED: PROTOCOL.md:10–40]

## Environment Availability

| Dependency | Observation | Fallback / plan check |
|---|---|---|
| Node/npm and dependencies | `v24.21.0`, `11.19.0`; `node_modules` present | Record exact parser/runtime on proof host; use existing lockfile if setup is needed, no pin moves. |
| Linux `ss` and `/proc` | `iproute2-6.19.0`; TCP table readable | Verify relevant PID/FD visibility with controls; use same-netns `/proc` join or qualified Linux runner if attribution isn't possible. |
| Optional `strace`, `lsof` | `6.19`, `4.99.4`, respectively | Presence does not establish permissions or timing fidelity; independent snapshots remain primary. |

## Validation Architecture

### Test Framework and Commands

| Property | Value |
|---|---|
| Framework/config | Built-in `node:test`; ordinary flags from `package.json:20`. [VERIFIED: package.json:20–29] |
| Quick / single-slot command | `node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \(D-82-6\)$' test/groups-config-api.test.mjs` [VERIFIED: test/groups-config-api.test.mjs:195–232] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html] |
| Scoped gate | `node --test --test-concurrency=2 --test-timeout=120000 test/groups-config-api.test.mjs test/group-mappings-api.test.mjs test/migration.test.mjs test/views-migration.test.mjs test/visibility-migration.test.mjs test/domain-admission.test.mjs test/backup-tasks-api.test.mjs test/server-boot.test.mjs` |
| Full ordinary gate | `npm test` deferred to Phase 159; full-load diagnostic replay is not this acceptance gate. [VERIFIED: 155-CONTEXT.md:34–36; PROTOCOL.md:64] |

**Why this subset:** `groups-config-api` is the historical file and reboots the same DB; `migration`, `views-migration`, `visibility-migration` exercise persistent directory reuse and second-boot invariants; the separate **`group-mappings-api`** (not `groups-config-api`) contains both the occupied explicit-port refusal and successful owned default boot (`T-147-01`). `domain-admission` and `backup-tasks-api` are boot-heavy independent workloads (36 and 25 textual `await startServer(` sites respectively, not test counts); `server-boot` exercises the failed-boot cleanup boundary. If public `freePort()` internals change, include `test/e2e-server-guard.test.mjs` with its normal fresh-build prerequisites and no concurrent build/task writing its fixture. [VERIFIED: test/groups-config-api.test.mjs:195–232; test/migration.test.mjs:370–390; test/views-migration.test.mjs:1–39; test/visibility-migration.test.mjs:238–252; test/group-mappings-api.test.mjs:417–452; test/domain-admission.test.mjs:10–72; test/backup-tasks-api.test.mjs:1–29; test/server-boot.test.mjs:47–79; test/e2e-server-guard.test.mjs:117–163; local `grep -c 'await startServer('`]

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Command / evidence | Exists? |
|---|---|---|---|---|
| FLK-03 | Identify owner across reserve/bind/stop/reboot; map original red | Diagnostic + reviewed artifact | Capture controls, anchor with historical-load command, matrix/archive bridge | Named case exists; capture/driver needed |
| FLK-03 | Match red and corrected green at same mechanism and conditions | Integration | Replay same command/trigger on fix, keep fixture/assertion/env/load delta and both SHAs; separate matched loaded artifact where needed | Conditional regression to design after diagnosis |
| FLK-03 | Confirm 20 actual isolated passes without retry | Integration batch | Exact-name single-slot command ×20 sequential fresh processes on corrected SHA | Case exists; proof driver needed |
| FLK-03 | Preserve explicit port, reboot and other shared behavior | Scoped integration | Scoped gate above, without selector | Existing suites |
| FLK-03 | Owner disposition when blocked/unresolved | Manual-only acknowledgement | Immediate P6 checkpoint with full attempt log and acceptance/reopening decision; no automatic signoff | Protocol exists |

### Proof driver / sampling

- Allocate one new batch ID and 20 numbered slots up front. Launch one fresh Node invocation per slot, one at a time, no other suite load and no reused DB across slots (the case still uses one DB for both boots **within** each slot). Record exact command, SHA, environment/loading/fixture summary, timestamps, exit or signal, stdout/stderr, named result/stage and artifact link before classification. Use a Node `spawn` driver or shell with explicit exit preservation, not a pipeline that returns the reporter's status. Validate one unskipped exact case pass plus exit 0, not just process exit or top-level file/suite wrappers. Validate the proof parser against no-match/skipped/fail and pass controls; `node:test` can omit filtered tests. Do not rerun a slot: any red fails the batch; if stopping at first red, record unrun slots explicitly. Any subsequent batch is linked to the failed batch and an evidence-backed correction. Keep the reviewed assertion diff and unchanged timeouts; report any deliberate red/green differences. [VERIFIED: PROTOCOL.md:10–40; test/groups-config-api.test.mjs:195–232] [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html]
- **Per task commit:** calibration smoke in the diagnostic wave; single exact-name run and early-exit/explicit-port checks on correction wave (count only when designated before invocation; ad hoc runs are not proof slots). **Per correction wave:** matched comparison and scoped consumer gate. **Phase gate:** P1–P5 artifacts + 20/20 + scoped gate for shipped correction or any shared-helper change, or signed exception only under the context/P6 bar. Supply the Phase 156 helper handoff and Phase 159 ledger inputs; never substitute the diagnostic full suite for final qualification. [VERIFIED: PROTOCOL.md:10–64; 155-CONTEXT.md:24–44; .planning/ROADMAP.md:38–47]

### Wave 0 Gaps

- [ ] Diagnostic event writer, owner sampler and positive/no-owner/inaccessible attribution controls; explicit endpoint and process-identity coverage checks before spending the budget.
- [ ] Append-only attempt manifest with selector result validation and immutable proof-slot paths; no new runner/framework.
- [ ] Fix-specific regression design must wait for mechanism evidence. Keep replay tooling out of the default gate unless intentionally integrated and coordinated with Phase 159's count contract.

## Security Domain

| Applicable control | Phase action |
|---|---|
| Input/config validation (ASVS V5 framing) | Validate endpoint/token if adding a child protocol, bind only to intended loopback in test mode, preserve normal production host/port. Avoid a test-only public endpoint or unauthenticated ownership shortcut. |
| Auth/session/access/crypto | No implementation changes planned; readiness should not adopt a foreign responder, including one answering `/api/config` successfully. Keep existing behavior pinned by `T-147-01`. [VERIFIED: test/group-mappings-api.test.mjs:417–452] |
| Spoofing, disclosure, availability | Correlate child and socket identity; log allowlisted metadata only (no env dumps, credentials, response bodies, DB rows); restrict raw logs and redact before linking. Signal only the exact owned child, never a process discovered via `ss`; no machine-wide process or socket cleanup. |

## Sources and Open Questions

- Primary: in-tree canonical refs and code above. Node API checked via Context7 `/websites/nodejs_latest-v24_x_api`: [net](https://nodejs.org/docs/latest-v24.x/api/net.html), [child process](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [test runner](https://nodejs.org/docs/latest-v24.x/api/test.html). Linux scope references: [ss](https://man7.org/linux/man-pages/man8/ss.8.html), [proc TCP](https://docs.kernel.org/networking/proc_net_tcp.html), [process start time](https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html).
- Open: are any raw Phase 149 artifacts recoverable that actually include owner identity? If not, the phase can still diagnose a replay, but it cannot claim a historical PID or unilaterally waive the lock. Does the runner expose same-namespace contender identity at the failure boundary without materially shifting timing? Gate on calibration and disclose observer effects. The actual cause and applicable correction remain deliberately unset. Disposition routing (desk cannot mark these RESOLVED — each is empirical): artifact recoverability → 155-01-01 (search, @jmaillot ask, `not recorded in cited archive`, indeterminate classification) plus the 155-02 checkpoint `provide-historical-trace` option; contender visibility without timing shift → gated by Wave 1 calibration (155-01-02) with recorded sampling latency; cause/correction → deliberately unset per CONTEXT evidence-first decision, resolved by 155-02 route task.
