# Phase 156 Discussion Log — Restore Lock & Outbox Chase

**Date:** 2026-12-06
**Mode:** default (interactive)
**Areas discussed:** 13 · **Decisions captured:** 21

## Areas & Selections

| # | Area | Options presented | Selection |
|---|------|-------------------|-----------|
| 1 | Discriminator architecture (initial selection) | Shared tooling/separate modules · Fully separate · One driver two subcommand families | Shared tooling, separate modules |
| 2 | Discriminator capture method | Passive event-ordering · Instrumented seam wrappers · Passive-first escalate | Event-ordering capture (passive) |
| 3 | Calibration structure | Joint calibration wave · Inline per boundary | Joint calibration wave first |
| 4 | Budget structure | Mirror Phase 155 caps · Per-boundary budgets · Larger shared | Mirror Phase 155 caps |
| 5 | MAILER.enabled treatment | Capture as evidence · Static-check rule-out · Fallback hypothesis | Capture mailer state as evidence |
| 6 | No-repro outcome | Owner checkpoint · Auto-close environment-class · Coupled closure | Owner checkpoint on no-repro |
| 7 | Proof mode | Separate + combined gate · Review-only joint · Single combined batch | Separate proofs + combined gate |
| 8 | Combined gate suite set | Scoped subset · Full suite | Scoped subset, defer full gate |
| 9 | Mixed-outcome gate | Shipped-fixes-only gate · Skip unless both fix | Combined gate on shipped fixes only |
| 10 | Exception bar | Same bar per boundary · Stricter FLK-05 · Looser | Same bar per boundary |
| 11 | Routing structure | Independent routing shared wave · Fully separate sequences · Coupled | Independent routing, shared wave |
| 12 | Checkpoint shape | Single joint checkpoint · Per-boundary checkpoints | Single joint checkpoint |
| 13 | Historical file shape | One shared file · Two per-boundary files | One shared historical file |
| 14 | Historical provenance start | Check raw logs · Start indeterminate | Start indeterminate |
| 15 | Artifact location | Fresh 156 diagnostics dir · Extend 155 toolkit | Fresh 156 diagnostics dir |
| 16 | Red-file read-only strictness | Fully read-only · Read-only + additive cases | Red file fully read-only |
| 17 | Requalification suite set | 8-suite direct · Wider backup-inclusive · Minimal 3 | 8-suite direct set |
| 18 | Phase 159 handoff | Standard + trace index · No special handoff | Standard handoff + trace index |
| 19 | FLK-03 spillover | Capture-only · Trigger reopening · Out of scope | Capture-only, no chase |
| 20 | Engine coverage | SQLite-only · Dual-engine budget | SQLite-only diagnosis |
| 21 | Delivery-pass race | First-class dimension · Ordinary capture row | First-class dimension |
| 22 | Edit lane scope | server.js only · server.js + helpers | server.js only |

## Notes

- User explored additional gray areas twice after the initial four (historical-gap handling, artifact location, assertion preservation; then requalification, Phase 159 handoff, FLK-03 spillover; then engine coverage, delivery-pass race, edit lane) — all selected deliberately, no scope creep encountered.
- Prior decisions applied without re-asking: PROTOCOL.md P1–P9 binding, D-10 citation obligation, evidence-first calibration pattern, exception-zero-credit precedent (Phase 155), no push/tag.
- No raw logs provided at discussion time → both boundaries start with indeterminate historical provenance (like Phase 155).
- Deferred ideas: none.
