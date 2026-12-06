# Phase 153: Close-Out Gate & Release Publication - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-06
**Phase:** 153-close-out-gate-release-publication
**Areas discussed:** Skip-cap reconciliation, Version & tag scheme, Publication authority, Retained-findings surface, Gate battery & handoffs

---

## Skip-cap reconciliation

| Option | Description | Selected |
|--------|-------------|----------|
| Amend criterion | Measure actual npm test skip inventory, amend ROADMAP criterion 1 to "≤32 skips + named intentional skips (WAL trace)" | ✓ |
| Hold the cap strictly | Env-gate the WAL harness out of the standard enumeration (code change) or remove it | |
| You decide | Planner decides after measuring the real enumeration | |

**User's choice:** Amend criterion
**Notes:** The 33rd skip is the Phase 151 WAL trace harness (intentional, default-off, zero suite cost); the cap predates the harness.

**Continuation:** Next area

---

## Version & tag scheme

| Option | Description | Selected |
|--------|-------------|----------|
| v3.22 minor | First tag v3.22, matching v3.18–v3.21; pkg/lock/test-pin/CHANGELOG bump to 3.22.0 (REL-01) | ✓ |
| v3.22.0 patch-style | Continue the patch counter | |
| You decide | Decide after checking tag availability and test expectations | |

**User's choice:** v3.22 minor

| Option | Description | Selected |
|--------|-------------|----------|
| Single milestone entry | Consolidated v3.22 entry replacing/consolidating the 3.21.9 wave-A entry | ✓ |
| Additive entry | Keep 3.21.9 entry, add separate close-out entry | |
| You decide | Follow Keep-a-Changelog + precedent | |

**User's choice:** Single milestone entry

| Option | Description | Selected |
|--------|-------------|----------|
| Bump before final gate | Version bump lands before the final full-suite gate; gate measures the exact versioned candidate | ✓ |
| Gate first, bump after | Gate current tree, then bump and re-run only the release-identity test | |
| You decide | Follow 147-04 precedent | |

**User's choice:** Bump before final gate

**Continuation:** More questions (×2), then next area

---

## Publication authority

| Option | Description | Selected |
|--------|-------------|----------|
| Approve → executor publishes | Executor prepares, stops at blocking-human checkpoint; on approval pushes main + tag atomically, verifies exact-SHA CI | ✓ |
| You publish, executor verifies | Owner runs git push + tag; executor verifies refs/CI/GHCR | |
| Decide at checkpoint | Plan carries both options like 147-04 | |

**User's choice:** Approve → executor publishes

| Option | Description | Selected |
|--------|-------------|----------|
| Full evidence bundle | SHA, tag name, unpushed commits, non-planning diff summary, required-green CI jobs | ✓ |
| Minimal summary | SHA + tag + diffstat only | |
| You decide | Follow 147-04 action text | |

**User's choice:** Full evidence bundle

| Option | Description | Selected |
|--------|-------------|----------|
| Hard hold on any red | Any red gate (incl. retained D-89 red) → publication holds, documented as retained | ✓ |
| Publish with documented red | Release proceeds with known-red caveat | |
| Decide at run time | After seeing gate results | |

**User's choice:** Hard hold on any red

| Option | Description | Selected |
|--------|-------------|----------|
| Both runs, exact SHA | Main-push CI run AND tag-push docker-publish run, immutable URLs | ✓ |
| Tag run only | Only the tag's docker-publish run verified | |
| You decide | Follow 147-04 CI evidence requirements | |

**User's choice:** Both runs, exact SHA

**Continuation:** More questions, then next area

---

## Retained-findings surface

| Option | Description | Selected |
|--------|-------------|----------|
| CHANGELOG + PROJECT.md | Consolidated entry names D-89 diagnosed-and-retained; PROJECT.md gets new baseline + carried items; transients stay planning-docs-only | ✓ |
| Planning docs only | No CHANGELOG mention | |
| You decide | Follow annotate-not-rewrite discipline | |

**User's choice:** CHANGELOG + PROJECT.md

| Option | Description | Selected |
|--------|-------------|----------|
| Explicit diagnose-and-retain | Wording mirrors 152-DISPOSITION §3 exactly; no euphemisms | ✓ |
| Neutral one-liner | "Known flake under investigation" | |
| You decide | Planner writes wording | |

**User's choice:** Explicit diagnose-and-retain

| Option | Description | Selected |
|--------|-------------|----------|
| Baseline + carry-forward | ROADMAP constraints update to measured baseline + amended skip rule; watch-ledger routing carries to next milestone | ✓ |
| Baseline only | Transients re-evaluated fresh | |
| You decide | Follow v3.21→v3.22 pattern | |

**User's choice:** Baseline + carry-forward

---

## Gate battery & handoffs (user-initiated follow-ups)

| Option | Description | Selected |
|--------|-------------|----------|
| Serial gates, evidence file | Full suite → wiki fences → lint/format/i18n/doc-contract → dep/DDL/pin audit → checkpoint; each recorded in 153-EVIDENCE.md | ✓ |
| Fail-fast ordering | Cheap gates first | |
| You decide | Follow 147-04 evidence structure | |

**User's choice:** Serial gates, evidence file

| Option | Description | Selected |
|--------|-------------|----------|
| Carry as named watch | Upload-isolation gap recorded as not-documented, routed to next milestone | ✓ |
| Isolate now | Spend a gate task isolating the upload 413 transient | |
| You decide | Based on gate coverage | |

**User's choice:** Carry as named watch

| Option | Description | Selected |
|--------|-------------|----------|
| Audit after publish | /gsd-audit-milestone after the release is live | ✓ |
| Audit before publish | Goal-backward audit while local | |
| No formal audit | Phase verification suffices | |

**User's choice:** Audit after publish

---

## the agent's Discretion

- Exact gate command phrasing (npm test vs node:test enumeration proof)
- 153-EVIDENCE.md section order, checkpoint presentation format, traceability-row wording
- CHANGELOG prose details (within the single-entry + explicit-retain constraints)

## Deferred Ideas

None — discussion stayed within phase scope.
