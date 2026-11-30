# Phase 125: Park Closure on the Settled Tree - Research

**Researched:** 2026-11-29
**Domain:** docs-only park closure — coordinate re-verification, header annotations, WINDOWS.md rows, ×3 Tier-1 evidence protocol
**Confidence:** HIGH (every coordinate below was grep-verified on the current tree this session)

## Summary

All three parks live exactly where 121-PARK-VERDICTS said — but every line number has moved again since 121's read, because the tree was reformatted twice after 121 (server.js in style(123-03), test/ in style(124-01)). The corrected coordinates 121 recorded (`backup-routes :534`, `governance :197`, `locale-registry :161`) are stale on the shipped tree; the headers currently cite OTHER stale values (`:539`/`:534`, `:202`, `:165`). This phase's D-125-2 re-verification is therefore not a formality — it is the difference between an honest closure row and repeating criterion 1's exact mistake.

Current verified coordinates (grep -n, this session): restore re-upload test at **test/backup-routes.test.mjs:602**, governance delete-with-dispositions test at **test/governance.test.mjs:211** with the member_released assertion at **:269-270**, locale scan-gate test at **test/locale-registry-fixture.test.mjs:162**, and the members test the governance header misattributes at **:282**. Code-path causes re-verified on the reformatted server.js: the honest restore-upload catch now sits at **server.js:11376-11386** (route match :11335); the governance operator-delete purge tx at **server.js:9284-9336** (route match :9218-9219); db-adapter tx rollback discipline at **db-adapter.mjs:646-658 (sqliteTx)** and **:667-686 (pgTx)**; the i18n scanner's main() return contract at **scripts/i18n-scan.mjs:1638 (main) / 1705-1707 (return 1/0)**. Cause statements from 121 all hold verbatim — only the coordinates moved.

The ×3 window is cheap and low-risk: recent full-suite runs at `--test-concurrency=2` measure **278755 ms ≈ 4m39s** (124-01 gate, formal run) with actuals **2832/2801/31/0, fail 0** — green on the last three full runs (123-05 gate, 124-01 gate, 124-02 verification re-run). The two D-124-4 park families were dormant through all of 123/124 (one restore-overwrite sighting in 123-05, green on immediate re-run; backup-scheduler never fired). D-125-1's retry-restart protocol exists but will most likely never be exercised.

**Primary recommendation:** plan 01 = D-125-2 re-verification (greps already done here — lift verbatim) + header corrections (append closure blocks, exact specs below) + WINDOWS rows appended after WINDOWS.md:206; plan 02 = the ×3 evidence runs (≈15 min + retry budget) with the last run doubling as the regression gate (D-125-5).

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-125-1:** Retry-once-restart-count. A red run inside the ×3 window: if the failing test belongs to the two named park families (backup-scheduler :160 D-06 skipped_overlap; restore-overwrite "lock released"), retry ONCE; if green, the ×3 count RESTARTS from that green run. Second consecutive red of the same family = contention-real; parks close "documented, cause identified, unfixed" with burst transcript. ANY other failure stops the phase immediately (record-don't-skip). Every run and retry lands in notes/ transcripts (Format 2).
- **D-125-2:** Re-verify each named cause against the settled tree before it lands in a closure row (grep/read on shipped tree — done here, see table below).
- **D-125-3:** Correct the three park headers IN their test files (annotate-not-rewrite; stale coordinate gets corrected value + closure verdict appended) AND write WINDOWS.md F1-shape closure rows (park · test key · evidence tier · verdict · date). Header edits are docs-only: no assertion, no skip, no test logic touched.
- **D-125-3b:** Each park keyed on test NAME; line numbers demoted to hints in headers and WINDOWS rows.
- **D-125-4:** Actuals govern: criterion 4's "2829/0" superseded by **2832/2801/31/0**; record-don't-rewrite; verifier override if flagged.
- **D-125-5:** The LAST of the ×3 green runs doubles as the phase regression-gate run. Total: 3 evidence runs (+ retries) + 1 verifier run.
- **D-125-6:** Executor per wave. Likely: plan 01 = re-verification + headers + WINDOWS prep; plan 02 = ×3 runs + verdicts + closeout. Planner decides.

### the agent's Discretion
- Exact wording of closure rows/headers within the F1-shape convention
- Whether a deterministic reproduction scratch probe is worth one probe per park before the ×3 (121 says no deterministic path exists; planner decides)
- Transcript file naming within notes/ conventions

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PARK-02 | Parks keyed on test name, line numbers as hints; all three coordinates corrected against formatted files, confirmed by grep -n | Verified coordinates table below (grep -n output quoted); header specs below |
| PARK-03 | Closure at evidence tier the result supports; ×3 green at --test-concurrency=2 or "documented, cause identified, unfixed"; isolated green never closes | Tier-1 rule + ×3 protocol; recent-run record shows window is green-historied |
| PARK-04 | WINDOWS.md closure row per park in the F1 row shape | Insertion point WINDOWS.md:206+; shape dissected below |
| PARK-05 | No skip, no retry added, --test-concurrency=2 unchanged | Criterion-5 baselines recorded below (all green today) |

</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Coordinate re-verification | Docs (.planning) | — | grep/read only; no code touched |
| Header corrections | test/*.mjs comment blocks | — | comment-only edits; no assertion/skip/logic |
| WINDOWS closure rows | .planning/WINDOWS.md | — | ledger append below the JSON block |
| ×3 evidence runs | Shell (npm test) | notes/ transcripts | suite is the oracle; transcripts are the record |

## Re-Verified Coordinates + Causes (D-125-2 — the core deliverable)

### Park 1 — test/backup-routes.test.mjs (restore re-upload test)

**Test key:** `restore upload: a re-uploaded instance archive publishes as uploaded-<name>, previews like any run; invalid bytes and bad names refuse keyed; no restore role refuses`

**grep -n (verbatim, this session):**
```
$ grep -n "restore upload" test/backup-routes.test.mjs | head
27:// "restore upload: a re-uploaded instance archive publishes as
597:/* ---------- restore upload (UAT 2026-11-27, owner) ----------
602:test('restore upload: a re-uploaded instance archive publishes as uploaded-<name>, previews like any run; invalid bytes and bad names refuse keyed; no restore role refuses', async () => {
```
**Current line: 602** (121 said :534 — stale post-style(124-01); the header's `:539` and the family-record's `:534` are both stale).

**Cause re-verified (honest catch, keyed 400/413, logWarn + keyed 500):**
```
$ grep -n "backup/restore/upload" server.js
11335:  if (pathname === '/api/backup/restore/upload' && method === 'POST') {
$ grep -n "restoreUploadInvalid\|uploadTooLarge\|restoreUploadFailed" server.js
11381:        return fail(res, 400, 'restoreUploadInvalid', `Not a valid projects-studio backup archive: ${err.message}`);
11383:      if (err?.httpCode === 413 || err?.status === 413) return fail(res, 413, 'uploadTooLarge', 'Upload too large');
11385:      return fail(res, 500, 'restoreUploadFailed', 'The archive upload failed');
```
The catch block spans **server.js:11376-11386** — `logWarn` of the true infrastructure error at :11384 (grep `logWarn` verified present), keyed 500 at :11385. No silent swallow. Cause statement from 121 holds verbatim; only coordinates moved (121 cited :10927-10979 / catch :10971-10977 → now route :11335, catch :11376-11386).

### Park 2 — test/governance.test.mjs (operator workspaces delete/members)

**Test key:** `delete with full dispositions → 200; memberships moved/dropped; workspace, memberships and invites gone; audit rows for delete AND dispositions`

**grep -n (verbatim):**
```
$ grep -n "delete with full dispositions\|member_released\|operator-workspaces-members" test/governance.test.mjs
4:   test below (:202, "delete with full dispositions → 200 …") failed under
6:   (the "operator-workspaces-members" name originally recorded here belongs
211:test('delete with full dispositions → 200; memberships moved/dropped; workspace, memberships and invites gone; audit rows for delete AND dispositions', async () => {
269:      rows.some(r => r.action === 'member_released'),
270:      'a member_released audit row exists',
```
**Current line: 211**, member_released assertion at **:269-270**. The name the header quotes belongs to a DIFFERENT test now at **:282** (`grep -n "test('GET /api/auth/operator/workspaces/:id/members"` → :282). Header cites :202 and :258 — both stale.

**Cause re-verified (purge + audits ride ONE db.tx; rollback pinned at facade):**
```
$ grep -n "operatorWsDeleteMatch" server.js
9218:  const operatorWsDeleteMatch = pathname.match(/^\/api\/auth\/operator\/workspaces\/([A-Za-z0-9_-]{1,64})\/delete$/);
9219:  if (operatorWsDeleteMatch && method === 'POST') {
$ grep -n "await db.tx" server.js | awk -F: '$1>9200 && $1<9350'
9284:    await db.tx(async () => {
```
The tx at **server.js:9284-9336** performs: reassign/release membership ops → bulk purge (`delete from memberships/invites/workspaces`) → `workspace_deleted` audit row (:9303 area) → per-disposition audit rows (`member_reassigned`/`member_released` at :9321) — all in the SAME db.tx, then `logSecurity` :9335 and 200 at :9337. Rollback discipline:
```
$ grep -n "sqliteTx\|pgTx" db-adapter.mjs | head
645:let sqliteTxTail = Promise.resolve();
646:function sqliteTx(fn) {           // begin immediate / commit / catch-rollback-throw (lines 646-658)
667:async function pgTx(fn) {         // checked-out client, commit / catch-rollback-throw, release in finally (667-686)
```
121 cited server.js ~12130-12144 — that region is now a DIFFERENT db.tx site (12490s/12647 are the owner-scoped DELETE + other routes); the governance endpoint moved to :9218-9336. db-adapter cite moved 636-671 → 646-686. Failure shape unchanged: tx failure rethrows → non-200; no silent swallow.

### Park 3 — test/locale-registry-fixture.test.mjs (i18n scan gate)

**Test key:** `the i18n scan gate reports zero findings across the fixture lifecycle`

**grep -n (verbatim):**
```
$ grep -n "scan gate reports zero findings\|scan gate" test/locale-registry-fixture.test.mjs
4:// (:165, "the i18n scan gate reports zero findings across the fixture
162:test('the i18n scan gate reports zero findings across the fixture lifecycle', async () => {
165:  assert.ok(report === 0 || report === undefined || report === null, `the scan gate is clean with the fixture present and gone (main returned ${report})`);
```
**Current line: 162** (header's :165, 121's :161 — both stale; the assertion is at :165, which explains the header's number).

**Cause re-verified (deterministic main() → 0/1):**
```
$ grep -n "function main\|main(" scripts/i18n-scan.mjs | head
1638:export function main(argv = process.argv.slice(2), options = {}) {
1711:  process.exit(main());
$ sed -n '1705,1707p' scripts/i18n-scan.mjs
    return 1;
  }
  return 0;
```
Deterministic: catalogue read → scanTree → report → violations ? `return 1` : `return 0` (i18n-scan.mjs:1705-1707; main at :1638). 121 cited :1608/:1681 — both stale post-122-repair + style. No catch, no swallow, no timing-dependent branch. Cause holds.

## Park Header State (D-125-3 correction specs)

All three headers carry a `VERDICT (121-03, PARK-01)` tail block citing stale coordinates. Per annotate-not-rewrite: do NOT rewrite history — APPEND a closure annotation after the VERDICT tail of each block.

### Header 1 — test/backup-routes.test.mjs:25-53 (KNOWN FLAKE block)
Current text (verbatim, key lines): header cites the family record at `:539` (line 26), `governance :242` (line 34), family list "backup-routes :539, locale-registry-fixture, and governance :197 … members test at :253" (lines 36-38), VERDICT tail at :51-53 citing `server.js:10971-10977`.

**Append after line 53** (before `import assert` at :54):
```
// CLOSED (125, PARK-02/03/04): test keyed on its NAME — "restore upload: a
// re-uploaded instance archive publishes as uploaded-<name> …" (currently at
// :602; :539/:534 were pre-reformat hints). Cause re-verified on the shipped
// tree: route /api/backup/restore/upload server.js:11335, honest catch
// :11376-11386 (keyed 400 restoreUploadInvalid / 413 uploadTooLarge /
// 500 restoreUploadFailed, logWarn :11384). Evidence tier: <Tier-1 ×3 green |
// documented contention — see WINDOWS.md>. Family record coordinates above
// are historical hints; WINDOWS.md row is authoritative.
```

### Header 2 — test/governance.test.mjs:1-16 (KNOWN FLAKE block)
Current text: cites "delete-with-dispositions test below (:202 …)" (:4), members test "at :258, not :247-inside-:202" (:7), family record "backup-routes :534 + locale-registry-fixture :165 + this file's :202" (:10-11), VERDICT tail :13-16 citing `db.tx at server.js:12136, db-adapter.mjs:636-671`.

**Append after line 16:**
```
// CLOSED (125, PARK-02/03/04): test keyed on its NAME — "delete with full
// dispositions → 200 …" (currently at :211, member_released assertion at
// :269-270; :202/:247 were pre-reformat hints; the members test quoted by
// name sits at :282). Cause re-verified on the shipped tree: operator delete
// server.js:9218-9219, purge+audit rows in ONE db.tx :9284-9336, rollback
// pinned at db-adapter.mjs:646-658 (sqliteTx) / :667-686 (pgTx). Evidence
// tier: <see WINDOWS.md>.
```

### Header 3 — test/locale-registry-fixture.test.mjs:1-15 (KNOWN FLAKE block)
Current text: cites "(:165, …)" (:4), family "backup-routes :534 and governance :197" (:9-10), VERDICT tail :12-15 (`i18n-scan.mjs main() returns 0/1`).

**Append after line 15:**
```
// CLOSED (125, PARK-02/03/04): test keyed on its NAME — "the i18n scan gate
// reports zero findings across the fixture lifecycle" (currently at :162; the
// header's :165 is the assertion line inside it). Cause re-verified on the
// shipped tree: scripts/i18n-scan.mjs main() :1638, exit contract :1705-1707
// (violations → 1, else 0) — deterministic. Evidence tier: <see WINDOWS.md>.
```

### The :242-vs-:253 name/line disagreement (121 documented)
Still present, and now in worse shape: the backup-routes header (:34, :38) still quotes `governance :242` + "members test at :253", while governance's own header (corrected in 121-03) says ":202" / ":258" / "not :247-inside-:202" — and the CURRENT truth is delete test :211, members test :282. The appended closure annotations above resolve this honestly (name-keyed, old numbers demoted to hints, WINDOWS row authoritative) without rewriting the historical record — exactly the annotate-not-rewrite rule.

## WINDOWS.md: F1 Row Shape + Insertion Point

WINDOWS.md:206 (verbatim) is the F1 row — a **standalone markdown table AFTER the ````json` block**, one row per park record, ending with a "CLOSED … Park record closed, not rewritten." clause:

```
| deviation | 118 | test/backup-scheduler.test.mjs | 197 | F1-sweep park: D-06 rows=0 transient is a sweep-side swallowed runExport throw (server.js:4147), pre-existing (5/20 A/B on original code); parked into EPIPE-class record — **CLOSED 2026-11-29 by 119-01 (SF-01/SF-02/SF-03):** … Park record closed, not rewritten. |
```

**Insertion point: append three rows immediately after line 206** (end of file — the F1 row is the last line of WINDOWS.md). The table has no header row of its own (it rides the F1 row's implicit convention), so the new rows must match its column shape: `| deviation | <phase> | <file> | <line-hint> | <description… — CLOSED 2026-11-29 by 125 (PARK-02/03/04): <name-keyed test, re-verified cause, evidence tier, verdict>. Park record closed, not rewritten. |`.

Note the D-125-3b tension: the F1 row shape's 4th column IS a line number. Resolution per D-125-3b: put the current line as a hint (e.g. 602 / 211 / 162) and key the description on the test NAME. Frontmatter counters (`open_count: 13`) must NOT change — these rows are closure records in the deviation table, not new ledger entries, and the F1 row did not touch the counters either. If the planner wants belt-and-braces, the WINDOWS frontmatter update tool (`gsd-tools windows`) is not the path here — these are hand-appended F1-shape rows.

## Criterion-5 Immutability Baselines (current values, verified this session)

| Anchor | Command | Current Value | Status |
|--------|---------|---------------|--------|
| package.json diff | `git diff b4774cb1 -- package.json` | **version line only**: `-  "version": "3.12.0"` / `+  "version": "3.13.0"` (nothing else) | ✓ |
| Runner flag | `grep -c -- '--test-concurrency=2' package.json` | **1** (package.json:19 `"test": "node --test --test-concurrency=2 test/*.test.mjs"`) | ✓ |
| playwright config | `git diff --stat b4774cb1 -- e2e/playwright.config.mjs` | empty (byte-identical) | ✓ |
| Skip census | `grep -rn "\.skip(" test/ \| wc -l` | **3** (compose-config ×2, export-xlsx ×1) | ✓ |

The phase adds zero code and zero npm deps; these anchors should be identical at closeout. Header comment edits do touch test/*.mjs — the criterion-5 diff check for test/ is only about `.skip(` counts and `.*` widening (per 124-02's lesson: line-greps over reflowed files are fragile; prefer multiset/count gates).

## Flake-Family Status (D-125-1 inputs)

| Family | Current coordinates (verified) | Recent evidence |
|--------|-------------------------------|-----------------|
| backup-scheduler D-06 skipped_overlap | test/backup-scheduler.test.mjs:171 (`grep -n "skipped_overlap\|D-06"` → test at :171, assert :213) | Never fired in 123 or 124 (D-124-4 protocol "not invoked" — 124-01 SUMMARY task 3) |
| restore-overwrite "lock released" | test/restore-overwrite.test.mjs:882 (`grep -n "lock released"` → :882) | ONE sighting in 123-05's first post-commit run (2800/1), green on immediate re-run, exact baseline 2832/2801/31/0; never fired in 124 |

Note for D-125-1: the named-family line numbers in the D-125-1 text itself (`:160`) are stale hints — key the family match on NAME/content (`skipped_overlap` D-06 test in backup-scheduler; the "lock released" assertion in restore-overwrite), per the same D-125-3b logic.

## Timing

- Full suite at `--test-concurrency=2`: **278755 ms ≈ 4m39s** (124-01 formal gate run; exit 0, 2832/2801/31/0).
- ×3 window: **≈ 14 min sequential** (3 × 4m39s) + retry budget (one family retry adds 4m39s + restart → worst-case tolerated path ≈ 2 reds-retried → ~28 min). Budget **~30 min for plan 02's evidence runs**; verifier run adds one more 4m39s.
- All runs must be on the SAME commit (record the sha in every transcript — CONTEXT specifics).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Ledger bookkeeping | custom JSON mutation of WINDOWS frontmatter | hand-append F1-shape rows after :206 (F1 precedent) | counters must not move; F1 row already established the pattern |
| Run transcripts | ad-hoc logging | Format 2 notes/ house style (124-01 `notes/124-01-gate-cycle.txt` is the template) | verifier + complete-milestone consume them |
| Line-number truth | sed/guessing | `grep -n` quoted verbatim in transcripts | criterion 1 names grep -n as the confirmation method |

## Common Pitfalls

### Pitfall 1: Lifting 121's coordinates verbatim into closure rows
**What goes wrong:** 121's cites (:534/:197/:161, server.js:10927-10979, :12130-12144, db-adapter:636-671, i18n-scan:1608/1681) are ALL stale post-reformat. **Avoid:** use the re-verified table above (grep-verified this session); quote grep -n output in transcripts. Note the governance cite moved ~2900 lines (12130→9284 region is a different route!) — a naive "shifted a bit" assumption would cite the wrong endpoint.

### Pitfall 2: Header edit touching test logic
**What goes wrong:** a comment edit near an assertion can reflow or get caught by prettier/gates. **Avoid:** pure comment-line appends inside existing comment blocks; no assertion/skip/logic touched (D-125-3 binding); run `npx prettier --check test/<file>` after each header edit.

### Pitfall 3: Mutating WINDOWS frontmatter
**What goes wrong:** incrementing open_count/total_count misrepresents the ledger state. **Avoid:** append rows only, after :206, don't touch the YAML/JSON block (F1 precedent).

### Pitfall 4: Counting a family-retried green toward the same ×3 streak
**What goes wrong:** D-125-1 says the count RESTARTS after a retry-recovery — treating it as a continuing streak under-closes. **Avoid:** restart from the recovering green run; only 3 consecutive greens close Tier-1.

### Pitfall 5: Gate exit-code capture through pipes
**What goes wrong:** 124-01 recorded the mis-measured exit through `tee`. **Avoid:** capture `npm test`'s exit directly (`set -o pipefail` or no pipe), as 124-01's formal re-run did.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Header-append wording (exact text above) is at the agent's discretion within F1 conventions — planner may adjust wording, not the name-keying or the annotate-not-rewrite rule | Header specs | Low — cosmetic |
| A2 | Row shape for the three new WINDOWS rows mirrors the F1 row's 5-column deviation-table shape (no header row, counters untouched) | WINDOWS insertion | Medium — if a different convention is preferred (e.g. new section), planner/user should confirm; CONTEXT only says "F1 row's shape" |
| A3 | ~4m39s per run holds on this machine at closeout (single 124-01 measurement) | Timing | Low — budget already carries retry slack |

Everything else in this file is grep/read-verified on the current tree (HEAD 54b4e9bf, clean).

## Open Questions

1. **Scratch deterministic probes?** 121 says no deterministic path exists for any park; a null probe corroborates but is optional (CONTEXT discretion). Recommendation: skip — the ×3 window is only ~15 min and the probes add evidence of little value.
2. **WINDOWS row "line" column value** — current-line hint vs blank. Recommendation: current line as hint + name-keyed description (D-125-3b), flagged for planner confirmation (A2).

## Sources

### Primary (HIGH confidence — read/grep-verified this session on HEAD 54b4e9bf)
- `grep -n` / `read` of test/backup-routes.test.mjs, test/governance.test.mjs, test/locale-registry-fixture.test.mjs, server.js, db-adapter.mjs, scripts/i18n-scan.mjs
- .planning/WINDOWS.md (full read, F1 row :206)
- .planning/ROADMAP.md §125; .planning/REQUIREMENTS.md PARK-01..05
- 121-PARK-VERDICTS.md; 124-CONTEXT.md (D-124-4/5); 124-01-SUMMARY.md, 124-VERIFICATION.md; 123-05-SUMMARY.md
- git probes: `git diff b4774cb1 -- package.json`, `git diff --stat b4774cb1 -- e2e/playwright.config.mjs`, skip census

## RESEARCH COMPLETE
