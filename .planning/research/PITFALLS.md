# Pitfalls Research — v3.23 Leftovers Sweep

**Domain:** Evidence-led stabilization of Projects Studio's existing Node suite (SQLite/Postgres, GitHub Actions).
**Researched:** 2026-12-06
**Confidence:** HIGH for the locked protocol, checked test contracts and recorded history; MEDIUM for candidate failure mechanisms, not diagnoses. No new reproduction or qualification runs were performed for this research.

**Anchor:** v3.22 candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3`: **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** in the qualifying local suite, including the named default-off WAL harness skip. This is not a claim that every publication run was green. Phase names below are proposed work packages, not assigned roadmap IDs.

## Critical Pitfalls

### Pitfall 1: Counting the wrong evidence as reproduction or proof

**What goes wrong:** A green retry, same-SHA tag pass, induced diagnostic timeout or unrelated stress failure becomes a claimed reproduction or fix. A selector can even match zero target cases while the process exits green.

**Why it happens:** A rerun answers whether a failure happened again under that run's conditions; it does not say why the original run failed. A harness smoke answers whether the recorder works, not whether the historical fault happened.

**How to avoid:** On unchanged bytes, preserve the original red and define a signature (named case, failing assertion/error, lifecycle stage and identity). Record SHA/tree, exact invocation/selector and executed-case count, CI run/attempt/event/job or local environment, Node/engine, concurrency, temp-storage/load conditions, duration, exit status and artifact. Separate natural red, controlled replay of the *same* mechanism/signature, diagnostic smoke, non-reproduction and post-fix proof. Predeclare a bounded attempt/time budget; retain every outcome. To ship a correction, show matching red on the unfixed tree and green under the same discriminator on the corrected tree, then **20/20 independent isolated attempts at retries=0**, fresh state, no replacement of failed attempts. Also check the original load/topology shape when isolation removes the trigger. A capped green batch is non-reproduction within scope, not an estimate of zero flake probability.

**Warning signs:** Only final CI conclusion or exit code is retained; test skipped/not selected; passing attempts are pooled across SHAs; forced failure changes the asserted behavior; 20 runs used as retries until green.

**Phase to address:** Evidence intake and all corrective lanes; audit at close-out.

### Pitfall 2: Making a timing symptom disappear without preserving the contract

**What goes wrong:** Adding sleep, retries, unbounded polling, larger timeouts, serial CI or looser assertions produces green without a mechanism. Polling “until assertion passes” can conceal duplicates, wrong identities or permanent writer failure.

**Why it happens:** An asynchronous trigger acknowledgment or `done` state is easy to mistake for proof of all downstream side effects. Conversely, some effects really are required at that boundary; extra waiting would hide a product regression.

**How to avoid:** Establish the intended happens-before contract from the code and trace first. Prefer a deterministic event/barrier, with listeners armed before the action; only for an evidenced asynchronous effect, observe the correct run-scoped completion condition with a hard deadline and bounded individual operations. Keep mutation single-shot; never reissue POST/restore/upload to obtain a pass. On expiry fail with stage, elapsed time, last state and bounded error context. Preserve assertions and their semantic boundary; inspect assertion diffs and negative controls, not just counts. In particular, do not change D-89's 60-second ceiling or its recorded `3/0 + 1/2` poll contract. If the trace shows a lost effect or a violated synchronous contract, fix the evidenced producer/lifecycle seam rather than shifting the test later.

**Warning signs:** `setTimeout` added as sequencing; an accepted status set expands; an equality becomes “at least”; catch-and-continue drops terminal errors; serial-only run offered as the CI gate.

**Phase to address:** Each chase lane before implementation; close-out diff audit.

### Pitfall 3: Treating an owned-readiness gate as atomic port ownership

**What goes wrong:** `groups-config-api` at historical `:195` fails with `EADDRINUSE 127.0.0.1:35055`; a new fixed port, bind retries, foreign `/api/config` acceptance, or an attribution to the prior group-mappings defect is proposed without discriminating evidence.

**Why it happens:** Current `freePort()` discovers a port with a probe, closes it, then `startServer()` spawns a child that must bind it again. Phase 147's owned-readiness gate rejects a foreign responder; it cannot reserve the released port. A stale child, sibling boot, or unrelated listener are different hypotheses. `:35055` is the observed endpoint, not proof of a hardcoded setting.

**How to avoid:** Capture requested/bound endpoint, owning child PID and bind stdout/stderr/exit plus concurrent boot/stop ordering; use a controlled owned fixture to contrast collision with foreign responder and orderly teardown on unfixed code. If the release-to-bind gap is proven, prefer actual bind ownership without a handoff gap where existing seams permit it; if leakage is proven, fix and await teardown. Preserve explicit occupied-port refusal and fail-fast child errors; verify helper consumers, including same-data-dir reboot and backend env selection. Never kill an unidentified listener.

**Warning signs:** Only changing the chosen number; waiting longer for a child that already exited; recording unrelated ownership or counting isolated 8/8 as proof.

**Phase to address:** Port/fixture FLK chase; verify shared helper before other server-backed proof batches.

### Pitfall 4: Collapsing both overwrite reds into one `done` race

**What goes wrong:** Historical `:882` observes a non-null `restore_lock.claimed_by` after `done`; `:1003` observes `0 !== 2` claims. Their shared file and preceding status make a single fix tempting. Lock release and outbox enqueue may have separate boundaries, or one could fail permanently.

**Why it happens:** A restore-run row, global lock, and per-recipient alert claims are independent observations. A later green read cannot distinguish delayed writes from a wrong observer or a missing write.

**How to avoid:** Track two signatures and traces by tested run ID/workspace/DB. For `:882`, record actual release (including failure paths), `done` publication and writer/reader observations; preserve lock exclusion, null-after-required-boundary and overwrite replacement checks. For `:1003`, record completion, enqueue/claim commits or errors and recipients for `restore-alert:<runId>:%`; preserve exact two claims, exact identities, kind, outcome and run ID. Contrast wrong identity or lost effect with a lag at a documented async boundary. Only after proof, use the smallest valid seam for each; preserve the global lock and claim-once behavior. Check both selectors independently (×20 for each shipped correction), then together on the same integrated tree.

**Warning signs:** Polls target all outbox rows; `>= 2` or SMTP delivery substitutes for claim identity; test force-unlocks or removes the competing request; two ledger rows cite only one proof.

**Phase to address:** Restore-overwrite FLK chase, in one coordinated file lane with separate dispositions.

### Pitfall 5: Conflating upload same-SHA divergence with isolated reproduction

**What goes wrong:** Main red + identical-byte `v3.21.9` tag green at `55e62896` is logged as an isolated pass or a proven network/load mechanism. Simplifying to a header-only rejection, accepting disconnect, or omitting cleanup converts the test into a different contract.

**Why it happens:** Matching SHA does not match workflow event, runtime/load or client/server I/O scheduling. `isolated-result-unknown` is an evidence gap, not another root-cause claim.

**How to avoid:** Run the named `test/upload.test.mjs` oversize selector on unchanged bytes in a bounded isolated batch, with fresh server/data dir and explicit executed-case count. Use the same evidence record for the FLK chase and isolation disposition, but publish two verdicts: whether isolation reproduced the historical signature and whether a mechanism is proven/fixed. Preserve 2 MiB against 1 MiB in the real upload path, exact 413/body code/message, empty files directory and live same-child health. Record which stage failed (login, response/socket, body, unlink, health); correlate status/body completion, bytes/limit crossing, stream error/drain and file cleanup with the same child. Contrast isolated vs original-shaped load only after validating the baseline selector. If no matching isolated red arrives, record exact conditions, counts and stopping reason as non-reproducing; do not relabel the routed flake fixed.

**Warning signs:** Tag jobs are the sole “isolation” evidence; test numbers include other upload cases; any 413 or socket reset is accepted; partial files are deleted by test before assertion.

**Phase to address:** Upload FLK chase and isolation disposition (shared capture, separate closure criteria).

### Pitfall 6: Closing D-89 because the diagnostic probe was repaired

**What goes wrong:** A fixed recorder or accepted environment-class recurrence is called a fix for the 60 s Boot B `pre_restore` timeout. Smoke with an unsatisfiable predicate or checkpoint metrics is taken as the missing live evidence.

**Why it happens:** CI `47635835842` did capture a natural timeout, but both legs miscalled raw handles (`db.get is not a function`). `errors: []` across 1492 ticks only makes persistent observer errors unlikely *during that poll*. The later `asReaderApi` repair (`40d7655a`) made the legs work in an induced smoke, not in a newly captured natural red.

**How to avoid:** Keep producer failed/delayed, observer error, wrong run/DB identity and fresh-reader invisibility distinct. Smoke the terminal path against the real callable shape; do not unify the connection-based and dbPath-based helpers by assumption. On the next natural terminal bundle, retain predicate, run/DB identity, error ring, deadline/ticks, and timestamped writer/reader rows and journal/checkpoint diagnostics; route to **@jmaillot**. Absent writer row prompts producer/identity checks, read errors prompt observer checks, and a confirmed committed writer row missing from a fresh same-identity reader prompts WAL diagnosis; counts alone do not decide. In the absence of discriminating evidence within the watch budget, finalize **environment-class, diagnosed-and-retained / not fixed** with owner record and next-bundle route. Keep first red; do not lengthen the poll or normalize failure.

**Warning signs:** Smoke treated as fail-first; an empty ring rules out every observer issue; no follow-up owner/trigger; 20 green D-89 reruns cited as resolution.

**Phase to address:** D-89 retained disposition; verify routing at close-out.

### Pitfall 7: Diagnosing WAL visibility with a stale transaction or a checkpoint

**What goes wrong:** Uncommitted writer state, a held reader, wrong DB identity, divergent frame counts, or visibility after writer shutdown is reported as a fresh cross-process visibility failure. A checkpoint can then make the harness “pass” by changing what it is measuring.

**Why it happens:** SQLite WAL read transactions retain their starting snapshot; a fresh reader after commit should see committed WAL data without a checkpoint. Even `PASSIVE` can checkpoint frames. Phase 147's observation was retained, but Phase 151 refuted the app-level replay (20 sequential + 20 concurrency-2; four additional artifact rows were controls). H-A commit-boundary race was best supported, not a proved reconstruction. D-89 is not linked by evidence.

**How to avoid:** Run the standing `GSD_WAL_TRACE=1` harness with the recorded sequential and Phase 147 concurrency-2 replay shapes; validate actual per-attempt JSONL rows, writer-API commit acknowledgment before the fresh child read, same run/DB identity, rollback negative control, held-reader staleness then visibility after ending its own transaction. Observe before any diagnostic checkpoint or writer shutdown; capture checkpoint data post hoc only. Close against the stated watch trigger: if a *fresh* independent reader misses a writer-API-confirmed committed row, preserve the trace and rerun the gated harness on the same runner before considering an adapter change; otherwise record scoped non-reproduction/no adapter change, not “WAL fixed.” Do not switch journal mode, force checkpoints, or apply SQLite mechanics to pg.

**Warning signs:** Only green TAP or frame counts; same-process reader is called independent; test opens reader after shutdown; historical 44 physical rows counted as 44 qualifying replays.

**Phase to address:** WAL watch closure; independent from D-89 diagnosis.

### Pitfall 8: Introducing a flaky diagnostic or quietly resetting the suite baseline

**What goes wrong:** The chase adds cross-test files/processes, always-on trace I/O, hanging probes, new skips or shifted workflow/test thresholds. A “green” close-out has different coverage or the harness supplies its own evidence.

**Why it happens:** Diagnostics can perturb ordering or compete for ports, CPU, temp space and inodes. File ownership, artifact completeness and wrapper exit status are easy to lose under parallel runs.

**How to avoid:** Keep stress tooling opt-in and outside default discovery unless already explicitly gated. Use private scratch per attempt, bound subprocesses and stream capture, await teardown of owned resources on success/failure, keep errors visible and distinguish harness/infra aborts from an observed non-reproduction. Write traces to per-run files; validate complete counts, unique identities and expected controls independently of TAP. Test the recorder with a known control and a missing/invalid-output negative control. At combined candidate, compare full-suite totals, skip identities and exit status with the v3.22 anchor; do not silently rebaseline any count. Audit preserved assertions and workflow behavior, zero new runtime deps, zero DDL, zero pin moves and no unrelated features. Check existing lint/format/build and relevant parity gates; never exchange first-attempt red for a green rerun.

**Warning signs:** Same output file across parallel attempts; permanent `only`/skip/filter; log streams retained without cap; runner concurrency or package pins change; “green” with no test-count explanation.

**Phase to address:** Harness/evidence setup and all investigations; combined candidate close-out.

## Technical Debt Patterns

| Shortcut | Immediate benefit | Long-term cost | When acceptable |
|---|---|---|---|
| Retry/restart the test, request or CI until green | Green report | Hides signal; may duplicate side effects | Never as proof or qualification. Separate diagnostic attempts retain every outcome. |
| Skip flaky cases or force suite-wide serialization | Lower contention | Reduced coverage or changed CI conditions | Never as milestone correction; serial evidence is a labeled control only. |
| Merge `pollDb` variants or add a general harness library | Fewer duplicated lines | Changes tested calling contracts and blast radius | Not here; use the existing minimal seam and built-ins. |
| Apply a checkpoint, change a pin or widen an assertion | Symptom disappears | Changes storage/runtime or acceptance contract without proof | Never as a substitute for a proven correction. |

## Integration Gotchas

| Integration | Common mistake | Correct approach |
|---|---|---|
| Node runner → HTTP child | Readiness from any responding process or teardown assumed complete after signal | Verify bound endpoint and owned-child identity; check early exit; await owned-child exit and teardown, including failure paths. |
| HTTP restore → persistent run/lock/outbox | Treat trigger response or history row as a universal completion barrier | Check exact contract for each effect, with run-scoped traces and invariant checks. If a shared producer changes, verify adjacent restore, scheduler/backup and applicable pg behavior. |
| Real upload client → HTTP stream → filesystem | Convert oversize streaming into a different parser path or blame runner I/O without a matching red | Track client outcome and server limit/drain/unlink phases independently; fresh fixture and same-child health. |
| SQLite/pg adapter → observer | Reuse a held snapshot or assume the default engine proves parity | Verify engine/DB identity and transaction freshness. Keep WAL tooling SQLite-only; exercise the existing pg parity gate where shared behavior changes, record whether actually exercised or skipped. |
| GitHub Actions main/tag/attempt → qualification ledger | Compare dashboards rather than run attempts, or replace first red with later green | Record event/job/runtime/profile and separate raw outcomes; qualify the exact candidate and log any owner-adjudicated exception without recasting it as fixed. |
| Parallel investigations → merged candidate | Two restore changes touch the same file or share helper deltas; unrelated stress batches contaminate one another | Single owner or serialize shared-file edits; run claimed isolation without other chase load, then qualify targeted together and full suite after merge. |

## Performance Traps

| Trap | Symptoms | Prevention | When it breaks |
|---|---|---|---|
| Aggressive traces on each poll tick | Observer changes scheduling, log flood or terminal bundle loss | Bounded ring, terminal-only summary, separate gated artifacts | In a 60 s D-89 poll (historically 1492 ticks), compounded at suite concurrency. |
| Concurrent ×20 loops sharing `/tmp` or CPU | Quota/ENOSPC, cleanup races, false “isolated” results | One isolated batch at a time per resource set; check bytes/inodes and teardown; separate explicit load trials | Under 3384-test suite load or multiple concurrent diagnostic batches. |
| Checkpoint per write to keep a read green | I/O growth and writer delay | No storage-policy change on a non-reproduction; record post-hoc diagnostics only | Most visible with held reads and active backup/restore. |

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Dump full headers, env, restore rows or archive payloads into CI | High: credential/tenant data in retained artifacts | Use synthetic fixtures, allowlist diagnostic fields, redact secrets and bound artifact access/retention. |
| Alter upload cap, auth/drain path or global restore lock to make tests green | High: weakens production admission or exclusion contract | Preserve upload auth/size enforcement and lock refusal/claim-once checks; change only the demonstrated seam. |

## UX Pitfalls

| Pitfall | User impact | Better approach |
|---|---|---|
| Opportunistic status/copy changes during stabilization | Caller-facing contracts change without a feature requirement | Keep the exact upload response and existing restore contracts; make diagnostics test-side, not product-facing. |
| Calling an owner-accepted red “fixed” | Release readers underestimate residual risk | In close-out, label fixed, non-reproducing, retained and infrastructure-invalid distinctly. |

## “Looks Done But Isn't” Checklist

- [ ] Every routed FLK has its own original signature, evidence bound, disposition and owner/trigger if retained. A correction has matched fail-first/green evidence plus ×20 no-retry proof; no correction means ×20 *fix proof* is N/A, not silently passed.
- [ ] Upload isolation has its own actual run record; no tag/dashboard result substituted for isolation.
- [ ] D-89 terminal contract, owner and next-bundle route are recorded; live evidence is distinguished from induced smoke.
- [ ] WAL has validated per-attempt artifacts, a watch decision and the historical observation intact; default-off skip identity remains unchanged.
- [ ] Combined SHA has candidate suite/skip census, first-attempt CI outcomes, scoped diff and standing gates; no pin, DDL, dependency, retry or assertion drift.

## Recovery Strategies

| Pitfall | Recovery cost | Recovery steps |
|---|---|---|
| Proof used wrong selector, mixed SHA/workload or lost output | Medium | Mark batch invalid without deleting it, repair verifier, recapture the prespecified window. |
| Green via retry, sleep, assertion weakening or changed gate | Medium | Revert the masking diff; restore original contracts; restart at the unfixed-tree discriminator. |
| Probe changed observer/DB state | Medium | Replace with passive observation where possible; repeat matched writer/fresh/held controls before any terminal checkpoint. |
| Environment-class red relabeled fixed | Low if artifacts survive | Add an adjacent dated correction, attach the original run and unresolved hypotheses, record owner and next trigger; don't rewrite history. |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention phase | Verification |
|---|---|---|
| False reproduction, harness pollution (1, 8) | Evidence intake, before corrective edits | Classify original red, smoke and controls; predeclare budget and reject missing/duplicate target outcomes. |
| Symptom masking / broken bind ownership (2, 3) | Port FLK lane | Verified child/bind/teardown trace, occupied-port negative control, isolated proof and representative concurrency on shared helper. |
| Collapsed overwrite mechanisms / weakened contracts (2, 4) | Restore-overwrite FLK lane | Two separate discriminators and disposition rows; paired rerun after merge, exact lock/outbox and neighboring restore checks. |
| Tag pass substituting for isolation (1, 5) | Upload FLK + isolation lane | Named trial count/exit and stage evidence; separate isolated-result and correction verdicts. |
| Recorder fix confused with D-89 resolution (6) | Retained D-89 disposition | Boundary/poll contract intact; actual natural bundle routed, or bounded environment-class retention adjudicated. |
| Snapshot/checkpoint misdiagnosis (7) | WAL watch closure | Unchanged gated harness exercised with fresh/held/rollback controls and watch trigger verdict; no adapter change on non-reproduction. |
| Integrated baseline and reporting drift (1, 2, 8) | Close-out after all lanes | Candidate SHA and full gate parity; assertion/source/CI/pin diff, named skips and first-attempt records; unresolved items not laundered. |

## Sources

- [Project context](../PROJECT.md), current milestone, v3.12 R-25 assertion discipline, v3.13 wait-independent F1 precedent, v3.22 candidate baseline.
- v3.22 archived [Phase 149 routing](../milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md), [Phase 150 routing and D-89 amendments](../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md), [Phase 151 routing and WAL watch](../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md), [Phase 152 disposition](../milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md), and [Phase 153 evidence ledger](../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md).
- [Phase 147 backup trace](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md); checked caller/test contracts in `test/helpers/server.mjs`, `test/groups-config-api.test.mjs`, `test/restore-overwrite.test.mjs`, and `test/upload.test.mjs`.
- SQLite official documentation, looked up through Context7 and cross-checked against the project’s WAL trace controls: [Isolation](https://www.sqlite.org/isolation.html), [WAL reader/checkpoint algorithms](https://www.sqlite.org/fileformat.html), [checkpoint operation modes](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html).

---
*Pitfalls research for: Projects Studio v3.23 suite stabilization*

*Researched: 2026-12-06*
