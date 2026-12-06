# Feature Research — Projects Studio v3.23

**Domain:** Test-suite stabilization for an existing Node/SQLite/Postgres app on GitHub Actions
**Researched:** 2026-12-06
**Confidence:** HIGH on project scope and recorded observations; MEDIUM on practice recommendations; routed mechanisms remain unproven.

**Recommendation:** Run this as a bounded evidence-and-disposition milestone, not as a new CI platform. The unit of completion is an auditable finding per signature, not a green rerun. Reuse the shipped proof harness and diagnostics. Baseline: 3384 tests / 3351 pass / 0 fail / 33 skips, including the named default-off WAL trace. No new runtime dependencies, DDL, pin moves, retry masking, or assertion weakening.

## Feature Landscape

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---|---|---|---|
| Per-signature `<ID>-EVIDENCE.md` | The reviewer must be able to reconstruct the first red and distinguish it from later failures. | LOW | Start from the original deferred item; preserve SHA, run/attempt/job and ref, file + exact test name, observed vs expected, runtime/engine/runner/concurrency, and a durable sanitized excerpt. Record evidence gaps rather than filling them by inference. |
| Reproduction and isolation matrix | A controlled contrast distinguishes cause from correlation. | MEDIUM–HIGH | Begin at failing SHA/context where possible. Compare a fresh selected case/file against the relevant paired or full-suite load; change one factor at a time. Budget attempts in advance; log selector, executed count, duration/exit and all outcomes, including setup failures. A controlled induced failure must match the signature/mechanism to count as causal evidence; a probe smoke only validates the instrumentation. |
| Evidence-based cause classification | “Flaky” describes an outcome, not whether to change the fixture, app, or runner. | MEDIUM | **Test-bug:** fixture/synchronization/observer violates its assumptions while the app contract holds. **Product-bug:** legal inputs/interleaving violate the app contract, even if CI load triggers it. **Environment-class:** evidence points to runner/resource/runtime conditions or supports an explicitly owner-adjudicated environment-class disposition with precise cause unproven. **Unresolved** is a valid interim class; timeout, same-SHA divergence, or a green rerun alone does not establish cause. |
| Minimal correction and unchanged-oracle proof | A fix must remove the demonstrated trigger without hiding the failure. | MEDIUM–HIGH | Prefer owned resources and explicit causal handshakes or bounded waits on the exact observed state; do not repeat side-effecting actions. Preserve contract assertions. Show a red pre-fix contrast and green post-fix on equivalent conditions; verify target actually executed, then ×20 independent isolated attempts via the existing harness, targeted concurrent proof as relevant, and an ordinary full suite at candidate SHA. Exercise existing Postgres parity if shared product code changes. ×20 is a regression budget, not a statistical guarantee. |
| One disposition ledger and owner routing | A retained red is not a fix, and a closed investigation can still have a reopening condition. | LOW–MEDIUM | Track ID, evidence link, cause class/confidence, effect, owner, disposition/date, fix SHA or accepted residual risk, and exact recurrence trigger. Distinguish `fixed`, `retained` / `not reproduced under stated conditions`, and `watch closed, reopen on signature`. For unresolved routed work, explicitly escalate for owner adjudication; it does not meet a root-cause claim. Annotate original records without rewriting history. |
| First-attempt CI classification and monitoring | The next recurrence should arrive with evidence without changing gate semantics. | LOW–MEDIUM | Keep the existing test exit status authoritative. Preserve red logs and bounded diagnostics in an artifact or job output; summarize signature, SHA/ref/event, run/attempt, engine/runner and owner. Use a stable file + test name + symptom signature rather than line number alone. Match known cases for routing only; use `unknown` for unmatched reds and distinguish runner abort/cancel from a test failure. Manual ledger + native run summary is enough initially. |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---|---|---|---|
| On-demand targeted repeat-run CI job | Tests runner fidelity at the exact SHA while retaining every attempt. | MEDIUM | Best optional follow-up if local/load contrast cannot capture a known CI-only signature. Reuse ×20 and existing gates with a bounded case/load matrix, independent fixtures, all-attempt artifact, and result visible separately from required CI; never “pass if any attempt passes.” A permanent schedule needs recurring demand and runner budget. |
| First-failure bundles and signature trend dashboard | Shortens diagnosis and shows whether the same signature returns across runners/refs. | MEDIUM for lightweight automation; HIGH for a maintained dashboard | Prefer existing gated/terminal bundles; automate dedupe only after signature schema is stable. Report first-attempt failures / eligible executions per test and runner context; distinguish repeats and skips, track last seen and owner. Build a dashboard only if recurring manual triage warrants ingestion, retention, and maintenance. |
| Governed quarantine policy (future exception only) | At larger scale an explicit policy can contain chronic CI outages without quietly dropping coverage. | MEDIUM–HIGH | Not active for v3.23. If ever approved separately: exact selector, user risk, owner/ticket, expiry, visible execution outside the gate, review cadence and explicit exit proof. A diagnosed-and-retained item in this milestone still runs in the normal gate. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---|---|---|---|
| Retry-until-green, expected-fail/skip, relaxed assertions or exit swallowing | Speeds up merging | Loses original failure signal and may mask a real product defect | Keep first failure red; use independent repeat runs strictly for evidence. |
| Blanket serialization, larger timeouts, arbitrary sleep, or global port retries | Makes contention reds less frequent | Changes the tested schedule or hides resource ownership and lifecycle bugs | Preserve normal concurrency; use scoped owned resources, exact predicates, and bounded observation after demonstrated cause. |
| Treat all timeouts as a shared SQLite/WAL mechanism or force checkpoints | One apparent fix for several cases | Different producers and observers can fail; checkpoints can perturb the proof | Separate signatures and prove commit/identity/fresh-reader behavior before selecting a remedy. |
| Full-suite soak per PR, external flake platform, or always-on noisy tracing | More data with less manual effort | Extra latency, storage and maintenance before there is a useful signal contract | Native summaries/artifacts and quiet-by-default, bounded, sanitized capture. |

## Feature Dependencies

```text
Original deferred items + first-attempt CI evidence → signature record → controlled reproduction → cause selection
Cause selection → narrow remedy (if warranted) → existing ×20 harness + concurrent control → normal full suite
Existing terminal/gated probes + stable signature records → disposition ledger + CI recurrence routing
Structured attempt history → optional repeat-run CI and trend aggregation (not release dependencies)
```

### Dependency Notes

| Work item | New evidence target and existing dependency | Complexity |
|---|---|---|
| Port bind — `groups-config-api.test.mjs:195`, `EADDRINUSE :35055` | Phase 149 recorded a concurrency-2 red and one isolated green. Reuse owned-listen-output readiness as a control and capture process/socket ownership through allocation → child bind → teardown. Wrong-child readiness and actual bind collision are distinct; identify collision source before picking a fixture remedy. | MEDIUM |
| Restore lock — `restore-overwrite.test.mjs:882` | Phase 150 recorded `claimed_by` still set after `done`, not proof of a leaked lock. Observe exact run identity, committed terminal state, lock release, and observer order within one budget. Distinguish a legal release-after-terminal window from a product violation or reader mismatch; preserve the lock-release oracle. | MEDIUM–HIGH |
| Outbox claims — `restore-overwrite.test.mjs:1003` | Phase 151 recorded `0 !== 2` both under suite and in isolation. Trace the exact restore to eligible alert enqueue and the two claims/observer; distinguish early observation, missing/failed enqueue, or competing consumer. Share capture infrastructure with lock work if useful, not its presumed cause. Preserve the exact two-claim assertion. | HIGH |
| Upload 413 root cause **and** explicit isolation verdict — `test/upload.test.mjs:36` | Phase 151/152 same-SHA main red/tag green (`55e62896`) is nondeterminism evidence, not proof of runner cause or isolation. Record the isolated named case and file outcomes separately from concurrency/load. Trace request-body progression, response status/stable code, partial-file cleanup and same-child liveness, distinguishing transport/client results from server refusal. Reuse owned readiness and the proof loop; borrow the S3 hold/release sequencing pattern only if it preserves the real upload path, not by substituting the unrelated S3 sink. End the `isolated-result-unknown` gap with `reproduced in isolation` or bounded `not reproduced in isolation`; keep causal status separate. | MEDIUM–HIGH |
| D-89 terminal disposition | Keep the 60 s poll and contract (3/0 + 1/2). Reuse repaired `asReaderApi` seam (`40d7655a`); route a terminal writer/reader bundle to @jmaillot to discriminate producer delayed/failed, observer error, wrong run/DB, and visibility. `errors: []` on the original degraded CI capture argues against persistent polling read errors, not for a specific alternate cause. If no discriminating recurrence in budget, finalize owner-accepted environment-class retention, **not fixed**, and keep the gate and escalation live. | MEDIUM (capture depends on recurrence) |
| Phase 147 WAL watch closure | Execute existing `GSD_WAL_TRACE=1` harness with faithful held-upload sequencing (existing hold/release seam). Validate rows, not just TAP: writer-confirmed commit before fresh independent reader, no checkpoint before the verdict, rollback negative and held-reader snapshot control. Cite 40 prior faithful replay attempts separately from controls and this run. With no matching divergence, close the milestone watch without adapter change; state the reopening condition (fresh cross-process reader misses writer-confirmed commit; rerun on same runner if possible). A matching divergence calls for escalation, not speculative DDL/adapter work. Keep default-off named skip. | LOW–MEDIUM to execute; HIGH if faithfully reproduced |

The shipped capture-then-replay pattern is a precedent for retaining identity between observations, not new TOTP work. Validate scope, fixture independence, and success controls before interpreting repeats. The two restore-overwrite cases touch one file; coordinate changes rather than planning them as independent edits.

## MVP Definition

### Launch With (v3.23)

- [ ] Four evidence files with discriminating experiments, explicit classifications, and reviewed dispositions; only causally justified fixes, with ×20 proof and relevant load checks. Unresolved evidence is a surfaced closure exception, not a retroactive fix.
- [ ] An explicit upload-isolation outcome (may live in the 413 evidence file), D-89 final owner disposition, and WAL watch close/reopen record.
- [ ] Candidate full-suite and normal CI first-attempt evidence, with counts and named skip reconciliation. Verify known/unknown red routing and that reporting cannot turn red green. Evaluate the existing green gate separately from any owner-accepted retained red.

### Add After Validation (v3.23.x)

- [ ] Dispatchable targeted repeat-run job if same-runner reproduction or evidence collection remains a bottleneck; start with the relevant case plus one controlled load shape.

### Future Consideration

- [ ] Trend dashboard only after enough repeat occurrences and reliable denominators to support decisions. Consider quarantine policy only in a separately approved scope, never as this milestone's closure path.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---|---|---|---|
| Evidence/owner/disposition ledger and first-attempt reporting | HIGH | LOW–MEDIUM | P1 |
| Four causal hunts, upload isolation, and post-fix proof | HIGH | MEDIUM–HIGH | P1 |
| D-89 decision and WAL watch closure | HIGH | LOW–MEDIUM absent recurrence | P1 |
| Repeat-run CI dispatch | MEDIUM | MEDIUM | P2 |
| Persistent dashboard or quarantine automation | LOW at present | HIGH | P3 / separately approved |

## Competitor Feature Analysis

| Feature | Industry precedent | Workflow/tool precedent | Our Approach |
|---|---|---|---|
| Trustworthy test signal | Google Testing Blog describes retry and quarantine as mitigations, with a risk of masking underlying problems. | pytest guidance highlights uncontrolled state, ordering and cleanup as common causes and warns against permanent quarantine. | Remove demonstrated triggers; preserve first-attempt gate. |
| Reproducible triage | Isolation and controlling system state are standard troubleshooting practices. | GitHub Actions job summaries and artifacts can preserve and surface failure breadcrumbs after the test step. | Start with versioned case evidence plus native CI output; avoid a new data plane. |

## Sources

- [Project context and locked protocol](../PROJECT.md); [Phase 149 deferred items](../milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md), [Phase 150 deferred items](../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md), [Phase 151 deferred items](../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md).
- [152-DISPOSITION](../milestones/v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md), [153-EVIDENCE](../milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), [CI workflow](../../.github/workflows/ci.yml) and [test command](../../package.json).
- [Google Testing Blog: Flaky Tests at Google and How We Mitigate Them](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) (historical case study, not a mandate); [pytest: Flaky tests](https://docs.pytest.org/en/stable/explanation/flaky.html) (isolation/state and mitigation guidance, not a dependency proposal).
- GitHub Actions official docs via Context7: [Adding a job summary](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#adding-a-job-summary), [Store workflow data as artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data).

---
*Feature research for: Projects Studio v3.23 suite stabilization*

*Researched: 2026-12-06*
