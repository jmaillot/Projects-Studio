# Phase 151 Discussion Log

**Date:** 2026-12-05 · **Mode:** default (interactive) · **Phase:** 151 — WAL-Visibility Reproduction or Refutation

## Areas Discussed

### Fidelity vs matrix
| Q | Options presented | Decision |
|---|---|---|
| Trace structure | Replay → shrink / Factor matrix first / You decide | Faithful replay of 147's held-upload interleaving first; one-factor shrink only after reproduction |

### Refutation bar
| Q | Options presented | Decision |
|---|---|---|
| Threshold | Bounded N-run (≥20 + control + env checks) / Single run / You decide | Bounded N-run budget with fresh-reader control and environmental checks logged per run |

### Isolation depth
| Q | Options presented | Decision |
|---|---|---|
| On reproduction | Isolate to feed 152 / Defer isolation to 152 / You decide | Isolation is an explicit sub-goal — minimal triggering shape feeds 152's remedy choice |

### Harness home
| Q | Options presented | Decision |
|---|---|---|
| Location | Gated test file / Helper + script / Throwaway | Permanent skipped-by-default gated test (env gate GSD_WAL_TRACE=1) in test/ |

### pg parity scope
| Q | Options presented | Decision |
|---|---|---|
| pg observation | Doc-only parity / pg observation too / You decide | Documentation-only — pg runtime check only if 152 ships a change |

### Refuted-outcome routing
| Q | Options presented | Decision |
|---|---|---|
| Carrying forward | Close + watch item / Full close / You decide | Close STO-01 + environmental watch item in deferred-items; harness stands ready for CI recurrence |

### FS forensics depth
| Q | Options presented | Decision |
|---|---|---|
| Depth | Criterion list / Syscall tracing / You decide | Roadmap criterion-1 items only (paths, inodes, handle ordering, pragmas); no strace unless reproduction points there |

## Notes

- User requested one "explore more" round, adding three areas (pg parity, refuted routing, FS depth).
- Tension noted for planning: the STACK research's own control FAILED to reproduce the 147 observation — the phase must reconcile that prior (either 147's shape has an uncontrolled factor, or the observation was environmental).
- Scope creep: none — all additions were within the phase's diagnostic boundary.

## Deferred Ideas

- pg runtime observation (gate: 152 ships an adapter change).
- Syscall-level forensics (gate: reproduction points there).
- Adapter remedy (Phase 152).
