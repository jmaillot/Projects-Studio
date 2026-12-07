# Phase 156: Restore Lock & Outbox Chase (two independent proofs) — Research

<user_constraints>
## User Constraints (from CONTEXT.md)

<!-- DATA_B7k4mt9Q_START — verbatim locked decisions and scope from 156-CONTEXT.md:29–79,103–105 -->
### Locked Decisions

### Discriminator architecture
- **D-01:** Shared tooling, separate modules — one trace/ledger system with two boundary-specific capture modules; audits attribute each red to its own boundary. Reuses the Phase 155 driver pattern once.
- **D-02:** Event-ordering capture (passive) — capture DB-row writes (lock claim/release, outbox insert) + pollRoute observation timestamps, reconstruct ordering post-hoc. Passive, low observer effect (same philosophy as Phase 155's kernel join). No seam wrappers unless passive ordering proves inconclusive.
- **D-03:** Joint calibration wave first — one calibration wave validates capture on both boundaries before any diagnosis spending (mirrors Phase 155 Wave-1 calibration gate).

### Reproduction budget & rarity
- **D-04:** Mirror Phase 155 caps — predeclared loaded + isolated cycles with the earlier-of stop (~30 isolated / 2 completed cycles), shared shape as Phase 155.
- **D-05:** MAILER.enabled gating is a first-class discriminator input for :1003 — capture mailer state at enqueue time for every attempt so 'zero claims' outcomes are always attributable to gating vs failure. Evidence, not assumption.
- **D-06:** Owner checkpoint on no-repro — if a boundary's budget expires without reproducing its red, that boundary routes to the same owner checkpoint as Phase 155 (accept-exception / provide-historical-trace / keep-open); never auto-close.

### Joint vs independent proof
- **D-07:** Separate proofs + combined gate — each correction's ×20 batch runs against its own boundary with zero evidence cross-borrowing; a final combined gate (both shipped fixes together, scoped suite) verifies they don't interact. 'Separately and together' = both.
- **D-08:** Scoped subset, defer full gate — combined gate uses the scoped consumer subset (D-13); full suite deferred to Phase 159.
- **D-09:** Combined gate on shipped fixes only — if one boundary ships a fix and the other closes as exception, the combined gate runs against the shipped fix(es) alone; the exception boundary records not-fixed with zero proof credit (Phase 155 precedent).

### Exception-path parity
- **D-10:** Same bar per boundary — Phase 155's D-03 bar applied to each boundary independently: discriminator ran on the red conditions + bounded attempt log + zero-leakage/repro evidence + immediate @jmaillot checkpoint. Missing provenance SHAs are escalated indeterminates, never auto-satisfied.
- **D-11:** Independent routing, shared wave — both boundaries diagnose in the same wave but route independently; one can ship a fix while the other hits its checkpoint; Wave 3 qualification handles whichever routes exist.
- **D-12:** Single joint checkpoint — if both boundaries route owner-review, ONE checkpoint presents both outcomes together (fewer round-trips; decisions recorded per boundary).

### Historical-gap handling
- **D-13:** One shared historical file — a single `156-HISTORICAL.md` covering both boundaries with per-boundary indeterminate sections; each boundary's checkpoint offers provide-historical-trace independently. Start indeterminate (no raw logs provided at discussion time; reopening trigger covers late-arriving logs).

### Diagnostic artifact location
- **D-14:** Fresh 156 diagnostics/ directory — Phase 156 tooling lives in its own `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/` directory, importing the Phase 155 driver pattern as code reference, not mutation. Keeps per-phase evidence self-contained.

### Assertion preservation
- **D-15:** Red file fully read-only — `test/restore-overwrite.test.mjs` is not edited at all in this phase; evidence is read-only against the red file; corrections are runtime-side only. Strongest zero-weakening guarantee (roadmap requires original assertions preserved byte-for-byte).

### Requalification
- **D-16:** 8-suite direct set — requalification for a shipped correction: restore-overwrite (red file), restore-instance, restore-routes, email-outbox, backup-scheduler, pg-matrix, backup-ftp-restore-gates, backup-smb-restore-gates. Mirrors Phase 155's scoped-gate size; full gate deferred to Phase 159.

### Phase 159 coordination
- **D-17:** Standard handoff + trace index — flag any semantic change in the SUMMARY (even signature-compatible); record trace-artifact locations and batch IDs for Phase 159's integrated qualification archive.

### FLK-03 spillover
- **D-18:** Capture-only, no chase — if a :35055 EADDRINUSE red with matching signature appears during 156's loaded replays, record the observation append-only in FLK-03's evidence log but do NOT run the Phase 155 discriminator or spend 156's budget on it. Phase 155's keep-open route owns FLK-03.

### Engine coverage
- **D-19:** SQLite-only diagnosis — diagnose and reproduce on the default engine; both historical reds occurred there. pg-matrix stays in the requalification set so cross-engine safety is still qualified if a fix ships.

### Delivery-pass race (:1003)
- **D-20:** First-class dimension — the un-awaited `runEmailDeliveryPass()` post-commit race is a named discriminator dimension for :1003: the capture module records delivery-pass start/finish alongside enqueue and observation so 'competing consumer' vs 'lag' vs 'failed enqueue' is directly distinguishable (roadmap criterion 2 names exactly these).

### Edit lane
- **D-21:** server.js only — corrections live in server.js runtime code (lock release / outbox enqueue paths); test helpers untouched; Phase 155's helper seam stays frozen; no Phase 156→155 coordination flag. 'One coordinated file lane' = server.js only.

### the agent's Discretion
- Concrete capture-module design, ledger schemas, driver subcommand surface (mirroring the Phase 155 interface-matrix convention), suite sampling order within D-16, and the exact loaded-replay shapes within the predeclared budget.

### Deferred Ideas (OUT OF SCOPE)
- (none captured — all discussion stayed within the phase boundary)
<!-- DATA_B7k4mt9Q_END -->
</user_constraints>

**Researched:** 2026-12-06 · **Domain:** backend restore lifecycle and database visibility · **Confidence:** HIGH on static ordering and protocol; historical mechanisms unproven.

## Summary

The ordering hazards are real in source, but **are not yet diagnoses of either historical red**. The overwrite unit emits finish before cleanup/lock release; separately, the run writer updates `done` before checking the mailer and inserting recipient rows. A reader can in principle see `done` before either effect, but that does not distinguish a late release, holder mismatch, reader/DB identity mismatch, failed enqueue, or other consumer. Diagnose independently and do not pre-authorize one shared fix. [VERIFIED: export/restore.js:2459–2473; server.js:4321–4391; test/restore-overwrite.test.mjs:867–886,960–1015]

**Recommendation:** use three waves: joint calibrated capture → bounded independent diagnosis and routing → sequential evidence-authorized `server.js` corrections with per-fix contrast/×20 and final scoped interaction gate. No test/helper edits or implicit pass credit for non-repro. For D-08's parenthetical, D-16 names the eight suites; D-13 describes the historical file, not the gate. [VERIFIED: 156-CONTEXT.md:31–76]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Planning implication |
|---|---|---|---|
| Overwrite route dispatch and identity | API/backend | DB | Join returned restore ID to start-row actor and lock claim; backup input ID is different. [VERIFIED: server.js:12255–12303] |
| FLK-04 release and terminal visibility | API/backend lifecycle | DB commit + reader | Holder CAS and actual read matter, not only function return. [VERIFIED: server.js:6885–6893; test/restore-overwrite.test.mjs:870–882] |
| FLK-05 enqueue vs delivery | API/backend producer and worker | DB commit + reader | A persisted producer claim is not a delivery attempt; keep both planes distinct. [VERIFIED: server.js:3953–4059,4336–4391] |
| Calibration, matching, independent proofs | Test/evidence harness | API/DB observers | Original fixture and assertion remain the oracle. [VERIFIED: 156-CONTEXT.md:31–47,54–61] |

<phase_requirements>
## Phase Requirements

| ID | Required behavior [VERIFIED: .planning/REQUIREMENTS.md:11–15] | Research support |
|---|---|---|
| FLK-04 | restore-overwrite :882 restore_lock transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 150) | Exact done/reader join, release CAS outcome/commit, lock holder and generation identity. |
| FLK-05 | restore-overwrite :1003 outbox-claims transient is root-caused and fixed — correction shipped with matching red-before/green-after evidence and ×20 isolated no-retry proof (routed from 151) | Effective enqueue gate, expected recipient claim set, commit visibility and delivery pass attribution. |

</phase_requirements>

## Project Constraints (from AGENTS.md)

- Do not push from the research or chase plans. If a release session pushes to `main`, synchronize `package.json` version with one new annotated `v*` tag on the pushed SHA; select next free patch for fixes/docs or minor for features, never reuse/move a tag; push tag and verify `docker-publish` via `gh run list --repo jmaillot/Projects-Studio --limit 1`; report failure, no retag/delete without user request. Keep release work separate from the `server.js` correction lane. [VERIFIED: AGENTS.md:3–39]
- Zero new runtime dependencies, DDL, pin moves, retry masking or assertion weakening; no adapter/WAL architecture work. [VERIFIED: .planning/REQUIREMENTS.md:3–5,36–40; 156-CONTEXT.md:57–76]

## Standard Stack

| Component | Planning use | Verified basis |
|---|---|---|
| Node `>=24` / `node:test` / TAP | Exact-name invocation using the ordinary runner's time/concurrency settings; no dependency installs | [VERIFIED: package.json:7–28; Phase 155 diagnostics/driver.mjs:44–51]; local `node --version` → `v24.21.0`, `npm --version` → `11.19.0` |
| `node:sqlite` / `DatabaseSync` | Same fixture; independent read-only short snapshots for committed visibility, with no held transactions or checkpoint operations | [VERIFIED: test/restore-overwrite.test.mjs:736–748]; memory probe `sqlite_version()` → `3.53.4`; [CITED: https://nodejs.org/docs/latest-v24.x/api/sqlite.html]; [CITED: https://www.sqlite.org/isolation.html] |
| Existing dual-engine DB facade | Transaction-scoped operations only if supported by diagnosis; preserve engine parity | [VERIFIED: db-adapter.mjs:636–719] |
| Dedicated disposable Postgres | Use actual matrix, not skipped coverage; run using its existing `POSTGRES_TEST_URL` convention on a scratch DB only | [VERIFIED: test/pg-matrix.test.mjs:1–20,35–42,76–81] |

No new packages; package legitimacy audit not applicable. No real SMTP service required for the exact fixture; keep its loopback config and do not substitute proof of delivery for proof of claims. [VERIFIED: test/restore-overwrite.test.mjs:960–1010]

## Environment Availability

- Node, npm and built-in SQLite were probed above. `docker info --format '{{.ServerVersion}}'` → `29.9.3`; `docker image ls` includes `postgres:17-alpine`, matching the matrix runbook. No PostgreSQL service was started or exercised in research. Live matrix execution is a Wave 3 preflight, not a claimed green.

## Architecture Patterns

### Existing pipeline and independent discriminator cuts

```
overwrite request → route validates and claims global lock → returns restore run ID
                         └→ background unit applies overwrite → emits finish
                                └→ guarded terminal write → eligible recipient inserts → schedule async delivery
                           unit completes cleanup → holder-checked release
exact-run test reader ─────────────────────→ sees done → reads lock OR reads producer claims
```

[VERIFIED: server.js:12255–12303,4321–4397; export/restore.js:2459–2473; test/restore-overwrite.test.mjs:867–886,999–1015] This diagram shows source/control order, not inferred cross-process commit timestamps. The asynchronous route audit and reply can interleave with the unit.

Project overwrite also emits `kind: 'finish'` before the enclosing unit's `await release()`; `failWith` emits `kind: 'fail'` before its best-effort release. Both siblings matter to the repair safety check; neither is the workspace red. [VERIFIED: export/restore.js:1879–1889,1927–1933,2119–2134]

- **FLK-04.** Capture claim CAS and generation (`claimed_by`, `claimed_at`), exact response restore run ID and `restore_runs.created_by`, actual poll hit and assertion read, and release attempt/result/commit (or absence before a confirmed completion boundary). `releaseRestoreLock` returns `res.changes === 1`, while the unit's callback treats failures best-effort. Late release means the assertion saw the **same** generation held and it then cleared by its own committed CAS. Leak means the same generation remained after documented in-process completion/settle, with absent release, thrown error, or zero-change CAS explained; teardown or a subsequent boot sweep is not release proof. A different actor/generation, DB inode or process is an identity mismatch/new claim, not a leak; `claimed_by` is an actor ID, **not** a run ID. If the same generation was released before a stale read, separately test reader visibility rather than infer wrong identity or delay. [VERIFIED: server.js:6885–6899,12261–12303,4653–4663; export/restore.js:1913–1933,2461–2463]
- **FLK-05.** Capture terminal CAS, effective `MAILER.enabled` at enqueue decision (including local env fixture at boot and false/true gate branch), `trigger` eligibility, expected distinct recipient identities, INSERT attempts/results, commit/rollback and exact-key read (`restore-alert:<runId>:%` plus `ctx.runId`, `outcome`, kind). Zero before insert with later valid commits is lag; eligible branch with SQL errors, rollback, no expected recipients, or no matching committed rows through the terminal boundary is a failed/missing enqueue candidate requiring the precise cause; disabled gate is distinct. Wrong DB/run or wrong `dedup_key`/ctx/recipient falls under identity, not lag. Record a pass ID/source, request/schedule vs **actual** start and finish, selected row identities, CAS, resulting mutation and any purge. A competing consumer can explain zero only with evidence that exact committed rows subsequently disappeared or changed match identity before the test read. Baseline delivery updates attempt/status by ID, does not remove newly inserted rows via normal send outcomes, and the pass deletes by row age; `:1002` has no status predicate. Start/finish overlap or a failing SMTP send alone is therefore not a viable attribution. [VERIFIED: server.js:4321–4391,3953–4059; mailer.js:1383–1409; test/restore-overwrite.test.mjs:960–1010]

### Wave 1: passively observe first; make incompleteness explicit

- Use one diagnostic driver with two event adapters in the phase's own directory. Follow Phase 155's `spawn`/TAP/append-only/audit contract; do not import its executable CLI as a module or modify its tooling. Run only in an anchor-equivalent private fixture/checkout during diagnosis and attest full base SHA, executable byte diff, diagnostic hashes and Node/env fingerprint separately. A read-only command audit in research compared the named runtime, test and package paths to `91f0fc8f`: no diff; test SHA256 `13e30bac3221f90128934c35039a6ce615c5660ccab35d152ad0223bae5ee361`, helper `f9f8bf7d9218cbb6faa40a9f2bd7161d360361c37bd78103e3056625d5a5daf9`. Re-attest at execution. The Phase 155 helper outcome was unchanged; its keep-open route is not inherited by either boundary. [VERIFIED: 156-CONTEXT.md:12,19–20,54–76; .planning/STATE.md:59,75–77; Phase 155 diagnostics/driver.mjs:10–48,86–110; local git diff and sha256sum]
- Start with short, indexed autocommit read-only observations from a **separate** process/connection, joined to existing app/test output and process/fixture identity. Observe before the route where possible and through controlled completion, not merely before teardown. Join on attempt ID, worker/server PID + birth identity, canonical DB path + device/inode, test name, route-returned run ID and actor, with a common clock or verified clock mapping and per-process sequence. Preserve time intervals (last absent, first present; call/return) and mark overlap as unknown. `finished_at`/`created_at` are logical row timestamps, not commit time; `db.run` return/changes alone is not necessarily an independent commit (especially on SQLite's shared connection while a transaction is active). Never pin WAL or issue a checkpoint; track observer misses, errors, and latency. [VERIFIED: test/helpers/server.mjs:48–74; db-adapter.mjs:636–719; server.js:4322–4325,4365–4388; CITED: https://www.sqlite.org/wal.html]
- **Known observability gap for planning:** `pollRoute` uses a local callback and emits no timestamp; good TAP shows entire test end after `finally`, not the decision read. DB snapshots don't reveal CAS errors, mail gate branch choices, or function start/finish. Record the passive coverage gap explicitly; if an unmodified passive attempt cannot produce those required events, D-02 permits a separately hashed diagnostic-only fallback after a documented inconclusive passive check. Do **not** edit `test/restore-overwrite.test.mjs`, even for instrumentation. One candidate is a diagnostics-only preload observing only selected SQLite statement reads/results in the test worker, and minimal site markers on the server **in a disposable overlay**, with no async waits, writes to fixture DB, pauses, knobs in shipped runtime, or changes to fixture/queries/assertions. Prefer fixed-size allowlisted records emitted out of band, record timing overhead and dropped rows, and keep overlay off for the actual ×20 proof and scoped gate. A companion sampler is not the actual assertion reader; never pass calibration because temporal samples happen to agree. [VERIFIED: test/restore-overwrite.test.mjs:740–748,771–786,873–885,1001–1014; 156-CONTEXT.md:31–33,72–76] Preload/marker fidelity is a proposed experiment, not a proven capture capability.
- Gate Wave 2 on both captures calibrated against each original named case, plus separate positive/negative controls for the classifier (late-clear vs still-held/mismatched; delayed inserts vs disabled gate/failed enqueue/wrong ID/pass touching same row). Classifier fixtures can be synthetic; they never count as diagnosis or fail-first. Demand at least one valid real joined lifecycle per boundary, with the effective mailer gate and pass coverage explicit (a pass still active at teardown is right-censored, not a finish). Verify TAP name, real fixture and coverage, no held transaction, no leaked observer or child, and comparable uninstrumented vs traced behavior. Do not open diagnosis spending on missing events or observer-induced red. [VERIFIED: 156-CONTEXT.md:31–44,69–76; PROTOCOL.md:10–32]

### Wave 2: bounded diagnosis and independent routes

- Predeclare shared loaded cycles and per-signature stop accounting. Recommended shape: cycle 1 ordinary argv via `npm test`/equivalent with no selector once (historical concurrency 2, **diagnosis only**); cycle 2 one predeclared order/overlap subset e.g. overwrite + restore-instance, also unfiltered. Phase 155 precedent: ≤15 fresh isolated named invocations per cycle / ≤30 per independently tracked chase, stop earlier on 2 cycles, named mechanism or disproved discriminator; report total subprocesses as well as per-boundary counts. An unrelated red or capture loss is not a matched red or a negative result. Spend no more for a routed boundary; shared loaded run may contribute distinct attributed observations, never shared proof slots. Record concurrent worker overlap or label it unproved. If FLK-03 same-signature appears, preserve its observation append-only and do not re-open that chase here. [VERIFIED: package.json:20; Phase 155 diagnostics/driver.mjs:52–70; 156-CONTEXT.md:36–48,66–70; PROTOCOL.md:38–57]
- Start one `156-HISTORICAL.md` with independent unknowns. FLK-04: Phase 150 first local full suite and only one archived red; FLK-05: Phase 151 full suite **and** isolated red, selector unknown. Both historical red SHAs unknown. Anchor `91f0fc8f17d33a61ff33d4a0232fbc09da882537` and comparison gate `feefd23bc89e2b1f714a3b557de7074cfdb407f3` are separate roles, not historical provenance. Do not use D-89 or the Phase 153 DR label as red evidence. Accept deterministic contrast only with archived-mechanism mapping, not an arbitrary injected delay that forces a red. [VERIFIED: FLK-04.md:7–31; FLK-05.md:7–31; PROTOCOL.md:5–17]
- Freeze an independently auditable route and matched contrast recipe per boundary before any correction. If unresolved, take the immediate @jmaillot checkpoint with all attempts, evidence/coverage/leakage counts and remaining gaps; if both need review together, one prompt and two recorded decisions. `provide-historical-trace` is a request to validate evidence, not closure. `accept-exception` is only valid when the per-boundary D-10 bar is evidenced and owner decision/reopening trigger recorded; missing provenance stays escalated, no manufactured exception qualification. `keep-open` or non-qualified exception means not fixed, no proof credit. Reopening trigger: verifiable original evidence or exact traced matched red at anchor-equivalent bytes. [VERIFIED: 156-CONTEXT.md:36–52; Phase 155 155-CONTEXT.md:24–27; PROTOCOL.md:42–64]

### Wave 3: qualify only authorized corrections

- Use **one writer** in `server.js`. If lock ordering is proven, plan complete-unit finalization (e.g. make the server's overwrite-scoped terminal publisher observe unit/release completion; validate re-entrance and terminal-error behavior) rather than moving lock release before cleanup or doing an unconditional unlock. If enqueue ordering is proven, consider publishing the guarded terminal transition and eligible claim set atomically via a scoped `db.tx` and scheduling delivery after commit; do not await SMTP. These are conditional designs, not predetermined changes. Keep existing actor CAS semantics, backup/restore exclusion, early response, best-effort history/alert expectations, duplicate terminal event guard, per-recipient dedup, DR skip, failed/disabled semantics and retention. Explicitly plan the enqueue failure behavior before merging: a rollback that forever leaves a successfully applied restore `running` is not an acceptable accidental contract; if keeping best-effort and atomic visibility cannot be reconciled within lane, checkpoint. Preserve correct non-overwrite behavior, and don't mistake Postgres facade-in-transaction global `db.run` for tx-scoped `tx.run`. [VERIFIED: export/restore.js:1913–1933,2459–2473; server.js:4274–4397,6885–6899,12255–12303; db-adapter.mjs:641–719]
- If deferring terminal publication, don't await a unit-completion promise *inside* the terminal callback that the unit itself awaits. Store and acknowledge the event, then finalize externally if that design is chosen. A second release by the same actor can clear a **new** claim because the baseline CAS matches only `claimed_by`; guard a reused callback per run or prove generation isolation rather than adding a blind release on settlement. Add targeted evidence for same-actor reentry and for import/DR non-interference if the writer seam changes. [VERIFIED: export/restore.js:1913–1933,2119–2134,2459–2463; server.js:4278–4285,6890–6893,12276–12303]
- A lock fix buffering terminal publication may **also** hide the enqueue window; an outbox fix slowing/atomicizing finish can change the lock window. To isolate, plan the matched contrast and ×20 for each patch against **its own correction-only executable tree**, then compose in serialized `server.js` order and re-run the scoped suite on the integrated SHA. Independent qualification can use private scratch candidates with attested commits and patches; do not simultaneously edit the shared lane. If corrections cannot be isolated on comparable bytes, do not give them two independent proof credits; escalate before shipping. Keep scope-specific mechanism assertions and record all semantic changes even if interfaces unchanged. [VERIFIED: 156-CONTEXT.md:41–47,57–76; PROTOCOL.md:10–32,59–64]
- Suggested driver interface matrix: `calibrate` + `audit-calibration` (`CAPTURE_OK` only when both boundary audits pass); `diagnose --cycle N` + `audit-diagnosis --boundary ID --require-route`; `contrast --boundary ID --side red|green`; `proof --boundary ID --batch ID` + `audit-proof`; `qualify` + `audit-closure`. Predeclare required args/sentinels/exit codes and negative controls before cross-wave use. Audits never launch cases; `ROUTE_BLOCKED` should block only the affected correction. Ledger intent-before-invocation/outcome-before-interpretation, per attempt/batch unique IDs, origin/path/digest, P5 coordinates, outcome, skip vs unknown vs run counts. Append new per-signature records without altering historical prefixes. `SUMMARY`/trace index hands off batches, route, raw-vs-sanitized custody, scoped candidate SHA/log and semantic deltas to Phase 159. [VERIFIED: Phase 155 diagnostics/driver.mjs:10–26,67–84; 156-CONTEXT.md:39–67; PROTOCOL.md:34–68]

## Don't Hand-Roll

| Need | Reuse | Avoid |
|---|---|---|
| Launch, filter, classify actual test results | `node:test` and Phase 155's escaped-name TAP runner pattern. [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html] | New fixture/test copy, exit-only matcher, suite pass counts as proof slots. |
| Committed visibility | Short `DatabaseSync` read-only statements; if product repair uses a transaction, use existing DB facade tx scope. [VERIFIED: db-adapter.mjs:645–719; CITED: https://nodejs.org/docs/latest-v24.x/api/sqlite.html] | WAL parser/DDL triggers or a second DB framework; held observations or fixture writes during diagnostics. |
| Side-effect handling | Holder CAS, terminal CAS, existing mail delivery chain and outbox keys. [VERIFIED: server.js:4017–4059,4321–4391,6885–6893] | Force unlock, remove mailer gate, artificial delays/retries, awaiting SMTP, or a permanent test seam. |

## Common Pitfalls

1. **First seen ≠ first committed.** Do not order overlapping intervals or equate `created_at` with commit. A test reader `get` result, a SQLite changes count, and a separate observer read are three distinct events. [VERIFIED: db-adapter.mjs:636–719; CITED: https://www.sqlite.org/isolation.html]
2. **Quick teardown can erase the answer.** Both exact tests stop the server and delete the data directory in `finally`; tail capture at the writer/observer before fixture cleanup, and classify process death or a missing tail as censored unless proved otherwise. Preserve only redacted traces, not the test DB. [VERIFIED: test/restore-overwrite.test.mjs:861–885,1011–1015]
3. **A delivery pass is not proof of disappearance.** Match row IDs/dedup and before/after state; the actual test counts committed rows across all statuses and explicitly checks duplicate/ctx identity. [VERIFIED: server.js:3953–4059; test/restore-overwrite.test.mjs:1001–1010]
4. **Gates are distinct.** Loaded reproduction, matched contrast, 20 clean isolation slots, scoped integrated gate and Phase 159 unchanged ordinary gate are different claims. Do not substitute a green decision from a different SHA; if uncorrected boundary fails at the scoped gate, record the actual non-green gate and route it, not a hidden exclusion/rerun. [VERIFIED: PROTOCOL.md:10–32,59–68; 156-CONTEXT.md:41–47,57–64]

## Code Examples

### Exact test invocation

Node test runner (local `v24.21.0`), package.json runner settings. Driver should pass argv directly and escape anchors; only an exact positively identified TAP test result with the appropriate outcome counts. [CITED: https://nodejs.org/docs/latest-v24.x/api/test.html; VERIFIED: Phase 155 diagnostics/driver.mjs:44–51; package.json:20]

<!-- DATA_Z2gN6mP4_START — verbatim ordinary command, package.json:20 -->
`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`
<!-- DATA_Z2gN6mP4_END -->

<!-- DATA_Xs7hU3r8_START — exact anchor test strings from test/restore-overwrite.test.mjs:867,960 -->
- FLK-04 exact name: `89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)`
- FLK-05 exact name: `89-05 overwrite route outbox gate: a done overwrite claims one restore_alert per recipient (Super Admins + Backup Operators — D-89-28 via the 89-04 Task 3 machinery)`
<!-- DATA_Xs7hU3r8_END -->

Example argv after applying the escaped-name pattern by the driver (placeholder, not historical selector): `node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap '--test-name-pattern=<escaped-full-name-anchored-at-both-ends>' test/restore-overwrite.test.mjs`.

## Validation Architecture

| Requirement | Existing oracle / quick action | Required evidence |
|---|---|---|
| FLK-04 | Above command with its exact case; `:882` null lock plus upstream overwrite assertions. [VERIFIED: test/restore-overwrite.test.mjs:867–886] | Calibrated exact-run done/read/release discriminator → matched red/green → 20 clean fresh FLK-04 invocations on FLK-04-only correction. |
| FLK-05 | Above command with its exact case; `:1003` exactly two, no duplicates, kind/outcome/run checks. [VERIFIED: test/restore-overwrite.test.mjs:960–1015] | Calibrated gate/enqueue/pass/read discriminator → separate matched red/green → 20 clean fresh FLK-05 invocations on FLK-05-only correction. |
| Joint scoped gate | Proposed command below; no name selector, normal concurrency/timeouts, live disposable matrix. [VERIFIED: 156-CONTEXT.md:41–44,60–64; test/pg-matrix.test.mjs:1–9,35–42] | Single integrated candidate covering every shipped fix, suite identities and skip counts attested. If no fix ships, no combined qualification credit. |

The brace expansion maps the eight file basenames in D-16 (quoted above) to the current `test/*.test.mjs` layout; all eight filenames were confirmed by `ls`.

```
node --test --test-concurrency=2 --test-timeout=120000 test/{restore-overwrite,restore-instance,restore-routes,email-outbox,backup-scheduler,pg-matrix,backup-ftp-restore-gates,backup-smb-restore-gates}.test.mjs
```

Supply `POSTGRES_TEST_URL` privately for the combined gate only; `pg-matrix` drops/rebuilds its schema, so never point it at a shared or developer DB. Check that the live matrix actually ran (a default skip is not engine coverage). FTP/SMB gate tests include source-shape pins: keep route seam/config plumbing intact. [VERIFIED: test/pg-matrix.test.mjs:35–42,76–81; test/backup-ftp-restore-gates.test.mjs:1–26,30–38; test/backup-smb-restore-gates.test.mjs:1–29,33–38]

**Wave-1 gap:** only diagnostic tooling and auditable calibration/control coverage are new, not application test files. Retain `git diff --exit-code <base> <candidate> -- test/restore-overwrite.test.mjs test/helpers/server.mjs` output/diff review and hashes in each batch. Pin assertion file equivalence across diagnostic runs too. No proof slots from calibration/diagnosis; one red fails a batch and no replacement. Phase 159 alone gets full ordinary qualification (`npm test` unchanged). [VERIFIED: 156-CONTEXT.md:54–76; PROTOCOL.md:19–32,59–64]

**Sampling:** per tooling change, run the no-launch contract/negative controls; after Wave 1, audit both calibration rows; after Wave 2, audit independent routes; Wave 3 uses its predeclared contrast, isolated proof batches and the scoped gate. Do not add exploratory exact-case runs outside the calibration/diagnosis/proof ledgers.

## Security Domain

| Category | Application and control |
|---|---|
| V2 Authentication / V3 Sessions | Keep existing identities and sessions; join via run/actor/database IDs, never persist cookies, passwords or auth headers. No changes to auth/session expected. |
| V4 Access Control | Preserve route role/refusal checks, holder-checked lock and backup exclusion, recipient union and DR skip. Don't add a remotely accessible trace or force-release surface. [VERIFIED: server.js:4351–4364,6885–6899,12241–12275] |
| V5 Validation | Keep parameterized reads and allowlist event schema/payload; treat strings/logs as untrusted. Use owned scratch paths and an isolated database. [VERIFIED: server.js:4321–4325,4351–4367; Phase 155 diagnostics/driver.mjs:17–26] |
| V6 Cryptography | No change required; local redaction/digests via existing Node built-ins, not an auth feature. [VERIFIED: Phase 155 diagnostics/driver.mjs:28–33,86–94] |

Threat checks: avoid disclosure from raw DSNs, SMTP config, outbox ctx, full DB snapshots and test output; use private scratch and only redacted allowlisted traces in git. Avoid scope tampering: validate test/fixture/process joins and base/overlay hashes, protect append-only evidence, and never run diagnostics against operator data. Keep loopback-only fixtures. [VERIFIED: Phase 155 diagnostics/driver.mjs:17–26; test/pg-matrix.test.mjs:18–20; test/restore-overwrite.test.mjs:960–968]

## Open Questions (RESOLVED)

- RESOLVED: Which exact mechanisms caused the historical reds — **Unproven** at research time by design; no research invocations of either case were run. Start each history section indeterminate and use Wave 2 routing only after Wave 1 calibration (implemented by Plans 02-01/02-02).
- RESOLVED: Can passive observations meet actual-reader, gate and pass start/finish completeness at acceptable observer cost — **Unverified implementation question**; it is a mandatory calibration gate (Plan 01, D-02). Record missing coverage and use only D-02's narrow fallback; never claim that snapshots alone can resolve code branches.
- RESOLVED: Exact settlement/observation horizon, cycle 2 load and tooling schema — proposed design decisions, not inferred historical facts. Predeclare and freeze in the plan (Plan 01 `<interfaces>` freeze + Plan 02's predeclared cycles). No assumed package compatibility or dependency is required.

## Assumptions Log

| ID | Assumption to validate | Risk if wrong |
|---|---|---|
| A1 | [ASSUMED] Narrow diagnostic observation can capture actual reader/producer/consumer events with low enough observer effect; Wave 1 must validate it. An in-memory local probe found `get` and `all` descriptors writable (`true true`), but did not verify any preload or server capture. | False attribution or altered scheduling; block Wave 2 if calibration fails. |

## Sources and Metadata

- Canonical: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`, plus sibling `FLK-04.md` and `FLK-05.md` (all three in each applicable PLAN `canonical_refs`; each fix task cites the protocol). Verified in repo, high confidence on provenance/obligations.
- Runtime and original tests cited above; Phase 155 driver/context and phase state. High confidence on static call order and behavioral oracle, not on historical causality.
- Official [Node 24 test](https://nodejs.org/docs/latest-v24.x/api/test.html), [SQLite binding](https://nodejs.org/docs/latest-v24.x/api/sqlite.html), [SQLite isolation](https://www.sqlite.org/isolation.html) and [WAL](https://www.sqlite.org/wal.html) via Context7, medium confidence per GSD seam. Availability probes were read-only; no products, test files, locks or historical evidence modified in research. Valid through the current anchor and locked decisions; recheck if executable bytes or fixture environment changes.
