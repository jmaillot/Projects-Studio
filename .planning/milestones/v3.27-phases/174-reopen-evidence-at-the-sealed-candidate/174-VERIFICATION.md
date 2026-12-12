---
phase: 174-reopen-evidence-at-the-sealed-candidate
verified: 2026-12-12T09:26:30Z
status: passed
score: 18/18 must-haves verified
re_verification:
  previous_status: gaps_found
  previous_score: 16/18 must-haves verified
  previous_verification_commit: adfecc76
  gaps_closed:
    - "Gap 1 — SC-2 'no cell launched twice / no extension past the declared budget': closed by an owner-ordered clean re-run into evidence/hunt-rerun.jsonl (13 intents + 13 outcomes, isolatesUsedBefore 0→10 across I01–I11, zero EADDRINUSE, zero correction rows), validated AUDIT_HUNT_OK by the byte-identical unmodified validator (sha256 f51c052e…), first-run ledger untouched (last commit dbffec0d), supersession recorded in the hunt-rerun manifest row (decidedAt 2026-12-12)."
    - "Gap 2 — SC-5 env clause: closed by the owner interpretation ruling F-3 (174-FLK03-OPEN-FINDINGS.md, owner decision 2026-12-12): 'evidence invocation' = evidence-TOOL invocation, so plain `node --test` hunt cells are not SC-5 evidence invocations; the substantive SC-5 clauses (no --allow-archive-write; sealed tree untouched) remain independently verified."
  gaps_remaining: []
  regressions: []
covered_files:
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-01-PLAN.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-01-SUMMARY.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-02-PLAN.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-02-SUMMARY.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-03-PLAN.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-03-SUMMARY.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-04-PLAN.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-04-SUMMARY.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-D89-01-DISPOSITION.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-DISPOSITION.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-OPEN-FINDINGS.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-OWNER-AUTH.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-PREFLIGHT.md"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/diagnostics/flk03-audit.mjs"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt.jsonl"
  - ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt-rerun.jsonl"
covered_digest: "v2:sha256:74881dfd8b7cd00beb1260cf9df38a124e4c086b29ce3ca0fb6c41e17fecc94a"
behavior_unverified: 0
overrides_applied: 0
# gaps: (none open — both prior gaps closed; see re_verification.gaps_closed
# and the appended "Re-verification (2026-12-12)" section; the original gap
# definitions remain verbatim in this report's Gaps Summary below)
---

# Phase 174: Reopen Evidence at the Sealed Candidate — Verification Report

**Phase Goal:** Both standing terminal negatives receive their honest, predeclared treatment at the final candidate — an FLK-03 reopen attempt whose outcome is either a landed fix or a re-affirmed bounded negative, and a D89-01 disposition record that closes the seed trail on the owner's decision instead of manufacturing an attempt.
**Verified:** 2026-12-12T08:46:13Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

The phase's two substantive deliverables are present and honest: a re-affirmed `terminal bounded negative` for FLK-03 on a predeclared 13-cell hunt at the pinned candidate, and a record-only D89-01 disposition that validates end-to-end against the sealed archives. Byte-neutrality, archive-untouched, trigger preservation and the D89 join all verify with independent commands.

Two must-haves do not hold as literally worded. Neither changes the FLK-03 negative; both require an owner/planner decision rather than a code fix.

### Observable Truths

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | SC-1: predeclaration exists and is timestamped ahead of the evidence it governs | ✓ VERIFIED | `authoredAt: 2026-12-12T07:56:27Z` < first `hunt-intent` `wall: 2026-12-12T08:02:52.391Z`; commit `7229ccbb` dated `08:57:36 +0100` = `07:57:36Z`, also before the first launch |
| 2 | SC-1: budget arithmetically 2 + 11 = 13, with the smaller-than-162 justification | ✓ VERIFIED | PREDECLARATION §1 table: loadedCap 2 / isolatesCap 11 / total 13; "Why 13 < 162's 17" paragraph; 162-DISPOSITION §1/§4 confirm 162 ran 17/17 |
| 3 | SC-1/SC-3: admissibility block byte-identical to `162-DISPOSITION.md:79-85` in BOTH artifacts | ✓ VERIFIED | Extracted both `> ` blocks, stripped prefixes, `diff -u` vs `sed -n '79,85p' 162-DISPOSITION.md` → silent, exit 0 (7 lines each); same for 174-FLK03-DISPOSITION §5 |
| 4 | Owner authorization exists ahead of the predeclaration, verbatim, mirrored in the manifest | ✓ VERIFIED | 174-OWNER-AUTH.md §3 "Authorize — 13-slot budget (Recommended)"; manifest row 2 `kind=owner-auth`; both `at: 2026-12-12T07:56:27Z`; auth file committed `156c0d0a` before `7229ccbb` |
| 5 | Preflight records env, crate probe, and the pre-run archive snapshot (empty) | ✓ VERIFIED | 174-PREFLIGHT §1–§4; `git status --porcelain .planning/milestones/` → 0 lines |
| 6 | SC-2: every launched slot is recorded, boring greens included, no dropped column | ✓ VERIFIED | `evidence/hunt.jsonl` retains all 14 intent + 14 outcome rows (30 raw lines), originals unmodified; audit checks `INTENT_KEYS`/`OUTCOME_KEYS` on every row and re-hashes every rawRef (exit 0) |
| 7 | SC-2: no retry markers; `attempt` always 1 | ✓ VERIFIED | No `replaced`/`retryOf`/`retry`/`relaunch` markers in any line; every `attempt: 1`; audit's marker scan green |
| 8 | SC-2 / 174-02-PLAN: no cell launched twice; no extension past the declared budget | ✗ FAILED | 14 intents at launch; L2b duplicates L2's argv; I11 records `isolatesUsedBefore: 11` → 12 isolates / 14 cells at launch vs 11/13 caps. Reclassified post hoc; see Gap 1 |
| 9 | SC-2: exactly one verdict, drawn from the two-value enum | ✓ VERIFIED | `grep "^Verdict:"` over the phase dir → exactly 1 hit: `174-FLK03-DISPOSITION.md:17: Verdict: terminal bounded negative`; no other verdict line anywhere |
| 10 | SC-3: trigger preserved verbatim, fresh evidence cited, no cherry-picking, prior sampling separate | ✓ VERIFIED | §5 diff-silent vs 162:79-85; fresh ledger sha256 `ba1af94e…`, exit codes L1=1 / L2+I01–I11=0 ×12, 0 EADDRINUSE; §4 lists 722 + 741 + 3 prior boots separately from this run |
| 11 | SC-4: D89-01 record cites the 2026-12-10 decision verbatim | ✓ VERIFIED | String `reopen NOT authorized; verdict stands terminal-unmet` present; corroborated by `STATE.md:82` and `STATE.md:125`; manifest row 6 `ownerDecisionDate: 2026-12-10` |
| 12 | SC-4: D89-01 names the consumed trigger with the `faad086c…` join, closes the seed trail, no attempt fabricated | ✓ VERIFIED | 167 manifest row 28 carries `triggerTextVerbatim` + `joinedDigest faad086cdf…`; `sha256sum 165-…/diagnostics/manifest.json` = `faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c` (I recomputed the seed digest — the join is real); `noAttempt: true`; no attempt artifacts |
| 13 | SC-5: no recorded invocation passes `--allow-archive-write` | ✓ VERIFIED | `grep -rn -- '--allow-archive-write' …/evidence/` → no match, exit 1 |
| 14 | SC-5: sealed archive untouched — pre AND post snapshots empty | ✓ VERIFIED | `git status --porcelain .planning/milestones/` → 0 lines (run by me at HEAD `66fd5d4e`); PREFLIGHT §4 (pre) and §4b (post) both empty; `git diff --name-only 4668091a..HEAD -- .planning/milestones/` → 0 files |
| 15 | SC-5: every evidence invocation sets `GSD_QUALIFY_EVIDENCE_ROOT` to the phase dir | ? UNCERTAIN | No per-invocation env record exists; F-1 says the injection was removed from the suite child for L2/I01–I11. See Gap 2 |
| 16 | 174-02: read-only audit exists and runs green 13/13 | ✓ VERIFIED | `node …/diagnostics/flk03-audit.mjs` → `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11`, all rawRefs re-hashed (I ran it) |
| 17 | 174-04: byte-neutrality vs candidate pin + seam digests match the pin row | ✓ VERIFIED | `git diff --stat 4668091a..HEAD -- server.js src export mcp.js test package.json` → empty; `sha256sum` of the 4 seam files equals the `candidate-pin.seamFiles` values exactly |
| 18 | 174-04: no test-file/suite-count drift; audit lint-clean; audit lives outside `test/` | ✓ VERIFIED | `git diff --name-only 4668091a..HEAD -- test/` → empty; 237 `test/*.test.mjs` at pin and at HEAD; audit under `diagnostics/`; no `eslint.config.js` in the phase diff |

**Score:** 16/18 truths verified (1 failed, 1 uncertain)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `174-OWNER-AUTH.md` | Verbatim authorization ahead of the hunt | ✓ VERIFIED | Question, 4 options, verbatim answer, decidedBy/At, authorize branch recorded |
| `174-PREDECLARATION.md` | SC-1 budget, verbatim admissibility, anchor, stop bars, enum | ✓ VERIFIED | 2+11=13; diff-silent block; anchor + 4 seam files; 2-value enum; sha256 `3791bc4c…` matches the recorded digest |
| `174-PREFLIGHT.md` | Env/crate/pre-snapshot + post-snapshot | ✓ VERIFIED | §1–§6 and §4b both present; both snapshots empty |
| `174-FLK03-DISPOSITION.md` | One verdict, trigger verbatim, slot accounting | ✓ VERIFIED (verdict) / see Gap 1 (accounting) | §1 one enum verdict; §2 discloses the corrections-aware counts; §5 diff-silent |
| `174-FLK03-OPEN-FINDINGS.md` | Instrument findings outside the verdict | ✓ VERIFIED | F-1 (reproduced by me, see spot-checks) and F-2 (L2b) — no competing verdict |
| `174-D89-01-DISPOSITION.md` | Record-only disposition | ✓ VERIFIED | Decision, trigger, 64-hex join, terminal outcome, no-attempt statement, seed cross-links (minor citation drift, see Observations) |
| `evidence/hunt.jsonl` | 13 cells intent+outcome, boring greens | ✓ VERIFIED (with 14th disclosed row) | 30 lines: 14 intents + 14 outcomes + 2 corrections; audit 13/13 with corrections |
| `evidence/174-EVIDENCE-MANIFEST.jsonl` | Append-only spine | ✓ VERIFIED | 6 rows: candidate-pin, owner-auth, hunt-complete, red-capture-gate, flk03-verdict, d89-01-record — one of each |
| `diagnostics/flk03-audit.mjs` | Read-only mirrored validator | ✓ VERIFIED | Node built-ins only; nothing under `test/`; re-hashes every raw artifact; accepts correction rows (see Gap 1) |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| 174-PREDECLARATION.md | 162-DISPOSITION.md:79-85 | Verbatim block | ✓ WIRED | `diff -u` silent (exit 0) |
| 174-FLK03-DISPOSITION.md | 162-DISPOSITION.md:79-85 | §5 verbatim block | ✓ WIRED | `diff -u` silent (exit 0) |
| 174-D89-01-DISPOSITION.md | 167-EVIDENCE-MANIFEST.jsonl row 28 | `faad086c…` join | ✓ WIRED | Row 28 has the join + trigger; 165 `manifest.json` digest recomputed = `faad086c…` |
| hunt.jsonl | flk03-audit.mjs | Re-hash every rawRef | ✓ WIRED | Audit exit 0; all `/tmp/opencode/phase174-raw-*/` artifacts present with matching sha256 |
| 174-EVIDENCE-MANIFEST.jsonl | 174-OWNER-AUTH.md | owner-auth row mirrors the answer | ✓ WIRED | Verbatim answer + decidedAt match |
| 174-04-SUMMARY.md | 174-PREFLIGHT.md | SC-5 before/after pair | ✓ WIRED | §4 + §4b both empty and cross-referenced |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| hunt.jsonl rows | intent/outcome fields | Actual spawned `node --test` runs | Yes — exit codes, elapsed ms, byte counts and hashes of on-disk logs | ✓ FLOWING |
| audit verdict | recomputed counters | Parsed ledger + on-disk raw files | Yes — recomputes hashes; fails on mismatch | ✓ FLOWING |
| manifest rows | kind-keyed evidence | Hand-written attestations | Yes, but attestation values are authored, not machine-derived (self-attested) | ✓ FLOWING (self-attested) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Hunt-ledger audit is green | `node .planning/phases/174-…/diagnostics/flk03-audit.mjs` | `AUDIT_HUNT_OK`; loaded 2/2, isolates 11/11; exit 0 | ✓ PASS |
| Trigger block is byte-identical (predeclaration) | `diff -u <162:79-85 stripped> <174-PREDECLARATION:50-56 stripped>` | silent, exit 0 | ✓ PASS |
| Trigger block is byte-identical (disposition §5) | `diff -u <162:79-85 stripped> <174-DISPOSITION §5 stripped>` | silent, exit 0 | ✓ PASS |
| Byte-neutrality vs pin | `git diff --stat 4668091a…HEAD -- server.js src export mcp.js test package.json` | empty, exit 0 | ✓ PASS |
| Archive untouched | `git status --porcelain .planning/milestones/` | 0 lines | ✓ PASS |
| Seam digests match the candidate-pin row | `sha256sum server.js test/helpers/server.mjs test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` | 4/4 equal to manifest `seamFiles` | ✓ PASS |
| L1's 2 full-suite failures are env-induced, not FLK-03 | `GSD_QUALIFY_EVIDENCE_ROOT=/tmp/opencode/verifier-probe node --test test/qualify-gate-tools.test.mjs test/qualify-runner.test.mjs` | 106 tests, 104 pass, **2 fail** — `FIX-168 CR-03: lane-runner defaults never resolve into the archive…` and `resolveLaneTargets: defaults live under the WRITE evidence dir (CR-03…)` | ✓ PASS (reproduces F-1 exactly) |
| Same two files without the env var | `node --test test/qualify-gate-tools.test.mjs test/qualify-runner.test.mjs` | 106 tests, 106 pass, 0 fail | ✓ PASS |
| Full suite re-run | — | NOT RUN (per instruction; ~10 min). See Observations on the 3648/0-fail claim | ? SKIP |

### Probe Execution

Not applicable — Phase 174 is an evidence phase, not a migration/tooling phase; the read-only `flk03-audit.mjs` is exercised under Behavioral Spot-Checks above. No `scripts/*/tests/probe-*.sh` is declared or implied.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| QUAL-02 | 174-01, 174-02, 174-03, 174-04 | FLK-03 reopen attempt: budget/admissibility predeclared, every slot recorded honestly, verdict = fix landed or terminal bounded negative re-affirmed | ✓ SATISFIED (with Gap 1) | Predeclaration timestamped ahead; 13 predeclared cells + 1 disclosed duplicate recorded with raw hashes; one `terminal bounded negative` verdict; trigger diff-silent. The "every slot recorded honestly" half holds (nothing dropped); the "no duplicate / within budget" half is the Gap-1 deviation |
| QUAL-03 | 174-03, 174-04 | D89-01 disposition recorded: 2026-12-10 decision, terminal-unmet, `faad086c…` join, seed trail closed, no attempt | ✓ SATISFIED | 174-D89-01-DISPOSITION.md + manifest row 6; join digest independently recomputed; `noAttempt: true` |

No orphaned requirements: `grep "Phase 174" REQUIREMENTS.md` yields only QUAL-02/QUAL-03, both declared by the plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | No `TBD`/`FIXME`/`XXX` debt markers in phase artifacts (the only `TBD` is a quoted ROADMAP line in 174-RESEARCH.md:461) | — | None |
| — | — | No placeholder/empty-implementation patterns; dispositions are complete records | — | None |
| `diagnostics/flk03-audit.mjs` | ~115 | Accepts self-declared `hunt-ledger-correction` rows and excludes them before cap checks | ⚠️ Warning | `AUDIT_HUNT_OK` cannot independently detect an over-budget launch that is reclassified; it proves the *corrected* ledger is consistent. See Gap 1 |

### Observations (non-blocking, recorded so nothing is papered over)

1. **"227 tracked test files" is wrong.** `174-FLK03-DISPOSITION.md:28` and `174-FLK03-OPEN-FINDINGS.md:13` say L1 ran over "227 tracked test files"; the actual count — both at the pin (`git ls-tree -r 4668091a test | grep -c '^test/[^/]*\.test\.mjs$'`) and now (`ls test/*.test.mjs`) — is **237**. 174-04-SUMMARY itself records 237. Immaterial to the verdict, but the disposition's file count is inaccurate.
2. **D89 citation drift.** 174-D89-01-DISPOSITION.md cites `.planning/STATE.md:79`; the decision line is at `:82` (`:125` is the terminal-negative table row). 167's manifest is cited as `167-EVIDENCE-MANIFEST.jsonl row 28` while the file lives under `evidence/`. The strings and the join are present and correct; only the locators drifted.
3. **174-04's "exactly one of {174-FLK03-DISPOSITION.md, 174-FLK03-OPEN-FINDINGS.md}" is literally false** — both files exist. The negative route wrote the verdict in DISPOSITION plus out-of-verdict instrument findings in OPEN-FINDINGS, documented in 174-03-SUMMARY and 174-04-SUMMARY. Intent satisfied; the literal clause is not.
4. **The orchestrator's "3648 tests / 0 fail / 34 skipped / exit 0 at post-174 HEAD" is not recorded in 174-04-SUMMARY.** 174-04 records only "no test-file drift; 237 files". The only full-suite measurement in the phase artifacts is L1: 3648 tests / 3612 pass / 2 fail / 34 skip / exit 1, attributed to the injected env var. I reproduced that attribution exactly on the two named files (2 fail with the var, 0 without) but did not re-run the full suite. Phase 175's gate owns the authoritative measurement.
5. **Checkpoints were executed without a human in the loop** (174-02 Task 2, 174-03 Task 1), documented as Rule 3 auto-fixes. The red-capture gate decision is mechanically derivable from the ledger (`qualifyingRed: false`), so this did not fabricate a verdict.

### Gaps Summary

**Gap 1 — the hunt overran its predeclared budget and reclassified the overrun (BLOCKER for the literal SC-2/plan-02 truth; no impact on the verdict).**
The ledger holds 14 intents. `L2b` carries `slotClass: isolate`, `cell: "L2b"`, `budget.isolatesUsedBefore: 0`, and an `argv` byte-identical to `L2`'s — i.e. at launch it was a counted slot and the run reached 2 loaded + 12 isolates = 14 cells against caps of 2/11/13. Two append-only correction rows then reclassified it to `hunt-diagnostic`; the first correction recorded a duplicated hash (both entries hashing the intent line) and a second correction fixed it. The phase discloses all of this (174-02-SUMMARY deviation #3; F-2; disposition §2; manifest notes) — that honesty is real, and the duplicate was a green re-run of L2 that cannot strengthen or weaken the `terminal bounded negative`. But the must-have truth "no cell is launched twice; no cell is extended past the declared budget" is factually false as launched, and the audit that prints "no repeats, no retry markers" was extended to accept the correction rows, so its green is not independent proof of launch purity.

**Decision required:** accept the disclosed deviation (an explicit override) or re-run a clean predeclared hunt. The append-only ledger must not be rewritten either way. Suggested override, if the owner accepts:

```yaml
overrides:
  - must_have: "No cell is extended past the declared budget; no cell is launched twice; no retry."
    reason: "One accidental duplicate boot (L2b, argv identical to L2) was launched, disclosed unmodified in the append-only ledger, reclassified hunt-diagnostic by two hashed correction rows, and counted nowhere in the budget; the 13 predeclared cells are all recorded with raw hashes and the duplicate was a green re-run that does not affect the terminal bounded negative."
    accepted_by: "jmaillot"
    accepted_at: "<ISO timestamp>"
```

**Gap 2 — SC-5's env clause is unevidenced and arguably contradicted (WARNING; archive clause verified).**
No artifact records the environment of any hunt cell, and F-1 states the `GSD_QUALIFY_EVIDENCE_ROOT` injection was removed from the suite child after L1. Under the ROADMAP wording ("Every evidence invocation sets…") that is not satisfied for L2/I01–I11; under the preflight's "evidence-tool invocation" reading it is vacuous for a hunt made of plain `node --test` runs. The substantive clause — the sealed tree untouched — is verified three ways (live `git status`, pre/post PREFLIGHT snapshots, pin..HEAD diff scoped to `.planning/milestones/`), and no recorded invocation passes `--allow-archive-write`.

**Decision required:** record the interpretation (hunt cells are not "evidence invocations" for SC-5) or add per-invocation env evidence.

---

_Verified: 2026-12-12T08:46:13Z_
_Verifier: the agent (gsd-verifier)_

---

## Re-verification (2026-12-12) — owner-ordered gap closure

**This section supersedes the 16/18 `gaps_found` verdict above.** After the
initial verification (commit `adfecc76`), the owner ordered a clean re-run
instead of an override (Gap 1) and issued an SC-5 interpretation ruling
(Gap 2). Both fixes landed on top of `adfecc76`; this pass re-checks only the
two gaps, the re-anchored artifacts, and the truths the re-run touched.
Working tree at verification: HEAD `cd65cdc1`; wall clock `2026-12-12T09:23Z`.

**Status:** `passed` — **Score:** 18/18 must-haves verified — 0
behavior-unverified, 0 overrides (`overrides_applied: 0`; no `overrides:`
entry was used — the gaps were closed by construction, not waived).

### Gap 1 — SC-2 "no cell launched twice / no extension past the declared budget": CLOSED

| # | Check | Command | Result | Status |
| - | ----- | ------- | ------ | ------ |
| 1.1 | Rerun ledger shape | `wc -l evidence/hunt-rerun.jsonl`; kind histogram via node | **26 lines**; `{hunt-intent: 13, hunt-outcome: 13}`; 0 parse errors | ✓ |
| 1.2 | No correction rows | `grep -c 'hunt-ledger-correction' evidence/hunt-rerun.jsonl` | **0** (exit 1) | ✓ |
| 1.3 | Budget progression | node over intents: `isolatesUsedBefore` I01–I11 | `0 1 2 3 4 5 6 7 8 9 10` — equals `0..10`; never 11 before the last isolate; loaded `L1:0 L2:1`; caps constant `2/11`; **13 cells** | ✓ |
| 1.4 | No duplicate slot | (slotClass, cell) set size vs intent count; `attempt` field | 2 loaded + 11 isolates, all cells unique; every `attempt: 1`; no `replaced`/`retryOf`/`retry`/`relaunch` (grep exit 1) | ✓ |
| 1.5 | No duplicate launch (argv) | node: identical-argv grouping | I01–I06 share the D-82-6 argv ×6 and I07–I11 the T-147-01 argv ×5 — **predeclared repeated sampling of a named case, not a duplicated slot**; L1/L2 argvs match the predeclaration §1 tables verbatim | ✓ |
| 1.6 | Zero EADDRINUSE | `grep -c EADDRINUSE evidence/hunt-rerun.jsonl`; `grep -rl EADDRINUSE /tmp/opencode/phase174-raw-rerun-*/*.log` | ledger **0**; **0 of 52** raw logs (26 rerun dirs: 13 authoritative + 13 disclosed aborted-attempt-1) | ✓ |
| 1.7 | Exit codes / watchdogs | outcome rows + raw logs | **13/13 exit 0**; L1 575,682 ms < 900 s, L2 19,803 ms < 180 s; no watchdog fired; L1 log: `tests 3648 / pass 3614 / fail 0 / skipped 34` | ✓ |
| 1.8 | Launch purity corroborated **outside** the ledger | `ls -d /tmp/opencode/phase174-raw-rerun-*-1747907` vs ledger runIds | **exactly 13 raw dirs** for the authoritative run pid `1747907`, **1:1** with the 13 ledger runIds — no hidden 14th launch under that process | ✓ |
| 1.9 | Aborted first attempt is genuinely separate | `sha256sum` + diff of `/tmp/opencode/phase174-aborted-attempt-1/hunt-rerun.jsonl` vs the authoritative ledger | distinct sha (`9d29c5cf…` vs `ec5fa5dd…`), 13 intents/13 outcomes, I07–I11 `exit 127` (the shell word-splitting bug), preserved outside the phase evidence dir — matches 174-02-SUMMARY deviation #1 | ✓ |
| 1.10 | Audit reproduces, validator byte-identical | built my **own** mirror `/tmp/opencode/verifier-174-rerun-mirror` (`cp` validator, `ln -s` rerun ledger as `evidence/hunt.jsonl`), then `cmp` + `node …/flk03-audit.mjs` | `cmp` → identical; both shas `f51c052e75afbd29094297eca89ddebdb090970ce8eebad440620729286531b9` (= the manifest's claimed validator sha); **`AUDIT_HUNT_OK`, exit 0**, `slots: loaded 2/2, isolates 11/11`, all 26 rawRefs re-hashed OK | ✓ |
| 1.11 | Prior audit Warning is inert here | reasoning over 1.2 + 1.10 | the rerun ledger has **zero** correction rows, so the validator's correction-acceptance path cannot hide a duplicate — the green is real launch-purity evidence (the first run's green was not) | ✓ |
| 1.12 | First-run ledger untouched | `git log -1 -- evidence/hunt.jsonl`; `sha256sum` | last commit still **`dbffec0d`**; sha256 still `ba1af94e…` (matches the "at close" value in the disposition); audit on it still `AUDIT_HUNT_OK` exit 0 | ✓ |
| 1.13 | Manifest supersession row | `evidence/174-EVIDENCE-MANIFEST.jsonl` | 7th row `kind=hunt-rerun` with `supersedes.ledger: evidence/hunt.jsonl`, `supersedes.note`, `decidedAt: 2026-12-12`, `decidedBy: @jmaillot`, `ledgerSha256: ec5fa5dd…`, `validatorResult: AUDIT_HUNT_OK exit 0` | ✓ |
| 1.14 | Manifest is append-only | `git diff adfecc76..HEAD -- manifest`; diff of first 6 rows vs `git show adfecc76:…` | the six pre-existing rows are **byte-identical** (diff exit 0); only 2 rows appended (6 → 8) | ✓ |

**Why this closes the gap rather than papering over it:** the prior blocker
was that the first run *launched* 14 cells and only *reported* 13 after two
`hunt-ledger-correction` rows. The authoritative ledger now contains 13
intents, no corrections, budget counters that walk 0→10 without ever
exceeding the cap, 13 raw dirs on disk under one run pid, and an unmodified
validator that never had to touch a correction row. Launch purity is proven,
not corrected-after-the-fact.

### Gap 2 — SC-5 env clause: CLOSED (owner interpretation ruling F-3)

| # | Check | Command / evidence | Result | Status |
| - | ----- | ------------------ | ------ | ------ |
| 2.1 | F-3 exists | `174-FLK03-OPEN-FINDINGS.md:60-77` | "Finding F-3 — SC-5 interpretation ruling: 'evidence invocation' = evidence-TOOL invocation (owner decision, 2026-12-12)" | ✓ |
| 2.2 | Cites the owner decision + date | same | "decided by @jmaillot, **2026-12-12**"; `decidedBy`/`decidedAt` mirrored in the manifest `hunt-rerun` row's `sc5Ruling` field | ✓ |
| 2.3 | Reading matches the preflight | F-3 vs `174-PREFLIGHT.md` §2 | F-3 quotes the preflight clause verbatim ("GSD_QUALIFY_EVIDENCE_ROOT is set … on every evidence invocation") and narrows it to evidence-**tools** — the reading the preflight's own parenthetical rationale implies (`.planning/phases/` defaults resolving into the archived tree is a *tool path-resolution* concern, not a `node --test` child concern) | ✓ |
| 2.4 | Ruling recorded in the phase's SC-5 spine | manifest `hunt-rerun.sc5Ruling` | present: "scoped to evidence-tool invocations only, never suite children; L1 exit=0 fail=0 under that reading" | ✓ |
| 2.5 | Ruling implemented, not just stated | rerun L1 raw log | L1 `exit 0 / fail 0` — the first run's 2 env-induced failures did not reproduce once the var was deleted from suite-child envs | ✓ |
| 2.6 | Substantive SC-5 clauses unaffected | `grep -- --allow-archive-write` over `evidence/`; node `includes()` over all three evidence files | no occurrence in any recorded invocation (evidence dir grep exit 1; all three files `false`) | ✓ |
| 2.7 | Sealed tree untouched | `git status --porcelain .planning/milestones/`; `git diff --name-only 4668091a..HEAD -- .planning/milestones/` | 0 lines; 0 files | ✓ |

**Honest caveat (not a gap, recorded so it is not overstated):**
`174-PREFLIGHT.md` §2 literally says "every evidence invocation"; the
hyphenated *evidence-TOOL* wording is the ruling's, not the preflight's
literal text — F-3 is an **owner interpretation**, labelled as one. Unlike
`174-OWNER-AUTH.md` there is no separate verbatim owner-answer artifact for
F-3; provenance is the artifact text + the manifest row + commit `196ace19`.
The prior verifier's own acceptance test ("either an env record per cell, or
an explicit ruling that hunt cells are not evidence invocations for SC-5")
is the second branch, and it is now on disk.

### Re-anchor integrity (174-03 artifacts → rerun ledger)

| Check | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| Disposition cites the rerun ledger as evidence of record | read `174-FLK03-DISPOSITION.md` | header block, §2 slot table, §4 sampling, §5 fresh evidence, §6 evidence-links table all point at `evidence/hunt-rerun.jsonl` (sha `ec5fa5dd…`); `hunt.jsonl` is explicitly labelled append-only superseded history | ✓ |
| Trigger block still verbatim | `diff <(sed -n '79,85p' 162-DISPOSITION.md) <(sed -n '106,112p' 174-FLK03-DISPOSITION.md)` and the `s/^> ?//`-normalized variant | **both silent, exit 0** (7 lines each) | ✓ |
| Exactly one verdict | `grep -rn '^Verdict:' .` | **1** hit: `174-FLK03-DISPOSITION.md:21: Verdict: terminal bounded negative`; every other `Verdict:` occurrence is prose in PLAN/SUMMARY/RESEARCH/VALIDATION, no second enum line | ✓ |
| Re-anchor row appended | manifest 8th row | `kind=verdict-reanchor`, `decidedAt 2026-12-12`, ledger `hunt-rerun.jsonl`, validator sha `f51c052e…`, `supersedes: null` | ✓ |
| D89-01 byte-stable | `git diff 2a430c69 -- 174-D89-01-DISPOSITION.md`; `git log -1 --` on it; `git diff --name-status adfecc76..HEAD -- <phase>` | **empty diff, exit 0**; last touch still `2a430c69`; not in the re-anchor name-status list | ✓ |
| No verdict smuggling in OPEN-FINDINGS | `git diff adfecc76..HEAD -- 174-FLK03-OPEN-FINDINGS.md` | only F-1 re-run confirmation, F-2 first-run note, and F-3 added — no competing verdict, findings stay outside it | ✓ |
| 174-03 verdict content unchanged | read of the disposition diff | the `Verdict:` line and §5 block are untouched by the re-anchor; edits are citation/locator moves + the "227→237" correction | ✓ |
| Only expected files changed | `git diff adfecc76..HEAD --name-status -- <phase>` | `M` 174-02-SUMMARY, 174-03-SUMMARY, 174-FLK03-DISPOSITION, 174-FLK03-OPEN-FINDINGS, manifest; `A` hunt-rerun.jsonl — plan files, predeclaration, preflight, D89 record, audit script and first-run ledger untouched | ✓ |

### Byte-neutrality and seals (regression)

| Check | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| Byte-neutral vs candidate pin | `git diff --stat 4668091a…HEAD -- server.js src export mcp.js test package.json` | **empty, exit 0** (also empty pin → working tree) | ✓ |
| Seam digests = candidate-pin row | `sha256sum server.js test/helpers/server.mjs test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` | 4/4 exactly equal the `candidate-pin.seamFiles` values (`06ec3c84…`, `f9f8bf7d…`, `a64e61e7…`, `8127b7f5…`) | ✓ |
| Sealed archive untouched | `git status --porcelain .planning/milestones/` | **0 lines** | ✓ |
| Test-file count stable | `git ls-tree -r <pin> -- test` vs `HEAD`, filtered to `test/*.test.mjs` | **237** at pin, **237** at HEAD | ✓ |
| No config/tooling drift | `git diff --name-only 4668091a..HEAD \| grep -E 'eslint\|package-lock'` | none | ✓ |
| Audit outside the suite | `ls diagnostics/` | `flk03-audit.mjs` under `diagnostics/`, not `test/` | ✓ |
| Predeclaration unchanged | `sha256sum 174-PREDECLARATION.md` | `3791bc4c…` (unchanged; the rerun ran against the same predeclaration) | ✓ |
| Validator unchanged since the incident | `git log -- diagnostics/flk03-audit.mjs` | only `a6dd6507` + `dbffec0d`; nothing after the first run — "UNMODIFIED" is literal | ✓ |

### Observable-truth regression table (only the truths the re-run touched)

| Prior # | Truth | Now | Evidence |
| ------- | ----- | --- | -------- |
| 1 | SC-1 predeclaration timestamped ahead of the evidence | ✓ VERIFIED | `authoredAt 07:56:27Z` < first **rerun** intent `09:03:36.859Z` |
| 6 | Every launched slot recorded, boring greens included, no dropped column | ✓ VERIFIED | 13 intents + 13 outcomes, all `INTENT_KEYS`/`OUTCOME_KEYS` present (audit), 26 rawRefs re-hashed |
| 7 | No retry markers; `attempt` always 1 | ✓ VERIFIED | grep exit 1; all 13 `attempt: 1` |
| 8 | **No cell launched twice / no budget extension** | ✓ VERIFIED (was ✗) | §Gap 1 rows 1.1–1.14 |
| 9 | Exactly one verdict from the two-value enum | ✓ VERIFIED | 1 `^Verdict:` line, `terminal bounded negative` |
| 10 | SC-3 trigger verbatim + fresh evidence + prior sampling kept separate | ✓ VERIFIED | trigger diff exit 0 ×2; §4 keeps 722+741+3 prior boots separate from the 13 |
| 13 | No recorded `--allow-archive-write` | ✓ VERIFIED | evidence grep exit 1; all three evidence files `false` |
| 14 | Sealed archive untouched (pre + post) | ✓ VERIFIED | live `git status` 0 lines; PREFLIGHT §4/§4b empty |
| 15 | **SC-5 env clause** | ✓ VERIFIED (was ?) | F-3 ruling (owner 2026-12-12) + L1 fail-0 under the ruling |
| 16 | Read-only audit green 13/13 | ✓ VERIFIED | re-run by me from an independent mirror; `AUDIT_HUNT_OK` exit 0 |
| 17 | Byte-neutral vs pin; seam digests match | ✓ VERIFIED | empty diff; 4/4 digests |
| 18 | No test/config drift; audit outside `test/` | ✓ VERIFIED | 237/237; no eslint/lock diff |

Truths 2, 3, 4, 5, 11, 12 were not touched by the re-run (predeclaration,
owner auth, preflight, D89 record, artifact hashes all unchanged — see the
name-status and `cmp`/sha checks above) and keep their prior ✓.

### New observations (non-blocking, recorded so nothing is papered over)

1. **Future-dated manifest timestamp.** The `verdict-reanchor` row records
   `"at":"2026-12-12T12:00:00Z"`, but the commit that carries it (`dbdc1b80`)
   is `2026-12-12 10:20:11 +0100` = `09:20Z`, and the verification clock read
   `09:23Z` — the value is ~2h40m **ahead of its own commit** and is a
   synthetic round number, not a measured time (`decidedAt: 2026-12-12` is
   correct). Nothing in the audit or any must-have depends on this field, so
   no truth is affected, but the append-only spine now carries one inaccurate
   attestation time. Recommended: append a correction row (append-only) with
   the true time. I did **not** edit the manifest — rewriting it would defeat
   the append-only property this phase is built on.
2. **F-3 provenance is documentary** (see the Gap-2 caveat): no verbatim
   owner-answer artifact exists for the SC-5 ruling, unlike
   `174-OWNER-AUTH.md`. If parity matters to the owner, add one; the ruling
   itself is on disk and implemented.
3. The prior report's Observations 1–5 stand as history. Observation 1
   ("227 tracked test files") was **fixed** by the re-anchor (the disposition
   now says 237, which I confirmed: `ls test/*.test.mjs` → 237, pin → 237).
   Observation 4 (no full-suite measurement recorded) is now superseded in
   fact: the rerun L1 *is* a full-suite run at the pin — `tests 3648 / pass
   3614 / fail 0 / skipped 34 / exit 0` (raw log
   `/tmp/opencode/phase174-raw-rerun-L1-2026-12-12T09-03-36.859Z-1747907/stdout.log`).
4. **Untracked `.claude/` in the repo root** (`git status --porcelain` →
   `?? .claude/`) is a pre-existing harness worktree dir (dated Dec 7/12),
   unrelated to this phase; left untouched.

### Re-verification verdict

Both gaps are **closed**: Gap 1 by a clean, predeclared 13-cell re-run into a
fresh append-only ledger with no corrections and an unmodified validator's
`AUDIT_HUNT_OK` (launch purity corroborated 1:1 by the 13 raw run dirs);
Gap 2 by the owner's recorded SC-5 interpretation ruling F-3 plus its
by-construction implementation (L1 `fail 0`). The FLK-03 verdict
(`terminal bounded negative`) is unchanged and the trigger is still
byte-verbatim; D89-01 is byte-stable; byte-neutrality and the sealed-archive
guarantee hold. **18/18 must-haves verified; no regressions. Phase goal
achieved.**

---

_Verified: 2026-12-12T09:26:30Z (re-verification)_
_Verifier: the agent (gsd-verifier) — re-verification pass_