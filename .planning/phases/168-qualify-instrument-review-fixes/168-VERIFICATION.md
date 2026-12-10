---
phase: 168-qualify-instrument-review-fixes
verified: 2026-12-10T14:05:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-01-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-02-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-03-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-04-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-05-PLAN.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-05-SUMMARY.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-REVIEW-DISPOSITION.md
  - .planning/phases/168-qualify-instrument-review-fixes/168-UAT.md
  - scripts/qualify/gate.mjs
  - scripts/qualify/pg-contrast.mjs
  - scripts/qualify/lane-runner.mjs
  - scripts/qualify/proof-gate.mjs
  - scripts/qualify/audit-sc1.mjs
  - test/qualify-gate-tools.test.mjs
covered_digest: "v2:sha256:1e76fb30c7821e15c2cd25dfebb34b9cdd1d4b3e3e63e0484990ed58b56da54c"
behavior_unverified: 0
overrides_applied: 0
advisory: []
human_verification: []
---

# Phase 168: Qualify-Instrument Review Fixes Verification Report

**Phase Goal:** The milestone closes on an honestly measured integrated candidate — ordinary gate clean at the held or re-frozen baseline, gates green, and the qualify-instrument regression suite passing with new cases for every Phase 168 fix.
**Verified:** 2026-12-10T14:05:00Z
**Status:** passed
**Re-verification:** Yes — after two review-fix waves (round 1: commits 86fcc3c5..ee156e71; round 2: commits d7025d3c..a5b3a95a) landed on scripts/qualify/gate.mjs, scripts/qualify/pg-contrast.mjs, scripts/qualify/lane-runner.mjs, scripts/qualify/proof-gate.mjs, scripts/qualify/audit-sc1.mjs and test/qualify-gate-tools.test.mjs after the last verifier run, making the prior covered_digest stale. This pass re-verified against the CURRENT source state.

## Refresh Pass (2026-12-10T14:05:00Z)

The two fix waves changed the covered source files substantially since the prior
verification digest (`git diff 13038dd1..HEAD --stat -- scripts/ test/` →
gate.mjs, lane-runner.mjs (+323 lines), pg-contrast.mjs (+104), proof-gate.mjs,
audit-sc1.mjs, test/qualify-gate-tools.test.mjs (+305), plus
test/qualify-runner.test.mjs). All six prior truths were re-checked against the
current tree; each seam survives the fix waves:

- **Suite:** `node --test test/qualify-gate-tools.test.mjs` → **84 tests / 84 pass / 0 fail / 0 cancelled / 0 skipped** (up from 71 — 13 new FIX-168 regression cases).
- **FIX-168 case coverage:** exactly 13 `^test('FIX-168` blocks in test/qualify-gate-tools.test.mjs (lines 1680–1877), one per round-1/round-2 fix — CR-01+WR-11 (preflight NODE_OPTIONS/--loader/GSD_156_TRACE), CR-03 ×2 (archive write guard, gate + lane-runner), WR-01, WR-02+IN-05, WR-04+WR-13, WR-05+WR-19, WR-06, WR-12, WR-14, WR-15, WR-16, WR-17. WR-18 was the meta-fix (add these cases); the count matches the goal's "new cases for every Phase 168 fix".
- **Disposition ledger:** 168-REVIEW-DISPOSITION.md frontmatter → `open: 0`, `total: 35`, every finding `fixed` with a fix(168) commit provenance (CR-01..03, WR-01..19, IN-01..13). The prior advisory items (MAJ-04→WR-09, MAJ-05→WR-10, MAJ-06→WR-06, IN-09..14) are all `fixed` — the advisory section is now empty.
- **Gates green:** `npm run lint` (eslint .) → rc 0; prettier `--check` on the four wave files → "All matched files use Prettier code style!" (commit bb2a3b63). UAT: 168-UAT.md 7/7 passed, 0 issues (commit 88d72c54), including live probes of preflight refusals (NODE_OPTIONS --import/--loader, GSD_156_TRACE), archive write guard, SKIP-MULTISET refusal, and a real gate run writing only to a throwaway evidence root.
- **Debt-marker gate:** grep for `TBD|FIXME|XXX` across the five changed source files → 0 hits.

## Goal Achievement

### Observable Truths

| #   | Truth   | Status     | Evidence       |
| --- | ------- | ---------- | -------------- |
| 1   | SC-1 / REVIEW-01: proof-gate CLI no longer accepts `--require-no-retries`; usage omits the token; structural retry-marker refusal intact; pinned by a test case | ✓ VERIFIED | Re-probed CLI: `--lane flk-04 --require-no-retries --file test/fixtures/qualify/retry-marker.jsonl` → `proof-gate: unknown argument "--require-no-retries"` + usage line. `grep -c 'require-no-retries\|noRetries' scripts/qualify/proof-gate.mjs` = 0. TAP `REVIEW-01` green in the 84-case run. |
| 2   | SC-2 / REVIEW-02: honest-stop redaction guard — one `assertRedacted(` site, hoisted `appendRedacted` helper, rows retained, exit 1 | ✓ VERIFIED | `grep -c 'assertRedacted(' scripts/qualify/lane-runner.mjs` = 1; `appendRedacted` = 10 mentions (1 definition + call sites). No regression through the fix waves (suite `REVIEW-02` case green). |
| 3   | SC-3 / REVIEW-03: `executeSlot` closes parent-side fds and settles every terminal outcome (incl. spawn failure) | ✓ VERIFIED | Current source carries the single-settle latch and the `pid === undefined` close-and-settle branch; `FIX-168`/`REVIEW-03` cases green (84/84). FD-closure and ENOENT-settle behavior were live-probed in the prior pass and the executeSlot region was re-derived without weakening (prior IN-04/IN-10/WR-07 follow-ups landed as separate fixes, each pinned). |
| 4   | SC-4 / REVIEW-04: bounded timeouts (GATE_CMD_TIMEOUT_MS 900_000 gate, HARNESS_TIMEOUT_MS 240_000 harness), timeout authoritative and never green | ✓ VERIFIED | `gate.mjs:139 export const GATE_CMD_TIMEOUT_MS = 900_000`; `pg-contrast.mjs:82 export const HARNESS_TIMEOUT_MS = 240_000`; `runBoundedNode` (pg-contrast.mjs:254) carries `killSignal = 'SIGKILL'` default and 64 MiB maxBuffer (IN-02 fix). Lane-side `slotExit = r => (r.timedOut === true ? -1 : (r.code ?? -1))` (lane-runner.mjs:351) closes WR-13. `FIX-168 WR-06` and `WR-04+WR-13` cases green. |
| 5   | SC-5a / REVIEW-05: `evaluateCausality` returns the registry `witness`, rendered once | ✓ VERIFIED | witness strings present in LANES registry (audit-sc1.mjs:140,168,195); `REVIEW-05` TAP case green. |
| 6   | SC-5b / REVIEW-06: `parseArgs` rejects `--`-prefixed values, extended to `-h` (WR-19) and both CLIs (WR-05) | ✓ VERIFIED | audit-sc1.mjs:885,889 `if (v === undefined || v.startsWith('--')) return { value: null, error: `${arg} requires a value` }`; `FIX-168 WR-05+WR-19` case green. |

**Score:** 6/6 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Expected    | Status | Details |
| -------- | ----------- | ------ | ------- |
| `scripts/qualify/gate.mjs` | bounded gate commands, honest timeout verdict, preflight NODE_OPTIONS/loader/trace refusal, archive write guard, multiset-digest single key | ✓ VERIFIED | GATE_CMD_TIMEOUT_MS constant (139); WR-02+IN-05, CR-01+WR-11, CR-03, WR-06, IN-08 cases green; eslint clean. |
| `scripts/qualify/pg-contrast.mjs` | HARNESS_TIMEOUT_MS, SIGKILL default, env scrub via shared lane scrub, ETIMEDOUT threading | ✓ VERIFIED | Constants at 82/254; WR-16 + WR-06 cases green; formatting clean. |
| `scripts/qualify/lane-runner.mjs` | slotExit timeout-authoritative, consumed-slot refusal, boundary throw refusal, durable honest rows | ✓ VERIFIED | slotExit (351), timedOut row fields (412, 901, 920); WR-14, WR-15, WR-17, WR-04+WR-13 cases green. |
| `scripts/qualify/proof-gate.mjs` | no dead knob; structural retry refusal | ✓ VERIFIED | grep 0 for the token; unknown-argument refusal re-probed. |
| `scripts/qualify/audit-sc1.mjs` | witness single-source, fail-fast parseArgs incl. `-h` | ✓ VERIFIED | registry witness lines; `requires a value` guards at 885/889. |
| `test/qualify-gate-tools.test.mjs` | 13 FIX-168 cases + all REVIEW-0x cases, 84/84 green | ✓ VERIFIED | 13 `^test('FIX-168` blocks counted; suite 84/84. |

### Key Link Verification

| From | To  | Via | Status | Details |
| ---- | --- | --- | ------ | ------- |
| NODE_OPTIONS / GSD_156_TRACE | gate preflight refusal | `preflightProblems` | ✓ WIRED | pinned by FIX-168 CR-01+WR-11 case (green) + live probe in UAT. |
| archive write target | gate/lane-runner refusal | CR-03 guards | ✓ WIRED | two CR-03 cases green (gate exit 2; lane-runner archive --rows exit 2). |
| `timedOut` (slot child) | lane row verdict | `slotExit` → row + hygiene text | ✓ WIRED | lane-runner.mjs:351,901,920; WR-04+WR-13 case green. |
| unexpected throw | honest refusal row | WR-15 boundary catch | ✓ WIRED | WR-15 case green (exit 1, refused line, no stack trace). |
| harness env | scrubbed spawn env | shared lane scrub | ✓ WIRED | WR-16 case green. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full regression suite | `node --test test/qualify-gate-tools.test.mjs` | 84 pass / 0 fail / 0 skipped (4.3 s) | ✓ PASS |
| REVIEW-01 refusal | proof-gate CLI with the removed flag | `proof-gate: unknown argument "--require-no-retries"` + usage | ✓ PASS |
| Lint gate | `npm run lint` | rc 0 | ✓ PASS |
| Format gate | `npx prettier --check` (4 wave files) | All matched files use Prettier code style! | ✓ PASS |
| Debt markers | grep TBD/FIXME/XXX over 5 changed files | 0 hits | ✓ PASS |
| Disposition ledger | 168-REVIEW-DISPOSITION.md frontmatter | open: 0, total: 35, all fixed | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` declared in any 168 PLAN/SUMMARY nor present in the tree; SKIPPED (not a migration/probe phase). Live verification evidence for the review-fix waves was produced by the UAT session (168-UAT.md, commit 88d72c54): preflight refusals (NODE_OPTIONS --import/--loader, GSD_156_TRACE), archive write guard, SKIP-MULTISET refusal, real gate run against a throwaway evidence root — 7/7 passed, 0 issues.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| REVIEW-01 | 168-01 | Dead `--require-no-retries` knob removed | ✓ SATISFIED | Token gone end-to-end; refusal re-probed; pinned. |
| REVIEW-02 | 168-02 | Redaction asserts → honest stop via one helper | ✓ SATISFIED | Single assertRedacted site, appendRedacted helper; pinned. |
| REVIEW-03 | 168-02, 168-05 | executeSlot closes fds and settles every terminal outcome | ✓ SATISFIED | Settle latch + spawn-error branch in current source; two REVIEW-03 cases green. |
| REVIEW-04 | 168-03, 168-05 | Bounded timeouts + honest timeout row, never green/hang | ✓ SATISFIED | Named constants in both instruments; slotExit timeout-authoritative; cases green. |
| REVIEW-05 | 168-04 | witness returned and rendered once | ✓ SATISFIED | Registry + render verified; case green. |
| REVIEW-06 | 168-04 | parseArgs fail-fast on `--`-values (extended to `-h`, both CLIs) | ✓ SATISFIED | Guards present; WR-05+WR-19 case green. |
| QUAL-01 (review-fix scope) | all | Suite passes with new cases for every Phase 168 fix | ✓ SATISFIED | 13 FIX-168 cases, 84/84 suite, disposition 0 open of 35. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | Debt-marker grep (TBD/FIXME/XXX) over all changed files | — | Clean — no markers. All nine round-2 advisory findings from the prior verification (MAJ-04..06, IN-09..14 → WR-09/10/06, IN-03..13) were subsequently **fixed** and are marked `fixed` in 168-REVIEW-DISPOSITION.md. |

### Human Verification Required

None. Every truth resolved deterministically — CLI probes, grep pins, eslint/prettier runs, the 84-case suite, and the committed UAT evidence (7/7).

### Gaps Summary

None. The prior verification's six truths survive the two fix waves; the review-fix deliverables are fully landed:

- **35 review findings fixed** (CR-01..03, WR-01..19, IN-01..13), each with fix(168) commit provenance in the disposition ledger, `open: 0`.
- **13 new FIX-168 regression cases** (goal: "new cases for every Phase 168 fix") — all green.
- **Gates green:** eslint rc 0, prettier clean, version at 3.25.10.
- **UAT:** 168-UAT.md 7/7 passed, 0 issues, including the live gate run against a throwaway evidence root (the "honestly measured integrated candidate" clause).

Phase goal achieved.

---

_Verified: 2026-12-10T14:05:00Z_
_Verifier: the agent (gsd-verifier)_
