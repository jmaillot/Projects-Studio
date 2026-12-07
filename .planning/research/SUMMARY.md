# Project Research Summary

**Project:** Projects Studio v3.24 — Close Everything by Fixing

**Domain:** Integration-test reliability, restore and database correctness, and defensive hardening for the existing self-hosted Node.js app

**Researched:** 2026-12-07

**Confidence:** MEDIUM overall; high on current contracts and recorded dispositions, low on unresolved historical causes

## Executive Summary

Fix each failure at the boundary that owns the resource: the test child owns its listener, restore owns its durable claim through completion, the uploader owns its partial file through cleanup, and the database adapter owns commit completion. Keep Node 24, SQLite/WAL, PostgreSQL, and the ordinary GitHub Actions gate. Start WAL-02 and D89-01 diagnosis against the unchanged baseline: WAL needs proof of a post-commit miss on a fresh reader of the same database, and D89 needs a discriminating timeout at the actual restore-instance seam. Neither a checkpoint nor a bigger deadline is a repair by default.

Keep fail-first evidence separate from qualification. A matching first red or a protocol-admitted, causally faithful control must show what the correction changes. Then require 20/20 preassigned first attempts with no retries for applicable repair lanes, relevant loaded and engine-parity checks, and a clean ordinary gate on the exact integrated candidate. Keep failed and invalid slots; a green rerun or an owner reopening decision does not establish a cause. Report an item as blocked if it cannot qualify rather than replacing an open row with a new watch.

Treat carried debt differently from an observed failure. Two researchers independently found `MAIL_REPLY_TO` implemented and the inert `api.oidcMode` getter already removed: **verify, don't reimplement**. For IN-01, preserve the archived driver and remove dead code only from maintained execution; for IN-02 and the five internal token guards, prove that the new defensive invariants preserve behavior without inventing historical failures.

## Key Findings

### Recommended Stack

Keep the existing stack and lockfile; add no packages, services, or schema by default. Capture the exact Node patch, bundled SQLite version, runner/image and storage topology for replay rather than assuming local and CI environments match. Escalate a demonstrated infrastructure, runtime or DDL exception at planning. See [STACK.md](STACK.md).

**Core technologies:**

- Node 24 `node:http`, `node:net` and `node:test` — let the real child bind loopback port `0`, announce its own endpoint after listening, and verify readiness and teardown without changing ordinary concurrency.
- Existing `node:sqlite`, `db-adapter.mjs` and `pg` — await commit and verify fresh independent reads using real engine-specific snapshot controls; do not introduce a checkpoint API for logical visibility.
- Existing Actions job and Node filesystem facilities — trace actual runner capacity and fixture scratch placement; provision a different storage domain only when matched evidence supports it.
- Node `crypto` — use one native `timingSafeEqual` comparison on fixed-size representations of exact token bytes; preserve denial behavior and do not claim the whole HTTP route is constant-time.

### Expected Features

**Must have (table stakes):** Own and verify child readiness for FLK-03; enforce assertion-time restore release and real contention for FLK-04; preserve keyed 413, upload limits and immediate partial-file absence for FLK-06; satisfy D89-01's missing SC1 at the real instance seam under representative CI load; qualify WAL-02's independent post-commit visibility and actual PostgreSQL parity before retiring the watch. Close IN-01/02 and all five named guards with focused source and contract checks. Verify mail/OIDC and reconcile deploy docs, OIDC seed `SEED-261130`, and Compose image provenance without claiming an unpublished tag is deployed. See [FEATURES.md](FEATURES.md).

**Should have (evidence quality):** Independent audit of raw evidence, executed selectors and skip names; wrong-child and held-lock controls; upload and CI environment fingerprints; machine-checked WAL operands. None substitutes for causal proof.

**Defer:** General flake dashboards, CI orchestration replacement, broader runner/topology matrices beyond affected profiles, and unrelated OIDC or route changes.

### Architecture Approach

Put the correction where the invariant is violated. Preserve original test assertions, default production listener and deployment behavior, and public auth and restore contracts. Use narrow test-only diagnostics unless a product change is demonstrated and explicitly scoped. See [ARCHITECTURE.md](ARCHITECTURE.md).

1. `test/helpers/server.mjs` owns test boot and teardown; `server.js` can report its actual bound endpoint without changing fixed-port callers.
2. `server.js` and `export/restore.js` own claim acquisition, handoff and release. Preserve the durable CAS and FLK-05 transaction join; if late release is proven, consider atomic terminal publication and release after the last mutation.
3. `uploadBinary` owns response and partial-file lifetime. Match the historical leftover-file signature; distinguish pending unlink, failed unlink, and writer-open ordering before changing finalization.
4. `db-adapter.mjs` owns commit and transaction scoping. Keep same-transaction reads separate from fresh independent observations; the DR poll harness owns its predicate, deadline and diagnostics; CI owns provisioned scratch.
5. Existing route guards, outbox, mailer, deploy configuration and archived evidence each retain their own contracts. Avoid sharing proof across distinct issues just because they touch the same file.

### Critical Pitfalls

1. **Mistaking green for fixed.** Preserve recorded signatures and first outcomes; no retry substitution, broader assertions, new skips, arbitrary sleeps or suite serialization. An off-signature setup red or zero-test run earns no credit.
2. **Replacing ownership with a workaround.** A released port is not a reservation; a health response alone is not child identity; outwaiting a lock or unlink does not preserve the original observation boundary.
3. **Treating environment and visibility as diagnoses.** Same SHA does not guarantee equivalent runtime or load. Trace actual scratch quotas and stage progress for D89; prove commit, DB identity and reader scope for WAL. No writer fallback, forced checkpoint or automatic tmpfs move.
4. **Changing defensive or deploy contracts inadvertently.** Preserve uniform fail-closed behavior and lack of side effects on rejection; retain post-commit-only outbox behavior. Keep credentials out of evidence and verify real configuration and image provenance.
5. **Breaking evidence custody.** Verify historical digests at their original ref and check archive path mapping. Append successor manifests and disposition receipts; never edit sealed history or transfer qualification to changed executed bytes. See [PITFALLS.md](PITFALLS.md).

## Implications for Roadmap

Suggested work packages, not assigned phase IDs:

### Phase 1: Evidence intake and baseline freeze
**Rationale:** Boot, restore, DB and CI changes can all perturb a later replay.

**Delivers:** Pin baseline SHA, historical records and skip multiset; resolve archive mappings; predeclare signatures, controls, stop bars, safe capture fields, path allowlists and proof slots. Capture baseline witnesses for WAL, D89 and all three flakes before overlapping edits. Keep diagnosis, proof, and ordinary qualification separate.

### Phase 2: WAL-02 commit and fresh-reader contract
**Rationale:** Highest architectural uncertainty; establish the adapter boundary before changes to restore or its observers.

**Delivers:** D-07 comparator: writer marker confirmed after actual commit, independent same-DB read expected `1` (qualifying old miss `0`), held-snapshot and rollback controls valid, read taken before any checkpoint. Test sequential and relevant paired load, scoped own-write semantics, and actual PostgreSQL parity. Fix only the proven adapter, handoff, reader-lifetime or storage cause; escalate without an eligible witness.

### Phase 3: FLK-03 owned listener and boot
**Rationale:** A narrow shared-harness fix stabilizes consumers once their baseline windows are recorded.

**Delivers:** Contrast against `EADDRINUSE :35055` and distinguish a bind race from wrong-child readiness. Have the actual test listener hold the OS-assigned endpoint, prove overlapping boots and owned teardown, preserve the occupied explicit-port refusal and HTTP assertions. Reattest any loaded witness that uses the changed helper.

### Phase 4: FLK-04 restore lock lifecycle
**Rationale:** Depends on the commit/read contract if DB ownership is implicated.

**Delivers:** Join the `:882` assertion to the exact run, claimant, release CAS, commit and reader scope; discriminate late, ineffective, foreign or invisible release. Make the narrow correction without weakening global exclusion. Verify the original release boundary, holder/contender refusal, subsequent success and failure cleanup; retain FLK-05 as a separate guard.

### Phase 5: FLK-06 upload completion
**Rationale:** Independent of restore semantics, but isolate its `server.js` change and proof candidate.

**Delivers:** Match the historical leftover-file assertion with the effective limit, rejecting layer and writer/cleanup chronology. Where proven, join writer close and cleanup to overflow completion. Keep successful and boundary uploads, keyed 413, immediate artifact absence and liveness under affected load; do not borrow UPL-01's disposition.

### Phase 6: D89-01 CI restore readiness
**Rationale:** Start diagnosis in intake, but qualify the intervention after restore/read boundaries stabilize.

**Delivers:** Meet SC1 on the real `restore-instance` polling seam, not the sibling or an early boot failure. Join actual writer progression and commit, independent reader, query/tick latency, resource pressure and scratch bytes/inodes/quota. Preserve the comparator's deadline, predicate and workload. If provisioning is causal, codify it in the actual job and demonstrate a matched A/B; otherwise fix the evidenced producer or observer problem without conflating D89 with WAL.

### Phase 7: Hardening and carried debt
**Rationale:** Focused contract checks need no invented flake red; land IN-02 after restore lock work and recheck FLK-05.

**Delivers:** IN-01 seal lineage and maintained-driver reference audit; IN-02 total eligibility decision preserving transaction and eligible/ineligible/error effects. Verify the shared defensive compare at `reminder-pass`, `webhook-pass`, `email-pass`, `backup-scheduler-pass`, and `backup-rotation-pass` with dummy credentials, success/denial and unchanged side effects. Leave `oidc-clock` unchanged; ask the owner before adding `restore-probe` to the named scope. Verify `MAIL_REPLY_TO` configured/unset/invalid behavior and actual outbound header, sync `DEPLOY.md`, and verify no client getter/consumer remains while preserving `/api/config` and SSO behavior. Link the seed to shipped OIDC evidence and distinguish validated Compose configuration from authorized image publication.

### Phase 8: Integrated qualification and append-only closure
**Rationale:** Isolated successes cannot qualify the combined tree.

**Delivers:** Audit red→green causality and 20/20 reserved fresh process/fixture slots with selector execution, first exits and raw logs; require the relevant loaded/dual-engine gates. Run the uninstrumented ordinary command at normal concurrency on the final SHA with lint, format, build, and applicable E2E, DB and container checks. Compare against Phase 159's 3384 total / 3351 pass / 0 fail / 33 skipped with the exact skip-name multiset; account for new passing regressions and attest no unexplained new D-06 signatures. Append one linked disposition per scoped item and obtain owner receipts; requalify changed executed inputs.

### Phase Ordering Rationale

- Start D89 runner access and WAL feasibility in parallel as evidence intake, not as shared diagnosis. Keep diagnostic campaigns from creating unintended load on one another.
- Establish commit semantics before restore changes; sequence shared helper and `server.js` edits even when read-only investigation can overlap. Keep any runner-policy change independently attributable.
- Group already-discharged debt with contract verification, not implementation. Final integrated qualification precedes closure and watch retirement.

### Research Flags

- **Deeper research:** Phases 2 and 6 — acquire matching runner and real PG access; plan admissible discriminators and stop conditions before proposing changes. Phases 4 and 5 — trace lifecycle ordering and recover matching fixtures/load before selecting a product seam.
- **Standard patterns, targeted preflight only:** Phases 1 and 8 — existing evidence protocol, with seal/path and candidate checks. Phase 3 — known listener ownership pattern; census callers and verify signature linkage. Phase 7 — focused source/contract tests, owner scoping and release provenance checks.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH on the no-new-package direction | Existing runtime and documented primitives fit; exact historical execution environment still needs inventory. |
| Features | HIGH on contracts and predecessor dispositions | Reopening authorizes work, not credit. Mail and getter findings are independently corroborated in source, not yet verified on the candidate. |
| Architecture | MEDIUM | Ownership seams are known; repair choices depend on finding a discriminating red. |
| Pitfalls | HIGH on evidence and engine invariants | Proposed mitigations and loaded feasibility still require qualification. |

**Overall confidence:** MEDIUM — ready to plan; not evidence that any reopened failure is fixed.

### Gaps to Address

- Recover eligible red evidence for each failure independently. In particular, neither additional WAL normals nor a forced D89 timeout before the target seam supplies the missing evidence.
- Confirm affected CI image/runtime, load and quota access, WAL storage identity, and real PostgreSQL availability. Escalate any required infrastructure, runtime or DDL change before qualification.
- Confirm IN-01 maintained consumers and archive mapping; resolve `restore-probe` scope and intended published image with the owner. Verify current mail and OIDC behavior before closing stale debt rows.

## Sources

### Primary (HIGH confidence)

- [Project context](../PROJECT.md), [Phase 154 proof protocol](../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md), and [Phase 159 disposition ledger](../milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md); Phase 155–158 sealed lane records indexed in the research notes.
- Official [Node 24 listener](https://nodejs.org/docs/latest-v24.x/api/net.html) and [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html) docs, [SQLite WAL](https://www.sqlite.org/wal.html) and [isolation](https://www.sqlite.org/isolation.html) docs, [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html), and [RFC 9110 §15.5.14](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.14).

### Secondary (MEDIUM confidence)

- [Stack](STACK.md), [Features](FEATURES.md), [Architecture](ARCHITECTURE.md), and [Pitfalls](PITFALLS.md): checked-in code inventory, synthesis inputs, and candidate design options.

### Tertiary (LOW confidence)

- Code-level candidates without joined historical witnesses: listener ownership gap, release ordering, upload cleanup ordering, runner quota/scheduling, and WAL snapshot or DB-identity mismatch. Use as hypotheses, not dispositions.

---
*Research completed: 2026-12-07*

*Ready for roadmap: yes*
