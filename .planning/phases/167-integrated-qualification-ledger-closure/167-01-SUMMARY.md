---
phase: 167
plan: 01
subsystem: lint-gate / sealed-evidence-hygiene
tags: [lint, eslint, d-09, sealed-evidence, post-seal-hygiene, qual-01]
requires:
  - eslint.config.js (globals/rule block style)
  - 162 frozen-digests.json + hunt.jsonl seal digests (d23f4eec…/fbb1ec75…/b9633d22…)
  - 165 manifest.json.driverSha256 (6c4655be…)
  - owner ratification of lint route (Q1)
provides:
  - npm run lint exit 0 on the whole tree (118 → 0)
  - 167-DECISION-Q1.md (owner route record, Route A)
  - evidence/hygiene-lint-batch.json (post-seal hygiene receipt for the 167 ledger, consumed by 167-14)
  - .planning/**/*.mjs lint coverage via declaration + rule configuration
affects:
  - 167-07 (164 selftest preload re-run on the edited instrumentation vehicle)
  - 167-10 (re-asserts repo-wide npm run lint exit 0 before the seal)
  - 167-14 (ledger post-seal-hygiene receipt transcription)
tech-stack:
  added: []
  patterns:
    - D-09 lint route: globals declaration + ^_ rule configuration + by-symbol exemption (never ignores, never rule-off)
    - Pre-edit SHA pin + seal-grep guard (166 D-02 recipe) before editing inside the attestation graph
key-files:
  created:
    - .planning/phases/167-integrated-qualification-ledger-closure/167-DECISION-Q1.md
    - .planning/phases/167-integrated-qualification-ledger-closure/evidence/hygiene-lint-batch.json
  modified:
    - eslint.config.js
    - .planning/phases/163-flk-04-restore-lock-lifecycle/diagnostics/driver.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/capture-upload.mjs
    - .planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs
key-decisions:
  - "Q1 Route A (owner, 2026-12-09): node-globals declaration for .planning/**/*.mjs + ^_ unused-vars config + three by-symbol exemptions citing seal digests — zero sealed bytes change"
requirements-completed: []
duration: 3 min
completed: 2026-12-09
commits: 3
plan_head_before: 42ca3ee95dbcd11768f9b57bc124d8f265ed48b9
plan_head_after: 22f5157835ae95a22cec788a77aef771aff46908
estimate:
  tokens: 49714
  tasks: 3
actuals:
  tokens: 52000
  tasks: 3
  commits: 3
coverage:
  - deliverable: "Owner route decision recorded (167-DECISION-Q1.md)"
    verification:
      - kind: command
        ref: "test -s 167-DECISION-Q1.md && grep -q '^Decision:' && grep -qiE '^Decision: *(A|B|C)'"
        status: pass
    human_judgment: false
  - deliverable: "Lint route landed: declaration + ^_ config + 3 symbol exemptions, no ignores/no rule-off"
    verification:
      - kind: command
        ref: "npx eslint (8 touched files) exit 0 + grep gates for ^_ / exemption patterns / absent .planning ignores"
        status: pass
    human_judgment: false
  - deliverable: "8 dead declarations removed behaviour-neutrally in 163/164 modules"
    verification:
      - kind: command
        ref: "node --check on all 10 diagnostics modules + scoped eslint green"
        status: pass
    human_judgment: false
  - deliverable: "Sealed files byte-unchanged (frozen-digests.json, pins.json, manifest.json)"
    verification:
      - kind: command
        ref: "sha256 triple match bf934c41…/44102a23…/faad086c… + git diff --exit-code"
        status: pass
    human_judgment: false
  - deliverable: "Both sealed instruments re-verified green after the batch"
    verification:
      - kind: command
        ref: "162 driver.mjs audit hunt (exit 0, slots 2/2+15/15) + 165 driver.mjs audit preflight (PREFLIGHT_OK checkpoint=verified)"
        status: pass
    human_judgment: false
  - deliverable: "Hygiene receipt ready for 167-14 ledger transcription"
    verification:
      - kind: command
        ref: "node -e HYGIENE_RECEIPT_OK (4 digest pairs, 3 exemptions, errorCount.after=0, hunt verdict present)"
        status: pass
    human_judgment: false
  - deliverable: "164 upload-preload.mjs instrumentation semantics unchanged"
    human_judgment: true
    rationale: "Only the dead let-issuedRow initializer was removed (lint-proven no-useless-assignment; safeEmit untouched); functional proof is deferred to 164 driver.mjs selftest preload re-run in 167-07 per plan design"
---

# Phase 167 Plan 01: Integrated Qualification — Lint Gate Closure Summary

**One-liner:** Whole-tree `npm run lint` taken from 118 errors to exit 0 via D-09-honoring Route A (node-globals declaration + `^_` rule config + three by-symbol exemptions for byte-sealed Phase 162 modules), with zero sealed bytes changed and both sealed instruments re-verified green.

## Accomplishments

- **Task 1 (decision):** Owner ratified **Route A** (interactive checkpoint, `gate="blocking-human"`); decision recorded verbatim with rationale and measured 118-error breakdown in `167-DECISION-Q1.md`.
- **Task 2 (tracer):** Landed the route as one guarded slice — pre-edit SHA pins for every touched file; seal-grep over 162/164/165 + milestone evidence established 162 `driver.mjs`/`capture.mjs` and 165 `driver.mjs` as sealed no-edit inputs; added `.planning/**/*.mjs` node-globals block + `^_`/`ignoreRestSiblings` `no-unused-vars` config + three-symbol exemption block (`CASE_NAME|RAW_ROOT|fileURLToPath`) with seal digests in the comment; removed the 8 real dead declarations across the four unsealed modules (behaviour-neutral); dead-store fix in `upload-preload.mjs` (`let issuedRow;` — `safeEmit` untouched). Scoped eslint green on all 8 touched files.
- **Task 3:** Re-attested both sealed instruments — 162 `audit hunt` exit 0 (slots 2/2 loaded, 15/15 isolates, every hunt row + raw artifact re-verified) and 165 `audit preflight` → `PREFLIGHT_OK checkpoint=verified watchSlots=6 huntSlots=6`. Wrote `evidence/hygiene-lint-batch.json` with pre/post digests ×4, the three sealed exemptions with kinds (hard/hard/soft), seal-grep evidence, `git diff --exit-code` clean on all three seal files, both audit verdicts, and `errorCount: {before: 118, after: 0}`.

## Verification Results

- `npm run lint` → **exit 0 on the whole tree** (118 → 0), measured after the batch.
- Scoped `npx eslint` over the 8 touched files → exit 0; no `ignores` entry covers `.planning`; `^_` and exemption patterns grep-verified in `eslint.config.js`.
- `node --check` → all 10 diagnostics modules parse clean.
- Seal triple `sha256sum` match: `bf934c41…` (frozen-digests.json), `44102a23…` (pins.json), `faad086c…` (manifest.json) + `git diff --exit-code` clean.
- Task 3 verify chain → `HYGIENE_RECEIPT_OK`.

## Deviations from Plan

**1. [Rule 1 - Bug] Fixed comment-terminator syntax error in eslint.config.js**
- **Found during:** Task 2 (first verify run)
- **Issue:** The new block's comment contained the literal text `.planning/**/diagnostics/*.mjs`; the `*/` inside `**/` terminated the block comment early, producing `SyntaxError: Unexpected identifier 'files'` when ESLint loaded the config.
- **Fix:** Rewrote the comment prose to avoid any `*/` sequence inside the comment (glob described in words).
- **Files modified:** eslint.config.js
- **Verification:** Full Task 2 verify chain re-ran green (`ESLINT_SCOPED_GREEN … SEAL_FILES_UNTOUCHED`).
- **Commit:** edd4721f (fix landed within the Task 2 commit)

**Total deviations:** 1 auto-fixed (1 bug). **Impact:** none on plan semantics — comment wording only.

## Known Stubs

None.

## Authentication Gates

None.

## Decisions Made

- Q1 **Route A** (owner, 2026-12-09): declaration + `^_` rule configuration + three named exemptions; Route B rejected to preserve "sealed evidence untouched"; Route C rejected (QUAL-01 unreachable).

## Issues Encountered

None beyond the Rule 1 deviation above.

## Next Steps

- Ready for 167-02 (next plan in Wave 1). `npm run lint` exit 0 is the standing post-batch state; 167-10 re-asserts it repo-wide before the seal, and 167-07 re-runs `164 driver.mjs selftest preload` on the edited instrumentation vehicle.
- `evidence/hygiene-lint-batch.json` is ready for transcription into the 167 ledger as the post-seal-hygiene receipt (167-14).
- QUAL-01 stays open (declared by 14 sibling plans) — this plan closed only its lint component.
## Self-Check: PASSED

- 167-DECISION-Q1.md exists with a ratified `Decision: A` line (grep-verified at Task 1).
- evidence/hygiene-lint-batch.json exists and passes the HYGIENE_RECEIPT_OK node check.
- Commits found: 90d9ad52 (decision), edd4721f (route slice), 22f51578 (receipt + re-attestation) — `git log --grep 167-01` returns all three.
- Acceptance re-run: scoped eslint green (8 files), `npm run lint` exit 0 whole tree, seal triple sha match, `git diff --exit-code` clean on seal files, `node --check` clean on 10 modules, both audits green (hunt exit 0, PREFLIGHT_OK).
- Plan-level verification: all four bullets verified above.
