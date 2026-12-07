# Phase 159: Disposition Ledger & Integrated Qualification - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-07
**Phase:** 159-disposition-ledger-integrated-qualification
**Areas discussed:** Ledger format & scope, D-89 SC1 carry, Qualification run shape, Owner review & archive, Plan shape for 159, Milestone close mechanics, New-flake attestation, Keep-open routing

---

## Ledger format & scope

### Ledger file location/shape
| Option | Description | Selected |
|--------|-------------|----------|
| One file, phase dir | Single 159-LEDGER.md in the phase dir, one table per tracked item | ✓ |
| Ledger + per-phase rows | LEDGER.md plus per-item sections appended to prior phases' records | |
| Milestone-level file | .planning/milestones/v3.23-LEDGER.md | |

### Ledger items
| Option | Description | Selected |
|--------|-------------|----------|
| All 8 tracked items | FLK-03..07, UPL-01, D89-01, WAL-02 as full rows | ✓ |
| Open items detailed | Only open/exception items detailed; closed items summarized | |
| Everything incl. shipped | Also v3.21/v3.22 closed shipped fixes | |

### Evidence handling
| Option | Description | Selected |
|--------|-------------|----------|
| Link sealed records | Cite sealed records; no re-derivation (158 P8/P9 handoff) | ✓ |
| Inline quotes + links | Quote key values verbatim inline | |
| Links + hash recheck | Recompute sha256 of cited JSONL at build time | |

### Skip identities placement
| Option | Description | Selected |
|--------|-------------|----------|
| Own section, all 33 | Dedicated ledger section enumerating all 33 skips | ✓ |
| Diff-only list | Only list skips whose identity differs from baseline | |
| Defer to run record | Ledger keeps only the count | |

### Publishing surface
| Option | Description | Selected |
|--------|-------------|----------|
| Planning only | Ledger in .planning/ only; no CHANGELOG/wiki (stabilization-only) | ✓ |
| + CHANGELOG note | Short CHANGELOG entry | |
| + wiki page | EN/FR wiki stability report page | |

## D-89 SC1 carry

### SC1 handling
| Option | Description | Selected |
|--------|-------------|----------|
| Explicit exception row | D89-01 SC1 = explicitly unmet, dedicated exception row, never laundered | ✓ |
| Fresh owner decision | Route SC1 to @jmaillot again at ledger close | |
| Precedent-satisfies | Argue 150 adjudication satisfies D89-01 (contradicts 158 handoff) | |

### Carry wording
| Option | Description | Selected |
|--------|-------------|----------|
| Verbatim carry | Trigger + decision basis quoted verbatim from 158 | ✓ |
| Summarized + link | Ledger-neutral summary with links | |

### WAL watch representation
| Option | Description | Selected |
|--------|-------------|----------|
| Watch stays active | Standing watch recorded ACTIVE post-milestone, trigger verbatim | ✓ |
| Trigger-only | Monitored-by-trigger only | |
| Retire at close | Contradicts 158 handoff | |

### FLK-05 row shape
| Option | Description | Selected |
|--------|-------------|----------|
| Full fixed row | Fix SHA 67670df1 + 20/20 record + matched contrast inline (SC3 worked example) | ✓ |
| Link-only fixed row | Link 156 qualification evidence without restating values | |

### Other shipped corrections
| Option | Description | Selected |
|--------|-------------|----------|
| FLK-05 only | No other shipped corrections; SC3 vacuous elsewhere, recorded per row | ✓ |
| Include v3.21/v3.22 fixes | Re-verify older carried fixes (expands beyond 8 items) | |

## Qualification run shape

### Run venue
| Option | Description | Selected |
|--------|-------------|----------|
| Local primary | Local ordinary npm test reconciled vs baseline; CI as provenance only | ✓ |
| Local + CI required | Both required as the bar | |
| CI primary | Wait for main-push CI green | |

### Transient red handling
| Option | Description | Selected |
|--------|-------------|----------|
| Record + rerun honestly | Red = evidence, feeds standing triggers; no exit-0 claim without clean run | ✓ |
| Stop + owner first | Route to owner before any rerun | |
| One rerun allowed | Single automatic rerun, both attempts recorded | |

### Attempt cap
| Option | Description | Selected |
|--------|-------------|----------|
| Bounded budget, predeclared | 2 cycles / ~5 full-gate attempts shape, stated before first run | ✓ |
| Single attempt | First run must be clean or owner review | |
| Until clean | Violates P6 discipline | |

### Engine parity scope
| Option | Description | Selected |
|--------|-------------|----------|
| SQLite local + cite pg | SQLite locally; Postgres parity cited from 153-era evidence (zero product bytes touched) | ✓ |
| Both engines local | Full integrated proof locally | |
| CI covers parity | Cite CI matrix | |

### Gate commands
| Option | Description | Selected |
|--------|-------------|----------|
| Mirror 153 gate | npm test + lint + format check + build, exact commands recorded | ✓ |
| 153 gate + attestation | Plus full tree-identity attestation | |

### Tree identity check
| Option | Description | Selected |
|--------|-------------|----------|
| Light SHA check | HEAD SHA + clean status before/after | ✓ |
| Full attestation | 157 D-07 style anchor-equivalent attestation | |

## Owner review & archive

### Owner review shape
| Option | Description | Selected |
|--------|-------------|----------|
| Single joint checkpoint | Full ledger + qualification verdict in one checkpoint (156 D-12 precedent) | ✓ |
| Per-row checkpoints | 8 sequential checkpoints (rejected: re-batching) | |
| Async review only | No live checkpoint | |

### Deadline
| Option | Description | Selected |
|--------|-------------|----------|
| No deadline | Milestone close-out decision, wait for actual response | ✓ |
| 60s auto-close | Reuse 158 D-04 shape | |
| Session-bound pause | Generous timeout | |

### P9 archive preflight scope
| Option | Description | Selected |
|--------|-------------|----------|
| P9 preflight as scoped | Verify no-overwrite before any archive write; record result | ✓ |
| No archive needed | Skip preflight entirely | |
| Full evidence archive | Copy/hash all milestone evidence (heavy duplication) | |

### Checkpoint composition
| Option | Description | Selected |
|--------|-------------|----------|
| Both in one checkpoint | Ledger review + qualification verdict together | ✓ |
| Two sequential checkpoints | Qualification first, then ledger | |
| Conditional ordering | Qualification only if clean | |

## Plan shape for 159

| Option | Description | Selected |
|--------|-------------|----------|
| 2 plans | 159-01 ledger ingest (no runs), 159-02 gate + checkpoint + preflight | ✓ |
| 1 plan | End-to-end single plan | |
| 3 plans | Calibrate/execute/qualify style | |

## Milestone close mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| Audit + tag v3.24 | /gsd-audit-milestone on v3.23, then minor-bump tag v3.24 per repo AGENTS.md | ✓ |
| Audit + patch tag | Patch-level tag (inconsistent with tagging rule) | |
| Decide later | Leave unpinned | |

## New-flake attestation

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated section | "New flake signatures during v3.23" expected EMPTY; unmatched reds get own rows | ✓ |
| Per-row only | Folded into item rows | |

## Keep-open routing

| Option | Description | Selected |
|--------|-------------|----------|
| Ledger + existing files | Verbatim triggers in rows; deferred-items.md only if not already there; no new routing files | ✓ |
| New routing file | Fresh 159-OPEN-ITEMS.md | |
| Ledger only | Triggers solely in ledger rows | |

---

## the agent's Discretion

- Exact ledger table column order and section ordering
- Predeclared attempt-budget exact numbers within the 2-cycle/~5-attempt shape
- Evidence file naming within the phase dir
- Suite/command sequencing inside the gate
- Checkpoint presentation formatting

## Deferred Ideas

None — discussion stayed within phase scope.
