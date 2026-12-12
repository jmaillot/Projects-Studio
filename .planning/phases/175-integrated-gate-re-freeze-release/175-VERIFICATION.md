---
phase: 175-integrated-gate-re-freeze-release
verified: 2026-12-12T13:11:23Z
status: passed
score: 10/10 must-haves verified
covered_files:
  [
    ".gitignore",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-01-PLAN.md",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-01-SUMMARY.md",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-02-PLAN.md",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-02-SUMMARY.md",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-03-PLAN.md",
    ".planning/phases/175-integrated-gate-re-freeze-release/175-03-SUMMARY.md",
    "CHANGELOG.md",
    "eslint.config.js",
    "package-lock.json",
    "package.json",
    "test/helpers/real-timer-bar-loader.mjs",
    "test/helpers/timer-go-loader.mjs",
    "test/notif-hydration.test.mjs",
    "test/release-identity.test.mjs",
    "test/time-timer-client.test.mjs",
    "test/time-timer.test.mjs",
  ]
covered_digest: "v2:sha256:3262d4ebfdbef9879d20fa2f561254d44bb797df21488cb675028d32673abe06"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 175: Integrated Gate Re-Freeze & Release Verification Report

**Phase Goal:** Integrated Gate Re-Freeze & Release — one instrumented qualification-gate run at the v3.27 candidate, prediction pre-committed and matched, sealed evidence byte-identical, milestone sealed and tagged v3.27.0 with docker-publish recorded.
**Verified:** 2026-12-12T13:11:23Z
**Status:** passed
**Re-verification:** No — initial verification (no prior `175-VERIFICATION.md` existed)

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | **SC1** — the ordinary gate ran once on the final integrated candidate; the observed quadruple is recorded beside the prediction and every case delta is attributed per file | ✓ VERIFIED | Green `kind:"gate"` row at `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`, `tests 3648 / pass 3614 / fail 0 / skip 34`. Raw `test-stdout.txt` footer independently shows `ℹ tests 3648 / ℹ pass 3614 / ℹ fail 0 / ℹ skipped 34`. Prediction line `3576 + 9 + 23 + 24 + 7 + 9 = 3648 / 3614 / 0 / 34` with 5 delta rows + 3 zero-delta rows. `precision`: exactly **one** gate row exists at the final candidate; the earlier invocation at `86c7b57d` was a *different* (pre-fix) candidate, went RED on lint/format only, and is preserved append-only (see Anti-Patterns observation #1). |
| 2 | **SC2** — skip multiset digest reconciled against the frozen reference; allowance names each skip; no renumbering, no rewording, every count change paired with a text change | ✓ VERIFIED | Row `skipMultisetDigest 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` = frozen reference; allowance `added 2 / removed 1`. `diff` of the three `±` lines against the archived 170 allowance is empty (`ALLOWANCE_DELTAS_IDENTICAL`). `175-GATE.md` renders all three named deltas verbatim. |
| 3 | **SC3** — lint, `format:check` and build exit 0 on that same candidate; D-06 attested only if EMPTY | ✓ VERIFIED | Row `hygiene {lint: exit 0, formatCheck: exit 0, build: exit 0, test: exit 0}`, `allGreen true`, `d06Attestation "EMPTY"`. Raw captures: lint tail `> eslint .`, format tail `All matched files use Prettier code style!`, build `✓ built in 364ms`. |
| 4 | **SC4** — the sealed evidence tree under `.planning/milestones/` is proven byte-identical across the run: file count + aggregate digest recorded, pre/post `cmp` silent | ✓ VERIFIED | `sealed-evidence.sha256` and `sealed-evidence.post.sha256` both 1,273 lines, both aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`, `cmp` silent. **Independently re-derived** the current tree listing (`find … | sort | xargs sha256sum`) — 1,273 lines, byte-identical to the listing, same aggregate. `git status --porcelain .planning/milestones/` empty. |
| 5 | **SC5** — release tag `v*` created on the measured candidate, pushed, `docker-publish` conclusion recorded verbatim from `gh`, `package.json` in sync with the tag | ✓ VERIFIED | `git cat-file -t v3.27.0` → `tag` (annotated, object `644416fb…`), on `f67c8f62…`; `git merge-base --is-ancestor da66fe9e v3.27.0^{commit}` → 0; `git diff --stat da66fe9e v3.27.0^{commit} -- . ':!.planning'` empty; `package.json` at tag = `3.27.0` (both lockfile fields too). `git ls-remote --tags origin refs/tags/v3.27.0` → `644416fb…`. Live `gh run view 48976027039` → `{status completed, conclusion success, headBranch v3.27.0}`; job `docker-publish` id `150637783261` `success` — exactly as `175-RELEASE.md` records verbatim. |
| 6 | **175-01 T1** — all four release-identity surfaces read 3.27.0 and the pin suite is green before the gate | ✓ VERIFIED | `{pkg, lockRoot, lockEmpty} = 3.27.0`, CHANGELOG first heading `## [3.27.0] — 2026-12-12 …`. `node --test test/release-identity.test.mjs` re-run now → 2/2 pass. Bump commit `cc7784d5` precedes the gate commit `4f9c8a3a`. |
| 7 | **D-12** — the prediction 3648 / 3614 / 0 / 34 was authored and committed before any gate invocation | ✓ VERIFIED | `175-PREDICTION.md` present in commit `84688698` (committer `12:56:55+01:00`), 16 minutes before the first gate-record commit `4f9c8a3a` (`13:12:58+01:00`). Observed column says `predicted == observed: yes (every axis)`; the predicted column was never rewritten (addendum only appends the re-pin). See Anti-Patterns observation #2 for a 97 s `authoredAt` cosmetic wrinkle. |
| 8 | **D-05 / 175-01 T4** — the skip-allowance copy-forward carries exactly three `±` delta lines byte-identical to the archived v3.26 allowance | ✓ VERIFIED | `diff <(grep -E '^[+-][0-9]+ ' 170-allowance) <(grep -E '^[+-][0-9]+ ' 175-allowance)` → empty; the archived file still sits under `.planning/milestones/v3.26-phases/170-…/evidence/`. Header provenance rewritten to name 175 and the 170 source; no line added/removed/reworded. |
| 9 | **175-02 U1/U2** — exactly one gate row at the tagged candidate, with `exitCode 0`, `allGreen true`, D-06 EMPTY, frozen digest, allowance +2/−1, eight raw digests, all-`exit 0` hygiene | ✓ VERIFIED | Row judge returns `GATE_ROW_OK 3648 3614 0 34 7b68e6aa`. Re-derived all 8 `rawDigests` from `evidence/gate-raw/da66fe9e…/` → `ALL_RAW_DIGESTS_MATCH` (8/8). Exactly one row and one raw dir per candidate SHA; run-2 dir holds 4 `-stdout.txt` + 4 `-stderr.txt`. |
| 10 | **175-03 V1–V4 / D-03, D-17, D-18** — MILESTONES/STATE/ROADMAP sealed in a `.planning`-only commit before the tag; STATE baseline cites the v3.27 freeze; REQUIREMENTS.md untouched with the D-18 reminder in the close entry | ✓ VERIFIED | MILESTONES carries `## v3.27 Everything Carried (Shipped: 2026-12-12)` above v3.26 with prediction-beside-observation, digest, 1,273 / `1bfb3fbc…`, candidate SHA, release bullet, publish verdict and the D-18 reminder (which also names `/gsd-complete-milestone` as owner of the QUAL-01 flip and PROJECT.md record). STATE line 81 reads `3648 tests / 3614 pass / 0 fail / 34 skipped, exit 0` with candidate SHA + digest. ROADMAP line 39 `[x] … (completed 2026-12-12)`, progress row `3/3 | Complete | 2026-12-12`. `git diff --stat da66fe9e HEAD -- .planning/REQUIREMENTS.md` empty. Seal commit `f67c8f62` is `.planning`-only. |

**Score:** 10/10 truths verified (0 present-but-behavior-unverified)

### Deferred Items

None. Phase 175 is the final phase of milestone v3.27 (progress table lists 171–175 only). The remaining milestone-completion records — QUAL-01's REQUIREMENTS checkbox/traceability flip and PROJECT.md's shipped record — are owned by the `/gsd-complete-milestone` workflow per decision D-18 (recorded in the MILESTONES close entry), not by a later roadmap phase. This is a declared handoff, not a deferred roadmap item.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `175-PREDICTION.md` | pre-run prediction 3648/3614/0/34, timestamped, observed column filled from the row | ✓ VERIFIED | `Status: PREDICTED`, `authoredAt`, per-file delta table, `predicted == observed: yes` |
| `evidence/skip-allowance.txt` | 3 byte-identical `±` deltas + 175 provenance header | ✓ VERIFIED | `diff` empty vs archived 170 |
| `evidence/sealed-evidence.sha256` | pre-run 1,273-line listing, aggregate `1bfb3fbc…` | ✓ VERIFIED | 1,273 lines; aggregate matches |
| `evidence/175-EVIDENCE-MANIFEST.jsonl` | one green `kind:"gate"` row at the candidate (+ the red run-1 row, append-only) | ✓ VERIFIED | 2 rows total; exactly 1 at `da66fe9e` |
| `175-GATE.md` | instrument-rendered receipt: attempt table, skip reconciliation, D-06 section | ✓ VERIFIED | Present, all three sections render; raw digest prefixes match captures |
| `evidence/sealed-evidence.post.sha256` | post-run listing `cmp`-silent vs pre | ✓ VERIFIED | Identical bytes |
| `.planning/MILESTONES.md` | v3.27 close entry with every figure sourced | ✓ VERIFIED | Entry present above v3.26 |
| `.planning/STATE.md` | carried baseline refreshed to the v3.27 freeze, progress 100 % | ✓ VERIFIED | Line 81 + frontmatter `completed_phases 5 / 5`, `percent 100` |
| `.planning/ROADMAP.md` | Phase 175 `[x]`, 3/3 complete row | ✓ VERIFIED | Lines 39/163/185 |
| `175-RELEASE.md` | pre-tag checks, tag object, push transcripts, verbatim publish confirmation | ✓ VERIFIED | Run id 48976027039 + job 150637783261 match live `gh` |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `evidence/skip-allowance.txt` | row `allowance` / GATE.md reconciliation | instrument `reconcileWithAllowance` | ✓ WIRED | Row `added 2 / removed 1`; GATE.md names all three deltas |
| `evidence/gate-raw/<candidate>/` | row `rawDigests` | 8 sha256 values | ✓ WIRED | All 8 recomputed and matched |
| `175-PREDICTION.md` predicted column | row observed footer | `predicted == observed` seal | ✓ WIRED | 3648/3614/0/34 both sides |
| gate row `candidateSha` | tagged commit | ancestor + empty non-`.planning` diff | ✓ WIRED | `is-ancestor` exit 0; `diff --stat` empty |
| `package.json` 3.27.0 | tag `v3.27.0` | `git show v3.27.0:package.json` | ✓ WIRED | `3.27.0` at the tag (lock root + packages[""] too) |
| tag push | `docker-publish` → verbatim record | `.github/workflows/ci.yml` `tags: ['v*']` | ✓ WIRED | Live `gh`: run 48976027039 success, job 150637783261 success |

### Data-Flow Trace (Level 4)

This is a release-infrastructure phase; the analogue of a rendered value is a recorded figure. Each figure was traced to its source artifact.

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `175-GATE.md` attempt table | per-command exit + duration | `gate-raw/da66fe9e/*` captures (instrument-written) | Yes — durations 10,657 / 12,440 / 4,984 / 575,860 ms reproduce from file mtimes/footer | ✓ FLOWING |
| manifest row | `tests/pass/fail/skip` | raw `test-stdout.txt` footer (`ℹ tests 3648 …`) | Yes — direct read of the capture | ✓ FLOWING |
| manifest row | `rawDigests` | `gate-raw/da66fe9e/*` | Yes — 8/8 recomputed identical | ✓ FLOWING |
| MILESTONES/STATE | quadruple, digest, byte-identity figures | manifest row + sealed listings | Yes — all figures traced to a row or a listing | ✓ FLOWING |
| `175-RELEASE.md` | publish verdict | live `gh` fields | Yes — re-queried: `success`, job `150637783261` | ✓ FLOWING |
| sealed listings | 1,273 file digests | current `.planning/milestones/v3.24-phases/167-…/evidence` tree | Yes — re-derived independently, identical | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Release-identity pin still passes on the current tree | `node --test test/release-identity.test.mjs` | 2 tests / 2 pass / 0 fail | ✓ PASS |
| Tag is an annotated tag | `git cat-file -t v3.27.0` | `tag` | ✓ PASS |
| Tag pushed to origin | `git ls-remote --tags origin refs/tags/v3.27.0` | `644416fb… refs/tags/v3.27.0` | ✓ PASS |
| Sealed tree byte-identical | `cmp pre post` and re-derived current listing | silent; identical | ✓ PASS |
| Publish conclusion live | `gh run view 48976027039 --json status,conclusion` | completed / success | ✓ PASS |
| Tagged tree == measured tree | `git diff --stat da66fe9e v3.27.0^{commit} -- . ':!.planning'` | empty | ✓ PASS |
| No unpushed commits | `git rev-list --left-right --count origin/main...HEAD` | `0 0` | ✓ PASS |

### Probe Execution

N/A — no probe files declared in the phase PLAN/SUMMARY and none exist under `scripts/*/tests/probe-*.sh`.

### Decision Coverage

18/18 trackable CONTEXT.md decisions honored (`check.decision-coverage-verify` → `not_honored: []`, non-blocking gate). Notable: D-03/D-09/D-10 (seal-then-tag, bump-before-gate, three-component tag), D-14 (halt on red run 1), D-17 (STATE baseline), D-18 (REQUIREMENTS untouched + reminder) all trace to shipped artifacts.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `test/release-identity.test.mjs` | QUAL-01 (SC5 identity) | 2 | 0 | No | Value (four surfaces + link sweep) | PASS |
| gate full suite (`npm test`) | QUAL-01 (SC1/SC2) | 3,614 | 34 (reconciled against the named allowance) | No (no fixture generator imports the SUT) | Behavioral / Value (measured run) | PASS |

**Disabled tests on requirements:** 0 unaccounted — the 34 skips are the frozen multiset (digest unchanged, allowance `ok: true`).
**Circular patterns detected:** 0.
**Insufficient assertions:** 0.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| QUAL-01 | 175-01, 175-02, 175-03 | Integrated gate re-freezes once at the milestone's final candidate — observed quadruple beside prediction, skip multiset digest reconciled, sealed evidence byte-identical, D-06 claimed only if supported | ✓ SATISFIED | Green row at `da66fe9e` (3648/3614/0/34, allGreen, D-06 EMPTY, digest `7b68e6aa…`), prediction matched, 1,273-file byte-identity, tag `v3.27.0` + docker-publish `success`. **Checkbox/traceability flip deferred by D-18 to `/gsd-complete-milestone`** — `.planning/REQUIREMENTS.md` still shows `[ ]` / `Pending` *by design*, and the phase did not touch the file (`git diff` vs candidate empty). |

No orphaned requirements: QUAL-01 is the only ID mapped to Phase 175, and all three plans declare it.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `175-GATE.md` | 1, 20 | Rendered receipt keeps the instrument's hardcoded `# 167-GATE` title and the pre-archive `.planning/phases/160-…` reference path (that dir now lives under `.planning/milestones/v3.24-phases/`) | ℹ️ Info | Pre-authorized by 175-02's verification note: editing the instrument after the gate would move a non-`.planning` byte and could not retroactively fix the committed receipt. The authoritative facts (digest, 1,273 files, aggregate) are correct and independently re-verified. |
| `175-PREDICTION.md` | 5 | `authoredAt: 2026-12-12T11:58:32Z` is ~97 s **after** the commit that introduced it (`84688698`, `12:56:55+01:00` = `11:56:55Z`) | ℹ️ Info | Cosmetic timestamp wrinkle only. Both times precede the first gate invocation commit (`4f9c8a3a`, `13:12:58+01:00`), so D-12's "prediction before any gate invocation" holds. No predicted value was rewritten. |
| `175-VALIDATION.md` | 5 | `status: draft` (never flipped to `validated`) | ℹ️ Info | The validation contract is not a phase must-have; the `draft → validated` transition is owned by `/gsd-validate-phase`, and `nyquist_compliant: true` is already set. |
| `scripts/qualify/gate.mjs` | 518 | Row field `exitCode` = the **test leg's** exit code, not the aggregate (`allGreen` carries the aggregate) — so run 1's red row shows `exitCode: 0` with `allGreen: false` | ℹ️ Info | Intended instrument semantics per `buildGateRow`; the SUMMARY's "exit 1" refers to the process exit. Not a contradiction, but the plan's judge check `exitCode !== 0` alone would not catch a red hygiene leg — `allGreen` is the correct aggregate gate. |
| — | — | Debt markers (`TBD`/`FIXME`/`XXX`) in phase-modified impl files | none | Scanned `package.json`, `.gitignore`, `eslint.config.js`, `test/release-identity.test.mjs`, `test/time-timer{,-client}.test.mjs`, `test/notif-hydration.test.mjs`, helper loaders: none. The only `TBD` strings are prose in 175-03-SUMMARY describing a corrected stale STATE cell; the `XXX` in `package-lock.json` is inside a base64 `integrity` hash. |

### Human Verification Required

N/A — infrastructure/release phase (release mechanics, evidence records, tag/publish), no user-facing elements. All acceptance criteria are verifiable programmatically and were verified. No truth was left present-but-behavior-unverified, so no behavioral-evidence item is owed.

### Gaps Summary

None. Every roadmap SC (1–5) and every plan must-have is backed by a concrete artifact whose content was independently re-derived:

- The green gate row at `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5` reports 3648/3614/0/34 with all four legs `exit 0`, D-06 EMPTY, digest `7b68e6aa…`, allowance +2/−1, and its eight raw digests reproduce from the instrument's captures. The prediction was committed ~16 minutes before the first gate invocation and was matched on every axis.
- The sealed 167 evidence tree is byte-identical: the pre/post listings `cmp` silent, and a fresh listing of the current tree matches both, aggregate `1bfb3fbc…`.
- `v3.27.0` is an annotated tag on the `.planning`-only descendant `f67c8f62` of the measured candidate with an empty non-`.planning` diff, pushed to origin alongside `main` (`0 0`), `package.json` in sync, and docker-publish run 48976027039 / job 150637783261 independently confirmed `success` via `gh`.
- The milestone records are sealed from the row, and `REQUIREMENTS.md` was deliberately left untouched per D-18 (the QUAL-01 checkbox flip belongs to `/gsd-complete-milestone`).

The one interpretive nuance worth surfacing (not a gap): the gate was **invoked twice** in the phase — run 1 at `86c7b57d` went red on lint/format only, halted per D-14 with the row preserved unedited, and the owner authorized one assertion-neutral fix batch (`da66fe9e`) plus a single final re-run. At the **tagged/final candidate** there is exactly one gate row, which is what SC1 ("runs once on the final integrated candidate") requires; the authorization is recorded verbatim in `175-PREDICTION.md` and `175-02-SUMMARY.md`, and both rows remain append-only.

---

_Verified: 2026-12-12T13:11:23Z_
_Verifier: the agent (gsd-verifier)_
