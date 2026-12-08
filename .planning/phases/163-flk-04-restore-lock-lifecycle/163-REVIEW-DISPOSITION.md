---
phase: 163
generated: 2026-12-08T11:10:00Z
source: 163-REVIEW.md
counts: {critical: 1, warning: 6, info: 10, total: 17}
---

# Phase 163 Review Disposition

One row per finding. Default disposition: `open`. Advisory — never blocks.

| ID | Severity | Finding (short) | Disposition | Reason |
|----|----------|-----------------|-------------|--------|
| CR-01 | critical | Dead-run-only boot sweep never heals a crashed restore; lock stays claimed after one restart, blocking restores and backups | open | Real post-fix crash-recovery gap. Out of the sealed correction scope (Amendment 4 bar iv: minimal scoped diff); requires owner ruling + mechanism fix (heartbeat/boot-id liveness). Candidate for gap-closure plan or next phase. |
| WR-01 | warning | D-04 ordering only on overwrite unit; import_new/DR funnels still finish→release | open | Same sealed-scope boundary as CR-01: import_new/DR surfaces were explicitly out of the sealed diagnosis scope (163-03 SUMMARY deferred-items). Log for follow-up. |
| WR-02 | warning | D-06 loudness partial — DR funnel keeps silent catch, ignores boolean, double-releases on refusals | open | Same scope boundary (deferred to deferred-items.md #DR). Follow-up plan candidate. |
| WR-03 | warning | Sweep liveness proxy releases a live sibling instance's claim one boot later | open | Related to CR-01's root cause (status≠liveness proxy). Fix together with CR-01. |
| WR-04 | warning | Tracer cell asserts mid-flight lock state with no barrier (new flake risk) | open | Test-quality concern; candidate small fix (barrier/poll-free assert). |
| WR-05 | warning | Release throw still lands terminal row with token held (`released=true` before await) | open | Structural edge in the exit gate; follow-up candidate. |
| WR-06 | warning | PG sweep cell models an impossible shape, masks CR-01 | open | Fix together with CR-01 (cell must model post-fix behavior). |
| IN-01 | info | Stale "finally ALWAYS releases" comment | open | Doc cleanup. |
| IN-02 | info | Sweep comment asserts false `running ⇒ live` equivalence | open | Doc cleanup (with CR-01). |
| IN-03 | info | `restoreLockClaimIdentity()` second read + overclaim + duplicated SQL | open | Minor refactor. |
| IN-04 | info | Probe shim accepts empty token | open | Small validation fix candidate. |
| IN-05 | info | Probe callers use user-id-shaped token values in tests | open | Test vocab cleanup. |
| IN-06 | info | Global console.warn capture with zero-line assert is brittle | open | Test-quality. |
| IN-07 | info | `resetWorld()` does not clear `restore_lock` | open | Test-harness hygiene. |
| IN-08 | info | Four verbatim comment copies | open | Doc cleanup. |
| IN-09 | info | Identity lookup runs when no claim can exist | open | Minor perf. |
| IN-10 | info | `releaseGate` optional in fragment; guarantee caller-dependent | open | API-shape hardening candidate. |

## Summary

- 1 critical (CR-01) — a REAL crash-recovery gap, but outside the sealed correction scope; requires an owner ruling before any further product-byte change (Amendment 4 constraint). Not silently dropped.
- 6 warnings — 3 of them (WR-01/02/03) are the same sealed-scope boundary; 3 are test-quality/edge concerns.
- 10 info — hygiene/refactor candidates.
- FLAKE-02's sealed surfaces were delivered and verified (structural bars i–iv). CR-01/WR-01–03 concern the UNSEALED surfaces (boot sweep liveness semantics, DR/import funnels) — pre-existing behavior the phase narrowed but did not contract to fix.
