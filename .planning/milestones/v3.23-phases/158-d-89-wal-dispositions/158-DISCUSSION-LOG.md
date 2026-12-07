# Phase 158: D-89 & WAL Dispositions - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-06
**Phase:** 158-d-89-wal-dispositions
**Areas discussed:** D-89 bundle provenance; D-89 owner adjudication contract; WAL replay scope & budget; Tooling & evidence layout; Fix-route proof shape

---

## D-89 bundle provenance

| Option | Description | Selected |
|--------|-------------|----------|
| Natural occurrence only | Only a live occurrence counts as terminal bundle; induced smoke is calibration-only | |
| Induced qualifies | Natural preferred; induced capture (forced-timeout) qualifies as terminal bundle, clearly labeled induced | ✓ |
| Induced-first, no wait | Induced capture immediately, no natural-occurrence window | |

**User's choice:** Induced qualifies (Recommended)
**Follow-up — watch window:** Watch first, then induced (Recommended) — predeclared natural-occurrence watch window before induced fallback.
**Follow-up — window shape:** Mirror 157 budget (Recommended) — 2 cycles, ~15 attempts/cycle, 30 total, restore-family calibrated watch runs.

---

## D-89 owner adjudication contract

| Option | Description | Selected |
|--------|-------------|----------|
| 60s auto-close | Deadline expiry → auto-disposition environment-class NOT-fixed with reopening trigger | ✓ |
| Timeout → keep-open | Expiry keeps record open as owner-review-pending | |
| Conditional auto-close | Auto-close only for discriminating-but-unfixable bundles | |

**User's choice:** 60s auto-close (Recommended)
**Follow-up — decision wording:** Both predeclared (Recommended) — 'fixed' and NOT-fixed wordings predeclared in the route record before routing.

---

## WAL replay scope & budget

| Option | Description | Selected |
|--------|-------------|----------|
| Mirror 151: 20+20 | 20 sequential + 20 concurrency-2 (147 load shape, paired with group-mappings-api) | ✓ |
| Lighter: 10+10 | Half budget | |
| Other shape | User-specified | |

**User's choice:** Mirror 151: 20+20 (Recommended)
**Follow-up — reproduction bar:** Full 147 signature (Recommended) — writer-API-confirmed commit + fresh-reader miss + controls validating; checkpoints post-hoc only.
**Follow-up — runner:** Local only (Recommended) — all 40 runs local; standing watch condition covers future CI recurrence.

---

## Tooling & evidence layout

| Option | Description | Selected |
|--------|-------------|----------|
| New 158 driver | Fresh diagnostics/driver.mjs, 155/157 architecture, phase-specific verbs | ✓ |
| Direct harness + logs | Shell scripts + JSONL, no driver abstraction | |
| Extend standing harness | Upgrade test/wal-visibility-trace.test.mjs | |

**User's choice:** New 158 driver (Recommended)
**Follow-up — evidence layout:** Shared historical + per-record routes (Recommended) — one 158-HISTORICAL.md for the 40 historical replays + D-89 provenance; per-record 158-ROUTE-D89.md / 158-ROUTE-WAL.md.

---

## Fix-route proof shape

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal per-record scope | D-89 fix in the restore-instance pollDb copy only; WAL fix runtime-side only; pollDb unification stays rejected | ✓ |
| Allow helper unification | Permit pollDb unification if mechanism shared | |
| Evidence-only, defer fixes | 158 ships evidence only | |

**User's choice:** Minimal per-record scope (Recommended)
**Follow-up — requalification set:** Scoped per-record set (Recommended) — restore-instance/restore-routes/boot-sample for D-89; wal-visibility-trace/backup-scheduler/backup-instance for WAL; full gate deferred to 159.

---

## the agent's Discretion

- Driver verb design, ledger schemas, watch-cycle composition within budget, induced-capture implementation details, evidence naming, suite sampling order within scoped requalification sets.

## Deferred Ideas

- None — discussion stayed within phase scope.
