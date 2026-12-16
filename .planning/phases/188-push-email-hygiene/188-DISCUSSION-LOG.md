# Phase 188: Push + Email Hygiene - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-16
**Phase:** 188-push-email-hygiene
**Areas discussed:** Send budget & deadline, Sender-spoof scope, Status oracle & IP screening, Email claim semantics, Cap conflict behavior, Fire-and-forget error capture, Timeout test strategy

---

## Send budget & deadline

| Option | Description | Selected |
|--------|-------------|----------|
| 10 / 15 min | Sibling streaming budget (server.js:13058) | ✓ |
| 5 / 15 min | Backup-run budget (server.js:11779) | |
| 30 / 15 min | Looser for dev friction | |

| Option | Description | Selected |
|--------|-------------|----------|
| timeout option, ~10s | web-push options.timeout; finding's own remediation path | ✓ |
| Raced deadline timer | Promise.race, socket not cancelled | |
| Both | Belt-and-suspenders | |

| Option | Description | Selected |
|--------|-------------|----------|
| Cap ~8 devices/user | Bound row growth | ✓ |
| No cap | Budgets + timeout suffice | |
| Cap, refuse-only | Never auto-delete | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fire-and-forget | Post-commit twin pattern, LOW-06 closed structurally | ✓ |
| Await + timeout only | Slow endpoint may delay response up to 10s | |

**Notes:** Budget choice anchored to the finding's sibling-budget evidence; D-03 cap conflict behavior settled later (Cap conflict behavior).

---

## Sender-spoof scope

| Option | Description | Selected |
|--------|-------------|----------|
| Pin + verify only | MED-04 attribution already forces `by` server-side | ✓ |
| Pin + residual audit | Fresh sweep of unattributed fan-out paths | |

| Option | Description | Selected |
|--------|-------------|----------|
| Push fan-out only | Push payload title test | |
| Push + email twins | Two named tests, same guarantee | ✓ |
| Twins + e2e | Plus doc-PUT cross-member attribution test | |

---

## Status oracle & IP screening

| Option | Description | Selected |
|--------|-------------|----------|
| Uniform responses | /test always 200 {ok:true}; no timing leak | ✓ |
| Transactional delete | Same-tx select-delete | |
| Both | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Resolve + private deny-list | At registration//test validation | ✓ |
| Screen at send time too | TOCTOU closed, DNS per send | |
| Registration + redirects | Also 302 targets | |

| Option | Description | Selected |
|--------|-------------|----------|
| Member-supplied routes only | Registration + /test | ✓ |
| Also at every send | Phase-182-style resolver defense | |

**Notes:** Send-time re-resolution explicitly rejected — TOCTOU accepted risk (D-09).

---

## Email claim semantics

| Option | Description | Selected |
|--------|-------------|----------|
| Lease stamp | claimed_until column gates the attempt-CAS | ✓ |
| Wider CAS tuple | attempt+status+next_attempt_at in WHERE | |
| Serialization only | Rely on emailDeliveryChain | |

| Option | Description | Selected |
|--------|-------------|----------|
| New column, ensure-style | adapterEnsureColumn pattern | ✓ |
| Reuse next_attempt_at | No new column | |

| Option | Description | Selected |
|--------|-------------|----------|
| ~2 min | Fast self-heal | ✓ |
| ~10 min | Generous | |
| You decide | Agent picks from MAILER shape | |

---

## Cap conflict behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Refuse, explicit error | 429/409, user unregisters manually | ✓ |
| Evict oldest | Silent drop of old device | |

---

## Fire-and-forget error capture

| Option | Description | Selected |
|--------|-------------|----------|
| Per call-site .catch | Inner per-send try/catch already logs | ✓ |
| Inner top-level guard too | Never an unhandled rejection | |

---

## Timeout test strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Sink hang test | PUSH_SINK_MODULE hang > 10s; behavior pinned | ✓ |
| Unit-assert the option | Pins implementation, not behavior | |

---

## the agent's Discretion

- Exact tooMany key strings and budget window shape
- Exact cap value (≈8) and refusal error key/status
- Screening helper placement/shape
- Lease predicate SQL shape; default for pre-existing rows
- D-03 originally deferred, then settled via "Cap conflict behavior"

## Deferred Ideas

- Webhook claim overlap (backlog needs-validation lead) — related but parked
- Send-time IP re-resolution — rejected this phase (TOCTOU accepted)
