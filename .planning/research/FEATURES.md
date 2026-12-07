# Feature Research — Projects Studio v3.24

- **Domain:** Flake elimination, defensive hardening, and debt closeout in an existing self-hosted Node/SQLite/Postgres app
- **Researched:** 2026-12-07
- **Confidence:** HIGH on house rules and historical dispositions; MEDIUM on proposed verification design; the reopened failure mechanisms are not yet established.

## Feature Landscape

### Table Stakes (Users Expect These)

A mature closeout separates **mitigated**, **not reproduced**, and **fixed**. To claim fixed, keep the first failure, connect it to a discriminating observation, name the broken invariant, and show that the smallest appropriate correction restores that invariant without narrowing coverage. A timeout, resource limit, or dependency fault can be the cause; labeling something “environment” without identifying the failed resource or contract is not a diagnosis. The owner’s routing decision consumes the old triggers but does not supply new evidence.

| Feature | Why Expected | Complexity | Notes / minimum acceptance |
|---------|--------------|------------|----------------------------|
| **FLK-03 — listener ownership (`EADDRINUSE :35055`)** | Tests must talk to their own ready process at ordinary suite concurrency | MEDIUM | Match Phase 155’s bind signature and identify the conflicting owner or lifecycle gap; distinguish bind collision from adopting another child’s readiness. If the fault is test port ownership, prefer the final listener binding loopback port `0` and reporting its assigned address after `listening` via a child-owned channel; await teardown on success and error. Prove the same API assertions against the correct child, including overlapping boots, while leaving production port semantics unchanged unless evidence warrants changing them. |
| **FLK-04 — restore lock at `:882`** | Real contention must still enforce restore exclusivity; test residue must not be mistaken for a lock bug | MEDIUM–HIGH | Trace lock owner, DB/fixture identity, and ordered acquisition/release/transaction completion for the exact case. If the fixture races, use owned state and explicit lifecycle barriers; if the app leaks the lock, correct the ownership/release seam. Verify in disposable state that the holder excludes the contender with the intended refusal and a later operation succeeds once release is effective; cover release on failure where applicable. Neither parallel test isolation nor expected contention tests alone prove both contracts. Do not borrow FLK-05 evidence. |
| **FLK-06 — upload 413 divergence** | A size limit must be enforced and exposed as the documented contract, not inferred from whatever the client happens to see | MEDIUM–HIGH | Attribute the outcome to the emitting layer (app vs configured ingress vs client observation); capture declared and actual content bytes/framing, effective cap, and selected failure branch without secrets. Pin a successful below-limit upload, the exact boundary according to policy, and the above-limit refusal with no persisted/partial upload or leaked temp artifact. Verify the affected transport in both isolated and representative loaded/deployed-equivalent conditions; if direct app and proxy intentionally differ, assert the documented behavior of each separately. RFC 9110 permits request termination/connection closure, but that is not license to replace a route-specific required 413 with any socket error. Keep the UPL-01 bounded-negative verdict separate. |
| **D89-01 — poll timeout under CI load** | The same restore state transition must complete within the supported runner envelope | HIGH | Meet Phase 158’s missing SC1: instrument the actual timed-out stage, correlate writer progress/commit and reader observations with runner load and scratch-space/quota evidence, and discriminate resource exhaustion, scheduling delay, and wrong state/visibility. Repair the measured cause: e.g. owned, adequately provisioned scratch storage enforced in the actual CI workflow **if proven**, or a real completion/visibility defect at its owner seam. Show matched red/green, ×20 clean named poll-seam proofs, and first-attempt CI evidence at representative load. Observe the real committed terminal predicate with a bounded diagnostic deadline; preserve failure when the predicate never becomes true. |
| **WAL-02 — adapter reader visibility** | A fresh reader must observe the committed row; already-held snapshots must retain normal isolation | HIGH | Reuse Phase 158 D-07: writer API confirms committed row/count `1`; fresh cross-process adapter reader after commit formerly sees `0` and must now see `1`; held snapshot remains at baseline and rollback stays invisible. Verify DB/WAL/SHM identity and event ordering; measure the visibility read before any diagnostic checkpoint. Prove the identified adapter/runtime failure path, with ordinary committed and rollback behavior preserved; cover PostgreSQL adapter parity for shared code without requiring identical engine internals. Retire the watch only after this passes, not after more qualifying normals. |
| **IN-01 — remove `void SERVER_PATCH_TEMPLATE`** | The live driver must contain neither dummy use nor dead executable template | LOW | Remove the unused template and dummy expression from the live driver once references and behavior are verified; preserve historical reference in non-executable documentation or sealed history. Keep existing driver checks/lint green. If the executable file is itself a sealed artifact, preserve and link the original version and explicitly re-seal the successor plus manifest; do not silently edit history or treat a new digest as proof of old bytes. |
| **IN-02 — initialized claims eligibility** | Every actual read should consume an explicit eligibility decision; errors must not relax policy | LOW | Assign on every read path by construction (e.g. scoped explicit result, or an explicit ineligible default only if it matches current fallback). Test existing eligible, ineligible, and exception outcomes and resulting side effects. Phase 159 described a hardening candidate, not an observed production failure; prove the invariant without inventing a historical red. |
| **Five internal routes — timing-safe verification** | Preserve route authorization while removing secret-dependent equality at the decision point | MEDIUM | Inventory all five route decision sites and review each path, not just helper presence. Use Node’s built-in `crypto.timingSafeEqual` with equal-length byte inputs (fixed-format credential or fixed-length digest representation when secret length is not public); document length/encoding semantics and review surrounding branches, parsing and rejection paths. Functional tests with dummy credentials cover valid, invalid, missing, malformed and mismatched-length inputs as applicable; preserve refusal/status and side-effect contracts, avoid accidental 500s and secret logging. Do not claim the entire HTTP route is constant-time. |
| **Carried config/API debt — `MAIL_REPLY_TO`, `api.oidcMode`** | Advertised settings work, and dead surfaces are either removed or actually used | LOW–MEDIUM | For mail, implement through the real outbound header seam and verify set/unset/invalid behavior, or retire the variable from shipped config/sample/docs with upgrade guidance; sync `DEPLOY.md` either way. For OIDC, confirm live/source-scrape consumers before removal and verify SSO contracts unchanged, or identify and exercise a real consumer if revived. Reopening a broad OIDC UI project is not needed to clear the getter. |
| **Housekeeping — seed status and Compose image tag** | Status links to shipped evidence; example deployments pull the intended artifact | LOW | Mark the specific stale `SEED-261130` OIDC seed shipped with v3.16 evidence; do not move unrelated dormant seeds. Check rendered Compose image reference against the intended immutable release tag and deploy docs; distinguish verified **published** image/smoke from a tag prepared but not yet authorized for publication. |

#### Evidence contract: the house standard is stricter than a green rerun

1. **Freeze provenance and acceptance first.** Record signature, stage/selector, baseline/archived trace coordinates, runtime/DB/fixture and load, discriminator and controls, diagnosis budget and separate proof reservations. A same-signature natural red is strongest; a bounded deterministic contract-failure on the old seam can substitute only when the applicable protocol permits it and the link to the original signature is explicit. An off-signature setup failure, an induced arbitrary timeout, or historical evidence without provenance does not qualify.
2. **Prove causality before repeatability.** Record cause class, confidence and basis; compare red/green under the same meaningful stimulus with only the intended seam changed. Freeze unrelated test/helper behavior where possible. If the harness is the bug, explicitly review which mechanics had to change and show the behavioral assertions remain exact or stronger. A supported resource-envelope change belongs in the shipped CI configuration and needs a measured cause, not a quiet migration to a cleaner runner.
3. **Use 20/20 fresh named-case proof slots (Phase 154 P2), not “passed after rerun.”** On corrected bytes, preassign IDs and conditions, use a fresh process/fixture per invocation, prove selector execution, and retain first exits and raw logs; no skips, retry substitution, or replacement slots. Preserve failed/invalid batches; qualify a new correction under its own candidate, not by repeating identical bytes until green. Run a separate mechanism-relevant loaded gate for load-only failures. Twenty greens are a house qualification floor, not a proof of zero future flake probability. Static cleanup and defensive hardening need the relevant source/contract checks rather than twenty copies of a deterministic assertion.
4. **Qualify the integrated candidate as well as each fix.** Run the ordinary suite unchanged in its normal configuration on the final SHA; compare with **3384 / 3351 pass / 0 fail / 33 skipped**, including exact skip-name multiset. Explain intentional test-count additions; no undisclosed skips. Require lint/format/build, affected DB/CI/container guards, and zero new unexplained signatures (D-06 attestation). Keep raw first attempts, not just the latest dashboard. Do not transfer proof to changed bytes: requalify affected seams and take a fresh integrated gate. Owner sign-off receipts accept the evidence; they do not replace it.
5. **Append one disposition per scoped item.** Link predecessor, exact signature or debt contract, evidence IDs, root cause or pre-existing hardening rationale, fix SHA, final candidate gate and owner decision. Retire the WAL watch and remove keep-open entries from the active view only after the evidence qualifies; preserve archived verdicts and receipt history. If an item cannot qualify, report the milestone incomplete and escalate the blocker rather than calling it fixed or opening a new watch under another name.

### Differentiators (Competitive Advantage)

These improve the reliability of the evidence without substituting for any minimum above.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Port and lock replay controls | Show the ownership/barrier check fails for the right reason | MEDIUM | Port: wrong-child readiness control plus independent launch/teardown verifier. Lock: deterministic holder/contender schedule with negative control on fixture identity and independently observed release. |
| Upload and D89 environment fingerprints | Make “works for me” less likely to become an accepted explanation | MEDIUM–HIGH | Upload: compare direct/ingress result and acceptance boundary under identical bytes in every supported affected topology; D89: record same-job capacity/headroom and stage timelines, plus a bounded resource-failure control that fails visibly and specifically. |
| WAL machine-checked operands | Catch silent visibility errors when TAP is otherwise green | MEDIUM | Keep raw ordered operands, independent verdict recomputation, and sequential/paired lanes with observed overlap where claimed. Turn the deterministic adapter invariant into a normal regression, not a perpetual incident watch. |
| Hardening review witnesses | Separate behavior proof from cosmetic source changes | LOW–MEDIUM | IN-01: sealed version/manifest verification; IN-02: control-flow review against exception cases; timing-safe routes: a route-by-route reviewer checklist plus a narrowly scoped regression guard against bypassing the reviewed helper. |
| Independent evidence spot-check | Prevent “green on paper” | MEDIUM | Have a verifier join raw manifests, SHA, exact selector and outcomes independently; verify parsers reject zero-test, incomplete and contradictory logs. Keep archive links resolvable after moves. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Retry-on-red, quarantine, skip, weaker assertions, global serialization | Fastest path to a green gate | Deletes evidence or removes the failure conditions | First-attempt retention, matched cause/fix, exact assertions and normal concurrency |
| New fixed/random port or probe-close-rebind | Small diff | Moves the collision or recreates a check/use gap | Kernel allocation by the final listener and authoritative readiness |
| Lock-bypass, blind lock delete, fixed delay | Lets the second restore proceed | Can admit overlap, hide ownership leaks, or invalidate the contention test | Owned fixture lifecycle and positive/negative contention contracts |
| Accept any 413/reset/error; raise caps on only the green machine | Avoids the divergence | Obscures the rejecting layer and loosens the size contract | Attribute response, pin boundaries and assert side-effect absence |
| Poll longer/faster, add sleeps, move to a runner with no proof | Easier than tracing the delayed predicate | Masks missing commits, exhausted scratch, or stale reads | Named cause, enforced supported envelope, monotonic bounded observation with stage diagnostics |
| Force checkpoints, disable WAL, or count held stale reads as failures | Makes an apparent reader miss disappear | Changes concurrency/isolation or mislabels valid behavior | Prove commit→fresh-reader visibility at the adapter boundary with held and rollback controls |
| Move dummy references, lint-disable, or set a default that changes claims policy | Smallest apparent cleanup | Leaves debt or introduces a behavior regression | Delete dead executable code and make assignment paths explicit without changing policy |
| Hand-rolled crypto equality, dummy delays, CI timing thresholds as sole proof | Looks like side-channel assurance | Runtime noise and surrounding code defeat the claim | Built-in primitive, source path review, functional route matrix and narrow guarantee |
| Mark config/Compose/seed fixed from text edits alone | Ledger looks complete | Operators may still rely on dead settings or an unavailable image | Runtime/config contract checks, release provenance, linked shipped evidence |

## Feature Dependencies

```text
Phase 159 ledger + owner reopen decision + Phase 154 proof protocol
    → lane-specific sealed diagnosis and matched fail-first contrast
    → correction + 20/20 independent proof slots + relevant loaded/parity checks
    → final integrated ordinary qualification → append-only closure and owner receipt
Hardening/config/housekeeping → focused contract evidence ──────────────┘
```

- **Reuse the intake, not the verdict.** Phase 155/156/157 route records own distinct signatures and evidence budgets. Phase 158 owns the D89 missing SC1 and the WAL comparator; Phase 159 is the authoritative predecessor disposition and integrated reference. Link by artifact and SHA rather than reconstructing raw evidence from summary prose. v3.21 Phase 147’s wrong-child mechanism is precedent, not automatic attribution for FLK-03.
- **Start D89 and WAL discovery early, keep them independent.** D89 needs access to the affected CI envelope and same-job resource observations. WAL needs an owned real database across processes, application adapter witnesses, and PostgreSQL guards where applicable. A shared root cause is possible only if both signatures are independently demonstrated. Surface any infra or DDL exception at plan time; do not relax zero retry masking or add dependencies.
- **Do not parallelize changes that touch the same boot, server, or DB-adapter seam.** Read-only evidence intake can run independently. Sequence overlapping edits and keep fix SHA tests isolated from integrated qualification. Reserve owner/release coordination separately, particularly if the Compose tag is not yet published.

## MVP Definition

### Launch With (v3.24)

- [ ] Every scoped flake and visibility item has a named mechanism, mechanism-sensitive regression, and exact-candidate proof; no unresolved rows or standing watches masquerading as closed.
- [ ] Both hardening advisories, five routes, and carried deploy/API/seed debts have focused verification, and the final candidate passes the ordinary gate and linked owner review.

### Add After Validation

- [ ] Extend cross-topology or multi-runner replay beyond the affected supported profiles if maintenance cost justifies it. Representative affected load remains required now.

### Future Consideration

- [ ] General flake dashboards or CI orchestration; no need to replace the working ledger and proof-slot infrastructure for this milestone.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| D89-01, WAL-02 | HIGH | HIGH | P1 — start diagnosis first |
| FLK-03, FLK-04, FLK-06 | HIGH | MEDIUM–HIGH | P1 |
| Five internal routes, IN-01 and IN-02 | HIGH for auth; MEDIUM for cleanup | LOW–MEDIUM | P1 |
| Mail/OIDC and housekeeping | MEDIUM | LOW–MEDIUM | P1 |
| Integrated qualification and honest ledger closure | HIGH | MEDIUM | P1 — last gate |
| Additional independent replay and expanded environment coverage | MEDIUM | MEDIUM–HIGH | P2 where not needed for minimum proof |

## Competitor Feature Analysis (Engineering Practice)

| Feature | Industry example | Projects Studio approach |
|---------|------------------|--------------------------|
| Detect and contain flakes | Google Testing Blog describes retries and quarantine as operational mitigations and warns they can conceal actual defects | Keep failure history and diagnosis budget; neither containment strategy earns closure or gate credit |
| Restore trust in the signal | The same report describes tracking changes in flakiness to isolate contributing changes | Use the local v3.21 fail-first and v3.23 Phase 154/159 exact-SHA, no-retry standard. The house’s 20/20 floor is not an industry-wide rule |

## Sources

- Project primary records: [PROJECT.md](../PROJECT.md), [v3.21 Phase 147 verification](../milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-VERIFICATION.md), [Phase 154 protocol](../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md), [Phase 159 ledger](../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md) and [review](../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-REVIEW.md). Lane gates: [155 port](../milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/155-ROUTE.md), [156 restore](../milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/156-ROUTE.md), [157 upload](../milestones/v3.23-phases/157-upload-413-chase-isolation-verdict/157-ROUTE.md), [158 D89](../milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-D89.md) and [158 WAL](../milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-WAL.md).
- Node.js official [`net.Server`](https://nodejs.org/api/net.html#serverlistenport-host-backlog-callback) and [`crypto.timingSafeEqual`](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b) documentation; Context7 retrieved the corresponding official source. SQLite official [isolation](https://www.sqlite.org/isolation.html) and [WAL](https://www.sqlite.org/wal.html) documentation.
- [RFC 9110 §15.5.14](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.14) (June 2022), HTTP semantics for 413; does not prescribe the app’s domain contract. [Flaky Tests at Google and How We Mitigate Them](https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html) (May 2016), historical industry case study, not a normative closure policy.

---
*Feature research for Projects Studio v3.24 — Close Everything by Fixing*

*Researched: 2026-12-07*
