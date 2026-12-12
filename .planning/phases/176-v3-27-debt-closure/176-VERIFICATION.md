---
phase: 176-v3-27-debt-closure
verified: 2026-12-12T19:11:59Z
status: gaps_found
score: 27/31 must-haves verified
covered_files:
  - .planning/milestones/v3.27-phases/172-start-stop-timer-admission-policy-read/172-VERIFICATION.md
  - .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md
  - .planning/phases/176-v3-27-debt-closure/176-01-PLAN.md
  - .planning/phases/176-v3-27-debt-closure/176-01-SUMMARY.md
  - .planning/phases/176-v3-27-debt-closure/176-02-PLAN.md
  - .planning/phases/176-v3-27-debt-closure/176-02-SUMMARY.md
  - .planning/phases/176-v3-27-debt-closure/176-03-PLAN.md
  - .planning/phases/176-v3-27-debt-closure/176-03-SUMMARY.md
  - .planning/phases/176-v3-27-debt-closure/176-04-PLAN.md
  - .planning/phases/176-v3-27-debt-closure/176-04-SUMMARY.md
  - .planning/phases/176-v3-27-debt-closure/176-05-PLAN.md
  - .planning/phases/176-v3-27-debt-closure/176-05-SUMMARY.md
  - .planning/phases/176-v3-27-debt-closure/176-PREDICTION.md
  - .planning/phases/176-v3-27-debt-closure/176-SUITE-RECORD.md
  - .planning/v3.27-INTEGRATION-CHECK.md
  - CHANGELOG.md
  - e2e/time-timer-flows.spec.mjs
  - eslint.config.js
  - test/eslint-config.test.mjs
  - test/pass-token.test.mjs
covered_digest: "v2:sha256:4ca630adf45923d6bed8cca058a2ca7041737e8c51f4a83c6787f2964b58c3d8"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "All byte-moving work is complete before any evidence phase — the shipped tree is gate-ready so Phases 177/178 move zero bytes (phase-goal constraint)."
    status: failed
    reason: "`npx prettier --check .` (`npm run format:check`, a FIXED leg of scripts/qualify/gate.mjs) exits 1 on the shipped tree; the sole offender is `e2e/time-timer-flows.spec.mjs`, created by this phase. The four-leg gate cannot re-freeze in Phase 178 without moving bytes in a test file after the Phase 177 evidence phase — exactly the ordering the phase goal forbids. The phase's own review recorded this as CR-01, still `open` in the disposition ledger."
    artifacts:
      - path: "e2e/time-timer-flows.spec.mjs"
        issue: "Not prettier-formatted at :116-120 (projOrder assignment) and :259-269 (page.evaluate argument shape); prettier --check exit 1"
      - path: ".planning/phases/176-v3-27-debt-closure/176-REVIEW-DISPOSITION.md"
        issue: "CR-01 remains `open` (not triaged/fixed); its own instruction says it blocks the Phase 178 gate re-freeze"
    missing:
      - "Run `npx prettier --write e2e/time-timer-flows.spec.mjs`; `npx prettier --check .` must exit 0"
      - "Re-run the e2e spec after the format change and record the result; flip CR-01 to `fixed` with the fixing commit"
  - truth: "176-01 truth 6 — the `ignores` membership pin stays green on a build-output edit (and the suite's header claim 'a build-output edit can never red this suite' is true)."
    status: failed
    reason: "Case 1 subtracts a hardcoded two-element BUILD_OUTPUT allowlist from `ignores` and deepEquals the remainder against the two fixtures. Adding any third build-output directory (e.g. `coverage/`) or renaming one places that entry in `exemptions` and reds the case. Demonstrated deterministically on a temp copy: adding `'coverage/'` to a copied config makes case 1 fail (tests 4 / pass 3 / fail 1). The must-have's 'stays green on a build-output edit' clause and the file header comment at :13-16 are both false."
    artifacts:
      - path: "test/eslint-config.test.mjs"
        issue: ":13-16 states 'a build-output edit can never red this suite' (false); :40-46 hardcodes the build-output allowlist so additions/renames red the case"
    missing:
      - "Assert the property (no non-fixture entry names a source tree or *.mjs) instead of a hardcoded build-output allowlist, or reword the header and the plan truth to what the pin actually guarantees (build-output removal stays green; addition/rename reds)"
  - truth: "176-03 truth 2 — the W-4 case asserts env read, SHA-256 on BOTH sides, `timingSafeEqual`, the unset-env guard ORDERING, the bare 404, and the ABSENCE of a plain-string token compare."
    status: failed
    reason: "The case asserts presence only for the guard (`assert.match(win, /if\\s*\\(\\s*clockToken\\s*\\)/)` — no positional check, so ordering is not asserted), does not assert two SHA-256 sites (a single `createHash('sha256')` match), and the plain-compare negative is one-sided (`/=+\\s*req\\.headers\\['x-oidc-clock-token'\\]/` matches only header-on-the-right; `req.headers['x-oidc-clock-token'] !== clockToken` — header-on-the-left, the sibling restore-probe shape — passes the pin). The case passes and the suite count grows, but the must-have's assertion inventory is not met."
    artifacts:
      - path: "test/pass-token.test.mjs"
        issue: ":354-390 — guard presence not ordering; one-sided plain-compare negative; single sha256 presence"
    missing:
      - "Add ordering assertion (index of `if (clockToken)` before `timingSafeEqual`), anchor the negative on both operand orders with comparison operators (`===|!==|==|!=`), and assert two sha256 sites — or narrow the plan truth to presence"
  - truth: "176-04 truth 4 — the spec PROVES a `visibilitychange` dispatch re-derives the readout from the server epoch (resume path only)."
    status: failed
    reason: "The assertion polls `.tb-elapsed` until it is contained in two server-derived candidates, but `startTimerBar` runs `setInterval(barTick, 1000)` and `barTick` independently rewrites that exact node from the same `barStartedAt` every second. The assertion therefore passes with the `barVisibleHandler` listener deleted — it is a tautology against the tick path, not a witness of the resume path. The 172-VERIFICATION closure cites this flow as proof for the resume half of the former human item."
    artifacts:
      - path: "e2e/time-timer-flows.spec.mjs"
        issue: ":316-336 — flow 3 does not discriminate the visibilitychange handler from the 1 s interval"
      - path: ".planning/milestones/v3.27-phases/172-start-stop-timer-admission-policy-read/172-VERIFICATION.md"
        issue: "human_verification item 1 / truth row 10 claim flow 3 as executable proof of the resume path"
    missing:
      - "Desynchronise the node and dispatch + read in the same synchronous task (sentinel assertion), so the case reds when the handler is absent; or drop the 're-derives from the server epoch' claim from flow 3 and let flow 4 own readout-from-server-epoch, then re-record 172"
---

# Phase 176: v3.27 Debt Closure Verification Report

**Phase Goal:** Every acknowledged v3.27 debt item is resolved on the tree — the disposition ledger reads `open: 0`, the routeWindow slicer gaps are covered, and no timer human-flow work remains `human_needed` — with all byte-moving work completed before any evidence phase.
**Verified:** 2026-12-12T19:11:59Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

The three acknowledged debt items land on the tree and their roadmap success criteria are literally met: the 175 ledger reads `open: 0` with four `fixed` WR rows and seven `skipped` IN rows, the W-3/W-4 named cases exist and pass (19 → 21 cases), and the timer e2e spec runs 4/4 green with zero `human_needed` residuals. But the phase-goal ordering constraint fails — the shipped tree is **not gate-ready** (`format:check` exits 1 on the new e2e spec), which forces a byte move in an evidence/gate phase — and three plan-level must-have truths overstate what the new pins and tests actually assert. The phase goal is therefore not fully achieved.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| R1 | WR-01..WR-04 rows resolved with on-tree proof; ledger frontmatter `open: 0` | ✓ VERIFIED | 175 ledger: 4 `disposition: fixed` + quoted `proof:` (frontmatter + table); `open: 0`, `total: 11`; no open row; CHANGELOG:14 contains `86c7b57d` red / `da66fe9e` green 3648/3614/0/34 / three ± delta lines / 1,273; both false sentences absent |
| R2 | W-3/W-4 covered by named cases that pass, slicer contract unchanged, suite count grows, all green | ✓ VERIFIED | `node --test test/pass-token.test.mjs` → ℹ tests 21 / pass 21 / fail 0; `routeWindow` diff has 0 removed lines; PASS_ROUTES unchanged; full-suite log 3654/3620/0/34 |
| R3 | 172-02-02 executed or automated pin; zero `human_needed` residuals | ✓ VERIFIED | `npx playwright test … time-timer-flows` → 4 passed (9.3 s); `grep -rl human_needed .planning/milestones/v3.27-phases/` → 0 files; 172 record `score: 29/29`, `behavior_unverified: 0` |
| R4 | Suite passes exit 0, prediction precedes run; product bytes moved are the only product bytes moved in the milestone | ✓ VERIFIED | `/tmp/opencode/176-suite.log` footer 3654/3620/0/34 (fail 0); prediction commit `a4bdd4a8` precedes run commit `195c6384`; `git diff --stat 75f5a9da HEAD -- server.js src export mcp.js package.json` empty |
| 1 | 176-01 — standalone pin suite exists, discovered by `npm test`, green, zero deps | ✓ VERIFIED | File exists; imports only `node:` builtins + config import; `node --test` → 4/4 |
| 2 | 176-01 — pins exemption exhaustively: both fixtures in `ignores`, non-build-output set exactly the two; third fixture / `test/**` / `src/**` fails | ✓ VERIFIED | Case 1: structural `cfg[0].ignores` read + sorted deepEqual; passes 4/4 |
| 3 | 176-01 — each fixture genuinely unparseable (`vm.Script` throws) | ✓ VERIFIED | Case 2 passes; both fixtures throw `Illegal return statement` |
| 4 | 176-01 — per-file prettier-ignore status (wrapped: directive above guard; weakened: none) | ✓ VERIFIED | Case 3 passes; source inspection confirms wrapped fixture line 16 directive |
| 5 | 176-01 — three claim classes each executed by a named case; case 4 pins the comment sentences + scoped pointer | ✓ VERIFIED | Case 4 asserts the sentences, both fixture paths, the suite path, and rejects the removed falsehood |
| 6 | 176-01 — case 1 fails on added/removed/substituted exemption and **stays green on a build-output edit**; only comment bytes move; no diff line touches `ignores:` | ✗ FAILED | Adding `coverage/` to a copied config reds case 1 (temp run: 3 pass / 1 fail); test header :13-16 claims the opposite. `ignores:` diff itself is empty (that half holds) |
| 7 | 176-02 — CHANGELOG bullet states the bounded, evidence-derived truth (all six facts) | ✓ VERIFIED | CHANGELOG:14 read; `86c7b57d`, `da66fe9e`, `three ± delta lines`, `1,273`, `3648`, `D-14` all present |
| 8 | 176-02 — correction inside the existing 3.27.0 block, no new heading, no other clause changed | ✓ VERIFIED | `git diff -U0 0e6bf65f^..0e6bf65f -- CHANGELOG.md \| grep -c '^[-+]## '` → 0; one bullet line replaced |
| 9 | 176-02 — WR rows `fixed` with proof in frontmatter and table | ✓ VERIFIED | 4 frontmatter `disposition: fixed` + 4 quoted `proof:`; table cells `fixed` |
| 10 | 176-02 — IN-01..IN-07 `skipped` with a reason each | ✓ VERIFIED | 7 `disposition: skipped` + 7 proofs, each row's own finding restated |
| 11 | 176-02 — ledger `open: 0`, `total: 11`, no open row | ✓ VERIFIED | `open: 0` / `total: 11`; `grep 'disposition: open\|\| open \|'` → none |
| 12 | 176-03 — W-3 named case passes and pins the limitation as contract | ✓ VERIFIED | Case at :335 passes; asserts the route-naming throw. Weak discriminator vs deleted route (WR-04) — see warnings |
| 13 | 176-03 — W-4 asserts env read, SHA-256 both sides, `timingSafeEqual`, guard **ordering**, bare 404, **absence of plain-string compare** | ✗ FAILED | `:354-390`: guard presence only (no ordering); one sha256 match; plain-compare negative one-sided (misses header-left `!==`) |
| 14 | 176-03 — executed count 19 → 21; DEBT-02 lands 3650, phase total 3654 | ✓ VERIFIED | `ℹ tests 21`; 3648 + 2 + 4 = 3654 matches suite log |
| 15 | 176-03 — `routeWindow()` byte-identical | ✓ VERIFIED | `git diff bd07eb66..HEAD -- test/pass-token.test.mjs` has 0 removed lines; only additions |
| 16 | 176-03 — integration check records the resolution with case names + counts | ✓ VERIFIED | `## Phase 176 Resolution (DEBT-02)` at :185-188; both rows marked resolved |
| 17 | 176-04 — spec runs in the standard config green, no config/helper change | ✓ VERIFIED | `npx playwright test … time-timer-flows` → 4 passed; config/helper diff = 0 lines |
| 18 | 176-04 — bar mounted after full load on a deep link and after F5 | ✓ VERIFIED | Flow 1 passes; asserts bar visible + row STOP after load and reload |
| 19 | 176-04 — same-project tab switch keeps bar; other-project tears down; reload re-mounts; intra-workspace return does not | ✓ VERIFIED | Flow 2 passes; matches render.js:97-100 `sameProject` and `stopTimerBar` |
| 20 | 176-04 — spec **proves** a `visibilitychange` dispatch re-derives the readout from the server epoch (resume path only) | ✗ FAILED | Flow 3 (:316-336) is satisfied by the 1 s `barTick` interval; deleting `barVisibleHandler` leaves it green — tautology |
| 21 | 176-04 — tick discipline proven without a 90 s wait (mutation scope, bar identity, server-derived readout) | ✓ VERIFIED | Flow 4 passes; asserts `barSame`, in-bar mutations all characterData on `.tb-elapsed`, 2..6 cadence, readout ∈ candidates |
| 22 | 176-04 — 172-VERIFICATION closes both former human items (29/29, `behavior_unverified: 0`, items `[]`, both rows verified, limitation verbatim) | ✓ VERIFIED | Frontmatter score 29/29 + body; `behavior_unverified: 0`; `behavior_unverified_items: []`; truth rows 10/11 `✓ VERIFIED`; limitation paragraph present |
| 23 | 176-05 — prediction states baseline, per-file deltas, arithmetic, quadruple, committed before run | ✓ VERIFIED | File + commit `a4bdd4a8`; predates run; per-file 19→21 and 0→4 |
| 24 | 176-05 — suite runs once, exit 0, observed matches prediction on every axis | ✓ VERIFIED | Log footer 3654/3620/0/34, fail 0; prediction untouched after commit (`git diff a4bdd4a8..HEAD` = 0 lines) |
| 25 | 176-05 — record records prediction/observation timestamps, quadruple, verdict | ✓ VERIFIED | `176-SUITE-RECORD.md`: authoredAt 18:42:20Z < observedAt 18:52:41Z; predicted == observed table |
| 26 | 176-05 — record states no product byte moved with accurate byte-class breakdown | ✓ VERIFIED | Breakdown lists tests, eslint comment, CHANGELOG, planning records; phase diff confirms exactly that set |
| G1 | **Phase-goal constraint:** all byte-moving work is complete before any evidence phase (tree gate-ready; no byte fix remains for 177/178) | ✗ FAILED | `npx prettier --check .` exit 1 — sole offender `e2e/time-timer-flows.spec.mjs`; gate leg `formatCheck` in scripts/qualify/gate.mjs:127 is red |

**Score:** 27/31 truths verified (4 failed). Roadmap contracts R1–R4: 4/4. Plan must-haves 1–26: 23/26. Goal constraint: 0/1.

### Deferred Items

None. CR-01 is **not** deferrable to Phase 177 or 178: 177 is records-only (zero bytes by design) and 178 runs the gate once at the close — the only way to green `format:check` is to move test-file bytes, which is precisely the ladder violation the phase goal forbids.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/eslint-config.test.mjs` | 4-case pin suite | ✓ VERIFIED (with a false header claim) | 4/4 green; header :13-16 and case 1 contradict the build-output claim (gap 2) |
| `eslint.config.js` | `ignores` unchanged, truthful comment | ✓ VERIFIED | `ignores:` line byte-identical across the phase; comment rewritten |
| `CHANGELOG.md` | corrected `[3.27.0]` Phase 175 bullet | ✓ VERIFIED | Bounded evidence-derived wording, no new heading |
| `175-REVIEW-DISPOSITION.md` | `open: 0`, WR `fixed`, IN `skipped` | ✓ VERIFIED | 4 fixed / 7 skipped / 0 open / 11 proofs |
| `test/pass-token.test.mjs` | +2 named cases, slicer untouched | ✓ VERIFIED (W-4 assertions weaker than claimed) | 21/21; append-only |
| `.planning/v3.27-INTEGRATION-CHECK.md` | W-3/W-4 resolution note | ✓ VERIFIED | Section + row markers present |
| `e2e/time-timer-flows.spec.mjs` | 4-case spec, green | ✓ VERIFIED (runs) / ✗ format | 4 passed / 0 failed; `prettier --check` red |
| `172-VERIFICATION.md` | closed at 29/29, zero human items | ✓ VERIFIED | `status: passed`, score 29/29, `behavior_unverified: 0` |
| `176-PREDICTION.md` | predeclared quadruple | ✓ VERIFIED | authoredAt predates the run; unchanged after commit |
| `176-SUITE-RECORD.md` | observed quadruple + attestation | ✓ VERIFIED (one false rationale) | Numbers correct; tag-exemption sentence contradicts project AGENTS.md (warning) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `eslint.config.js` comment | `test/eslint-config.test.mjs` case 4 | normalized substring pins | WIRED | Case 4 passes |
| `test/eslint-config.test.mjs` | `eslint.config.js` default export | structural `cfg[0].ignores` read | WIRED | Case 1 imports the config |
| `CHANGELOG.md:14` | 175 receipts | facts lifted from 175-GATE/PREDICTION | WIRED | Facts match the 175 record |
| ledger WR proofs | `test/eslint-config.test.mjs` cases | case names verbatim | WIRED | 4 case names exist and pass |
| W-3 case | `server.js:14291` match-shaped route | real path passed to `routeWindow` | PARTIAL | Route exists match-shaped, but the case does not assert it (WR-04) |
| W-4 case | `server.js:8381-8389` inline gate | brace window slice | WIRED | `OIDC_TEST_CLOCK_TOKEN`, `crypto.timingSafeEqual(a, b)` present |
| e2e flows | `src/shell/render.js:97-100`, `src/main.js:437,448`, `src/components/timer-bar.js:105-111` | runtime flow | WIRED | 4/4 pass; code references correct |

### Data-Flow Trace (Level 4)

N/A — this phase moves tests and planning records; no new product data path was added (product diff vs `75f5a9da` is empty).

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| eslint exemption pin suite | `node --test test/eslint-config.test.mjs` | tests 4 / pass 4 / fail 0 | ✓ PASS |
| routeWindow W-3/W-4 pins | `node --test test/pass-token.test.mjs` | tests 21 / pass 21 / fail 0 | ✓ PASS |
| timer flows e2e | `npx playwright test --config e2e/playwright.config.mjs time-timer-flows` | 4 passed (9.3 s) | ✓ PASS |
| gate format leg | `npx prettier --check .` | exit 1, `[warn] e2e/time-timer-flows.spec.mjs` | ✗ FAIL (CR-01) |
| lint on changed files | `npx eslint e2e/time-timer-flows.spec.mjs test/eslint-config.test.mjs test/pass-token.test.mjs eslint.config.js` | exit 0 | ✓ PASS |
| build-output edit stays green | temp copy: config + `'coverage/'`, run case suite | tests 4 / pass 3 / fail 1 | ✗ FAIL (must-have 6) |
| full suite | not re-run (protocol: one full run max; footer read from shared log) | `ℹ tests 3654 / pass 3620 / fail 0 / skipped 34` | ? SKIP (log verified) |
| zero product bytes | `git diff --stat 75f5a9da HEAD -- server.js src export mcp.js package.json` | empty | ✓ PASS |

### Probe Execution

N/A — no probe declared or implied; the phase's runnable artifacts are the `node:test` and Playwright suites above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| DEBT-01 | 176-01, 176-02, 176-05 | WR-01..04 resolved on tree; CHANGELOG corrected; eslint exemption pinned; ledger `open: 0` | ✓ SATISFIED (warning: pin's build-output claim false) | 175 ledger `open: 0`; CHANGELOG:14; 4/4 pin suite |
| DEBT-02 | 176-03, 176-05 | W-3/W-4 gaps covered by named cases without changing the slicer contract | ✓ SATISFIED (warning: W-4 assertions narrower than plan truth) | 21/21 pass-token; 0 removed lines; integration check note |
| DEBT-03 | 176-04, 176-05 | 172-02-02 executable or automated pin; zero `human_needed` | ✓ SATISFIED (warning: resume-path pin non-discriminating) | 4/4 e2e; 0 `human_needed` files; 172 closed 29/29 |

No orphaned requirements: REQUIREMENTS.md maps only DEBT-01..03 to Phase 176.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `e2e/time-timer-flows.spec.mjs` | 116-120, 259-269 | Not prettier-formatted | 🛑 BLOCKER | `format:check` gate leg red; 178 cannot re-freeze without a byte move (gap 1) |
| `test/eslint-config.test.mjs` | 13-16 | False claim: "a build-output edit can never red this suite" | 🛑 BLOCKER (must-have 6) | Directly; demonstrated by adding `coverage/` |
| `test/pass-token.test.mjs` | 371-385 | Presence-only "ordering" assertion; one-sided negative compare pin | 🛑 BLOCKER (must-have 13) | W-4 pin does not catch the header-left regression |
| `e2e/time-timer-flows.spec.mjs` | 316-336 | Tautological assertion (tick path satisfies dispatch claim) | 🛑 BLOCKER (must-have 20) | Flow 3 cannot fail for the regression it names |
| `176-SUITE-RECORD.md` | 65-75 | Tagging-exemption rationale contradicts project AGENTS.md (code-bearing pushes need a tag) | ⚠️ WARNING | Record accuracy; tag deferral is legitimate per QUAL-04, the rationale is not |
| `176-REVIEW-DISPOSITION.md` | 15-30 | All 12 review findings still `open` (CR-01 + 5 WR + 6 IN) | ⚠️ WARNING | Triage incomplete; CR-01 is the blocking item |
| `CHANGELOG.md` | — | No phase-176 entry for its own test/config/record movers | ℹ️ INFO | Precedent is a patch section; not a must-have |

No `TBD`/`FIXME`/`XXX` markers in any phase-changed file.

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts (`check.decision-coverage-verify`: 20/20 honored, 0 not honored).

### Human Verification Required

None beyond the gaps above — the defects are observable on the tree (deterministic commands), not subjective runtime behavior.

### Gaps Summary

The debt-closure substance is on the tree: the 175 ledger reaches `open: 0`, the CHANGELOG over-claim is corrected to the measured two-invocation truth, the routeWindow suite grows 19 → 21, and the timer bar now has a green four-case e2e pin with zero `human_needed` residuals. But Phase 176 is the milestone's **last** byte-moving phase, and it shipped a tree whose `format:check` gate leg is red on a file it created — the same D-14 lint/format halt class the milestone exists to prevent. Because the only repair is a `prettier --write` of a test file, Phase 178 cannot re-freeze the gate without moving bytes after the evidence phase, so the phase goal's ordering clause is unmet. Three plan must-haves also overstate their pins: the eslint pin reds on build-output additions while its header claims otherwise, the W-4 case asserts presence rather than the claimed guard ordering and its plain-compare negative is one-sided, and the `visibilitychange` resume flow is satisfied by the one-second interval rather than proving the handler.

---

_Verified: 2026-12-12T19:11:59Z_
_Verifier: the agent (gsd-verifier)_
