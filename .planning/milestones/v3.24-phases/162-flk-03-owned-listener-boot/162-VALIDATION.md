---
phase: "162"
slug: "flk-03-owned-listener-boot"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-07"
---

# Phase 162 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Native Node test runner (`node --test`) |
| **Config file** | package.json:19-29 (`"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`) |
| **Quick run command** | `node --test test/helpers-focused.test.mjs` or focused file: `node --test test/groups-config-api.test.mjs` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~30 s focused · ~9 min full suite |

---

## Sampling Rate

- **After every task commit:** Run the focused command for the touched seam (`node --test test/groups-config-api.test.mjs`, `node --test test/group-mappings-api.test.mjs`, or helper-focused file)
- **After every plan wave:** Run the full suite ONLY where the plan declares it (hunt/gate cells are budgeted invocations — no extra unfixed reproductions or hidden proof reruns)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~30 s (focused) / ~9 min (full suite, declared cells only)

---

## Per-Task Verification Map

| FLAKE-01 facet | Primary check | Required evidence |
|---|---|---|
| SC1 fail-first | C1/C2 hunt and owner route | Immutable natural-red identity join, or explicit A/B signed negative route. |
| SC2 boot | T-147-01 and post-route positive overlap/teardown observations | Failed explicit bind unchanged; actual marker/endpoint/health/exit joins. Existing T-147-01 and named reboot case. |
| SC3 same-signature proof | Matched contrast + D-09 dual batches | Preserved case assertions; 20/20 valid first invocations each at SHA or explicitly unqualified stop. |
| SC4 full witness set | One untraced `npm test` | Exact SHA, quadruple/exit and skip signature; gate row is reattestation. |

---

## Calibration Notes

- Wave 0 needs no framework or product fixture changes; needs source pin/release-identity resolution, phase-local observer and evidence auditor calibration, pre-sealed recipes and a clean scratch namespace.
- Fast focused checks only when their cohort is declared (no extra unfixed reproductions or hidden proof reruns).
