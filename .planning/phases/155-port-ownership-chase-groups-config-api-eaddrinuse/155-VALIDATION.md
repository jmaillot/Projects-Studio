---
phase: "155"
slug: "port-ownership-chase-groups-config-api-eaddrinuse"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-06"
---

# Phase 155 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

Derived from [155-RESEARCH.md](./155-RESEARCH.md) §Validation Architecture. Chase phase under the Phase 154 proof protocol: diagnostic identity capture first, then matched red/green and 20/20 isolated proof only if a correction ships; owner checkpoint for the exception path. Full ordinary gate deferred to Phase 159.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Built-in `node:test`; ordinary flags from `package.json:20` |
| **Config file** | `package.json` (test script) |
| **Quick run command** | `node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern='^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \(D-82-6\)$' test/groups-config-api.test.mjs` |
| **Scoped gate** | `node --test --test-concurrency=2 --test-timeout=120000 test/groups-config-api.test.mjs test/group-mappings-api.test.mjs test/migration.test.mjs test/views-migration.test.mjs test/visibility-migration.test.mjs test/domain-admission.test.mjs test/backup-tasks-api.test.mjs test/server-boot.test.mjs` |
| **Full suite command** | `npm test` — deferred to Phase 159 (cited only, never run in this phase) |
| **Estimated runtime** | ~seconds per slot; scoped gate ~minutes |

---

## Sampling Rate

- **After every task commit:** calibration smoke in the diagnostic wave; single exact-name run and early-exit/explicit-port checks on the correction wave (a run counts as a proof slot only when designated before invocation)
- **After correction wave:** matched red/green comparison and scoped consumer gate
- **Phase gate:** PROTOCOL.md P1–P5 artifacts + 20/20 isolated batch + scoped gate for a shipped correction, or signed exception under the context/P6 bar
- **Max feedback latency:** seconds (single-slot) to minutes (scoped gate)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 155-01-01 | 01 | 1 | FLK-03 | T-155-01 / — | Loopback-only bind in test mode; allowlisted metadata logging | Diagnostic artifact checks | identity trace + attribution controls validation | ❌ W0 | ⬜ pending |
| 155-01-02 | 01 | 1 | FLK-03 | T-155-02 / — | Signal only the exact owned child; no machine-wide cleanup | Matched red/green replay (conditional on proved mechanism) | replay command on fix SHA vs red SHA | ❌ W0 | ⬜ pending |
| 155-01-03 | 01 | 2 | FLK-03 | T-155-02 / — | Preserve explicit-port seam + reboot behavior | ×20 isolated proof batch | exact-name single-slot command ×20, fresh process each | ✅ | ⬜ pending |
| 155-01-04 | 01 | 2 | FLK-03 | — | Shared-helper behavior preserved for consumers | Scoped consumer gate | scoped gate (8 suites) | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Diagnostic event writer, owner sampler and positive/no-owner/inaccessible attribution controls — before spending the diagnosis budget
- [ ] Append-only attempt manifest with selector-result validation and immutable proof-slot paths; no new runner/framework
- [ ] Fix-specific regression design waits for mechanism evidence (conditional plan content)

*If replay tooling is not integrated into the default gate, keep it out unless intentionally coordinated with Phase 159's count contract.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Owner disposition when blocked/unresolved | FLK-03 | Protocol P6 forbids automatic signoff; immediate @jmaillot checkpoint | Present full attempt log, counts, conditions, links, unknowns; record decision + reopening trigger |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s (single-slot), minutes (scoped gate)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
