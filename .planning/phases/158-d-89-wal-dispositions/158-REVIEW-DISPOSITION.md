---
phase: 158-d-89-wal-dispositions
source: 158-REVIEW.md
written: 2026-12-07
---

# 158-REVIEW-DISPOSITION.md

Per-finding disposition of the adversarial phase review (`158-REVIEW.md`, commit `9ff7e796`). Advisory throughout — never blocks execution. Default disposition: `open`.

| ID | Severity | Summary | Disposition | Notes |
|----|----------|---------|-------------|-------|
| CR-01 | critical | Receipt validation self-authenticating — expectedControllerId/expectedEventId/controllerVerified fed from the receipt itself; forged receipt passed audit-receipt | open | Real limitation of the enforcement gate. The DEC-158-D89 receipt's underlying events (controller automation `aut_24dd786a00016wLiceGsKqZ6ls` firing, observed resume prompt) were observed in-session by the orchestrator, so the disposition's factual basis stands; but the audit tooling cannot *enforce* attribution against a forged artifact. Fix is driver tooling only (external controller attestation), no product impact. Candidate for a v3.23+ tooling item or Phase 159-adjacent fix plan; owner may close as accepted-risk since both lane verdicts rest on observed events, not solely on audit output. |
| WR-01 | warning | Induction grant counted consumed slots not verified greens (C1-I01 executed:0 corrected by hand-appended row) | open | Historical sequencing concern only; campaign already closed. No forward action needed unless D-89 reopens via the standing trigger. |
| WR-02 | warning | Manifest mutated 3× post-seal with self-reseal; frozenAtUtc stale; one mutation relaxed a failing preflight gate mid-campaign | open | Reseal mutations were the documented Rule-1/3 deviations (parser fix, induce fix, preflight ledger-backing) committed atomically with rationale. The lack of an external reseal-audit is a tooling gap — same class as CR-01. |
| WR-03 | warning | Ledger accepts hand-authored rows; `eligible-green` grade not in classifier vocabulary | open | Matches the documented hand-appended correction in WR-01's context. Ledger-schema tightening is tooling-only. |
| WR-04 | warning | corruptLine ignored on write paths — double-consumption risk | open | Read paths reject corruption (audit-preflight flags ledger-corrupt); write-path guard is tooling-only hardening. |
| WR-05 | warning | Secret gate not wired into raw retention | open | audit-preflight reported zero secret-pattern hits across all retained evidence this phase; risk unexercised here. Tooling-only. |
| WR-06 | warning | Watchdog orphans test subprocesses | open | Local-only evidence runs; no CI impact this phase. Verify no lingering processes (`driver.mjs` teardown already sweeps owned processes; reviewed as partial). |
| WR-07 | warning | Control D04 tautology inside cited 60/60 green | open | Weakens one control's discriminating power; the other 59 controls plus live audits carried the phase. Tooling-only. |
| INF-01..06 | info | Informational (6) | acknowledged | No action required; see 158-REVIEW.md rows. |

## Summary

- **Scope claims verified independently:** 0/91 changed files touch product source; ledgers valid append-only JSONL (143 rows, 0 corrupt); all phase audits reproduce green at HEAD.
- **No product/code findings** — every finding targets phase-local diagnostic tooling and evidence-integrity enforcement, not the shipped application.
- **Critical CR-01 is real but does not overturn the phase verdict:** both terminal dispositions rest on events observed directly by the orchestrator (controller fire + resume), not solely on the forgeable audit gate. Disposition left `open` for the owner to accept-as-risk or route to a tooling fix plan (zero product impact either way).
