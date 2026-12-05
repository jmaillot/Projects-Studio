# Phase 149 Discussion Log

**Date:** 2026-12-05 · **Mode:** default (interactive) · **Phase:** 149 — T2 Deterministic Replay Stabilization

## Areas Discussed

### Clock control mechanism
| Q | Options presented | Decision |
|---|---|---|
| Window proof | Timestamp capture / Server clock seam / You decide | Timestamp capture — no clock seam, no production touch |
| Boundary edge | Step-identity assert / Mid-window targeting / You decide | Step-identity assertion (no waiting logic) |

### T1/T2 coupling
| Q | Options presented | Decision |
|---|---|---|
| Code source | Self-contained / Shared state / You decide | Self-contained T2 (own login, captured code, replay) |

### Adjacent-step contrast
| Q | Options presented | Decision |
|---|---|---|
| Include T2b | T2b in same file / No new case / You decide | T2b in same file (fresh different-step code authenticates) |

### ×20 proof protocol
| Q | Options presented | Decision |
|---|---|---|
| Protocol | D-09 pattern / Isolated only / You decide | D-09 pattern (20/20 named + joint family run at concurrency 2) |

### Guard-zeroing realism
| Q | Options presented | Decision |
|---|---|---|
| Test seam | Keep seam / Real state only / You decide | Keep guard-zeroing seam (commented as test-only) |

### Fix scope
| Q | Options presented | Decision |
|---|---|---|
| Diff breadth | Surgical / File-wide / You decide | Surgical — T2 rewrite + T2b only |

### Cross-file scope
| Q | Options presented | Decision |
|---|---|---|
| Email file | T2 only / Include email file | T2 only — tfa-security-email's reset is a deliberate mechanism, not a flake |

## Notes

- Flake mechanism identified during scout: T2 recomputes `totpAt(secret, Date.now()/1000)` rather than replaying T1's code — a 30s boundary crossing between the two calls makes T2 submit a fresh valid code.
- User requested one "explore more" round, adding three areas (guard realism, fix scope, cross-file scope).
- Scope creep: two ideas captured as deferred (file-wide normalization, email-file hardening) — not acted on.

## Deferred Ideas

- File-wide `totpAt` normalization across tfa suite — future hygiene if another case flakes.
- `tfa-security-email` replay-reset hardening — revisit only on evidence.
