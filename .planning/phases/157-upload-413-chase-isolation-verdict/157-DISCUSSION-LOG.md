# Phase 157 Discussion Log — Upload 413 Chase & Isolation Verdict

Date: 2026-12-06 · Participants: @jmaillot (owner), agent (GLM 5.3 Flash)

## Areas selected (all four)

Isolation + discriminator design · UPL-01 verdict bar · Route decision rules · Tooling & evidence layout

## Decisions

| Area | Question | Decision |
|---|---|---|
| Discriminator | How to capture failing-stage identity for a red whose stage is unknown | **Capture overlay first** (passive overlay around the exact named case, like 155's capture.patch; stage identity recorded only when a red occurs) |
| Budget | Diagnosis budget shape | **Same as 155**: 2 cycles, ~15 isolated/cycle / 30 total, stop at earlier of mechanism proved / disproved / exhausted; predeclared before first invocation |
| UPL-01 bar | What closes "not reproduced in N isolated attempts" | **Full-budget negative**: all reserved attempts completed with conditions recorded; partial budget → stays open → owner-review. `reproduced in isolation` requires stage-identified red on unchanged bytes with overlay active |
| Routes | Fix/exception/owner-review rules | **Same as 155/156**: named mechanism + fail-first for fix; D-03 bar for exception; immediate @jmaillot checkpoint when neither; same-SHA divergence = provenance only |
| Tooling | Driver implementation | **New 157-specific driver** following the 155 architecture; frozen 155 driver never edited; separate audit trails |
| Proof shape | If fix route opens | **Mirror 156**: red→green contrast, 20/20 no-retry batch, scoped requalification, npm test deferred to 159; exception/keep-open = zero credit, bytes unchanged |

## Deferred ideas

None.

## Agent's discretion noted

Overlay implementation details, driver verb design, loaded-replay shape within budget, evidence naming, scoped-requalification suite selection.
