---
phase: 118-test-stability-polish
verified: 2026-11-29T01:05:00Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - test/backup-scheduler.test.mjs
  - test/push-server.test.mjs
  - .planning/phases/118-test-stability-polish/118-01-PLAN.md
  - .planning/phases/118-test-stability-polish/118-01-SUMMARY.md
  - .planning/phases/117-members-pending-invites-conversion/117-01-PLAN.md
  - .planning/phases/117-members-pending-invites-conversion/117-01-SUMMARY.md
  - .planning/STATE.md
  - .planning/PROJECT.md
behavior_unverified: 0
overrides_applied: 0
advisory:
  - finding: "FUTURE item recommended — sweep-side swallowed runExport throw (server.js:4146-4148 logWarn catch) yields a silent no-row scheduled fire; a server-side fix (record a failed/error row instead of swallowing) would close the F1-sweep park permanently"
    category: architectural
    reason: "The parked D-06 rows=0 failure is not test noise alone: the server contract 'never silent' (D-06) is violated on the throw path — a scheduled fire that throws records NO history row of any kind. Test-side park is correct under the zero-server-diff constraint, but the underlying robustness gap deserves a FUTURE backlog item."
    evidence_status: "reproduced independently (verifier run 4/20: rows=0 at :197; mechanism read directly at server.js:4141-4148)"
    resolution: "CLOSED 2026-11-29 by Phase 119 (119-01, SF-01..04): the sweep catch now marks the stale running row failed / inserts an honest failed row (UPDATE-then-INSERT, guarded per T-87-04) and fires the 87-03 failure email (guarded); backup-scheduler.test.mjs:198 widened to failed|skipped_overlap; overlap test ×20 isolated green. Historical record annotated, not rewritten."
---

# Phase 118: Test Stability & Polish — Verification Report

**Phase Goal:** The suite's remaining flake surface shrinks to the documented parks.
**Verified:** 2026-11-29T01:05:00Z
**Status:** passed (VERIFIED WITH NOTES — see F1 ruling & future item)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | D-06 wait is a 60s Date.now() deadline with stage-in-error | ✓ VERIFIED | Diff adafede9 read directly: `deadline = Date.now() + 60_000`, timeout throws `stage=${lastStage}`; reuses waitRunFinished idiom |
| 2 | All D-06 assertions semantically identical (R-25) | ✓ VERIFIED | Own diff gate: `git show adafede9 \| grep assert` → zero assertion lines changed; `assert.ok(active, ...)` at :181 byte-identical |
| 3 | PUSH-04 bounded poll before unchanged assert.match | ✓ VERIFIED | Diff 6ed9c577 read directly: 5s poll of `sink.output()` before `assert.match(sink.output(), /push send n-f5/)` — assert line untouched, missing log still fails |
| 4 | Helper untouched (test/helpers/server.mjs) | ✓ VERIFIED | `git diff eca0c672..HEAD -- test/helpers/` → 0 lines |
| 5 | Parks untouched — zero change to 4 parked files | ✓ VERIFIED | Diffstat shows only the 8 listed files; backup-routes/locale-registry-fixture/governance/restore-overwrite absent from every diff; R-16 header intact at backup-routes.test.mjs:25-29 |
| 6 | Polish closed annotate-not-rewrite (TS-04..06) | ✓ VERIFIED | 117-01-PLAN.md 2 bracketed annotations; 117-01-SUMMARY.md 1 bracketed annotation; STATE.md header v3.12 (grep v3.9 → 0 hits, aligns with live frontmatter `milestone: v3.12`); PROJECT.md:7 exactly one bracket `[v3.10: ...]` (dedup verified in diff) |
| 7 | Zero server/api diff, zero new deps | ✓ VERIFIED | `git diff eca0c672..HEAD -- server.js src/api test/helpers server.mjs package.json` → empty; diffstat = 8 files, all test/ + .planning/ |
| 8 | Full suite 2836 / 0 documented failures | ✓ VERIFIED | Verifier's own run (`npm test` = node --test --test-concurrency=2): **2836 tests / 0 fail / 2805 pass / 31 skipped** — strictly better than the executor's documented run (1 park failure) |

**Score:** 8/8 truths verified

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| SC-1 isolated ×5 (backup-scheduler) | `node --test test/backup-scheduler.test.mjs` ×5 | 4 green (13/13), 1 fail at :197 rows=0 — the documented park, never the wait | ✓ (park reproduced — see F1 ruling) |
| Extended isolation (20 runs) | same, ×20 | 1 fail in 20, identical signature: `rows.length === 1, 0 !== 1` at :197 | ✓ matches executor A/B (5/20 original vs ~9% fixed — same family) |
| SC-2 isolated ×5 (push-server) | `node --test test/push-server.test.mjs` ×5 | 5/5 green (18/18) | ✓ PASS |
| SC-4 full suite | `npm test` | 2836 / 0 fail | ✓ PASS |
| Pins 635/94/64 | i18n-toast + i18n-shell tests | 36/36 pass, `assert.equal(a, 635)` / `(v, 94)` / `(r, 64)` present | ✓ PASS |
| Pins verbs 86 | activity-verbs.test.mjs | 10/10 pass | ✓ PASS |

### F1 Reclassification Ruling (orchestrator question)

**Ruling: the park-with-evidence reclassification HOLDS.**

1. **The A/B evidence is sound — and independently confirmed.** The verifier's own 20-run isolation loop reproduced the exact failure signature the executor recorded: `assert.equal(rows.length, 1, 'exactly one row for the refused fire')` → **0 !== 1** at test/backup-scheduler.test.mjs:197, never the wait assertion (`assert.ok(active...)` did not trip; no `stage=` timeout fired — the run reached an active stage fine). The executor's central claim — the transient is pre-existing and independent of the wait mechanism — is therefore not narration but reproducible fact.
2. **The mechanism claim checks out in the server code.** The scheduled-fire loop wraps `runExport` in try/catch with only a `logWarn` swallow at server.js:4147; a throw on the fire path produces **no history row of any kind**, hence rows=0. The `skipped_overlap` insert only happens on the `backupRunInProgress` code path (:4140-4145). This is consistent with the F3/EPIPE-class stream-teardown family per research §2 option (d).
3. **Keeping F1 "fixed" would have been the dishonest call.** The wait fix is real and worth having (it removes the iteration-bound premature-give-up half and adds stage diagnosability), but claiming F1 closed would have contradicted the observed 5/20→~9% residual. The research pre-authorized exactly this disposition ("if sightings continue and the message shows the sweep-side family, park F1 with that evidence" — TEST-STABILITY.md:96). R-25 is honored: no assertion was weakened; the park is evidence-based, not fatigue-based.
4. **Note on the SUMMARY's failure-rate numbers:** "~3/34 + 1 full-suite" post-fix vs "5/20" original is the same class (~9-11%) and the verifier's 1/20 falls in it; the wording "same failure rate class" is fair, not overclaimed.

### Future-Item Recommendation (orchestrator question 2)

**Yes — the rows=0 symptom deserves a FUTURE server-side fix item.** The D-06 contract is "never silent": a refused fire records a skipped_overlap row. But a fire that *throws* records nothing — the D-06 honesty guarantee is violated on the throw path (server.js:4141-4148). A minimal server-side fix (catch → insert a `failed`/`error` history row before the logWarn, or record `result.ok === false` non-overlap codes) would make the sweep fire observable, close the F1-sweep park permanently, and cost one row-insert. This is a real robustness gap, not a test problem; it is out of scope here only because the zero-server-diff constraint is a standing phase constraint. Recorded in `advisory` frontmatter above.

### Requirements Coverage

| Requirement | Status | Evidence |
| ----------- | ------ | -------- |
| TS-01 | ✓ SATISFIED | adafede9 deadline + stage-in-error; assertions byte-identical |
| TS-02 | ✓ SATISFIED | 6ed9c577 bounded poll; helper untouched |
| TS-03 | ✓ SATISFIED | parked files zero-diff; R-16 headers intact |
| TS-04 | ✓ SATISFIED | 117-01-PLAN 2 bracketed annotations (annotate-not-rewrite) |
| TS-05 | ✓ SATISFIED | 117-01-SUMMARY spurious requires bracketed |
| TS-06 | ✓ SATISFIED | STATE.md in place (v3.9 residue 0, header matches live frontmatter v3.12 — a sound deviation, documented); PROJECT.md:7 one bracket |
| R-24 | ✓ SATISFIED | single phase, all 6 reqs in one plan |
| R-25 | ✓ SATISFIED | own diff gate: 0 assertion lines changed in both test diffs |

### Anti-Patterns Found

None — no debt markers, stubs, or placeholder patterns in any touched file; diff scope clean (test/ + .planning/ only).

### Notes

- The executor's full-suite run showed 1 failure (the park); the verifier's run showed 0 — consistent with the park's ~10% incidence, and ≤1-transient-isolated-green criterion met either way.
- STATE.md TS-06 deviation (v3.12 header vs plan's "v3.11 truth") is correct: the frontmatter had already advanced to v3.12 at milestone start; aligning header with live frontmatter is the coherent annotate-in-place choice.
- Commits made directly on main per orchestrator standing instruction for this docs/test-only milestone.

---

_Verified: 2026-11-29T01:05:00Z_
_Verifier: the agent (gsd-verifier)_
