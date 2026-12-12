---
phase: 174-reopen-evidence-at-the-sealed-candidate
plan: 02
subsystem: evidence
tags: [flk-03, bounded-hunt, evidence, audit, qual-02, rerun]
requires: ["174-PREDECLARATION.md", "174-OWNER-AUTH.md", "174-PREFLIGHT.md"]
provides: ["evidence/hunt-rerun.jsonl (13/13 cells, clean)", "hunt-rerun manifest attestation", "SC-5 interpretation ruling (F-3)"]
affects: ["174-03 (verdict inputs)"]
tech-stack:
  added: []
  patterns: ["append-only intent/outcome ledger (fresh file per run)", "read-only mirrored audit on an unmodified validator", "manifest supersede row"]
key-files:
  created:
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt-rerun.jsonl
  modified:
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-OPEN-FINDINGS.md
  untouched:
    - .planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt.jsonl (append-only first-run history — never deleted or edited; last commit dbffec0d)
decisions:
  - "Owner ordered a clean re-run (2026-12-12) instead of an override for the first-run budget overrun"
  - "SC-5 ruling (F-3, owner 2026-12-12): 'evidence invocation' = evidence-TOOL invocation; GSD_QUALIFY_EVIDENCE_ROOT never in suite children"
  - "Aborted first driver attempt (harness quoting bug) preserved OUTSIDE the ledger, disclosed — never entered hunt-rerun.jsonl"
metrics:
  duration: "~65 min wall (two 13-cell passes: aborted attempt + clean pass)"
  completed: 2026-12-12
  tasks: 3
status: complete
commits: 3
---

# Phase 174 Plan 02: Bounded FLK-03 Hunt (Clean Re-Run) — Summary

**One-liner:** Owner-ordered clean re-run of the 13 predeclared FLK-03 cells into a fresh ledger `evidence/hunt-rerun.jsonl` — 13/13 executed once each, correct budget accounting (isolates 0→10), all exits 0, zero EADDRINUSE, validated AUDIT_HUNT_OK by the UNMODIFIED validator — superseding the first run's budget overrun.

## Results

### Slot accounting (fresh ledger, mirrors 162-DISPOSITION §2)

| Counter | Value |
|---|---|
| Attempted (intent+outcome, `evidence/hunt-rerun.jsonl`) | 13 / 13 |
| Unrun / partial / retried / watchdog-fired | 0 / 0 / 0 / 0 |
| Stop-bar hits | 0 |
| Qualifying reds (EADDRINUSE + identity trace) | 0 |
| Duplicate slots / correction rows needed | 0 / 0 |
| Budget accounting | loadedUsedBefore 0→1; isolatesUsedBefore 0→10 across I01–I11 (never 11 before the last isolate) |

### Per-cell outcomes (rerun ledger)

| Cell | Recipe | Slot | Exit | Elapsed | Watchdog | FLK-03 domain result |
|---|---|---|---|---|---|---|
| L1 | loadedFull (237 tracked test files) | loaded | 0 | 575,682 ms | no | full suite green under F-3 env ruling (fail 0) |
| L2 | loadedTargets | loaded | 0 | 19,803 ms | no | green |
| I01–I06 | isolateD826 (D-82-6 case, groups-config-api) | isolate | 0 ×6 | ~5,959 ms each | no | green ×6 (exact predeclared `--test-name-pattern` regex, array argv, no shell) |
| I07–I11 | isolateT14701 (T-147-01 case, group-mappings-api) | isolate | 0 ×5 | ~6,041 ms each | no | green ×5 (pass 1 verified in raw logs) |

### Verification results (cited)

- `node diagnostics/flk03-audit.mjs` (committed validator, UNMODIFIED — byte-identical copy sha256 `f51c052e…` run against the rerun ledger via a `/tmp/opencode` symlink mirror) → **AUDIT_HUNT_OK**, exit 0: slots loaded 2/2, isolates 11/11; no repeats, no retry markers, no dropped columns; every rawRef re-hashed OK.
- Ledger sha256: `ec5fa5dd60321e2a33e02be97238f6279a28e8e672c3dfa298e6add06a365330` (recorded in the `hunt-rerun` manifest row).
- **SC-1 proven:** predeclaration `authoredAt=2026-12-12T07:56:27Z` < first rerun intent `wall=2026-12-12T09:03:36.859Z` (timestamp comparison → SC1_OK).
- `git status --porcelain .planning/milestones/` → 0 lines (ARCHIVE_UNTOUCHED, re-checked after every commit).
- First-run ledger untouched: `git log -1 -- evidence/hunt.jsonl` → `dbffec0d` (first-run commit; no rerun commit touched it). No `--allow-archive-write` anywhere.
- Seam re-verified clean vs pin `4668091a…` before EVERY spawn (driver `git diff --quiet` gate; predeclaration §3).
- T-147-01 isolate verified against the exact predeclared regex: `node --test --test-name-pattern='^startServer boot ownership: … (T-147-01)$' test/group-mappings-api.test.mjs` → tests 1 / pass 1 / fail 0.
- `grep -c EADDRINUSE` over all rerun raw stdout/stderr logs → 0 matches anywhere (NO_EADDRINUSE_ANYWHERE).

### Stop bars

Unchanged from the predeclaration: a qualifying red would stop the hunt with no verdict and a note for 174-03 escalation. **No bar tripped** — zero EADDRINUSE signatures, budget ran to exhaustion (13/13). 174-03's verdict inputs now come from `hunt-rerun.jsonl`.

## Prior run (superseded)

The first run (same plan, ledger `evidence/hunt.jsonl`, commit `dbffec0d`) executed 13 predeclared cells but overran its budget: an L2 duplicate ("L2b", slot-shaped, argv byte-identical to L2) brought the launch count to 14 (2 loaded + 12 isolates), disclosed via two append-only `hunt-ledger-correction` rows reclassifying L2b to `hunt-diagnostic`. The verifier ruled this a Gap-1 blocker (174-VERIFICATION.md) and Gap 2 flagged SC-5's env clause as unevidenced. **Owner decision 2026-12-12: clean re-run over an override.** The first-run ledger remains append-only history — never deleted or edited — and is pointed at (superseded) by the `hunt-rerun` manifest row. Its two real instrument findings (F-1 env-scope poisoning, F-2 L2b incident) live in 174-FLK03-OPEN-FINDINGS.md and remain valid history; F-3 (the SC-5 interpretation ruling) now settles Gap 2.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Aborted first driver attempt (executor harness bug) — preserved outside the ledger, hunt restarted clean**
- **Found during:** Task B, attempt 1. The throwaway driver (`/tmp/opencode/phase174-rerun-driver.mjs`, never committed) passed argv as a single shell-joined string; bash word-split the T-147-01 name pattern on `;`/spaces → I07–I11 exited 127 in ~50 ms (`owned: command not found`), and I01–I06 ran with a word-split pattern (not provably the exact predeclared regex).
- **Fix:** the 26-row attempt-1 ledger and its 13 raw dirs were moved OUT of the phase evidence dir to `/tmp/opencode/phase174-aborted-attempt-1/` (preserved, disclosed — nothing was deleted or edited); the driver was corrected to array argv with `shell:false` (deterministic, no quoting); the hunt restarted from scratch. Attempt 2 is the clean 13/13 pass recorded above. No interrupted-or-failed cell entered the authoritative ledger; no replacement slots were launched.
- **Files modified:** none in the repo (driver lives in /tmp/opencode).
- **Commit:** n/a (pre-ledger; disclosed here and in the `hunt-rerun` manifest row's `driverArtifacts` field).

**2. [Rule 2 - Missing critical] L1 env-scope remediation (F-3 ruling) applied by construction**
- **Found during:** Task B. Per the owner's SC-5 ruling recorded in Task A, the driver deletes `GSD_QUALIFY_EVIDENCE_ROOT` from every suite child env (it is set on evidence-tool invocations only).
- **Result:** L1 exited 0 with `fail 0` — the first run's 2 env-induced failures are gone, confirming F-1's diagnosis end-to-end.
- **Commit:** e4e54078 (ledger evidence).

## Findings for Plan 174-03 (escalation branch input)

1. **No qualifying red in either run.** Zero EADDRINUSE signatures across 26 recorded cells (13 first-run + 13 rerun). The rerun ledger is the authoritative verdict input; the negative path stands.
2. **F-3 settles the SC-5 ambiguity:** the ruling plus the rerun's L1 exit-0/fail-0 closes Gap 2 mechanically.
3. **Gap 1 is closed by construction:** the rerun ledger has exactly 13 slots, no corrections, and an unmodified validator's AUDIT_HUNT_OK — launch purity is now proven, not corrected-after-the-fact.

## Next Phase Readiness

- **174-03 verdict inputs now come from `evidence/hunt-rerun.jsonl`** (sha256 `ec5fa5dd…`), NOT the first-run ledger. The `hunt-rerun` manifest row records the supersession with both pointers.
- 174-03 should cite: rerun ledger (13/13, all green, 0 EADDRINUSE), the F-3 ruling (OPEN-FINDINGS), and keep the first-run ledger as prior-campaign history (separate sampling, never blended — predeclaration §3).
- The D89-01 record and the existing `terminal bounded negative` disposition (174-03) are unaffected by the rerun; if 174-03's disposition is re-issued, its ledger pointer must move to `hunt-rerun.jsonl`.

## Known Stubs

None. All 13 cells ran once; all rows carry the full 162 field-name set (validator-enforced); all raw artifacts hashed and re-verified.

## Self-Check: PASSED

- FOUND: `evidence/hunt-rerun.jsonl` (26 lines = 13 intents + 13 outcomes)
- FOUND: `hunt-rerun` manifest row (tail of 174-EVIDENCE-MANIFEST.jsonl)
- FOUND: commits 196ace19 (Task A), e4e54078 (Task B), and the SUMMARY commit (Task C)
- FOUND: AUDIT_HUNT_OK exit 0 from the UNMODIFIED validator
- FOUND: archive untouched after every commit (`git status --porcelain .planning/milestones/` → 0 lines)
- FOUND: first-run ledger untouched (last commit dbffec0d)
