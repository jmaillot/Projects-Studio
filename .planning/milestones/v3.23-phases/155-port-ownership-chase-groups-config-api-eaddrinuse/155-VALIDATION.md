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
| 155-01-01 | 01 | 1 | FLK-03 | T-155-01 | Real child owns the independently sampled tuple; loopback-only and allowlisted logs | End-to-end trace | `node diagnostics/driver.mjs tracer` | Created by task | Pending |
| 155-01-02 | 01 | 1 | FLK-03 | T-155-01, T-155-02 | Owned/sibling/absent/inaccessible attribution; no missing or duplicate slot credit | Trace and controls | `node diagnostics/driver.mjs tracer`; `node diagnostics/driver.mjs controls` | Created by Wave 1 | Pending |
| 155-02-01 | 02 | 2 | FLK-03 | T-155-03 | Predeclared budgets; first results, identities and unknowns retained | Loaded/isolated diagnosis and ledger audit | `node diagnostics/driver.mjs audit-diagnosis` | Created by Wave 1 | Pending |
| 155-02-02 | 02 | 2 | FLK-03 | T-155-03 | No inferred exception signoff or acceptance without evidence | Immediate human checkpoint and route audit | `node diagnostics/driver.mjs audit-diagnosis --require-route` | Created by Wave 1 | Pending |
| 155-03-01 | 03 | 3 | FLK-03 | T-155-04 | Signal only owned child; keep existing readiness and fixture contracts | Matched contrast on fix; unchanged bytes on exception | `node diagnostics/driver.mjs audit-contrast` | Created by Wave 1 | Pending |
| 155-03-02 | 03 | 3 | FLK-03 | T-155-04, T-155-05 | Preserve explicit-port and reboot; count genuine fresh slots only | ×20 and 8-suite gate on fix; conditional e2e guard; zero proof on exception | `node diagnostics/driver.mjs proof` (fix only, once); scoped gate above; `node --test --test-concurrency=2 --test-timeout=120000 test/e2e-server-guard.test.mjs` if freePort internals change; `node diagnostics/driver.mjs audit-proof` | Suites tracked; runner from Wave 1 | Pending |
| 155-03-03 | 03 | 3 | FLK-03 | T-155-05 | Historical red and SHA roles retained; no false proof | Closure audit | `node diagnostics/driver.mjs audit-closure` | Created by Wave 1 | Pending |

Driver paths are abbreviated relative to the phase directory in this map; use the repo-root commands in each PLAN. Verification audits retain evidence rather than rerun a spent slot.

## Planning Source Audit

| Source | Item | Plan | Coverage |
|--------|------|------|----------|
| GOAL | Roadmap criteria 1–3: attribution, correction/exception, requalification | 01–03 | Covered by tracer/diagnosis, explicit branch gates, and exact qualification checks |
| REQ | FLK-03 | 01–03 | Covered; the exception branch is not a fixed result |
| RESEARCH | Archive bridge, independent live identity, replay bounds, recorded contrast, ×20 driver and scoped gate | 01–03 | Covered, including partial-visibility controls and conditional freePort guard |
| CONTEXT | Evidence first; backward-compatible seam; exception bar; scoped requalification and downstream semantics | 01–03 | Covered; any missing historical evidence blocks unsupported closure |

---

## Wave 1 Prerequisites for Diagnosis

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

- [ ] All tasks have `<automated>` verify with an immediate `<fails_when>`
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 1 creates and calibrates diagnostics before any replay or commitment to a correction
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s (single-slot), minutes (scoped gate)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
