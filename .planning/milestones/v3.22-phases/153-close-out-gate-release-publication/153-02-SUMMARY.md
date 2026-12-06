---
phase: 153-close-out-gate-release-publication
plan: "02"
subsystem: release-qualification
tags: [wiki-byte-parity, playwright-fence, hygiene-gates, invariant-audit]
requires: [frozen candidate feefd23b from 153-01, 153-EVIDENCE.md ledger §0–§2, peeled v3.21.5 anchor f326fde1]
provides: [wiki carve-out parity proof (66 routes), 80/80 10× zero-retry browser fence, hygiene/doc-contract greens, milestone dependency/DDL/pin audit — ledger §3–§4]
affects: [153-03 publication checkpoint (local authorization input)]
tech-stack:
  added: []
  patterns: [adapted Phase 145 render gate with semantic version-exempt lock gate, literal byte-splice comparator with two-sided occurrence-count asserts, serial same-SHA gate battery]
key-files:
  created:
    - .planning/phases/153-close-out-gate-release-publication/153-02-SUMMARY.md
  modified:
    - .planning/phases/153-close-out-gate-release-publication/153-EVIDENCE.md
decisions:
  - "Wiki baseline = peeled v3.21.5 f326fde1 (last shipped pre-148 renderer / milestone anchor), not the pre-145 pin — per plan and 153-01 coordinates"
  - "Semantic lock gate (strip ONLY both root version fields) replaced 145's raw cmp — sanctioned, so locked node_modules were shared into both detached checkouts with zero installs"
  - "First compare FAIL (09:23:32Z) diagnosed as a comparator bug (crumb splice asserted but not applied), NOT a candidate delta — comparator fixed, baseline capture immutable, re-run green"
  - "STATE.md data-v 95 prose confirmed stale — directly-read candidate pins 634/96/64/86 are authoritative; no pin moved"
metrics:
  duration: ~6 min (09:22–09:28 UTC)
  completed: 2026-12-06
  tasks: 2
  commits: 2
  plan_head_before: 68ece826b0facbd86c4ce5ea395e34a1bc9d84ee
  plan_head_after: 245f3dfc
status: complete
actuals:
  tokens: 11000
  tasks: 2
  commits: 2
---

# Phase 153 Plan 02: Wiki Parity Fence + Hygiene/Invariant Gates Summary

On the frozen candidate `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, the real wiki HTTP surface proved exact Phase 148 carve-out parity (64×200 + 2×404 byte-equal after exactly 66 shell-attribute reversals + 2 audited 404 deltas, zero residual bytes), the default Playwright fence ran 80/80 at `--repeat-each=10 --retries=0 --workers=1`, and every hygiene/doc-contract gate plus the milestone dependency/DDL/pin audit came back green — no red, no hold, no ref published.

## What Was Built

**Task 153-02-01 — Wiki byte parity + browser fence (commit `5523c451`)**
- Adapted the Phase 145 embedded collector into an owned scratch script (source embedded verbatim in ledger §3e, final SHA-256 `1e61eb5d…`); semantic version-exempt lock gate (anchor↔candidate↔active tree all matched) authorized sharing existing locked `node_modules` — zero installs (T-153-SC).
- `before` capture from detached `f326fde1` worktree: 66 anonymous loopback bodies (64×200, 2×404), manifests derived per-tree and `deepEqual`, content-type/chrome/localized-404 checks on all, raw SHA-256 per route (ledger §3d).
- `compare` at detached `feefd23b` worktree: fragment provenance asserted from both Git trees; literal byte splices only; two-sided occurrence counts; **66/66 normalized bodies byte-equal, `attributeDeltas: 66`, `audited404Deltas: 2`, `mismatches: []` — PASS**.
- Fresh detached candidate checkout: `npm run build` exit 0 (09:24:06→09:24:11Z), default `npm run e2e:wiki` exit 0 — banner `mode=gate --repeat-each=10 --retries=0 --workers=1`, **80/80 passed (29.2s)**, zero ✘/skips/retries.

**Task 153-02-02 — Hygiene + invariant audit (commit `245f3dfc`)**
- Serial gates: `npm run lint` 0 · `npm run format:check` 0 · `npm run i18n:scan` all-zero · release-identity + wiki-validation-137 + oidc-docs **30/30, exit 0**.
- `git diff --check`: clean on phase-entry→candidate and on planning Markdown (independent of Prettier).
- Phase-entry→candidate non-planning diff = **exactly** the four release files, version-only outside the CHANGELOG hunk.
- Milestone anchor→candidate: 17 wave-A paths reviewed; dependency maps (all four keys) + full version-exempt lock deep-equal `f326fde1`; `server.js` hunks are wiki-404-only; zero DDL/adapter/storage paths; `test/dependencies.test.mjs`, `test/i18n-toast.test.mjs`, `test/i18n-core-features.test.mjs` byte-identical to anchor; pins observed at candidate: data-a 634 / data-v 96 / data-r 64 / verbs 86.

## Deviations from Plan

**1. [Rule 1 - Bug] Fixed comparator crumb-splice omission in the owned render gate**
- **Found during:** Task 153-02-01, first `compare` run (09:23:32Z)
- **Issue:** The adapted collector asserted the 404 crumb fragment counts but never applied the crumb byte splice, producing two false residual mismatches (EN/FR `nope-no-such-page`). The diffs showed exactly the sanctioned 148 crumb fragments — candidate bytes were correct; the comparator was incomplete.
- **Fix:** Applied the missing `split(crumbFull).join(crumbEmpty)` splice; first result preserved and diagnosed before any re-run; immutable baseline capture untouched; re-run → PASS. Recorded in ledger §3c.
- **Files modified:** owned scratch `render-gate.sh` only (no repository file)

Mechanical note: the `gsd_run` SDK is unavailable in this environment — state updates were applied by direct file edit and commits via plain git (hooks run), per the sequential-executor instruction.

No auth gates. No stubs (no product code written — the plan changes zero trackable product files). No new threat surface beyond the plan's `<threat_model>` (owned loopback fixtures, isolated detached worktrees, no new packages).

## Verification Results

| Verify | Result |
|---|---|
| `REPLAY=1 bash "$render_gate" before "$capture" && bash "$render_gate" compare "$capture"` | PASS — 66/66 routes, 64×200 + 2×404, 66 attribute + 2 audited deltas, zero residual bytes |
| `npm run build && npm run e2e:wiki` | exit 0 — banner gate flags exact, 80/80, no retries/skips |
| `npm run lint && npm run format:check && npm run i18n:scan && node --test …` | all exit 0, 30/30 contract cases |
| `git diff --check` (3 ranges) | all clean |
| Dependency-map + version-exempt lock assertion (`f326fde1` vs `feefd23b`) | "dependency maps and version-exempt lock match", exit 0 |
| `git diff --exit-code $milestone_anchor $candidate -- test/dependencies.test.mjs test/i18n-toast.test.mjs test/i18n-core-features.test.mjs` | clean |

## Handoff to 153-03

The publication checkpoint is locally authorized: ledger §0–§4 green at `feefd23bc89e2b1f714a3b557de7074cfdb407f3`. Next: `checkpoint:decision` gate="blocking-human" with the full evidence bundle (D-05/D-06), then atomic main + annotated `v3.22` push and exact-SHA CI/GHCR verification. No ref was published by this plan; nothing to reconcile remotely.

## Self-Check: PASSED

- `153-EVIDENCE.md` §3 + §4 present with verdicts, route table (66 rows × both hashes), and render-gate source.
- Commits verified: `5523c451` (§3 wiki fences), `245f3dfc` (§4 hygiene/audit) — both in `git log`; `git rev-list --count 68ece826..HEAD` = 2.
- Zero product-tree changes: `git diff --exit-code feefd23b -- . ':!.planning'` still clean after the plan.
