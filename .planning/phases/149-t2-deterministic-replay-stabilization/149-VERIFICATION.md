---
phase: 149-t2-deterministic-replay-stabilization
verified: 2026-12-06T12:36:13Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/149-t2-deterministic-replay-stabilization/149-01-PLAN.md
  - .planning/phases/149-t2-deterministic-replay-stabilization/149-01-SUMMARY.md
  - .planning/phases/149-t2-deterministic-replay-stabilization/149-T2-EVIDENCE.md
  - test/tfa-multi-factor.test.mjs
covered_digest: "v2:sha256:44d87fd35732b95115439b3f227326202139d5dc7fd8d86c14dae0c2398abe1d"
behavior_unverified: 0
overrides_applied: 0
retroactive:
  reason: >-
    Phase 149 had no own-phase VERIFICATION.md — its verification was carried by the
    Phase 153 close-out gate (153-EVIDENCE.md §1 qualifying run at frozen candidate
    feefd23b names both T2 and T2b as passing; 153-VERIFICATION.md passed 10/10).
    This report is the independent retroactive goal-backward verification on the
    current tree (HEAD 40d7655a), where test/tfa-multi-factor.test.mjs is
    byte-identical to feefd23b (git diff feefd23b..HEAD on the file is empty), so
    the live re-execution below is evidence on the released candidate code.
---

# Phase 149: T2 Deterministic Replay Stabilization — Verification Report

**Phase Goal:** The tfa-multi-factor T2 flake is dead because the replay proof is deterministic — the exact code T1 accepted is replayed while provably still within the verifier window, so the existing replay rejection is proven, never expiry-green.
**Verified:** 2026-12-06T12:36:13Z (independent re-execution + direct code reading; SUMMARY claims not trusted)
**Status:** PASSED
**Re-verification:** No own-phase predecessor — retroactive initial verification (153-carried context noted above)

## Goal Achievement

### Observable Truths (plan must_haves, merged with ROADMAP SCs)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | T2 replays the exact code accepted by its own baseline login and the existing replay guard rejects it (400 / invalidTfaCode) deterministically — never a fresh-code 200 | ✓ VERIFIED | `test/tfa-multi-factor.test.mjs:101-123` read line-by-line: `t` captured ONCE (line 108 — the only `Date.now()` in the case), `code = totpAt(plainSecret, t)` computed ONCE (line 109), baseline `loginTfa` with `code` → 200 (lines 110-111), replay of the SAME `code` variable through a fresh `loginTfa` challenge (line 120) → asserts 400 (line 121) + `invalidTfaCode` (line 122). No code regeneration variance (no second `totpAt` call), no retry loop, no sleeps/waits, no clock mock (`mock.timers` absent from the file), no assertion weakening (the pre-existing T2's two asserts are kept verbatim in commit `04e5d1be`'s diff — only strengthened). Live run confirms both asserts fire green (Behavioral Spot-Checks below). The old flake source — replay-time recomputation `totpAt(plainSecret, Date.now()/1000)` — is visibly removed in the diff. |
| 2 | The step-identity assert proves the guard held the consumed step (`last_step === floor(t/30)`) at rejection time | ✓ VERIFIED | Line 116: `assert.equal(factor.last_step, Math.floor(t / 30), 'the guard holds the consumed step')` — EXACT equality (not `>=`), executed AFTER the baseline login and BEFORE the replay (line ordering 111 → 116 → 120). Read-back goes through the real DB (`factors()` → `select * from totp_factors`, line 28). Key link independently confirmed in production code: `verifyTotpCode` returns `{ok:true, matchedStep: s}` (totp.js) and the server persists it via `update totp_factors set last_step = ? where id = ?` with `result.matchedStep` (server.js, the D-04/D-09 guard-advance at the cited ~8888 site) — so the asserted value is uniquely the consumed code's counter. |
| 3 | T2b proves a next-step (t+30) code authenticates after a step-N login — the guard rejects consumed steps, not codes | ✓ VERIFIED | `test/tfa-multi-factor.test.mjs:125-137`: own `zeroFactorSteps()` + single captured `t` + baseline login 200 + same exact-equality step-identity assert (line 131), then `totpAt(plainSecret, t + 30)` through a fresh `loginTfa` → asserts 200 (line 136). N+1 direction is correct against the production guard read directly: `verifyTotpCode` tries deltas `[0, -1, 1]` and rejects only when `s <= lastStep` — counter N+1 > N passes in both server-step cases (delta +1 at step N, delta 0 at step N+1). The contrast is real: T2 (same consumed code → 400) vs T2b (recomputed genuinely-fresh code → 200), with the one-line two-back-to-back-calls invariant comment present (lines 132-134), no retry/sleep logic. |
| 4 | T2 + T2b pass 20/20 isolated at retries=0 and the tfa family is green at concurrency 2 | ✓ VERIFIED | Historical proof per D-08 cited from `149-T2-EVIDENCE.md`: §1 per-round table shows 20/20 exit 0 (2 tests / 2 pass every round) with the two-alternative selector `'^T2:|^T2b:'` (the `^T2:`-alone regex gap is documented in the artifact and SUMMARY deviation 1); §2 joint tfa-family run (10 files, `--test-concurrency=2 --test-timeout=120000`) → exit 0, 114/114. No retry flags anywhere (`package.json` test script confirmed retry-free; no `--test-retry` in any recorded command). Independent live confirmation on the current tree: ONE named-selector run, exit 0, 2/2 pass (below). Representative-concurrency corroboration: the Phase 153 single undisturbed qualifying run at frozen candidate `feefd23b` (plain `npm test`, concurrency 2, exit 0, 3384/3351/0/33) names both `T2: the same code is refused on replay…` ✔ pass and `T2b: a code from the NEXT step…` ✔ pass (153-EVIDENCE.md §1 named-case table, read from the run log — not inferred). |
| 5 | server.js and totp.js are byte-identical to phase start (zero production diff) | ✓ VERIFIED | Phase-scoped diff `git diff --name-only f866020e..1dcf7261` (plan_head_before → plan_head_after, from SUMMARY frontmatter) = exactly 3 files: `test/tfa-multi-factor.test.mjs` + 2 planning docs. Neither `server.js` nor `totp.js` appears → byte-identical phase start to end. The three phase commits (`04e5d1be`, `23cbd79e`, `1dcf7261`) `--stat` confirms: only the test file and phase-dir artifacts. Milestone-scope nuance (reported honestly, see Anti-Patterns/Notes): `totp.js` has ZERO commits in the whole milestone range `f326fde1..feefd23b`; `server.js` DOES appear in the milestone diff, but solely via Phase 148's commit `6cd2bb42` (wiki 404 breadcrumb, WUX-02) — a different phase's sanctioned scope, not Phase 149. The orchestrator check "server.js absent from the milestone diff" is mis-scoped for a multi-phase milestone; the phase contract ("byte-identical to phase start", plan truth 5 / SC-3 no-production-clock-override) holds exactly. |

**Score:** 5/5 truths verified (0 present, behavior-unverified)

### ROADMAP Success Criteria Mapping

| SC | Criterion | Status | Evidence / note |
|----|-----------|--------|-----------------|
| SC-1 | T2 replays the exact TOTP code accepted by T1 through a fresh normal challenge, with server-side clock control reaching the owned verifier process proving the code is still within the window at rejection time | ✓ VERIFIED (mechanism refined by recorded owner decisions — purpose fulfilled) | The PURPOSE (exact accepted code replayed, provably consumed at rejection, never expiry-green) is fully met: same-code replay + exact-equality step-identity assert. The literal MECHANISM ("server-side clock control") was explicitly superseded in the discuss phase — `149-DISCUSSION-LOG.md` records the owner-facing question "Window proof: Timestamp capture / Server clock seam / You decide → **Timestamp capture — no clock seam, no production touch**" (D-01), and "Code source: Self-contained / Shared state → **Self-contained T2**" (D-03, hence "its own baseline login" rather than T1's). The refinement is substantively forced and verified against production code: `verifyTotpCode` (totp.js, read directly) has NO expiry concept — only a format gate, the ±1 match window, and the `s <= lastStep` replay guard — so a clock seam could prove nothing about "within the window", and installing one would violate SC-3's no-production-clock-override / zero-diff constraint. The step-identity assert is exactly the proof that the rejection was BY the consumed-step guard. The plan's must_haves (the checked execution contract) encode this refined wording; REQUIREMENTS.md marks FLK-01 Complete and the v3.22 milestone audit (`15d6c082`) adjudicated 6/6 satisfied. Not an override — no must-have failed; the wording deviation is surfaced here for transparency. |
| SC-2 | The existing replay rejection fires (400 / invalidTfaCode) and a controlled adjacent-step contrast distinguishes replay-of-a-consumed-valid-code from recomputation/genuine-fresh-code coverage | ✓ VERIFIED | Truths 1 + 3: live-run green on both asserts (400 + `invalidTfaCode`, the unchanged no-oracle shape — the internal `'replay'` reason is never asserted over HTTP); T2 vs T2b is the controlled contrast (consumed code → 400; recomputed next-step code → 200), both after identical guard-zeroed step-N baselines. The rejection path is the EXISTING production guard (`verifyTotpAgainstFactors` → `verifyTotpCode` `s <= lastStep`), unmodified (truth 5). |
| SC-3 | The named case passes 20/20 at retries=0 in isolation and stays green under representative suite concurrency — no retry masking, no assertion weakening, no production clock override | ✓ VERIFIED | Truth 4 (×20 table + joint family run + 153 qualifying-run named passes at concurrency 2). No retry masking: retries=0 everywhere, no `--test-retry` in any command or in `package.json`; the one out-of-scope full-suite failure (pre-existing `EADDRINUSE` contention in `groups-config-api.test.mjs`, untouched file) was REPORTED in 149-T2-EVIDENCE.md §3 and routed via deferred-items.md — surfaced, never absorbed. No assertion weakening: commit `04e5d1be` diff preserves both original asserts verbatim and adds the stronger exact-equality assert. No production clock override: zero production diff (truth 5); no timer mocking in the test file. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/tfa-multi-factor.test.mjs` | T2 rewritten, T2b added, all other cases byte-identical | ✓ VERIFIED | Exists, substantive (428 lines, 17 live cases), wired (executed by `node --test`; live run green). Byte-identity of the rest proven from the phase diff: the only `+test(`/`-test(` line in `f866020e..1dcf7261` is the T2b addition — T1 and every other case declaration untouched. Current-tree file is byte-identical to released candidate `feefd23b`. |
| `.planning/phases/149-…/149-T2-EVIDENCE.md` | D-08 proof record (×20 table, joint run, prod-diff audit, names, determinism argument) | ✓ VERIFIED | Exists, substantive (91 lines): per-round 20-row table all exit 0; joint-run command + 114/114; full-suite triple with the EADDRINUSE failure honestly recorded; `git diff --exit-code -- server.js totp.js` clean; final test names match the file exactly (grep-confirmed); one-paragraph determinism argument consistent with my independent reading of totp.js/server.js. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| captured `t` (test line 108) | `totp_factors.last_step` read-back (line 116) | `totpAt(plainSecret, t)` → login → server persists `result.matchedStep` (`update totp_factors set last_step = ?` at the server.js:8888 site — confirmed present in current server.js) → `factors()` select | ✓ WIRED | Production persistence path read directly; the assert's expected value `Math.floor(t/30)` is uniquely the captured code's counter (one HOTP code = one counter; the ±1 window only widens which counters are TRIED). |
| replay call (line 120) | 400 `invalidTfaCode` (lines 121-122) | same `code` object → fresh `loginTfa` challenge → `verifyTotpAgainstFactors` → `verifyTotpCode` guard `s <= lastStep` → `{ok:false, reason:'replay'}` → `if (!result.ok) return 'code'` → HTTP 400 | ✓ WIRED | Guard code read directly in totp.js (`if (lastStep !== null && lastStep !== undefined && s <= lastStep) return { ok: false, reason: 'replay' }`); server-side mapping to the `code` rejection confirmed at the cited verify site; live run proves the end-to-end path fires. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| T2 + T2b green on current tree (= released candidate; file byte-identical to `feefd23b`) | `node --test --test-name-pattern '^T2:|^T2b:' test/tfa-multi-factor.test.mjs` (run ONCE, 2026-12-06, per orchestrator protocol — historical ×20 + joint-run proof cited from 149-T2-EVIDENCE.md, not re-executed) | exit 0 — `✔ T2: the same code is refused on replay — the per-factor last_step guard (D-10)` (943 ms), `✔ T2b: a code from the NEXT step after a step-N login is genuinely fresh…` (91 ms); footer: 2 tests / 2 pass / 0 fail / 0 skipped (6.1 s) | ✓ PASS |
| Historical ×20 isolated at retries=0 | 149-T2-EVIDENCE.md §1 (cited, per protocol) | 20/20 exit 0, 2/2 pass per round, selector `'^T2:|^T2b:'` (regex gap documented) | ✓ PASS (cited) |
| Representative concurrency | 149-T2-EVIDENCE.md §2 (joint tfa-family, concurrency 2) + 153-EVIDENCE.md §1 (single undisturbed qualifying full-suite run at `feefd23b`, plain `npm test`, concurrency 2, exit 0, 3384/3351/0/33 — T2 and T2b both named ✔ pass in the run-log table) | green in both | ✓ PASS (cited) |
| Zero production diff | `git diff --name-only f866020e..1dcf7261` (phase) and `git log f326fde1..feefd23b -- totp.js` (milestone) | phase diff: 3 files, no production file; totp.js: zero milestone commits; server.js milestone delta attributable solely to Phase 148 `6cd2bb42` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FLK-01 | 149-01 | T2 stabilized test-only by deterministically replaying the exact TOTP code accepted (single capture, no regeneration variance) while provably consumed-step-valid, proving the existing replay rejection fires — no retry masking | ✓ SATISFIED | Truths 1-5 + SC-1 note: exact-code replay with single capture; "still within the window" proven via the exact-equality step-identity assert per D-01/D-02 (the verifier has no expiry concept — read directly); 400/invalidTfaCode fires deterministically; ×20 + concurrency-2 proof recorded; zero production diff. Wording nuance: FLK-01's "that T1 accepted" was refined to T2's own guard-zeroed baseline login by recorded discuss decision D-03 (self-contained, removes the T1→T2 execution coupling that was part of the flake surface) — the requirement's essence (exact accepted code, zero variance) is strengthened, not weakened. REQUIREMENTS.md line 46 already tracks FLK-01 → 149 → Complete. |

No orphaned requirements: REQUIREMENTS.md maps only FLK-01 to Phase 149, and 149-01-PLAN claims it.

### Anti-Patterns Found

Scan of the only phase-changed file, `test/tfa-multi-factor.test.mjs` (full file):

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | `TBD`/`FIXME`/`XXX` — zero hits; `TODO`/`HACK`/`PLACEHOLDER` — zero hits; empty implementations (`return null`, `=> {}`) — zero hits; `.skip`/`test.only` — zero hits; `console.log` — zero hits; timer mocks / `--test-retry` — zero hits | — | Clean. |

ℹ️ Info (not anti-patterns, documented seams): `zeroFactorSteps()` (lines 42-44) is a direct-DB guard reset — explicitly sanctioned as a test-only seam by D-05 with the in-code comment ("production always runs with a real last_step") present in both T2 (lines 102-103) and T2b (line 126). It isolates the variable under test; it does not weaken any assert. The pre-existing full-suite `EADDRINUSE` contention in `groups-config-api.test.mjs` (untouched file) was correctly logged out-of-scope in `deferred-items.md` and routed to the next milestone's stabilization chase at v3.22 close-out — reported, not masked.

### Human Verification Required

None — all truths resolved deterministically via code reading, git history, and live re-execution.

### Gaps Summary

**No gaps.** The phase goal is achieved in the codebase, not just on paper: the flake mechanism (replay-time recomputation racing the 30 s boundary) is visibly deleted in commit `04e5d1be`; the replacement is provably deterministic by construction (single captured `t`, single `code` object, one-HOTP-code-one-counter, no expiry path in the production verifier); the guard-rejection and adjacent-step-contrast asserts are intact and were re-executed green on the released-candidate-identical file; the ×20/joint-run/qualifying-run proof chain is recorded and internally consistent; and the zero-production-diff fence holds at phase scope (with the milestone-scope `server.js` appearance correctly attributable to Phase 148, outside this phase's fence).

Two transparency notes, neither a gap: (1) ROADMAP SC-1's literal "server-side clock control" mechanism was superseded by recorded discuss decision D-01 (timestamp capture) — substantively forced, since a clock seam would contradict SC-3 and could prove nothing in an expiry-free verifier; the SC's purpose is fulfilled. (2) The orchestrator's milestone-diff expectation for `server.js` does not hold at milestone scope (Phase 148 changed it); the phase-scoped contract — the actual must-have — holds exactly.

---

_Verified: 2026-12-06T12:36:13Z_
_Verifier: the agent (gsd-verifier), retroactive — Phase 153-carried verification independently re-established_
