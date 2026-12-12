# Phase 177: Evidence, Re-Seal & Housekeeping - Research

**Researched:** 2026-12-12
**Domain:** Evidence records / predeclaration-discipline / planning housekeeping (zero product bytes)
**Confidence:** HIGH for the operational recipes and pointers (all read in-repo this session); MEDIUM for the two owner-judgment edges (the 7th untracked seed, the stale `7kp` frontmatter).

<user_constraints>
## User Constraints (from 177-CONTEXT.md)

### Locked Decisions

**FLK-03 fresh evidence run (REOPEN-01)**
- **D-01:** The run is a full replica of the 174 recipe: predeclaration written BEFORE the run, 13 predeclared cells (2 loaded + 11 isolates, exact same D-82-6 / T-147-01 recipes), jsonl hunt ledger, verdict recorded before interpretation. Evidence strength matches 174 — no lighter-weight variant.
- **D-02:** Verdict predeclared as a binary: 0 same-signature reds observed → terminal bounded negative re-affirmed with new evidence; ≥1 same-signature red → honest reopen with the chase authorized. No ambiguous third branch (same enum as 174 predeclaration §5).
- **D-03:** "This milestone's candidate" = current HEAD at phase execution time (post-176, pre-gate-178), SHA pinned in the predeclaration before the run. No separately designated candidate SHA.
- **D-04:** Evidence lands in a `177-evidence/` tree inside the phase dir: predeclaration, hunt jsonl ledger, evidence manifest with sha256 joins (append-only) — same convention as 174's `evidence/` + `174-EVIDENCE-MANIFEST.jsonl`.

**D89-01 final disposition (REOPEN-02)**
- **D-05:** Disposition = close definitive, record-only. The record cites the owner decision 2026-12-10 ("reopen NOT authorized; verdict stands terminal-unmet") verbatim, the CONSUMED trigger `reopenTriggerD89` (2026-12-09 receipt), and states no attempt was manufactured — no run dispatched, no bundle fabricated. Complies with SC2's "neither path manufactures an attempt that was not authorized".
- **D-06:** Form: a dedicated `177-D89-01-CLOSURE.md` record in the phase dir, cross-linking `167-DISPOSITION-LEDGER.md` §D89-01, the `165` diagnostics manifest (seed trail), the owner decision at `.planning/ROADMAP.md:133` / `.planning/STATE.md` (2026-12-10), and `174-D89-01-DISPOSITION.md`.

**Seed retirement (SEAL-01)**
- **D-07:** Scope = ALL shipped/implemented seeds — the 2 named by SEAL-01 (`SEED-261203-09i`, `SEED-261130`) plus `SEED-261203-7kp` (shipped via Phase 172), `SEED-261119-f3w` (implemented, verified v3.27), and the 2 implemented v3.3 seeds (`backup-restore-operators.md`, `super-admin-console-role-first-listing.md`). The directory ends EMPTY, satisfying SC3's "empty or contains only live seeds" strictly.
- **D-08:** Mechanism = deletion + dedicated disposition record: each seed's retirement records where it landed (phase, release, record citation). Git history preserves the content. No archive sub-directory — `seeds/` must genuinely be empty (or contain only live seeds, of which there are none).

**Wiki verdict re-seal (SEAL-02)**
- **D-09:** The 4 v3.17 wiki-debt items adjudicated in Phase 171 (`switcherTarget` pinned by tests, WUX-01 search empty state, WUX-02 404 breadcrumb, Playwright/wiki fence 80/80) get fresh file:line checks against the current tree at HEAD + cited SHA. If every item holds → verdict re-affirmed; if an item no longer holds → owner checkpoint decides (conversion to new work would conflict with the zero-byte constraint, so it is an owner decision, not an agent action).

**eslint verdict re-seal (SEAL-03)**
- **D-10:** A fresh measured `npx eslint .` is executed during the phase; exit code + HEAD SHA recorded (same measurement as 171 D-06). If 0 errors → verdict re-affirmed. If errors reappeared → owner decides: sweep authorized (byte-moving, conflicts with phase constraint — owner call) or record-only of the finding.
- **D-11:** Predeclaration discipline for both re-seals: the predeclaration (what will be measured, what verdict each outcome produces) is written and timestamped BEFORE the wiki checks and the eslint run — SC5 requires timestamps proving predeclaration preceded evidence.

**Records shape**
- **D-12:** One re-seal record `177-RESEAL-RECORD.md` with two sections (wiki, eslint), each verdict carrying its measured run/SHA with timestamps. FLK-03 evidence lives in its own `177-evidence/` tree + disposition record; D89-01 in its own closure record; seeds in their own retirement record. Five phase records total, each mappable to one requirement.

### Agent's Discretion
- Exact internal ordering of the phase plans (D89-01 record and seed retirement are independent; FLK-03 run should precede or parallel the re-seals, all before any phase-end ledger update).
- Exact cell recipes if a 174 recipe detail needs mechanical adaptation to the current tree (names/paths drift) — structure and count must stay 13/2+11.
- Wording of disposition/closure records beyond the verbatim-cited owner strings.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (REQUIREMENTS.md wording) | Research Support |
|----|-------------|------------------|
| REOPEN-01 | FLK-03 gets one final reopen attempt on fresh evidence with a predeclared verdict — either re-affirmed terminal with new evidence, or honestly reopened | §Architecture Patterns P1 (predeclaration→run→ledger→verdict), §Code Examples (exact 13-cell argv, ledger row keys), §Pitfalls C1/C2/C6 |
| REOPEN-02 | D89-01 receives its final sealed disposition (record-only → definitive close, or an owner-authorized reopen verdict) | §Pattern P3 + §Code Examples (closure record field list, current pointer paths after line drift) |
| SEAL-01 | The 2 shipped seeds (`SEED-261203-09i`, `SEED-261130`) are cleanly removed from `seeds/` (empty dir or only live seeds) | §Pattern P4 + §Seed Inventory (all 7 files, landing evidence, stale frontmatter found) |
| SEAL-02 | The wiki v3.17 verdict (items adjudicated in 171) is re-sealed on measured evidence at HEAD — or converted to new work if the evidence no longer holds | §Pattern P5 + §Code Examples (the 4 items with current file:line + pins) |
| SEAL-03 | The eslint v3.18 verdict is re-sealed on a measured `npx eslint .` at HEAD — or the sweep is performed if errors reappeared | §Pattern P5b + §Pitfalls C3 (eslint lints `.planning/**/*.mjs`) |
</phase_requirements>

## Summary

Phase 177 is a **records-only** phase whose entire risk surface is evidentiary, not technical. Nothing in it needs a library, a dependency, or a product edit: the work is (a) re-running an existing, fully-documented 13-cell FLK-03 hunt recipe at a freshly pinned HEAD, (b) writing five markdown/jsonl records that cite verbatim owner strings and measured SHAs, (c) deleting seven files from `.planning/seeds/`, and (d) re-measuring two verdicts (`npx eslint .`, plus four wiki file:line checks). Every recipe needed already exists in Phase 174 and was executed successfully twice on 2026-12-12.

What makes the phase win or lose is **ordering and pointer truth**. SC5 demands timestamps proving predeclaration preceded evidence; the repo's own precedent proves that mechanically (predeclaration `authoredAt` < first ledger `wall`, asserted by a node one-liner, plus commit order). And several pointers the CONTEXT cites have **already drifted** since 2026-12-10 — `.planning/ROADMAP.md:133` is now `.planning/milestones/v3.27-ROADMAP.md:133`, `.planning/STATE.md:79` is now `.planning/STATE.md:63` — so the closure record must cite current paths and say it re-measured, never copy the 174 citation blindly.

Two findings need the planner's judgment (both surfaced below as Open Questions, both RESOLVED): a **seventh, untracked seed file** (`wiki-eslint-verdict-reseals.md`, created 2026-12-12, not in D-07's list of six) exists in `seeds/`; and `SEED-261203-7kp`'s frontmatter still reads `status: dormant` even though the timer shipped in v3.27 Phase 172 — the retirement record must reconcile that, not inherit the contradiction.

**Primary recommendation:** Plan four records-only plans — (1) FLK-03 replica with the 174 predeclaration/ledger/manifest/validator shape, (2) D89-01 closure + seed retirement, (3) re-seal predeclaration + wiki/eslint measurement, (4) phase end (zero-byte + archive attestation, requirement bookkeeping) — with the eslint measurement taken **last**, at the tree containing every `.mjs` instrument this phase adds.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| FLK-03 evidence run | Local execution harness (`node --test` + a /tmp driver) | Phase-dir evidence tree (jsonl + markdown) | The hunt is a local process-execution activity; its durable artifact is the append-only ledger, not code |
| Evidence integrity (hashes, ordering) | Phase-dir records (`.planning/phases/177-*/`) | git history (commit order as timestamp proof) | sha256 joins + commit order are the only durable proof surfaces in this repo |
| Verdict authorship | Markdown records in the phase dir | `.planning/STATE.md` / `REQUIREMENTS.md` bookkeeping | Verdicts are prose records, never code |
| Seed retirement | Filesystem (`git rm` under `.planning/seeds/`) | Retirement record (provenance) | Deletion + a disposition record; git history is the archive |
| Verdict re-seal measurement | Shell (`npx eslint .`), greps for file:line pins | `177-RESEAL-RECORD.md` | Measurements are commands; the record is the citation |
| Sealed archive protection | git status assertion (`.planning/milestones/`) | Preflight before/after pair | Nothing may write there; the assertion is the control |

**Tier note:** there is no product tier in this phase. Any plan task that would touch `server.js`, `src/`, `export/`, `mcp.js`, `package.json`, `test/`, or `e2e/` is out of contract (see §Common Pitfalls C4).

## Standard Stack

### Core (zero installs — all already present)

| Tool | Version (measured 2026-12-12) | Purpose | Why standard here |
|---------|---------|---------|--------------|
| Node.js test runner (`node --test`) | Node v24.21.0 | Runs the 13 hunt cells exactly as 174 did | `[VERIFIED: node --version → v24.21.0]`; the repo's only test runner (`package.json` `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"`) `[VERIFIED: package.json:21]` |
| ESLint (flat config) | eslint 10.15.0 | SEAL-03 measured run: `npx eslint .` | `[VERIFIED: npx eslint --version → v10.15.0]`, config `eslint.config.js` |
| git + sha256sum | git (repo HEAD `6e1061ed…`), `/usr/bin/sha256sum` | Anchor pins, byte-neutrality diffs, manifest joins | 174's whole integrity chain is these two tools |
| Playwright (only if the wiki fence is ever re-run) | 1.65.1 | `npm run e2e:wiki` (8 cases × 10 repeats) | `[VERIFIED: npx playwright --version → Version 1.65.1]`; **not required** — D-09/171 cite the 80/80 figure, they do not re-run it |

### Supporting

| Tool | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `/tmp/opencode` (raw artifact crate) | present + writable `[VERIFIED: test -d && test -w → TMP_OPENCODE_OK]` | Hunt raw stdout/stderr/identity logs outside the git work tree | Every FLK-03 cell — raw dirs must never appear in `git status` |
| Per-phase validator (`.mjs`, node: built-ins only) | copy of 174's `diagnostics/flk03-audit.mjs` | Mechanically validate the ledger (retry markers, dup slots, budget, raw hashes, column completeness) | FLK-03 plan, before the verdict record is authored |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Replica 13-cell hunt | A single loaded suite run | **Rejected by the owner (D-01)** — evidence strength over cost; the 13-cell budget is the sealed recipe |
| Committing the hunt driver in-repo | Driver in `/tmp/opencode` (174 precedent) | 174 kept the driver at `/tmp/opencode/phase174-rerun-driver.mjs` and committed only the read-only validator `[VERIFIED: 174-EVIDENCE-MANIFEST.jsonl `driverArtifacts` row]`. Keeps the lint surface and the byte-neutrality proof clean — **recommended** |
| Re-running the Playwright wiki fence | Cite the sealed 80/80 (8×10) | 171 D-09 already chose citation; re-running costs minutes and adds no requirement |

**Installation:** none. `npm install` must not be run and no manifest may change.

## Package Legitimacy Audit

**No external packages are installed in this phase.** No new dependency, no `npm install`, no `package.json` or `package-lock.json` byte may move (they are in the zero-product-byte diff). Therefore the Package Legitimacy Gate is **not triggered** — there is nothing to check against the registry.

| Package | Registry | Verdict | Disposition |
|---------|----------|---------|-------------|
| *(none)* | — | — | — |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
                        ┌─────────────────────────────────────────┐
  HEAD at phase start → │ 1. PREDECLARE (markdown, timestamped)    │
  (git rev-parse,       │    anchor SHA + 13 cell table + budget   │
   pinned BEFORE run)   │    + admissibility verbatim + verdict    │
                        │    enum (binary, D-02)                   │
                        └───────────────┬─────────────────────────┘
                                        │ commit (ordering proof)
                                        ▼
                        ┌─────────────────────────────────────────┐
                        │ 2. HUNT DRIVER (/tmp/opencode, not in git)│
                        │    for each of 13 cells, serially:        │
                        │      intent row  → spawn → outcome row    │
                        │    raw logs → /tmp/opencode/phase177-raw-*│
                        └───────────────┬─────────────────────────┘
                                        │ append-only
                                        ▼
                ┌───────────────────────┴──────────────────────────┐
                │ 177-evidence/hunt.jsonl   (13 intents/13 outcomes) │
                │ 177-evidence/177-EVIDENCE-MANIFEST.jsonl          │
                │   (candidate-pin → hunt-complete → gate → verdict │
                │    → d89-01-record, sha256-joined, append-only)   │
                └───────────────────────┬──────────────────────────┘
                                        │ validated by
                                        ▼
                ┌──────────────────────────────────────────────────┐
                │ 3. VALIDATOR  diagnostics/flk03-audit.mjs (read)  │
                │    → AUDIT_HUNT_OK | AUDIT_HUNT_FAILED | NOT_RUN  │
                └───────────────────────┬──────────────────────────┘
                                        │ mechanical gate result
                                        ▼
                        ┌─────────────────────────────────────────┐
                        │ 4. VERDICT (recorded before interpretation)│
                        │    0 same-signature reds → terminal      │
                        │      bounded negative RE-AFFIRMED        │
                        │    ≥1 red → honest REOPEN (chase auth'd) │
                        └───────────────┬─────────────────────────┘
                                        │
   parallel, independent ───────────────┼──────────────────────────────
   • D89-01 closure record (no run)     │  • Seed retirement (git rm ×7)
   • Re-seal predeclaration → wiki      │    + 177-SEED-RETIREMENT.md
     file:line greps + `npx eslint .` → │
     177-RESEAL-RECORD.md               │
                                        ▼
                        ┌─────────────────────────────────────────┐
                        │ 5. PHASE END: zero-byte diff empty,      │
                        │    archive tree clean, REQUIREMENTS/     │
                        │    ROADMAP/STATE bookkeeping             │
                        └─────────────────────────────────────────┘
```

### Recommended Project Structure

```
.planning/phases/177-evidence-re-seal-housekeeping/
├── 177-CONTEXT.md                     # exists (owner decisions)
├── 177-PREDECLARATION.md              # NEW — anchor SHA, 13 cells, binary verdict enum (D-01..D-04)
├── 177-PREFLIGHT.md                   # NEW (recommended) — env/tools/archive-clean inventory, zero launches
├── 177-FLK03-DISPOSITION.md           # NEW — the verdict record (recorded before interpretation)
├── 177-D89-01-CLOSURE.md              # NEW — record-only definitive close (D-05/D-06)
├── 177-SEED-RETIREMENT.md             # NEW — 7-row disposition table + empty-dir attestation (D-07/D-08)
├── 177-RESEAL-RECORD.md               # NEW — predeclaration block + wiki + eslint sections (D-09..D-12)
├── 177-evidence/                      # NEW — the evidence tree (D-04)
│   ├── hunt.jsonl                     # 13 intents + 13 outcomes, append-only
│   ├── 177-EVIDENCE-MANIFEST.jsonl     # candidate-pin, hunt-complete, red-capture-gate, verdict, d89-01-record
│   └── diagnostics/flk03-audit.mjs     # read-only validator (node: built-ins only, lint-clean)
└── 177-VERIFICATION.md / SUMMARY.md    # produced by execution
```

### Pattern P1: Predeclare → run → ledger → verdict (FLK-03, exact 174 replica)

**What:** A markdown predeclaration pins the candidate SHA, the budget arithmetic and every cell's argv/watchdog *before* anything runs; a driver appends one `hunt-intent` row before each spawn and one `hunt-outcome` row after each exit into a jsonl ledger; a read-only validator re-checks the ledger against sealed proof-gate rules; the verdict is written from the ledger, never from memory.

**When to use:** REOPEN-01, exactly as executed in 174-02.

**Reusable assets (all read this session):**
- `.planning/milestones/v3.27-phases/174-…/174-PREDECLARATION.md` — format, budget table, §2 admissibility verbatim, §3 anchor-equivalence, §4 raw-log verifiability, §5 verdict enum.
- `.planning/milestones/v3.27-phases/174-…/174-PREFLIGHT.md` — preflight inventory shape incl. `git status --porcelain .planning/milestones/` BEFORE/AFTER pair.
- `.planning/milestones/v3.27-phases/174-…/evidence/hunt-rerun.jsonl` — the clean 13-cell ledger (26 rows) to replicate.
- `.planning/milestones/v3.27-phases/174-…/diagnostics/flk03-audit.mjs` — the validator to copy (only its `LEDGER` path constant needs re-pointing).
- `.planning/milestones/v3.27-phases/174-…/evidence/174-EVIDENCE-MANIFEST.jsonl` — the manifest row kinds to mirror: `candidate-pin`, `owner-auth`, `hunt-complete`, `red-capture-gate`, `flk03-verdict`, `d89-01-record`.

**Verbatim admissibility (copy byte-for-byte into 177's predeclaration §2):**

> Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load — captured
> with an active identity trace (pid + /proc starttime + socket inode + fd
> join + netns), at the then-current anchor-equivalent bytes; **or**
> provision of the original Phase 149 raw logs with independently verifiable
> provenance (checkpoint option `provide-historical-trace`). Either reopens
> the chase without waiving the protocol.

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/174-PREDECLARATION.md:69-75]`

**Verdict enum (174 §5, must stay binary per D-02):**

> 1. **`fix landed`** — a fix plus a named regression case plus qualifying
>    evidence.
> 2. **`terminal bounded negative`** — the trigger preserved verbatim, fresh
>    evidence cited.
>
> No third verdict. Any other wording is invalid.

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/174-PREDECLARATION.md:96-104]`

Note the mechanical consequence of D-02: 177's enum is *rewritten* to "0 same-signature reds → terminal bounded negative re-affirmed; ≥1 → honest reopen (chase authorized)", but it must remain **two** branches and must preserve the §2 admissibility block verbatim so the trigger is unchanged.

### Pattern P2: Append-only ledger + manifest with sha256 joins

**What:** The ledger is the evidence; the manifest is the index. Nothing is edited — a correction is a new row (`hunt-ledger-correction` in 174), a supersession is a new row (`hunt-rerun`).

**Row keys the validator enforces (copy verbatim into the new validator):**

```
INTENT_KEYS  = kind, runId, cell, recipe, slotClass, argv, watchdogMs, attempt,
               sourcePin, seamCleanVsPin, budget, rawDir, wall
OUTCOME_KEYS = kind, runId, cell, exitCode, signal, watchdogFired, watchdogMs,
               elapsedMs, stdoutBytes, stderrBytes, rawRefs, drainedWall
```

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/diagnostics/flk03-audit.mjs:37-40]`

**A complete real intent/outcome pair (shape to replicate):**

```json
{"kind":"hunt-intent","runId":"I01-2026-12-12T09-13-32.359Z-1747907","cell":"I01",
 "recipe":"isolateD826","slotClass":"isolate",
 "argv":["node","--test","--test-timeout=120000",
   "--test-name-pattern=^dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair \\(D-82-6\\)$",
   "test/groups-config-api.test.mjs"],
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

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/evidence/hunt-rerun.jsonl — rows 3 (intent I01) and 16 (outcome I01); sha256 values truncated here for readability, full values in the ledger]`

### Pattern P3: Record-only disposition (D89-01)

**What:** A record that *cites* an owner decision instead of *acting* on it. Mandatory elements, from `174-D89-01-DISPOSITION.md` `[VERIFIED]`:

1. Status fence stating `RECORD-ONLY … runs nothing, dispatches nothing, and manufactures no attempt`.
2. Disposition string: `terminal-unmet (honest negative)`; SC1–SC4 close UNMET, nothing re-labelled.
3. Owner decision **verbatim**: `"reopen NOT authorized; verdict stands terminal-unmet"`.
4. Terminal outcome restated: run `48244914334`, `classification.grade: no-bundle`, reason `named-case-not-failing`, SC1 not credited.
5. Consumed trigger **verbatim** + its joined digest `faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c`.
6. Explicit no-attempt statement: no `gh` command run, no CI dispatch, no `import-ci --recapture`, no bundle fabricated; a fresh discriminating bundle would start a NEW record.
7. Cross-links (see §Code Examples for the *current* paths).

### Pattern P4: Seed retirement = delete + disposition record

**What:** `git rm` the file (content survives in history) and record, per seed, where it landed. There is **no prior whole-directory retirement precedent** — the closest precedent is "3 seeds marked implemented" (status-line edit) `[VERIFIED: .planning/PROJECT.md:66,230]`, and 171's D-18 edited a seed's status line in place `[VERIFIED: .planning/milestones/v3.27-phases/171-…/171-CONTEXT.md:38]`. So the disposition record is the *only* carrier of the knowledge once the file is gone — it must be complete, not a pointer to a deleted file.

**Mandatory per-seed fields:** `file`, `id` (frontmatter), `status-at-retirement` (quote the frontmatter verbatim, including any staleness), `landed in` (milestone + phase + release, with a citation), `retirement disposition`, `date`.

### Pattern P5: Verdict re-seal (wiki) — fresh file:line + pin, dual pointer

**What:** Re-measure each adjudicated item against the current tree; cite `file:line` **and** the SHA measured at (171 D-05 convention: "A pointer whose cited line no longer contains the quoted string is a defect in this record"). If a pin no longer resolves → owner checkpoint (D-09), not an agent decision.

### Pattern P5b: Verdict re-seal (eslint) — fresh measured run, SHA-cited

**What:** `npx eslint .` executed once, at a named SHA, exit code recorded with its (empty) output. Re-affirm on exit 0; on any error, **stop and escalate to the owner** (D-10) — the sweep would move bytes and break the phase contract.

**Ordering subtlety (specific to 177, not present in 171):** 171 could measure early because it "moves no source file". 177 *may* add `.mjs` instruments (the validator), and `eslint.config.js` lints `.planning/**/*.mjs`. So either (a) measure **after** every `.mjs` this phase adds is committed, or (b) add no lintable `.mjs` at all. Recommendation: (a), with the record stating that the only commits after the measured SHA are `.md`/record-only.

### Anti-Patterns to Avoid

- **Copying 174's citations verbatim.** They contain `.planning/ROADMAP.md:133` and `.planning/STATE.md:79`, both of which have moved (see Pitfalls C1). A copied pointer is a defect, not a shortcut.
- **Retrying a cell, or launching a "diagnostic" duplicate.** 174's first run overran its budget with an extra `L2b` launch and had to be re-run clean at owner instruction. Any second spawn of an identical argv is a budget breach the validator will (correctly) refuse.
- **Writing the verdict before the ledger closes.** D-02/SC1 require the verdict recorded before interpretation; 174's manifest enforces the literal order `hunt-complete` → `red-capture-gate` → `flk03-verdict` (timestamps ascending).
- **Putting raw logs in the repo.** They would appear in `git status` and contaminate the zero-byte proof; 174's §4 rule is that only hashed `rawRefs` enter the evidence tree.
- **Editing anything under `.planning/milestones/`.** That tree is sealed; SC5 requires it untouched (`git status --porcelain .planning/milestones/` empty before and after).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hunt-ledger validation | A new ad-hoc checker | Copy `diagnostics/flk03-audit.mjs` from 174 (only the ledger path constant changes) | It already mirrors `scripts/qualify/proof-gate.mjs:109` `RETRY_MARKERS` and the dup-`(cohort,slot)` refusal at `:354`; rewriting risks silently weakening the sealed checks |
| Timestamp/predeclaration ordering | Prose assertions ("the predeclaration came first") | The 174 node one-liner: parse `authoredAt`, parse the first `hunt-intent.wall`, assert `Date.parse(authoredAt) < Date.parse(wall)` | Prose is unfalsifiable; the repo already rejects that (174-02 Task 2 verify) |
| Zero-byte proof | Reasoning from `files_modified` lists | `git diff --stat <anchor> HEAD -- <zone list>` and paste the empty output | 176 established this as the attestation shape; a plan-maintained list can lie |
| Archive-intact proof | Trusting "I didn't write there" | `git status --porcelain .planning/milestones/` before and after (174-PREFLIGHT §4/§4b pattern) | The assertion is the control; the prose is decoration |
| Verdict format invention | New record schemas | 174's `kind`-tagged manifest rows (`candidate-pin`, `hunt-complete`, `red-capture-gate`, `flk03-verdict`, `d89-01-record`) | Phase 178 (`audit-open` empty) reads these shapes; inventing new ones breaks the chain |

**Key insight:** in this phase the "library" *is* the 174 artifact set. Every deviation from it costs evidence weight the owner explicitly paid for twice already.

## Runtime State Inventory

> Included even though this is not a rename: SEAL-01 deletes tracked files, so the "what else references this?" question is real.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | **None** — no database, cache, or datastore stores seed ids. Verified: grep for `SEED-`/`seeds/` outside `.planning/` returns nothing in `server.js`, `src/`, `scripts/`, `test/`, `e2e/`. | None |
| Live service config | **None** — no n8n/workflow/registry object references seeds | None |
| OS-registered state | **None** — no cron/launchd/systemd entry | None |
| Secrets/env vars | **None** — no env var or secret key names a seed | None |
| Build artifacts | **None** — seeds are markdown read only by humans/agents. Also confirmed no test or gate asserts on `seeds/` (grep of `*.mjs`/`*.js`/`package.json` for `seeds/` → no hits outside `.planning/` docs) | None |
| Documentation references | `.planning/PROJECT.md:12,34,60,62` speak about seeds (and two of those lines are stale — see C5) | Record-only note in `177-SEED-RETIREMENT.md`; optional annotation in PROJECT.md (owner/178 call) |
| Tracked-vs-untracked | 6 seeds are tracked (`git ls-files .planning/seeds/`), **1 is untracked** (`wiki-eslint-verdict-reseals.md`, `??` in `git status`) `[VERIFIED: git status --porcelain → "?? .planning/seeds/wiki-eslint-verdict-reseals.md"]` | `git rm` ×6 + plain `rm` ×1 (see Open Question Q1) |

## Seed Inventory (SEAL-01 scope, measured 2026-12-12)

| File | Frontmatter status (verbatim) | Where it actually landed | Notes for the disposition record |
|------|-------------------------------|--------------------------|----------------------------------|
| `SEED-261203-09i-time-tracking-mcp-tools.md` | `status: shipped (milestone v3.20, Phase 144 — release v3.21.0, 2026-12-04)` `[VERIFIED: file:3]` | v3.20 Phase 144, release v3.21.0 | Named by SEAL-01. Consistent. |
| `SEED-261130-oidc-token-auth-modes.md` | `status: shipped (milestone v3.16, Phases 130–133 — release 2026-12-01; proof: …)` `[VERIFIED: file:3]` | v3.16 Phases 130–133 | Named by SEAL-01. Consistent. |
| `SEED-261203-7kp-start-stop-timer.md` | `status: dormant` + `audit_acknowledged: {milestone: v3.21, at: 2026-12-05, status: dormant}` `[VERIFIED: file:3,7-10]` | **Shipped as v3.27 Phase 172 "Start/Stop Timer & Admission Policy Read"** (server `time_timers` DDL at `server.js:1069`/`:1077`, timer routes at `server.js:4817+`) `[VERIFIED: .planning/milestones/v3.27-ROADMAP.md Phase 172 block; server.js:1069,1077]` | **Stale frontmatter.** The retirement record must state it shipped, and that the `dormant` line was never updated. PROJECT.md:34 agrees it shipped; PROJECT.md:60/62 still call it dormant. |
| `SEED-261119-f3w-domain-admission-rules.md` | `status: implemented (verified v3.27)` `[VERIFIED: file:3]` | Adjudicated/discharged in Phase 171 (D-18 edited that line) | Already carries its disposition; record cites 171's closure record |
| `backup-restore-operators.md` | `status: implemented (v3.3 phases 92/93 — backup/restore operator roles, delegated governance surface)` `[VERIFIED: file:7]` | **v3.4 Phases 92/93** (`.planning/milestones/v3.4-phases/92-server-payload-contracts`, `93-governance-ux-instance-roles`); Phase 93 SC1 names "Super Admin / Backup Operator / Restore Operator tabs" | Milestone label in the frontmatter is wrong (v3.3 vs v3.4). Record the correct milestone. |
| `super-admin-console-role-first-listing.md` | `status: implemented (v3.3 phase 90-01, D-90-1..6)` `[VERIFIED: file:7]` | v3.3 Phase 90 "Polish & Verification Sweep" | Consistent. |
| `wiki-eslint-verdict-reseals.md` | `status: open (Phase 177 candidate)`, `created: 2026-12-12` — body: "Re-seal the wiki v3.17 verdict … and eslint v3.18 verdict on fresh measured evidence at HEAD. Zero product bytes." `[VERIFIED: file:1-10]` | **This phase** | **Untracked, not in D-07's six.** See Open Question Q1. |

## Common Pitfalls

### Pitfall C1: Cited pointers already drifted (highest-probability defect)
**What goes wrong:** The closure/mirror records copy 174's citations `.planning/ROADMAP.md:133` and `.planning/STATE.md:79`. Both are wrong today.
**Why:** The v3.28 roadmap was rewritten (73 lines total), so line 133 moved into the archive; STATE.md was re-rendered for v3.28.
**Measured truth:** the owner-decision string now lives at `.planning/milestones/v3.27-ROADMAP.md:133` — `4. The D89-01 record cites the owner decision of 2026-12-10 ("reopen NOT authorized; verdict stands terminal-unmet"), names the consumed trigger (joined \`faad086c…\`), and closes the seed trail — no attempt is fabricated to satisfy the old wording` `[VERIFIED: .planning/milestones/v3.27-ROADMAP.md:133]`; and the carried line is now `.planning/STATE.md:63` — `- FLK-03 terminal bounded negative re-affirmed at Phase 174 (fresh 13-cell evidence); D89-01 closed record-only citing the 2026-12-10 owner decision. Reopen conditions stand.` `[VERIFIED: .planning/STATE.md:63]`.
**How to avoid:** In `177-D89-01-CLOSURE.md`, cite current paths **and** note "re-measured 2026-12-12; 174 cited `.planning/ROADMAP.md:133` / `STATE.md:79` before the v3.28 re-render". Verbatim strings stay byte-identical; only locators update.

### Pitfall C2: Predeclaration timestamp theatre
**What goes wrong:** The predeclaration is authored, the cells run, and *then* the predeclaration is committed — or its `authoredAt` is back-dated by hand.
**Why:** It feels equivalent (the file's content predates the run), but SC5 and 174's gate require mechanical proof.
**How to avoid:** Commit the predeclaration **before** the first spawn, then assert:
`node -e "…authoredAt < first intent.wall…"` (exact one-liner in §Code Examples). Also keep the manifest row order `hunt-complete` → `red-capture-gate` → `flk03-verdict` strictly ascending in `at`.

### Pitfall C3: ESLint lints `.planning/**/*.mjs`
**What goes wrong:** The phase commits a new validator `.mjs` and the eslint re-seal (or Phase 178's gate lint leg) reports errors from it — or, worse, the re-seal is measured *before* the file exists and is therefore stale for the shipped tree.
**Why:** `eslint.config.js` has an explicit `.planning/**/*.mjs` block (`files: ['.planning/**/*.mjs']`, Node globals, `no-unused-vars` with `_`-prefix escapes) — it is *declared*, never ignored, by owner decision (167 Q1 Route A) `[VERIFIED: eslint.config.js — the ".planning/**/*.mjs" block]`. The v3.24 sweep had to repair 118 errors of exactly this class `[VERIFIED: .planning/milestones/v3.27-CLOSURE-RECORD.md:59]`.
**How to avoid:** Keep the validator node:-built-ins-only and `_`-prefixed where required; run `npx eslint .` **after** it is committed; cite that SHA; state that later commits in the phase are `.md` only. Verify with `npx eslint .planning/phases/177-evidence-re-seal-housekeeping/` before the phase-level run.

### Pitfall C4: The zero-byte zone list must include `test/` and `e2e/`
**What goes wrong:** The attestation copies 176's product-only list (`server.js src export mcp.js package.json`) while SC5 says "zero product **or test** bytes".
**How to avoid:** Use the phase-scoped anchor `72bef93d` — the commit immediately before Phase 177's own first commit (`69b6ae3a docs(177): capture phase context`) — and the zone list `server.js src export mcp.js package.json test e2e eslint.config.js`. Rationale: 176 deliberately moved the milestone's test bytes (`e2e/time-timer-flows.spec.mjs`, `test/eslint-config.test.mjs`, `test/pass-token.test.mjs`, `eslint.config.js`: 4 files / 678 insertions), so the milestone-start anchor `75f5a9da` measures 176's chartered work and fails on a correct tree; `72bef93d` postdates 176's last byte commit (`d5b9cbe4`), so the range is Phase 177 and nothing else. This phase must move no product, test or lint-config byte. Paste the empty output verbatim. **Superseded:** an earlier draft of this pitfall named `75f5a9da`; the authoritative command is in `177-04-PLAN.md` Task 1.
**Warning sign:** `git status` showing anything outside `.planning/` at phase end.

### Pitfall C5: Stale seed/bookkeeping claims inside PROJECT.md
**What goes wrong:** The retirement record repeats "7kp dormant" (from its own frontmatter or PROJECT.md:60/62) while the timer demonstrably shipped.
**How to avoid:** State the measured landing (v3.27 Phase 172, `server.js:1069` DDL) and flag the stale lines. Do **not** silently "fix" PROJECT.md as scope creep unless the owner wants it; a one-line note in the retirement record is within contract (PROJECT.md is a record, not a product byte, so an annotation would be legal — but it is the owner's call).

### Pitfall C6: Budget overrun by "helpful" diagnostics
**What goes wrong:** An operator launches one extra cell "to be sure" (174's `L2b`), forcing either correction rows or a full owner-ordered re-run (~65 min).
**How to avoid:** The driver's cell list comes from the predeclaration array; no interactive additions. If something must be investigated, log it to a **separate** file outside the ledger (174 kept its aborted driver attempt at `/tmp/opencode/phase174-aborted-attempt-1/`).

### Pitfall P-SC: "No attempt manufactured" statements must be checkable
**What goes wrong:** The D89 closure claims no CI dispatch, but the record cannot prove it.
**How to avoid:** State the positive substitutes: no `gh` invocation appears in any 177 command log; the manifest's `d89-01-record` row carries `"noAttempt": true`; the phase's commit list contains no CI dispatch. The trigger is CONSUMED — restate the receipt date (2026-12-09), not a new action.

## Code Examples

### Exact 13-cell recipe (measured at 174's clean re-run — copy into 177's predeclaration)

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

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/evidence/hunt-rerun.jsonl — all 13 intent rows; argv arrays printed verbatim]`

**Cells still resolve at HEAD 2026-12-12** (no drift): `test/groups-config-api.test.mjs:195` carries `test('dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)', …)` `[VERIFIED: test/groups-config-api.test.mjs:195]`; `test/group-mappings-api.test.mjs:417` carries `test('startServer boot ownership: a foreign responder cannot satisfy readiness; owned boot succeeds (T-147-01)', …)` `[VERIFIED: test/group-mappings-api.test.mjs:417]`.

**Timing reality (from 174's clean run):** L1 575,682 ms · L2 19,803 ms · each D-82-6 isolate ≈5,958 ms · each T-147-01 isolate ≈6,041 ms → whole hunt ≈ 11 min wall, 13/13 exit 0, zero EADDRINUSE. `[VERIFIED: .planning/milestones/v3.27-phases/174-…/174-02-SUMMARY.md — per-cell table]`

**Suite shape at HEAD today:** `3654 tests / 3620 pass / 0 fail / 34 skipped` (176 close) `[VERIFIED: .planning/phases/176-v3-27-debt-closure/176-SUITE-RECORD.md]`; 238 `test/*.test.mjs` files `[VERIFIED: ls test/*.test.mjs | wc -l → 238]`.

### SC5 ordering assertion (exact 174 gate, reuse it)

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

`[VERIFIED: .planning/milestones/v3.27-phases/174-…/174-02-PLAN.md:130 — the command this is adapted from]`

### Zero-byte attestation (phase end)

```bash
git diff --stat 72bef93d HEAD -- server.js src export mcp.js package.json test e2e eslint.config.js
# expected: empty output, exit 0 (72bef93d = last commit before 177's first commit)
git status --porcelain .planning/milestones/
# expected: empty (sealed archive untouched — SC5)
test ! -d .planning/seeds || test -z "$(ls -A .planning/seeds)"
# expected: exit 0 (directory gone, or empty)
```

`[CITED: .planning/phases/176-v3-27-debt-closure/176-SUITE-RECORD.md — attestation shape only; zone list extended per SC5. The anchor is deliberately NOT 176's 75f5a9da: 176 moved the milestone's product/test bytes by design, so that anchor would fail on a correct 177 tree (C4).]`

### D89-01 closure — current cross-link targets (all re-measured today)

| Target | Current locator | What to quote |
|---|---|---|
| Owner decision | `.planning/milestones/v3.27-ROADMAP.md:133` | `"reopen NOT authorized; verdict stands terminal-unmet"` |
| Carried state | `.planning/STATE.md:63` | the FLK-03/D89-01 carried line (quote it) |
| Terminal-unmet row | `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md:15` (row), `:34` (heading) | `terminal-unmet (honest negative)`; run `48244914334`; `no-bundle`; `named-case-not-failing` |
| Seed trail (trigger text) | `.planning/milestones/v3.24-phases/165-d89-01-ci-restore-readiness/diagnostics/manifest.json:209` | `"reopenTriggerD89": "the next discriminating bundle from either restore family reopens the record"` |
| Joined digest row | `.planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:28` | `"joinedDigest":"faad086cdf817c4d43caa9421907ebb6dce775fa34f06b8cf1c8fd66df171c3c"` |
| Prior record-only note | `.planning/milestones/v3.27-phases/174-…/174-D89-01-DISPOSITION.md` | the whole note (it is being closed definitively) |

`[VERIFIED: each path+line above opened/grepped this session]`

### Wiki re-seal — the 4 items as they resolve at HEAD (re-measure, then cite)

| # | Item | Live evidence today | Pin today |
|---|---|---|---|
| a | `switcherTarget` exported/tested/used | `export function switcherTarget(slug, fromLang, pagesOtherLang) {` at `src/core/wiki-site.js:76`; renderer doc-comment links it (`src/core/wiki-site.js:197-206`, "from the tested switcherTarget helper") | `test/wiki-i18n.test.mjs:14` (import), `:36`, `:42`, `:52`-ish cases; `test/wiki-phase-gate.test.mjs:35` (import list) |
| b | Search zero-hit empty state | `src/wiki/search.js:181-193` — `const renderEmpty = q => {` … `p.className = 'wiki-search-empty';` … real browse-all anchor | `test/wiki-search.test.mjs:248` (EN), `:274` (FR) |
| c | 404 breadcrumb home anchor | `src/core/wiki-site.js:336-346` — `'<nav class="wiki-breadcrumbs" aria-label="'` … `escapeHtml(sectionLabel || opts.crumbHomeLabel || '')`, with the explicit-opt comment at `:342-345` | `test/wiki-site.test.mjs:315` (`renderPage: 404 breadcrumb names the home anchor (D-12, EN + FR)`) |
| d | Playwright wiki fence | `e2e/wiki.spec.mjs` — exactly 8 `test(` cases; `e2e/run-wiki.mjs` gate flags `--repeat-each=10` → 8×10 = 80 | cited from its sealing phase (not re-run) — `e2e/run-wiki.mjs:101` |

`[VERIFIED: src/core/wiki-site.js:76; src/core/wiki-site.js:197-206; src/wiki/search.js:181-193; src/core/wiki-site.js:336-346; test/wiki-i18n.test.mjs:14,36; test/wiki-phase-gate.test.mjs:35; test/wiki-search.test.mjs:248,274; test/wiki-site.test.mjs:315; grep -c "^test(" e2e/wiki.spec.mjs → 8; e2e/run-wiki.mjs:101]`

**Minor drift to note in the record:** 171 cited `test/wiki-phase-gate.test.mjs:35` — that line still carries `switcherTarget` at 2026-12-12 (an earlier draft recorded `:36`, which is `wikiEtag`) — and `src/wiki/search.js:176-192` (now `:181-193`). Re-measure and cite the line you observe; that is exactly what D-09 asks for.

### eslint re-seal — the four v3.18 verdict pointers still resolve

`oidc.js:178` and `:181` both carry `{ cause: err }`; `test/oidc-docs.test.mjs:233` and `:239` carry the `{2}` quantifiers `[VERIFIED: grep -n "cause: err" oidc.js → 178,181; grep -n " {2}" test/oidc-docs.test.mjs → 233,239]`. The re-seal is therefore "exit 0 + these four pointers re-cited", not a re-trace from v3.18.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Editing a seed's `status:` line in place (171 D-18) | Deleting the seed + a dedicated retirement record | This phase (D-08) | The record becomes the only carrier; completeness matters more than brevity |
| Citing a verdict without re-measuring (pre-171) | Fresh measured run per re-seal (171 D-06, re-used here) | v3.27 | Each verdict re-earns its SHA |
| Product-only zero-byte diff (176) | Product **+ test** (+ config) zero-byte diff (177 SC5) | This phase | Stricter zone list; see C4 |

**Deprecated/outdated:**
- `174-D89-01-DISPOSITION.md`'s locators (`.planning/ROADMAP.md:133`, `.planning/STATE.md:79`) — superseded by the archive/STATE re-render; cite current paths.
- `SEED-261203-7kp`'s `status: dormant` — shipped in v3.27 Phase 172.
- `.planning/PROJECT.md:60,62`'s dormant-timer claims — stale for the same reason.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The owner intends the 7th (untracked) seed `wiki-eslint-verdict-reseals.md` to be retired too, yielding a genuinely empty directory (D-08's strict reading) | Seed Inventory / Q1 | If kept as the one "live seed", the directory is not empty — still SC3-compliant on its "or only live seeds" branch, but the retirement record's last row must then say "kept, live". Low risk either way; the record must be explicit |
| A2 | "HEAD at execution time" (D-03) is whatever `git rev-parse HEAD` returns when the FLK-03 plan starts — expected `6e1061ed…` or a later records-only commit | Pattern P1 | If the phase's own records commits land first, the pinned SHA differs from `6e1061ed`; that is fine (records-only), but the predeclaration must pin the SHA it actually ran at and the zero-byte diff must be taken from the phase-scoped anchor `72bef93d` (immediately before 177's first commit), not from the pin and not from 176's milestone-start `75f5a9da` (C4) |
| A3 | No fresh owner-authorization record is required for the FLK-03 replica (CONTEXT D-01..D-04 are the authorization) | Pattern P1 | If a checker demands a `174-OWNER-AUTH.md` analogue, add a `kind=owner-auth` manifest row citing `177-CONTEXT.md` decisions + the discuss session, dated 2026-12-12. Cheap to add |
| A4 | Re-running the Playwright wiki fence is not required (citation suffices, per 171 D-09) | Pattern P5 | If the owner wants a live 80/80, budget ~10–20 min and Playwright browsers; keep it out of the zero-byte zone (e2e files are only read) |
| A5 | The eslint run at HEAD will exit 0 (last measured exit 0 at `a5c3b0aa`, 2026-12-10; the tree has since gained tests + `.planning` records only) | Pattern P5b | If errors appear, D-10 forbids an agent sweep — the plan must halt into an owner checkpoint, which would delay the milestone close |

## Open Questions (RESOLVED)

All four questions below are formally RESOLVED: each carries an inline resolution naming the plan that consumed the recommendation, so no open question survives into planning.

1. **The seventh seed (`wiki-eslint-verdict-reseals.md`, untracked, `status: open (Phase 177 candidate)`)** — RESOLVED (177-02 retires it with the disposition "implemented by this phase (177)").
   - What we know: it was created 2026-12-12 (during 177's discuss), it is uncommitted, and its whole content is this phase's scope. D-07 enumerates six files and says the directory ends empty.
   - What's unclear: whether retiring a seed that *is* this phase is a self-retirement (like "implemented by 177") or whether the owner wants it kept as the sole live seed.
   - Recommendation: retire it with the disposition "implemented by this phase (177)", delete the untracked file, and state the reasoning in `177-SEED-RETIREMENT.md`. That satisfies D-08's strict empty reading and SC3's strictest branch. If the owner objects, the fallback (keep it) is a one-line change in the record.

2. **`SEED-261203-7kp` stale frontmatter vs. shipped timer** — RESOLVED (177-02 records the truth in the retirement record and leaves PROJECT.md untouched).
   - What we know: `status: dormant` in the file; shipped as v3.27 Phase 172 (`time_timers` DDL present at `server.js:1069`); PROJECT.md:34 says shipped, PROJECT.md:60/62 say dormant.
   - What's unclear: whether the phase should also annotate PROJECT.md's stale lines.
   - Recommendation: record the truth in `177-SEED-RETIREMENT.md`; leave PROJECT.md untouched (scope discipline) and note the two stale lines explicitly so Phase 178's bookkeeping can sweep them.

3. **Does the FLK-03 replica need its own `owner-auth` artifact?** — RESOLVED (177-01 records a `kind=owner-auth` row citing CONTEXT D-01..D-04; no separate blocking artifact).
   - What we know: 174 had `174-OWNER-AUTH.md` + a `kind=owner-auth` manifest row because the hunt had to be re-authorized mid-milestone.
   - Recommendation: no separate human checkpoint; record a `kind=owner-auth` row citing CONTEXT D-01..D-04 verbatim + `decidedBy @jmaillot, decidedAt 2026-12-12`, so the manifest chain mirrors 174 without adding a blocking gate. (See A3.)

4. **Where exactly does the eslint measurement land in the plan order?** — RESOLVED (177-03 measures it last, after the validator `.mjs` is committed).
   - Recommendation: last of the measurement plans, after the validator `.mjs` is committed (Pitfall C3), citing that SHA and asserting all later commits are `.md`-only.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | every hunt cell, the validator, all node checks | ✓ | v24.21.0 | — |
| `node --test` (built-in runner) | 13 cells | ✓ | ships with Node 24 | — |
| ESLint (flat config) | SEAL-03 | ✓ | 10.15.0 (`npx eslint --version`) | — |
| git | pins, diffs, `git rm`, ordering proof | ✓ | repo HEAD `6e1061ed86a6978e648a39bd9792cba5a388c624` | — |
| `sha256sum` | manifest/rawRef joins | ✓ | `/usr/bin/sha256sum` | node `crypto` equivalent |
| `/tmp/opencode` (writable, outside the work tree) | raw hunt artifacts | ✓ | `TMP_OPENCODE_OK` | `/tmp` (but AGENTS.md prefers `/tmp/opencode`) |
| Playwright + browsers | only if the wiki fence is re-run | ✓ (CLI present) | 1.65.1 | skip; cite the sealed 80/80 (A4) |
| PostgreSQL | — | not needed | — | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

> `workflow.nyquist_validation` is absent from `.planning/config.json` → treated as **enabled** `[VERIFIED: .planning/config.json — workflow block has `use_worktrees`, `code_chain_active`, `code_review` only]`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` (built-in), no config file |
| Config file | none — invoked directly (`package.json` scripts) |
| Quick run command | `node --test test/groups-config-api.test.mjs test/group-mappings-api.test.mjs` (~20 s; the L2 recipe) |
| Single-case command | `node --test --test-name-pattern='...' test/<file>.test.mjs` (the isolate recipe) |
| Full suite command | `npm test` → `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` (~576 s; 3654/3620/0/34 at HEAD) |
| Lint command | `npx eslint .` (expect exit 0, no output) |

### Phase Requirements → Verification Map
| Req ID | Behavior | Verification type | Automated command | File Exists? |
|--------|----------|-------------------|-------------------|--------------|
| REOPEN-01 | 13/13 cells executed once, ledger honest, verdict recorded after ledger closes, predeclaration predates first spawn | command + textual | `node .planning/phases/177-…/177-evidence/diagnostics/flk03-audit.mjs \| grep -q AUDIT_HUNT_OK` then the SC5 ordering node one-liner (§Code Examples) | ❌ Wave 0 (validator + ledger created by the phase) |
| REOPEN-01 | Verdict record cites the binary enum + the trigger verbatim, no third branch | textual | `grep -F 'terminal bounded negative' 177-FLK03-DISPOSITION.md` + `grep -F 'No third verdict' 177-PREDECLARATION.md` (if §5 is copied) + `grep -F 'EADDRINUSE' …` | ❌ Wave 0 |
| REOPEN-02 | Closure cites owner string, consumed trigger, joined digest, terminal outcome, no-attempt statement | textual | `grep -qF 'reopen NOT authorized; verdict stands terminal-unmet' 177-D89-01-CLOSURE.md && grep -qF 'faad086c…' … && grep -qiF 'no attempt was manufactured' …` | ❌ Wave 0 |
| SEAL-01 | `seeds/` empty (or all rows dispositioned); each row names a landing | command + textual | `test ! -d .planning/seeds \|\| test -z "$(ls -A .planning/seeds)"` + `grep -c '^| \`' 177-SEED-RETIREMENT.md` = 7 | ❌ Wave 0 |
| SEAL-02 | 4 wiki items re-measured; each verdict carries file:line + SHA + timestamp ordering | textual | `grep -c 'src/core/wiki-site.js:76\|wiki-search-empty\|wiki-breadcrumbs\|e2e/wiki.spec.mjs' 177-RESEAL-RECORD.md`; timestamp check predecl < observed | ❌ Wave 0 |
| SEAL-03 | Measured `npx eslint .` exit 0 at a cited SHA | command | `npx eslint . > /tmp/opencode/177-eslint.log 2>&1; echo $?` → `0`, log empty; grep the SHA into the record | ❌ Wave 0 (measurement) |
| SC5 | Zero product/test bytes, archive untouched | command | the §Code Examples zero-byte + archive block, empty outputs pasted | ✅ (command-only) |

### Sampling Rate
- **Per task commit:** the task's own textual/command gate (each plan's `<verify>`), plus `git status --porcelain .planning/milestones/` (must stay empty).
- **Per wave merge:** `node .planning/phases/177-…/177-evidence/diagnostics/flk03-audit.mjs` (hunt wave) + `npx eslint .planning/phases/177-evidence-re-seal-housekeeping/` (keep the new `.mjs` clean).
- **Phase gate:** zero-byte diff empty + archive clean + seeds assertion + all five records present and grep-able. **Do not run `npm test` as a phase gate** — the hunt's L1 cell already is the full suite, and a second full-suite run adds 10 minutes and no evidence.

### Wave 0 Gaps
- [ ] `177-PREDECLARATION.md` — must exist and be committed *before* any cell spawns (the ordering gate depends on it)
- [ ] `177-evidence/diagnostics/flk03-audit.mjs` — the validator (copy of 174's, ledger path re-pointed, lint-clean)
- [ ] `177-evidence/hunt.jsonl` — created empty/append-only by the driver
- [ ] `177-evidence/177-EVIDENCE-MANIFEST.jsonl` — `candidate-pin` row first (SHA + seam hashes), before the hunt
- [ ] `177-RESEAL-RECORD.md` — the predeclaration block committed before the wiki greps and the eslint run
- [ ] `177-SEED-RETIREMENT.md` — needed before `git rm` so no knowledge is lost if the plan aborts mid-way

## Security Domain

> `security_enforcement` is absent from `.planning/config.json` → enabled. This phase has **no product or network surface**; the security content is evidence integrity, which is exactly the repo's threat register for evidence phases (see 174-02's T-174-04..06).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No auth surface touched |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | no (new input paths) | The only "input" is `git rev-parse` output and ledger JSON parsed by a read-only validator; validate by shape (column-completeness + JSON.parse failure = FAILED) |
| V6 Cryptography | yes (hashing only) | sha256 via `sha256sum`/`node:crypto` for ledger joins — **never** hand-rolled; no encryption, no keys |
| V7 Error/Logging | yes | Raw logs may contain env/terminal output → keep them in `/tmp/opencode` (outside git), enter only sha256 + byte counts in durable rows (174 §4 / T-174-06) |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Post-hoc ledger fabrication / trimmed rows | Repudiation | Append-only intent-before-spawn + outcome-after-exit; validator rejects retry markers, dup slots, budget breaches, dropped columns |
| Writing into the sealed `.planning/milestones/` tree | Tampering | `GSD_QUALIFY_EVIDENCE_ROOT` scoped per F-3; `--allow-archive-write` never passed; before/after `git status` assertion |
| Secret/credential leakage into durable evidence | Information Disclosure | Raw artifacts outside the work tree; hash + byte-count only in records; no env dumps in rows |
| Back-dated predeclaration | Repudiation | Commit order + `authoredAt < first intent.wall` mechanical assertion |
| Manufacturing an unauthorized attempt (D89-01) | Repudiation | Record-only closure with explicit no-attempt statement; no `gh`, no dispatch, no `import-ci --recapture` |

## Sources

### Primary (HIGH confidence — read in-repo this session)
- `.planning/phases/177-evidence-re-seal-housekeeping/177-CONTEXT.md` — all locked decisions D-01..D-12
- `.planning/REQUIREMENTS.md` — REOPEN-01/02, SEAL-01/02/03 wording + Out of Scope
- `.planning/ROADMAP.md` — Phase 177/178 sections; `.planning/milestones/v3.27-ROADMAP.md:133` (owner decision string), Phase 172 block (timer shipped)
- `.planning/STATE.md:63` — carried FLK-03/D89-01 line; `.planning/config.json` — workflow flags
- `.planning/milestones/v3.27-phases/174-…/174-PREDECLARATION.md` — budget/admissibility/verdict enum
- `.planning/milestones/v3.27-phases/174-…/174-PREFLIGHT.md`, `174-02-PLAN.md`, `174-02-SUMMARY.md` — the operational recipe and timings
- `.planning/milestones/v3.27-phases/174-…/evidence/hunt-rerun.jsonl`, `174-EVIDENCE-MANIFEST.jsonl` — row shapes, counts, joins
- `.planning/milestones/v3.27-phases/174-…/diagnostics/flk03-audit.mjs` — validator keys and checks
- `.planning/milestones/v3.27-phases/174-…/174-FLK03-DISPOSITION.md`, `174-D89-01-DISPOSITION.md`
- `.planning/milestones/v3.27-phases/171-…/171-CONTEXT.md`, `171-01-SUMMARY.md` — the eslint/wiki re-seal patterns
- `.planning/milestones/v3.27-CLOSURE-RECORD.md:48-73` — the PROC-02/PROC-03 verdicts being re-sealed
- `.planning/milestones/v3.24-phases/167-…/167-DISPOSITION-LEDGER.md:15,34`; `…/165-…/diagnostics/manifest.json:209`; `…/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:28`
- `.planning/phases/176-v3-27-debt-closure/176-PREDICTION.md`, `176-SUITE-RECORD.md`, `176-05-PLAN.md` — prediction-before-run + zero-byte attestation pattern
- `.planning/seeds/*` (all 7), `.planning/PROJECT.md:12,34,60,62`
- `eslint.config.js`, `package.json`, `test/groups-config-api.test.mjs:195`, `test/group-mappings-api.test.mjs:417`, `src/core/wiki-site.js:76,197-206,336-346`, `src/wiki/search.js:181-193`, `test/wiki-i18n.test.mjs`, `test/wiki-phase-gate.test.mjs:35`, `test/wiki-search.test.mjs:248,274`, `test/wiki-site.test.mjs:315`, `e2e/wiki.spec.mjs`, `e2e/run-wiki.mjs:101`, `oidc.js:178,181`, `test/oidc-docs.test.mjs:233,239`

### Secondary (MEDIUM confidence)
- None needed — every claim above was resolved from the in-repo record chain.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero installs; all tool versions measured this session.
- Architecture (recipes): HIGH — copied from 174's executed artifacts, argv verbatim, cells re-verified present at HEAD.
- Pointer truth: HIGH for the values verified here (with two known drifts documented); MEDIUM for anything in `.planning/milestones/` deeper than one level that the planner has not opened.
- Pitfalls: HIGH for C1–C4 (measured), MEDIUM for C5 (a judgment call about scope).
- Owner-intent edges: MEDIUM — Q1/Q2/Q3 are decisions, not facts.

**Research date:** 2026-12-12
**Valid until:** ~2026-12-19 (short — this phase's own commits move HEAD and the archived-record line numbers; re-measure pointers at execution time rather than trusting this file's line numbers)
