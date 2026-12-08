---
phase: 165
plan: 165-01
subsystem: ci-diagnostics
tags: [d89, diagnostics, evidence, seal, wal-adjacent, restore-seam]
requires: [158 sealed D89 machinery (classifier/constants), 154 PROTOCOL, 165-RESEARCH seam facts, 160-CONTRACTS D-12]
provides:
  - sealed D89 diagnostics rig (driver + preload observer + capacity sampler + manifest)
  - one real local tracer slot D89-TRACER-01 end-to-end (row chain + both preload roles + capacity bracket)
  - 7-fixture classifier pin incl. verbatim run 47635835842 bundle and the 3-predicate widened allowlist
  - audit preflight / budget / contract / anchor / controls + selftest/controls verbs
  - single budget-declaration row (6/6/18/20/6) and COVERAGE.md no-external-API declaration
affects: [165-02 (CI watch dispatches), 165-03, 165-04 (gates consume this rig)]
tech-stack:
  added: []
  patterns: [copy-and-reseal diagnostics driver, gated --import preload observer, append-only JSONL ledgers, sha256(git diff) identity seals, fixed-argv sealed recipes]
key-files:
  created:
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/d89-preload.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/capacity.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json
    - .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.test.mjs
    - .planning/phases/165-d89-01-ci-restore-readiness/COVERAGE.md
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/capacity.jsonl
    - .planning/phases/165-d89-01-ci-restore-readiness/evidence/raw/D89-TRACER-01/{stdout.tap,stderr.txt,events-preload.jsonl}
  modified: []
key-decisions:
  - "Anchor 0ecb2007 (HEAD at seal time) instead of the 158 candidate — 165 scopes a NEW seal; ancestor 40d7655a carried unchanged"
  - "Classifier widened from 1 to 3 predicates (pre_restore/run_done/run_failed) with seamSite recorded; sibling 20000 stays rejected as repaired-seam pass"
  - "Driver made import-safe (main() only on direct invocation) so driver.test.mjs imports the pure classifier surface"
  - "Tracer slot is idempotent (SKIP_ALREADY_RAN) while campaign slots stay one-shot; budget guard exempts tracers"
  - "Preflight duplicate-slot check scoped to launch reservations (intent rows) — a slot legitimately carries intent + outcome rows"
coverage:
  externalApi: none
  declaration: "No external API integration (COVERAGE.md, detected: false, 2026-12-08)"
decisions: []
metrics:
  duration: ~11 min
  tasks: 3
  completed: 2026-12-08
commits: 3
plan_head_before: 0ecb200716621ca72698dd8b6bd5cbdcc291f21b
plan_head_after: b018fd48ad530aceb579a08732d4b60d88f75c6e
status: complete
actuals:
  tokens: 27400   # 109575 chars realized diff / 4
  tasks: 3
  commits: 3
requirements-completed: [ENV-01]
---

# Phase 165 Plan 1: D89 Diagnostics Rig + Tracer Slot Summary

**One-liner:** Sealed copy-and-reseal D89 diagnostics rig (driver, gated preload observer, capacity sampler, manifest) with one real local tracer slot D89-TRACER-01 run end-to-end and a 7-fixture classifier pin — zero product bytes touched.

## What Was Built

- **driver.mjs** (`diagnostics/`): fixed-argv driver carrying the frozen 158 constants (ancestor 40d7655a, node≥24, 60000/20000 deadlines, em-dash BUNDLE_MARKER) and the verbatim `classifyD89Capture`/`legIsFull` semantics. Verbs: `reseal-manifest` (driverSha256 + 11 `sha256(git diff <anchor> -- path)` identities), `conditions` (capacity pre/post bracket), `watch` (sealed recipes, lane lock, raw retention, outcome-raw before interpretation, idempotent tracer / one-shot campaign slots), `audit capture|anchor|controls|contract|preflight|budget`, `selftest classify|preload`, `controls`.
- **d89-preload.mjs**: `--import` observer, inert unless GSD_165_TRACE + GSD_165_TRACE_JSONL + GSD_165_SHAPE are ALL set; role-tagged writer/reader rows (reaches both processes because test/helpers/server.mjs:59 merges `...process.env`); buffered 64-row flush; DatabaseSync.prepare tap records-then-rethrows, return values pass through; sha16 redaction only.
- **capacity.mjs**: pure sampler — wall, tmpdir sha16, TMPDIR, fsType (/proc/mounts longest-prefix; tmpfs here), bsize/bavail/bfree/blocks/f_files/f_ffree, nproc, loadavg, cgroup nr_throttled/throttled_usec.
- **manifest.json**: sealed at anchor 0ecb2007, budgets {6 watch, 6 hunt, 18 capture rows, 20 proof slots, 6 pg-contrast}, 6 D89W-xx ci-dispatch slots, 6 D89H-xx local hunt slots with declared load profiles, exactly one tracer D89-TRACER-01 (basis: tracer-wiring-proof).
- **driver.test.mjs**: 9 offline node:test pins (7 planned fixtures + legIsFull edge cases) including the verbatim run 47635835842 degraded bundle (ticks 1492, `db.get is not a function` both legs).
- **COVERAGE.md**: the exact no-external-API declaration, `detected: false`, 2026-12-08.

## Tracer Result (Task 1)

Real local slot **D89-TRACER-01** via the isolated-instance recipe: exit 0, named D-89 case executed and PASSED (`named=true/false`), classification `no-bundle (named-case-not-failing)` — the green shape; the row chain (watch-intent → watch-outcome-raw → watch-outcome) plus capacity pre+post and preload events containing **both role:writer and role:reader** rows all verified by the plan's jq gates.

## Verification Results (all green)

- Task 1 chain: RESEAL_OK → CONDITIONS_OK pre → watch D89-TRACER-01 → CONDITIONS_OK post → AUDIT_CAPTURE_OK (join+classified) → AUDIT_ANCHOR_OK (11 paths, drift 0) → 4/4 jq gates.
- Task 2 chain: `SELFTEST_OK classify fixtures=7`; `node --test driver.test.mjs` 9/9 pass; `SELFTEST_OK preload gateClosed=3 observerThrow=rethrown`; `CONTROLS_OK spawns=0 campaignRows=0 negatives=6`; `AUDIT_CONTROLS_OK`; `AUDIT_CONTRACT_OK timeout60000 3/0, tick40 1/2`, identity seal clean; node -e regex gate on contract output passed.
- Task 3 chain: `PREFLIGHT_OK checkpoint=verified watchSlots=6 huntSlots=6` → RESEAL_OK (final bytes, driverSha256 6ea95137…) → `AUDIT_BUDGET_OK 6/6/18/20/6` → AUDIT_CONTRACT_OK → AUDIT_ANCHOR_OK → jq budget gates → COVERAGE checks → `git status --porcelain` on all protected product paths EMPTY.

## Deviations from Plan

**1. [Rule 3 - Blocking import] driver.mjs was not import-safe**
- **Found during:** Task 2 (driver.test.mjs imports classifyD89Capture/legIsFull; main() ran at import)
- **Fix:** main() now guarded behind direct-invocation check (`pathToFileURL(process.argv[1]).href === import.meta.url`)
- **Commit:** 5ab3fb29

**2. [Rule 1 - Bug] Preflight duplicate-slot check false-positived on the tracer**
- **Found during:** Task 3 verify (ledger-duplicate-slots:D89-TRACER-01 for a legitimate intent+outcome chain)
- **Fix:** duplicate check scoped to launch-reservation kinds (watch-intent/hunt-intent/intent), matching the 158 `slot-reservation` precedent
- **Commit:** b018fd48

**3. [Rule 3 - Blocking import] `require('node:sqlite')` used inside ESM driver**
- **Found during:** Task 3 (audit preflight implementation)
- **Fix:** top-level `import { DatabaseSync } from 'node:sqlite'`
- **Commit:** b018fd48

## Scope Notes

- The budget guard (`requireBudgetDeclaration`) is wired into `watch` for all non-tracer slots; there is no `hunt` verb yet in this plan — the local hunt launcher (later plan) must reuse the same guard before spawning. Documented design, not a stub: hunt slots are declared but never launched here.
- The `package.json`/`package-lock.json` version bump and `v*` tag are intentionally NOT in this plan (sealed protected identities; sequenced after 165-04 Task 4 per the plan's release-sequencing note).

## Known Stubs

None — every verb executes real logic; the tracer slot was a real process launch with real captured output; no placeholder data flows anywhere.

## Threat Flags

None — no new product-facing surface; diagnostics-only, Node built-ins only, no network egress added (CI dispatch job arrives in 165-02).

## Self-Check: PASSED

- FOUND: all 5 diagnostics files + COVERAGE.md + 3 evidence artifacts on disk
- FOUND: commits 2bb7b0a8, 5ab3fb29, b018fd48 in git log
- commits measured: `git rev-list --count 0ecb2007..HEAD` = 3
