---
phase: 174-reopen-evidence-at-the-sealed-candidate
verified: 2026-12-12T08:46:13Z
status: gaps_found
score: 16/18 must-haves verified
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
covered_digest: "v2:sha256:3d213692bbc9e04e7da720180708e473a26ccf25aed9088c92f2331ced4a4858"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "SC-2 / 174-02-PLAN: every launched slot is within the predeclared budget and no cell is launched twice — 'No cell is extended past the declared budget; no cell is launched twice; no retry.'"
    status: failed
    reason: "A 14th launch (L2b) duplicated cell L2's exact argv. At launch the ledger counted 2 loaded + 12 isolates = 14 cells (L2b isolatesUsedBefore=0, I11 isolatesUsedBefore=11), i.e. 1 isolate over the 11 cap and 1 cell over the 13 budget. The two L2b rows were later reclassified hunt-diagnostic by two append-only hunt-ledger-correction rows (the first correction recorded a duplicated hash and was itself corrected); the audit only reports 13/13 after those corrections are applied. The phase's own record admits it: 174-02-SUMMARY 'The budget cap makes this a breach'; 174-FLK03-OPEN-FINDINGS F-2 'breached the predeclared budget arithmetic transiently'. The duplicate was a green re-run of L2 and does not change the terminal-bounded-negative verdict."
    artifacts:
      - path: ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt.jsonl"
        issue: "14 hunt-intent rows exist; L2b is slot-shaped (cell=L2b, slotClass=isolate, budget.isolatesUsedBefore=0) with argv byte-identical to L2's; I11 records isolatesUsedBefore=11 → 12 isolates counted at launch."
      - path: ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/diagnostics/flk03-audit.mjs"
        issue: "Accepts self-declared hunt-ledger-correction rows and excludes their runIds from slots/budget before checking caps — so AUDIT_HUNT_OK proves the corrected ledger is internally consistent, not that only 13 launches happened. The tool was extended to accept correction rows after the incident (174-02-SUMMARY deviation #3)."
    missing:
      - "An explicit, owner-accepted disposition of the over-budget duplicate launch (e.g. a VERIFICATION.md override) — or a clean re-run of a predeclared hunt with no post-hoc reclassification; the append-only ledger itself must not be rewritten."
      - "SC-2's slot-accounting statement should not be presented as 'no duplicate as launched': it is 'no duplicate slot key after corrections'."

  - truth: "SC-5 (first conjunct): 'Every evidence invocation sets GSD_QUALIFY_EVIDENCE_ROOT to this phase's directory'."
    status: partial
    reason: "No artifact records the environment of any hunt cell, so per-invocation compliance cannot be verified. The phase's own F-1 states the injection was removed from the suite child after L1 ('GSD_QUALIFY_EVIDENCE_ROOT stays scoped to evidence-tool invocations, per preflight §2'), which contradicts the ROADMAP wording for L2 and I01–I11 unless 'evidence invocation' is redefined as 'evidence-tool invocation'. The other two conjuncts of SC-5 are verified (no --allow-archive-write in recorded invocations; archive untouched)."
    artifacts:
      - path: ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/hunt.jsonl"
        issue: "Intent rows carry argv/watchdog/budget/sourcePin but no env field; nothing records whether GSD_QUALIFY_EVIDENCE_ROOT was set for L2 or I01–I11."
      - path: ".planning/phases/174-reopen-evidence-at-the-sealed-candidate/174-FLK03-OPEN-FINDINGS.md"
        issue: "F-1 documents that the env injection was removed from the suite child during 174-02 — i.e. the hunt cells after L1 did not carry it."
    missing:
      - "Either a per-invocation env record for the hunt cells, or an explicit ruling that hunt cells are not 'evidence invocations' for SC-5 (only qualify-tool invocations are), recorded in the phase's SC-5 statement."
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