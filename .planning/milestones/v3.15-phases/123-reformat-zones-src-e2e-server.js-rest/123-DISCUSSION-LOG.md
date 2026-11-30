# Phase 123: Reformat Zones — src, e2e, server.js, rest - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 123-reformat-zones—src,-e2e,-server.js,-rest
**Areas discussed:** Verbs pin reconciliation, Zone ordering, Gate cadence, E2E contract in 123

---

## Verbs pin reconciliation

| Option | Description | Selected |
|--------|-------------|----------|
| Reflow-tolerant regex | Fix the pin's matching strategy to be multiline-aware; 86 stays the truth; pin never edited | ✓ |
| Edit pin to 85 | Touches test/ during 123, bakes the blind-spot in permanently | |
| Document only, fix in 124 | Leaves the verbs gate RED from the src zone onward, breaking criterion 2 | |

**User's choice:** Reflow-tolerant regex
**Notes:** Follow-ups: fix lands as a pre-zone commit in 123 (surgical, test/ reformat still waits for 124); fix proven by scratch-formatted api.js counting 86 under the new regex (85 under old) — evidence in notes/. Scout measured the trigger: prettier wraps api.js:718's 260-char dashboard call to multiline `call(\n'GET',…)`.

---

## Zone ordering

| Option | Description | Selected |
|--------|-------------|----------|
| ROADMAP order | src → e2e → server.js → rest; scanner proof early, server.js isolated, e2e run mid-sequence | ✓ |
| Fast-first, e2e last | rest before e2e; defers baseline comparison late | |
| Rest as rehearsal | lowest-risk zone first as gate-protocol dress rehearsal | |

**User's choice:** ROADMAP order

---

## Gate cadence

| Option | Description | Selected |
|--------|-------------|----------|
| Literal full gates ×4 | scan → lint → npm test → git-status after EVERY zone commit, exactly as criterion 2 says (~20 min test time) | ✓ |
| Risk-weighted sampling | full gates after src and e2e only; scan+lint after server.js/rest — deviates from criterion 2's letter | |
| Full gates, pipelined | literal gates but background-run while prepping next zone | |

**User's choice:** Literal full gates ×4

---

## E2E contract in 123

| Option | Description | Selected |
|--------|-------------|----------|
| Baseline actuals, e2e-zone-only run | 122-E2E-BASELINE.md actuals (159/154/5, spec+signature) are the contract; one npm run e2e after the e2e zone commit only | ✓ |
| Baseline actuals, run ×4 | same contract but e2e after every zone (~6.6 min ×4) | |
| ROADMAP estimate literal | treat 155/149/6 as contract, repeat 122's verifier override | |

**User's choice:** Baseline actuals, e2e-zone-only run
**Notes:** ROADMAP's 155/149/6 wording treated as superseded by recorded actuals (122-VERIFICATION.md override already establishes this); phase summary restates actuals.

---

## the agent's Discretion

- Exact reflow-tolerant regex shape (must count 86 pre- and post-reformat; must still fail on genuine call-site moves)
- Commit message wording within op-typed convention
- Internal verification order within each zone

## Deferred Ideas

None — discussion stayed within phase scope.
