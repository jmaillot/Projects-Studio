---
phase: 165-d89-01-ci-restore-readiness
verified: 2026-12-09
scope: gap-closure plans 165-05 + 165-06 (pre-execution, revision round 2)
revision: 2
supersedes: 165-GAP-PLAN-VERIFICATION.md @ 0b130945 (3 blockers, 4 warnings, 6 info)
plans_checked: [165-05, 165-06]
verdict: issues_found
issues: { blocker: 0, warning: 1, info: 4 }
prior_issues_resolved: { blocker: 3, warning: 4 }
gate: revision
inputs:
  - .planning/phases/165-d89-01-ci-restore-readiness/165-VERIFICATION.md (gaps 1–4, 24/37)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-REGRADE.md (owner carried decisions 1–3)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-CONTEXT.md
  - .planning/phases/165-d89-01-ci-restore-readiness/deferred-items.md (new: gap-4 routing)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-RESEARCH.md (responsibility map, open questions)
  - .planning/phases/165-d89-01-ci-restore-readiness/165-PATTERNS.md
---

# 165 gap-closure plan verification — revision round 2 (165-05 + 165-06)

**Verdict: 3 blockers and 4 warnings from round 1 are resolved. One new warning remains (0
blockers, 1 warning, 4 advisories).** The plan set is executable; the single remaining warning
asserts a safety invariant in `must_haves` that the plan's own steps do not establish, and it is a
one-clause fix that changes no task shape, no dependency, and no scope.

The arc is unchanged and still correct: mechanical re-grade through the already-fixed classifier →
append-only amendment + reseal → structural retention (artifact carries the bytes its grade came
from) → one bounded re-capture with credit only when the bytes earn it. Every mechanism traces to
code that exists at HEAD or that the plan genuinely creates.

## What was measured, not assumed (re-run today)

HEAD `600692a5`, working tree clean.

| Probe | Command | Result |
|---|---|---|
| Classifier pin suite | `node --test diagnostics/driver.test.mjs` | pass, **fail 0** (fixture 8 still pins the live `{journal_mode:'wal'}` object) |
| Plan-file exports the re-grade tool needs | `grep '^export ' driver.mjs` | `legIsFull` (580), `classifyD89Capture` (612), `classifyFixtures` (914) — exactly the surface 165-05 T1 restricts itself to |
| `.planning/**/*.mjs` lint environment | `npx eslint --print-config …/driver.mjs` | `globals: null` — **the plan's restated premise is accurate** (see B1) |
| Why the config yields no globals | read `eslint.config.js` | `js.configs.recommended` has **no `files` key** (applies to every path, so `no-undef` is live under `.planning/`); the node-globals block is an explicit file list that does not include `.planning/**`; the browser block is `files: ['**/*.js']`, which does not match `.mjs` |
| Driver's own escape | `driver.mjs:32` | `import console from 'node:console'` — the precedent 165-05 T1 now copies |
| Lint caps the plan encodes | `npx eslint driver.mjs -f json` / `driver.test.mjs` | `errorCount` **7** (setTimeout ×2, clearTimeout ×2, `_v`, `_rid`, `_sha`) and **1** — identical to the plan's caps; no `console`/`JSON`/`Error` errors anywhere, so an imported-`console` module can be clean |
| Ledger accounting the plans assert | `jq` over `d89-attempts.jsonl` | `import-ci` 6, `watch-outcome` **6 ci-dispatch + 1 local**, `budget-declaration` 1, `allowlist-deviation` 1 (`…/ci.yml`); `qualification.jsonl` **absent** |
| Re-grade inputs exist | `ls evidence/raw/D89H-0N/`, `wc -c stdout.tap` | six `stdout.tap`, 374,693–374,751 bytes each; `evidence/regrade/` absent (created by T1) |
| `capture ci` refusal + slot plumbing | `driver.mjs:1398-1432` | exit **2** outside `CI`; `fs.existsSync(rawDir) → fail` (raw is never overwritten); `FROZEN_RECIPES[spec.recipe]` resolved from the spec — a `{id, recipe:'fullSuite', shape:'full-suite', venue:'ci-dispatch'}` entry is exactly the `watchSlots` entry shape (`manifest.json` confirms all six) |
| `audit capture` row selection | `driver.mjs:812-845` | iterates **only** `watch-outcome`/`hunt-outcome`; a `recapture-import` row cannot fail `--require-join --require-classified` |
| `--budget-check` accounting | `driver.mjs:2139-2156` | counts `import-ci` (not `recapture-import`) for `watchUsed`; requires exactly one `budget-declaration` — 6 ≤ 6 stays green after the re-capture |
| `audit budget --require-declaration` | `driver.mjs:1287-1330` | exactly one declaration, declared == sealed; no row-kind arithmetic that a re-capture row could perturb |
| `trusted` preload/TAP copy precedent | `driver.mjs:1513-1514` | `copyFileSync(preloadSrc, path.join(path.dirname(outPath),'events-preload.jsonl'))` in a `try/catch` — the "same discipline" 165-06 T1 cites exists |
| Ledger-kind allowlist | `driver.mjs:183-190` | none of the four `recapture-*` kinds present — T1 must add them, as it says |
| Deferral destination is real | `REQUIREMENTS.md:32-33,63-64`; `ROADMAP.md:193-199` | `QUAL-01`/`QUAL-02` exist, are mapped to **Phase 167**, and 167 SC1 (20/20 proof slots) / SC4 (trigger retirement) match the deferred items |
| Frontmatter parses | YAML load of both plans | both OK; `wave: 1`, `depends_on: []`, `requirements: [ENV-01]`; `must_haves` 5t/5a/3k and 6t/8a/3k; `prohibitions` ×3 each |
| Structural shape | element count | 5 tasks (`auto` ×4, `auto tdd` ×1); `<files>`/`<action>`/`<verify>`/`<automated>`/`<fails_when>`/`<done>` = **2/2 + 3/3** |
| `files_modified` overlap | set compare (4 vs 10) | **empty**, including prefix relations (no directory contains the other's file) |
| Suppressed-error sweep | `grep '|| echo'`, `|| true` | **zero** occurrences in either plan |
| Estimate calibration | `.planning/config.json` | `workflow.smart_zone_tokens` **unset** — token figures remain uncalibrated |

## Prior findings — resolution

| # | Prior finding | Status | Evidence in the revised plans |
|---|---|---|---|
| **B1** | 165-05 T1's prescribed module cannot pass its own `npx eslint` (bare `console` under a config that grants no globals to `.planning/**/*.mjs`) | **RESOLVED** | T1 now states the real lint environment (neither glob → "no ambient globals at all", citing `--print-config → globals: null`) and instructs `import console from 'node:console'` "(the driver's own escape at `driver.mjs:32`)", alongside `node:fs`/`node:path`/`node:crypto`/`node:url` and `import.meta`, with `process`/`setTimeout`/`require` forbidden and failure by throw (165-05:112). Re-measured: `globals: null`; driver's 7 errors are setTimeout/clearTimeout/`_`-vars, so an imported `console` leaves nothing `no-undef` — the verify's `npx eslint …regrade.mjs` is satisfiable, and `fails_when` "the new module adds an eslint error" is meaningful |
| **B2** | Slot consumption was evidenced only by a `recapture-import` row, so the retention-failure path left a burned slot re-dispatchable | **RESOLVED (predicate + marker)** | `recaptureGuardProblems` must treat the slot as CONSUMED on **any of three independent kinds** (`recapture-dispatch`, `recapture-import`, `recapture-retention-failure`), fires `already-consumed` for any row whose `runId` differs from `allowRunId` and for all of them when `allowRunId` is null, compared as `String(...)` (165-06:143, Test D at :133). The durable marker is written "immediately after `gh workflow run` returns and BEFORE any download, import or classification" (:151, :234), and an unresolved/mis-aimed run "has spent the slot and is NOT a free retry" (:234). `must_haves` truth 3 (:33) and the acceptance bullet (:164) state the three-kind predicate. **Residual substrate gap → W-R1** |
| **B3** | Two comparisons swallowed `jq` failure into a passing default (`… 2>/dev/null \|\| echo 0`) | **RESOLVED** | Every `qualification.jsonl` read is now `test ! -e "$Q" || jq -s -e '<predicate>' "$Q"` (165-06:247, both the no-import and non-full branches): true absence passes, a corrupt/unreadable ledger fails. The credited branch uses `jq -es … \| grep -qx true` with no suppression. Repo-wide sweep: **no `|| echo`, no `|| true`** in either plan. `fails_when` now states it explicitly: "`evidence/qualification.jsonl` is unreadable or corrupt while the chain needs it (a corrupt ledger is a gate failure, never a pass)" (:248) |
| **W1** | Gap-4 failed truths (25/29/30/32, PBU 26/31) appeared in no task and in no deferral | **RESOLVED** | `.planning/…/deferred-items.md` exists with a table naming each missing item, why it is capability work rather than gap closure, and an **owner routing to Phase 167 QUAL-01/QUAL-02** (seal-candidate + `qualify --stage proof` → 167 SC1/QUAL-01; PG contrast → QUAL-01 requalification; retirement writer → 167 SC4/QUAL-02), plus the explicit instruction that 167 "must not assume they are `fixed`". Both plan objectives carry the scope-boundary paragraph naming the file (165-05:62, 165-06:79) and both `<verification>` blocks assert it (165-05:213, 165-06:301). Destination IDs verified real and 167-mapped |
| **W2** | 165-06 T1 wrote `evidence/recapture/D89R-01-authorization.json` but did not list the path | **RESOLVED** | `evidence/recapture/` is now in **Task 1** `<files>` (165-06:118) and **Task 3** `<files>` (:217) |
| **W3** | The same bytes were named at three paths; a nested artifact member would be recorded as `tap-not-retained` and burn the slot on a path artefact | **RESOLVED** | One canonical path, stated once and normalised explicitly: the upload member is a **single file whose basename is `stdout.tap`** (165-06:186), and "Task 3 normalises a member found at any other path into `evidence/ci/<RUN-ID>/stdout.tap`, so a path-shape artefact is never mistaken for a retention failure" (:180, :186). T3 step 2 implements it: search the downloaded tree for `stdout.tap`, relocate + record `tap-normalised-from:`, and treat "a TAP found at an unexpected path" as "a retention SUCCESS with a noted relocation" (:236). `retention.tapPath` stamps the canonical committed path (:238), matching `must_haves.artifacts` (:44) |
| **W4** | A.4 asserted SC1 OPEN unconditionally while A.7 carried the either/or status, so one sealed digest could carry both states | **RESOLVED** | A.4 now says "Status is recorded by reference to A.7 and NOWHERE else in this section", and explicitly forbids the bare unconditional form: "Do not write a bare unconditional 'SC1 remains OPEN' in A.4: A.7 is the single place this amendment states status, so one sealed digest can never carry both states" (165-05:158). A.7 closes with the one status sentence and "make it the ONLY status sentence in the amended note … (A.4 defers to this sentence and states no status of its own)" (:164) |

## Remaining issues

### W-R1. [dependency_correctness / safety invariant] The claimed runner-side refusal is not established by the plan's own steps — the durable marker never reaches the ref the guard executes from

- Plan: **165-06**, Task 3 step (1)/(5), against `must_haves.truths[2]` (:33) and threat **T-165-31** (:279)
- Evidence: `cmdCaptureCI` runs **inside** the `d89-diagnosis` job (`capture ci` exits 2 when `!process.env.CI`, `driver.mjs:1403-1406`), and the job checks out the dispatched ref (`actions/checkout@v7`, no `ref:` override → `d89-recapture`). The only automated barrier to a *second dispatch* is therefore `recaptureGuardProblems` evaluated against `evidence/d89-attempts.jsonl` **as checked out on that ref**. The plan pushes exactly once — `git push origin main:d89-recapture` — **before** the dispatch (:234), and the `recapture-dispatch` marker is written, committed and (in the unresolved branch) committed again after that push; step (5) commits the downloaded artifact and "keep[s] the `d89-recapture` branch" (:244) but never pushes the marker commit. So the branch tip the second dispatch would check out still carries only the `recapture-authorization` row and **zero** dispatch evidence; `recaptureGuardProblems` returns `[]` and the runner launches. The two other barriers do not help on a fresh checkout: `guardSlotReservation` keys on `watch-intent` rows (none for `D89R-01`) and the raw-dir refusal (`fs.existsSync(rawDir)`) only fires in the workspace that already produced the capture. Net: the predicate is right (B2 fixed) but the substrate it reads is stale, so "a second dispatch is refused … by the runner itself" (:145) and truth 3's "so a second dispatch is refused whether the first succeeded, failed retention, or had its import refused" are not delivered by the written steps. The phase goal is unaffected — the only route to a second dispatch is an action the plan's prohibitions forbid (:51) and the local import guard refuses — which is why this is a warning and not a blocker.
- Required property: the pre-dispatch guard reads dispatch evidence for the slot that is actually present on the ref it executes from, so the "one dispatch" invariant is enforced by code on the runner and not only by the executor's instruction.
- Example fix (non-binding — any route to the property counts): have step (1) commit and push the marker to `d89-recapture` (with `[skip ci]` or another means of not firing the push-triggered jobs) before any further dispatch is possible; or record the marker on the dispatch ref pre-dispatch; or narrow truth 3 / T-165-31 to the ledger-predicate claim the plan actually delivers. Note the side effect to weigh: `d89-recapture` is a branch push, so the ordinary `build`/`e2e` jobs would run unless suppressed.

### Advisories (info)

| # | Dimension | Property | Evidence (no action required) |
|---|---|---|---|
| I-1 | dependency_correctness (3b) | Ordering between same-wave plans is declared, not implied | Both plans remain `wave: 1`, `depends_on: []`, no `coupling_justified` entry. The coupling is unchanged in kind (165-05 imports the classifier 165-06 T1 rewrites; 165-06's audits read the note 165-05 T2 rewrites; 165-05 A.7 branches on 165-06's `qualification.jsonl`). `files_modified` intersection is still **empty**. New sharpening worth knowing: 165-05 T2's clean-tree gate names `diagnostics/driver.mjs` + `diagnostics/manifest.json` (165-05:171) — precisely the two files 165-06 T1 rewrites — so the coupling is a concrete verify-level hazard under interleaved (non-worktree) execution; under per-task atomic commits or isolated worktrees it is inert |
| I-2 | task_completeness | Each task's action can satisfy its own verify as written | T3's verify requires `grep -q 'SC1' 165-RECAPTURE.md` on the **no-import** path, but step (1)'s unresolved branch says only "write `165-RECAPTURE.md` as the honest negative naming the burned slot" (:234) without naming SC1. The acceptance bullet (:256) *does* require "names SC1's status" in either outcome, so the executor has the requirement — it just isn't repeated in the step text. Self-correcting; a one-word addition would remove the retry |
| I-3 | verify_command_format_sanity | A verify comparison separates pass from fail at the moment it runs | 165-05 T2's append-only gate `cmp -s <(git show "HEAD:$N") <(head -c "$PRE" "$N")` is meaningful only **pre-commit** (GSD atomic-commit order gives that); after the amendment is committed the gate is vacuous. Pre-existing and unchanged from round 1 — recorded so no one later reads a green run of it as independent proof |
| I-4 | scope_sanity | Each plan stays within the per-plan context budget | 2 and 3 tasks (in target); 4 and 10 `files_modified` (10 = warning threshold); `estimate.tokens` 70000 / 95000 at `confidence: med`, with `workflow.smart_zone_tokens` **unset** — no calibrated budget exists, so both figures are indicative only |

**Carried forward unchanged from round 1 (still accurate, still no action):** A2 re-grade stamps
`venue: 'local'` as a constant rather than deriving it from the slot's `hunt-outcome` row; A4 the
Gap-2 `legIsFull`/fixture-8 fix predates both plans (165-05 T1 proves its effect, 165-06 T1
preserves the pin); A5 `regrade.mjs` appends to `summary.jsonl` without truncation and re-implements
the (unexported) marker-admission rule, so a partially-failed re-run trips its own `length==6` gate
and the threat line "the driver surface is imported, never re-implemented" overstates modestly
(neither affects the six committed bundles); A6 `audit contract`/`audit anchor` are already red at
HEAD on `server.js`/`package.json`/`package-lock.json`, and T1's `reseal-manifest` folds that drift
into the new baseline — the phase verifier must not read the post-reseal seal as proof the phase
touched those files.

## Requirement / gap coverage (unchanged, re-traced)

| Failed truth (165-VERIFICATION) | Attributed to | Status |
|---|---|---|
| Gap 1 — no qualifying `ci-dispatch` bundle | 165-06 T3 (one dispatch; credit only if earned; honest negative otherwise) | COVERED |
| Gap 2 — `legIsFull` rejects the live `journal_mode` object | already fixed at HEAD; 165-05 T1 proves the effect, 165-06 T1 keeps fixture 8 | COVERED (see A4) |
| Gap 3 — raw bundle/TAP not retained + artifact allowlist | 165-06 T1 (persist + re-derive + refuse) and T2 (upload the TAP, disclosed first) | COVERED |
| Gap 4 — `seal-candidate`, `qualify --stage proof`, PG contrast, retirement writer | none in scope; **deferred with named destination** (Phase 167 QUAL-01/QUAL-02) in `deferred-items.md` | DEFERRED (W1 resolved) |
| Carried decisions 1–3 (165-REGRADE) | 05 = amendment by plan; 06 = single authorized re-capture + Gap-3 driver-side fix | HONORED |

## Dimension roll-up

| # | Dimension | Result |
|---|---|---|
| 1 | Requirement coverage | `ENV-01` claimed by both plans; gaps 1–3 mapped to tasks; gap 4 deferred with a real, 167-mapped destination → **PASS** (was W1) |
| 2 | Task completeness | 5/5 tasks carry files+action+verify+done plus an `<automated>` **and** a `<fails_when>`; T1 `<files>` now names `evidence/recapture/` → **PASS** (was B1, W2; I-2 advisory) |
| 3 | Dependency correctness | cycle-free, valid refs, wave 1, `depends_on: []`, `files_modified` intersection empty → **PASS** (+ I-1 for the 3b/warn axis; W-R1 is the residual safety-invariant claim) |
| 4 | Key links | regrade↔classifier export ✓ (verified exported), amendment↔`seal-diagnosis` prepend ✓, retention↔`import-ci --recapture` ✓, authorization↔guard ✓, and the TAP now has **one** canonical path with a normalisation step → **PASS** (was W3) |
| 5 | Scope sanity | 2 and 3 tasks, no proof-plan creep, 06 at 10 files, uncalibrated estimate → **PASS** (I-4) |
| 6 | must_haves derivation | all truths behaviour-observable or mechanically grepped; truth 3's runner-side clause is the one overstatement (W-R1) → **PASS with W-R1** |
| 7 | Context / decisions | 165-REGRADE decisions 1–3 honored; A.4/A.7 now state status in exactly one place → **PASS** (was W4) |
| 7c | Architectural tier | capture/retention/guard in the diagnostics driver, artifact allowlist in the CI workflow, re-grade in diagnostics — matches the Responsibility Map → **PASS** |
| 8 | Nyquist (automated + `<fails_when>`) | 5/5 present, no TBD/N/A; every failing direction is an exit code or exact string; **no suppressed-error comparisons remain** → **PASS** (was B3) |
| 9 | Cross-plan data contracts | 05 only reads the classifier, 06 only adds to it; no shared entity transformed incompatibly; no raw-preservation conflict (05 writes only `evidence/regrade/`) → **PASS** (I-1) |
| 10 | AGENTS.md | zero new packages; push to branch ref `d89-recapture` with `main` untouched (no release-tag trigger); append-only sealed discipline enforced by a byte-prefix gate; `prettier --check` gate on ci.yml → **PASS** |
| 11 | Research resolution | `## Open Questions (RESOLVED)`, five of five → **PASS** |
| 12 | Pattern compliance | both plans anchor on existing driver/165-02 idioms and the 163/164 append-only precedent; `regrade.mjs` has no PATTERNS entry by design (new tool, driver surface cited) → **PASS** |
| — | Path resolvability | every named file exists or is created earlier in the same plan (raw TAPs 374 KB ×6 present, `evidence/regrade/` created by T1, `/tmp/opencode` pre-created, `gh`/`jq`/`prettier` present, `/tmp` probe dir writable) → **PASS** |
| — | Failing direction | each `<automated>` failure is an exit code or an exact string comparison; none relies on an unobservable state → **PASS** |

## Structured issues

```yaml
issues:
  - plan: "165-06"
    dimension: dependency_correctness
    severity: warning
    task: 3
    required_property: "the pre-dispatch guard reads dispatch evidence for the slot that is actually present on the ref it executes from, so the one-dispatch invariant is enforced by code on the runner and not only by the executor's instruction"
    description: "cmdCaptureCI runs inside the d89-diagnosis job, which checks out the dispatched ref (d89-recapture). The plan pushes only once, before the dispatch (git push origin main:d89-recapture), then writes/commits the recapture-dispatch marker after that push and never pushes it (step 5 keeps the branch without pushing the marker commit). A second `gh workflow run --ref d89-recapture` therefore checks out a tip whose ledger carries the authorization row and zero dispatch evidence, so recaptureGuardProblems returns [] and the runner launches. guardSlotReservation keys on watch-intent rows (none for D89R-01) and the raw-dir refusal only fires in the workspace that already captured. must_haves truth 3 and T-165-31 therefore overstate runner-side refusal. The phase goal and the one-import/one-credit property are unaffected, hence warning rather than blocker."
    fix_hint: "commit and push the marker to d89-recapture before any further dispatch is possible (suppressing push-triggered jobs), or record the marker on the dispatch ref pre-dispatch, or narrow truth 3 / T-165-31 to the ledger-predicate claim actually delivered"

  - plan: null
    dimension: dependency_correctness
    severity: info
    required_property: "ordering between same-wave plans is declared, not implied"
    description: "165-05 and 165-06 remain wave 1 with depends_on: [] and no coupling_justified entry; 165-05 imports the classifier 165-06 T1 rewrites, 165-06's audits read the note 165-05 T2 rewrites, and 165-05 A.7 branches on 165-06's qualification.jsonl. files_modified intersection is empty. 165-05 T2's clean-tree gate additionally names diagnostics/driver.mjs and diagnostics/manifest.json, the two files 165-06 T1 rewrites."
    fix_hint: "add a coupling_justified entry naming the pair, or move one plan to wave 2"

  - plan: "165-06"
    dimension: task_completeness
    severity: info
    task: 3
    required_property: "each task's action can satisfy its own verify as written"
    description: "T3's verify requires grep -q 'SC1' on 165-RECAPTURE.md in the no-import branch, but step (1)'s unresolved/unobserved path prescribes only an honest negative naming the burned slot. The acceptance criteria do require naming SC1's status, so the executor has the requirement; the step text is just under-specified."
    fix_hint: "add 'and names SC1 as OPEN' to step (1)'s unresolved branch"

  - plan: "165-05"
    dimension: verify_command_format_sanity
    severity: info
    task: 2
    required_property: "a verify comparison separates pass from fail at the moment it runs"
    description: "The append-only gate cmp -s <(git show HEAD:$N) <(head -c $PRE $N) is only meaningful before the amendment is committed; after commit it compares the file with itself. Pre-existing from round 1 and unchanged."
    fix_hint: "none required under GSD atomic-commit ordering; recorded so a later green run is not read as independent proof"

  - plan: null
    dimension: scope_sanity
    severity: info
    required_property: "each plan stays within the per-plan context budget"
    description: "3 tasks (in target) but 10 files_modified entries and estimate.tokens 95000 at confidence med; .planning/config.json has no workflow.smart_zone_tokens, so no calibrated budget exists and the figure is uncalibrated."
    fix_hint: "none required; treat the estimate as indicative and watch the dispatch task for context pressure"
```

## Recommendation

**0 blockers, 1 warning, 4 advisories.** All three round-1 blockers and all four round-1 warnings
are resolved with evidence, and nothing regressed: frontmatter parses, both plans stay wave 1 with
`depends_on: []`, the `files_modified` intersection is still empty, all five tasks carry a
`<fails_when>`, and no gap-4 scope crept into either plan.

One plan change is required before execution: close **W-R1** so the durable `recapture-dispatch`
marker is actually on the ref the pre-dispatch guard executes from (or narrow the `must_haves`
truth and T-165-31 to what the steps deliver). It is a one-clause addition to Task 3 step (1)/(5) —
no task shape, dependency, wave or scope change — so this loop is cheap.

---

_Verified: 2026-12-09 · plan-checker (goal-backward, pre-execution, revision round 2) · HEAD `600692a5`, working tree clean_