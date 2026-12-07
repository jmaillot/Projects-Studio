# Pitfalls Research — v3.24 Close Everything by Fixing

**Domain:** Root-cause stabilization and architectural hardening of Projects Studio's zero-dependency Node app (SQLite and PostgreSQL).
**Researched:** 2026-12-07
**Confidence:** HIGH for recorded v3.23 outcomes and invariants; MEDIUM for documented API behavior as retrieved and proposed mitigations. The precise mechanisms of the retained failures still need phase-level proof. No reproduction or qualification runs were performed for this research.

**Decision boundary:** The owner reopened work; that authorizes investigation, not a cause attribution, proof credit, or watch retirement. v3.23's only fixed flake row was FLK-05; the ordinary gate at `7a6eb2a4` was 3384 tests / 3351 pass / 0 fail / 33 skipped with an exact skip-name multiset. That is a historical reference, not a requirement to hide legitimate new regression tests to hold the count. Phase names below are proposed roadmap work packages, not assigned IDs.

## Critical Pitfalls

### Flakes — 1. Redefining the bug or counting green runs as proof

**What goes wrong:** A retry, longer sleep, larger deadline, looser status/value assertion, skipped case, or nearby failure makes the milestone look green without eliminating the original fault. A forced timeout or selector matching no tests gets counted as reproduction or verification.

**Why it happens:** Closure pressure makes non-reproduction feel equivalent to repair. The diagnosis, controlled challenge, and release qualification are answering different questions.

**How to avoid:** Freeze each historical signature, selector, expected executed cases, contract, baseline SHA/path digests, topology and proof budget before running. Keep raw stdout/stderr, outcome, command, hashes, actual case selection, and allowlisted environment/run identity for every attempt; no substitutions or refunds. Distinguish natural red, causally faithful controlled red, recorder-control failure, and valid non-reproduction. Require a causal discriminator that fails on unfixed bytes and passes on corrected bytes without changing the assertion or operation; then use independent clean attempts at retries=0 (v3.23 precedent: 20/20), plus the relevant loaded/topology gate. Single-shot mutation; await an evidenced completion signal if the contract is asynchronous, not repeated action or assertion. No defensible discriminator means proof is blocked, not “probably fixed.”

**Warning signs:** Different red stage or fixture, pass-only counters, changing budget mid-run, arbitrary delays, broader accepted statuses, relaxed counts, `catch` filtering real failures, or checking TAP exit alone.

**Phase to address:** Evidence intake before any fix; enforce again in each corrective phase and integrated qualification.

### Flakes — 2. FLK-03: probing an available port is not owning it

**What goes wrong:** A random replacement for `:35055`, a probe-bind-close-then-spawn helper, GET-only readiness, or retry-on-bind-failure can still race or talk to the wrong process. Killing whichever process owns a port is not teardown ownership.

**Why it happens:** Port selection, bind completion, app readiness, and child identity are treated as one event. The prior Phase 155 chase is not proof of the contested listener's owner.

**How to avoid:** Trace requested/bound endpoint, address family, bind outcome, process/worker identity and teardown to distinguish competing ownership, stale child and bad target. If fixed test-fixture ownership is the proven defect, have the actual listener bind OS-assigned port `0` and publish the bound endpoint after `listening` through an owned channel if the existing seam supports it; separately prove app readiness and await teardown of that child. Don't silently alter production port defaults or add an app-only test hook to call this test-only. Keep the original HTTP assertions; exercise overlapping fixture launches on the original failure plane, not just a synthetic listener smoke.

**Warning signs:** `findFreePort` releases the socket before use, a URL still embeds a fixed port, readiness is accepted with no child correlation, or concurrency is reduced to get a pass.

**Phase to address:** Port-ownership / FLK-03 repair.

### Flakes — 3. FLK-04: lock assertion outwaited instead of fixed

**What goes wrong:** Polling until `restore_lock` vanishes, changing the read to a new snapshot without explanation, increasing lock TTL/busy timeout, or copying FLK-05's tx-join fix makes `:882` green while a late release, wrong owner, lost update, or stale reader survives. Unconditional release may also remove another owner's lock.

**Why it happens:** The response, release CAS, commit, and actual assertion read are conflated. Outbox-claims evidence (`:1003`) is not evidence for the lock-release assertion (`:882`).

**How to avoid:** Correlate run/owner and DB identity; capture response/terminal boundary, release CAS predicate and affected rows, commit result, and the exact assertion reader's connection/snapshot. Distinguish release after assertion, no effective release, and committed release not seen. Preserve the contract's observable lock-release boundary and the competing-owner/rollback behavior. Only change the implicated lifecycle or fixture seam. Use an independently admitted red/green proof for FLK-04 and guard FLK-05 against regression.

**Warning signs:** Relying on a later diagnostic read rather than `:882`; `sleep` before read; only checking happy path; removal of ownership predicates; sharing proof between signatures.

**Phase to address:** Restore-lock / FLK-04 repair; coordinate with WAL and D89 if shared code must change.

### Environment class — 4. FLK-06: every 413 is treated as the same failure

**What goes wrong:** Raising upload limits, shrinking the fixture, bypassing a proxy, or accepting 413 on a path that must succeed makes one environment green. It may change legitimate size enforcement and still miss the same-SHA CI divergence.

**Why it happens:** HTTP status is easier to compare than the rejecting layer, actual encoded bytes, and lifecycle stage. UPL-01's bounded non-reproduction is easy to mistake for FLK-06 closure.

**How to avoid:** Reconstruct the historical request and cleanup-stage signature (named test, status/response and stage), fixed fixture/route bytes, effective app and upstream limits, content-length/framing, payload vs encoded request size, and boot/readiness/teardown. Correlate the specific client request and receiver by IDs; avoid ordering unrelated processes' log lines by timestamps alone. Compare CI and local at the same SHA and meaningful overlapping load; vary one supported factor to locate the rejecting layer before editing. Preserve existing positive success/cleanup behavior and intentional boundary rejection, including side-effect/cleanup assertions. Keep FLK-06 evidence separate from UPL-01.

**Warning signs:** Status alone is the discriminator; proxy bypass only after the patch; no observed overlap; response correlated to the wrong child; a changed payload is used for green; more generous limits are offered as a test-only fix.

**Phase to address:** Upload environment / FLK-06 repair (may share runner instrumentation with D89, never proof).

### Environment class — 5. D89-01: CI tuning hides poll starvation or storage failure

**What goes wrong:** Larger `pollDb` deadlines, serializing CI, or moving `/tmp` to tmpfs turns a red into a green without separating quota exhaustion, scheduler delay, stuck DB I/O, or a missing producer transition. A forced timeout before the affected boot/overlay seam exercises the recorder, not SC1.

**Why it happens:** The last symptom is “timed out”; low-confidence historical `environment-class` disposition under deadline routing is not a diagnosis of a particular resource.

**How to avoid:** Preserve the historical comparator (60 s ceiling, 40 ms tick and recorded `3/0 + 1/2` poll contract) while tracing boot/setup progression, writer completion, poll scheduling versus individual query duration/results, and actual tmp mount/quota/usage, contention and process exits. Match the restore family and topology; trace real competition during the target window. Prove the discriminating bundle through the actual instance seam before and after the repair, not a boot/setup failure or only a sibling result. If measured quota or provisioning is the root cause, an explicit, durable CI provisioning contract with an early check and equivalent-load verification can be a real repair; an undocumented runner-only override or a weaker workload cannot. Escalate infra/DDL scope at planning, not after collecting incomparable greens.

**Warning signs:** Local `/dev/shm` pass cited as CI proof; timer adjustments without per-stage trace; a generic “CI is slow” conclusion; SC1 marked met with no repaired-seam bundle. Observed human interaction/expiry is not assent.

**Phase to address:** CI environment / D89-01 repair; require runner/resource access and scope ruling at plan time.

### WAL seam — 6. Checkpointing to make a reader “catch up”

**What goes wrong:** In WAL mode a normal new read transaction can read committed frames without copying them into the database file. A checkpoint cannot commit a writer or advance an already-held reader snapshot. A fresh read missing a committed row calls for checking transaction lifetime, database identity and open mode, not inserting checkpoints. A checkpoint may make a main-file-only copy look correct while the caller still opens the wrong artifact.

**Why it happens:** Commit visibility, snapshot refresh, backup/copy correctness and WAL maintenance are mistaken for the same contract.

**How to avoid:** Capture writer API confirmation, actual commit acknowledgment, transaction/connection scope, reader start order, resolved DB and sidecar identity (path/device/inode where relevant), reader open flags, version and journal mode. On a disposable fixture verify the writer API positively confirms the commit; fresh independent reader sees it before any manual checkpoint; an already-established SQLite read transaction does not see it until that transaction ends; rollback stays invisible to outsiders. Include both sequential and historically relevant paired load. A checkpoint can be a post-observation diagnostic only, labeled as such; require independent storage/maintenance justification for any production checkpoint and do not claim it as the visibility fix. `PASSIVE` can be partial and can contend for the checkpoint lock; `FULL`/`RESTART`/`TRUNCATE` can block writers, wait on readers and return `BUSY`. No hot-path checkpoint or hidden wait/retry loop.

**Warning signs:** Fix is `PRAGMA wal_checkpoint(...)` after every commit/read; only asserting after a checkpoint; closing and reopening the DB before observation; ignoring returned progress/busy state; rising writer p95/p99, busy counts, or WAL backlog under a held reader.

**Phase to address:** WAL adapter-seam design/repair; review any maintenance change separately at plan time.

### WAL seam — 7. A “fresh” read fixes one check but breaks read-your-writes and PG parity

**What goes wrong:** Routing every read to a new connection loses access to uncommitted writes of the current transaction; routing every read to the writer hides a cross-process problem or exposes state before commit. Releasing a PG pooled client between transaction steps, globally changing isolation, or moving the read outside a transaction changes application semantics even if the SQLite test passes.

**Why it happens:** “Read after write” conflates same-transaction visibility with fresh post-commit readers. PostgreSQL's Read Committed snapshots are statement-scoped; its Repeatable Read snapshots and SQLite WAL held snapshots have different expectations from the fresh-read case.

**How to avoid:** Pin transaction-bound calls to their proper transaction context on both engines; explicitly distinguish in-transaction read-your-writes from outside-transaction fresh read. Test same-transaction own writes before commit, outside reader pre-commit isolation, fresh independent post-commit visibility, rollback/no leak, and held snapshot behavior at each engine's actual isolation level. Use real PostgreSQL for parity, not a SQLite stand-in or an assumed global isolation setting. Check that no auth/tenant or audit atomicity moves outside the transaction. Stop and ask at plan phase if a proven repair needs DDL or infrastructure changes.

**Warning signs:** Same-process test substitutes for the historical cross-process discriminator; PG is an unverified no-op branch; all reads move to the writer; tests only see the last state after commit.

**Phase to address:** WAL adapter-seam repair and dual-engine validation, before integrated gate. Retire the watch only with independently admitted v3.24 proof and an explicit new receipt, never by altering the v3.23 watch entry.

### Hardening — 8. A timing-safe primitive wrapped in a variable-work auth path

**What goes wrong:** `timingSafeEqual` on raw buffers of unequal byte length throws; exception vs rejection (or two observably different rejection paths) can disclose that the guess length differs from the expected secret length. A string equality/prefix check before the safe compare, or a second raw comparison after digest equality, defeats the point. Padding/truncation or permissive decoding can change which credentials are accepted.

**Why it happens:** Review looks only for `timingSafeEqual`; byte length is confused with JS string length, or an old compare remains as a guard/fallback. A legitimate fixed public token length is not the same as the length of an operator-configured secret.

**How to avoid:** Inventory all five active route guards, credential type/encoding, configured/unconfigured behavior and rejection bytes before changing them. For variable-length exact secret inputs, use a per-guard helper that compares fixed-size byte digests exactly once (prefer keyed HMAC with a stable process-private key, or keep an already-fixed-length authenticated digest protocol); prepare the expected digest from trusted configuration and preserve the existing byte interpretation. Public format/bounds can be checked independently of the secret; don't branch on its length or prefix, rely on a catch path, add a second comparison, or treat a sentinel as a valid unset secret. Fail closed and preserve status/body/headers, log hygiene and no downstream mutation on rejection. Verify valid, missing/unconfigured, same-length wrong, shorter/longer wrong, malformed/Unicode where applicable, and unchanged route side effects with dummy credentials. Source-review compare count and branches; noisy CI timing thresholds cannot prove constant-time request handling.

**Warning signs:** `provided.length === expected.length` for a variable secret, `try/catch` around raw unequal-length buffers, `===` plus safe compare, observable alternate rejection, digest logging, or valid requests normalized differently than before.

**Phase to address:** Internal route hardening, with independent defensive review.

### Hardening — 9. IN-01/IN-02 and env cleanup fix the spelling but not the contract

**What goes wrong:** IN-01 is replaced with another suppression or deletes a template still referenced by a historical diagnostic contract. IN-02 is merely initialized to `false`: future missing assignments now silently suppress a needed post-commit kick. `MAIL_REPLY_TO` is documented without actual mail use, silently removed from a still-copied deployment example, or “tested” against an older image. Removing `api.oidcMode` can accidentally change server OIDC mode selection instead of removing only the inert client surface.

**Why it happens:** These are presented as cleanup, so branch coverage, evidence custody, and deploy parity are overlooked. IN-02 is a latent risk, not a demonstrated current uninitialized read: the prior review found all current reaching `try`/`catch` paths assign the value.

**How to avoid:** For IN-01 identify template consumers and hash dependencies first; preserve the sealed driver and historical template at their original ref, and remove the suppression in a new active version with controls and explicit manifest lineage. For IN-02 prefer a visibly total result at the narrow transaction boundary and assert post-commit kick only for the intended eligible committed outcome; cover eligible, naturally ineligible, and error/rollback paths without swallowing errors or moving effects before commit. For `MAIL_REPLY_TO`, make one implement-or-drop decision; reconcile runtime/mail paths, env examples, deployment docs, Compose and intended release image. If implemented, test configured/unset/invalid values and message header correctness without leaking configuration; if removed, document that it was inert and remove active references, not historical ones. For the getter, check live call sites and keep boot-derived OIDC modes stable. Mark the OIDC seed shipped with links to existing shipped proof, not new feature credit.

**Warning signs:** Renamed `void` trick; historical manifest edited in place; false initializer is the only control-flow review; docs disagree with Compose interpolation; deprecated key is advertised but ignored; restarting with a stale tag used as release validation.

**Phase to address:** Evidence-tool and control-flow hardening (IN-01/02); deployment/contract cleanup for env/getter/seed; integrated smoke on the candidate image.

### Cross-cutting — 10. Sealed evidence breaks or a test-only fix changes product bytes

**What goes wrong:** Formatters, phase moves, log pruning, in-place corrections, or widened allowlists change a hash/path and break v3.23 evidence. Diagnostic overlays, shared fixture helpers, generated files, default runner flags, or server edits bleed into a “test-only” candidate. An ordinary gate run on a differently instrumented or older tree is presented as final qualification.

**Why it happens:** A Git rename may preserve a blob but break manifest-relative links. A proof is about exact code, fixture, tool version and execution conditions, not a passing summary. The v3.23 DEF-158-01 correction is a versioned driver re-seal precedent, not blanket authority to rehash historical evidence.

**How to avoid:** Before each phase, pin baseline and executed tree, seal inventory, selectors, allowed paths and frozen skip multiset; verify historical hashes and link resolution at the original ref, plus any archive mapping being proposed. Append new ledgers, correction rows and receipts with predecessor refs/digests; a new driver/schema gets a distinct version and controls. Never rewrite old rows or regenerate raw results. Diagnose in disposable scratch; separate instrumented reenactment from ordinary qualification. Compare exact path bytes and consumed helper/config graph before/after every claimed test-only fix; include untracked/overlay/generated inputs, reject product/DDL/runtime drift and inspect diff for changed assertion strength. Explicitly approve product changes as product fixes. Qualify the final combined SHA with normal command/concurrency, no overlays/retries, named gates and skip multiset, raw red index and honest D-06 check; requalify if executed inputs change after proof.

**Warning signs:** Hashes checked only after regeneration, same count but different skipped names, stale/missing archived refs, parser trusts its own verdict instead of raw operands, or “test-only” branch touches server/adapter/default config. The recorded preserve-in-place policy versus staged archive moves in the research checkout is a preflight discrepancy to adjudicate, not permission to clean up or declare breakage without checking refs and hashes.

**Phase to address:** Evidence intake gate first; each phase's diff/identity gate; final integrated qualification and owner closure.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|---|---|---|---|
| Retry, sleep, change assertion, or serialize to pass | Quieter CI | Failure hidden and proof invalidated | Never as correction or qualification. Independent predeclared attempts are measurement, not retries. |
| Bigger resource budget / tmp relocation | Faster or less noisy run | Nonportable green; mechanism still unknown | Diagnostic A/B, or a proven and codified provisioning fix under equivalent workload. |
| Manual checkpoint on commit or assertion | May change observed timing | Locking, latency and mistaken snapshot contract | Post-observation diagnosis or independently justified maintenance, never a visibility barrier. |
| Rewrite a route decision or re-seal all old files | Tidy ledger | Invalid historical provenance | Never. Append correction/supersession with lineage. |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|---|---|---|
| v3.23 evidence / v3.24 worktree | Current checkout paths and original sealed paths assumed interchangeable | Pin original SHA and blob/digest, verify old manifest at that ref, and validate archive mapping / resolvable references without changing historical evidence. |
| CI vs local | Same SHA treated as same input, runtime and workload | Record runtime/image/version, fixtures, effective config, load overlap and resource limits. Separate causal replay from ordinary qualification. |
| SQLite vs PostgreSQL | Engine-specific work changes shared transaction lifetime | Explicit caller contract and real dual-engine controls for own writes, outside reads, rollback and snapshot cases. |
| Compose / deployment / docs | Changed env default or stale image misrepresented as repaired runtime | Verify resolved configuration using safe fixture values and image tied to the candidate; coordinate version/tag only in separately authorized ship flow. |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|---|---|---|---|
| Checkpoint per request/commit | Writer tail latency, busy errors, I/O amplification | Compare baseline and candidate under representative writes plus held reader; track p95/p99, busy outcomes and frame/backlog growth. | Overlapping writers, old reader snapshot, or constrained storage; no fixed threshold established. |
| Busy wait/poll in test or adapter | Overlapping queries, event-loop lag, timeout with little context | Single-shot actions, event-based sequencing, bounded observation only where contract permits, distinct scheduling and query timing. | Loaded CI when DB/IO contention coincides with the affected case. |

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Unequal-length exception, raw precheck, or fallback comparison | Observable rejection differences (potential secret-length/byte disclosure) or unintended authorization | One fixed-size comparison, uniform outward denial, no secret-dependent branching, inspect surrounding validation/authorization. |
| Capture whole env or auth headers in sealed records | Credentials become durable evidence | Record only allowlisted safe config dimensions, use dummy credentials and preserve raw test outcomes without secret values. |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---|---|---|
| Lift body caps or change 413 semantics to repair a test | Uploads accepted or refused differently in production | Keep upload policy and refusal/success contract unless a separate approved product fix is proven. |
| Leave `MAIL_REPLY_TO` as apparently supported but inert | Operators believe replies are routed when they are not | Implement end-to-end or visibly retire with synchronized deployment docs. |

## “Looks Done But Isn't” Checklist

- [ ] Reopening receipt is distinct from matching red, causal correction and proof; zero retries and no unaccounted attempts.
- [ ] Test-only fixes change no product/runtime inputs, and the original assertion strength and observation boundary survive independent review.
- [ ] FLK-03 proves actual listener ownership; FLK-04 proves actual assertion-time release/visibility; FLK-06 proves reject layer and unchanged upload boundary; D89 proves SC1 at the real instance seam.
- [ ] WAL checks run before any manual checkpoint; own writes, fresh read, held snapshot, rollback and loaded concurrency are separately classified; PG parity validated.
- [ ] Five route guards verified, IN-01 has seal lineage, IN-02 protects post-commit side effects, and deployment uses the intended candidate.
- [ ] Historical seals and links verify; final SHA runs normal lint/format/build and full suite with the frozen skip-name multiset or an explicitly authorized, itemized change. No status or watch is closed by rewriting v3.23.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---|---|---|
| Masking or wrong discriminator detected after candidate | MEDIUM | Revert the masking change, preserve and append invalidation of affected slots, re-freeze the correct discriminator and qualify a new SHA. |
| Broken historical seal or path | HIGH | Stop proof ingestion, use the immutable original ref to recover and hash-check originals; append an incident and versioned mapping/correction; do not re-seal away loss. |
| Checkpoint/parity regression | HIGH | Remove the new checkpoint or transaction routing change, re-run the original visibility and latency matrix, and pursue the actual transaction/identity cause. |
| Secret compare or deploy contract changed | MEDIUM | Restore rejection/config contracts, invalidate candidate proof that depended on them, add missing route/config controls and requalify. |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---|---|---|
| 1, 10 — false evidence, seal drift, product byte leak | Evidence intake → all repair phases → Integrated close | Read-only seal preflight; independent raw-operand audit; exact tree/path, assertion and skip diff checks; uninstrumented integrated gate. |
| 2 — fixed-port/probe race | FLK-03 Port ownership | Actual-listener identity, overlapping launches and owned teardown; unchanged HTTP contract. |
| 3 — delayed or invisible lock release | FLK-04 Restore lock | Owner-matched CAS/commit/read ordering at original assertion boundary; no FLK-05 regression. |
| 4 — wrong 413 layer or fixture | FLK-06 Upload environment | Correlated same-signature lifecycle; matching loaded shape plus policy boundary controls. |
| 5 — D89 CI masking | D89 CI environment | SC1 discriminating instance bundle; predeclared loaded qualification preserving the deadline and cases. |
| 6, 7 — checkpoint or parity drift | WAL adapter seam | Pre-checkpoint read matrix on both engines, independent rollback and snapshot controls, load/busy/latency guards. |
| 8, 9 — unsafe comparison, suppress-pattern, latent branch, stale deploy config | Hardening → Deployment cleanup | Five-route reject/success/no-side-effect checks, tool lineage and branch audit, candidate-image config smoke. |

## Sources

- [Project context](../PROJECT.md) and [v3.23 Known Gaps](../MILESTONES.md): dispositions, reopening authority, ordinary gate and no-masking precedent. Phase 155/156/157 `*-ROUTE.md`, Phase 158 `158-ROUTE-D89.md` / `158-ROUTE-WAL.md`, and Phase 159 `159-LEDGER.md` / `159-REVIEW.md` are the corresponding sealing and review records; resolve the original paths at the historical commit rather than assuming the current archive layout.
- Node.js: [`net.Server.listen` lifecycle](https://nodejs.org/api/net.html#serverlistenport-host-backlog-callback), [`crypto.timingSafeEqual`](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b), and [native implementation](https://github.com/nodejs/node/blob/main/src/crypto/crypto_timing.cc).
- SQLite: [Isolation](https://www.sqlite.org/isolation.html), [WAL overview](https://www.sqlite.org/wal.html), and [checkpoint modes and return values](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html).
- PostgreSQL: [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) and [`SET TRANSACTION`](https://www.postgresql.org/docs/current/sql-set-transaction.html).

---
*Pitfalls research for: Projects Studio v3.24 — Close Everything by Fixing*

*Researched: 2026-12-07*
