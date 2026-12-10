# Phase 170: Integrated Qualification Gate Closure - Pattern Map

**Mapped:** 2026-12-10
**HEAD at mapping:** `c7b87ea5` (research measured at `fb699a40`; the two doc commits since touch only `.planning/`)
**Files analyzed:** 17 surfaces (6 non-planning byte edits, 5 instrument-generated evidence artifacts, 6 hand-written planning/record artifacts)
**Analogs found:** 15 / 17 (the two `.sha256` integrity manifests have no in-repo analog — they are one-line `sha256sum` outputs, not code)

**Tracked-source note:** every analog path below was verified with `git ls-files -- <path>` and is git-tracked repo source. This includes the archived 167 artifacts under `.planning/milestones/v3.24-phases/167-*` — they are **tracked and read-only by policy** (append-only evidence), not a gitignored mirror. Do not name or copy anything from `<root>/.gsd/capabilities/`.

**Phase shape (from RESEARCH.md):** *repair → freeze → measure → prove → record → release*. Every file below falls on exactly one side of the gate run. The planner MUST preserve that ordering: anything in Group A blocks the gate; anything in Group C is created **by** the gate; anything in Group D may not be touched until the gate row exists (non-`.planning` edits after the gate invalidate `candidateSha`).

## File Classification

| New/Modified File | Group | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|---|
| `test/pass-token.test.mjs` | A (pre-gate) | test (unit + source-scan structural pin) | transform (read source → regex assert) | same file `:40-53` (the MJ-01 pin) + `:55-74` (the brittler Case B) | exact |
| `test/webhook-routes.test.mjs` | A (pre-gate) | test (HTTP integration, real server + real SQLite) | request-response + DB side-effect read | same file `withDb(...)` writes at `:32-44` | exact |
| `package.json` | A (pre-gate) | config (manifest version) | transform | `test/release-identity.test.mjs:34-38` (the pin that constrains it) | exact |
| `package-lock.json` | A (pre-gate) | config (lockfile, both version fields) | transform | same pin `:39-48`; written by `npm version` (D-121-5) | exact |
| `CHANGELOG.md` | A (pre-gate) | docs (release record) | transform | `CHANGELOG.md:7-15` (the 3.25.x heading block) | exact |
| `test/release-identity.test.mjs` | A (pre-gate) | test (four-surface identity pin) | transform | same file `:33-55` | exact |
| `evidence/skip-allowance.txt` | A/B (pre-gate, read by gate) | config/data (allowance) | transform (copy + provenance header) | `.planning/milestones/v3.24-phases/167-…/evidence/skip-allowance.txt` | exact |
| `.planning/phases/169-…/169-REVIEW-DISPOSITION.md` | A (pre-gate if a fix ships) / D | planning artifact (disposition record) | transform | itself `:1-17` + `168-REVIEW-DISPOSITION.md:1-17,146-191` | exact |
| `evidence/gate-raw/<candidateSha>/*` | C (instrument) | evidence (raw captures) | file-I/O | `.planning/phases/168-…/evidence/gate-raw/20881f73…/` (8 files) | exact |
| `evidence/170-EVIDENCE-MANIFEST.jsonl` | C (instrument) | evidence (append-only JSONL row) | event-driven append | `.planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:4` (the gate row) | exact |
| `170-GATE.md` | C (instrument) | receipt (rendered markdown) | transform (row → markdown) | `.planning/milestones/v3.24-phases/167-…/167-GATE.md` ← `renderGateMd` `:535-577` | exact |
| `evidence/sealed-167-evidence.sha256` (pre) | C/D (prove step) | evidence (integrity manifest) | file-I/O (sorted `sha256sum` listing) | **none** — recipe in RESEARCH §Code Examples (1273 lines, `1bfb3fbc…`) | no analog |
| `evidence/sealed-167-evidence.post.sha256` (post) | D (after gate) | evidence (integrity manifest) | file-I/O | same as above — must be byte-identical to the pre listing | no analog |
| `170-DECISION-Q1.md` | D | planning artifact (re-freeze decision record) | transform | `.planning/milestones/v3.24-phases/167-…/167-DECISION-Q4.md` | exact |
| `.planning/REQUIREMENTS.md` | D | planning artifact (traceability) | transform | itself `:5, :26, :40-47` | exact |
| `.planning/ROADMAP.md` | D | planning artifact (phase status) | transform | itself `:12, :57-71, :78-82` | exact |
| `.planning/STATE.md` | D | planning artifact (state) | transform | itself `:1-20, :28-38, :54-71` | exact |
| `.planning/PROJECT.md` | D | planning artifact (shipped record) | transform | itself `:1-12` + the v3.24 close record shape | exact |

Group legend — **A** = non-planning or allowance bytes that must be committed **before** the candidate is pinned; **B** = allowance file (a *read* for the gate, but authored before it); **C** = created by the instrument during the gate run; **D** = may only be edited **after** the gate row exists (`git status --porcelain -- . ':!.planning'` must stay empty).

---

## Pattern Assignments

### A1. `test/pass-token.test.mjs` — format repair (+ optional WR-02 hardening) (test, transform)

**Analog:** the same file. The MJ-01 pin at `:40-53` is the *correct* form; Case B at `:55-74` is the *brittle* form.

**The exact format defect** (verified this session with `npx prettier <file> | diff -u <file> -`; one hunk, `@@ -54,9 +54,7 @@`, pure whitespace):
```js
// current (:57-59)
  const lines = src
    .split('\n')
    .filter(line => line.includes('passTokenOk(') && line.includes('WEBHOOK_TEST_TOKEN'));
// prettier (printWidth 160) wants (:57)
  const lines = src.split('\n').filter(line => line.includes('passTokenOk(') && line.includes('WEBHOOK_TEST_TOKEN'));
```

**Repair command (never a hand-edit — the tool decides):**
```bash
npx prettier --write test/pass-token.test.mjs test/webhook-routes.test.mjs
npm run format:check    # must exit 0 tree-wide — "All matched files use Prettier code style!"
```

**Optional WR-02 hardening** — only if the planner takes Open Question Q4. The specified replacement is verbatim in `.planning/phases/169-…/169-REVIEW.md:133-143`:
```js
// WR-02 fix (169-REVIEW.md:135-141) — mirrors the MJ-01 filter and matches the call shape
const lines = src
  .split('\n')
  .map((line, i) => [i + 1, line])
  .filter(([, line]) => !line.trim().startsWith('//') && !line.trim().startsWith('*'))
  .filter(([, line]) => /passTokenOk\(\s*req\.headers\[[^\]]+\]/.test(line) && line.includes('WEBHOOK_TEST_TOKEN'));
```
plus `server.js:${ln}` in every assertion message (the MJ-01 pin at `:50` already does this). This **tightens** a pin — never delete the `assert.equal(lines.length, 2, …)` at `:63-67`.

**Do NOT touch:** `isTimingSafeCompareSource` (`:94-99`) and the two MN-02 cases (`:101-117`) — they are load-bearing discriminating pins with fixtures.

---

### A2. `test/webhook-routes.test.mjs` — format repair only (test, request-response)

**Analog:** the same file's own `withDb` call sites.

**The exact format defect** (two hunks, `@@ -313,9 +313,7 @@` and `@@ -329,9 +327,7 @@`; both are `withDb(server.dbPath, db => …)` arrow bodies collapsed onto one line under printWidth 160):
```js
// current (:316-319)                         // prettier wants (:316) — 152 chars, fits
  const wrongRow = withDb(server.dbPath, db =>
    db.prepare("select next_attempt_at from webhook_deliveries where hook_id = 'wh-test-bad-token'").get(),
  );
  const wrongRow = withDb(server.dbPath, db => db.prepare("select next_attempt_at from webhook_deliveries where hook_id = 'wh-test-bad-token'").get());
```
Same collapse at `:330-333` for `absentRow` / `wh-test-no-token`.

**Semantics are untouched** — `withDb`'s contract (`:32-44`, `:22-38` helper style) and the `Math.abs(...) > 3_600_000` discriminator at `:331` / `:339` are unchanged. Verify with `node --test test/webhook-routes.test.mjs test/pass-token.test.mjs` → 23 tests / 23 pass (the count RESEARCH measured: 13 + 10).

---

### A3. `package.json` + `package-lock.json` + `CHANGELOG.md` + `test/release-identity.test.mjs` — one atomic four-surface bump (config/docs/test, transform)

**Analog / contract:** `test/release-identity.test.mjs:33-55`. This test *is* the pattern — it pins four surfaces with decision-cited messages, so a partial bump goes red.

```js
// test/release-identity.test.mjs:33-55 — the four assertions the bump must satisfy
  assert.equal(pkg.version, '3.25.10', 'package.json version must be 3.25.10 (REL-01, D-121-5): …');
  assert.equal(lock.version, pkg.version, 'package-lock.json root version must equal package.json version (REL-02, D-121-4): …');
  assert.equal(lock.packages[''].version, pkg.version, 'package-lock.json packages[""].version must be … (REL-02, D-121-5): …');
  assert.equal(firstHeading[1], pkg.version, 'CHANGELOG.md first heading version must equal package.json version (REL-03, D-121-4): …');
```

**Mechanics (D-121-5, the documented route; writes both lockfile fields — never hand-edit the lockfile):**
```bash
npm version 3.26.0 --no-git-tag-version     # package.json:3 + package-lock.json:3 + package-lock.json:9
node --test test/release-identity.test.mjs  # BEFORE the gate
```

**The two surfaces `npm version` cannot reach — both hand-edited:**

1. `CHANGELOG.md` first heading. Current shape (`:8`) plus the block it tops (`:10-15`):
```markdown
## [3.25.10] — 2026-12-10 — Phase 168: qualify-instrument review fixes (35 findings, two review waves, UAT 7/7)
```
Insert above it, matching the existing `## [x.y.z] — YYYY-MM-DD — <title>` convention:
```markdown
## [3.26.0] — 2026-12-10 — v3.26 Fix the Candidates: qualify-instrument review fixes, webhook timing-safe gate, broken-windows closure, integrated qualification re-freeze (phases 168–170)
```
The entry body follows the `3.25.4`/`3.24.5` precedent (`:16-19`): bullets that name what shipped and, where a prior bump was incomplete, say so explicitly. Note Phase 169's unversioned `server.js` product change (Open Question Q3). **Every relative link in this entry must resolve from the repo root** — `test/release-identity.test.mjs:77-94` sweeps *all* sections and will red on a `.planning/`-relative path.

2. `test/release-identity.test.mjs:36` literal **and** its decision-cited message at `:37`. The message is an append-only history — extend it, never shorten it:
```js
  assert.equal(
    pkg.version,
    '3.26.0',
    'package.json version must be 3.26.0 (REL-01, D-121-5): … v3.25.9 carries the Phase 167 qualification closure; v3.25.10 carries the Phase 168 review-fix waves; v3.26.0 closes the v3.26 Fix the Candidates milestone (phases 168–170)',
  );
```

**Also update the pin message if the version string appears in comments elsewhere** — `grep -rn "3\.25\.10" --include='*.mjs' --include='*.md' --include='*.json' . | grep -v node_modules | grep -v '\.planning/'` must return only the intended new 3.26.0 sites.

> `package-lock.json` is listed in `.prettierignore` — do not let a `prettier --write` of the tree surprise you; it is excluded by design.

---

### A4/B. `evidence/skip-allowance.txt` — copy forward with a provenance header (config/data, transform)

**Analog:** `.planning/milestones/v3.24-phases/167-…/evidence/skip-allowance.txt` (tracked, still reconciles `ok: true`, `+2 / -1`).

Shape to reproduce — a `#` comment block carrying provenance, then exactly three `[+-]<count> <text>` lines (the grammar `reconcileWithAllowance` enforces, `scripts/qualify/gate.mjs:323-356`):
```
# skip-allowance.txt — 170 gate run, copied forward from the archived 167 allowance
# Reference: …/160-…/evidence/skip-reference/skip-multiset-33.txt (sealed d5dc5eee…, byte-identical, never rewritten)
# Provenance: copied verbatim from .planning/milestones/v3.24-phases/167-…/evidence/skip-allowance.txt
#             (the archived file still reconciles ok:true, added 2 / removed 1 — unchanged by 168/169)
# Nature: a SUBSTITUTION, not an addition …
-1 pg matrix: restore_runs + restore_lock exist on pg; …
+1 pg matrix (163-05 CR-01): …
+1 pg matrix (163-05 WR-03/CR-01): …
```

**Copy the three delta lines byte-for-byte.** Any reword is an unforced risk: the allowance is an arithmetic claim whose `+`/`-` sums must equal the observed diff, and the observed multiset digest is *identical* to the 167 gate row (`7b68e6aa…`) — the file already fits.

`--allowance` is a **read**; the archive guard only inspects `rawDir`/`manifestPath`/`gateMdPath` (`scripts/qualify/gate.mjs:642-647`). Referencing the archived path directly would also be legal — copying forward with a header is preferred so the phase dir is self-describing.

---

### B2/D. `.planning/phases/169-…/169-REVIEW-DISPOSITION.md` — dispose the 8 open findings (planning artifact, transform)

**Analog:** itself, plus the fully-populated `168-REVIEW-DISPOSITION.md` (frontmatter findings array + `open:`/`total:` counters + one table row per finding).

Current state (the file is a bare 8-row table, all `open`):
```markdown
| ID | Severity | Disposition | Reason |
|----|----------|-------------|--------|
| WR-01 | warning | open | — |
```

Target shape — `168-REVIEW-DISPOSITION.md:1-17` frontmatter (abridged) and `:146-191` table:
```yaml
---
phase: 168
review: 168-REVIEW.md
titles: json
findings:
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "…"
open: 0
total: 35
recorded: 2026-12-10T12:09:44.020Z
---
```
```markdown
| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-02 | warning | fixed | fix commit <sha> (170-01 …) |
| WR-01 | warning | waived | comment/record-only correction; no code change (RESEARCH Q4) |
```

Disposition vocabulary is pinned at `168-REVIEW-DISPOSITION.md:191`: `open` · `fixed` · `skipped` · `deferred`. RESEARCH Q4 recommends `fixed` for WR-02 (if taken in Group A) and `waived` reasons for the rest. **If WR-02 is fixed, this file is a Group-A edit** (it must land before the gate because it cites the fix commit's SHA).

---

### C1. `evidence/gate-raw/<candidateSha>/{lint,formatCheck,build,test}-{stdout,stderr}.txt` — generated, never hand-written (evidence, file-I/O)

**Analog:** `.planning/phases/168-…/evidence/gate-raw/20881f734c…/` — 8 files, exactly the `<name>-{stdout,stderr}.txt` set produced by `runGateCommands` (`scripts/qualify/gate.mjs:443-470`: `fs.mkdirSync(rawDir, {recursive:true})`, then per command `writeFileSync(stdoutPath)`, `writeFileSync(stderrPath)`).

**Do not** create these by hand or with a redirection. Pass `--out` and let the instrument write them; the row's `rawDigests` (8 sha256 values) must match the bytes, and a hand-written file has no digest.

---

### C2. `evidence/170-EVIDENCE-MANIFEST.jsonl` — the row the phase is judged on (evidence, append)

**Analog:** the sealed gate row, `.planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:4` (tracked, read-only). Its key set is what `buildGateRow` still emits today (`scripts/qualify/gate.mjs:506-531`):

```json
{"kind":"gate","engine":"sqlite","version":"node v24.21.0 / sqlite 3.53.4","machine":"local","cohort":"ordinary-gate",
 "candidateSha":"…40-hex…","tests":3528,"pass":3494,"fail":0,"skip":34,"exitCode":0,"allGreen":true,
 "commandExitCodes":{…},"d06Attestation":"EMPTY","hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0","test":"exit 0"},
 "skipMultisetDigest":"7b68e6aa…","allowance":{"file":"…","added":2,"removed":1},"refrozen":{"tests":3528,"pass":3494,"skip":34},
 "rawDigests":{"lint.stdout":"…","lint.stderr":"e3b0c442…",…}}
```

Expected at Phase 170: `refrozen {tests:3576, pass:3542, skip:34}`, digest `7b68e6aa…` (unchanged), `added:2 removed:1`, `allGreen:true`, `d06Attestation:"EMPTY"`.

**Write mechanics:** explicit `--manifest`. The instrument's default filename is `167-EVIDENCE-MANIFEST.jsonl` and its default write root is the **168** phase dir (`scripts/qualify/gate.mjs:106-112`) — a default-shaped run silently appends to the wrong phase with the wrong filename.

**Judge snippet** (verbatim from RESEARCH §Code Examples — asserts exit 0, `allGreen`, D-06 EMPTY, `candidateSha === HEAD`, and presence of `skipMultisetDigest`/`allowance`/`refrozen`/`rawDigests`).

---

### C3. `170-GATE.md` — the rendered receipt (receipt, transform)

**Analog:** the template is code — `renderGateMd` (`scripts/qualify/gate.mjs:535-577`) — and the rendered output precedent is `.planning/milestones/v3.24-phases/167-…/167-GATE.md` (attempt table · suite footer · skip reconciliation · hygiene table · D-06 EMPTY · re-frozen baseline).

**Known staleness to note, not fix:** the receipt title is hardcoded `# 167-GATE — ordinary-gate attempt receipt`, and the skip-reference line prints the pre-archive path `.planning/phases/160-…/…`. RESEARCH §Anti-Patterns says leave both: editing them costs a non-planning byte, forces an instrument-suite re-run, and buys nothing. Record the staleness in `170-01-SUMMARY.md` / `170-VERIFICATION.md` instead.

---

### C4. `evidence/sealed-167-evidence.sha256` + `.post.sha256` — the SC4 witness (evidence, file-I/O — no analog)

No file in the repo has this shape; it is a generated listing, not code. Use the verified recipe (RESEARCH §Code Examples §"Prove the sealed evidence tree unchanged"):

```bash
E=.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence
find "$E" -type f | LC_ALL=C sort | while read -r f; do
  printf '%s  %s\n' "$(sha256sum "$f" | cut -d' ' -f1)" "$f"
done > .planning/phases/170-…/evidence/sealed-167-evidence.sha256
sha256sum .planning/phases/170-…/evidence/sealed-167-evidence.sha256   # aggregate
git status --porcelain .planning/milestones/                            # must be empty
```
Pre-state to match: **1273 lines**, aggregate `1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`. The post file is the same command re-run after the gate; `cmp` the two files (byte-identical) rather than comparing aggregates alone — that catches a file *added* as well as one changed.

---

### D1. `170-DECISION-Q1.md` — the re-freeze record the verifier reads (planning artifact, transform)

**Analog:** `.planning/milestones/v3.24-phases/167-…/167-DECISION-Q4.md` (tracked). Its skeleton, which maps one-for-one onto this decision:

```
# <phase> — Owner Decision Q<n>: <the decision in one line>
**Date:** … **Plan:** … **Decision required by:** <why it cannot be left to the executor>
## Question
## Measured state at decision time          ← tables + exact measured values, never prose claims
## Options presented                        ← | Option | Route | Effect | table, A/B/C
Decision: <letter> — <the ruling in full, one paragraph>
## Rationale                                ← bullets, each a reason the option wins
```

For Phase 170 the measured content is fixed by RESEARCH: candidate SHA; the observed quadruple `3576/3542/0/34`; the +48 six-file delta table; skip digest `7b68e6aa…` identical to the 167 row with `ok:true`, `+2/-1`; "holding 3528 is impossible, the re-freeze route is the live one"; the honest SC3 restatement (**84** cases in `test/qualify-gate-tools.test.mjs`, **145** across the five qualify suites, `122` = the five-suite total at `v3.25.9`).

---

### D2. `.planning/REQUIREMENTS.md` — flip QUAL-01 and correct the stale "122 cases" text (planning artifact, transform)

**Analog:** itself. Three distinct edits, all `.planning` (post-gate-safe):

1. House standard, line 5 — the "122 cases" clause. Research Q2's recommended restatement: *"the qualify-instrument regression suite — 84 cases in `test/qualify-gate-tools.test.mjs` (145 across the five qualify suites) — passes, including the 10 `REVIEW-01..06` cases and 13 `FIX-168` cases"*. Record the `122`/derivation in the SUMMARY so the correction is auditable.
2. Requirement line 26 — `- [ ] **QUAL-01**` → `- [x] **QUAL-01**`, with the baseline clause updated to the honestly re-frozen figures (the "held at 3528/3494 or re-frozen" wording is already satisfied by the re-freeze; make the observed figures appear).
3. Traceability table (`:40-47`) — `REVIEW-01..06 | Phase 168 | Pending` → `Complete`; `QUAL-01 | Phase 170 | Pending` → `Complete`.

```markdown
| Requirement | Phase | Status |
|-------------|-------|--------|
| REVIEW-01..06 | Phase 168 | Complete |
| HARD-01 | Phase 169 | Complete |
| WINDOWS-01 | Phase 169 | Complete |
| QUAL-01 | Phase 170 | Complete |
```

---

### D3. `.planning/ROADMAP.md` — close the phase (planning artifact, transform)

**Analog:** itself — the two already-closed phases directly above show the exact three places to touch.

1. `:12` phase checkbox: `- [ ] **Phase 170: …` → `- [x] … (completed 2026-12-10)`
2. `:57-71` phase detail block: `**Plans**: TBD` → `**Plans**: N/N plans complete`, and replace the `- [ ] 170-01: TBD` stub with one terse line per plan (the `168`/`169` blocks at `:28-39` / `:51-55` are the shape). Success-criterion 3's "122 cases" gets the same honest restatement as REQUIREMENTS.
3. `:78-82` progress table row: `| 170. … | 0/? | Not started | - |` → `| N/N | Complete | 2026-12-10 |`

---

### D4. `.planning/STATE.md` — milestone-close state (planning artifact, transform)

**Analog:** itself. Fields that must move together:

- frontmatter `:1-20`: `status: planning` → `complete`, `stopped_at`, `last_updated`, `last_activity_desc`, `progress.completed_phases: 2 → 3`, `progress.total_plans`/`completed_plans`, `progress.percent: 67 → 100`, `state_head`
- `Current Position` `:28-38`: Plan / Status / Last activity / progress bar
- `Performance Metrics` by-phase table: `| 170 | 0 | — | — |` → the real plan count
- `Decisions`: add the re-freeze entry (`observed 3576/3542/0/34, skip digest unchanged, D-05 re-freeze — see 170-DECISION-Q1.md`) — this bullet is the one the next milestone's planner will read
- `Session Continuity`: `Last session` / `Stopped at` / `Resume file`

---

### D5. `.planning/PROJECT.md` — the shipped record (planning artifact, transform)

**Analog:** itself — the `v3.24` paragraph at `:7` is the exact template (one dense paragraph: what shipped, the requirement count, the gate figures, the tags, what was carried).

```markdown
*Last updated: 2026-12-10 — v3.26 Fix the Candidates completed and archived (…)`   ← :3
## Current State
**v3.26 Fix the Candidates shipped 2026-12-10** (3 phases, 168–170, N plans; …). … integrated qualification at candidate `<sha>`:
observed gate **3576 tests / 3542 pass / 0 fail / 34 skipped, exit 0** (skip multiset digest `7b68e6aa…` unchanged, named allowance still reconciles +2/−1 — re-frozen per D-05),
lint/format/build exit 0, D-06 attestation EMPTY, sealed 167 evidence unchanged (1273 files, `1bfb3fbc…`). Release tag v3.26.0 published to ghcr.io. Carried: … [v3.24 shipped 2026-12-07: …]
```
Also rewrite `## Next Milestone Goals`: the four standing v3.24 candidates this milestone consumed (IN-02..07, webhook inline compare, broken-windows ledger, QUAL-01) come off the list; the seeded items stay dormant with their unchanged trigger wording.

> Archive/move of the milestone and the `MILESTONES.md` entry remain the dedicated `/gsd-complete-milestone` step (RESEARCH Q5). Do not hand-edit `MILESTONES.md` here.

---

## Shared Patterns

### The instrument is the oracle — three seams, zero re-implementation

**Source:** `scripts/qualify/gate.mjs` exports — `extractSkipNames` `:251`, `multisetDigest` `:268`, `reconcileWithAllowance` `:323`, `d06AttestationFor` `:362`, `gateExitCode` `:423`, `gateAllGreen` `:428`, `runGateCommands` `:443`, `buildGateRow` `:506`, `renderGateMd` `:535`.
**Apply to:** every gate/allowance/integrity claim in the phase. Never hand-roll `&&` chains, `grep|sed|sort` pipelines, or set-diffs. For a *cheap* multiset check without a 10-minute run, import the three exports (RESEARCH §Code Examples) — that is a legitimate use of the same bytes, not a re-implementation.

```js
import { extractSkipNames, multisetDigest, reconcileWithAllowance } from './scripts/qualify/gate.mjs';
// measured today: 34 names, 7b68e6aa…, reconcile ok:true, added 2, removed 1
```

### Explicit write targets, always

**Source:** `scripts/qualify/gate.mjs:106-112` (`WRITE_ROOT` default = 168 phase dir; `MANIFEST_OUT` default = `167-EVIDENCE-MANIFEST.jsonl`) and `:636-647` (resolve-then-refuse, before the first child spawns).
**Apply to:** the single gate invocation. Always pass all four: `--allowance --candidate --out --manifest --receipt`. Never `GSD_QUALIFY_EVIDENCE_ROOT`. Never `--allow-archive-write`.

```bash
P=.planning/phases/170-integrated-qualification-gate-closure
node scripts/qualify/gate.mjs --run \
  --allowance "$P/evidence/skip-allowance.txt" \
  --candidate "$(git rev-parse HEAD)" \
  --out      "$P/evidence/gate-raw/$(git rev-parse HEAD)" \
  --manifest "$P/evidence/170-EVIDENCE-MANIFEST.jsonl" \
  --receipt  "$P/170-GATE.md"
```

### Candidate identity + drift proof (git, not a new script)

**Source:** `git rev-parse HEAD` (40-hex, the regex at `:629-633` is `/^[0-9a-f]{40}$/`) and `git diff --exit-code <sha> HEAD -- . ':!.planning'`.
**Apply to:** every commit after the gate. `seal-candidate.mjs` is **not** reusable — its `PINNED_INPUTS` names a path that no longer exists (`scripts/qualify/seal-candidate.mjs:56-65`), so a seal today records `{missing:true}`.

```bash
git status --porcelain -- . ':!.planning'   # MUST be empty before the run and before every post-gate commit
CANDIDATE=$(git rev-parse HEAD); test "${#CANDIDATE}" -eq 40 && echo "candidate=$CANDIDATE"
```

### Honest re-freeze, never a stretch

**Source:** the 167 precedent — `167-DECISION-Q4.md` (decision) + the re-frozen clause inside `167-GATE.md` ("Re-frozen baseline (167-10 judges this row): tests … / pass … / skip …") + the house standard at `REQUIREMENTS.md:5`.
**Apply to:** `170-DECISION-Q1.md`, the SUMMARY, and the REQUIREMENTS restatement. Quote the observed footer verbatim; place the explanation *beside* it (the +48 per-file table, the unchanged digest). Never assert the stale `3528/3494` as a criterion to hold — it is a criterion to compare against.

### Append-only evidence discipline

**Source:** the sealed 167 manifest's own row notes (`…rows are never rewritten or deleted`) + `insideArchive` `:113-116` + the refusal at `:642-647`.
**Apply to:** every `evidence/` file. A red row is never retracted by editing — a re-run appends a new row keyed to a new candidate. The 1,273-file digest comparison is the backstop for every write path in the phase.

### Release identity four-surface bump

**Source:** `test/release-identity.test.mjs:33-55` (four assertions) + `:77-94` (link sweep) + `CHANGELOG.md:8`.
**Apply to:** the Group-A release tasks and the final tag. Tag mechanics are `AGENTS.md` AC-1..AC-5: `git tag -a v3.26.0 -m … <sha> && git push origin v3.26.0`, then `gh run list --repo jmaillot/Projects-Studio --limit 1` for the `docker-publish` job.

---

## No Analog Found

| File | Role | Data Flow | Reason / what to use instead |
|---|---|---|---|
| `evidence/sealed-167-evidence.sha256` (pre) | evidence | file-I/O | No integrity manifest exists anywhere in the repo. Use the RESEARCH recipe verbatim; the pre-state (`1273` lines, `1bfb3fbc…`) is the acceptance value. |
| `evidence/sealed-167-evidence.post.sha256` (post) | evidence | file-I/O | Same; additionally assert `cmp` equality with the pre file, not just aggregate equality. |

---

## Verification Commands (per task / per wave)

```bash
# Group A — format repair is complete and tree-wide (Pitfall 6: a scoped check is not the gate)
npm run format:check                       # exit 0, "All matched files use Prettier code style!"

# Group A — release identity before the gate
node --test test/release-identity.test.mjs
grep -rn "3\.25\.10" package.json package-lock.json CHANGELOG.md test/release-identity.test.mjs

# Group A — the two repaired suites still pass
node --test test/pass-token.test.mjs test/webhook-routes.test.mjs      # 23 tests / 23 pass

# Wave merge — the three fast gates (~27 s)
npm run lint && npm run format:check && npm run build

# Pre-gate — the qualify suite the SC3 claim rests on
node --test test/qualify-gate-tools.test.mjs                           # 84 tests / 84 pass
grep -c "^test('REVIEW-0" test/qualify-gate-tools.test.mjs             # 9 (+1 double-quoted) = 10
grep -c "^test('FIX-168" test/qualify-gate-tools.test.mjs              # 13

# Pin the candidate
git status --porcelain -- . ':!.planning'                              # empty

# The gate (~10 min, once, on the final candidate)
node scripts/qualify/gate.mjs --run --allowance … --candidate … --out … --manifest … --receipt …
# exit 0 = green row recorded; 1 = honest refusal/red; 2 = usage

# Judge the row (RESEARCH §Code Examples snippet) — must print GATE_ROW_OK 3576 3542 0 34 7b68e6aa
node -e '…' "$(git rev-parse HEAD)"

# SC4 — sealed evidence untouched
sha256sum .planning/phases/170-…/evidence/sealed-167-evidence.sha256   # 1bfb3fbc…
git status --porcelain .planning/milestones/                           # empty

# Release
git tag -a v3.26.0 -m "…" <shipped-sha> && git push origin v3.26.0
gh run list --repo jmaillot/Projects-Studio --limit 1                  # docker-publish must succeed
```

## Metadata

**Analog search scope:** repo root (`scripts/qualify/`, `test/`), `.planning/` (phases 168/169/170, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, `PROJECT.md`, `MILESTONES.md`), and the tracked archive `.planning/milestones/v3.24-phases/167-*` (evidence manifest, `167-GATE.md`, `167-DECISION-Q4.md`, `skip-allowance.txt`).
**Files read:** 19 (all git-tracked; every named analog verified with `git ls-files --`).
**Measurements re-taken at mapping time:** `npx prettier <file> | diff -u` on both Group-A test files — exactly 3 whitespace hunks, zero semantic change; `git ls-files` tracked-status for all 8 principal analogs.
**Pattern extraction date:** 2026-12-10.
**Re-verify trigger:** if HEAD moves past `c7b87ea5` before execution, re-run `npm run format:check` and re-measure `git rev-parse HEAD` — the format red is a tree-state claim and the candidate SHA is the row's identity.