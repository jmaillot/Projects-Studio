# Phase 175: Integrated Gate Re-Freeze & Release — Research

**Researched:** 2026-12-12
**Domain:** Integrated qualification gate re-freeze, evidence byte-identity proof, git tag + GHCR publish (release mechanics)
**Confidence:** HIGH (the phase reproduces a fully archived v3.26 precedent whose every command, path and file shape is readable in this repo; the two figures that matter — the predicted quadruple and the sealed-tree digest — were measured this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Gate run conditions**
- **D-01:** Single undisturbed run — the gate executes once with no other sessions or worktrees active during the run; the run duration is recorded, matching the v3.26 precedent (single undisturbed run, duration logged). — **Reversibility:** reversible — a re-run is cheap; only the record text changes.
- **D-02:** Candidate SHA snapshotted pre-run — HEAD is captured before the gate starts and the record can prove which commit the run measured; nothing is merged or committed mid-run.
- **D-03:** Seal then tag — the gate row and every record (MILESTONES.md close entry, STATE.md refresh, version bump) are written before the release tag is created; the tagged commit is exactly the measured candidate. — **Reversibility:** one-way — once the tag is pushed, moving or reusing it is forbidden by the tagging rule; the seal must be complete first.

**Skip reconciliation record**
- **D-04:** MILESTONES.md primary — the full reconciliation (observed counts, digest, per-skip attribution) lives in the `.planning/MILESTONES.md` v3.27 close entry; `.planning/STATE.md` carries a one-line gate row pointing at it.
- **D-05:** Verify frozen allowance — reconciliation means verifying the observed multiset matches the frozen +2/−1 allowance (skip digest `7b68e6aa…`). Counts are expected unchanged → no allowance re-wording this phase.
- **D-06:** Stop on any delta — if the observed skip multiset differs from the frozen reference, the phase halts for per-file attribution and fresh allowance text; skips are never silently renumbered or reworded. (Matches ROADMAP SC2: every count change paired with a text change.)

**Byte-identity proof**
- **D-07:** Proven once, pre-tag — file count + aggregate digest recorded in the MILESTONES.md v3.27 close entry, with pre/post `cmp` silent over `.planning/milestones/`. No post-publish re-run.
- **D-08:** Same digest method as the v3.26 close (find | sort | hash over the sealed tree) — consistency with prior evidence outweighs method improvements.

**Release mechanics**
- **D-09:** Version bump in the seal commit — the `package.json` version bump (patch/minor matching the tag) lands in the same commit as the gate row, STATE.md update, and close entry; the tag then points at that single commit. — **Reversibility:** one-way — the tag freezes this commit; a wrong bump would need a new tag, not a rewrite.
- **D-10:** Tag `v3.27` — minor bump per the milestone; patch-free tag scheme per the existing tag list.
- **D-11:** Publish conclusion as follow-up commit — after the tag push, the `gh run list` docker-publish conclusion is recorded verbatim into the MILESTONES.md v3.27 close entry as a follow-up commit, completing the record (v3.26 pattern).

**Prediction construction**
- **D-12:** Baseline + counted new cases — the predicted quadruple is computed by hand before the run: baseline 3576/3542/0/34 plus the exact case counts of every test file added this milestone (172 timer suite, 172/173 route pins), counted from the diff vs the v3.26 close. Not a pre-scan of collected totals.
- **D-13:** Stop and attribute — if the observed quadruple differs from the prediction, the seal stops and every case delta is attributed per file before any re-run; the same stop-on-delta discipline as the skip multiset (ROADMAP SC1).

**Failure handling**
- **D-14:** Halt, no partial seal — if the gate, lint, `format:check`, or build exits non-zero on the candidate, the seal halts entirely: no partial record, no tag. The failure is diagnosed as its own work.
- **D-15:** Publish failure = record and stop — if docker-publish fails after the tag is pushed, the failure is recorded verbatim and work stops; no retag, no force-push, no tag deletion (tag reuse/moves are forbidden by the tagging rule).

**D-06 attestation edge**
- **D-16:** New flake signature → record, claim not-empty, stop — if a new flake signature appears at the final candidate, it is recorded verbatim in the MILESTONES.md entry, D-06 is claimed NOT-EMPTY (no attestation), and the seal stops for diagnose-first treatment like any other delta.

**STATE.md baseline refresh**
- **D-17:** Refresh in seal commit — the carried baseline line in `.planning/STATE.md` (currently citing the v3.26 close digest `7b68e6aa…` and 3576/3542/0/34) is updated in the seal commit to cite the v3.27 freeze: candidate SHA, observed quadruple, and skip digest. Future milestones then carry the v3.27 numbers.
- **D-18:** REQUIREMENTS.md not touched now — the house-standard paragraph in `.planning/REQUIREMENTS.md` still cites the 3576 baseline; this phase adds only a one-line reminder in the MILESTONES.md close entry that the next milestone's house standard must cite the v3.27 numbers. Editing REQUIREMENTS.md is not phase scope.

### the agent's Discretion

No specific requirements — open to standard approaches. The discussion consistently chose "reproduce the v3.26 close pattern exactly" over any new method.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

## Project Constraints (from AGENTS.md)

`./AGENTS.md` exists and is authoritative. Its directives that bind this phase:

| Directive | Source | How this research complies |
|-----------|--------|---------------------------|
| **Release tagging is mandatory for code-bearing pushes.** "code-bearing pushes to `main` require a release tag; `.planning`-only pushes are exempt — any change outside `.planning/` (docs/, AGENTS.md itself, config) is code-bearing for tagging purposes." This is what triggers `docker-publish`. | `AGENTS.md` §Release tagging, rule 1 | The phase pushes 135 commits including phase 172's product code → a tag is mandatory. The seal commit and the publish-conclusion commit are `.planning`-only → exempt (v3.26 recorded the same reading, `170-06-SUMMARY.md` deviation 3). |
| **One new tag per session with code-bearing commits; next version from `git tag --list 'v*' --sort=-v:refname \| head -1`; fix→patch bump, feature/update→minor bump; never reuse or move a tag (go to the next free number).** | rules 2 | Latest tag is `v3.26.3`; this is a new feature/update milestone → minor bump. Never `-f`, never delete, never retag. |
| **Tag the commit that was pushed, annotated, with a one-line summary; push the tag; confirm the publish with `gh run list` and report a failure rather than retagging.** | rules 3–5 | Release mechanics in Pattern 4 + Pitfall 11; the publish conclusion is recorded verbatim (D-11/D-15). |
| **Keep `package.json` `version` in sync with the new tag**, in the same change or a follow-up commit before tagging. | rule 4 | Pitfall 2's five-surface bump; SC5's "version in sync with the tag". Note the tension: rule 4 says "package.json" while `test/release-identity.test.mjs` requires four surfaces + the test literal to agree — the larger requirement wins. |
| **Verification commands must be cited with their result** ("Toute commande de vérification exécutée doit être citée avec son résultat"). | global `AGENTS.md` §Critères de fin | Every measurement in this document is quoted with its output (Measured Facts, Sources). The phase's records must do the same — no unquoted "green". |
| **DoD:** a task is done only if build/tests/lint pass, or the failure is documented with its cause; update the project documentation at every phase end. | global `AGENTS.md` §Critères de fin | The gate row *is* the build/tests/lint proof; D-14/D-15 forbid a partial record on failure. Documentation update = the MILESTONES/STATE/ROADMAP close. |
| **Ambiguity that blocks (architecture choice, data-loss risk, scope beyond the request) → ask, don't decide.** | global `AGENTS.md` §Escalade | Two such ambiguities are raised as Open Questions (tag shape Q1, sealed-tree scope Q2) rather than silently resolved. |
| **MCP-first:** `context7` for library docs; `searxng` (not generic websearch) for web research; `browse` for post-render DOM checks. | global `AGENTS.md` §Outils MCP | `docker/metadata-action`'s semver behaviour was fetched through Context7 (the sole library claim in this document). No rendered UI is touched, so `browse` is not applicable. |
| **Do not fix out-of-scope code opportunistically — note it and move on.** | global `AGENTS.md` §Conditions d'arrêt | The gate instrument is used as-is; any defect found in it is reported, not repaired, during a seal phase. |

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QUAL-01 | The integrated qualification gate re-freezes ONCE at the milestone's final candidate — observed quadruple recorded beside prediction, skip multiset digest reconciled, sealed evidence byte-identical, D-06 attestation claimed only if supported | The gate instrument (`scripts/qualify/gate.mjs`) already implements every clause: four fixed commands (§`GATE_COMMANDS`), the prediction-vs-observation material is the emitted gate row, skip reconciliation against the sealed 33-name reference + allowance, D-06 computed and refused when non-empty. The phase supplies the invocation, the freeze-in-time ordering (bump → gate → seal → tag), the byte-identity listing pair, and the release. Predicted quadruple measured this session: **3648 / 3614 / 0 / 34**; sealed-tree target measured: **1,273 files / `1bfb3fbc…`** — unchanged from the v3.26 close. |
</phase_requirements>

## Summary

Phase 175 is a **ceremony phase with one irreversible step**. It moves no product bytes; it runs one already-existing instrument once, records what it measured beside a prediction written before the run, proves a git-tracked evidence tree did not change, bumps the release identity, tags, pushes, and records the publish conclusion. The entire shape is archived and readable: `.planning/milestones/v3.26-phases/170-integrated-qualification-gate-closure/` contains six plans, a gate receipt (`170-GATE.md`), the allowance file, the pre/post sealed-tree listings, a decision record, a release record (`170-RELEASE.md`), and a *deviation log* that already resolved the two ordering conflicts this phase will hit again. The correct research stance is therefore not "design a gate" but "reproduce 170 exactly, on the v3.27 numbers, and do not re-litigate the two conflicts 170 already lost."

Three findings dominate planning:

1. **The predicted quadruple is already known, three ways.** Phase 173 measured **3648 / 3614 / 0 / 34, exit 0** twice (173-03 and 173-04) and recorded it in `PROJECT.md`; Phase 174 proved byte-neutrality of `server.js`, `src/`, `export/`, `mcp.js`, `test/` and `package.json` against its candidate pin; the D-12 hand arithmetic gives the same answer (3576 + 63 from four new test files [9+23+24+7] + 9 from pass-token 10→19 = 3648); and a full-suite rehearsal this session **observed that footer verbatim** (576,282 ms, exit 0). D-13's stop-on-delta stays armed, but the prediction is measured, not hoped. The same rehearsal, run through the instrument's own functions, reproduced the frozen skip digest `7b68e6aa…` with `ok: true` (+2/−1).

2. **D-09 as literally worded is impossible, and 170 already recorded why.** The version bump cannot land *in the same commit as the gate row*: `test/release-identity.test.mjs:36` hard-asserts the exact version literal and cross-checks `package-lock.json` (both fields) and `CHANGELOG.md`'s first heading, so a bump introduced after the gate would make the gate's own `npm test` stale *and* would put a non-`.planning` byte between the measured candidate and the tagged commit — failing the v3.26 release check that `git diff --stat <candidate> <tag^{commit}> -- . ':!.planning'` be empty. The v3.26 milestone resolved this by bumping **before** the gate (`a57babe4 chore(170-02): four-surface release-identity bump to 3.26.0`) and tagging a `.planning`-only descendant. Phase 175 must state this resolution explicitly rather than discover it mid-seal.

3. **Two working-tree facts will fail the release checks if unhandled.** Local `main` is **135 commits ahead of `origin/main`** (nothing pushed since the v3.26 era), so the release must push `main` *and* the tag; and `.claude/` is an **untracked non-`.planning` path** at repo root, which alone makes `git status --porcelain -- . ':!.planning'` non-empty. Both must be cleaned inside the measured candidate, not after the gate.

**Primary recommendation:** Six steps in this order — (0) hygiene + four-surface version bump to `3.27.0` in one code-bearing commit, (1) capture HEAD, (2) one gate run through `scripts/qualify/gate.mjs --run` with every write target passed explicitly, (3) seal commit (MILESTONES v3.27 entry + STATE refresh + ROADMAP close, `.planning` only) containing the byte-identity proof, (4) pre-tag checks then `git push origin main`, annotated tag, `git push origin <tag>`, (5) poll `gh` and record the `docker-publish` conclusion verbatim in a follow-up `.planning` commit.

## Measured Facts (this session — the phase's whole quantitative surface)

Every number QUAL-01 must record was measured or re-derived here; the plan can assert them as expected values and treat any difference as a stop condition.

| Fact | Value | How measured |
|------|-------|--------------|
| Full-suite quadruple at HEAD | **3648 tests / 3614 pass / 0 fail / 34 skipped**, `cancelled 0`, `todo 0`, **exit 0** | `npm test` rehearsal on the untouched tree (`/tmp/opencode/full-suite-rehearsal.txt`), footer `ℹ tests 3648 … ℹ skipped 34` |
| Suite duration | **576,282 ms** (~9.6 min), suites 18 | same footer (`duration_ms`); v3.26's gate measured 561,402 ms |
| Skip multiset | **34 names**, digest **`7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`** | `extractSkipNames` + `multisetDigest` from `gate.mjs` over the rehearsal stdout |
| Allowance reconciliation | **`ok: true`, added 2, removed 1, zero problems** | `reconcileWithAllowance` with the frozen 33-name reference + the v3.26 allowance text |
| Sealed evidence tree | **1,273 files**, listing aggregate **`1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`** | `find … sha256sum \| LC_ALL=C sort` over `.planning/milestones/v3.24-phases/167-…/evidence` — identical to the v3.26 close |
| Product bytes since 172 | **zero** | `git diff --stat 4668091a HEAD -- . ':!.planning'` → empty |
| Per-file case counts (new files) | admission-policy **9**, time-timer **23**, time-timer-client **24**, token-gate-pins **7**; pass-token **10→19** | `node --test` per file at HEAD |
| Unpushed branch state | `origin/main` = `92dbbda3`, **135 commits ahead**, 0 behind | `git rev-list --left-right --count origin/main...HEAD` |
| Working-tree dirt | `M .planning/ROADMAP.md` (174 bookkeeping) + `?? .claude/` | `git status --porcelain` |
| Preflight | clean (`[]`) | `preflightProblems(process.env)` |
| Latest tag | `v3.26.3` | `git tag --list 'v*' --sort=-v:refname \| head -1` |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Gate execution + row emission (the observed quadruple) | Tooling (`scripts/qualify/gate.mjs`) | — | The instrument owns command selection, footer parsing, skip extraction, D-06 computation and refuse-on-anything semantics. A hand-rolled `npm test` + grep is not the gate and cannot emit a row. |
| Prediction construction | Planning artifact (`175-*`) | — | Must exist *before* the run and must be arithmetic from the diff vs v3.26, never a pre-scan of collected totals (D-12). |
| Skip reconciliation | Tooling (`reconcileWithAllowance`) | Sealed reference file (archived v3.24 phase 160) | The reference is read-only from the archive; the allowance is a phase-local copy-forward. |
| Byte-identity proof | Shell/git listing (`sha256sum` + `LC_ALL=C sort` + `cmp`) | Evidence files in the phase dir | D-08 freezes the method; it is a listing digest, not a tree hash. |
| Release identity (version surfaces) | Repo manifests (`package.json`, `package-lock.json`) + `CHANGELOG.md` + `test/release-identity.test.mjs` | — | Five locations must move in lockstep; the test literal is the enforcement. |
| Milestone record | `.planning/MILESTONES.md` (v3.27 close entry) | `.planning/STATE.md` one-line row | D-04 makes MILESTONES the single primary record. |
| Tag + push + publish | Git CLI | GitHub Actions (`docker-publish`, tag-triggered) | AGENTS.md §Release tagging owns the sequence; the image build is CI's, not local. |
| Publish conclusion | `gh` CLI, recorded verbatim | `.planning/MILESTONES.md` follow-up commit | D-11 + D-15: record exactly what `gh` said, no paraphrase, no retag. |

## Standard Stack

**This phase installs nothing.** Every tool it needs already exists in the repo or on the machine; zero dependency edits, zero lockfile churn, zero new scripts.

### Core

| Tool | Version (verified this session) | Purpose | Why this one |
|------|-------------------------------|---------|--------------|
| `scripts/qualify/gate.mjs` | in-repo (`scripts/qualify/gate.mjs`) | The gate instrument: four fixed commands, footer parse, skip multiset + digest, allowance reconciliation, D-06 attestation, gate row + receipt | It *is* the milestone's gate — hand-running `npm test` + `npm run lint` produces no row and cannot be cited as SC1/SC3 evidence `[VERIFIED: scripts/qualify/gate.mjs:125-130, :594-728]` |
| `node:test` runner (`npm test`) | Node **v24.21.0**, `--test-concurrency=2 --test-timeout=120000` | The suite the gate measures | Baseline + delta arithmetic works in its footer contract (`tests/pass/fail/skipped/suites/cancelled/todo`) `[VERIFIED: package.json:21]` |
| `git` | repo CLI | Candidate capture, listing digests, tag, push, ancestor proofs | AGENTS.md §Release tagging prescribes the exact tag/push sequence |
| `gh` | authenticated as `jmaillot` (keyring), ssh protocol `[VERIFIED: gh auth status]` | The `docker-publish` conclusion, verbatim | D-11/D-15 require `gh`-printed figures only |
| `sha256sum` + `LC_ALL=C sort` + `cmp` | coreutils | The D-07/D-08 byte-identity proof | D-08 freezes this exact method for comparability with the v3.26 aggregate |

### Supporting

| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| `npm run lint` (`eslint .`) / `npm run format:check` (`prettier --check .`) / `npm run build` | in-repo, eslint ^10.15.0 / prettier ^3.10.1 / vite ^8.3.8 `[VERIFIED: package.json:31-39]` | The three hygiene legs the gate runs beside `npm test` | Never run them scoped — the gate's `npm run lint` is the whole lint gate (a file-scoped eslint is not a pass) |
| `npm version <x.y.z> --no-git-tag-version` | npm bundled | Writes `package.json` **and both** lockfile version fields atomically (the D-121-5 split-brain mechanic) | The only sanctioned bump path |
| `node --input-type=module -e 'import {…} from "./scripts/qualify/gate.mjs"'` | Node 24 | Reading the gate row, judging it, and computing digests with the instrument's own functions | Every judge probe should import the instrument rather than re-implement it |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `scripts/qualify/gate.mjs --run` | `npm test && npm run lint && …` by hand | **Rejected** — no row, no digest, no D-06 claim; the milestone would ship an unevidenced gate |
| `sha256sum` listing digest on the sealed tree | `git tree`-style single hash, `tar \| sha256`, directory Merkle | **Rejected by D-08** — a new method has no predecessor to compare to; the 1,273-file / `1bfb3fbc…` aggregate is the comparison |
| Current running-timer suite case counts | A pre-run `npm test` scan for the total | **Rejected by D-12** — the prediction must be arithmetic (baseline + per-file deltas) stated before the run |

**Installation:** none.

**Version verification (executed this session):**
```
$ node --version                              → v24.21.0
$ gh auth status                              → Logged in to github.com account jmaillot (keyring)
$ git tag --list 'v*' --sort=-v:refname | head -1   → v3.26.3
$ git rev-parse origin/main                   → 92dbbda3832126abfd5da2c039ba8ff628dc63d1
$ git rev-list --left-right --count origin/main...HEAD → 0   135
```

## Package Legitimacy Audit

**Not applicable — this phase installs no packages.** No `npm install`, no new dependency, no lockfile change (the version bump touches only the lockfile's `version` fields, not `packages`). The gate's own instruction is "Zero installs: node: built-ins only" `[VERIFIED: scripts/qualify/gate.mjs:31-33]`.

## Architecture Patterns

### System Architecture Diagram

```
                        ┌──────────────────────────────────────────────┐
   pre-work (bytes!)    │ (0) working-tree hygiene  +  4-surface bump  │  code-bearing commit
                        │     .gitignore .claude/       3.26.3→3.27.0  │  (MUST be inside the
                        │     commit 174 bookkeeping    + CHANGELOG    │   measured candidate)
                        └───────────────────┬──────────────────────────┘
                                            │
                                  HEAD = candidate SHA (D-02)
                                            │
                        ┌───────────────────▼──────────────────────────┐
   gate run (once)      │ (1) node scripts/qualify/gate.mjs --run      │
                        │       --allowance <phase>/evidence/skip-…txt │
                        │       --candidate $HEAD --out …              │
                        │       --manifest …/175-EVIDENCE-MANIFEST.jsonl│
                        │       --receipt  …/175-GATE.md               │
                        │                                              │
                        │  child 1: npm run lint        ─┐             │
                        │  child 2: npm run format:check ├─ exit 0?    │
                        │  child 3: npm run build       ─┤  or HALT    │
                        │  child 4: npm test            ─┘  (D-14)     │
                        │            │                                 │
                        │            ├─ footer → quadruple             │
                        │            ├─ '# SKIP' lines → multiset      │
                        │            │     └─ digest vs 7b68e6aa…      │
                        │            │        + allowance +2/−1        │
                        │            │        └─ mismatch ⇒ REFUSE (D-06)│
                        │            └─ ✖ marks/fail/cancel → D-06     │
                        │                  └─ non-empty ⇒ REFUSE (D-16)│
                        │                                              │
                        │  ⇒ gate row appended (candidateSha, quadruple,│
                        │     digest, allowance, refrozen, d06Attestation│
                        │     rawDigests×8, allGreen) + 175-GATE.md     │
                        └───────────────────┬──────────────────────────┘
                                            │
                        ┌───────────────────▼──────────────────────────┐
   seal (.planning)     │ (2) MILESTONES.md v3.27 close entry          │
                        │       prediction | observation | per-file Δ  │
                        │       skip reconciliation + digest           │
                        │       byte-identity: 1,273 files / 1bfb3fbc… │
                        │       D-06 EMPTY                             │
                        │ (3) STATE.md baseline line → v3.27 freeze    │
                        │ (4) ROADMAP Phase 175 Complete + progress row │
                        │  ⇒ pre/post sealed-tree listings compared with│
                        │     `cmp` (silent) — D-07                     │
                        └───────────────────┬──────────────────────────┘
                                            │
                        ┌───────────────────▼──────────────────────────┐
   release (one-way)    │ (5) pre-tag checks: status clean (non-.planning)│
                        │     diff(candidate→HEAD, non-.planning) empty │
                        │     merge-base --is-ancestor OK              │
                        │     package.json@HEAD == 3.27.0              │
                        │ (6) git push origin main   (135 commits)     │
                        │ (7) git tag -a v3.27.0 -m … ; git push origin │
                        └───────────────────┬──────────────────────────┘
                                            │
                        ┌───────────────────▼──────────────────────────┐
                        │ GitHub Actions: tag push → CI → docker-build │
                        │                → docker-publish (GHCR)       │
                        └───────────────────┬──────────────────────────┘
                                            │  gh run list / gh run view
                        ┌───────────────────▼──────────────────────────┐
   record               │ (8) conclusion verbatim → MILESTONES entry   │
                        │     follow-up .planning commit, pushed       │
                        └──────────────────────────────────────────────┘
```

Trace the primary use case: candidate bytes → gate instrument → gate row → seal records → tag → CI publish → recorded conclusion. Every arrow after step (4) is either `.planning`-only or a git/GitHub operation; no product byte moves after step (0).

### Recommended Project Structure

```
.planning/phases/175-integrated-gate-re-freeze-release/
├── 175-CONTEXT.md                     # exists (discuss output)
├── 175-RESEARCH.md                    # this file
├── 175-0N-PLAN.md / -SUMMARY.md       # per plan
├── 175-PREDICTION.md                  # D-12 prediction, authored BEFORE the run
├── 175-GATE.md                        # the instrument's receipt (--receipt)
├── 175-RELEASE.md                     # tag object, push outputs, gh verdict (v3.26 170-RELEASE shape)
└── evidence/
    ├── 175-EVIDENCE-MANIFEST.jsonl    # gate row (+ any auxiliary rows)
    ├── skip-allowance.txt             # copy-forward of the frozen +2/−1 allowance
    ├── gate-raw/<candidateSha>/       # 8 raw files: {lint,formatCheck,build,test}-{stdout,stderr}
    ├── sealed-evidence.sha256         # pre-run listing (1,273 lines)
    └── sealed-evidence.post.sha256    # post-run listing (must cmp-silent)
```

### Pattern 1: Prediction-before-run, observation-beside-it

**What:** The prediction is a written artifact created before the gate starts, and the close entry prints prediction and observation as two labelled columns plus a per-file delta table. Phase 173 already demonstrated the exact table shape (`173-04-SUMMARY.md`: "Predicted full-suite quadruple … stated BEFORE the full-suite run" / "Observed full-suite quadruple … `predicted == observed`: yes (every axis)").

**When to use:** Always, for this phase. It is SC1's literal requirement and the only defence against post-hoc rationalisation.

**Example (measured inputs, this session):**
```
baseline (v3.26 close, d7421c67)          3576 / 3542 / 0 / 34
+ test/admission-policy.test.mjs   (new)      9 /    9 / 0 / 0     [VERIFIED: node --test]
+ test/time-timer.test.mjs         (new)     23 /   23 / 0 / 0     [VERIFIED: node --test]
+ test/time-timer-client.test.mjs  (new)     24 /   24 / 0 / 0     [VERIFIED: node --test]
+ test/token-gate-pins.test.mjs    (new)      7 /    7 / 0 / 0     [VERIFIED: node --test]
+ test/pass-token.test.mjs   (10 → 19, PIN-01)      +9            [VERIFIED: 170-01-PLAN.md:93 asserted 10; today 19]
  test/i18n-core-features.test.mjs      assertion edits, 0 case delta
  test/notif-hydration.test.mjs         assertion edits, 0 case delta
  test/release-identity.test.mjs        version literal only, 0 case delta
-------------------------------------------------------------
predicted                                 3648 / 3614 / 0 / 34
```
Cross-check: Phase 173 measured `3648 / 3614 / 0 / 34` twice and `PROJECT.md:22` records it; Phase 174 proved `server.js src export mcp.js test/ package.json` byte-identical to `4668091a` `[VERIFIED: git diff --stat 4668091a HEAD -- . ':!.planning'` → empty]`. A full-suite rehearsal this session then **observed exactly that footer** — `ℹ tests 3648 / pass 3614 / fail 0 / skipped 34`, exit 0 — so the prediction is no longer a forecast: three derivations agree. What remains for the phase is to state it *before* the gate and let the instrument attest it.

### Pattern 2: The gate invocation — every write target explicit

**What:** `gate.mjs` resolves its write root to the *archived* phase-168 directory by default, so a default-shaped run is refused (archive guard) or, worse, silently writes into preserved evidence. The v3.26 invocation passed `--out`, `--manifest` and `--receipt` explicitly and passed **no** `GSD_QUALIFY_EVIDENCE_ROOT` and **no** `--allow-archive-write`.

**When to use:** The single gate invocation. Either pass all three targets explicitly (170's choice) or set `GSD_QUALIFY_EVIDENCE_ROOT=.planning/phases/175-integrated-gate-re-freeze-release` (STATE.md's standing instruction); never both silently disagree, never `--allow-archive-write`.

**Example:**
```bash
P=.planning/phases/175-integrated-gate-re-freeze-release
CAND=$(git rev-parse HEAD)
node scripts/qualify/gate.mjs --run \
  --allowance "$P/evidence/skip-allowance.txt" \
  --candidate "$CAND" \
  --out       "$P/evidence/gate-raw/$CAND" \
  --manifest  "$P/evidence/175-EVIDENCE-MANIFEST.jsonl" \
  --receipt   "$P/175-GATE.md"
```

### Pattern 3: Byte-identity by listing pair, not by tree hash

**What:** Enumerate every file under the sealed tree with `sha256sum`, sort with `LC_ALL=C`, write the listing, then repeat after the run and `cmp` the two. The aggregate is `sha256sum` of the *listing file*, which makes "a file added and another removed" detectable — a single tree hash of names+bytes would hide ordering swaps only if unsorted.

**When to use:** Once, pre-tag (D-07). No post-publish re-run.

**Example (measured this session — the v3.26 target is unchanged):**
```bash
E=.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence
find "$E" -type f -print0 | xargs -0 sha256sum | LC_ALL=C sort -k2 > "$P/evidence/sealed-evidence.sha256"
wc -l < "$P/evidence/sealed-evidence.sha256"                 # → 1273
sha256sum "$P/evidence/sealed-evidence.sha256" | cut -d' ' -f1
# → 1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18
# ... gate run ...
cmp "$P/evidence/sealed-evidence.sha256" "$P/evidence/sealed-evidence.post.sha256"   # silent
```
Both figures were re-measured this session and match the v3.26 close exactly — that equality is itself the strongest possible statement that the archive was never perturbed.

### Pattern 4: checks → push → tag → poll → record

**What:** The v3.26 release sequence (`170-RELEASE.md` is the template, verbatim): four pre-tag checks, then `git push origin main`, annotated tag on the *current* HEAD, `git push origin <tag>`, then `gh run list` / `gh run view --json status,conclusion` / `gh run view --json jobs`, then the verdict written into the record and a second `.planning` commit for the follow-up.

**When to use:** Steps (5)–(8). No `git tag -f`, no deletion, no force-push, no lightweight tag.

### Anti-Patterns to Avoid

- **Bumping `package.json` after the gate.** Breaks `test/release-identity.test.mjs` inside the measured run and puts a non-`.planning` byte between candidate and tag. 170 already chose the pre-gate bump.
- **Running `npm test` "to see the numbers" before the prediction.** D-12 forbids a pre-scan; 173's discipline was prediction → run → observation.
- **Re-wording the allowance because a count changed.** D-06/SC2: every count change must be *paired with* a text change, and an unnamed delta is a refusal. Expected state this phase: **no change at all** (`ok: true`, +2/−1, digest identical).
- **`--allow-archive-write` "just this once".** It exists only to be refused; the archive is the read-only source of truth.
- **Tagging a commit whose non-`.planning` tree differs from the measured candidate.** SC5 says "created on the measured candidate"; the operational test is the empty `git diff --stat <candidate> <tag^{commit}> -- . ':!.planning'`.
- **Recording a paraphrased CI verdict.** D-11/D-15: verbatim `gh` output, including a failure if that is what happened.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Running the four gate commands and proving exit codes | A bespoke `npm test && lint && …` shell chain | `scripts/qualify/gate.mjs --run` | The instrument owns the 900 s bound per child, timeout-as-red rows, hygiene table, raw digests and the row schema. A shell chain cannot emit a row. |
| Skip-multiset extraction + digest | `grep '# SKIP' \| sort \| sha256sum` typed by hand | `extractSkipNames` / `multisetText` / `multisetDigest` exported by `gate.mjs` | The sealed method has exact prefix/suffix stripping rules (`^﹣ `, ` \([0-9.]+ms\) # SKIP$`) and a C-collation sort; a hand-rolled grep drifts by one character and produces a different digest `[VERIFIED: scripts/qualify/gate.mjs:247-270]` |
| Allowance reconciliation | A diff of two name lists | `reconcileWithAllowance({referenceNames, observedNames, allowanceText})` | Multiplicity, sign rules, verbatim-name coverage, `±sum == |delta|`; the grammar also refuses zero-delta padding lines |
| D-06 attestation | "looks green to me" | `d06AttestationFor({footer, testStdout})` | EMPTY only when footer fail=0, cancelled=0 **and** zero `✖` marks in the captured stdout — the exact clause the phase must not soften `[VERIFIED: scripts/qualify/gate.mjs:362-373]` |
| Version bump across manifests | `sed -i` on `package.json` | `npm version 3.27.0 --no-git-tag-version` | Writes the root and `packages[""]` lockfile fields together (the split-brain class the release-identity test exists to catch) |
| The publish conclusion | Summarising the CI page | `gh run view <id> --json status,conclusion` and `--json jobs`, copied verbatim | D-11/D-15; the v3.26 record shows the exact command triple |
| Sealed-tree digest | `git ls-tree`, `tar`, Merkle | `find … sha256sum \| LC_ALL=C sort` | D-08 freezes the method so the aggregate is comparable with `1bfb3fbc…` |

**Key insight:** every clause of QUAL-01 already has an implementation in this repo. The phase's engineering surface is *sequencing and evidence discipline*, not code. The only new bytes are `.planning` prose plus four version literals.

## Runtime State Inventory (release-state only)

> Not a rename/refactor phase, but it mutates out-of-git state, so the same discipline applies.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — no database, no workspace doc, no sealed evidence is written | None. Verify with `git status --porcelain .planning/milestones/` → empty (both before and after). |
| Live service config | **GHCR package `ghcr.io/jmaillot/projects-studio`** — the `latest` (and, for a 3-component tag, `3.27.0`/`3.27`) image tags are overwritten by the publish | Record the conclusion verbatim; never retag to "fix" a publish (`D-15`). Old image digests remain addressable by digest, not by tag. |
| OS-registered state | None. The two extra git worktrees at `/home/jmaillot/.local/share/opencode/worktree/355207/{docs/update,feat/export}` are detached-HEAD checkouts, not services — but D-01 says **no other sessions or worktrees active during the run** | Pre-run check: `git worktree list` shows only the main checkout, or confirm no process is running in those trees; also confirm no listener on `:35055` (the FLK-03 port) before the run |
| Secrets / env vars | `gh` keyring auth (already active); no `DB_URL`, `POSTGRES_TEST_URL`, `MINIO_*`, `VSFTPD_*`, `SAMBATEST_*`, `GSD_*_TRACE`, no loader `NODE_OPTIONS` — the gate preflight refuses the run if any is set | Run `preflightProblems(process.env)` and require `[]` before invoking; verified clean this session |
| Build artifacts / installed packages | `dist/` is gitignored and rebuilt by the gate's `npm run build`; no installed package carries the version | None. Do **not** `npm install` to "refresh" anything. |
| Git refs | **Local `main` is 135 commits ahead of `origin/main`** (`origin/main` = `92dbbda3`, nothing pushed since the v3.26 era); tags `v3.26`, `v3.26.0`–`v3.26.3` exist locally | Push `main` before the tag (v3.26 checks→push→tag ordering); the tag alone does not substitute for the branch push |
| Working-tree hygiene | **`.claude/` is untracked at repo root** (agent worker artifacts); `.gitignore` has `.gsd/` but no `.claude/` entry | Add `.claude/` to `.gitignore` (or delete the artifacts) **inside the measured candidate** — otherwise `git status --porcelain -- . ':!.planning'` is non-empty and release check #1 fails |

## Common Pitfalls

### Pitfall 1: D-09 read literally (version bump "in the seal commit") — impossible, and it fails SC5
**What goes wrong:** The bump lands after the gate, so (a) the measured candidate's `npm test` ran against the *old* version literal, and (b) the tagged commit's non-`.planning` tree differs from the measured candidate — `git diff --stat <candidate> <tag^{commit}> -- . ':!.planning'` is non-empty, which is precisely the check `170-RELEASE.md` recorded as passing.
**Why it happens:** `test/release-identity.test.mjs:36` asserts `pkg.version === '3.26.3'` and cross-checks `package-lock.json:3`, `package-lock.json:9` and `CHANGELOG.md:8`'s first heading. A post-gate bump makes the gate's own run stale by definition.
**How to avoid:** Bump **before** the gate in its own code-bearing commit (the v3.26 `a57babe4 chore(170-02): four-surface release-identity bump to 3.26.0` precedent); keep the seal commit `.planning`-only; tag a `.planning`-only descendant of the measured candidate. State this explicitly in the plan as the reading of D-03/D-09 that SC5 requires.
**Warning signs:** any plan task that edits `package.json` after the gate row exists.

### Pitfall 2: Only four surfaces bumped, or a stale reason string
**What goes wrong:** `npm test` goes red mid-gate on `release-identity` (a "one-line bump" that omits the lockfile `packages[""]` field or the CHANGELOG heading), or the append-only reason string in the assertion message is left without the new milestone's clause — the *healed* v3.26.3 defect.
**Why it happens:** the version lives in five places: `package.json:3`, `package-lock.json:3`, `package-lock.json:9` (both written by `npm version … --no-git-tag-version`), `CHANGELOG.md:8` first heading, and `test/release-identity.test.mjs:36` (plus the append-only reason string at `:37`).
**How to avoid:** Bump with `npm version 3.27.0 --no-git-tag-version`; write the CHANGELOG entry with the exact heading shape `## [3.27.0] — <date> — <title>`; update the test literal **and** append the milestone clause to the reason string in the established append-only style; then run `node --test test/release-identity.test.mjs` before the gate.
**Warning signs:** `release-identity` 2/2 red; or `format:check` red — `CHANGELOG.md` sits at repo root, is **not** covered by `.prettierignore` (which excludes `.planning`, `docs`, `README.md`, not the changelog), and currently passes `npx prettier --check CHANGELOG.md` clean, so a hand-written entry must be prettier-clean too `[VERIFIED: npx prettier --check CHANGELOG.md → "All matched files use Prettier code style!"]`.

### Pitfall 3: Untracked `.claude/` makes release check #1 fail
**What goes wrong:** `git status --porcelain -- . ':!.planning'` prints `?? .claude/`, so the pre-tag "non-planning working tree clean" check that 170 recorded as empty cannot be satisfied — and it is a *non-planning* path, so it also means the working tree is not the measured candidate.
**Why it happens:** GSD agent tooling writes `.claude/worktrees/*.worker.{json,log}` at repo root; `.gitignore` carries `.gsd/` but not `.claude/`.
**How to avoid:** Add `.claude/` to `.gitignore` in the pre-gate commit (mirrors the `.gsd/` "machine-local runtime state" comment already there) or delete the artifacts. Verify with `git status --porcelain -- . ':!.planning'` → empty.
**Warning signs:** the check is skipped "because it's only agent junk", then quoted as empty in the record — a false claim in a released artifact.

### Pitfall 4: 135 unpushed commits — tagging alone does not publish what main is missing
**What goes wrong:** `git push origin <tag>` pushes the tag (and the objects it needs) but the release record's `git push origin main` line is omitted; `origin/main` stays at `92dbbda3`, i.e. the branch on GitHub never receives phases 172–175.
**Why it happens:** the milestone was executed offline across 172–174; the last pushed run is from the 172 era (`gh run list` latest push = 2026-12-11).
**How to avoid:** Follow 170's ordering exactly: **checks → `git push origin main` → create the annotated tag → `git push origin <tag>`**. Expect the main push to trigger a second CI run (v3.26 saw two runs for one release: 48624323440 main, 48624323322 tag).
**Warning signs:** a release record with a tag push line and no main push line; `git rev-list --left-right --count origin/main...HEAD` non-zero after the release.

### Pitfall 5: `v3.27` is not valid semver — the version image tags are silently skipped
**What goes wrong:** `docker/metadata-action`'s `type=semver` steps log `<vraw> is not a valid semver` and **skip** the generated tags, so the publish succeeds while pushing only `latest` — no `3.27`/`3.27.0` image tag. `[CITED: github.com/docker/metadata-action README (via Context7) — "type=semver … requires a valid semver Git tag"; non-throwing warning table: "type=semver with a tag value that is not a valid SemVer → tag skipped"]`
**Why it happens:** SemVer requires `MAJOR.MINOR.PATCH`; a two-component tag such as `v3.26` takes that path. `v3.26` did trigger a publish run (48635453554, `success`) — the job's conclusion is green either way — but `v3.26.0` is the tag the milestone record cites and the one whose image tags (`3.26.0`, `3.26`, `latest`) are documented.
**How to avoid:** Tag **`v3.27.0`** — valid semver, matches `package.json` `3.27.0` exactly (SC5's "version in sync with the tag"), matches the v3.26.0 precedent, and produces `3.27.0` + `3.27` + `latest`. This contradicts D-10's literal `v3.27`; resolve it explicitly in the plan (see Open Questions Q1).
**Warning signs:** workflow log line `is not a valid semver. More info: https://semver.org` on the metadata step; `docker-publish` green with only a `latest` tag.

### Pitfall 6: A default-shaped gate invocation writes into (or is refused by) the archive
**What goes wrong:** `WRITE_ROOT` defaults to the *archived* phase-168 dir, the manifest name defaults to `167-EVIDENCE-MANIFEST.jsonl`, the receipt to `167-GATE.md`, and `--candidate` defaults to `candidateSha` read from the archived `167-SEAL.json`. A run without explicit flags either refuses (archive guard, exit 2) or silently appends to the wrong phase.
**Why it happens:** CR-02/CR-03 separated read roots from write roots; both resolve under `.planning/milestones/v3.24-phases/` because `.planning/phases/168-…` no longer exists.
**How to avoid:** Pass `--candidate $(git rev-parse HEAD)`, `--out`, `--manifest`, `--receipt` explicitly (170's route) and/or set `GSD_QUALIFY_EVIDENCE_ROOT=.planning/phases/175-integrated-gate-re-freeze-release` (STATE.md's standing instruction). Never pass `--allow-archive-write`. `[VERIFIED: scripts/qualify/gate.mjs:87-120, :628-648]`
**Warning signs:** refusal text mentioning `.planning/milestones/`; a `167-GATE.md` written inside the phase dir.

### Pitfall 7: One flake consumes the one run and halts the seal
**What goes wrong:** Any `✖` mark, `fail>0` or `cancelled>0` makes `d06AttestationFor` return NOT EMPTY; the instrument **refuses to emit a row** and exits 1. Under D-14/D-16 the seal halts with no partial record and no tag — the single undisturbed run is spent.
**Why it happens:** FLK-03 is the standing `EADDRINUSE :35055` terminal negative; other sessions, dev servers or two stray git worktrees are the classical source.
**How to avoid:** Pre-run hygiene gate: `preflightProblems(process.env)` → `[]`; `git worktree list` shows only the main checkout (or the extras are provably idle); no listener on `:35055`; commit everything so the tree equals HEAD; don't run anything else during the ~10 minutes.
**Warning signs:** a green suite reported by a prior ad-hoc run but a `✖` line in the gate's captured `test-stdout.txt`.

### Pitfall 8: The test leg's 900 s bound
**What goes wrong:** each gate child is `SIGKILL`ed at `GATE_CMD_TIMEOUT_MS = 900_000` and recorded as a timeout row (never an anonymous green). The v3.26 measured test leg was **561,402 ms** with 3,576 tests; this session's rehearsal of the same command on the current tree measured **576,282 ms** with **3,648 tests** — 36 % headroom under the bound, and 172's timer suites add server boots rather than cheap assertions.
**Why it happens:** fixed, deliberately non-configurable bound.
**How to avoid:** treat ~576 s as the expected leg duration; keep the machine idle and avoid parallel heavy work (the two stray worktrees are a hazard if anything builds in them). If a run ever reports `timedOut: true`, that is a red gate, not a slow green.
**Warning signs:** `timedOut: true` in the row, or a duration in the receipt above ~700 s.

### Pitfall 9: Skip multiset drift from an accidental new skip
**What goes wrong:** every skip in the suite is a name in the multiset; a conditional skip introduced by a new test (or a temporarily disabled case) changes the digest and the gate refuses.
**Why it happens:** the observed digest is compared to the frozen reference *plus* the allowance; anything unnamed is a refusal, not a warning.
**How to avoid:** the four new test files and the four edited case-bearing files (`pass-token`, `i18n-core-features`, `notif-hydration`, `release-identity`) contain **zero** skip constructs (grep for `skip:` across all of them returned nothing this session), so the expected digest stays `7b68e6aa…` — confirmed by the rehearsal's reconcile (`ok: true`). If it moves, D-06 says halt for per-file attribution — do not touch the allowance wording.
**Warning signs:** gate stderr `SKIP-MULTISET REFUSED — observed N names (digest …)`.

### Pitfall 10: Committing the seal in the wrong place, or leaving 174's bookkeeping dirty
**What goes wrong:** `.planning/ROADMAP.md` currently has an uncommitted 174-completion edit. If the gate runs with a dirty tree, HEAD ≠ working tree and the "measured candidate" claim becomes prose rather than fact.
**Why it happens:** phase 174's completion bookkeeping was never committed.
**How to avoid:** commit the ROADMAP edit (and any other `.planning` dirt) before the gate; then require `git status --porcelain` to be empty (or only the pre-declared pre-gate files) at candidate capture.
**Warning signs:** `git status --porcelain` non-empty at the moment `CAND=$(git rev-parse HEAD)` is captured.

### Pitfall 11: Paraphrasing the publish verdict, or retagging when it fails
**What goes wrong:** "docker-publish green" is written when `gh` said `failure`, or a failed publish is "fixed" by deleting and re-pushing the tag.
**Why it happens:** the publish job `needs: docker-build` and runs the whole CI matrix on the tag; a red e2e/build blocks it, and the temptation is to retry.
**How to avoid:** copy `status`/`conclusion` and the job-level conclusion verbatim; on failure record it and stop (D-15). No `git tag -f`, no `--force`, no deletion — AGENTS.md forbids reuse/moves.
**Warning signs:** a record whose publish section contains an adjective instead of a `gh` field.

## Code Examples

### The prediction artifact (write before the run)
```markdown
<!-- 175-PREDICTION.md — authored at <timestamp>, BEFORE any gate invocation -->
| Input | tests | pass | fail | skip | Source |
|---|---|---|---|---|---|
| v3.26 close baseline (d7421c67) | 3576 | 3542 | 0 | 34 | 170-EVIDENCE-MANIFEST.jsonl gate row |
| + admission-policy.test.mjs (new) | +9 | +9 | 0 | 0 | `node --test test/admission-policy.test.mjs` |
| + time-timer.test.mjs (new) | +23 | +23 | 0 | 0 | `node --test test/time-timer.test.mjs` |
| + time-timer-client.test.mjs (new) | +24 | +24 | 0 | 0 | `node --test test/time-timer-client.test.mjs` |
| + token-gate-pins.test.mjs (new) | +7 | +7 | 0 | 0 | `node --test test/token-gate-pins.test.mjs` |
| + pass-token.test.mjs (10→19) | +9 | +9 | 0 | 0 | 170-01-PLAN.md:93 asserted 10; today 19 |
| = **PREDICTED** | **3648** | **3614** | **0** | **34** | cross-check: 173-03/173-04 observed the same |
```

### The single gate invocation (Pattern 2, repeated for copy-paste)
```bash
P=.planning/phases/175-integrated-gate-re-freeze-release
CAND=$(git rev-parse HEAD)                      # D-02: capture BEFORE the run
node --input-type=module -e 'import { preflightProblems } from "./scripts/qualify/gate.mjs";
  const p = preflightProblems(process.env); if (p.length) { console.error(p); process.exit(1); }'
node scripts/qualify/gate.mjs --run \
  --allowance "$P/evidence/skip-allowance.txt" \
  --candidate "$CAND" \
  --out       "$P/evidence/gate-raw/$CAND" \
  --manifest  "$P/evidence/175-EVIDENCE-MANIFEST.jsonl" \
  --receipt   "$P/175-GATE.md"
```

### Judging the emitted row with the instrument's own contract
```bash
node -e '
const fs=require("fs");
const rows=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").map(JSON.parse);
const g=rows.filter(r=>r.kind==="gate"&&r.candidateSha===process.argv[2]).pop();
const bad=[];
if(!g){console.error("no gate row for candidate");process.exit(1)}
if(g.exitCode!==0)bad.push("exitCode");
if(g.allGreen!==true)bad.push("allGreen");
if(g.d06Attestation!=="EMPTY")bad.push("d06");
if(g.skipMultisetDigest!=="7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e")bad.push("digest");
if(!g.allowance||g.allowance.added!==2||g.allowance.removed!==1)bad.push("allowance");
if(!g.refrozen||g.refrozen.tests!==g.tests||g.refrozen.pass!==g.pass||g.refrozen.skip!==g.skip)bad.push("refrozen");
if(!g.rawDigests||Object.keys(g.rawDigests).length!==8)bad.push("rawDigests");
if(Object.values(g.hygiene||{}).some(v=>v!=="exit 0"))bad.push("hygiene");
if(bad.length){console.error({bad,tests:g.tests,pass:g.pass,skip:g.skip});process.exit(1)}
console.log("GATE_ROW_OK",g.tests,g.pass,g.fail,g.skip,g.skipMultisetDigest.slice(0,8));
' "$P/evidence/175-EVIDENCE-MANIFEST.jsonl" "$CAND"
# expected: GATE_ROW_OK 3648 3614 0 34 7b68e6aa
```

### The two byte-identity listings (pre and post — identical command)
```bash
E=.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence
find "$E" -type f -print0 | xargs -0 sha256sum | LC_ALL=C sort -k2 \
  > "$P/evidence/sealed-evidence.sha256"          # before the gate
# … gate run …
find "$E" -type f -print0 | xargs -0 sha256sum | LC_ALL=C sort -k2 \
  > "$P/evidence/sealed-evidence.post.sha256"     # after the gate
cmp "$P/evidence/sealed-evidence.sha256" "$P/evidence/sealed-evidence.post.sha256"   # silent (D-07)
wc -l < "$P/evidence/sealed-evidence.sha256"      # 1273
sha256sum "$P/evidence/sealed-evidence.sha256" | cut -d' ' -f1
# 1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18
```

### Pre-tag checks (v3.26 `170-RELEASE.md` shape, verbatim command set)
```bash
CAND=<gate row candidateSha>; TAG=v3.27.0
git status --porcelain -- . ':!.planning'                        # must be empty
git diff --stat "$CAND" HEAD -- . ':!.planning'                  # must be empty
git merge-base --is-ancestor "$CAND" HEAD                        # exit 0
git show "HEAD:package.json" | sed -n '3p'                       # "version": "3.27.0"
git tag --list "$TAG"                                            # must be empty (no reuse)
```

### Release + publish confirmation
```bash
git push origin main
git tag -a v3.27.0 -m "v3.27 Everything Carried — phases 171-175; integrated gate at <CAND-short>: 3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0; re-freeze and skip allowance recorded in 175-GATE.md"
git push origin v3.27.0
gh run list --repo jmaillot/Projects-Studio --limit 10 \
  --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json status,conclusion
gh run view <RUN_ID> --repo jmaillot/Projects-Studio --json jobs    # docker-publish job conclusion
```
(The v3.26 run took ~12 minutes from tag push to a `completed` run — budget the poll window; D-07 forbids a post-publish byte-identity re-run, but polling `gh` is not a re-run.)

## Assumptions Log

> A1 and A2 of a first draft — "the quadruple will be 3648/3614/0/34" and "the skip digest stays `7b68e6aa…`" — are **no longer assumptions**: both were measured on the untouched tree this session (full-suite rehearsal + the instrument's own digest/reconciliation functions). What remains below is genuinely unverified from here.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A three-component tag `v3.27.0` is acceptable despite D-10's literal `v3.27` | Pitfall 5, Open Questions Q1 | Low if resolved before tagging (record-only: image gets version tags vs only `latest`); **one-way** if discovered after the push, since no retag is allowed |
| A2 | The sealed-tree target for SC4 is the same 167 evidence tree as v3.26 (1,273 files / `1bfb3fbc…`) rather than all of `.planning/milestones/` (4,403 files) | Pattern 3, Open Questions Q2 | Low–Medium — the listing itself is trivially re-runnable either way; only the comparability to the prior aggregate is at stake |
| A3 | The gate instrument needs no code change for this phase | Standard Stack, Don't Hand-Roll | Low — the instrument covers every QUAL-01 clause; a discovered defect would itself be out of scope for a seal phase |
| A4 | The `docker-publish` job will be reached (i.e. `docker-build`, e2e and build legs green on the tag run) | Pitfall 11 | Medium — external CI state is not measurable from here; the record must accept whatever `gh` reports (D-15), including a red |
| A5 | GitHub Actions minutes/runner availability will let the run complete inside the record's polling window | Environment Availability | Low — v3.26's publish run completed in ~12 min; the record can note the wait rather than the wall clock |

## Open Questions

1. **Which tag: `v3.27` (D-10, literal) or `v3.27.0` (semver-valid, SC5-sync, precedent)?**
   - What we know: D-10 says `v3.27`, "patch-free tag scheme per the existing tag list". AGENTS.md rule 2 says "bump the minor level → `v3.19`" and its examples are two-component. But `docker/metadata-action`'s `type=semver` **skips** non-semver tags (warning, not failure), and the v3.26 milestone's recorded release tag is `v3.26.0` with `package.json` at `3.26.0` — a two-component tag cannot be "in sync" with a three-component manifest in any literal sense.
   - What's unclear: whether D-10's "patch-free" means "omit the patch component" or "no patch-level bump" (i.e. `3.27.0`, not `3.27.4`).
   - Recommendation: **`v3.27.0`**. It satisfies SC5 literally, keeps the image's version tags, and matches the only milestone release the repo actually documents. Record the reading in the plan; if the owner insists on `v3.27`, note that the publish will carry only `latest` and that "in sync" then means `3.27.0` ≈ `v3.27` by prefix.

2. **Which tree is "the sealed evidence tree" for SC4?**
   - What we know: the v3.26 close measured `.planning/milestones/v3.24-phases/167-…/evidence` — **1,273 files, aggregate `1bfb3fbc…`** — and both figures re-measure identically today.
   - What's unclear: whether v3.27 should also cover the newly-sealed `.planning/milestones/v3.26-phases/*` (69 files) or all of `.planning/milestones/` (4,403 files).
   - Recommendation: keep the 167 evidence tree as the **primary** listing (comparability with `1bfb3fbc…` is the point of D-08) and optionally add a second listing over `.planning/milestones/` (all 4,403 files) as a *new* baseline proven stable across the run only. Do not replace the primary.

3. **Does the seal also flip `QUAL-01` in `.planning/REQUIREMENTS.md`?**
   - What we know: D-18 forbids touching REQUIREMENTS.md's house-standard paragraph; the v3.26 close did flip QUAL-01 in its own REQUIREMENTS.md (`f6b2dd43 docs(170-04): restate SC3 honestly and flip QUAL-01 in REQUIREMENTS`); today's `REQUIREMENTS.md:33` still shows `- [ ] **QUAL-01**` and the traceability row says `Pending`.
   - What's unclear: whether the checkbox/traceability flip belongs to this phase or to the subsequent `/gsd-complete-milestone` archive step.
   - Recommendation: treat the flip as **completion-step scope** (strict D-18 reading) and state in the close entry that QUAL-01's requirement-file status is flipped at milestone completion. If the planner prefers a satisfying record inside this phase, flipping the checkbox alone (not the house-standard paragraph) is the minimal compatible edit — but it must be an explicit, documented choice.

4. **Where does `PROJECT.md`'s shipped record get written — 175 or the completion step?**
   - What we know: v3.26 wrote it inside the seal phase (`170-05`), and the release sentence was appended after the publish (`170-06`).
   - What's unclear: v3.27's `/gsd-complete-milestone` path may own it.
   - Recommendation: `MILESTONES.md` + `STATE.md` + `ROADMAP.md` are in scope (D-03/D-04/D-17); `PROJECT.md` is optional-but-consistent — if not written here, say so in the close entry so the record has no silent hole.

5. **What is the tag message's short-SHA?**
   - What we know: v3.26's plan template substituted the **tagged** commit's short SHA while its prose said "candidate SHA"; the deviation is documented in `170-06-SUMMARY.md` and was only noticed after the push.
   - Recommendation: decide before tagging. Preferred: name **both** — "candidate `<cand-8>` (tagged tree `<tagged-8>`, non-`.planning` diff empty)".

## Environment Availability

| Dependency | Required By | Available | Version / evidence | Fallback |
|------------|-------------|-----------|--------------------|----------|
| Node | gate + suite | ✓ | `v24.21.0` (`package.json:29` requires `>=24`) | — |
| npm | gate child commands | ✓ | bundled with Node | — |
| `gh` CLI | publish conclusion | ✓ | logged in as `jmaillot`, ssh protocol (`gh auth status`) | Read the run on github.com and record the URL — but D-11 says "verbatim from `gh`", so a fallback weakens the record |
| `git` | everything | ✓ | repo, `main` at `4be43265`, `origin` = github.com:jmaillot/Projects-Studio | — |
| `sha256sum` / `sort` / `cmp` | byte-identity proof | ✓ | coreutils | — |
| Disk space | raw gate output (8 files, test stdout can be MBs) | ✓ | 130 GB free on `/` | — |
| Idle machine (D-01) | undisturbed run | ⚠ | two extra detached-HEAD worktrees exist under `~/.local/share/opencode/worktree/355207/`; no listener on `:35055`/`:3505x`/`:3000`/`:5173` at probe time | Close other sessions/worktrees first; the plan's pre-run gate covers this |
| Gate preflight env | uninstrumented run | ✓ | `preflightProblems(process.env)` → `[]` this session | — |
| GitHub Actions reachability | publish | ✓ (assumed reachable — the last runs recorded 2026-12-11 succeeded) | `gh run list` works | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none that block.

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled**.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in), Node **v24.21.0**; no config file — glob and flags live in `package.json:21` |
| Config file | none |
| Quick run command | `node --test test/qualify-gate-tools.test.mjs` — **84 cases, ~4 s**, all green this session (it is the instrument's own contract suite: exits, usage, refusal wording, reconciliation grammar) |
| Full suite command | `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) — the leg the gate measures |
| Gate command | `node scripts/qualify/gate.mjs --run --allowance … --candidate … --out … --manifest … --receipt …` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| QUAL-01 (SC1) | Observed quadruple emitted and recorded beside the prediction | integration (instrument run) | `node scripts/qualify/gate.mjs --run …` then the row judge on `evidence/175-EVIDENCE-MANIFEST.jsonl` | ✅ (instrument + suite) |
| QUAL-01 (SC1) | Per-file delta attribution | artifact check | close entry contains a delta table whose rows sum to the observed delta | ❌ Wave 0 (the entry itself) |
| QUAL-01 (SC2) | Skip multiset reconciles against the frozen reference + allowance | unit (instrument functions) | `node --input-type=module -e 'import {reconcileWithAllowance,extractSkipNames,multisetDigest} from "./scripts/qualify/gate.mjs"'` over the captured `test-stdout.txt` | ✅ |
| QUAL-01 (SC3) | lint / format:check / build exit 0 on the same candidate | integration | inside the gate row: `hygiene` all `exit 0`, `allGreen: true` | ✅ |
| QUAL-01 (SC3) | D-06 claimed only if EMPTY | unit + integration | `d06AttestationFor(...)` (gate) + `row.d06Attestation === "EMPTY"` judge | ✅ |
| QUAL-01 (SC4) | Sealed tree byte-identical across the run | integration | pre/post listings + `cmp` silent + 1,273 lines + `1bfb3fbc…` | ✅ (scripted; the two listing files are Wave 0 artifacts) |
| QUAL-01 (SC5) | Tag on the measured candidate, pushed, publish conclusion recorded, version in sync | integration (git + gh) | pre-tag check block + `gh run view … --json jobs` | ✅ |
| QUAL-01 (SC5) | `package.json` version == tag | unit | `node --test test/release-identity.test.mjs` (2 cases) inside the gate's own `npm test` | ✅ |

### Sampling Rate
- **Per task commit:** `node --test test/qualify-gate-tools.test.mjs` (~4 s, 84 cases, green this session) for any task touching the instrument or its evidence parsing; `npx prettier --check <touched files>` for prose/JSON artifacts outside `.planning` (note `.planning` is prettier-ignored, `CHANGELOG.md` is not).
- **Per wave merge:** the row judge probe + `node --test test/release-identity.test.mjs` (after the bump, before the gate).
- **Phase gate:** one `gate.mjs --run` (the phase's single measured run), then the row judge, then `cmp` on the sealed listings, then the pre-tag check block, then the publish poll.

### Pre-phase measurement already done (Wave 0 evidence, not a substitute for the gate)
| Measurement | Command | Result |
|---|---|---|
| Full suite on the final tree | `npm test` | **3648 / 3614 / 0 / 34**, `cancelled 0`, exit 0, 576,282 ms |
| Skip multiset + reconciliation | `extractSkipNames`/`multisetDigest`/`reconcileWithAllowance` over that stdout | 34 names, `7b68e6aa…`, `ok: true`, +2/−1, zero problems |
| Sealed tree listing | `find … sha256sum \| LC_ALL=C sort` | 1,273 lines, `1bfb3fbc…` |
| Instrument contract suite | `node --test test/qualify-gate-tools.test.mjs` | 84/84 pass |

The phase must still run the instrument **once** (D-01): the rehearsal proves the expected values, it does not produce a gate row, a D-06 attestation, or the raw stdout digests the record cites.

### Wave 0 Gaps
- [ ] `175-PREDICTION.md` — the D-12 prediction artifact, timestamped before the run (nothing else in the phase may be derived from a post-run number).
- [ ] `evidence/skip-allowance.txt` — copy-forward of the frozen +2/−1 allowance (byte-identical to `.planning/milestones/v3.26-phases/170-…/evidence/skip-allowance.txt`, sha256 `2e72f23a8e5f04fc2ca9c71c6f402cd4f288fcf595d39ddc7acc2895cafe9632`, three `±` lines); it must exist before `--run` or the instrument exits 2.
- [ ] `evidence/sealed-evidence.sha256` — the pre-run listing (1,273 lines).
- [ ] `evidence/sealed-evidence.post.sha256` — the post-run listing.
- [ ] `evidence/175-EVIDENCE-MANIFEST.jsonl` + `evidence/gate-raw/<candidate>/` — created by the instrument (mkdir is recursive), no manual scaffolding.
- [ ] No framework install needed — `node:test` is built in.

## Security Domain

`security_enforcement` is not disabled in `.planning/config.json` → this section applies. The phase has no runtime attack surface (it moves no product bytes, serves nothing), so the applicable categories are supply-chain and record-integrity.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | yes (release authority) | Only the tag/ref rules: AGENTS.md §Release tagging; no force-push, no tag move/delete; `gh` acts as the authenticated owner |
| V5 Input Validation | no (no user input) | — |
| V6 Cryptography | no new use | `sha256sum` for evidence digests (standard, not hand-rolled) |
| V10 Malicious Code | yes | **Zero installs this phase** — no `npm install`, no dependency change; the version bump touches only lockfile `version` fields |
| V12 Files & Resources | yes | The gate's archive guard refuses writes into `.planning/milestones/`; never pass `--allow-archive-write` |
| V14 Configuration | yes | Gate preflight must be clean (no `DB_URL`, `POSTGRES_TEST_URL`, `MINIO_*`, `VSFTPD_*`, `SAMBA*`, `GSD_*_TRACE`, no loader `NODE_OPTIONS`) |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Sealed evidence silently rewritten during the run | Tampering | Pre/post listing `cmp` + archive write guard + `git status --porcelain .planning/milestones/` empty |
| A gate row fabricated or hand-edited to show a green verdict | Repudiation | Row emitted only by the instrument; raw stdout/stderr digests (`rawDigests` ×8) retained per candidate; judge imports the instrument's functions |
| Release tag moved/retagged after a failed publish | Tampering | AGENTS.md rule 2 ("never reuse or move"), D-15, and the recorded `git rev-parse <tag>^{commit}` before/after |
| Credential leakage into the record | Information disclosure | Records cite only `gh`-printed fields; no token, no DSN, no env dump. `gh` auth lives in the keyring, never in the repo |
| Publishing an unintended image | Elevation of privilege | The image is published only from a `refs/tags/v*` push (`ci.yml:134-136`), after the full CI matrix; no local `docker push` |
| Stale/unpushed branch shipping an unmeasured tree | Tampering | `git merge-base --is-ancestor <candidate> HEAD` + empty non-`.planning` diff + `git push origin main` before the tag |

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Ad-hoc `npm test` claims in a summary | Instrument-emitted gate row with digests, hygiene table and refusal semantics | v3.24 (Phase 167), hardened v3.26 (168–170) | The phase must run the instrument; a hand-run suite is not evidence |
| Per-milestone allowance re-wording | Frozen 33-name reference + named `±` allowance that is *copied forward verbatim* when nothing changed | v3.26 close | Counts unchanged ⇒ no wording change this phase (D-05) |
| Tree hash for byte-identity | Sorted `sha256sum` listing + listing aggregate + `cmp` | v3.26 close | Detects add/remove pairs; comparable to `1bfb3fbc…` |
| Two-component milestone tags (`v3.22`, `v3.26`) | Three-component release tags (`v3.26.0`) that the semver metadata type can consume | v3.26 release | Decides whether the image gets version tags at all |

**Deprecated/outdated:**
- `--require-no-retries` in proof-gate (deleted v3.26) — irrelevant here, but do not reintroduce retry language into the record.
- Any "pre-scan the collected totals to build the prediction" habit — D-12 replaces it with arithmetic.

## Sources

### Primary (HIGH confidence — read/executed in this repo, this session)
- `scripts/qualify/gate.mjs` — `:87-120` archive/write-root resolution, `:113` sealed skip reference path, `:125-130` the four fixed commands, `:139` the 900 s bound, `:247-270` skip extraction + digest, `:293-357` allowance grammar + reconciliation, `:362-373` D-06 attestation, `:594-728` main/refusals/row/receipt.
- `.planning/milestones/v3.26-phases/170-integrated-qualification-gate-closure/` — `170-GATE.md` (receipt shape), `evidence/skip-allowance.txt` (the +2/−1 text), `170-03-PLAN.md:91-166` (preflight/listing/judge probes), `170-04-PLAN.md:148-158`, `170-05-SUMMARY.md`, `170-06-SUMMARY.md` + `170-RELEASE.md` (checks→push→tag→poll, deviations).
- `.planning/MILESTONES.md:3-19` — the v3.26 close entry prose shape (gate row, byte-identity, publish verdict).
- `.planning/phases/173-token-gate-per-route-pins/173-04-SUMMARY.md:123-129` — predicted-vs-observed quadruple **3648/3614/0/34** with `predicted == observed: yes`.
- `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-04-SUMMARY.md:63-67` — byte-neutrality pin `4668091a`.
- `test/release-identity.test.mjs:30-56` — the five-surface assertion and its append-only reason string.
- `package.json:3,21,29-39`, `package-lock.json:3,9`, `CHANGELOG.md:8`, `.github/workflows/ci.yml:134-136`, `AGENTS.md` §Release tagging.
- Measurements executed this session: `node --test` per changed test file; a **full-suite rehearsal** (`npm test` → `ℹ tests 3648 / pass 3614 / fail 0 / skipped 34 / cancelled 0 / duration_ms 576282`, exit 0); `extractSkipNames`/`multisetDigest`/`reconcileWithAllowance` over that stdout (digest `7b68e6aa…`, `ok: true`, +2/−1); sealed 167 listing (`1273` files / `1bfb3fbc…`); `git rev-list --left-right --count origin/main...HEAD` → `0 135`; `git worktree list`; `ss -ltnp` on `:35055`; `preflightProblems` → clean; `gh auth status`; `gh run list` (v3.26 / v3.26.2 / v3.26.3 tag runs); `npx prettier --check CHANGELOG.md` (clean); `node --test test/qualify-gate-tools.test.mjs` (84/84).

### Secondary (MEDIUM confidence)
- `docker/metadata-action` README via Context7 (`/docker/metadata-action`) — `type=semver` requires a valid semver tag; invalid tags are skipped with a warning. `[CITED: github.com/docker/metadata-action]`

### Tertiary (LOW confidence)
- None material. The one judgement call (tag shape, Open Question Q1) is flagged rather than assumed.

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — nothing to install; every tool and its arguments were read from the repo and the archived precedent.
- Architecture / sequencing: **HIGH** — the v3.26 seal is a complete, readable blueprint with its deviations already documented; the two conflicts (D-09 ordering, tag shape) are identified with evidence.
- Prediction & sealed-tree numbers: **HIGH** — the quadruple was derived arithmetically, measured twice by Phase 173, and re-observed this session by a full-suite rehearsal; the sealed listing re-measured to the same 1,273 / `1bfb3fbc…`; the skip digest reconciled `ok: true` with the frozen allowance.
- Pitfalls: **HIGH** for repo-local ones (verified by command); **MEDIUM** for CI-side ones (`docker-publish` reachability, e2e legs) — not observable from here.

**Research date:** 2026-12-12
**Valid until:** 2027-01-11 (30 days) — but the candidate-dependent figures (quadruple, sealed digest, unpushed-commit count, `.claude/` status) are valid only until the tree changes; re-verify them at plan time if any byte moves.

