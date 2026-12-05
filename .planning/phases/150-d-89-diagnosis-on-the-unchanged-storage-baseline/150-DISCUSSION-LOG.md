# Phase 150 Discussion Log

**Date:** 2026-12-05 · **Mode:** default (interactive) · **Phase:** 150 — D-89 Diagnosis on the Unchanged Storage Baseline

## Areas Discussed

### Reader-error capture
| Q | Options presented | Decision |
|---|---|---|
| Error surfacing | Error ring in reject / Final probe only / Untouched | Error ring (last N distinct sanitized errors + tick timestamps) in the timeout rejection |

### Trace evidence shape
| Q | Options presented | Decision |
|---|---|---|
| Evidence shape | Structured bundle / Always-on logging / You decide | Structured on-timeout bundle on the assertion failure (writer + reader + timestamps + the timed-out query); failure-path only |

### WAL-vs-producer probe
| Q | Options presented | Decision |
|---|---|---|
| Distinguishing probe | Dual-conn fork / Writer-only / You decide | Dual-connection fork: run row + wal_checkpoint(PASSIVE) / pragma log counts on both sides — the 147-BACKUP-EVIDENCE fork packaged as a timeout-only diagnostic |

### pollDb duplication
| Q | Options presented | Decision |
|---|---|---|
| Two copies | Instrument both / D-89 site only / Unify now | Instrument both copies, shapes untouched — no signature unification |

### Escalation format
| Q | Options presented | Decision |
|---|---|---|
| Inconclusive output | Deferred item / Report + deferred / You decide | Named deferred item + hypothesis disposition table + owner ping; no fix claims |

### Diagnostics retention
| Q | Options presented | Decision |
|---|---|---|
| Keep or remove | Keep permanently / Throwaway / You decide | Keep permanently — failure-path-only code, zero green-run cost |

### Active repro loop
| Q | Options presented | Decision |
|---|---|---|
| Reproduction | Instrument → stress / Passive only / Stress first | Instrument first; bounded ×N stress loop only if no natural occurrence |

## Notes

- User requested one "explore more" round, adding three areas (escalation format, retention, repro strategy).
- Phase dir created at init's expected slug: `150-d-89-diagnosis-on-the-unchanged-storage-baseline`.
- Scope creep: pollDb unification deferred (recorded in CONTEXT deferred section).

## Deferred Ideas

- pollDb helper unification into test/helpers/ — revisit on evidence of a third copy.
- Adapter-level WAL remedy — Phase 152, gated on 150 + 151 evidence.
