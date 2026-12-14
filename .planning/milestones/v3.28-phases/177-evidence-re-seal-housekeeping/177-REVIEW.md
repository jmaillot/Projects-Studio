---
phase: 177
phase_slug: evidence-re-seal-housekeeping
reviewed: 2026-12-12T23:52:00Z
depth: deep
verdict: PASS_WITH_FINDINGS
scope_commits: 72bef93d8936fb321c9bd9884cddddc3aab5ef33..8c472265
product_bytes_moved: 0
code_files_reviewed: 1
record_files_reviewed: 29
severity_counts:
  critical: 0
  major: 3
  minor: 5
  advisory: 7
  total: 15
files_reviewed: 30
---

# Phase 177 — Code & Evidence Review

**Reviewed:** 2026-12-12T23:52:00Z
**Depth:** deep (per-file analysis + cross-file claim verification + executable proof of findings)
**Scope:** `72bef93d..HEAD` (all 24 Phase-177 commits, incl. the 10 pre-execution planning commits)
**Verdict:** `PASS_WITH_FINDINGS` — **0 critical**, 3 major, 5 minor, 7 advisory
**Product/test bytes moved by this phase:** none (independently re-verified, see §V-1)

## Summary

Phase 177 is a *zero-byte, records-only* phase. The only executable artifact it adds is a
read-only hunt-ledger validator, `.planning/.../177-evidence/diagnostics/flk03-audit.mjs`
(220 lines, a copy of Phase 174's instrument with the ledger path re-pointed). Everything
else is markdown/jsonl evidence: the FLK-03 hunt (13 intents + 13 outcomes, sha256-joined
raw refs), the D89-01 closure, the seed retirement record, the SEAL-02/SEAL-03 re-seal
record, and the zero-byte attestation, plus bookkeeping edits to REQUIREMENTS / ROADMAP /
STATE.

Because the phase's *product* is the truth of its own records, this review verified every
checkable claim against the live tree, the live `/tmp` raw artifacts, and git history
rather than reading the prose as evidence. **The great majority of the claims hold**
(§"Verification performed" lists 20+ independently confirmed claims, including a full
re-derivation of every file:line locator, every sha256 join, the eslint exit-0 attestation,
the 176 quadruple, and a fresh `AUDIT_HUNT_OK` run).

What fails is narrower but material: the validator this phase ships as its integrity
instrument has two *proven* fail-open behaviours (a rewritten outcome row is accepted; a
corrupt or emptied ledger is reported as "honest absence" with exit 0), and one seed-
retirement claim about git history is false for the one untracked seed. None of these
invalidate the FLK-03 verdict recorded for *this* ledger (I verified the actual 26-line
ledger is clean), but they do weaken the instrument and one record statement that future
phases will rely on.

---

## Critical Issues

None.

---

## Major Issues

### MAJ-01: Validator accepts a rewritten outcome row — the anti-history-rewrite property is only enforced for intents

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:123,150-155`
**Also:** the `AUDIT_HUNT_OK` banner at `:217` claims "every launched slot fully accounted".

**Issue (proven, not inferred).** Duplicate `runId` detection exists only for *intents*
(`:123`). Outcomes are folded into a `Map` (`:150-155`) with `set()`, so a second outcome
row for the same `runId` silently overwrites the first — last-wins — and there is no
`outcomes.length === intents.length` assertion anywhere. The consequence is exactly the
fault the instrument exists to prevent: "a retried or replaced slot rewrites history"
(`:127`) is blocked for intents but *not* for outcomes.

Reproduction (executed in `/tmp/opencode/forge` against a copy of the shipped ledger and
script; raw refs resolve to the real `/tmp/opencode/phase177-raw-*` artifacts):

```
$ cp hunt.jsonl forge/ ; grep '"cell":"I05"' ... | sed 's/"exitCode":0/"exitCode":1/' >> forge/hunt.jsonl
$ node forge/diagnostics/flk03-audit.mjs
AUDIT_HUNT_OK — every launched slot fully accounted (... no repeats, no retry markers ...)
  I05 [isolate] exit=1 signal=null ...
  slots: loaded 2/2, isolates 11/11
exit=0                       # 27-line ledger accepted; the appended FAILING row was ignored for counting
```

Note the banner still printed "no repeats" while the printed row was the forged one. An
executor could therefore append a passing outcome after a real failure and produce
`AUDIT_HUNT_OK`.

**Impact on this phase:** none on the recorded verdict — the committed ledger really is 13
intents + 13 outcomes with no duplicates (verified). The defect is in the instrument that
Phase 178 will re-run and that future hunts will copy.

**Fix:**
```js
/* after building intents/outcomes (:101-102) */
if (new Set(outcomes.map((r) => r.runId)).size !== outcomes.length) {
  fail('duplicate outcome runId — an outcome row was rewritten/appended twice');
}
if (outcomes.length !== intents.length) {
  fail(`${intents.length} intents vs ${outcomes.length} outcomes — ledger is not 1:1`);
}
```

### MAJ-02: Validator fails open on a corrupt or emptied ledger — corruption is reported as "honest absence" with exit 0

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:82-87`
**Also:** corrupt detection computed at `:55-65`, `fail(data.corrupt)` only at `:87`.

**Issue (proven).** The early return at `:82` tests `data.missing || data.rows.length === 0`
*before* the `if (data.corrupt) fail(...)` line. A ledger that exists, is non-empty, and
whose every line is unparseable yields `rows.length === 0`, so the script prints
`AUDIT_HUNT_NOT_RUN — honest absence: no hunt cell has been launched; nothing is counted or
credited` and exits **0**. A truncation to 0 bytes does the same. That is the one failure
mode (`> hunt.jsonl`, a crashed generator, a mangled append) where a green light is most
dangerous, and it is indistinguishable from "no run happened".

Reproduction (executed):

```
$ printf '{"kind":"hunt-intent","runId":"I0\ngarbage\n{"kind":"hunt-outcome"\n' > forge2/hunt.jsonl
$ node forge2/diagnostics/flk03-audit.mjs
AUDIT_HUNT_NOT_RUN — ... honest absence ...
exit=0
$ : > forge2/hunt.jsonl && node forge2/diagnostics/flk03-audit.mjs   # same, exit=0
```

Aggravating factor: the validator never cross-checks `177-EVIDENCE-MANIFEST.jsonl`, which
*asserts* `attempted: 13`. The two artifacts can therefore disagree silently.

**Impact on this phase:** none on the current evidence (the ledger is intact and I ran the
validator green at HEAD). It is a fail-open gate.

**Fix:**
```js
if (data.missing) { /* NOT_RUN path — legitimate absence */ }
if (data.rows.length === 0) {
  console.log('AUDIT_HUNT_FAILED');
  console.log('  FAIL hunt ledger exists but holds zero parseable rows (corrupt/truncated) — NOT an honest absence');
  process.exit(1);
}
if (data.corrupt) fail('hunt ledger has a corrupt (non-JSON) line');
```
(plus: refuse `NOT_RUN` when the manifest carries a `hunt-complete` row).

### MAJ-03: `177-SEED-RETIREMENT.md` claims git history preserves "every deleted file's full content" — false for the untracked seed

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-SEED-RETIREMENT.md:45-51`

**Issue.** The completeness statement reads: "The durable archive is git history itself:
`git log --diff-filter=D -- .planning/seeds/` reads record-then-removal, and **every deleted
file's full content remains reachable at its parent commit**." One of the seven retired
files, `wiki-eslint-verdict-reseals.md`, was **untracked** (the record itself says so at
`:16` and `:19`) — it never existed in any commit, so its content is unreachable from git
history. Verified: `git log --all --diff-filter=D -- .planning/seeds/` lists only the 6
tracked files as deletions (commit `49e9d450`), and no commit in any ref adds
`wiki-eslint-verdict-reseals.md` as a tracked path.

In a phase whose deliverable *is* the accuracy of a record, a universal archival claim that
is wrong for 1 of 7 items is a defect, not a nuance — and it is the sentence a future
archaeologist will trust when deciding whether the removal was lossy.

**Fix:** scope the sentence, e.g.

```text
The durable archive is git history for the 6 tracked files: `git log --diff-filter=D --
.planning/seeds/` reads record-then-removal, and each deleted file's full content remains
reachable at its parent commit. The 7th file (`wiki-eslint-verdict-reseals.md`) was
untracked: it never entered git history, and the row above is its ONLY surviving record.
```

---

## Minor Issues

### MIN-01: "`npx eslint .` ran ONCE" is contradicted by the plan's own verify, which re-runs it

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md:60-62`
**Contradicted by:** `177-03-SUMMARY.md:56` ("`RESEAL_OK …` (re-runs `npx eslint .` itself —
still empty output at the current tree)") and `177-03-PLAN.md:120` (the verify executes
`cp.execFileSync("npx",["eslint","."])`).

**Issue.** "Ran ONCE" is the anti-re-roll claim of the evidence discipline; the record's own
plan/report shows at least two executions. Lint is deterministic and non-gameable, so the
conclusion is unaffected — but the attestation sentence is factually wrong, and I
independently re-ran `npx eslint .` again (exit 0, 0-byte log) which makes three.
**Fix:** "ran once for the record; re-executed by the plan's automated gate (deterministic,
no re-roll) with identical empty output".

### MIN-02: §0 predeclares the eslint measurement tree as `a3a5b720`, §3 measures it at `cecaa535` — never declared as a deviation

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md:17-24` (§0 pin) vs `:59-63` (§3 measurement)

**Issue.** §0 states verbatim "`npx eslint .` run ONCE at HEAD
`a3a5b720c145501962b0c74375462f3a7b01d826`", and §0's header block declares
`measuredAtTree: a3a5b720…`. §3 records the run at `cecaa5350d37dd05b8f477f0f8a051d7a176bba4`.
The two-SHA equivalence *is* materially true — I verified `git diff --name-only a3a5b720..cecaa535 -- . ':!.planning'`
is empty — but the supersession is only argued indirectly in §2's concurrent-execution note
and is not recorded as a deviation from the predeclared pin. A predeclaration that is
silently superseded is precisely the pattern this phase exists to catch elsewhere.
**Fix:** add one line to §3: "Deviation from §0: predeclared pin `a3a5b720` → measured
`cecaa535` (concurrent plan-02 commit); non-`.planning/` diff between the two is empty, so
the measurement tree is byte-identical in the zone measured."

### MIN-03: Validator comment claims outcome-after-intent ordering; only set membership is checked

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:149-165`

**Issue.** `:149` says "every outcome has a prior intent; every intent a later outcome". The
implementation looks up intents by `runId` in a `find()` (`:152`) — position in the file is
never compared. An outcome line written *before* its intent line passes. Since
intent-before-spawn / outcome-after-exit is threat T-177-01's whole mitigation, the check
should be positional.
**Fix:** compare line indices, e.g. build `indexOfRunId` from `data.texts` and assert
`idx(outcome) > idx(intent)`.

### MIN-04: `hunt-diagnostic` is a declared correction target but not an allowed row kind; corrections are uncapped and excluded from budget

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:38-39,101-102,143-147`

**Issue (two related gaps).**
1. `RECLASS_TARGETS = new Set(['hunt-diagnostic'])` (`:39`) but `KINDS` (`:38`) does not
   contain `hunt-diagnostic`, so the one row kind a correction may target is rejected as
   "unknown row kind" (`:106`) if it is ever written directly. The vocabulary is
   self-inconsistent.
2. Reclassified `runId`s are dropped from `intents`/`outcomes` (`:101-102`) *before* the
   budget counters (`:143-147`) and the duplicate-slot check (`:124-129`) run. There is no
   cap on the number of correction rows and no check that a correction names a *completed*
   slot. A ledger with 100 launches and 87 "corrections" would validate as
   `slots: loaded 2/2, isolates 11/11`.
   **Fix:** cap corrections (e.g. `corrections.length <= 3` and require an owner-auth row
   for each), and count reclassified intents toward the caps with an explicit
   `reclassifiedUsed` line in the summary output.

### MIN-05: Plan 177-03's second automated verify is broken as written and was executed in a modified form

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-03-PLAN.md:120`

**Issue.** `var v=(o.match(/([0-9T:.Z-]+)/)||[])[1];` captures the leading `:` of
`"observedAt: <ts>"` (no `\s*` before the group), so `Date.parse(":")` is `NaN` and the gate
throws for *any* well-formed record. `177-03-SUMMARY.md:73-77` discloses that the executor
ran "the same gate with the corrected capture" and left the plan unmodified — so re-running
the plan's stated verify reproduces a failure for a correct artifact, which will read as a
regression to whoever audits Phase 177 later. (Note verify #1 at `:89` is fine: it has
`authoredAt:\s*` before the group.)
**Fix:** correct the regex in the plan (`/observedAt:\s*([0-9T:.Z-]+)/`) and add a
"verify amended during execution" note, or restore the substitution note in the plan itself
rather than only in the summary.

---

## Advisory

### ADV-01: Measurement-tree note cites a HEAD that is one commit stale

**File:** `.planning/phases/177-evidence-re-seal-housekeeping/177-RESEAL-RECORD.md:52`

The note says the empty-diff check was "measured at HEAD `2741f2a1255fe273c44ca7c6ce884adbfcf5a9d5`,
2026-12-12T22:31:10Z". `42c70a6b` was committed at exactly `2026-12-12T23:31:10+01:00`
(= `22:31:10Z`), so HEAD at that instant was `42c70a6b`, not `2741f2a1`. Harmless — both are
`.planning`-only and the empty-diff conclusion holds at either — but it is provenance
imprecision in a record whose value is exact provenance. Consider citing the check as a
command with its output rather than a timestamped HEAD label.

### ADV-02: `Coverage: 10/10 requirements mapped` overstates the requirement count by one

**File:** `.planning/REQUIREMENTS.md:52` (pre-existing, from v3.28 roadmap creation `0f77ae32`)

The file contains 9 requirement rows (`DEBT-01..03`, `REOPEN-01/02`, `SEAL-01..03`,
`QUAL-04`); the coverage line says 10/10. The line was not touched by this phase, but
`177-04-SUMMARY.md:57` asserts it was "left truthful" — worth correcting when Phase 178
touches the file, or in the same commit that closes QUAL-04.

### ADV-03: Stale `evidence/hunt.jsonl` paths in the validator's own comments and runtime message

**File:** `.planning/.../diagnostics/flk03-audit.mjs:9` (header) and `:83` (NOT_RUN message)

The copy re-pointed the `LEDGER` constant but left the header line "over `evidence/hunt.jsonl`"
and the runtime message "`(evidence/hunt.jsonl absent/empty)`". In this phase the ledger is
`177-evidence/hunt.jsonl`, so the message names a path that does not exist — misleading in
the one tool whose output people trust. (These are inside a "byte copy", so the claim at
`:4-6` of an exact copy is accurate; only the resulting message is stale.)

### ADV-04: `seamCleanVsPin: true` is executor-asserted, not computed by anything committed

Every intent row carries `seamCleanVsPin: true`, and `177-FLK03-DISPOSITION.md:78-80` states
"the driver re-verified the seam vs the pin before each spawn". No driver script exists in
the phase tree. I independently corroborated the *outcome* — all four `seamFiles` sha256 in
`177-EVIDENCE-MANIFEST.jsonl` match the current `server.js`, `test/helpers/server.mjs`,
`test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`, and
`git show 0f057322:server.js` matches too — so the claim is true; it simply has no
reproducible instrument. Record the re-check command in the ledger or preflight.

### ADV-05: Raw artifact integrity is verifiable only while `/tmp` survives

All 13 outcome rows hash artifacts under `/tmp/opencode/phase177-raw-<runId>/` (outside git,
predeclared and disclosed). I re-ran the validator at HEAD and all 26 hashes still match —
but after `/tmp` cleanup the central claim ("raw hashes re-verified") becomes unverifiable
and the validator will hard-fail on missing artifacts. Consider archiving a hashed tarball
inside the phase tree, or recording an explicit retention horizon in `177-PREDECLARATION.md §4`.

### ADV-06: `git reset --soft HEAD~2` history rewrite inside an evidence phase

`177-03-SUMMARY.md:67-71` discloses that two unpushed commits (`b59659bb`, `7ce1bbef`) were
rewound and re-committed to remove the literal word `observedAt` from the predeclaration.
Defensible and disclosed, but the ordering proof for SEAL-02/SEAL-03 rests on commit order,
and a rewrite in the same phase weakens that proof's independence (only the reflog shows the
originals). Record the pre-rewrite SHAs somewhere durable so a later audit is not dependent
on reflog retention.

### ADV-07: Validator reads any path named in the ledger, and calls `process.exit()` right after buffered writes

**File:** `.planning/.../diagnostics/flk03-audit.mjs:177,216-220`

Two low-impact robustness notes: (a) `fileDigest(ref.path)` hashes whatever path a ledger row
names, with no allow-list — a tampered ledger can make the tool read arbitrary local files
(hash only, nothing is printed or transmitted, so there is no exfiltration channel); a cheap
mitigation is to require `ref.path` to start with the declared `rawDir`. (b) `console.log(…)`
followed immediately by `process.exit(0)` (`:217-220`) can truncate stdout when the output is
a pipe (Node does not flush synchronously on `exit`); set `process.exitCode = 0` and return,
or flush first. Neither affects the exit-code signal that gates the phase.

---

## Verification performed (claims that hold)

Every item below was re-executed or re-derived during this review.

| # | Claim | Method | Result |
|---|---|---|---|
| V-1 | Phase 177 moved zero product/test/lint-config bytes | `git diff --stat 72bef93d HEAD -- server.js src export mcp.js package.json test e2e eslint.config.js`; `git log 72bef93d..HEAD -- . ':!.planning'` | empty / 0 commits ✔ |
| V-2 | `AUDIT_HUNT_OK`, exit 0, at current HEAD | ran `node flk03-audit.mjs` | `AUDIT_HUNT_OK`, slots 2/2 + 11/11, exit 0 ✔ |
| V-3 | Ledger sha256 / predeclaration sha256 in the `flk03-verdict` row | `sha256sum` | `7e9f676d…` / `f9fa8772…` both match ✔ |
| V-4 | Validator + preflight sha256 in `177-FLK03-DISPOSITION.md:137-138` | `sha256sum` | `69a23c00…` / `4ef8c022…` both match ✔ |
| V-5 | Ledger really is 13 intents + 13 outcomes, no duplicates, no retry markers | parse + validator | 26 rows, clean ✔ |
| V-6 | Isolates really executed their named case (no zero-match trap) | read raw `stdout.log` for I01/I07 | `tests 1 / pass 1 / fail 0` ✔ |
| V-7 | L2 green, 38 tests | raw `stdout.log` | `tests 38 / pass 38 / fail 0` ✔ |
| V-8 | L1 footer = 176 quadruple 3654/3620/0/34 | raw `stdout.log` + `176-SUITE-RECORD.md:22-30,37-40` | exact match ✔ |
| V-9 | Zero `EADDRINUSE` across 13 raw logs | `grep -l EADDRINUSE` | 0 files ✔ |
| V-10 | Seam files match the pin's recorded hashes | `sha256sum` + `git show 0f057322:server.js` | 4/4 match ✔ |
| V-11 | SEAL-02 wiki row (a): `wiki-site.js:76`, `wiki-i18n.test.mjs:36`, `wiki-phase-gate.test.mjs:35` | `sed -n` on each | exact tokens present ✔ |
| V-12 | SEAL-02 rows (b),(c): `search.js:183`, `wiki-search.test.mjs:259`, `wiki-site.js:336`, `wiki-site.test.mjs:315` | `sed -n` | exact tokens present ✔ |
| V-13 | SEAL-02 row (d): 8 `test(` cases at 23,56,87,99,114,134,144,163; `run-wiki.mjs:101` `--repeat-each=10` | `grep -c`, `grep -n`, `sed -n 99,103p` | exact match ✔ |
| V-14 | SEAL-03 `npx eslint .` exit 0, empty log; `/tmp/opencode/177-eslint.log` 0 bytes | re-ran `npx eslint .`; `ls -la` | exit 0, 0-byte output; log file exists 0 bytes ✔ |
| V-15 | v3.18 pointer rows: `oidc.js:178` `{ cause: err }`, `:181` parseable throw with cause; `oidc-docs.test.mjs:233`,`:239` `{2}` | `sed -n` | all 4 resolve ✔ |
| V-16 | `eslint.config.js:69` declares `.planning/**/*.mjs`; config untouched this phase | `grep -n`; `git log 72bef93d..HEAD -- eslint.config.js` | line 69 exact; 0 commits ✔ |
| V-17 | Validator is a faithful copy of 174's (2 hunks only) | `diff -u` | header comment + `LEDGER` only ✔ |
| V-18 | Predeclaration precedes evidence: `authoredAt` 22:13:33Z < first intent 22:14:42.105Z; manifest rows ascending | ledger + manifest read | ✔ |
| V-19 | D89-01 locators: `v3.27-ROADMAP.md:133`, `STATE.md:63` (still :63 at HEAD), `167-DISPOSITION-LEDGER.md:15,34`, `165 …/manifest.json:209`, `167-EVIDENCE-MANIFEST.jsonl:28` digest `faad086c…` | `sed -n` on each | all resolve verbatim, digest byte-identical ✔ |
| V-20 | Seed retirement: 6 tracked deletions in `49e9d450` after record commit `2741f2a1`; `.planning/seeds/` absent; no reference to `planning/seeds` outside `.planning/` | `git ls-tree`, `git show --stat`, `ls`, `grep -rln` | record-then-removal holds; 0 external refs ✔ |
| V-21 | Archive untouched | `git status --porcelain .planning/milestones/` | empty ✔ |
| V-22 | Bookkeeping: 5 requirements `[x]` + traceability `Complete`, QUAL-04 Pending, ROADMAP 4/4 + progress row, STATE `current_phase: 178`, `completed_phases 2/3`, `completed_plans 10/10` | diff + `sed -n 1,30p STATE.md` | all consistent ✔ |
| V-23 | Attestation anchor `72bef93d` is the parent of Phase 177's first commit `69b6ae3a` and postdates 176's last byte commit | `git rev-parse 69b6ae3a^` | `72bef93d8936…` ✔ |
| V-24 | Cycle phase-177 claim "all changes are planning-only" (the premise of this review) | `git diff --name-only 72bef93d..HEAD -- . ':!.planning'` | empty ✔ |

## Method & scope notes

- **Files reviewed:** all 30 paths in `git diff --name-status 72bef93d..HEAD` (listed in the
  frontmatter of the phase's own `177-04-SUMMARY.md` scope and re-derived here), plus the
  out-of-tree raw artifacts under `/tmp/opencode/phase177-raw-*/` and the cited archive
  files under `.planning/milestones/`.
- **Depth:** `deep` — the single executable artifact was read line-by-line and exercised
  against forged inputs (MAJ-01, MAJ-02 reproductions), and cross-module claims were traced
  into `scripts/qualify/proof-gate.mjs:109,354` to test the "mirrors the sealed proof-gate
  checks" assertion (the `RETRY_MARKERS` list does match verbatim; the dup-slot refusal is
  mirrored for intents only — see MAJ-01).
- **Not defects (checked, intentionally not flagged):** the 7-seed scope is *disclosed and
  owner-authorized* (D-07), the two stale `PROJECT.md:60,62` timer lines are *disclosed, not
  edited* (correctly deferred to Phase 178), the untracked `.planning/agent-history.json`
  is disclosed runtime scaffolding, and Playwright's 80/80 fence is *cited, not re-run*
  (171 D-09 — explicitly out of this phase's executable scope).
- No source file was modified by this review; only this `177-REVIEW.md` was written.

---

_Reviewed: 2026-12-12T23:52:00Z_
_Reviewer: gsd-code-reviewer (adversarial deep pass)_
_Depth: deep — verdict `PASS_WITH_FINDINGS` (0 critical / 3 major / 5 minor / 7 advisory)_
