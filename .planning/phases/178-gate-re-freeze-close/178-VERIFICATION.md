---
phase: 178-gate-re-freeze-close
verified: 2026-12-13T10:00:50Z
status: passed
score: 28/28 must-haves verified
covered_files:
  - ".planning/REQUIREMENTS.md"
  - ".planning/ROADMAP.md"
  - ".planning/STATE.md"
  - ".planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md"
  - ".planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md"
  - ".planning/phases/177-evidence-re-seal-housekeeping/177-SEED-RETIREMENT.md"
  - ".planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs"
  - ".planning/phases/178-gate-re-freeze-close/178-01-PLAN.md"
  - ".planning/phases/178-gate-re-freeze-close/178-01-SUMMARY.md"
  - ".planning/phases/178-gate-re-freeze-close/178-02-PLAN.md"
  - ".planning/phases/178-gate-re-freeze-close/178-02-SUMMARY.md"
  - ".planning/phases/178-gate-re-freeze-close/178-03-PLAN.md"
  - ".planning/phases/178-gate-re-freeze-close/178-03-SUMMARY.md"
  - ".planning/phases/178-gate-re-freeze-close/178-04-PLAN.md"
  - ".planning/phases/178-gate-re-freeze-close/178-04-SUMMARY.md"
  - ".planning/phases/178-gate-re-freeze-close/178-GATE.md"
  - ".planning/phases/178-gate-re-freeze-close/178-PREDECLARATION.md"
  - ".planning/phases/178-gate-re-freeze-close/178-PREFLIGHT.md"
  - ".planning/phases/178-gate-re-freeze-close/COVERAGE.md"
  - ".planning/v3.28-CLOSURE-RECORD.md"
  - "CHANGELOG.md"
  - "package-lock.json"
  - "package.json"
  - "test/release-identity.test.mjs"
covered_digest: "v2:sha256:dd5fae7b83ae94898a44e63340d38a9b77309d616cd1a02d5ff8a8dff0eb0806"
behavior_unverified: 0
overrides_applied: 2
overrides:
  - must_have: "The gate is run ONCE at the milestone close with the full-suite quadruple predicted in writing BEFORE the invocation, and the observed run matches the prediction exactly (ROADMAP SC1)"
    reason: "The predeclared D-07 binary verdict was honored: run 1 was a single invocation that matched every suite axis but exited 1 on `npm run lint` (honest negative, row preserved). Per the predeclared enum and D-07 the mismatch STOPPED execution and the owner checkpoint explicitly authorized exactly ONE fresh invocation at the same candidate; that authorized re-run matched on every axis. 'Run once' is therefore honored per run with one owner-authorized re-run, not an automatic retry. Record: 178-GATE.md § Owner authorization (re-run) / § Verdict (authorized re-run)."
    accepted_by: "project owner (in-session decision, recorded verbatim in 178-GATE.md § Owner authorization (re-run))"
    accepted_at: "2026-12-13"
  - must_have: "The gate runs exactly ONCE, and its single row reports the predicted quadruple, the derived digest, allowance added 2 / removed 1, D-06 EMPTY, and exit 0 on all four commands (178-02)"
    reason: "Same owner-authorized re-run. The manifest carries exactly TWO `kind:\"gate\"` rows at the candidate: row 1 is the preserved honest-negative (lint exit 1) and row 2 is the owner-authorized judgment row (`allGreen: true`, exit 0 ×4, 3654/3620/0/34, digest 7b68e6aa…). The single-run contract is satisfied per run; the second row is explicitly authorized, never automatic. Record: 178-GATE.md § Verdict (QUAL-04 / SC1) — first run, preserved + § Verdict (authorized re-run)."
    accepted_by: "project owner (in-session decision, recorded verbatim in 178-GATE.md § Owner authorization (re-run))"
    accepted_at: "2026-12-13"
warnings:
  - "Hygiene-axis caveat (disclosed, owner-Accept as-is): the judgment row's `commandExitCodes.lint: 0` was measured on the local working tree carrying the owner-authorized `.planning`-only fix 3c91fb01, not on the tagged candidate tree. CI run 49090966843 confirms the tagged tree fails `npm run lint` (`build` job failure). Product/test bytes are identical; the quadruple/digest/D-06 evidence transfers. Record: 178-GATE.md § Publish record, v3.28-CLOSURE-RECORD.md."
  - "Predeclaration authoredAt (2026-12-13T08:07:30Z) post-dates its own commit timestamp (40511cb5 = 2026-12-13T09:05:00+01:00 = 08:05:00Z) by ~2.5 min — a hand-authored timestamp inconsistency. Precedence over the measurement still holds topologically (40511cb5 is an ancestor of run-1 commit 512c104c) and chronologically (both precede the 08:18:11Z judgment)."
  - "167-ledger TERMINAL citation off-by-one: 178-PREFLIGHT.md § SC4 and 178-GATE.md § SC4 quote `sed -n '2p'`, but the status line is at line 3 (line 2 is blank). The verdict (TERMINAL ×8) holds; already recorded in 178-04-SUMMARY § Contradictions #1 and not smoothed."
  - "Cosmetic: 178-GATE.md's H1 reads `# 167-GATE — ordinary-gate attempt receipt` — the instrument's inherited title, carried by the 175 template. The file's identity, candidate and content are 178's."
---

# Phase 178: Gate Re-Freeze & Close — Verification Report

**Phase Goal:** The house standard is re-frozen exactly once at the milestone close — a new measured quadruple with a written prediction, the baseline updated to v3.28, and the release published — after which no work may move bytes.
**Verified:** 2026-12-13T10:00:50Z
**Status:** passed
**Re-verification:** No — initial verification (no prior VERIFICATION.md in this phase)

## Goal Achievement

**Goal verdict:** achieved. The house standard is re-frozen at the measured quadruple `3654 tests / 3620 pass / 0 fail / 34 skipped` (prediction committed before the invocation at `40511cb5`), `STATE.md` carries the v3.28 baseline, `v3.28.0` is an annotated tag on the measured candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, the `docker-publish` job published the image, and zero product/test bytes have moved since the candidate. Two literal must-have clauses ("gate runs once / single row", "docker-publish run success") were met in an owner-authorized amended form; both authorizations are in the record (see Overrides and Warnings).

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| R1 | **ROADMAP SC1** — gate run once at close, quadruple predicted in writing before invocation, observed run matches exactly | ✓ PASSED (override) | Prediction file `178-PREDECLARATION.md` committed `40511cb5`, ancestor of both run commits; judgment row matches on all axes. One honest-negative run + one owner-authorized re-run (override #1). |
| R2 | **ROADMAP SC2** — house standard rewritten to the NEW measured quadruple | ✓ VERIFIED | `STATE.md:45-49` reads 3654/3620/0/34, candidate `cc871c42…`, digest `7b68e6aa…`, superseding 3648/3614/0/34. |
| R3 | **ROADMAP SC3** — `v*` tag created per tag rule; docker-publish confirmed success with verdict recorded verbatim | ✓ VERIFIED | `git rev-parse v3.28.0` → tag object `334d1c93…` → commit `cc871c42…`; live `gh run view 49090966843`: `docker-publish` job `success` (all steps incl. Build and push), run conclusion `failure` on the `build` job — recorded verbatim, owner-Accept-as-is caveat disclosed. |
| R4 | **ROADMAP SC4** — `audit-open` structurally empty after close | ✓ VERIFIED | 167 ledger `TERMINAL` ×8 (line 3); 175 `open: 0`/`total: 11`; 177 disposition 0 open rows; REQUIREMENTS 9 checked / 0 unchecked. |
| R5 | Honest-stop and owner-authorization chain faithfully recorded (D-07 / D-18 / D-21 / D-22) | ✓ VERIFIED | Run 1 mismatch recorded with its exact eslint error + STATE `blocked` (D-22) + explicit "no re-run, no hot-fix, no repair during the gate" (D-07/D-08); owner authorization verbatim before the re-run; D-21 stop before tagging (no `v3.28*` tag at the checkpoint); D-18 verdict verbatim, tag never deleted/re-pointed; owner Accept-as-is appended, closed plan never rewritten. |
| P1-1 | Validator refuses all seven history-rewrite/fail-open forgeries and still accepts the real 13-cell ledger and a literal `hunt-diagnostic` row with `reclassified` count | ✓ VERIFIED | Re-ran all 7 forgeries (truncated, corrupt, duplicate-outcome, outcome-before-intent, manifest-mismatch, emptied-with-manifest, 4-corrections): each exit 1 with its named string; real ledger `AUDIT_HUNT_OK` exit 0 with `reclassified 0`; diagnostic probe `AUDIT_HUNT_OK` with `reclassified 1`. |
| P1-2 | Every row of `177-REVIEW-DISPOSITION.md` reads a terminal disposition | ✓ VERIFIED | `grep -cE '\*\*open\*\*\|acknowledged-open'` → 0; 8 rows `fixed (178-01)`/`terminal (record-only)`, ADV-01..07 acknowledged; counts line `0 open`. |
| P1-3 | `177-SEED-RETIREMENT.md` no longer asserts git history preserves the untracked seed | ✓ VERIFIED | Lines 26-31 scope durability to the SIX tracked files deleted in `49e9d450` and name the untracked seventh seed (`wiki-eslint-verdict-reseals.md`) with "git history preserves nothing of its content". |
| P1-4 | 177 hunt ledger bytes unchanged; 177 verdict stands | ✓ VERIFIED | `sha256sum hunt.jsonl` = `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`; real-ledger validator green. |
| P1-5 | No product/test/lint-config byte moves in plan 178-01 | ✓ VERIFIED | `git diff --name-only 449b2a31… c63ec0bf…` → every path under `.planning/` (empty non-`.planning` output). |
| P2-1 | Five release-identity surfaces read 3.28.0 at the candidate and the identity test is green | ✓ VERIFIED | `package.json`/`package-lock.json` (root + `packages[""]`) = 3.28.0; candidate commit touches exactly the 4 files; `node --test test/release-identity.test.mjs` → 2 tests / 2 pass / 0 fail; `git diff cc871c42 HEAD -- test/ e2e/` empty. |
| P2-2 | Quadruple prediction derived per file at the candidate tree; skip digest derived from the sealed 33-name reference + the three ± allowance lines | ✓ VERIFIED | Per-file footers re-measured 21 + 4 + 2 = 27 (`node --test` on the three files → tests 27/pass 27); independently re-derived the 34-name multiset digest from `skip-multiset-34.txt` → `7b68e6aa…` (exact match). |
| P2-3 | Predeclaration committed before invocation, never rewritten; gate row `candidateSha` equals its `candidate:` line | ✓ VERIFIED | `40511cb5` adds the file, 0 modifying commits; `git merge-base --is-ancestor 40511cb5 512c104c` true; both gate rows carry `candidateSha` = `cc871c42…` = the `candidate:` line. |
| P2-4 | Measured candidate is the version-bump commit; predeclaration is its `.planning`-only child; non-`.planning` diff candidate→HEAD empty at measurement and later | ✓ VERIFIED | `cc871c42` subject = bump; `git diff --name-only cc871c42 HEAD -- . ':!.planning'` empty; `git log --oneline cc871c42..HEAD -- . ':!.planning'` empty. |
| P2-5 | Gate runs exactly ONCE; its single row reports prediction, derived digest, allowance +2/−1, D-06 EMPTY, exit 0 ×4 | ✓ PASSED (override) | Row 2 of `178-EVIDENCE-MANIFEST.jsonl` has all of it (`allGreen: true`); row 1 is the preserved mismatch. Two rows only by owner authorization (override #2). |
| P2-6 | Sealed archive listing byte-identical before and after the run | ✓ VERIFIED | `cmp sealed-evidence.sha256 sealed-evidence.post.sha256` silent; both 4,516 lines. |
| P2-7 | No product byte moves after the candidate commit | ✓ VERIFIED | Non-`.planning` diff + log candidate→HEAD both empty; full-phase non-`.planning` delta vs phase start is exactly the four bump files. |
| P3-1 | `STATE.md` house standard reads the OBSERVED v3.28 quadruple with measured candidate SHA and derived digest | ✓ VERIFIED | `STATE.md:45-49` (copied from gate row, not retyped — matches manifest row 2 and the raw test footer). |
| P3-2 | REQUIREMENTS marks QUAL-04 complete; 9/9 bullets checked; traceability 9/9 Complete; coverage line arithmetic | ✓ VERIFIED | `grep -c '^- \[x\]'` → 9, `^- \[ \]` → 0; `QUAL-04 | Phase 178 | Complete`; coverage line "9/9 … corrected from the inherited 10/10". |
| P3-3 | 178-GATE.md carries an appended SC4 section without disturbing a rendered byte | ✓ VERIFIED | § SC4 present; `head -39 178-GATE.md` cmp-silent against `evidence/178-GATE.rendered.md` (39 lines). |
| P3-4 | Owner authorized the release after seeing the measured quadruple | ✓ VERIFIED | 178-GATE.md § Release — decision "Approve (go)" dated 2026-12-13; no tag existed at the checkpoint; tag object created afterwards. |
| P3-5 | Annotated tag `v3.28.0` on the pinned candidate, created only after `v3.28*` proven unused, pushed after the branch | ✓ VERIFIED | `cat-file -t` = `tag`; `^{commit}` = `cc871c42…`; exactly one `v3.28*`; live `git ls-remote` → `334d1c93…`; push order recorded (branch then `* [new tag]`). |
| P3-6 | Tagged tree's product bytes equal the measured tree's | ✓ VERIFIED | `git diff --stat 'v3.28.0^{commit}' cc871c42 -- . ':!.planning'` empty; candidate→HEAD non-`.planning` empty. |
| P4-1 | Tag-triggered CI run located by `headBranch == v3.28.0` (never recency); verdict recorded verbatim | ✓ VERIFIED | Live re-fetch: `{"status":"completed","conclusion":"failure","event":"push","headBranch":"v3.28.0"}`; jobs: docker-publish success, build failure, others success/skipped — byte-for-byte consistent with § Publish record. |
| P4-2 | v3.28 closure record with final quadruple, 9/9 disposition, tag SHA, publish record | ✓ VERIFIED | `.planning/v3.28-CLOSURE-RECORD.md` — measurement log, 9-row disposition, tag facts (`334d1c93`→`cc871c42`), publish record with disclosure. |
| P4-3 | ROADMAP closes Phase 178 (checkbox, 4/4, Complete+date) and STATE closes the milestone (complete, 3/3, 14/14) | ✓ VERIFIED | ROADMAP line 13 checkbox; `**Plans**: 4/4 plans complete`; `| 178. Gate Re-Freeze & Close | 4/4 | Complete | 2026-12-13 |`; STATE frontmatter `status: complete`, 3/3 phases, 14/14 plans. |
| P4-4 | No product/test/lint-config byte moved after the candidate; tag still resolves to it | ✓ VERIFIED | Diff/log empty (live); remote and local tag both `334d1c93…` → `cc871c42…`. |
| P4-5 | Audit-open reads empty across every named ledger at the close | ✓ VERIFIED | Fresh sweep: 167 `TERMINAL`; 175 `open: 0`; 177 0 open; REQUIREMENTS 9/9, 0 unchecked. |

**Score:** 28/28 truths verified (2 PASSED via owner-accepted override; 0 behavior-unverified).

### Deferred Items

None. The milestone is closed; no later phase exists to defer to.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `177-evidence/diagnostics/flk03-audit.mjs` | Hardened, keeps 3-verdict contract, read-only | ✓ VERIFIED | Header documents exactly the added guarantees; behavioural probes all pass; imports `node:` only. |
| `177-REVIEW-DISPOSITION.md` | 8 rows terminal, 0 open | ✓ VERIFIED | 0 open; resolution block present. |
| `177-SEED-RETIREMENT.md` | False archival claim corrected | ✓ VERIFIED | Six tracked files vs untracked seventh named. |
| `178-PREFLIGHT.md` | 5 sections incl. SC4 counts + freeze readiness | ✓ VERIFIED | All 5 headings present; counts quoted by GATE. |
| `evidence/rawrefs-177/` | 13 dirs, 26 files + MANIFEST.sha256 | ✓ VERIFIED | 13 dirs; MANIFEST 26 entries; ledger paths unrewritten. |
| `package.json` / `package-lock.json` / `CHANGELOG.md` / `test/release-identity.test.mjs` | 3.28.0, new section, literal + appended clause | ✓ VERIFIED | Versions 3.28.0 ×3; `## [3.28.0] — 2026-12-13`; zero `](` links in new section; appended clause present, history intact. |
| `178-PREDECLARATION.md` | Figures, digest, candidate, verdict enum, timestamps | ✓ VERIFIED | Candidate = `cc871c42…`; predicted 3654/3620/0/34; derived digest; two-branch enum. |
| `evidence/skip-allowance.txt` + `skip-reference/skip-multiset-34.txt` | Copy-forward allowance + sealed 34-name reference | ✓ VERIFIED | ± lines present; 34 names re-hash to `7b68e6aa…`; historical 33-name file untouched (only archive-move commit). |
| `evidence/178-EVIDENCE-MANIFEST.jsonl` | Gate rows at the candidate | ✓ VERIFIED | Exactly 2 `kind:"gate"` rows, both at `cc871c42…`; row 2 `allGreen: true`. |
| `evidence/gate-raw/<CAND>/` | 4 stdout + 4 stderr | ✓ VERIFIED | 8 files; all sha256 match row-2 `rawDigests`. |
| `178-GATE.md` + `evidence/178-GATE.rendered.md` | Instrument-rendered receipt + pre-append twin | ✓ VERIFIED | First 39 lines byte-identical; verdict/SC4/Release/Publish sections appended below. |
| `evidence/sealed-evidence.sha256` / `.post.sha256` | cmp-silent pair | ✓ VERIFIED | Identical, 4,516 entries. |
| `.planning/v3.28-CLOSURE-RECORD.md` | Final quadruple, 9/9, tag SHA, publish record | ✓ VERIFIED | Present and complete. |
| `.planning/STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` | Baseline rewrite, closure, QUAL-04 complete | ✓ VERIFIED | See truths R2/P3-1/P3-2/P4-3. |
| Annotated tag `v3.28.0` | On the measured candidate, pushed | ✓ VERIFIED | Local + remote `334d1c93…` → `cc871c42…`; unique. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| hardened check | MAJ-01/MAJ-02/MIN-03/MIN-04 defect | named fail strings | ✓ WIRED | Each forgery produces its named string (re-run). |
| `hunt.jsonl` sha256 | disposition record | `7e9f676d…` | ✓ WIRED | Recomputed sha matches. |
| `178-PREFLIGHT.md` § SC4 | `178-GATE.md` § SC4 | quoted counts | ✓ WIRED (citation off-by-one) | Counts match; the `sed -n '2p'` line citation is off by one (line 3), disclosed. |
| `npm version` | both lockfile version fields | atomic write | ✓ WIRED | All three read 3.28.0. |
| three ± allowance lines | observed skip diff | instrument reconciliation | ✓ WIRED | Digest re-derived from reference+allowance equals observed. |
| predeclaration `candidate:` | gate row `candidateSha` | one value, two records | ✓ WIRED | Both `cc871c42…`. |
| candidate non-`.planning` tree | HEAD's | `git diff --name-only … ':!.planning'` | ✓ WIRED | Empty at verification. |
| `sealed-evidence.sha256` | `.post.sha256` | `cmp` silence | ✓ WIRED | Silent. |
| gate row footer | `STATE.md` quadruple | copied, never retyped | ✓ WIRED | 3654/3620/0/34 identical. |
| tag object | measured candidate SHA | `v3.28.0^{commit}` | ✓ WIRED | Equal. |
| tag push | CI run with `headBranch == v3.28.0` | `gh run list` | ✓ WIRED | Live fetch confirms. |
| recorded verdict | live `gh` output | verbatim | ✓ WIRED | Match on conclusion + every job. |
| measured candidate | every commit after it | `.planning`-only | ✓ WIRED | Zero non-`.planning` commits. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `178-GATE.md` receipt | quadruple / digest | `evidence/gate-raw/<CAND>/test-stdout.txt` footer `ℹ tests 3654 … skipped 34` | Yes (capture sha matches manifest row 2) | ✓ FLOWING |
| `178-EVIDENCE-MANIFEST.jsonl` | rawDigests | actual capture files | Yes (all 8 sha256 recomputed equal) | ✓ FLOWING |
| `STATE.md` baseline | quadruple/candidate/digest | gate row of judgment | Yes (identical values) | ✓ FLOWING |
| `skip-multiset-34.txt` | digest | 34 names re-hashed | Yes (`7b68e6aa…`) | ✓ FLOWING |
| `v3.28-CLOSURE-RECORD.md` publish record | run id / job conclusions | live `gh` | Yes (re-fetched identical) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Identity gate green | `node --test test/release-identity.test.mjs` | tests 2 / pass 2 / fail 0 | ✓ PASS |
| Predicted per-file counts | `node --test test/pass-token.test.mjs test/eslint-config.test.mjs test/release-identity.test.mjs` | tests 27 / pass 27 / skipped 0 (21+4+2) | ✓ PASS |
| Validator accepts real ledger | `node …/flk03-audit.mjs` | `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0` | ✓ PASS |
| Skip digest derived from code | sha256 over sorted names of `skip-multiset-34.txt` | `7b68e6aa…` (match) | ✓ PASS |
| Raw captures ↔ manifest | `sha256sum gate-raw/<CAND>/*` vs row-2 `rawDigests` | All 8 identical | ✓ PASS |
| Tag integrity (live) | `git ls-remote --tags origin v3.28.0` | `334d1c93…` (== local) | ✓ PASS |
| Publish verdict (live) | `gh run view 49090966843 --json …` | conclusion failure; docker-publish success; build failure; headBranch v3.28.0 | ✓ PASS (matches record) |
| Byte freedom | `git diff --name-only <CAND> HEAD -- . ':!.planning'` + `git log …` | empty / empty | ✓ PASS |
| Predeclaration unrewritten | `git log --diff-filter=M -- 178-PREDECLARATION.md` | 0 commits | ✓ PASS |

### Probe Execution

The phase declares no `scripts/*/tests/probe-*.sh`; its probe-equivalents are the seven forgery fixtures and the real-ledger/diagnostic probes from plan 178-01 task 1. Re-executed by the verifier:

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| real ledger | `node …/flk03-audit.mjs` | exit 0, `AUDIT_HUNT_OK` | PASS |
| truncated ledger | fixture + validator | exit 1, `zero parseable rows` | PASS (refused) |
| all-corrupt ledger | fixture + validator | exit 1, `zero parseable rows` | PASS (refused) |
| duplicate outcome | fixture + validator | exit 1, `duplicate outcome runId` + `not 1:1` | PASS (refused) |
| outcome-before-intent | fixture + validator | exit 1, `outcome precedes its intent` | PASS (refused) |
| manifest mismatch | fixture (`attempted: 12`) | exit 1, `manifest attempted 12 disagrees with 13 intents` | PASS (refused) |
| emptied ledger + manifest | no ledger, manifest claims 13 | exit 1, never `AUDIT_HUNT_NOT_RUN` | PASS (refused) |
| >3 corrections | fixture | exit 1, `corrections exceed the cap of 3` | PASS (refused) |
| literal `hunt-diagnostic` | fixture | exit 0, `AUDIT_HUNT_OK`, `reclassified 1` | PASS |

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|----------------|-------------|--------|----------|
| QUAL-04 | 178-01, 178-02, 178-03, 178-04 | Gate re-frozen once at milestone close — new measured quadruple (prediction written before), house standard → v3.28 baseline, tag `v*` + docker-publish confirmed | ✓ SATISFIED | Quadruple measured 3654/3620/0/34 with pre-committed prediction; STATE baseline v3.28; `v3.28.0` annotated tag on the candidate; docker-publish job success (image published) with disclosed build-job lint caveat, owner-Accept-as-is. REQUIREMENTS bullet checked, traceability `Complete`. |

**Orphaned requirements:** none — REQUIREMENTS maps only QUAL-04 to Phase 178, and all four plans declare QUAL-04.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `package-lock.json` | 2087 | substring `XXX` inside a base64 `integrity` hash | ℹ️ Info | Not a debt marker; no TBD/FIXME/XXX in any phase-modified source or record. |
| `178-GATE.md` | 1 | H1 title `167-GATE` | ℹ️ Info | Inherited instrument title (175 template); content is 178's. Cosmetic. |
| — | — | Empty implementations / stub returns / hardcoded empty props | — | None applicable: this is a records-only phase; the only executable change (validator) is fully exercised. |

No unreferenced `TBD`/`FIXME`/`XXX` marker exists in any file modified by this phase.

### Human Verification Required

None. Every asserted behaviour was exercised by the verifier (validator probes, identity test, digest re-derivation, sha recomputation) or re-fetched live from git/GitHub. The two deviations from literal must-have wording were already decided by the owner in-session and are recorded as overrides.

### Gaps Summary

No gaps. Phase goal achieved: prediction-before-measurement, the measured quadruple, the v3.28 baseline rewrite, the release tag and published image, and the post-freeze byte-freedom all hold against the codebase, git history and live GitHub state.

Two caveats are carried as `warnings`, not gaps, because each is disclosed and owner-adjudicated in the phase record:

1. **Hygiene-axis asymmetry.** The judgment row's `lint: exit 0` was measured on the working tree that already contained the owner-authorized `.planning`-only fix `3c91fb01`; the tagged candidate tree predates it, so CI's `build` job fails `npm run lint`. The `docker-publish` job nevertheless concluded `success` and published the image. Owner disposition **Accept as-is** (2026-12-13), recorded verbatim. The quadruple, skip digest and D-06 evidence are unaffected (test bytes identical).
2. **Record-timestamp / citation nits.** The predeclaration's hand-authored `authoredAt` (08:07:30Z) post-dates its own commit (08:05:00Z) by ~2.5 min (precedence still holds topologically and vs the 08:18:11Z judgment); the 167-ledger TERMINAL line is at line 3, not the quoted line 2 (already recorded in 178-04-SUMMARY). Neither changes a verdict.

---

_Verified: 2026-12-13T10:00:50Z_
_Verifier: gsd-verifier_
