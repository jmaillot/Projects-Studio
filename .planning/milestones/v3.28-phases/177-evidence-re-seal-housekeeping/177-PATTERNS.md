# Phase 177: Evidence, Re-Seal & Housekeeping — Pattern Map

**Mapped:** 2026-12-12
**Files analyzed:** 14 (8 new records/evidence files, 1 new validator, 7 seed deletions, 3 bookkeeping edits, 1 execution-produced verification record)
**Analogs found:** 11 / 14 with a direct precedent (3 have only a partial/role-match precedent — see §No Analog Found)

**Tracked-source gate:** every analog path below was verified with `git ls-files -- <path>` (non-empty = tracked). The one **untracked** file in scope is a *deletion target*, not an analog: `.planning/seeds/wiki-eslint-verdict-reseals.md` (`??` in `git status`, created 2026-12-12). No path in this document is a gitignored install/runtime mirror.

**Scope reminder:** zero product bytes, zero test bytes. The zero-byte zone is `server.js src export mcp.js package.json test e2e eslint.config.js` (RESEARCH Pitfall C4). Any plan task that would edit a file in that list is out of contract.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `177-PREFLIGHT.md` | preflight record (markdown) | read-only inventory, before/after assertion pair | `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-PREFLIGHT.md` | exact |
| `177-PREDECLARATION.md` | predeclaration record (markdown) | predeclare-before-evidence, timestamped | `…/174-…/174-PREDECLARATION.md` (+ `176-PREDICTION.md` for the header form) | exact |
| `177-evidence/diagnostics/flk03-audit.mjs` | validator (node ESM script) | batch — read-only ledger re-verification, exit-coded verdict | `…/174-…/diagnostics/flk03-audit.mjs` | exact (byte copy, 2 constants re-pointed) |
| `177-evidence/hunt.jsonl` | evidence ledger (append-only JSONL) | event-driven append (intent before spawn, outcome after exit) | `…/174-…/evidence/hunt-rerun.jsonl` | exact |
| `177-evidence/177-EVIDENCE-MANIFEST.jsonl` | evidence manifest (append-only JSONL, kind-tagged) | event-driven append + sha256 joins | `…/174-…/evidence/174-EVIDENCE-MANIFEST.jsonl` | exact |
| `177-FLK03-DISPOSITION.md` | disposition record (markdown) | verdict-from-ledger, terminal classification | `…/174-…/174-FLK03-DISPOSITION.md` | exact |
| `177-D89-01-CLOSURE.md` | closure record (markdown) | record-only citation, no action | `…/174-…/174-D89-01-DISPOSITION.md` | exact (same shape, escalated to definitive close) |
| `177-RESEAL-RECORD.md` | re-seal record (markdown) | measured-run attestation + file:line re-measurement | `.planning/milestones/v3.27-CLOSURE-RECORD.md` §2–§3 (+ `176-SUITE-RECORD.md` ordering block) | role-match (closest is a milestone closure record, not a per-phase re-seal) |
| `177-SEED-RETIREMENT.md` | retirement/disposition record (markdown) | deletion provenance table | no whole-directory precedent — nearest: `171-01-SUMMARY.md` §ADM-01 evidence walk + `167-DISPOSITION-LEDGER.md` row table | partial (see §No Analog Found) |
| `.planning/seeds/*.md` ×7 (deleted) | tracked data files (deletions) | filesystem removal, git history as archive | no precedent — prior practice was an in-place `status:` edit (171 D-18) | no analog (see §No Analog Found) |
| `.planning/REQUIREMENTS.md` (modified) | bookkeeping (checkboxes + traceability) | in-place status edit | `171-01-SUMMARY.md` §Bookkeeping (line 77) | role-match |
| `.planning/ROADMAP.md` (modified) | bookkeeping (checkbox, Phase 177 block, progress row) | in-place status edit | `171-01-SUMMARY.md` §Bookkeeping (line 77) | role-match |
| `.planning/STATE.md` (modified) | bookkeeping (position, decisions, counters) | in-place status edit | `171-01-SUMMARY.md` §Bookkeeping + `176-06-PLAN.md:95` | role-match |
| `177-VERIFICATION.md` (+ per-plan `177-0X-SUMMARY.md`) | verification record / plan summaries | goal-backward verification, zero-byte attestation | `.planning/phases/176-v3-27-debt-closure/176-VERIFICATION.md` | exact |

---

## Shared Pattern S0 — the fenced record header (applies to EVERY new `.md` record)

All 174/176 records open with a fenced block carrying `Status:` in capitals, a timestamp field, and the pin/command context. This is what makes the phase mechanically greppable and what the timestamp-ordering assertions parse. Do not invent a new header dialect.

From `174-PREDECLARATION.md:3-9`:

````
```
Status: PREDECLARED — before first launch (SC-1)
authoredAt: 2026-12-12T07:56:27Z
ownerAuth: 174-OWNER-AUTH.md — decision authorize-fresh-hunt, decidedAt 2026-12-12
anchor: 4668091a94b116bc5e6db0d8f7cd07a66f5ae427 (post-173 final candidate HEAD)
budget: loadedCap 2 + isolatesCap 11 = 13 cells
```
````

From `174-PREFLIGHT.md:3-8`:

````
```
Status: PREFLIGHT-CLEAN — read-only inventory, zero launches
capturedAt: 2026-12-12T07:56:27Z
anchor pin check: git rev-parse HEAD = 4668091a…
                  (EQUALS the predeclaration's candidate pin — 174-PREDECLARATION.md)
```
````

From `176-SUITE-RECORD.md:3-9` (the observed-measurement variant — the shape `177-RESEAL-RECORD.md` should use for both sections):

````
```
observedAt: 2026-12-12T18:52:41Z
command: npm test   (package.json:21 — node --test …)
exit code: 0
duration: 575760ms (~576 s, matching the 575 s v3.27-close measurement)
log: /tmp/opencode/176-suite.log (…; this verify reads its footer, it does not re-run the suite)
```
````

**Rules the planner should encode verbatim:**
1. Every record's fence carries exactly one parseable timestamp key — `authoredAt` (predeclaration), `capturedAt` (preflight), `observedAt` (measurement) — because the ordering one-liners regex on those names.
2. `anchor:`/`candidate:` lines quote `git rev-parse HEAD` output in full 40-hex, plus a parenthetical saying what that SHA is.
3. Never back-date, never hand-edit a timestamp after the evidence exists (RESEARCH Pitfall C2).

---

## Pattern Assignments

### `177-PREFLIGHT.md` (preflight record, read-only inventory)

**Analog:** `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-PREFLIGHT.md`

**Section skeleton to copy** (174-PREFLIGHT headings, lines 10–82):

1. `## 1. Machine / tools / conditions (measured)` — a 4-column table `Field | Value | Command / result`.
2. `## 2. Env conditions (standing rules)` — here: `GSD_QUALIFY_EVIDENCE_ROOT` scoped to `.planning/phases/177-evidence-re-seal-housekeeping`, `--allow-archive-write` NEVER passed.
3. `## 3. RAW-ROOT crate probe` — `/tmp/opencode` exists / writable / outside the work tree.
4. `## 4. Archive state (pre)` and `## 4b. Archive state (post)` — the SC5 before/after pair.
5. `## 5. Service opt-in env vars probe` — `env | grep -E '_TEST_TOKEN='` → no match.
6. `## 6. Launch discipline` — "read-only inventory … peak boot cost: **0 system launches**".

**The archive assertion pair to copy verbatim** (174-PREFLIGHT.md:48-66):

```
$ git status --porcelain .planning/milestones/
(no output — 0 lines)
```

§4b (post), captured at close:

```
$ git status --porcelain .planning/milestones/
(no output — 0 lines; exit 0)
```

SC-5 is the BEFORE/AFTER pair: §4 (pre) and §4b (post) are both empty.

**Tool table values already measured for 177** (RESEARCH §Environment Availability — re-verify, then paste): Node v24.21.0, npm 11.19.0, eslint 10.15.0, Playwright 1.65.1 (present, not used), `/usr/bin/sha256sum`, repo HEAD `6e1061ed86a6978e648a39bd9792cba5a388c624` at research time.

---

### `177-PREDECLARATION.md` (predeclaration, timestamped-before-evidence)

**Analog:** `…/174-…/174-PREDECLARATION.md` (96 lines — copy the whole structure)

**Copy these five sections in order** (174-PREDECLARATION.md:11-96):

| § | 174 heading | What 177 must keep | What 177 changes |
|---|---|---|---|
| 1 | `## 1. Budget (arithmetic, not prose)` | the 3-row counter table + the loaded/isolate cell tables + the "Why 13 < …" honesty paragraph + the stop-bars paragraph | nothing — budget stays 2 loaded + 11 isolates = 13 (D-01) |
| 2 | `## 2. Admissibility — VERBATIM` | the blockquoted `EADDRINUSE` trigger, **byte-for-byte**, plus the "what counts as a red" paragraph and the `T-147-01 … is BARRED as a substitute diagnosis` sentence | nothing — trigger unchanged |
| 3 | `## 3. Anchor-equivalence` | current-anchor line, the 4 seam files, the `seamCleanVsPin: true required before spawn` rule, the "cumulative sampling stays separate" rule | new anchor = HEAD at phase execution (D-03) |
| 4 | `## 4. Raw-log verifiability` | `/tmp/opencode/phase177-raw-<runId>/`, hashed rawRefs only, "cannot appear in `git status`" | path prefix `phase177` |
| 5 | `## 5. Verdict enum` | two branches only, sentence `No third verdict. Any other wording is invalid.` | branch wording per D-02 (below) |

**The §2 verbatim block to copy byte-for-byte** (174-PREDECLARATION.md:50-56 = the sealed trigger; do not retype from memory — `sed -n '50,56p'` the analog and paste):

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

**The §5 enum 174 shape** (174-PREDECLARATION.md:87-96) — 177's rewrite must stay **two** branches (D-02):

```
Two — and only two — honest verdicts exist:
1. `fix landed` — a fix plus a named regression case plus qualifying evidence.
2. `terminal bounded negative` — the trigger preserved verbatim, fresh evidence cited.
No third verdict. Any other wording is invalid.
```

177 wording (D-02): branch 1 becomes *≥1 same-signature red → honest reopen with the chase authorized*; branch 2 becomes *0 same-signature reds → terminal bounded negative re-affirmed with new evidence*. The literal string `No third verdict` must survive (it is a grep target in `177-VALIDATION.md:46`).

**§1 cell table — exact 13-cell recipe measured at 174's clean re-run** (RESEARCH §Code Examples; argv arrays are verbatim from `evidence/hunt-rerun.jsonl`):

```
L1   loaded  watchdog 900000ms  ["node","--test","--test-concurrency=2","--test-timeout=120000","test/*.test.mjs"]
L2   loaded  watchdog 180000ms  ["node","--test","--test-concurrency=2","--test-timeout=120000",
                                 "test/groups-config-api.test.mjs","test/group-mappings-api.test.mjs"]
I01–I06  isolate 120000ms  ["node","--test","--test-timeout=120000",
   "--test-name-pattern=^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \\(D-82-6\\)$",
   "test/groups-config-api.test.mjs"]
I07–I11  isolate 120000ms  ["node","--test","--test-timeout=120000",
   "--test-name-pattern=^startServer boot ownership: a foreign responder cannot satisfy readiness; owned boot succeeds \\(T-147-01\\)$",
   "test/group-mappings-api.test.mjs"]
```

**Ordering gate to reuse verbatim** (RESEARCH §Code Examples, adapted from `174-02-PLAN.md:130`) — this is the command that *proves* SC5:

```bash
node -e '
const fs=require("fs"),d=".planning/phases/177-evidence-re-seal-housekeeping/177-evidence/";
const r=fs.readFileSync(d+"hunt.jsonl","utf8").trim().split("\n").map(JSON.parse);
const i=r.filter(x=>x.kind==="hunt-intent"),o=r.filter(x=>x.kind==="hunt-outcome");
if(!(i.length<=13&&o.length<=13&&i.length===o.length)) throw new Error(`ledger i=${i.length} o=${o.length}`);
const decl=fs.readFileSync(".planning/phases/177-evidence-re-seal-housekeeping/177-PREDECLARATION.md","utf8");
const at=(decl.match(/authoredAt\s*:?\s*([0-9T:.Z-]+)/)||[])[1];
const firstWall=i.map(x=>x.wall).sort()[0];
if(!(Date.parse(at)<Date.parse(firstWall))) throw new Error(`SC-1 VIOLATED authoredAt=${at} firstWall=${firstWall}`);
console.log(`LEDGER_OK intents=${i.length} outcomes=${o.length} sc1=${at} < ${firstWall}`)'
```

**Header variant also worth borrowing** — `176-PREDICTION.md:3-8` shows the "predicted BEFORE the run" fence plus an explicit `Observed … : to be filled by <other record> — never edited here` sentence (lines 29-32). Same discipline for 177: the predeclaration is never edited after the run; corrections are new manifest rows.

---

### `177-evidence/diagnostics/flk03-audit.mjs` (validator, read-only)

**Analog:** `…/174-…/diagnostics/flk03-audit.mjs` (217 lines, tracked, byte-stable — its sha256 is cited in three 174 manifest rows)

**Copy byte-for-byte, then change exactly these:**
1. Header comment lines 2-12: `Phase 174` → `Phase 177`, and the ledger locator wording.
2. **The `LEDGER` constant (the only functional change).** 174 (lines 19-21):
   ```js
   const HERE = dirname(fileURLToPath(import.meta.url));
   const PHASE = resolve(HERE, '..');
   const LEDGER = resolve(PHASE, 'evidence', 'hunt.jsonl');
   ```
   In 177 the validator sits at `177-evidence/diagnostics/`, so `PHASE` resolves to `177-evidence/` and the ledger must be re-pointed:
   ```js
   const LEDGER = resolve(PHASE, 'hunt.jsonl');
   ```
   (Use `resolve(PHASE, 'evidence', 'hunt.jsonl')` instead **only if** the planner adopts 174's nesting `177-evidence/evidence/hunt.jsonl`. Pick one; the record must name the same path the run writes.)
3. Budget comment line 26: still `loadedCap 2 + isolatesCap 11 = 13 cells` — the caps at lines 27-28 (`LOADED_CAP = 2`, `ISOLATE_CAP = 11`) must **not** change.

**Everything else stays identical** — the mechanical checks are the evidence weight:

```js
/* Source of truth: scripts/qualify/proof-gate.mjs:109 */
const RETRY_MARKERS = ['replaced', 'retryOf', 'retry', 'relaunch'];      // :24
const KINDS = new Set(['hunt-intent','hunt-outcome','hunt-ledger-correction']); // :35
const INTENT_KEYS = ['kind','runId','cell','recipe','slotClass','argv','watchdogMs',
  'attempt','sourcePin','seamCleanVsPin','budget','rawDir','wall'];      // :38-39
const OUTCOME_KEYS = ['kind','runId','cell','exitCode','signal','watchdogFired',
  'watchdogMs','elapsedMs','stdoutBytes','stderrBytes','rawRefs','drainedWall']; // :40-41
```

**The three exit-coded verdicts the planner must grep** (lines 79-83, 208-217):

```js
if (data.missing || data.rows.length === 0) {
  console.log('AUDIT_HUNT_NOT_RUN — no hunt ledger data exists yet (evidence/hunt.jsonl absent/empty)');
  process.exit(0);
}
…
console.log('AUDIT_HUNT_FAILED'); … process.exit(1);
…
console.log('AUDIT_HUNT_OK — every launched slot fully accounted (intent+outcome, raw hashes re-verified, budget caps, no repeats, no retry markers, no dropped columns)');
console.log(`  slots: loaded ${loadedUsed}/${LOADED_CAP}, isolates ${isolatesUsed}/${ISOLATE_CAP}`);
```

**Lint constraint (Pitfall C3):** `eslint.config.js` declares a `.planning/**/*.mjs` block (Node globals, `no-unused-vars` with `_`-prefix escape). The copy is already lint-clean — keep it that way, and run `npx eslint .planning/phases/177-evidence-re-seal-housekeeping/` before the phase-level eslint measurement. Never place this file under `test/` (it would join the suite count — 174 header line 7 says exactly this).

---

### `177-evidence/hunt.jsonl` (append-only ledger)

**Analog:** `…/174-…/evidence/hunt-rerun.jsonl` (the clean run: 26 raw lines = 13 intents + 13 outcomes, no correction rows)

**Row shape to replicate** (both jsonl lines are single-line JSON objects, no trailing commas, key order as below):

```json
{"kind":"hunt-intent","runId":"I01-2026-12-12T09-13-32.359Z-1747907","cell":"I01",
 "recipe":"isolateD826","slotClass":"isolate",
 "argv":["node","--test","--test-timeout=120000","--test-name-pattern=^dead-mapping survival: … \\(D-82-6\\)$","test/groups-config-api.test.mjs"],
 "watchdogMs":120000,"attempt":1,
 "sourcePin":"4668091a94b116bc5e6db0d8f7cd07a66f5ae427","seamCleanVsPin":true,
 "budget":{"loadedUsedBefore":2,"isolatesUsedBefore":0,"loadedCap":2,"isolatesCap":11},
 "rawDir":"/tmp/opencode/phase174-raw-rerun-I01-…","wall":"2026-12-12T09:13:32.359Z"}
{"kind":"hunt-outcome","runId":"I01-2026-12-12T09-13-32.359Z-1747907","cell":"I01",
 "exitCode":0,"signal":null,"watchdogFired":false,"watchdogMs":120000,"elapsedMs":5958,
 "stdoutBytes":248,"stderrBytes":0,
 "rawRefs":[{"path":"/tmp/opencode/…/stdout.log","sha256":"823e1a95…","bytes":248},
            {"path":"/tmp/opencode/…/stderr.log","sha256":"e3b0c442…","bytes":0}],
 "drainedWall":"2026-12-12T09:13:38.317Z"}
```

**Hard rules encoded by the validator** — the driver must satisfy them structurally, not by cleanup afterwards:
- one intent row appended **before** each spawn, one outcome row **after** each exit; never edit, never reorder;
- `attempt` is always `1`; no `replaced`/`retryOf`/`retry`/`relaunch` substrings anywhere in the file (raw-text scan at validator :129-134);
- one `(slotClass, cell)` pair exactly once (:121-126);
- every `rawRefs[].path` still exists at validate time with the recorded sha256 + byte count (:164-179);
- corrections, if ever needed, are **new** `hunt-ledger-correction` rows carrying `originalLineSha256` (:196-206) — 174's clean run needed **zero**.

**Driver placement (Do-not-hand-roll):** keep the driver at `/tmp/opencode/phase177-rerun-driver.mjs`, never in the repo — 174 committed only the read-only validator (`174-EVIDENCE-MANIFEST.jsonl` row 7, `driverArtifacts`).

---

### `177-evidence/177-EVIDENCE-MANIFEST.jsonl` (append-only, kind-tagged)

**Analog:** `…/174-…/evidence/174-EVIDENCE-MANIFEST.jsonl` (8 rows, one JSON object per line)

**Row-kind chain — reuse these kinds verbatim; do NOT invent a `reseal-*` kind** (Phase 178's `audit-open` reads these shapes):

| Order | `kind` | 174 shape (line) | What 177 must fill |
|---|---|---|---|
| 1 | `candidate-pin` | `:1` — `sha`, `head`, `seamFiles:{path:sha256,…}`, `authoredAt` | 177's HEAD + the 4 seam-file hashes |
| 2 | `owner-auth` | `:2` — `decision`, `budget`, `question`, `verbatimAnswer`, `decidedBy`, `decidedAt`, `at`, `source` | per RESEARCH Q3: cite `177-CONTEXT.md` D-01..D-04 verbatim, `decidedBy @jmaillot`, `decidedAt 2026-12-12`; no new blocking gate |
| 3 | `hunt-complete` | `:3` — `attempted/unrun/partial/retried/reds`, `budget`, `loadedUsed/isolatesUsed`, `qualifyingRedCaptured`, `stopBarHits`, `notes[]`, `l1{}` | 177 counts; `notes` carries honest disclosures |
| 4 | `red-capture-gate` | `:4` — `qualifyingRed`, `basis`, `classification`, `ledgerRowCounts{}`, `decidedBy` | mechanical gate reading of the 177 ledger |
| 5 | `flk03-verdict` | `:5` — `verdict`, `gate`, `ledgerSha256`, `predeclarationSha256`, `counts{}`, `classification`, `triggerPreserved`, `exitCodes{}` | `verdict:"terminal bounded negative"` only if gate false; sha256 joins to the 177 files |
| 6 | `d89-01-record` | `:6` — `disposition`, `joinedDigest`, `ownerDecisionDate`, `ownerDecisionVerbatim`, `consumedTriggerVerbatim`, `terminalOutcome{}`, `noAttempt:true` | same values, `noAttempt: true` mandatory (Pitfall P-SC) |

**Ordering discipline:** `hunt-complete` → `red-capture-gate` → `flk03-verdict` timestamps strictly ascending; the verdict row is written **after** the ledger closes (Anti-Pattern 3). Append-only: a supersession is a new row (`hunt-rerun`, `:7`), never an edit.

**Join discipline (V6 Cryptography):** every sha256 is computed by `sha256sum`/`node:crypto` over the actual file at write time; values are copied forward from cited rows (e.g. `faad086c…`) and never recomputed or re-derived by hand.

---

### `177-FLK03-DISPOSITION.md` (verdict record)

**Analog:** `…/174-…/174-FLK03-DISPOSITION.md` (132 lines)

**Copy this 6-section skeleton:**

1. `Status:` fence — states *when* authored (at the red-capture gate), who decided, and the two sha256 joins (predeclaration + ledger). 174 form, lines 3-17:
   `Status: TERMINAL. Authored at the Plan 174-03 red-capture gate by the sole sequential executor (owner authorization per 174-OWNER-AUTH.md … joined to the predeclaration sha256 … and the hunt-ledger sha256 …). The red-capture gate records qualifyingRed: false.`
2. `## 1. Outcome` — one literal verdict line `Verdict: terminal bounded negative` followed by the evidence narrative (cells, exit codes, EADDRINUSE count).
3. `## 2. Slot accounting` — the `Counter | Value` table (`Attempted 13/13`, `Unrun 0`, `Partial/invalid/retried/watchdog-fired 0/0/0/0`, `Stop-bar hits 0`) + the parenthetical "ledger holds exactly 26 raw lines … `AUDIT_HUNT_OK`, exit 0".
4. `## 3. Classification (P7, honest)` — `Cause class: unresolved`, `SC1: explicitly UNMET`, `No fix was made, staged, or credited` (lines 67-79).
5. `## 4. Cumulative sampling context (kept separate, never blended)` — the prior-campaign bullet list + the sentence `This is sampling evidence of rarity, never proof of absence` (lines 81-100).
6. `## 5. FLAKE-01 stays keep-open — canonical reopening trigger (verbatim)` — re-quote the trigger block, then `Nothing in Phase 177 consumed or weakened this trigger. Fresh evidence cited: …` (lines 102-122).
7. `## 6. Evidence links` — `Record | Locator | Integrity` table with sha256 per row (lines 124-132).

**Do not** copy 174's `.planning/ROADMAP.md:133` / `.planning/STATE.md:79` locators (Pitfall C1). Re-measure at execution; today the owner string lives at `.planning/milestones/v3.27-ROADMAP.md:133` and the carried line at `.planning/STATE.md:63`.

---

### `177-D89-01-CLOSURE.md` (record-only closure)

**Analog:** `…/174-…/174-D89-01-DISPOSITION.md` (40 lines) — same genre, escalated one step (record-only note → definitive close)

**Mandatory element order, copied from the analog lines 3-40:**

````markdown
# 177-D89-01-CLOSURE.md — D89-01 definitive close (record, not a run)

```
Status: RECORD-ONLY. This note records an owner decision; it runs nothing,
dispatches nothing, and manufactures no attempt.
```
````

Then the bullet list, in this order:

1. **Disposition** — `terminal-unmet (honest negative)`. SC1–SC4 close UNMET; nothing re-labelled (analog :11-12).
2. **Owner decision (2026-12-10), verbatim** — `"reopen NOT authorized; verdict stands terminal-unmet"`, cited at the **re-measured** locator plus an explicit sentence: *"re-measured 2026-12-12; 174 cited `.planning/ROADMAP.md:133` / `STATE.md:79` before the v3.28 re-render"* (Pitfall C1 fix).
3. **Terminal outcome restated** — run `48244914334`, `classification.grade: no-bundle`, reason `named-case-not-failing`, SC1 not credited (analog :18-21).
4. **Consumed trigger (verbatim, `reopenTriggerD89`)** — `"the next discriminating bundle from either restore family reopens the record"`, joined digest `faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c`, receipt date 2026-12-09 (analog :22-25).
5. **No-attempt statement** — make it *checkable* (Pitfall P-SC): no `gh` invocation in any 177 command log; manifest `d89-01-record` row carries `"noAttempt": true`; the phase's commit list contains no CI dispatch; no `import-ci --recapture`; no bundle fabricated (analog :26-29 reformulated).
6. **Cross-links** — current locators only (RESEARCH §Code Examples table is the verified set): `.planning/milestones/v3.27-ROADMAP.md:133`, `.planning/STATE.md:63`, `167-DISPOSITION-LEDGER.md:15`/`:34`, `165-…/diagnostics/manifest.json:209`, `167-EVIDENCE-MANIFEST.jsonl:28`, `174-D89-01-DISPOSITION.md`.
7. **Explicit non-edit** — `.planning/milestones/**` untouched; PROJECT.md not edited here (analog :38-40).

---

### `177-RESEAL-RECORD.md` (wiki + eslint re-seals, one file, two sections)

**Primary analog:** `.planning/milestones/v3.27-CLOSURE-RECORD.md` §2 (eslint) and §3 (wiki) — the verdict table shapes 177 is re-sealing.
**Secondary analog:** `.planning/phases/176-v3-27-debt-closure/176-SUITE-RECORD.md` — the predeclared-vs-observed + ordering-proof structure.

**Section A — predeclaration block (must be committed BEFORE any measurement, D-11/SC5).** Borrow the 176 ordering format (176-SUITE-RECORD.md:11-17):

```markdown
## Ordering (SC5: the re-seal predeclaration predates the measurements)

`177-RESEAL-RECORD.md` (predeclaration block) carries `authoredAt: <ISO>` and was
committed as `<sha>` BEFORE the wiki re-measurements and the eslint run; each
section's `observedAt` is strictly later. The prediction block was not edited
after the runs — predating is auditable from the commit order alone.
```

**Section B — eslint re-seal.** Copy the attestation sentence shape from `v3.27-CLOSURE-RECORD.md` §2:

> **Attestation:** `npx eslint .` → no output, **exit 0**, measured at HEAD `<sha>` … This phase edits zero product bytes, so the attestation holds at the final push SHA.

plus the four v3.18 pointer rows in the same 4-column form (CURRENT-CLOSURE-RECORD.md §2 table):

| Error | Accepted identity (v3.18 record) | Repair commit | Current state (measured at `<SHA>`) |
|---|---|---|---|
| `preserve-caught-error` | `oidc.js:175`, `:177` | `36afd1a6` (v3.18.2) | `oidc.js:178`, `:181` — `{ cause: err }` on both throws |
| `no-regex-spaces` | `test/oidc-docs.test.mjs:219`, `:225` | `36afd1a6` | `test/oidc-docs.test.mjs:233`, `:239` — `{2}` quantifiers present |

Re-measure both greps at execution (`grep -n "cause: err" oidc.js`; `grep -n " {2}" test/oidc-docs.test.mjs`) — RESEARCH verified 178/181 and 233/239 on 2026-12-12.

**Section C — wiki re-seal.** Copy the §3 table shape exactly (`# | Item (v3.17 wording) | Verdict | Live evidence (file:line at <SHA>)`), one row per item, verdict vocabulary `live — do not delete` / `discharged`. Re-measure these pins at execution (2026-12-12 values, RESEARCH §Code Examples):
- a — `export function switcherTarget(...)` at `src/core/wiki-site.js:76`; pins `test/wiki-i18n.test.mjs:14,36`, `test/wiki-phase-gate.test.mjs:35` (171's `:35` still resolves when measured 2026-12-12 — cite the line you observe).
- b — `const renderEmpty = q => {` … `wiki-search-empty` at `src/wiki/search.js:181-193` (171 cited `176-192` — drift); pins `test/wiki-search.test.mjs:248`, `:274`.
- c — `wiki-breadcrumbs` nav at `src/core/wiki-site.js:336-346`; pin `test/wiki-site.test.mjs:315`.
- d — `e2e/wiki.spec.mjs` = 8 `test(` cases × `--repeat-each=10` (`e2e/run-wiki.mjs:101`) → 80/80, **cited not re-run** (171 D-09, RESEARCH A4).

**Rules for the record (from 171 D-05 convention, cited in RESEARCH Pattern P5):**
- every verdict carries `file:line` **and** the SHA it was measured at;
- a pointer whose cited line no longer contains the quoted string is a **defect in this record**, not a note;
- a pin that no longer resolves → **owner checkpoint**, not an agent decision (D-09/D-10);
- measurement order: eslint run **last**, after every `.mjs` this phase adds is committed (Pitfall C3).

---

### `177-SEED-RETIREMENT.md` (retirement disposition record)

**No whole-directory precedent exists** (RESEARCH P4). Compose from two shapes:

1. **Row-table shape** — `167-DISPOSITION-LEDGER.md` / `171-01-SUMMARY.md` §ADM-01 evidence walk (a per-item table where each row must name a landing and a citation).
2. **Field list mandated by D-07/D-08 + RESEARCH P4**: `file`, `id` (frontmatter), `status-at-retirement` (quoted verbatim, staleness included), `landed in` (milestone + phase + release, with citation), `retirement disposition`, `date`.

**Row template (7 rows — the directory must end empty):**

| File | `id` | status-at-retirement (verbatim) | Landed in | Disposition |
|---|---|---|---|---|
| `SEED-261203-09i-time-tracking-mcp-tools.md` | `SEED-261203-09i` | `shipped (milestone v3.20, Phase 144 — release v3.21.0, 2026-12-04)` | v3.20 Phase 144 | shipped — retired |
| `SEED-261130-oidc-token-auth-modes.md` | `SEED-261130` | `shipped (milestone v3.16, Phases 130–133 — release 2026-12-01; …)` | v3.16 Phases 130–133 | shipped — retired |
| `SEED-261203-7kp-start-stop-timer.md` | `SEED-261203-7kp` | `dormant` (**stale**) | v3.27 Phase 172 (`server.js:1069`/`:1077` DDL) | shipped — retired; record must state the `dormant` line was never updated |
| `SEED-261119-f3w-domain-admission-rules.md` | `SEED-261119-f3w` | `implemented (verified v3.27)` | Phase 171 (D-18 edited that line) | implemented — retired, cite 171 closure |
| `backup-restore-operators.md` | — (title-keyed) | `implemented (v3.3 phases 92/93 — …)` (**milestone label wrong; actual v3.4**) | v3.4 Phases 92/93 | implemented — retired; record the correct milestone |
| `super-admin-console-role-first-listing.md` | — (title-keyed) | `implemented (v3.3 phase 90-01, D-90-1..6)` | v3.3 Phase 90 | implemented — retired |
| `wiki-eslint-verdict-reseals.md` | — | `open (Phase 177 candidate)`, `created: 2026-12-12` | this phase (177) | implemented by this phase — retired (RESEARCH Q1 recommendation; **untracked file, needs plain `rm` not `git rm`**) |

**Attestations to include verbatim (commands + empty output):**

```bash
git status --porcelain .planning/milestones/   # empty — sealed archive untouched
test ! -d .planning/seeds || test -z "$(ls -A .planning/seeds)"   # exit 0 — directory empty or absent
```

**Completeness rule (P4):** once the file is deleted, this record is the **only** carrier of the knowledge — it must be self-contained, not a pointer to a gone file. Git history is the archive (`git log --diff-filter=D -- .planning/seeds/`), and the record must say so.

---

### `.planning/seeds/*.md` ×7 (deletions)

**Mechanism (D-08):** `git rm` the 6 tracked files; plain `rm` the untracked one (`wiki-eslint-verdict-reseals.md`). No archive sub-directory. Write `177-SEED-RETIREMENT.md` **before** the deletions so no knowledge is lost if the plan aborts (RESEARCH Wave 0 Gaps).

**Sequencing rule:** the retirement record commit precedes the deletion commit, so the diff history reads *record → removal* (inspectable in `git log --oneline -- .planning/seeds/`). No other file may be staged in the deletion commit.

**No analog** — see §No Analog Found.

---

### `.planning/REQUIREMENTS.md` / `.planning/ROADMAP.md` / `.planning/STATE.md` (bookkeeping edits)

**Analog:** `171-01-SUMMARY.md` §Bookkeeping (line 77) — the one-line-per-surface convention:
> `REQUIREMENTS.md` checkboxes `[x]` + traceability `Complete`; `ROADMAP.md` Phase entry checked, `**Plans**: 1 plan (171-01)`, progress row `1/1 Complete` (siblings untouched, verified per-block); `STATE.md` counters updated.

**Exact current anchors (measured 2026-12-12):**

| Surface | Locator | Current text | Edit |
|---|---|---|---|
| `REQUIREMENTS.md` | `:15`, `:16`, `:20`, `:21`, `:22` | `- [ ] **REOPEN-01** …` … `- [ ] **SEAL-03** …` | `[ ]` → `[x]` only when the requirement's evidence exists |
| `REQUIREMENTS.md` | `:45`–`:49` | `| REOPEN-01 | Phase 177 | Pending |` … | `Pending` → `Complete` |
| `ROADMAP.md` | `:12` | `- [ ] **Phase 177: Evidence, Re-Seal & Housekeeping** …` | `[x]` at phase close |
| `ROADMAP.md` | `:40`–`:54` | Phase 177 block, `**Plans**: TBD` | `**Plans**: N plan(s) (177-0X)` + tick the plan checkboxes |
| `ROADMAP.md` | `:72` | `| 177. Evidence, Re-Seal & Housekeeping | 0/? | Not started | - |` | `N/N | Complete | 2026-12-12` |
| `STATE.md` | `:63` | the FLK-03/D89-01 carried line | update only if the verdict changes; if re-affirmed, append the fresh-evidence citation rather than rewording the verdict |
| `STATE.md` | frontmatter `:6`-`:13` | `stopped_at: Phase 177 context gathered`, `progress:` counters, `current_phase` | re-render at phase close |

**Rule:** touch siblings' progress rows zero times (171 verified "siblings 172-175 `TBD` untouched, verified per-block"). Bookkeeping edits are `.planning`-only → no release tag owed (AGENTS.md exemption).

---

### `177-VERIFICATION.md` (+ `177-0X-SUMMARY.md`) — produced by execution

**Analog:** `.planning/phases/176-v3-27-debt-closure/176-VERIFICATION.md`

Copy its YAML frontmatter shape (lines 1-39): `phase`, `verified` (ISO), `status`, `score: N/N must-haves verified`, `covered_files`, `covered_digest`, `behavior_unverified`, `overrides_applied`, `re_verification{}`. Body starts with `**Phase Goal:**` quoted from ROADMAP, then `**Verified:**`, `**Status:**`.

**The zero-byte + archive + seeds block the verification must quote** (adapted from 176-SUITE-RECORD.md:46-55 and RESEARCH §Code Examples):

```bash
git diff --stat 72bef93d HEAD -- server.js src export mcp.js package.json test e2e eslint.config.js
# expected: empty output, exit 0 (72bef93d = last commit before 177's first commit)
git status --porcelain .planning/milestones/
# expected: empty (sealed archive untouched — SC5)
test ! -d .planning/seeds || test -z "$(ls -A .planning/seeds)"
# expected: exit 0
```

Paste the **empty output verbatim** — do not reason from `files_modified` lists (RESEARCH Don't-Hand-Roll row 3). Note the zone list is 176's list **plus `test e2e eslint.config.js`** (Pitfall C4), and the anchor is the phase-scoped `72bef93d`, not 176's milestone-start `75f5a9da` (which measures 176's chartered byte-work and fails on a correct tree — C4).

---

## Shared Patterns

### S1 — Predeclaration-before-evidence (SC5), mechanically asserted
**Source:** `174-PREDECLARATION.md:3-9` (fence) + `174-02-PLAN.md:130` (the node assertion) + `176-SUITE-RECORD.md:11-17` (commit-order proof).
**Apply to:** `177-PREDECLARATION.md`, `177-FLK03-DISPOSITION.md`, `177-RESEAL-RECORD.md`.
**Excerpt:**
```bash
node -e '… Date.parse(authoredAt) < Date.parse(firstIntentWall) …'   # see §177-PREDECLARATION
```
Plus the commit-order sentence form: *"`authoredAt …` was committed as `<sha>` BEFORE the run; this record's `observedAt` is strictly later. … predating is auditable from the commit order alone."*

### S2 — Verbatim citation, re-measured locator
**Source:** `174-D89-01-DISPOSITION.md:13-25` (the verbatim-string + locator split).
**Apply to:** `177-D89-01-CLOSURE.md`, `177-RESEAL-RECORD.md`, `177-FLK03-DISPOSITION.md` §5.
**Rule:** owner strings, trigger text and digests are byte-identical to their sealed source (`grep -F` must pass); only **locators** update when lines drift, and each drift is stated explicitly with the old→new pair. Never reword a verbatim quote; never copy a stale locator.

### S3 — Append-only evidence + sha256 joins
**Source:** `174-EVIDENCE-MANIFEST.jsonl` rows 1-8; validator `:46-72` (`readJsonl`, `fileDigest`).
**Apply to:** `hunt.jsonl`, `177-EVIDENCE-MANIFEST.jsonl`, all records' integrity columns.
**Rules:** no edits to existing rows; corrections are new `hunt-ledger-correction` rows; a supersession is a new manifest row; every durable citation of an artifact carries `sha256` (+ `bytes`), computed at write time by `sha256sum`/`node:crypto`.

### S4 — Raw artifacts live outside the work tree
**Source:** `174-PREFLIGHT.md:30-44` (crate probe) + `174-PREDECLARATION.md:78-85` (§4 rule).
**Apply to:** every hunt cell, the driver, the eslint log (`/tmp/opencode/177-eslint.log`), the suite/log files.
**Rule:** only hashed `rawRefs` enter the evidence tree; nothing under `/tmp` may appear in `git status`. `/tmp/opencode` is the AGENTS.md-preferred crate.

### S5 — Assertions instead of prose (the phase's control surface)
**Source:** `174-PREFLIGHT.md:48-66` (archive before/after), `176-SUITE-RECORD.md:46-55` (zero-byte diff), RESEARCH §Don't Hand-Roll rows 3-4.
**Apply to:** `177-PREFLIGHT.md` §4/§4b, `177-SEED-RETIREMENT.md`, `177-VERIFICATION.md`.
**Rule:** paste command + empty output. "I didn't write there" is decoration; `git status --porcelain .planning/milestones/` is the control.

### S6 — Honest disclosure over silent trim
**Source:** `174-PREDECLARATION.md:33-43` ("Why 13 < 162's 17 … recorded honestly, not trimmed silently") and `174-EVIDENCE-MANIFEST.jsonl:3` `notes[]` (the L2b overrun disclosed).
**Apply to:** all 177 records.
**Rule:** any deviation (stale frontmatter, wrong milestone label, drifted line, budget anomaly) gets an explicit sentence naming it; nothing is quietly dropped.

### S7 — No invented row kinds / no new record schemas
**Source:** RESEARCH §Don't Hand-Roll last row; `174-EVIDENCE-MANIFEST.jsonl` kinds.
**Apply to:** the manifest and any jsonl the phase writes.
**Rule:** Phase 178 (`audit-open` structurally empty) depends on the 174 shapes; adding a new `kind` or a new enum value breaks the chain.

---

## No Analog Found

| File / action | Role | Data Flow | Reason | Planning guidance |
|---|---|---|---|---|
| `177-SEED-RETIREMENT.md` | retirement record | deletion provenance | No whole-directory retirement precedent exists; prior practice was an in-place `status:` edit (171 D-18). Only the *row-table* and *evidence-walk* shapes are borrowable. | Use RESEARCH P4 field list + the S5 assertions; completeness over brevity (the record is the sole carrier after deletion) |
| `.planning/seeds/*.md` ×7 (deletion) | tracked data files | filesystem removal | First deletion-based retirement in the repo. No `seeds/retired/` precedent (explicitly rejected at discuss). | `git rm` ×6 + `rm` ×1 (untracked); record first, delete second; git history is the archive |
| `177-RESEAL-RECORD.md` (as a *per-phase* re-seal) | re-seal record | measured-run attestation | The nearest analog (`v3.27-CLOSURE-RECORD.md`) is a milestone closure record carrying the *original* verdicts; no prior phase has re-sealed a verdict on fresh evidence at a new HEAD. | Compose from §2/§3 table shapes + 176-SUITE-RECORD ordering block; predeclaration block is the novel part and must be committed first |

---

## Metadata

**Analog search scope:** `.planning/milestones/v3.27-phases/{171,174,175}/`, `.planning/milestones/v3.27-CLOSURE-RECORD.md`, `.planning/phases/176-v3-27-debt-closure/`, `.planning/seeds/`, `.planning/{REQUIREMENTS,ROADMAP,STATE,PROJECT}.md`, `eslint.config.js`, `package.json`
**Files scanned:** 14 analogs read in full or in relevant sections (174-PREDECLARATION, 174-PREFLIGHT, 174-FLK03-DISPOSITION, 174-D89-01-DISPOSITION, 174 diag validator, 174 manifest, 174-OWNER-AUTH head, 171-01-SUMMARY, v3.27-CLOSURE-RECORD §2-§4, 175-GATE, 176-PREDICTION, 176-SUITE-RECORD, 176-VERIFICATION head, 176-05-PLAN greps)
**Tracked-source gate:** all named analog paths verified with `git ls-files` (all tracked); the only untracked in-scope file is the deletion target `wiki-eslint-verdict-reseals.md`
**Pattern extraction date:** 2026-12-12

**Re-measure at execution, do not copy:** every `file:line` locator in this document is a 2026-12-12 measurement. Phase 177's own commits move HEAD and can shift `.planning/` line numbers; each record must re-measure before citing (RESEARCH §Metadata "Valid until ~2026-12-19").
