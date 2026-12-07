# Phase 162: FLK-03 Owned Listener & Boot — Research

**Researched:** 2026-12-07 · **Domain:** Node test-child TCP ownership and evidence qualification · **Confidence:** HIGH on source and lifecycle; historical cause remains undetermined.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Fail-first evidence path
- **D-01:** Bounded fresh hunt FIRST, owner decision at its outcome (161 pattern): a sealed hunt matrix runs before any correction; if it produces a qualifying red, that red is the fail-first evidence. If it ends green-negative, execution STOPS at a checkpoint and the owner decides Branch A (proceed diagnosis-driven, honest recording like 161) vs Branch B (close as bounded-negative) — never auto-proceed. The Phase 155 record (722 boots, 0 leakage) is prior sampling, not a bar waiver. — **Reversibility:** reversible — hunt evidence is additive; the Branch decision is a checkpoint, not a code change.
- **D-02:** Local-only campaign: all hunt and proof attempts run on this machine. The FLK-03 contract's CI-confirmed availability row is noted but NOT exercised in this phase; if CI becomes necessary later it requires an explicit owner authorization (deviation row if waived). Historical note: the 149 red itself was a local full-suite run.
- **D-03:** Hunt budget and stop bars follow the sealed 155-route discipline: predeclared matrix (loaded full-suite replay + loaded subset groups-config+group-mappings conc 2 + isolated named-case attempts), stop at budget exhaustion or named mechanism, never extended mid-plan. All green negatives recorded honestly with controls; the occupied-port decoy refusal shape (T-147-01) is barred as a substitute diagnosis per 160-CONTRACTS.md.

### Listener ownership design
- **D-04:** Child binds :0 — true ownership inversion: `startServer` spawns the child with no PORT for the default path; the child binds 127.0.0.1:0, the OS assigns the endpoint, and the child reports the bound port (+ pid) in its listen output; the harness parses the child's own line to learn the endpoint. The parent's freePort probe disappears from the default path — the assign→bind collision window closes by construction. The child holds the OS-assigned endpoint from bind to teardown. — **Reversibility:** costly — this is the phase's core correction; the sealed contract's path allowlist covers the seam.
- **D-05:** Explicit-port seam preserved unchanged (T-147-01): `startServer({ port })` still passes PORT explicitly; the child binds what it is given and refuses an occupied port with EADDRINUSE as designed (SC2 requires both overlapping boots and the occupied explicit-port refusal to behave correctly). The readiness gate keeps its owned shape: THIS child's listen line + /api/config answer on the same endpoint + live child.
- **D-06:** Proven readiness + owned teardown: the listen output must carry the actually-bound port (parsed, not assumed) and the harness's stop() path keeps its bounded SIGTERM→SIGKILL discipline. Boot-log flush timing (the async listen-log caveat at groups-config-api.test.mjs:183) must be re-verified against the new parse — the harness may need to wait for the port line specifically.
- **D-07:** The fix is credited ONLY against the same-signature failure identity (sealed D-12 qualification: signature string, pid + /proc starttime + socket inode + fd join + netns identity fields, coordinates). No claim of "fixed" beyond that identity; if the hunt was green-negative, the honest status mirrors 161's regime (fix credited against the diagnosis note only, cause class recorded as measured-or-undetermined).

### SC4 witness scope
- **D-08:** Full ordinary-suite gate = the reattestation: one full `npm test` run at the fix SHA (frozen-quadruple shape, skip-multiset digest) IS the loaded-witness reattestation — every one of the 105 suites that imports `startServer` runs through the changed helper by construction. No per-suite attestation rows. The gate counts as the SC4 evidence basis, recorded in the evidence manifest.

### Proof-slot shape
- **D-09:** Two 20/20 first-attempt no-retry batches, 40 separately launched RUNS=1 invocations total, counted by invocations never JSONL rows: (a) loaded subset — `test/groups-config-api.test.mjs` + `test/group-mappings-api.test.mjs` at concurrency 2 (the exact contention shape of the historical red's neighborhood, worker overlap verified per 155's cycle-2 method); (b) named-case isolation ×20 (the dead-mapping survival case at groups-config-api.test.mjs:195, the historical red's case). Zero retries: a red first attempt fails its batch — preserve and stop.

### Protocol & evidence
- **D-10:** Phase 154 protocol (P1–P9) and the 160-CONTRACTS.md FLK-03 section adopted by reference, exactly as in 161. Evidence manifest append-only, identity-complete rows, hash-linked artifacts, joint owner receipt (D-22 pattern) before closure.

### Deferred Ideas (OUT OF SCOPE)
- CI-loaded hunt/proof surface for FLK-03 (contract availability row CONFIRMED, unused this phase) — future owner-authorized addition if local bounded-negatives leave the flake's CI behavior untested.
- Harness-level port-allocation pooling across suites (beyond this phase's ownership fix).
</user_constraints>

## Summary

Plan this as **preflight/seal → unchanged-byte hunt → fail-first or blocking owner checkpoint → correction/contrast → two proof batches → one ordinary gate and owner receipt**. The source shows a real probe→close→bind window, not who occupied the Phase 149 socket. Phase 149 retained the red `EADDRINUSE 127.0.0.1:35055` in a full-suite concurrency-2 run, but no joinable original raw trace or SHA was found. Phase 155 measured no leakage across 722 boots, with explicit partial coverage; its two designed refusals are not substitutes. [VERIFIED: test/helpers/server.mjs:32-59; 149 deferred-items.md:9-16; 155-ROUTE.md:36-105; 159-LEDGER.md:39-47]

**Primary recommendation:** Use a test-harness-only child boot mode to select loopback `:0` when `PORT` is absent and emit one machine-readable listen record from `server.address()`; leave ordinary no-`PORT` production startup and the explicit bind/error path intact. Resolve a **known full-suite preflight blocker** with the owner, outside the FLK-03 correction allowlist, before spending the ordinary gate. Neither tests nor a hunt were launched for this research. [VERIFIED: server.js:197-198,15536-15538; package.json:1-5; test/release-identity.test.mjs:29-55]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Ownership |
|---|---|---|---|
| Choose and retain endpoint | Test child HTTP server | OS TCP stack | Child binds once; OS assigns the unused port when requested with `0`. |
| Discover endpoint and prove readiness | Parent test helper | Child stdout + HTTP | Match one child-owned listen record; accept only a healthy response on that endpoint while the child is live. |
| Release listener, fixture, process | Child + parent helper | OS | Child closes HTTP and DB; parent signals, waits, and removes only its own fixture. |
| Classify causal evidence | Phase-local observer and evidence audit | Kernel observations + test runner | Separate a natural loaded red from controls, partial observations and ordinary green proof. |

Sources: [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html] and [VERIFIED: test/helpers/server.mjs:48-138; server.js:15597-15622; 160-CONTRACTS.md:16-25].

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| FLAKE-01 | FLK-03 (groups-config-api EADDRINUSE :35055) is fixed root-cause — port-ownership mechanism corrected with matched fail-first evidence, 20/20 no-retry proof slots, and the fix credited only on the same-signature failure identity (traced Phase 149 raw logs admissible as historical evidence) | Hunt and owner branching (SC1); child/parent ownership tests (SC2); matched contrast and D-09 batches (SC3); exact fix-SHA gate (SC4). |

[VERIFIED: .planning/REQUIREMENTS.md:5-9; .planning/ROADMAP.md:71-80]
</phase_requirements>

## Project Constraints (from AGENTS.md)

If a session pushes a fix/update to `main`, it must also push one new annotated `v*` release tag on the commit pushed, synchronize `package.json` to the tag, and verify `docker-publish` with `gh run list --repo jmaillot/Projects-Studio --limit 1`. Use the highest existing `v*` tag as the reference, bump patch for fixes/small changes or minor for new functionality, and never reuse/move a tag; report a failed publish without deleting/retagging unless asked. No push is needed for this research or for the local campaign. [VERIFIED: AGENTS.md:3-39]

## Standard Stack and Environment Availability

| Tool | Observed / declared | Use |
|---|---|---|
| Node.js `node:http`, `node:net`, `node:child_process`, `node:test` | Local `v24.21.0`; project `"node": ">=24"`. [VERIFIED: package.json:20-29; `node --version`] | No new packages. Native listen callback, child pipes and test runner. |
| npm | `11.19.0`; `node_modules` and `dist` present in this checkout. [VERIFIED: `npm --version`; `ls -ld node_modules dist`] | Check artifacts/dependencies again in the actual execution checkout; no pin moves or install-driven lockfile churn. |
| Linux `/proc`, `ss` | Observer netns link readable; `ss utility, iproute2-6.19.0`. [VERIFIED: `stat -L -c '%i' /proc/self/ns/net`; `ss -V`] | Calibrate fd/inode and namespace visibility live before budget; missing identity is not a pass. |
| CI runner class | FLK-03 `CONFIRMED`, unused. [VERIFIED: 160-CONTRACTS.md:73-83] | D-02 local only; record scope explicitly. |

Official Node v24 docs (Context7 served v24.x rather than an indexed exact `24.21.0`) document that `listen(0, host, cb)` lets the OS select the port and that `address()` returns the actual TCP address in/after the listening callback, not before listening or after close. `exit` can precede pipe drain; `close` follows exit or a spawn error and stdio closure. A signal-terminated child has `exitCode === null`; check `signalCode` too. [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html#serverlistenport-host-backlog-callback; https://nodejs.org/docs/latest-v24.x/api/child_process.html#event-close]

## Architecture Patterns

### Child: isolate test boot from deployment semantics

1. **Do not replace `8080` with `0` globally.** Current defaults are `const PORT = Number(process.env.PORT || 8080);` and `const HOST = process.env.HOST || '0.0.0.0';`. `npm start` is `node server.js`; Docker pins `PORT=8080`. Introduce one narrowly scoped private harness mode (proposed env key `GSD_TEST_OWNED_LISTENER=1`, not an existing contract). In that mode only, a genuinely absent `PORT` means bind `127.0.0.1:0`. Keep normal/direct startup defaults, numeric conversion and host semantics for explicit ports; in particular the existing string `'0'` is truthy and is already a valid explicit ephemeral request. Do not infer test mode from `NODE_ENV`, `DATA_DIR`, or `HOST`. [VERIFIED: server.js:11-12,197-198; package.json:15-16; Dockerfile:11-16; test/creation-gate.test.mjs:22-40]
2. Inside the current `server.listen(PORT, HOST, async () => { ... })` callback, before any DB awaits, emit a **dedicated newline-terminated stdout record**, e.g. proposed `bound-port=<decimal> pid=<decimal>`, only in harness mode (including when the harness requests a fixed port and successfully binds). Get both the marker port and the human ephemeral endpoint from `server.address().port`; keep existing human wording, log-level semantics and normal fixed-port output. A stdout record outside `logInfo` cannot be suppressed by ambient `LOG_LEVEL=warn/error`; no need to force test logging to info. Parsing the existing human URL is possible but ties readiness to a filtered, timestamped, operator-facing line; IPC would no longer be the locked listen-output handoff. [VERIFIED: server.js:269-292,15536-15556,15568-15595; CITED: https://nodejs.org/docs/latest-v24.x/api/net.html#serveraddress]
3. **Do not add a bind recovery handler.** The current listen path has no consuming `error` handler. The async server `error` on a refused bind is not the `main().catch(...)` path; the cited current `server.js:15481` is the SMTP boot guard, not a bind handler. Preserve the unhandled bind error behavior (occupied explicit port → `EADDRINUSE`, exit 1, no listen marker); no retry, fallback port, or early “ready” output. This expected result is documented in the loaded control in Phase 155; re-observe at current/fix bytes. [VERIFIED: server.js:15477-15487,15536-15538,15595-15628; 155-ROUTE.md:68-85; CITED: https://nodejs.org/docs/latest-v24.x/api/net.html#serverlisten]

### Parent: use the marker as an identity barrier, not as readiness by itself

`spawn(child, mode, no PORT / explicit PORT)` → `child listens` → `complete stdout record (pid, actual port)` → `GET /api/config on that loopback port + child still live` → `return handle` → `stop, observe exit, then cleanup`.

- After composing inherited and caller env, explicitly omit `PORT` for the default path (do not leave a parent's or `env.PORT` value to leak through); set the mode marker under helper control. For `{ port }`, pass that concrete value and require reported equality. Audit PORT/HOST overrides; fix the default path to loopback without disturbing unrelated env merge, undefined stripping, `DB_URL`/`DB_PATH`, or `dataDir`. Keep the exported `freePort()` for the still-independent `test/e2e-server-guard.test.mjs` consumer; remove only its use by `startServer`. [VERIFIED: test/helpers/server.mjs:15-17,32-72; test/e2e-server-guard.test.mjs:17-25; test/group-mappings-api.test.mjs:423-432]
- Attach listeners immediately; keep combined output for diagnostics but parse **only the spawned child's stdout**, with stream decoding and complete line framing across arbitrary chunk splits. Suggested grammar after removing the newline: `^bound-port=([1-9][0-9]{0,4}) pid=([1-9][0-9]*)$`; validate port ≤65535, PID equals `child.pid`, and explicit endpoint matches. Reject malformed/conflicting protocol records rather than falling back to a log substring, stderr, `:0`, a guessed port or a foreign endpoint. Do not treat a single `data` event or a successful child write as delivery. [VERIFIED: test/helpers/server.mjs:68-103; CITED: https://nodejs.org/docs/latest-v24.x/api/stream.html#event-data; https://nodejs.org/docs/latest-v24.x/api/process.html#a-note-on-process-io]
- One shared boot deadline (existing `12_000` ms), bounded config fetch (existing `AbortSignal.timeout(1000)`, clip to remaining time if needed), no request until the marker identifies the endpoint, and recheck liveness after the asynchronous fetch. Treat spawn error, signal exit and ordinary exit as terminal; retain `server did not start` and original stderr for explicit refusal. Await terminal/drain state on failed boot as appropriate before deleting a harness-owned directory; preserve supplied dirs and keep `stop()` bounded SIGTERM→SIGKILL (`5_000` grace), returning only after exit. Avoid waiting on an already-fired exit event or using `.killed` as proof of death. Preserve `output()` and the existing asynchronous `bootLog` checks for mapping DB logs; a listen marker is not the end of those logs. [VERIFIED: test/helpers/server.mjs:73-137; test/groups-config-api.test.mjs:181-232; CITED: https://nodejs.org/docs/latest-v24.x/api/child_process.html#event-close]

### Blast radius / runtime inventory

| Category | Planner action |
|---|---|
| Stored data | No DB migration. Named case stops and reboots with the same caller-owned `dataDir`; keep same `dataDir`/`dbPath`, not necessarily the same port. Keep `{base, port, dataDir, dbPath, output, stop}` contract. [VERIFIED: test/groups-config-api.test.mjs:195-232; test/helpers/server.mjs:119-137] |
| Live service config | No deployment configuration change; preserve normal `PORT`/`HOST`. [VERIFIED: server.js:197-198; Dockerfile:11-16] |
| OS state | Per-child live socket only, no persistent registration; confirm listener closure after stop, independent of whether another process later reuses the numeral. [VERIFIED: server.js:15615-15622; 155-ROUTE.md:55-63] |
| Secrets/env | No credentials change. Strip inherited port in default helper mode, preserve unrelated fixture overrides and DB backend precedence. Keep observer artifacts free of env dumps, credentials, raw fixture paths and response bodies. [VERIFIED: test/helpers/server.mjs:59-67; 155 diagnostics/capture.mjs:32-39,127-165] |
| Build/installed artifacts | No package or bundle edits in the correction; separate root build/hygiene if required, never alter a measured executable tree between proof and gate. [VERIFIED: 162-CONTEXT.md:6-10,27-34; package.json:8-25] |

Scope is shared helper behavior, not widespread call-site edits. D-08 describes 105 suites; a current tracked top-level test reference scan saw 99 files containing `startServer` and 107 mentioning `helpers/server.mjs`. Don't relabel those different query denominators as the locked witness count; record the exact inventory method if a number is needed. One full ordinary suite is the reattestation regardless; keep the T-147-01 test assertions (preferably whole test) unchanged. [VERIFIED: `git grep -l startServer -- 'test/*.test.mjs'`; `git grep -l helpers/server.mjs -- 'test/*.test.mjs'`; 162-CONTEXT.md:27-28; test/group-mappings-api.test.mjs:417-453]

## Don't Hand-Roll

| Problem | Use | Avoid |
|---|---|---|
| Allocate endpoint | OS port `0` on the actual child HTTP listener | Parent probe/close, pools, random ports or lock files. |
| Owned readiness | Exact child pipe record + bounded health response + liveness | Any-200 checks, sleep-before-fetch, timeout inflation, automatic retries. |
| Proof and source identity | Native `node:test`, exact SHA and separately hashed read-only observer | TAP exit alone, counting JSONL rows, or changing old Phase 155 artifacts/runner in place. |

Sources: [CITED: https://nodejs.org/docs/latest-v24.x/api/net.html]; [VERIFIED: 162-CONTEXT.md:21-34; PROTOCOL.md:10-46].

## Preflight and Bounded Hunt

### Pin the right bytes and resolve the gate blocker before spending slots

- Distinguish **sealed candidate** `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046`, **160 seal-time HEAD** `5dc6e7e2a947fb67e366d47814dac0fac999de5e`, **actual unfixed execution SHA**, and eventual **exact fix SHA**. Research HEAD `60c3ba393a48f550cdd4722ff38f3e894cb9a138` has identical `server.js`, helper and both target tests versus sealed candidate, but **not** all non-planning bytes (Phase 161 DB/harness changes and release metadata). Do not claim full anchor correspondence on current HEAD: seal the qualified baseline route (pristine candidate vs explicitly accepted then-current equivalent with disclosed non-planning differences) before launch. A current-SHA hygiene issue is not permission to alter hunt baseline bytes or compare different recipes silently. [VERIFIED: 160-CONTRACTS.md:10-12,18-25; .planning/STATE.md:85-91; `git rev-parse HEAD`; `git diff <candidate> HEAD -- . ':!.planning'`; seam-only diff exit 0]
- **An ordinary clean gate is currently blocked by release identity.** `package.json` reads `"version": "3.24.2"` whereas `test/release-identity.test.mjs` hard-pins `'3.22.2'`, then asserts lock root + lock package + first CHANGELOG heading agreement; heading is `## [3.22.2]`. The working tree already had an unrelated ` M package-lock.json` (local root/root-package `3.22.2`, HEAD `3.22.1`). This is a static assertion mismatch, not a newly observed FLK-03 red. Do not stage/revert that work, relax or skip the assertion, or silently repair it in this lane. Route upstream/owner to resolve on clean bytes **before candidate proof and gate are pinned**; no gate pass on some neighboring SHA. 161 had a similar independently handled blocker. [VERIFIED: package.json:1-5; package-lock.json:1-10; test/release-identity.test.mjs:29-55; CHANGELOG.md:1-10; `git status --short`; `git show HEAD:package-lock.json`; 161-05-SUMMARY.md:73-85]

### Predeclare actual attempts, not just caps

Suggested Phase 162 schedule mirrors 155's completed matrix (freeze exact argv, order and watchdogs in a Phase 162 seal before invoking):

| Cycle | Loaded slot | Isolated slots | Notes |
|---|---|---|---|
| C1 | One full, `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | 10 exact-name fresh invocations | Natural local load; allow a full-suite watchdog above prior 534 s (e.g. 900 s, no Node timeout change). |
| C2 only if unresolved | One loaded subset, `node --test --test-concurrency=2 --test-timeout=120000 test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` | 5 exact-name fresh invocations | Require overlap of those two workers' child boot windows; prior subset 20 s, e.g. 180 s outer watchdog. |

Exact selector recipe: `node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \(D-82-6\)$' test/groups-config-api.test.mjs`. Assert the named case actually executed once and passed, not a wrapper/skip/zero-match green. Confirm the ordinary loaded target(s) also executed and preserve raw outcomes. No forced `35055`, added contention, additional workers, retries or unspent reserve use. The suggested 10+5 stays within two cycles, ≤15/cycle and ≤30 diagnostic isolates; stop earlier at named mechanism or disproved discriminator. On missing/malformed capture, failed controls, nonmatching red, or identity-incomplete matching symptom, preserve and surface the condition, never call that slot a qualifying green or a matched red. [VERIFIED: 155-ROUTE.md:17-66; 155 diagnostics/driver.mjs:48-74,158-190; test/groups-config-api.test.mjs:195-198; PROTOCOL.md:10-46]

Historical `35055` is a coordinate, not an input to force; the sealed operational signature is `EADDRINUSE` refusing a `server.js` bind in the named boot neighborhood **under suite load**, with identity. Isolation is useful for diagnosis and proof but is not a substitute for the loaded signature. Record actual endpoint, which test and boot ordinal (first/reboot/sibling), request/assign/release/bind-error/exit ordering and raw first attempt. Do not backfill Phase 149 from current observations. [VERIFIED: 160-CONTRACTS.md:16-25; 159-LEDGER.md:39-47; PROTOCOL.md:12-17,34-46]

### Capture and overlap: reuse the method, not the archived CLI

- Use a Phase 162-local, separately hash-attested observational preload (155's `NODE_OPTIONS=--import` model), not edited runtime bytes for hunt. Copy/adapt relevant logic into phase-local space; archived driver hardcodes the old anchor, output paths and old allowlist. Calibrate without spending a campaign slot: child startup/worker parent join, `errorMonitor` without a consuming `error` handler, an expected occupied-port refusal as observer-only control, positive kernel ownership and post-exit release. Account for observer overhead/sampling gaps; do not edit/archive in place. [VERIFIED: 155 diagnostics/driver.mjs:39-89,197-231; 155 diagnostics/capture.mjs:1-39,429-509; PROTOCOL.md:12-17,66-68]
- The red needs **failed child** PID + `/proc/<pid>/stat` starttime (field 22, read *while live*) + netns, attempted tuple/stage/errno, and the **actual incumbent socket** joined by local tuple + socket inode + owner PID/starttime + fd symlink `socket:[inode]` + owner netns. A failed child does not own that listener. Capture before/at the bind refusal and retain timestamps/ordering, including lag bounds or races. Use the scope-limited `ss`/proc sampling primitives on the known port; 155's sidecar peeks before bind and reacts to successful listen/exit but is not sufficient alone for a fleeting incumbent at a failed bind. Add a dedicated near-red observation/join (or pre-arm per-port capture on pre-bind), retain fast child-self starttime and owner netns in the raw schema, and mark inaccessible/ambiguous samples unknown, not no-owner. Distinguish stale predecessor (after completion), pending teardown, live sibling, external owner, designed decoy, unresolved. [VERIFIED: 160-CONTRACTS.md:18-20; 155 diagnostics/capture.mjs:62-115,250-282,307-335,476-487; 155 diagnostics/driver.mjs:297-369; 155-ROUTE.md:50-96]
- Worker overlap check: map child `ppid` to distinct target test workers (via call site/runner identity), group boot events and compare their measured time intervals on one monotonic clock. Preserve worker IDs and concrete intersecting timestamps per loaded subset invocation; concurrency flag or both names in a reporter proves selection, not overlap. For SC2 also show intersecting **live listener** intervals, different child-owned ports, successful health for both, and no original PID/socket fd after teardown. The archived capture labels **every** `port === 0` as a `probe-assigned` and derives `owned-readiness` from `process.env.PORT`; adapt to distinguish child from worker probe and read actual bound port/marker, otherwise post-fix evidence is misleading. Keep any old/new observer differences explicit in contrast. [VERIFIED: 155-ROUTE.md:38-43; 155 diagnostics/capture.mjs:127-154,436-474,544-574]

### Route stop outcome before correction

If fail-first qualifies and the causal join identifies a mechanism addressed by this seam, retain the exact red and rerun its matching recipe at fix SHA as **contrast**, separate from any proof slot. If it qualifies as a symptom but demonstrates a different mechanism or remains ambiguous, stop and surface that gap, not credit D-04 by inference. At an intact green-negative stop, present the owner the complete attempted/partial/unrun record and obtain explicit Branch A or B. Branch A writes a pre-correction diagnosis with controlled sampling and limitations, candidate mechanism, and open causal gap (`undetermined`; P7 ledger class `unresolved` where applicable); subsequent green contrast/slots support listener correctness only. Branch B records bounded-negative and no fix/proof/gate launches. Control failure or invalid budget is not an intact negative. Copy the standing trigger verbatim from 160/159 into the disposition, retain the timestamped decision, and never convert an owner authorization into historical root-cause evidence. [VERIFIED: 162-CONTEXT.md:16-25,33-34; 161-DIAGNOSIS.md:3-42,126-179; 159-LEDGER.md:39-47; PROTOCOL.md:10-17,42-57]

## Proof, Gate and Evidence Manifest

- **SC2:** After routing, run the preserved T-147-01 test and confirm the refused explicit child exits 1 with `EADDRINUSE`, no marker, and no adoption even while the test's decoy is an HTTP 200. Also produce a positive explicit-free-port success observation (setup/control, not proof credit) to check the equality path. For two overlapping defaults show distinct actual ports from distinct children, health success on exactly those ports, positive socket ownership and listener release on stop. Reverify the named reboot warnings and caller-owned directory behavior; a boot with an inherited `PORT` and high `LOG_LEVEL` is a useful non-proof smoke for marker independence. [VERIFIED: 162-CONTEXT.md:21-25; test/group-mappings-api.test.mjs:417-453; test/groups-config-api.test.mjs:181-232]
- **SC3:** Freeze both recipes and the exact correction SHA. D-09 means 40 fresh, separately launched `RUNS=1` invocations (one real `node --test` process per slot, no loop inside a test file). Use the C2 loaded subset recipe with read-only overlap evidence per slot, and the exact named isolate recipe with selection validation per slot. Keep fixture init, selected assertions and timeouts unchanged; attach the reviewed test diff or no-change digest. Contrast and controls are separate from proof even if commands coincide. Red or invalid first attempt cannot be replaced; preserve/articulate first outcome and stop the affected batch. No transfers across SHAs. [VERIFIED: 162-CONTEXT.md:30-34; PROTOCOL.md:17-40; 161-05-SUMMARY.md:57-69,89-95]
- **SC4:** One undisturbed plain `npm test` on the **same exact fix SHA**, with FLK-03 preload and opt-in services/diagnostics off, no concurrent chase jobs, and original exit unmasked by piping. Freeze reference scope at plan time: Phase 161 summary's observed `3389/3356/0/33` and digest `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7`, from its own measured candidate (`eec55ca2…` in its gate row), **not** a new measurement at current HEAD. State historical `3384/3351/0/33` separately. Predeclare any authorized test additions explicitly; compare tests/pass/fail/skip, exit, and complete sorted skip **multiset** with multiplicity (not just counts), preserving ordinary reporter semantics per 159. Gate row itself reattests all loaded helper witnesses; no per-suite rows. Run hygiene if required separately on same bytes; report unrelated failures out of scope, no opportunistic changes or replacement gate. Budget ~7–10 minutes for gate, plus ~7 minutes for 20 loaded slots using 155's measured timings, exclusive of diagnosis/contrast. Treat timings as planning estimates. [VERIFIED: 162-CONTEXT.md:27-31,74; 161-05-SUMMARY.md:63-69; 161-VERIFICATION.md:79-81; 159-LEDGER.md:175-209; .planning/STATE.md:42,85-90; 155-ROUTE.md:38-43]

Proposed `evidence/162-EVIDENCE-MANIFEST.jsonl` row design, modeled on 161; publish one attempt lineage, not one row per trace event:

| `kind` | Required role and join |
|---|---|
| `seal`, `decision`, `deviation` | Contract/protocol refs and hashes; actual byte pin, overlay hash, exact matrix and stop bars; owner choices with timestamps and local-only/unused CI. |
| `hunt` | Cycle/cell/run ID and first outcome (retain intent before launch and outcome after drain); charged diagnostic slot, exact command/selector, machine/tool versions/sanitized conditions, both sealed provenance refs plus HEAD/run identity, boot stage and trace joins; note observed/partial/missing/control separately. |
| `diagnosis`, `contrast` | Signed route or measured cause; contrast rows link baseline hunt ID and fix ID, recipe equality/differences and raw evidence. Branch A comparisons against green negatives are labeled as such, never matched fail-first. |
| `attestation` | Exact candidate SHA, before/after seam digests, reviewed allowlist + test assertion preservation and source correspondence. No per-suite rows. |
| `proof` | Unique `(batch, slot)` assigned before launch; explicit first-attempt exit/signal, countable or invalid/red classification, overlap or exact selector proof, links to artifacts. Never derive denominator from trace-event count. |
| `gate` | Exact SHA, one undisturbed run and all witness reattestation, full quadruple/exit, skip digest and count-delta accounting; nonmatching signatures indexed honestly, not hidden. |
| `receipt` | Timestamp, attributable owner, exact signoff text and scope, with disposition, SHA or no-fix, manifest/artifact hashes (digest prefix before receipt), and explicit open gap/trigger where applicable. |

Per invocation, retain raw stdout, stderr, trace and driver verdict separately under `evidence/<cohort>/<run-id>/` or in controlled retained storage for raw logs requiring confidentiality; link exact relative refs and SHA-256 digests, including readable terminal metadata. Reserve fresh paths; no overwrites. A red without durable original evidence cannot earn credit; scrub secrets from any published view and hash/retain original privately if needed rather than publishing unsafe data or substituting a redacted copy as original. Preserve failed development runs as their own artifacts. Audit distinct run IDs, hash recomputation, exact recipe SHA join, assertion preservation and no exposure before the thread's joint receipt. [VERIFIED: PROTOCOL.md:29-46,59-68; 161-DIAGNOSIS.md:96-124,170-179; 161-05-SUMMARY.md:19-27,57-65,89-106; 161-VERIFICATION.md:90-102]

## Common Pitfalls and Code Example

- Do not make all no-`PORT` starts ephemeral; the private mode is for the helper only. Do not preserve the old probe via a fallback. Don't pull `freePort`'s exported rug out from under `e2e-server-guard`. [VERIFIED: server.js:197-198; test/helpers/server.mjs:32-59; test/e2e-server-guard.test.mjs:17-25]
- Do not confuse listener callback ordering with async output delivery or with later mapping warnings. A child may exit after logging; enforce health and liveness, and keep the original rejection and cleanup policy intact. [VERIFIED: test/groups-config-api.test.mjs:181-232; test/helpers/server.mjs:73-137; CITED: https://nodejs.org/docs/latest-v24.x/api/child_process.html#event-close]
- Don't count an expected refusal, green-negative, missing identity, reporter false green or trace row as a qualifying run. [VERIFIED: 155-ROUTE.md:50-105; PROTOCOL.md:12-46]

Core API pattern only (the marker name is a proposed Phase 162 protocol, not a current enum):

```js
// Conceptual fragment for the child-owned mode, not a second listener.
server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  process.stdout.write(`bound-port=${port} pid=${process.pid}\n`);
});
```

[CITED: https://nodejs.org/docs/latest-v24.x/api/net.html#serveraddress; https://nodejs.org/docs/latest-v24.x/api/process.html#a-note-on-process-io]. Integrate the record into the existing one-listener callback; above is not a patch for explicit mode or shutdown.

## Validation Architecture

Native Node test runner, project script `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`. Wave 0 needs no framework or product fixture changes; needs source pin/release-identity resolution, phase-local observer and evidence auditor calibration, pre-sealed recipes and a clean scratch namespace. Use fast focused checks only when their cohort is declared (no extra unfixed reproductions or hidden proof reruns). [VERIFIED: package.json:19-29; 162-CONTEXT.md:16-34]

| FLAKE-01 facet | Primary check | Required evidence |
|---|---|---|
| SC1 fail-first | C1/C2 hunt and owner route | Immutable natural-red identity join, or explicit A/B signed negative route. |
| SC2 boot | T-147-01 and post-route positive overlap/teardown observations | Failed explicit bind unchanged; actual marker/endpoint/health/exit joins. Existing T-147-01 and named reboot case. |
| SC3 same-signature proof | Matched contrast + D-09 dual batches | Preserved case assertions; 20/20 valid first invocations each at SHA or explicitly unqualified stop. |
| SC4 full witness set | One untraced `npm test` | Exact SHA, quadruple/exit and skip signature; gate row is reattestation. |

## Security Domain

Scope is local runtime and evidence, not authentication/session/authorization or cryptography changes. Apply ASVS input validation and logging/data-protection concepts to the new boundary: validate record shape/PID/port, constrain network destination to loopback, reject wrong-child/decoy cases without fallback (spoofing/tampering), scope proc/ss collection to the attempted socket and authorized local ownership, keep secrets out of published evidence (disclosure), and preserve bounded shutdown and watchdog checks (availability). No change to product auth. [VERIFIED: test/helpers/server.mjs:76-138; test/group-mappings-api.test.mjs:417-453; 155 diagnostics/capture.mjs:25-39,127-165; 162-CONTEXT.md:6-10]

## Open Questions and Assumptions

1. **Execution coordinates — OPEN (owner gate, 162-01 Task 2):** Which clean, owner-approved baseline route meets the sealed equivalence bar, and which upstream commit fixes the independently observed release-identity inconsistency? This remains the blocking preflight checkpoint of Plan 162-01 Task 2; do not alter locked D-01–D-10, and do not start the hunt before the `source-pin` decision row exists.
2. **Trace coverage — RESOLVED (planned, not yet measured):** join feasibility is a calibration gate, not a hunt question — 162-01 Task 3 must demonstrate positive ownership/release and an incumbent join on real controls and freeze the observer digests before Wave 2, and 162-02 Task 1 admits only identity-complete joins (missing/ambiguous coverage recorded as unknown, never a qualifying red). Residual measurement risk stays disclosed; a control pass still does not guarantee a complete fleeting-incumbent join at a real refusal.
3. **Schedule/denominator — RESOLVED:** the gate reference is frozen to the Phase 161 measured row `3389 / 3356 / 0 / 33`, exit 0, digest `d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7` at `eec55ca218a38c632517ba6cd5588aa9f00eb26f` (historical `3384/3351/0/33` kept separate, not re-measured); the 105 figure remains a scope description, never an import-scan derivative; one plain full gate is the only SC4 artifact (D-08).

## Sources and Confidence

- **Primary:** `162-CONTEXT.md` (locked decisions), `.planning/REQUIREMENTS.md`, `.planning/STATE.md`, `160-CONTRACTS.md` FLK-03, `155-ROUTE.md` and its read-only diagnostics, Phase 149 deferred items, `159-LEDGER.md` FLK-03, `161-DIAGNOSIS.md` and 161 proof/gate summaries. P8 exact reference: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`.
- **Runtime docs (MEDIUM, version-family):** Context7 `/websites/nodejs_latest-v24_x_api`; [net](https://nodejs.org/docs/latest-v24.x/api/net.html), [child_process](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [process I/O](https://nodejs.org/docs/latest-v24.x/api/process.html#a-note-on-process-io).
- **Confidence:** HIGH for source seam and locked evidence rules; MEDIUM for calibrated capture feasibility/timing until observed; no causal confidence assigned to the historical red's incumbent. Recheck local status/SHA and tools immediately before sealing.
