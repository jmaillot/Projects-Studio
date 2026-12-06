---
phase: "155-port-ownership-chase-groups-config-api-eaddrinuse"
phase_number: "155"
created: "2026-12-06"
---

# Phase 155 Context — Port Ownership Chase (groups-config-api EADDRINUSE)

<domain>
Root-cause the groups-config-api :35055 EADDRINUSE transient with an owned bind/teardown discriminator, then either ship the teardown/ownership correction with matching red-before/green-after evidence and ×20 isolated no-retry proof, or close as an explicit owner-reviewed exception with evidence. All work under the Phase 154 proof protocol.
</domain>

<canonical_refs>
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md — canonical proof protocol; every chase MUST cite this (D-10 obligation from Phase 154)
- .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md — frozen historical record of the :35055 red (EADDRINUSE 127.0.0.1:35055, full-suite concurrency 2; isolated file 8/8)
- .planning/milestones/v3.22-phases/149-t2-deterministic-replay-stabilization/deferred-items.md — archived port entry (provenance)
- .planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md — ordinary gate reference (3384/3351/0/33 exit 0 @ feefd23b), not re-run in this phase
- test/helpers/server.mjs — the shared helper (freePort probe, startServer, bounded stop); 107 consumer files
- test/groups-config-api.test.mjs — historical red file; dead-mapping survival case boots the SAME database twice (double-boot is in scope for requalification)
</canonical_refs>

<decisions>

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

</decisions>

<specifics>
- The historical failure occurred under full-suite concurrency 2 while the isolated file passed 8/8 — cross-test port stealing is a live hypothesis alongside stale-child leakage; the discriminator must distinguish both (plus teardown handoff gap).
- The T-147-01 explicit-port seam (port override in startServer) is a test-only seam and must keep working.
- Double-boot case (dead-mapping survival) exercises two sequential startServer calls on the same dataDir — requalification must cover it.
- Phase 156 coordinates with this phase if the shared helper changes (ROADMAP dependency): flag any helper semantic change (even signature-compatible ones) in the SUMMARY for Phase 156's planning.
</specifics>

<code_context>
- `test/helpers/server.mjs`: `freePort()` binds probe → close → resolve (the TOCTOU window); `startServer({dataDir, env, port})` spawns child with PORT env and waits for owned listen output; `stop()` does bounded SIGTERM→SIGKILL shutdown.
- 107 test files import from helpers/server.mjs — any behavior change ripples suite-wide, hence the backward-compatible seam decision.
- The historical red's exact case is `test/groups-config-api.test.mjs:195` (dead-mapping survival).
</code_context>

<deferred>
- (none — no scope creep proposed)
</deferred>
