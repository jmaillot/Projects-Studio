---
phase: 178-gate-re-freeze-close
verified: 2026-12-13T12:57:51Z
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
  - "src/features/template-ui.js"
  - "test/release-identity.test.mjs"
covered_digest: "v2:sha256:48d1e03b9139292c8515d5f9ec236473c9ee637f07168bc7ac8bafe41d2e6f7e"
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
re_verification:
  previous_status: passed
  previous_score: 28/28
  gaps_closed: []
  gaps_remaining: []
  regressions: []
warnings:
  - "POST-CLOSE PRODUCT-BYTE DELTA (disclosed, not a phase gap): at current HEAD (`d080cf9b`) two commits AFTER the phase close changed one line each in `src/features/template-ui.js` — `97524174` (`esc()` on the template offset input value) and `cb011964` (`esc()` on the sibling subtask offset input, landed at 12:52:34Z DURING this refresh). Both are post-close maintenance on `main`, recorded in `178-GATE.md` § Post-close record corrections. The phase-scoped freeze (candidate → close commit `d9741322`) is empty and deterministically re-proved (`git diff --name-only cc871c42 d9741322 -- . ':!.planning'` → empty); the tag `v3.28.0`, the published image, the frozen quadruple and the skip digest are untouched. The unbounded literal reading of 'no work may move bytes' is, however, no longer true at HEAD — stated plainly rather than smoothed."
  - "HYGIENE-AXIS CAVEAT (disclosed, owner-Accept as-is): the judgment row's `commandExitCodes.lint: 0` was measured on the local working tree carrying the owner-authorized `.planning`-only fix `3c91fb01`, not on the tagged candidate tree. CI run 49090966843 (re-fetched live this pass) confirms the tagged tree fails `npm run lint` (`build` job failure); `docker-publish` succeeded. Product/test bytes are identical; the quadruple/digest/D-06 evidence transfers. Record: 178-GATE.md § Publish record, v3.28-CLOSURE-RECORD.md."
  - "PREDECLARATION TIMESTAMP NIT: the hand-authored `authoredAt` (2026-12-13T08:07:30Z) post-dates its own commit timestamp (`40511cb5` = 08:05:00Z) by ~2.5 min. Precedence over the measurement still holds topologically (`40511cb5` is an ancestor of run-1 commit `512c104c`) and chronologically (both precede the 08:18:11Z judgment)."
  - "167-LEDGER CITATION OFF-BY-ONE: `178-PREFLIGHT.md` § SC4 and `178-GATE.md` § SC4 quote `sed -n '2p'`, but the TERMINAL status line is at line 3 (line 2 blank). The verdict (TERMINAL ×8) holds; now recorded in `178-GATE.md` § Post-close record corrections (line 219) and in `178-04-SUMMARY.md`. The historical transcripts are not rewritten."
  - "CONCURRENT REPO ACTIVITY DURING THIS REFRESH: the working repo moved twice while this verification ran (`cb011964` at 12:52:34Z and `d080cf9b` at 12:53:01Z, both by a sibling session; an uncommitted edit to `177-VERIFICATION.md` was also present). This report is pinned to `HEAD = d080cf9b`. Both landed commits were re-checked against the must-haves: `cb011964` is a one-line `esc()` (no test-bearing file), and `d080cf9b` refines `177-SEED-RETIREMENT.md` in a way that keeps P1-3 true (branch history still preserves nothing of the untracked seed's content)."
---

# Phase 178: Gate Re-Freeze & Close — Verification Report

**Phase Goal:** The house standard is re-frozen exactly once at the milestone close — a new measured quadruple with a written prediction, the baseline updated to v3.28, and the release published — after which no work may move bytes.
**Verified:** 2026-12-13T12:57:51Z (snapshot `HEAD = d080cf9b`)
**Status:** passed
**Re-verification:** Yes — STALE REFRESH (#4682). Prior report was `passed` / 28/28 (2026-12-13T10:00:50Z); the covered set was re-checked against current bytes because record corrections (`f472f80f`, `672a7f09`) and product fixes (`97524174`, `cb011964`) landed after it.

## Goal Achievement

**Goal verdict:** achieved at the close, and it still holds. The house standard is re-frozen at the measured quadruple `3654 tests / 3620 pass / 0 fail / 34 skipped` (prediction committed at `40511cb5` before the invocation), `STATE.md` carries the v3.28 baseline, `v3.28.0` is an annotated tag on the measured candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7`, the `docker-publish` job published the image, and the close-window freeze (candidate → `d9741322`) contains zero non-`.planning` bytes. Two literal must-have clauses ("gate runs once / single row", "docker-publish run success") were met in an owner-authorized amended form; both authorizations are in the record (Overrides). Two post-close product fixes moved one line each after the freeze — disclosed below and in the phase record, with the frozen quadruple re-measured unchanged this pass.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| R1 | **ROADMAP SC1** — gate run once at close, quadruple predicted in writing before invocation, observed run matches exactly | ✓ PASSED (override) | `178-PREDECLARATION.md` added by `40511cb5`, 0 modifying commits, ancestor of run commit `512c104c`; judgment row matches on every axis. One honest-negative run + one owner-authorized re-run (override #1). |
| R2 | **ROADMAP SC2** — house standard rewritten to the NEW measured quadruple, superseding 3648/3614/0/34 | ✓ VERIFIED | `STATE.md:45-49` — 3654/3620/0/34, candidate `cc871c42…`, digest `7b68e6aa…`, "superseding the 3648/3614/0/34 v3.27 entering baseline". |
| R3 | **ROADMAP SC3** — `v*` tag per the tag rule; docker-publish confirmed success, verdict recorded verbatim | ✓ VERIFIED | `v3.28.0` → tag object `334d1c93…` → commit `cc871c42…` (local = remote). Live `gh run view 49090966843`: `headBranch v3.28.0`, conclusion `failure`, **`docker-publish: success`**, `build: failure` — every job matches § Publish record. |
| R4 | **ROADMAP SC4** — `audit-open` structurally empty after close | ✓ VERIFIED | Re-swept fresh: 167 ledger `TERMINAL` (line 3, 8 items); 175 `open: 0` / `total: 11`; 177 disposition 0 open rows; REQUIREMENTS 9 checked / 0 unchecked. |
| R5 | Honest-stop and owner-authorization chain faithfully recorded (D-07 / D-18 / D-21 / D-22) | ✓ VERIFIED | Run-1 mismatch with exact eslint error + STATE `blocked` + explicit no-repair, owner authorization verbatim before the re-run, D-21 no-tag checkpoint, D-18 verdict verbatim, owner Accept-as-is appended; closed plan never rewritten. |
| P1-1 | Validator refuses all seven history-rewrite/fail-open forgeries and still accepts the real 13-cell ledger and a literal `hunt-diagnostic` row with `reclassified` count | ✓ VERIFIED | Validator bytes unchanged since `3c91fb01` (i.e. identical to the bytes the prior pass exercised). Re-ran this pass: real ledger → `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0`; forgery re-runs (duplicate outcome → `duplicate outcome runId` + `not 1:1`; emptied ledger + manifest → `zero parseable rows`; corrupt → same) all exit 1 with their named strings; all seven named fail strings present in source. |
| P1-2 | Every row of `177-REVIEW-DISPOSITION.md` reads a terminal disposition | ✓ VERIFIED | `grep -cE '\*\*open\*\*\|acknowledged-open'` → `0`; resolution block present; 8 rows fixed/terminal. |
| P1-3 | `177-SEED-RETIREMENT.md` no longer asserts git history preserves the untracked seed | ✓ VERIFIED | Current wording (after post-close refinement `d080cf9b`): durability is scoped to the SIX tracked files deleted in `49e9d450`; the seventh seed "never entered a `refs/heads` commit … so branch git history preserves nothing of its content". The truth holds, and is now more precise than before. |
| P1-4 | 177 hunt ledger bytes unchanged; 177 verdict stands | ✓ VERIFIED | `sha256sum hunt.jsonl` = `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`; real-ledger validator green. |
| P1-5 | No product/test/lint-config byte moves in plan 178-01 | ✓ VERIFIED | `git diff --name-only 449b2a31… c63ec0bf… -- . ':!.planning'` → empty. |
| P2-1 | Five release-identity surfaces read 3.28.0 at the candidate and the identity test is green | ✓ VERIFIED | `package.json` / `package-lock.json` (root + `packages[""]`) = 3.28.0; `node --test test/release-identity.test.mjs` → 2/2 pass; `test/`, `e2e/`, `CHANGELOG.md`, both package files, `eslint.config.js` unchanged candidate→HEAD. |
| P2-2 | Quadruple predicted per file at the candidate tree; skip digest derived from sealed reference + the ± allowance lines | ✓ VERIFIED | Per-file footers 21 + 4 + 2 = 27 (`node --test` on the three files → 27/27). Digest re-derived twice: from `skip-multiset-34.txt` via the instrument's own `extractSkipNames`/`multisetDigest` → `7b68e6aa…`; and independently from a fresh full-suite stdout (same 34 names, same digest, multiset equal to the sealed reference). |
| P2-3 | Predeclaration committed before invocation, never rewritten; gate row `candidateSha` equals its `candidate:` line | ✓ VERIFIED | `git log --diff-filter=M` on the file → 0 commits; `40511cb5` is an ancestor of `512c104c`; both gate rows carry `candidateSha = cc871c42…` = the `candidate:` line. |
| P2-4 | Measured candidate is the version-bump commit; non-`.planning` diff candidate→HEAD empty at measurement and later | ✓ VERIFIED (phase window) | `cc871c42` subject = bump; diff to the close commit `d9741322` empty. Post-close product commits exist at HEAD — see the post-close delta below; they post-date the phase. |
| P2-5 | Gate runs exactly ONCE; its single row reports prediction, derived digest, allowance +2/−1, D-06 EMPTY, exit 0 ×4 | ✓ PASSED (override) | Manifest has exactly 2 `kind:"gate"` rows at the candidate; row 2 is `allGreen: true`, exits 0×4, 3654/3620/0/34, digest `7b68e6aa…`, `d06Attestation: EMPTY`; row 1 is the preserved mismatch. Override #2. |
| P2-6 | Sealed archive listing byte-identical before and after the run | ✓ VERIFIED | `cmp sealed-evidence.sha256 sealed-evidence.post.sha256` silent; both 4,516 entries. |
| P2-7 | No product byte moves after the candidate commit | ✓ VERIFIED (phase window) | Diff and log candidate→close commit both empty. Two post-close one-line fixes exist at current HEAD — disclosed, not phase work (see Warnings and Post-close delta). |
| P3-1 | `STATE.md` house standard reads the OBSERVED v3.28 quadruple, measured candidate SHA, derived digest | ✓ VERIFIED | `STATE.md:45-49`; values identical to manifest row 2 and to `gate-raw/<CAND>/test-stdout.txt` (`ℹ tests 3654 / pass 3620 / fail 0 / cancelled 0 / skipped 34`). |
| P3-2 | REQUIREMENTS marks QUAL-04 complete; 9/9 bullets; traceability 9/9 Complete; coverage line arithmetic | ✓ VERIFIED | `grep -c '^- \[x\]'` → 9, `^- \[ \]` → 0; `QUAL-04 | Phase 178 | Complete`; line 52 "Coverage: 9/9 … corrected from the inherited 10/10". |
| P3-3 | 178-GATE.md carries an appended SC4 section without disturbing a rendered byte | ✓ VERIFIED (at close) | At close commit `b9755fc1`, `head -39 178-GATE.md` is cmp-silent against `evidence/178-GATE.rendered.md` (re-proved via `git show b9755fc1:…`). The post-close H1 correction (`f472f80f`) now makes line 1 differ — deliberate, disclosed, record-only. |
| P3-4 | Owner authorized the release after seeing the measured quadruple | ✓ VERIFIED | 178-GATE.md § Release — "Approve (go)" dated 2026-12-13; no `v3.28*` tag existed at the checkpoint. |
| P3-5 | Annotated tag `v3.28.0` on the pinned candidate, created after `v3.28*` proven unused, pushed after the branch | ✓ VERIFIED | `cat-file -t` = `tag`; `^{commit}` = `cc871c42…`; exactly one `v3.28*`; live `ls-remote` = `334d1c93…`; push order recorded. |
| P3-6 | Tagged tree's product bytes equal the measured tree's | ✓ VERIFIED | Tag resolves to `cc871c42` itself, so the trees are identical by definition; `git describe --exact-match` names `v3.28.0`. |
| P4-1 | Tag-triggered CI run located by `headBranch == v3.28.0` (never recency); verdict recorded verbatim | ✓ VERIFIED | Live re-fetch this pass: `{"conclusion":"failure","headBranch":"v3.28.0"}`; jobs `build: failure`, `docker-publish: success`, `docker-build/wiki-fence/e2e: success`, two skipped — identical to § Publish record. |
| P4-2 | v3.28 closure record with final quadruple, 9/9 disposition, tag SHA, publish record | ✓ VERIFIED | `.planning/v3.28-CLOSURE-RECORD.md` — measurement log, 9/9 (5/5 reconciliation note), tag facts `334d1c93`→`cc871c42`, publish record + disclosed caveat. |
| P4-3 | ROADMAP closes Phase 178 (checkbox, 4/4, Complete+date); STATE closes the milestone (complete, 3/3, 14/14) | ✓ VERIFIED | ROADMAP line 13 checkbox `(completed 2026-12-13)`; `| 178. Gate Re-Freeze & Close | 4/4 | Complete | 2026-12-13 |`; STATE `status: complete`, progress `3/3 · 14/14 — CLOSED`. |
| P4-4 | No product/test/lint-config byte moved after the candidate; tag still resolves to it | ✓ VERIFIED (phase window) | Close-window diff empty (`cc871c42` → `d9741322`); tag still resolves to `cc871c42` (live). Post-close product delta disclosed in Warnings. |
| P4-5 | Audit-open reads empty across every named ledger at the close | ✓ VERIFIED | Fresh sweep: 167 `TERMINAL`; 175 `open: 0`; 177 0 open rows; REQUIREMENTS 9/9, 0 unchecked. |

**Score:** 28/28 truths verified (2 PASSED via owner-accepted override; 0 behavior-unverified).

### Post-close delta (what changed after the prior verification — evaluated honestly)

| Change | Commit | In scope of the phase? | Effect on the phase's must-haves |
|---|---|---|---|
| `178-GATE.md` H1 corrected (`167-GATE` → `178-GATE`) | `f472f80f` | No — post-close record correction, `.planning`-only | None. Resolves the prior pass's cosmetic H1 warning. P3-3's close-window cmp still holds at `b9755fc1`. |
| `178-GATE.md` § Post-close record corrections + knip/semgrep verdicts | `f472f80f`, `672a7f09` | No — record-only | None. The section is the disclosure mechanism this report relies on. |
| `src/features/template-ui.js:190` — `esc(e[f] ?? '')` | `97524174` | **No — product byte, post-tag on `main`** | None on the frozen measurement: `test/`, `e2e/`, package files and lint config are unchanged candidate→HEAD, so tests/pass/fail/skip are structurally fixed. Re-measured: 3654/3620/0/34, digest `7b68e6aa…`. Tag and published image untouched. |
| `src/features/template-ui.js:169` — `esc(s.dueOffsetDays ?? '')` (sibling site) | `cb011964` (landed mid-refresh) | **No — product byte, post-tag on `main`** | Same as above. Numeric values pass through `esc()` unchanged (`e2e/templates.spec.mjs:313` asserts `toHaveValue('2')`; e2e is a separate CI job, not the gate suite). |
| `177-SEED-RETIREMENT.md` wording refined (untracked seed body lives in a `refs/t3/…` checkpoint) | `d080cf9b` | No — a 177 artifact refinement | P1-3 still true, and more precise: branch history preserves nothing of that seed's content. |

**Verdict on the byte-freedom clause:** the phase's freeze is a close-window guarantee (D-16/D-19: every commit after the tag is `.planning`-only *for the phase*). It held and is deterministically attested (`git diff --name-only cc871c42 d9741322 -- . ':!.planning'` empty). Two later, separately motivated, disclosed one-line `esc()` hardenings are new maintenance work on `main`; they did not move the tag, the image, the quadruple, or any record. Recorded as a WARNING rather than a gap: no phase deliverable is missing, and reverting the hardening to "restore" byte-freedom would be the wrong fix.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `177-evidence/diagnostics/flk03-audit.mjs` | Hardened, 3-verdict contract, read-only | ✓ VERIFIED | Unchanged since `3c91fb01`; real-ledger probe green; 3 forgery re-runs refused with named strings. |
| `177-REVIEW-DISPOSITION.md` | 8 rows terminal, 0 open | ✓ VERIFIED | 0 open rows; resolution block present. |
| `177-SEED-RETIREMENT.md` | False archival claim corrected | ✓ VERIFIED | Six tracked files vs the untracked seventh (`refs/t3` checkpoint, not branch history). |
| `178-PREFLIGHT.md` | 5 sections incl. SC4 counts + freeze readiness | ✓ VERIFIED | `## SC4`, `## Validator hardening`, `## Changed-path inventory`, `## Byte classification`, `## Freeze readiness`. |
| `evidence/rawrefs-177/` | 13 dirs, 26 files + MANIFEST | ✓ VERIFIED | 13 dirs, 26 artifacts + MANIFEST.sha256 (26 entries). |
| `package.json` / `package-lock.json` / `CHANGELOG.md` / `test/release-identity.test.mjs` | 3.28.0, new section, literal + appended clause | ✓ VERIFIED | 3.28.0 ×3; `## [3.28.0] — 2026-12-13` on top with `## [3.27.0]` intact; identity test 2/2. |
| `178-PREDECLARATION.md` | Figures, digest, candidate, verdict enum, timestamps | ✓ VERIFIED | Candidate `cc871c42…`; predicted 3654/3620/0/34; derived digest `7b68e6aa…`; two-branch enum; 0 modifying commits. |
| `evidence/skip-allowance.txt` + `skip-reference/skip-multiset-34.txt` | Copy-forward allowance + sealed 34-name reference | ✓ VERIFIED | ± lines present; 34 names hash to `7b68e6aa…` (instrument functions); 33-name historical file untouched (only the archive-move commit). |
| `evidence/178-EVIDENCE-MANIFEST.jsonl` | Gate row(s) at the candidate | ✓ VERIFIED | Exactly 2 `kind:"gate"` rows, both `cc871c42…`; row 2 `allGreen: true`; ⚠️ the PLAN text says "one row" — the second row is the owner-authorized re-run (override #2, unchanged). |
| `evidence/gate-raw/<CAND>/` | 4 stdout + 4 stderr | ✓ VERIFIED | 8 files; all 8 sha256 equal row-2 `rawDigests` (recomputed). Footer: `ℹ tests 3654 / pass 3620 / fail 0 / cancelled 0 / skipped 34`. |
| `178-GATE.md` + `evidence/178-GATE.rendered.md` | Instrument-rendered receipt + pre-append twin | ✓ VERIFIED | Head-39 cmp-silent **at close** (`b9755fc1`); post-close H1 differs (disclosed). |
| `evidence/sealed-evidence.sha256` / `.post.sha256` | cmp-silent pair | ✓ VERIFIED | Identical, 4,516 entries. |
| `.planning/v3.28-CLOSURE-RECORD.md` | Final quadruple, 9/9, tag SHA, publish record | ✓ VERIFIED | Present and complete (D-23 `5/5`→`9/9` reconciliation recorded). |
| `.planning/STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` | Baseline rewrite, closure, QUAL-04 complete | ✓ VERIFIED | See R2 / P3-1 / P3-2 / P4-3. |
| Annotated tag `v3.28.0` | On the measured candidate, pushed | ✓ VERIFIED | Local + remote `334d1c93…` → `cc871c42…`; unique; describe-exact. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| hardened check | MAJ-01/MAJ-02/MIN-03/MIN-04 defect | named fail strings | ✓ WIRED | Strings present; three forgery re-runs hit them. |
| `hunt.jsonl` sha256 | disposition record | `7e9f676d…` | ✓ WIRED | Recomputed sha matches. |
| `178-PREFLIGHT.md` § SC4 | `178-GATE.md` § SC4 | quoted counts | ✓ WIRED (citation off-by-one) | Counts match; line citation off by one, disclosed in the GATE's post-close corrections. |
| `npm version` | both lockfile version fields | atomic write | ✓ WIRED | All three read 3.28.0. |
| three ± allowance lines | observed skip diff | instrument reconciliation | ✓ WIRED | Fresh run's 34-name multiset equals the sealed reference exactly. |
| predeclaration `candidate:` | gate row `candidateSha` | one value, two records | ✓ WIRED | Both `cc871c42…`. |
| candidate non-`.planning` tree | close commit's | `git diff --name-only … ':!.planning'` | ✓ WIRED | Empty at close. |
| `sealed-evidence.sha256` | `.post.sha256` | `cmp` silence | ✓ WIRED | Silent. |
| gate row footer | `STATE.md` quadruple | copied, never retyped | ✓ WIRED | 3654/3620/0/34 identical. |
| tag object | measured candidate SHA | `v3.28.0^{commit}` | ✓ WIRED | Equal. |
| tag push | CI run with `headBranch == v3.28.0` | `gh run list` | ✓ WIRED | Live fetch confirms. |
| recorded verdict | live `gh` output | verbatim | ✓ WIRED | Match on conclusion + all seven jobs. |
| measured candidate | every commit to the close | `.planning`-only | ✓ WIRED | Zero non-`.planning` commits. Post-close commits are after the phase (Warnings). |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `178-GATE.md` receipt | quadruple / digest | `evidence/gate-raw/<CAND>/test-stdout.txt` footer `ℹ tests 3654 … skipped 34` | Yes (capture sha matches manifest row 2) | ✓ FLOWING |
| `178-EVIDENCE-MANIFEST.jsonl` | rawDigests | actual capture files | Yes (all 8 sha256 recomputed equal) | ✓ FLOWING |
| `STATE.md` baseline | quadruple / candidate / digest | gate row of judgment | Yes (identical values) | ✓ FLOWING |
| `skip-multiset-34.txt` | digest | 34 names through the instrument's own `multisetDigest` | Yes (`7b68e6aa…`), and equal to a fresh real run's multiset | ✓ FLOWING |
| `v3.28-CLOSURE-RECORD.md` publish record | run id / job conclusions | live `gh` | Yes (re-fetched identical) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| **Full suite at HEAD (frozen quadruple re-measured)** | `npm test` | exit 0 · `ℹ tests 3654 / pass 3620 / fail 0 / cancelled 0 / skipped 34` · duration 576,890 ms | ✓ PASS |
| **Skip multiset of the fresh run** | `extractSkipNames` + `multisetDigest` (instrument) over the run's stdout | 34 names → `7b68e6aa…`; multiset equal to `skip-multiset-34.txt` | ✓ PASS |
| Identity gate green | `node --test test/release-identity.test.mjs` | tests 2 / pass 2 / fail 0 | ✓ PASS |
| Predicted per-file counts | `node --test test/pass-token.test.mjs test/eslint-config.test.mjs test/release-identity.test.mjs` | tests 27 / pass 27 / skipped 0 (21+4+2) | ✓ PASS |
| Validator accepts real ledger | `node …/flk03-audit.mjs` | `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0` | ✓ PASS |
| Lint + format at HEAD | `npm run lint` · `npm run format:check` | both exit 0 | ✓ PASS |
| Raw captures ↔ manifest | sha256 of all 8 `gate-raw/<CAND>/*` vs row-2 `rawDigests` | 8/8 identical | ✓ PASS |
| Tag integrity (live) | `git ls-remote --tags origin v3.28.0` | `334d1c93…` (== local); unique `v3.28*` | ✓ PASS |
| Publish verdict (live) | `gh run view 49090966843 --json …` | conclusion failure; docker-publish success; build failure; headBranch v3.28.0 | ✓ PASS (matches record) |
| Byte freedom at close | `git diff --name-only cc871c42 d9741322 -- . ':!.planning'` | empty | ✓ PASS |
| Byte delta at HEAD | same diff to HEAD | `src/features/template-ui.js` only (post-close, disclosed) | ⚠️ DISCLOSED |
| Predeclaration unrewritten | `git log --diff-filter=M -- 178-PREDECLARATION.md` | 0 commits | ✓ PASS |

### Probe Execution

The phase declares no `scripts/*/tests/probe-*.sh`. Its probe-equivalents are the validator's forgery fixtures. Re-executed this pass against the current validator bytes:

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| real ledger | `node …/flk03-audit.mjs` | exit 0, `AUDIT_HUNT_OK` | PASS |
| duplicate outcome | base ledger + duplicated outcome row | exit 1, `duplicate outcome runId` + `13 intents vs 14 outcomes` | PASS (refused) |
| emptied ledger + manifest | zero-byte ledger, manifest claims 13 | exit 1, `zero parseable rows … NOT an honest absence` | PASS (refused) |
| all-corrupt ledger | garbage lines | exit 1, `zero parseable rows … NOT an honest absence` | PASS (refused) |

The remaining four forgeries (truncated, outcome-before-intent, manifest-disagreement, >3 corrections) were last exercised by the prior pass against a validator that is byte-identical today (`git log` shows no change since `3c91fb01`), and each named fail string is present in the source.

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|----------------|-------------|--------|----------|
| QUAL-04 | 178-01, 178-02, 178-03, 178-04 | Gate re-frozen once at milestone close — new measured quadruple (prediction written before), house standard → v3.28 baseline, tag `v*` + docker-publish confirmed | ✓ SATISFIED | Quadruple 3654/3620/0/34 with pre-committed prediction; STATE baseline v3.28; `v3.28.0` annotated tag on the candidate; docker-publish job success (image published) with the disclosed build-job lint caveat, owner-Accept-as-is. REQUIREMENTS bullet checked, traceability `Complete`, coverage 9/9. |

**Orphaned requirements:** none — REQUIREMENTS maps only QUAL-04 to Phase 178, and all four plans declare QUAL-04.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `package-lock.json` | 2087 | substring `XXX` inside a base64 `integrity` hash | ℹ️ Info | Not a debt marker; no TBD/FIXME/XXX in any phase-modified source or record. |
| `src/features/template-ui.js` | 169, 190 | the two post-close `esc()` fixes have no unit test; the only assertion is `e2e/templates.spec.mjs:313` (`toHaveValue('2')`, a numeric value `esc()` leaves unchanged) | ℹ️ Info | Out of phase scope; flagged so the hardening's coverage is visible rather than assumed. |

No unreferenced `TBD`/`FIXME`/`XXX` marker exists in any file modified by this phase. The prior pass's cosmetic H1 anti-pattern (`167-GATE` title) is now fixed by `f472f80f`.

### Advisory (New Scope, Unevidenced)

None.

### Human Verification Required

None. Every asserted behaviour was exercised by the verifier (fresh full-suite run, validator probes, identity test, digest re-derivation, sha recomputation) or re-fetched live from git/GitHub. The two deviations from literal must-have wording were already decided by the owner in-session and are recorded as overrides; the post-close byte delta is disclosed and quantified, not adjudicated here.

### Gaps Summary

No gaps. Phase goal achieved: prediction-before-measurement, the measured quadruple, the v3.28 baseline rewrite, the release tag and published image, and the close-window byte-freedom all hold against the codebase, git history and live GitHub state.

Two caveats are carried as `warnings`, not gaps, because each is disclosed and owner-adjudicated (or post-close and disclosed in the phase's own record):

1. **Post-close product-byte delta.** Two one-line `esc()` hardenings (`97524174`, `cb011964`) landed on `main` after the close, disclosed in `178-GATE.md` § Post-close record corrections. The close-window freeze held (`cc871c42` → `d9741322` empty), the tag and image are untouched, and the frozen quadruple + skip digest were re-measured unchanged this pass (`npm test` → 3654/3620/0/34, digest `7b68e6aa…`). Stated plainly: the unbounded reading of "no work may move bytes" no longer holds at HEAD.
2. **Hygiene-axis asymmetry (owner Accept as-is).** The judgment row's `lint: exit 0` was measured on the working tree carrying `.planning`-only fix `3c91fb01`; the tagged tree predates it, so CI's `build` job fails lint while `docker-publish` succeeded. The quadruple, skip digest and D-06 evidence are unaffected. The predeclaration timestamp nit and the 167-ledger line-3 citation belong to the same "disclosed, not smoothed" bucket.

---

_Verified: 2026-12-13T12:57:51Z (snapshot `HEAD = d080cf9b`)_
_Verifier: gsd-verifier_
