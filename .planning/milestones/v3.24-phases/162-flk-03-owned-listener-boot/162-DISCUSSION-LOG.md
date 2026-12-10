# Phase 162 Discussion Log

**Date:** 2026-12-07 · **Mode:** default (no flags) · **Orchestrator:** GLM 5.3 Flash (CB)

## Areas Presented (multiSelect)

| Area | Presented options | Selected |
|---|---|---|
| Fail-first evidence path | Hunt first + decide after (rec) / Pre-authorized Branch A / Branch B strict | **Hunt first, decide after** |
| Hunt surface (1b) | Local-only (rec via 161 precedent) / Local + CI loaded / Local primary + CI escalation | **Local-only** |
| Listener ownership design | Child binds :0 (rec) / Hardened handoff (SO_REUSEADDR/retry) | **Child binds :0** |
| SC4 witness scope | Full gate = reattestation (rec) / Gate + witness subset / All 105 suites attested | **Full gate = reattestation** |
| Proof-slot shape | Loaded subset + named case (rec) / Full-suite ×20 / Four configurations | **Loaded subset + named case** |

## Key Notes

- Owner chose the 161-pattern: bounded sealed hunt, mid-campaign checkpoint for Branch A/B if green-negative — no pre-authorization.
- CI explicitly waived for this phase even though FLK-03 is the one lane with CI-confirmed availability; deviation row if formally needed.
- Retry-based hardening (SO_REUSEADDR) rejected for no-masking house-rule conflict — ownership inversion chosen instead.
- SC4 reattestation rides the ordinary full-suite gate; no per-suite rows.
- Proof budget: 2 × 20/20 first-attempt (loaded subset conc 2 + named-case isolation), zero retries.

## Deferred

- CI-loaded FLK-03 surface (future owner-authorized addition)
- Port-allocation pooling across suites

## Agent's Discretion (not asked)

- Exact hunt matrix composition (within 155-discipline stop bars), manifest row schema details, listen-line parse mechanics.
