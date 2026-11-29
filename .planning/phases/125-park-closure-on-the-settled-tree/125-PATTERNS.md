# Phase 125: Park Closure on the Settled Tree - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 8 (3 test-file header edits, 1 WINDOWS.md edit, 3+ notes/ transcripts, 2 planning-record reads)
**Analogs found:** 8 / 8 — this is an evidence phase: all "code" is comment blocks, a ledger table, and shell-run transcripts. All analogs verified `git ls-files` tracked ✓.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/backup-routes.test.mjs` (header append) | test comment record | annotate-not-rewrite | `test/backup-scheduler.test.mjs:209-212` (121's precedent) + 125-RESEARCH exact spec | exact |
| `test/governance.test.mjs` (header append) | test comment record | annotate-not-rewrite | same | exact |
| `test/locale-registry-fixture.test.mjs` (header append) | test comment record | annotate-not-rewrite | same | exact |
| `.planning/WINDOWS.md` (append after :206) | docs ledger | append-only closure rows | `WINDOWS.md:206` (the F1 row itself — 119-01 closed it in place) | exact |
| `notes/<plan>-<name>.txt` ×3 run transcripts | evidence transcript | verbatim command+output record | `notes/124-01-gate-cycle.txt` (Format 2) | exact |
| `.planning/phases/125-.../125-VERIFICATION.md` (figures) | verification record | record-don't-rewrite | D-125-4 / D-124-5 precedent | role-match |
| D-125-1 retry protocol (process, no file) | process protocol | one-retry-restart-count | D-124-4 (124-CONTEXT.md:31) | exact parent |
| Coordinate re-verification (process) | evidence method | grep -n + verbatim quote | criterion 1 method + 125-RESEARCH verbatim-quote convention | exact |

## Pattern Assignments

### 1. The three header corrections (annotate-not-rewrite)

**Precedent analog (121's mapped precedent, verified tracked):** `test/backup-scheduler.test.mjs:209-212` — a widened assertion annotated without rewriting the record:

```js
/* v3.13 Phase 119 (SF-01/SF-03): the throw path now records an honest
   `failed` row (server.js sweep catch, UPDATE-then-INSERT). Both outcomes
   satisfy D-06 never-silent, so accept either — pinning only
   skipped_overlap would just relocate the ~9% race one assertion down. */
```

Shape to copy: dated `/* Phase N (IDs): ... */` comment block that states the correction + the reason, placed adjacent to (never replacing) the historical record. 121-PATTERNS's analog table row "annotate-not-rewrite → test/backup-scheduler.test.mjs:198-201" is the direct parent of this phase's operation.

**What to append per park — 125-RESEARCH gives the exact text (A1: wording is discretionary, name-keying and annotate-not-rewrite are not):**

| File | Append after | Spec |
|------|--------------|------|
| `test/backup-routes.test.mjs` | line 53 (VERDICT tail end), before `import assert` at :54 | 125-RESEARCH.md:153-162 — `// CLOSED (125, PARK-02/03/04): ...` keyed on the test NAME ("restore upload: …", currently at :602; :539/:534 demoted to historical hints); cause re-verified: route server.js:11335, honest catch :11376-11386 (keyed 400/413/500, logWarn :11384) |
| `test/governance.test.mjs` | line 16 (end of `*/` block) | 125-RESEARCH.md:168-176 — keyed on "delete with full dispositions → 200 …" (currently :211, member_released assertion :269-270; :202/:247 hints; the misattributed members test at :282); cause: server.js:9218-9219, one db.tx :9284-9336, rollback pinned db-adapter.mjs:646-658/667-686 |
| `test/locale-registry-fixture.test.mjs` | line 15 (end of block) | 125-RESEARCH.md:182-188 — keyed on "the i18n scan gate reports zero findings across the fixture lifecycle" (currently :162; the header's :165 is the assertion line inside it); cause: i18n-scan.mjs main() :1638, exit contract :1705-1707 — deterministic |

**Verified current header state (grep/read this session, HEAD tree):**
- backup-routes header `:25-53`: cites `:539` (line 26), `governance :242` (line 34), family list "backup-routes :539, locale-registry-fixture, and governance :197 … members test at :253" (:36-38), VERDICT tail :51-53 citing `server.js:10971-10977`. Append-only after :53.
- governance header `:1-16`: cites ":202" (:4), ":258, not :247-inside-:202" (:7), family record "backup-routes :534 + locale-registry-fixture :165 + this file's :202" (:10-11), VERDICT tail :13-16 citing `server.js:12136, db-adapter.mjs:636-671`. Append-only after :16.
- locale header `:1-15`: cites "(:165, …)" (:4), family "backup-routes :534 and governance :197" (:9-10), VERDICT tail :12-15. Append-only after :15.

**The `:242`-vs-`:253` disagreement** (121 documented it, it got worse): the backup-routes header still quotes `governance :242`/`:253` while governance's own header says `:202`/`:258`/not-:247, and the current truth is delete test :211 / members test :282. The appended closure annotations resolve this by demoting ALL old numbers to historical hints and naming WINDOWS.md as authoritative — exactly the annotate-not-rewrite rule; do not rewrite the historical lines themselves.

**Docs-only constraint (D-125-3, binding):** pure comment-line appends; no assertion, no skip, no test logic touched. Run `npx prettier --check test/<file>` after each header edit (Pitfall 2).

### 2. F1-shape closure rows (WINDOWS.md)

**Analog:** `.planning/WINDOWS.md:206` — the F1 row, verified verbatim this session (last line of the file, a standalone markdown table after the JSON block, no header row):

```markdown
| deviation | 118 | test/backup-scheduler.test.mjs | 197 | F1-sweep park: D-06 rows=0 transient is a sweep-side swallowed runExport throw (server.js:4147), pre-existing (5/20 A/B on original code); parked into EPIPE-class record — **CLOSED 2026-11-29 by 119-01 (SF-01/SF-02/SF-03):** the sweep catch now records the honest `failed` row (UPDATE-then-INSERT, guarded) and fires the 87-03 failure email; `:198` widened to `failed|skipped_overlap`; overlap test ×20 isolated green. Park record closed, not rewritten. |
```

**Row anatomy → new-row mapping (5 columns, D-125-3b tension resolved per 125-RESEARCH):**

| F1 column | New rows carry |
|-----------|----------------|
| `deviation` | `deviation` (literal) |
| `118` (phase) | `125` |
| `test/backup-scheduler.test.mjs` (file) | the three park test files |
| `197` (line) | current line **as hint** (602 / 211 / 162) — keyed on test NAME in the description |
| disposition text | `… — **CLOSED 2026-11-29 by 125 (PARK-02/03/04):** <name-keyed test, D-125-2-verified cause, evidence tier, verdict>. Park record closed, not rewritten.` |

**Where the worked example closed:** 119-01 closed the F1 row itself in place — it did not rewrite the parked record, it appended the `**CLOSED … by 119-01 (SF-01/SF-02/SF-03):** … Park record closed, not rewritten.` clause inside the row. The three new rows follow the same clause skeleton verbatim.

**Insertion point:** append the three rows immediately after line 206 (end of file). Do NOT touch the frontmatter counters (`open_count` etc.) — the F1 row didn't either (Pitfall 3; don't use `gsd-tools windows`).

**Verdict wording (CONTEXT specifics):** Tier-1 success → "closed — Tier-1 full-suite evidence"; window failure → "closed as documented, cause identified, unfixed" with the D-125-2-verified cause. Both are honest closures.

### 3. The ×3 evidence transcripts (Format 2 house style)

**Analog:** `notes/124-01-gate-cycle.txt` (tracked, verified). Its header block is the template:

```
# 124-01 gate cycle transcript — pre-phase anchors, style(124-01) purity proof, D-123-5 gates (Format 2 house style)
# Recorded 2026-11-29 on the clean tree (main, branching_strategy=none), prettier 3.10.1,
# .prettierrc.json byte-identical to b4774cb1 (verified below). Every command quoted verbatim (re-runnable).
```

Format 2 conventions to copy for the three run transcripts (plus any D-125-1 retry transcript):
1. **Method header:** date, purpose, config identity — every command quoted verbatim (re-runnable).
2. **Record the commit sha in every run transcript** — CONTEXT specifics: all ×3 runs must be on the SAME commit; the sha is the proof.
3. **Counts as anchors:** 124-01 recorded `ℹ tests 52 / pass 52 / fail 0 / skipped 0 (duration_ms …)` style blocks — copy for each ×3 run's 2832/2801/31/0 line + duration (expect ~4m39s, 124-01's formal gate measured 278755 ms).
4. **Exit code captured honestly:** 124-01 recorded the mis-measured exit through `tee` and the formal re-run captured `npm test`'s exit directly (`set -o pipefail` or no pipe) — Pitfall 5. Do the same here.
5. **Deviations annotated, not rewritten** inside the transcript ("annotated, never rewritten" language is already in 124-01's Anchor 5).

Naming is discretionary (CONTEXT discretion) within `notes/` conventions — e.g. `notes/125-01-tier1-run1.txt`, `…run2.txt`, `…run3.txt`.

### 4. D-125-1 protocol lineage (process, no file)

| Layer | Source | What it fixes |
|-------|--------|---------------|
| **Direct parent: D-124-4 one-retry protocol** | `.planning/phases/124-reformat-zone-test-last-and-the-19-re-anchors/124-CONTEXT.md:31` (verbatim read) | "One-retry protocol for the NAMED park families only: a red gate whose failing test is `backup-scheduler.test.mjs:160` (D-06 skipped_overlap) or the `restore-overwrite.test.mjs` "lock released" family is re-run ONCE; green re-run = gate passed with the transcript recorded in notes/; second consecutive red = STOP … ANY other failure stops immediately. This is not the forbidden retry-as-closure pattern." |
| **D-125-1's delta over the parent** | 125-CONTEXT.md D-125-1 | Two changes: (a) on retry-green the ×3 count RESTARTS (conservative — 3 consecutive greens, not greens-with-tolerated-burst); (b) a second consecutive red of a named family is not "STOP as regression" but evidence that the family is contention-real — the parks close "documented, cause identified, unfixed" with the burst transcript. |
| **Binding constraint: Tier-1 rule** | `.planning/STATE.md:77-80` (Accumulated Context, verified verbatim): "Isolated green closes nothing. … Tier-1 (deterministic reproduction, or `×3` consecutive full-suite green at `--test-concurrency=2`) is the only closing evidence; otherwise the park closes as 'documented, cause identified, unfixed'." | Constraint the protocol serves — retry-as-closure remains forbidden. |
| **Hard fence: R-20** | `.planning/ROADMAP.md:166`: "…no test skipped, no retry added, `--test-concurrency=1` never adopted (R-20)" | `--test-concurrency=1` is never a mitigation — even the retry runs at `--test-concurrency=2`. |

**Keying note (125-RESEARCH):** the family line numbers inside D-125-1's own text (`:160`) are stale hints — match families on NAME/content (`skipped_overlap` D-06 test in backup-scheduler, currently :171/assert :213; "lock released" in restore-overwrite, currently :882), same logic as D-125-3b.

### 5. Coordinate-keying precedent (criterion 1 / grep -n)

**Method:** criterion 1 names `grep -n` as the confirmation method — run it per corrected coordinate and **quote the output verbatim in the transcript** (CONTEXT specifics + 125-RESEARCH convention). 125-RESEARCH already did the greps and quotes them verbatim (e.g. its Park-1 block shows `grep -n "restore upload" test/backup-routes.test.mjs` → `27:`, `597:`, `602:`) — plan 01 can lift them, but must re-run them on the shipped-tree commit so the transcript proves the tree the rows close on.

**Verbatim-quote convention:** every coordinate claim in transcripts/header appends is backed by a quoted `grep -n` line (125-RESEARCH sources section). Never cite a line number not present in a quoted grep output on the closing commit — Pitfall 1 (121's cites were ALL stale post-reformat; the governance cite moved ~2900 lines, 12130→9284-region is a DIFFERENT route).

## Shared Patterns

### annotate-not-rewrite (D-119-6 → 121 precedent → this phase)
**Sources:** `test/backup-scheduler.test.mjs:209-212`, `.planning/WINDOWS.md:206` (closed-in-place clause), `.planning/ROADMAP.md:186` (121's mapped precedent)
**Apply to:** all 3 header appends + the WINDOWS closure rows. Stale coordinates get corrected values in NEW appended blocks; historical lines are never rewritten; every closure says "closed, not rewritten" / "historical hints".

### Name-keying over line numbers (D-125-3b / criterion 1)
**Sources:** 125-RESEARCH "Note for D-125-1" + Pitfall 1; WINDOWS row resolution (A2)
**Apply to:** headers, WINDOWS rows, family matching in the ×3 window. Line numbers appear only as demoted hints.

### Format 2 transcripts
**Source:** `notes/124-01-gate-cycle.txt`
**Apply to:** every ×3 run, retry, and the D-125-2 re-verification greps. Verbatim commands, sha, counts, honest exit capture.

### Record-don't-rewrite (D-124-5 → D-125-4)
**Sources:** 124-CONTEXT D-124-5; 125-CONTEXT D-125-4
**Apply to:** criterion 4's "2829/0" is superseded by actuals 2832/2801/31/0; record the supersession, never rewrite the roadmap line; verifier override if flagged.

### Prettier gate after comment edits
**Source:** 125-RESEARCH Pitfall 2; criterion-5 baselines (skip census 3, package.json version-line-only diff, playwright config byte-identical)
**Apply to:** after each header edit, `npx prettier --check test/<file>`; at closeout re-verify the criterion-5 anchors (all values recorded in 125-RESEARCH's baseline table).

## No Analog Found

| File/Operation | Role | Data Flow | Reason |
|----------------|------|-----------|--------|
| The ×3 protocol mechanics themselves (restart-on-retry-green) | process | — | D-125-1 is a NEW conservative delta on D-124-4 — no repo precedent for the restart rule; implement from the D-125-1 text verbatim |
| Hand-appended F1-shape rows via direct edit | ledger write | — | F1 row itself is the only precedent and it was hand-appended the same way; use 125-RESEARCH's row template, not `gsd-tools windows` |

## Metadata

**Analog search scope:** `test/*.mjs` (3 park headers + backup-scheduler precedent), `.planning/` (WINDOWS.md, STATE.md, ROADMAP.md, 124-CONTEXT.md, 121-PATTERNS.md), phase-124 `notes/`
**Files scanned:** ~10 (read/grep-verified this session)
**Tracked-source gate:** all named analogs verified `git ls-files` — tracked ✓ (no `.gsd/` mirrors involved)
**Pattern extraction date:** 2026-11-29

## PATTERN MAPPING COMPLETE
