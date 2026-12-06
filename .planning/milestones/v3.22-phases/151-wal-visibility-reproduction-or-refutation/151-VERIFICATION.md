---
phase: 151-wal-visibility-reproduction-or-refutation
verified: 2026-12-06T12:39:26Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-01-PLAN.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-01-SUMMARY.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-02-PLAN.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-02-SUMMARY.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs-concurrency2.jsonl
  - .planning/phases/151-wal-visibility-reproduction-or-refutation/wal-trace-runs.jsonl
  - test/wal-visibility-trace.test.mjs
covered_digest: "v2:sha256:747beb2fda726097b010bbb014f177d1d2a82740776545a828c43bf9788b844c"
behavior_unverified: 0
overrides_applied: 0
warnings:
  - id: W1
    scope: "151-WAL-TRACE-FINDING.md §2 'In harness' column + §3 ordering citation"
    issue: >-
      Harness-side line citations (e.g. sink '135-165', teardown '393-396', ordering '220-391')
      match no committed harness revision — they reference a pre-commit working draft
      (~100 lines shorter header). In the tested revision d7f2dc1b the sink is at :233,
      boot at :266, blob at :289, teardown at :412; HEAD (post-prettier 98bde3d1) shifts again.
      Every claim those citations support was independently re-verified against the code
      (all 8 replay elements + Steps A-E ordering present and correctly sequenced), and all
      PRIMARY source citations (backup-scheduler.test.mjs ×8 ranges, server.js:4547/4572,
      db-adapter.mjs:714-716 + 1016-1023, helpers/server.mjs:211-219, export/backup.js:166-182,
      147-BACKUP-EVIDENCE.md:34/99-103) are accurate. Verdict-preserving documentation-precision
      defect only; downstream consumers (152/153) do not depend on the stale column.
  - id: W2
    scope: "151-02-SUMMARY.md frontmatter/prose + 151-WAL-TRACE-FINDING.md §4 header/§6"
    issue: >-
      Known doc-total inconsistency: '44+20 run records' / '×64 records total (44 + 20)'
      misstate the totals. Actual: 24 + 20 = 44 physical rows (40 faithful replays — 20
      sequential budget + 20 concurrency-2 — plus 4 Plan 01 verification controls 1+3).
      Finding §10 artifact index carries the correct accounting. All properties asserted
      under the wrong multiplier (writerApiConfirmedRow true, rollback control clean,
      outcome normal) independently verified TRUE across all 44 records. Reconciled
      downstream without rewriting Phase 151: 152-DISPOSITION §2 ('44 physical rows …
      does not propagate the conflicting totals') and 153 ledger §2 ('44 rows incl. four
      controls'). Verdict-preserving.
---

# Phase 151: WAL-Visibility Reproduction or Refutation — Verification Report

**Phase Goal:** The Phase 147 WAL-visibility divergence is either reproduced at the application level with a two-process controlled trace, or honestly refuted — the finding is documented with file:line evidence either way, with no checkpoint used as a diagnosis shortcut.
**Verified:** 2026-12-06T12:39:26Z
**Status:** PASSED
**Re-verification:** No — initial verification (no previous 151-VERIFICATION.md; Step 0 checked)

> **Retroactive context.** This verification is retroactive, carried by the Phase 153 close-out
> gate: the current tree is released candidate `feefd23b` + subsequent planning/audit commits
> (HEAD `40d7655a`). Phase 151's own commits (`d7f2dc1b` harness, `9529189f` evidence +
> deferred-items, `a4bdb9f5` finding doc) were fully consumed downstream — 152-DISPOSITION §2
> recorded the refutation-driven "no adapter change required" disposition, and 153 independently
> re-ran the gated harness at the candidate (5/5 witnesses, 153-EVIDENCE §2) with the historical
> trace guarded byte-intact. All checks below were re-executed against the current tree; SUMMARY
> claims were treated as leads, not evidence.

## Goal Achievement

### Observable Truths (ROADMAP SC 1-3 + PLAN must_haves merged, deduplicated)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | **SC-1:** A two-process controlled trace (separate from the D-89 track) captures effective journal modes, checkpoint result rows, reader-snapshot state, DB/WAL/SHM file identities and handle-close ordering under the Phase 147 held-upload interleaving | ✓ VERIFIED | `test/wal-visibility-trace.test.mjs` read in full (494 lines, substantive): fresh-reader child via `spawnSync` (:384-391, `db-adapter.test.mjs:509-529` pattern), held-reader child via separate async `spawn` with stdin-'go'/READY/FINAL stdout protocol (:320-331, :396-402) — two distinct processes, separate from D-89's restore-instance fork probes. Captured per probe: `pragma journal_mode` (fresh :138/148, held :172/190, checkpoint child :205/207 — all 44 records `wal`); checkpoint result rows `{busy,log,checkpointed}` (`postHocCheckpoint`, present ×44); reader-snapshot state (`heldReader {baseline,heldReRead,afterTxEnd}` + `data_version`/`data_version_after` — 0/0/1 ×44); DB/WAL/SHM identities (`files{db,wal,shm}` with `ino/dev/size/mtimeMs` in both children :143-149, :187-191); handle-close ordering (finally chain `releaseUpload → server.stop → closeAllConnections → sink.close → heldChild.kill` only after FINAL, :427-438; finding §4 timeline row). 147 interleaving: all 8 replay elements present, each source citation line-verified against `test/backup-scheduler.test.mjs` (sink :179-218, boot :221-230, task-before-run :236-238, 48 MiB blob :242, deadline hold-wait :250-261, future clock :263-271, teardown :313-318, single deliberate deviation = raw cross-process read at :274-283 comment) |
| 2 | **SC-2:** Fresh-transaction visibility vs held-snapshot staleness are measured as separate comparisons; uncommitted and rolled-back writes stay invisible; no test-triggered checkpoint, no writer-shutdown-ordering proof | ✓ VERIFIED | **Separate comparisons:** Step C fresh reader (spawnSync child) and Step D held reader (separate async child, spawned and READY-pinned BEFORE the sweep fires — :317-331 precede `schedulerPass` at :337); verdict logic at :424 reads only `writerApiConfirmedRow && rollbackControlClean && !freshReaderSawCommittedRow` — heldReader fields never enter (Pitfall 3). **Invisibility:** Step B rollback control (`begin immediate` → marker INSERT → `rollback`, :366-377); fresh child counts markers (:141); `rollbackControlClean === true` and `rollbackControl.freshReaderCount === 0` on **all 44 records** (machine-checked). Writer-API commit confirmation (Step A, :341-363) gates every probe — `writerApiConfirmedRow: true` ×44; an unconfirmed run aborts as a non-visibility failure (none did). **No test-triggered checkpoint:** `wal_checkpoint` appears exactly once in executable code — the Step E post-hoc child (:206), spawned only after Steps C and D complete and after `releaseUpload`/`waitRunFinished` (:406-417); `postHocCheckpoint {0,0,0}` ×44. **No writer-shutdown-ordering proof:** both comparisons are taken while the upload is still held and the server is up (release at :406 comes after); finding §3 states the exclusion explicitly ("no writer-shutdown-ordering proof (criterion 2, out of scope)"). Behavioral evidence: the 44 committed JSONL records are machine-written runtime output of exactly this ordering (crash-safe per-run `fs.appendFileSync`, :457), and both 152 (§1, 5/5 strict validation) and 153 (§2, 5/5 at candidate `feefd23b`, timing order asserted on all five runs) independently re-exercised it |
| 3 | **SC-3:** The finding is documented with file:line evidence as reproduced-defect or refuted — a non-reproduction is labeled honestly and escalated, not papered over | ✓ VERIFIED (with WARNING W1) | `151-WAL-TRACE-FINDING.md` header: **"Verdict: refuted"**; honest non-reproduction language throughout ("this is a non-reproduction record, and nothing was repaired because there was nothing at the application level to repair", §9 "carries no fixed-claim label"); forbidden "probably fixed" label **absent from the finding doc** (grep-verified; the phrase survives only in negation contexts in the harness comment :492 and the deferred-items watch condition :24). **Escalation (D-06):** `deferred-items.md` watch item names the 147 observation with citation (`147-BACKUP-EVIDENCE.md:99-103` — PASSIVE `log:0` vs FULL `log:4`, verified at those lines), retains it ("not deleted"), designates the standing gated harness as the live-recurrence instrument, and states the watch condition. **Verdict substance machine-confirmed:** 40 faithful replays = 20 sequential budget rows (ts-group @20:55, runs 1-20) + 20 concurrency-2 rows (@20:57, runs 1-20), `outcome: 'normal'` on all 44 records, zero `reproduced`. **file:line evidence:** all primary citations verified accurate (see Truth 1 + `server.js:4547`/`server.js:4572` refusal INSERTs, `db-adapter.mjs:714-716` autocommit `run()`, `db-adapter.mjs:1016-1023` boot pragmas, `helpers/server.mjs:211-219` withDb open→busy_timeout→read→close, `export/backup.js:166-182` in-memory claim, `147-BACKUP-EVIDENCE.md:34` concurrency shape). WARNING W1: the secondary "In harness" column cites a pre-commit draft's line numbers — every underlying claim re-verified against code; verdict-preserving |
| 4 | Running `node --test test/wal-visibility-trace.test.mjs` with `GSD_WAL_TRACE` unset skips instantly (exit 0, zero suite cost) — D-04 (Plan 01 T1) | ✓ VERIFIED | **Behaviorally executed by this verifier (once):** output `tests 1 / pass 0 / fail 0 / skipped 1`, `EXIT=0`, test duration 0.92 ms (suite duration 107 ms). Gate is value-checked, not presence-checked: `process.env.GSD_WAL_TRACE === '1' ? test : test.skip` (:84) |
| 5 | With the gate on, each run produces a per-run JSONL record carrying writer-API commit confirmation, fresh-reader probe, held-reader probe, rollback control, and post-hoc checkpoint rows (Plan 01 T2) | ✓ VERIFIED | Programmatic parse of all 44 committed rows: every record carries `writerApiConfirmedRow(===true)`, `freshReader{count=1,journal_mode=wal,sqlite,files{db,wal,shm},fs,ru,freemem}`, `heldReader{baseline=0,heldReRead=0,afterTxEnd=1}`, `rollbackControl{writerInserted,freshReaderCount=0}` + `rollbackControlClean=true`, `postHocCheckpoint{busy:0,log:0,checkpointed:0}` — uniform across both artifacts. Driver asserts record completeness in-file (:465-474) and appends crash-safely per run (:457) |
| 6 | The full refutation protocol ran: ≥20 faithful-replay attempts on one machine with Node/SQLite versions captured at runtime, plus the concurrency-2 invocation (Plan 02 T1, D-02) | ✓ VERIFIED | `wal-trace-runs.jsonl` = 24 rows (Plan 01 verification groups 1-run @20:53 + 3-run @20:54, then the declared 20-run budget @20:55 — matches finding §10 accounting); `wal-trace-runs-concurrency2.jsonl` = 20 rows @20:57 from the exact 147 concurrent-load shape (`--test-concurrency=2` with `test/group-mappings-api.test.mjs`, documented :56-60). Runtime environment pinned in every record: `node: v24.21.0`, `sqlite: 3.53.4` (uniform across all 44 — machine-checked); tmpfs type + free-space/freemem per record (finding §1) |
| 7 | H-A..H-E are each ruled in/out with evidence; the D-05 SQLite-WAL-vs-pg-MVCC paragraph is present (docs only, no pg runtime observation) (Plan 02 T4) | ✓ VERIFIED | Finding §7 disposition table: H-A ruled most-likely-IN as the explanation of 147 (commit-boundary race; A3 caveat honestly stated — "best-supported narrative, not a proven reconstruction"), H-B OUT (no intra-run inode divergence — `files` fields), H-C OUT for the app topology (`withDb` shape verified at `helpers/server.mjs:211-219`, no `begin`/pin), H-D OUT at this isolation depth (20 concurrency-2 runs), H-E controlled per D-02 (constant environment) — each row carries an evidence pointer into the JSONL/finding sections. §8 MVCC paragraph present with sqlite.org/wal.html + isolation.html citations via STACK.md and an explicit "no pg runtime observation was made" disclaimer |
| 8 | Evidence artifacts: 24 + 20 = 44 rows total, byte-clean vs candidate `feefd23b`, immutable since `9529189f` | ✓ VERIFIED | `wc -l` → 24 + 20 = 44 (matches the reconciled accounting; see WARNING W2 for the SUMMARY/finding misstatement). `git diff --exit-code feefd23b -- <both files>` → clean (exit 0, "BYTE-CLEAN"). `git log 9529189f..HEAD -- <both files>` → empty (immutable since creation). Independently corroborated by 153-EVIDENCE §2 provenance guard (24+20, guard exit 0) |

**Score:** 8/8 truths verified (0 present, behavior-unverified)

Behavior-dependence note (Truths 2, 4, 5, 6): the ordering/separation invariants are not certified on
symbol presence — they rest on (a) machine-written runtime records committed as evidence (44 rows,
all fields uniform), (b) this verifier's own unset-gate behavioral run, and (c) two independent
downstream gated re-executions with strict JSONL validation (152-DISPOSITION §1: 5/5;
153-EVIDENCE §2: 5/5 at the frozen candidate, "timing order asserted on all five runs"). The gated
batch was deliberately NOT re-run by this verifier: the plan forbids a second gated run, and the
witness protocol above is the designated evidence.

### Deferred Items (Step 9b)

None — no gaps to filter. (The phase's own `deferred-items.md` entries are D-06 dispositions, not
verification gaps; the WAL watch item is DECIDED with the standing instrument as final disposition,
and the two transient flakes were routed to the next milestone at v3.22 close-out.)

### Advisory (New Scope, Unevidenced)

None — initial verification; the re-verification evidence gate does not apply.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `test/wal-visibility-trace.test.mjs` | Permanent env-gated two-process trace harness + N-run driver | ✓ VERIFIED | 494 lines at HEAD; substantive (full replay composition, three child-probe scripts, ordering enforcement, crash-safe JSONL driver, integrity asserts); wired — executed by `node --test` (named 33rd skip in the 153 baseline reconciliation), referenced by finding §10, deferred-items standing-instrument clause, 152/153 witnesses. Semantically identical to tested revision `d7f2dc1b`: the only later change is prettier reflow `98bde3d1` (whitespace-stripped comparison diverges solely by 3 prettier trailing commas; full `-w` diff reviewed hunk-by-hunk — zero semantic change) |
| `.planning/phases/151-…/wal-trace-runs.jsonl` | ≥20 per-run records (created only when gate on) | ✓ VERIFIED | 24 rows (1+3 controls + 20 budget), all parse, all `outcome:'normal'`, complete field shape; byte-clean vs `feefd23b`; immutable since `9529189f` |
| `.planning/phases/151-…/wal-trace-runs-concurrency2.jsonl` | Concurrency-2 (H-D) invocation outcome | ✓ VERIFIED | 20 rows, runs 1-20, all `outcome:'normal'`, same uniform field contract; byte-clean; immutable |
| `.planning/phases/151-…/151-WAL-TRACE-FINDING.md` | Honest verdict + D-07 forensics + H-A..H-E + D-05 + 152 routing | ✓ VERIFIED | 141 lines, all 10 planned sections present; verdict `refuted`; WARNING W1 (stale harness-column citations) and W2 (total misstatements in §4 header/§6) recorded — both verdict-preserving |
| `.planning/phases/151-…/deferred-items.md` | D-06 watch item naming the 147 observation + standing harness | ✓ VERIFIED | Non-comment content names 147 (with `147-BACKUP-EVIDENCE.md:99-103` citation) and `test/wal-visibility-trace.test.mjs` (Plan 02 Task 2 REFUTED-branch grep contract re-passed); watch condition includes the never-"probably fixed" rule; v3.22 close-out resolution recorded on top (DECIDED 2026-12-06) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| Writer-side commit evidence (`GET /api/backup/runs?taskId=`) | Fresh-reader probe | Step A precedes Steps C/D in `runOnce` (H-A bound) | ✓ WIRED | Code order :341-363 → :383-402; abort-on-unconfirmed at :356-361; `writerApiConfirmedRow:true` ×44 with `timings.writerConfirmedAt < freshProbedAt` fields present |
| `test/backup-scheduler.test.mjs:174-318` | `test/wal-visibility-trace.test.mjs` | Verbatim-in-shape replay of all 8 elements (D-01) | ✓ WIRED | Every source range line-verified; the single deliberate deviation (raw cross-process read) present and documented in both files' comments |
| Held-reader child | Sweep firing | READY line before `schedulerPass` (snapshot pinned pre-commit) | ✓ WIRED | Spawn :320-324, READY wait :329-331, sweep :337; `heldReader.baseline=0, heldReRead=0, afterTxEnd=1` ×44 proves the pin preceded the commit |
| Finding verdict | Phase 152 remedy selection | Refutation → "no adapter change required" (D-06) | ✓ WIRED | Consumed downstream: 152-DISPOSITION §2 records the collapse citing `151-WAL-TRACE-FINDING.md:78-85,108-115` (lines verified verbatim); REQUIREMENTS.md marks STO-02 "no adapter change required" |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `wal-trace-runs*.jsonl` | Per-run records | Machine-written by the harness (`fs.appendFileSync` :457) from live child-probe stdout at runtime — never hand-authored or statically returned | Yes — runtime-captured node/sqlite versions, inodes, FS type, timings, resource usage embedded in every row | ✓ FLOWING |
| Finding-doc claims | Verdict counts | Trace to JSONL fields (re-derived independently by this verifier: outcomes, controls, versions, group timestamps) | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Default-off skip (Truth 4) | `node --test test/wal-visibility-trace.test.mjs` (gate unset, run ONCE) | `tests 1 / pass 0 / fail 0 / skipped 1`, `EXIT=0`, test 0.92 ms | ✓ PASS |
| JSONL record contract (Truths 5, 6, 8) | Inline `node -e` strict parse of both artifacts | 24 + 20 rows; uniform `outcome:'normal'`, writer-confirm ×44, fresh count=1 ×44, rollback clean ×44, held 0/0/1 ×44, checkpoint {0,0,0} ×44, node `v24.21.0` + sqlite `3.53.4` constant | ✓ PASS |
| Artifact immutability (Truth 8) | `git diff --exit-code feefd23b -- W1 W2`; `git log 9529189f..HEAD -- W1 W2` | exit 0 (byte-clean); empty log (immutable) | ✓ PASS |
| Harness semantic stability | Whitespace-stripped compare `d7f2dc1b` vs HEAD + full `-w` diff review | Divergence = 3 prettier trailing commas only; all hunks are reflow | ✓ PASS |
| Gated batch (reproduction protocol) | NOT RUN by this verifier | Plan 02 budget forbids a second gated run; cited witnesses instead: 152-DISPOSITION §1 (5/5 validated) and 153-EVIDENCE §2 (5/5 at candidate `feefd23b`, timing order asserted) | ? SKIP (witnessed) |

### Probe Execution

N/A — no `scripts/*/tests/probe-*.sh` in the repo and no probe declared in the 151 plans/summaries
(discovery commands returned empty).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| STO-01 | 151-01, 151-02 | Phase 147 WAL-visibility divergence reproduced or refuted with a two-process controlled trace capturing journal modes, checkpoint rows, reader-snapshot state; finding documented with file:line evidence either way | ✓ SATISFIED (refuted branch) | Harness exists and is faithful (Truths 1, 2); protocol ran ≥20 + concurrency-2 with runtime-pinned environment (Truth 6); finding labeled `refuted` with verified file:line evidence and honest non-reproduction escalation (Truth 3); REQUIREMENTS.md shows STO-01 `[x]` Complete and STO-02 collapsed to "no adapter change required" per the refutation routing |

No orphaned requirements: REQUIREMENTS.md maps only STO-01 to Phase 151, and both plans declare
`requirements: [STO-01]`.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `test/wal-visibility-trace.test.mjs` | 493 | Trailing `assert.ok(true)` | ℹ️ Info | Intentional instrument design, commented in place (:489-492): the gated test is a measurement instrument that stays green either way; a reproduction surfaces loudly via console + `outcome:'reproduced'` JSONL records, and the verdict lives in the finding doc (ROADMAP criterion 3). NOT a stub — substantive asserts fire throughout each run (`fired===1` :338, writer-confirm abort :356-361, child-failure throws :390/:401/:416, artifact-integrity :465-474). The 152/153 witness protocol is the downstream consumer of reproduction signals |
| `151-WAL-TRACE-FINDING.md` | §2/§3 | Stale harness-column line citations | ⚠️ Warning (W1) | See frontmatter W1 — documentation precision only; every underlying claim re-verified against code; verdict-preserving |
| `151-02-SUMMARY.md` / finding §4 header, §6 | frontmatter :10; §4 :62; §6 :90-91 | Doc-total misstatement ("44+20", "×64"; actual 24+20=44) | ⚠️ Warning (W2) | See frontmatter W2 — properties hold across all 44 records; reconciled downstream by 152-DISPOSITION §2 and 153 ledger §2 without rewriting Phase 151; verdict-preserving |
| Harness + finding + deferred-items | — | Debt markers (`TBD`/`FIXME`/`XXX`), `TODO`/`HACK`/`PLACEHOLDER`, "probably fixed" in the finding doc | ✓ None | All greps clean; "probably fixed" appears only in negation contexts (harness comment :492, watch condition deferred-items :24) — the finding doc itself is free of the forbidden label (Plan 02 Task 3 grep contract re-passed) |

### Zero Product Diff (Truth-level audit)

Phase commit range `d7f2dc1b^..a4bdb9f5` touches exactly: `test/wal-visibility-trace.test.mjs`
(new, gated) + five planning artifacts (151-01-SUMMARY, finding, deferred-items, both JSONLs).
`db-adapter.mjs`, `server.js`, `test/helpers/server.mjs` untouched — read-only observation surfaces
as contracted. No new dependencies (node builtins + in-repo modules only), no DDL (rollback marker
is a rolled-back INSERT). The only later touch to the harness is the repo-wide prettier reflow
`98bde3d1` (format-only, proven above) — not a Phase 151 commit.

### Human Verification Required

None. Nothing in this phase requires human senses or live-session judgment: the gated runtime
behavior is captured in committed machine records and independently witnessed twice downstream
(152: 5/5, 153: 5/5 at the frozen candidate), the default-off skip was behaviorally executed by
this verifier, and both WARNINGs are fully resolved documentation observations already reconciled
by downstream dispositions — no open decision remains for a human.

### Gaps Summary

No gaps. All 8 merged must-haves verified against the current tree with code-level reads,
machine re-derivation of all 44 evidence records, one behavioral unset-gate run, byte-immutability
proofs against the released candidate, and downstream witness citations in place of a forbidden
second gated run. The refuted verdict is honest, escalated (named 147 watch item + standing
instrument), and evidence-traceable; the two recorded WARNINGs (stale harness-column citations;
doc-total misstatement) are verdict-preserving and already reconciled by 152-DISPOSITION §2 and
153-EVIDENCE §2. Phase 151's goal — reproduce or honestly refute with file:line evidence and no
checkpoint shortcut — is achieved.

---

_Verified: 2026-12-06T12:39:26Z_
_Verifier: the agent (gsd-verifier) — retroactive verification carried by the Phase 153 gate; current tree = released candidate `feefd23b` + planning commits (HEAD `40d7655a`)_
