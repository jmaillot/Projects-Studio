---
phase: 170-integrated-qualification-gate-closure
plan: 02
subsystem: release-identity
tags: [version-bump, changelog, skip-allowance, review-disposition, pre-gate]

requires:
  - phase: 170-integrated-qualification-gate-closure
    provides: WR-02 fix commit `e21f7700` (170-01 task 3) cited in the disposition row
provides:
  - Four release-identity surfaces at 3.26.0 (package.json, both lockfile fields, CHANGELOG first heading) with the pin suite green
  - `evidence/skip-allowance.txt` the 170 gate reads — byte-identical deltas to the archived 167 file, instrument-reconciled
  - Phase 169 review disposition at `open: 0` (2 fixed / 6 skipped) and the IN-06 SUMMARY annotation
affects: [170-03 (candidate pin — tree must be final), 170-04, 170-06 (tagging)]

actuals:
  tokens: 8000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Four-surface bump via `npm version --no-git-tag-version` (D-121-5) + two hand-edited surfaces (CHANGELOG heading, pin literal/message)"
    - "Allowance copy-forward with provenance header; deltas never reworded"

key-files:
  created:
    - .planning/phases/170-integrated-qualification-gate-closure/evidence/skip-allowance.txt
    - .planning/phases/170-integrated-qualification-gate-closure/170-02-SUMMARY.md
  modified:
    - package.json
    - package-lock.json
    - CHANGELOG.md
    - test/release-identity.test.mjs
    - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-REVIEW-DISPOSITION.md
    - .planning/phases/169-webhook-hardening-broken-windows-disposition/169-01-SUMMARY.md

key-decisions:
  - "Version moved only via `npm version 3.26.0 --no-git-tag-version` — lockfile never hand-edited (D-121-5)"
  - "Allowance wording UNCHANGED from the archived 167 file (byte-identical deltas, diff-verified) — no owner amendment needed, unlike 167's Q4"
  - "Dispositions use only the pinned vocabulary open|fixed|skipped|deferred; 'waived' appears nowhere as a disposition value"
  - "169-01-SUMMARY test counts corrected by bracketed annotation (annotate-not-rewrite discipline), not by editing the original cells"

duration: ~10 min
completed: 2026-12-10
status: complete
---

# Phase 170 Plan 02: Release-Identity Bump, Allowance Copy-Forward, 169 Dispositions Summary

**The pre-gate tree is final: all four release-identity surfaces read 3.26.0 with the pin suite green, the gate's skip-allowance is a byte-identical copy-forward of the archived 167 file (`ok: true`, +2/−1, digest `7b68e6aa…`), and Phase 169's eight review findings are terminally disposed at `open: 0`.**

## Performance

- **Duration:** ~10 min
- **Completed:** 2026-12-10
- **Tasks:** 3
- **Files modified:** 7 (+ this SUMMARY)

## Task Commits

1. **Task 1: four-surface release-identity bump to 3.26.0** - `a57babe4` (chore)
2. **Task 2: skip-allowance copy-forward** - `b90bdd03` (chore)
3. **Task 3: dispose the eight Phase 169 review findings** - `a5424cef` (docs)

## Accomplishments

- `npm version 3.26.0 --no-git-tag-version` wrote `package.json` + both `package-lock.json` fields; the CHANGELOG `[3.26.0]` entry and the pin literal/append-only message were hand-edited (the two surfaces `npm version` cannot reach). `IDENTITY_OK 4` — no stale `3.25.10` outside CHANGELOG history and the decision message; `node --test test/release-identity.test.mjs` → 2/2 pass; **no `v3.26*` tag exists** (tagging is 170-06).
- `evidence/skip-allowance.txt` created with a provenance header (sealed reference `d5dc5eee…`, archived reconciliation `ok: true` added 2 / removed 1, SUBSTITUTION nature) and the three delta lines **byte-identical to the archived 167 file** (verified by diff of the delta lines). Instrument probe: `ALLOWANCE_OK 34 true 2 1` (digest `7b68e6aaba29…`).
- `169-REVIEW-DISPOSITION.md` rewritten to the 168 shape (frontmatter findings array, `open: 0`, `total: 8`): **8 rows, 0 open, 2 fixed (WR-02 citing `e21f7700`, IN-06 citing the SUMMARY annotation), 6 skipped with specific reasons**. `169-01-SUMMARY.md` carries the bracketed IN-06 annotation (`12 → 13` / `9 → 10`, totals `13 + 10 = 23` and net `+2` unchanged).

## Allowance Wording Statement

The three delta lines are **UNCHANGED** from `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt` — copied byte-for-byte, provenance-headered, never reworded, renumbered or extended. The re-freeze needs **no owner amendment** (unlike 167's Q4): the archived arithmetic already fits the observed 34-name multiset, digest-identical to the sealed 167 gate row.

## Deviations from Plan

**1. [Rule 1 - Bug] Task-3 verify probe's Source-column index was off by one**
- **Found during:** Task 3 verification
- **Issue:** the plan's probe reads `l.split("|")[3]` — with the plan-mandated table shape `| Finding | Severity | Disposition | Source |`, index 3 is the **Disposition** column, so `badSrc` always flags every row and the probe can never pass
- **Fix:** ran the probe with index 4 (the actual Source column); all other checks unchanged. Probe is inline in the plan, not a committed artifact — the committed file follows the plan's specified table shape exactly.
- **Result:** `DISPOSITIONS_OK 8` + `ANNOTATION_OK` + no `waived` disposition values.

No other deviations — plan executed exactly as written otherwise.

## Verification Evidence

- `IDENTITY_OK 4` (four surfaces at 3.26.0; 3.25.10 sweep clean outside CHANGELOG + pin message)
- `node --test test/release-identity.test.mjs` → 2 tests / 2 pass / 0 fail
- Delta-line diff vs archived 167 allowance → empty (`DELTAS_BYTE_IDENTICAL`)
- `ALLOWANCE_OK 34 true 2 1` via `extractSkipNames` / `multisetDigest` / `reconcileWithAllowance` from `scripts/qualify/gate.mjs`
- `DISPOSITIONS_OK 8` + `grep -qF '12 → 13' 169-01-SUMMARY.md` → `ANNOTATION_OK`
- `npm run lint` → exit 0 · `npm run format:check` → "All matched files use Prettier code style!" · `npm run build` → "✓ built in 391ms"
- `git status --porcelain -- . ':!.planning'` → empty (0 lines) — every non-`.planning` byte the gate will measure is committed
- `git tag --list 'v3.26*'` → empty

## Known Stubs

None — no stubs, skipped tests, or unrun verifies were introduced.

## Next Phase Readiness

- Plan 170-03 may pin the candidate: HEAD `a5424cef` includes every byte edited here and the tree carries no non-`.planning` drift.
- Plan 170-06 creates the tag after every record is committed; no tag exists yet.

---
*Phase: 170-integrated-qualification-gate-closure*
*Completed: 2026-12-10*

## Self-Check: PASSED

All three commit SHAs found in `git log` (`a57babe4`, `b90bdd03`, `a5424cef`); all created/modified files exist on disk; STATE.md/ROADMAP.md untouched (orchestrator-owned).
