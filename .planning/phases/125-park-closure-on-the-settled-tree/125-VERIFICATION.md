---
phase: 125-park-closure-on-the-settled-tree
verified: 2026-11-30T00:00:00Z
status: passed
score: 6/6 must-haves verified
covered_files:
  - .planning/phases/125-park-closure-on-the-settled-tree/125-01-PLAN.md
  - .planning/phases/125-park-closure-on-the-settled-tree/125-01-SUMMARY.md
  - .planning/phases/125-park-closure-on-the-settled-tree/125-02-PLAN.md
  - .planning/phases/125-park-closure-on-the-settled-tree/125-02-SUMMARY.md
  - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-01-coordinates.txt
  - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-02-closeout.txt
  - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-02-tier1-run1.txt
  - .planning/phases/125-park-closure-on-the-settled-tree/notes/125-02-tier1-run4.txt
  - test/backup-routes.test.mjs
  - test/governance.test.mjs
  - test/locale-registry-fixture.test.mjs
covered_digest: "v2:sha256:880a706679862ad90b5e5c3a44a9f6deef2cf54d6a01c92a8613b853df9d155e"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 125: Park Closure on the Settled Tree — Verification Report

**Phase Goal:** The three parks close honestly — keyed on test name, at the evidence tier their Phase-121 classification actually supports, on the tree that ships. Tier-1 ×3 green closes Tier-1; otherwise the park closes as "documented, cause identified, unfixed".
**Verified:** 2026-11-30 (independent re-runs by the verifier)
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

The documented-closure path was taken (owner-directed, two human checkpoints): the Tier-1 ×3 window was ATTEMPTED and stopped twice on two distinct singleton victims. Criterion 2 explicitly provides this honest path ("otherwise it closes as documented, cause identified, unfixed"). The verifier re-derived every claim from the codebase and transcripts, and re-ran the gates itself.

**Independent verifier evidence (new, this session):** the verifier's own full-suite run produced a THIRD contention stop — 2832/2800/31/**1** exit 1, victim `test/backup-routes.test.mjs:307` (D-21 throttle, a FIFTH distinct singleton; the parked :602 test itself passed in that run). Isolated re-run of the same file: 16/15/0/1 green. This is direct, independent confirmation of the parks' documented cause (full-suite load contention on varying singleton victims, no deterministic path) — it corroborates rather than contradicts the documented closure.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Parks keyed on test NAME in headers + WINDOWS rows; line numbers demoted to hints; coordinates corrected (backup-routes :602, governance :211 + member_released :269-270, locale-registry :162) (PARK-02) | ✓ VERIFIED | `CLOSED (125, PARK-02/03/04)` present ×3 in the three headers, each quoting the test NAME with `:NNN` as historical hints; all coordinates re-grepped by the verifier on closing commit 502b9dc6: backup-routes test :602, governance test :211, member_released :269-270, locale-registry :162 — verbatim match with notes/125-01-coordinates.txt; WINDOWS rows :207-209 quote the same NAME keys |
| 2 | Each park carries the verdict its evidence tier supports — documented closure with the named cause; NO park closed on isolated green alone (PARK-03) | ✓ VERIFIED | All three WINDOWS rows state "verdict: closed as documented, cause identified, unfixed" with the D-125-2-verified cause named (server.js 11376-11386 catch / 9284-9336 one db.tx + db-adapter 646-686 / i18n-scan 1638 + exit 1705-1707) and the evidence tier = attempted ×3 window (2 stops: 18e47a38 workspace-logo D-09/A4, bd542015 backup-ftp-client T10); verifier re-grepped all cause cites on 502b9dc6 (route :11335, logWarn :11384, keyed 500 :11385, db.tx :9284, 200 :9337, sqliteTx :646, pgTx :667, main :1638, exit :1705-1707 — all present); no row cites isolated green as closure basis; verifier's own 3rd contention stop + isolated-green null result confirms the cause |
| 3 | Three WINDOWS.md F1-shape closure rows after :206, frontmatter counters untouched (PARK-04) | ✓ VERIFIED | Rows at WINDOWS.md :207/:208/:209 in the F1 shape (`\| deviation \| 125 \| <file> \| <line> \| …Park record closed, not rewritten.`), immediately after the 118 F1 row at :206; `grep -c "CLOSED 2026-11-29 by 125"` = 3; `git diff 502b9dc6..HEAD --numstat -- .planning/WINDOWS.md` = 3 insertions, 0 deletions; counter-line diff = 0 |
| 4 | Governing actuals 2832/2801/31/0 recorded as superseding "2829", record-don't-rewrite (D-125-4) | ✓ VERIFIED | Actuals present in both burst transcripts (`tests 2832`, honest `fail 1` exit 1 recorded — never forced green); the session's confirming green run (2832/2801/31/0 exit 0) recorded in 125-02-SUMMARY/closeout; REQUIREMENTS.md carries the PARK-02 supersession wording; ROADMAP line not rewritten; verifier re-run 2832/2800/31/1 recorded above as corroborating contention evidence, not a regression (victim unrelated to all park code paths; isolated green) |
| 5 | Runner configuration untouched at closeout: concurrency count 1, package.json version-line-only diff, playwright + .prettierrc.json byte-identical, skip census 3, no retry added (PARK-05) | ✓ VERIFIED | All anchors re-run by the verifier: `grep -c -- '--test-concurrency=2' package.json` = 1; `git diff b4774cb1 -- package.json` body = version lines only (3.12.0→3.13.0); `git diff --stat b4774cb1 -- e2e/playwright.config.mjs .prettierrc.json` = empty; `git grep -o '\.skip(' HEAD -- test/ \| wc -l` = 3; test/ phase diff `.skip(` count = 0; `grep retry package.json` = empty |
| 6 | Phase diff is docs-only: test header comment appends + WINDOWS rows + notes; no src/, server.js, or script behaviour change; pins intact | ✓ VERIFIED | `git diff 502b9dc6..HEAD --stat -- server.js src scripts` = empty; test/ diff = 20 insertions, 0 deletions (comment appends only); i18n pins 634/95/64 present at i18n-shell.test.mjs:349-351 + i18n-toast.test.mjs:302-304; three-file i18n quick-run: 52/52/0 pass |

**Score:** 6/6 truths verified (0 present-but-behavior-unverified)

### Deferred Items

None — no gap was deferred; no gaps found.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `test/governance.test.mjs` | CLOSED (125) annotation, name-keyed, docs-only append | ✓ VERIFIED | 1 occurrence; +7/-0 lines in phase diff |
| `test/backup-routes.test.mjs` | CLOSED (125) annotation, name-keyed | ✓ VERIFIED | 1 occurrence; +8/-0 lines |
| `test/locale-registry-fixture.test.mjs` | CLOSED (125) annotation, name-keyed | ✓ VERIFIED | 1 occurrence; +5/-0 lines |
| `.planning/WINDOWS.md` | Three F1-shape closure rows | ✓ VERIFIED | :207-209, +3/-0, counters untouched |
| `notes/125-01-coordinates.txt` | Format-2 transcript, verbatim grep -n on closing commit | ✓ VERIFIED | Closing sha 502b9dc6 recorded; every coordinate quote re-verified by the verifier |
| `notes/125-02-tier1-run{1,4}.txt` | Burst transcripts with honest exit codes | ✓ VERIFIED | run1: 2832/2800/31/1 exit 1 on 18e47a38; run4 + terminal bookkeeping: bd542015, owner decision recorded |
| `notes/125-02-closeout.txt` | Closeout transcript + criterion-5 proof | ✓ VERIFIED | Task verifies + immutability anchors quoted verbatim |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| 125-01 header annotations | WINDOWS.md rows | "WINDOWS.md row is authoritative"; rows quote the same NAME keys | ✓ WIRED | Name keys match verbatim across the three headers and rows |
| D-125-2-verified causes (125-01 transcript) | WINDOWS verdict text | Cause cites carried into each row | ✓ WIRED | server.js/db-adapter/i18n-scan cites identical in transcript and rows; re-grepped on 502b9dc6 |
| Evidence window transcripts | Documented-closure verdicts | Run shas + victims cited in rows and SUMMARY | ✓ WIRED | 18e47a38 / bd542015 named in all three rows |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Full-suite gate (criterion 4 re-run) | `npm test` | 2832/2800/31/**1**, exit 1 — victim backup-routes.test.mjs:307 D-21 throttle (fifth distinct singleton; parked :602 test passed in-run) | ✗ FAIL (expected contention null result — see note) |
| Contention classification of that victim | `node --test test/backup-routes.test.mjs` | 16 tests / 15 pass / 0 fail / 1 skipped — isolated green | ✓ PASS |
| Parked test itself in full suite | grep run log | "restore upload: a re-uploaded instance archive publishes as uploaded-<name>…" ✔ PASS in the verifier run | ✓ PASS |
| i18n pins (634/95/64) | `node --test test/i18n-shell.test.mjs test/i18n-toast.test.mjs test/i18n-core-features.test.mjs` | 52 tests / 52 pass / 0 fail | ✓ PASS |

**Note on the full-suite re-run:** criterion 4's recorded actuals (2832/2801/31/0 exit 0 — 124's formal gate + the session's confirming run) are the contract, per D-125-4 record-don't-rewrite. The verifier's re-run red is a non-family, non-park singleton timing flake that vanishes isolated — precisely the documented cause the parks close on. Per the phase goal and D-125-1 ("ANY other red stops the phase — record-don't-skip"; retry-as-closure forbidden), this is recorded as independent corroboration of the documented cause, NOT a gap against the phase goal. Requiring a deterministic green gate here would demand the exact outcome proven unachievable and explicitly excluded by the owner's D-125-1-terminal decision.

### Probe Execution

None declared — phase is a docs-only closure phase; no `scripts/*/tests/probe-*.sh` apply.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| PARK-02 | 125-01, 125-02 | Name-keyed parks, line numbers as hints, coordinates corrected | ✓ SATISFIED | Truth 1 |
| PARK-03 | 125-02 | Closure at the evidence tier the result supports; documented-closure path taken legitimately | ✓ SATISFIED | Truth 2 |
| PARK-04 | 125-02 | F1-shape WINDOWS closure rows, counters untouched | ✓ SATISFIED | Truth 3 |
| PARK-05 | 125-02 | No skip added, no retry, --test-concurrency=2 unchanged | ✓ SATISFIED | Truth 5 |

No orphaned requirements — REQUIREMENTS.md maps exactly PARK-02/03/04/05 to Phase 125, all marked Complete, all evidenced.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| test/governance.test.mjs | 13 | "parked as future housekeeping" | ℹ️ Info | Pre-existing 121-03 park-record language (documented disposition), not new debt; runner serialization follow-up is intentionally parked |
| test/backup-routes.test.mjs | — | pre-existing documented .skip (e2e/MinIO tracers) | ℹ️ Info | Pre-existing, unchanged by this phase; skip census 3 holds |

### Human Verification Required

None. The two human checkpoints this session (window stop 1, owner-directed documented closure at stop 2) ARE the human verification for the only judgment call in this phase; the decision is recorded in 125-02-SUMMARY deviations and the run4 terminal bookkeeping.

### Gaps Summary

None. All five phase criteria hold on the documented-closure path:

1. **Criterion 1 (PARK-02)** — name-keyed headers + rows; corrected coordinates (602/211+269-270/162) independently grep-verified on closing commit 502b9dc6.
2. **Criterion 2 (PARK-03)** — documented closure legitimately reached: ×3 window ATTEMPTED, 2 stops on 2 distinct singleton victims (transcripts honest, exit 1 never forced green); verdict + named cause in every row; no isolated-green closure; the verifier's own third contention stop (fifth distinct victim, isolated green) independently demonstrates the cause.
3. **Criterion 3 (PARK-04)** — three F1-shape rows after :206, counters untouched.
4. **Criterion 4 (actuals)** — 2832/2801/31/0 recorded per D-125-4; verifier re-run contention red recorded above as corroborating evidence.
5. **Criterion 5 (PARK-05)** — all runner-immutability anchors re-verified green.

Deviations ledger verified complete in 125-02-SUMMARY: D-125-1-terminal owner decision + four equivalent-intent substitutions (tail -1, run-sha, diff-header grep, notes/ path) — each documented with its rationale.

---

### must_haves verdict table

| # | Must-have | Verdict |
|---|-----------|---------|
| 1 | Parks name-keyed, coordinates corrected (PARK-02) | verified |
| 2 | Honest closure at the supported evidence tier — documented, cause identified, unfixed (PARK-03) | verified |
| 3 | Three F1-shape WINDOWS rows, counters untouched (PARK-04) | verified |
| 4 | Governing actuals 2832/2801/31/0 recorded, record-don't-rewrite | verified |
| 5 | Runner config untouched, no skip/retry/concurrency drift (PARK-05) | verified |
| 6 | Phase diff docs-only; pins 634/95/64 intact; no src/server.js behaviour change | verified |

---

_Verified: 2026-11-30_
_Verifier: the agent (gsd-verifier)_
