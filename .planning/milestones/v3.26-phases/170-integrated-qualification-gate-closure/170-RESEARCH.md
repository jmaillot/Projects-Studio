# Phase 170: Integrated Qualification Gate Closure - Research

**Researched:** 2026-12-10
**Domain:** Qualification evidence closure — ordinary-gate measurement, skip-multiset reconciliation, sealed-evidence integrity, release identity
**Confidence:** HIGH (every load-bearing number below was measured on this machine at HEAD `fb699a40` during this session)

## Summary

Phase 170 is a **measurement-and-record** phase, not a build phase — but it is not a
"just run the gate" phase either. Three facts change the shape of the plan:

1. **The ordinary gate is currently RED on `format:check`.** `npm run format:check` exits
   `1` at HEAD with exactly two offending files, both landed by Phase 169
   (`test/pass-token.test.mjs`, `test/webhook-routes.test.mjs`). Prettier's own diff is
   three pure whitespace collapses (printWidth 160). Success-criterion 2 ("lint, format and
   build all exit 0 on the same candidate") is therefore **unmet today** and cannot be met
   without a non-planning byte edit *before* the gate runs.
2. **The frozen 3528 baseline cannot be "held" — it must be honestly re-frozen at
   3576/3542/0/34.** The +48 delta is fully accounted for by six test files (+29
   `qualify-gate-tools`, +6 `qualify-runner`, +5 `qualify-audit`, +6 `qualify-contrast`,
   +1 `webhook-routes`, +1 `pass-token`; the seven deltas sum to exactly 48, matching both
   `tests` and `pass`). Critically, the **skip multiset is byte-identical to the frozen
   one**: 34 names, digest `7b68e6aa…`, the same digest the 167 gate row recorded, and the
   archived 167 allowance still reconciles (`+2 / -1`) with `ok: true`. No new allowance
   wording and no owner amendment is required.
3. **"122 cases" is stale wording, and the honest figure must be stated instead.**
   `test/qualify-gate-tools.test.mjs` alone is **84** tests (84/84 pass, 4.2 s). The figure
   `122` is the sum of top-level cases across the *five* qualify suites at tag `v3.25.9`
   (145 at HEAD). Asserting "122 cases" next to that single filename would be a false
   statement of fact — exactly the class of dishonesty this milestone exists to remove.

**Primary recommendation:** Order the phase as *repair → freeze → measure → prove → record →
release*: (a) land the format repair (and, if taken, the 169 WR-02 test-robustness fix) plus
the release-identity bump as ordinary non-planning commits; (b) pin the candidate at that
HEAD with a clean `git status --porcelain -- . ':!.planning'`; (c) run
`scripts/qualify/gate.mjs --run` with explicit `--out/--manifest/--receipt` into
`.planning/phases/170-…/evidence/` and the 167 allowance copied forward; (d) prove the
sealed 167 evidence tree unchanged by digest (1,273 files, aggregate `1bfb3fbc…`); (e) record
the re-freeze and the SC3 case-map; (f) tag `v3.26.0` and confirm the Docker publish.

## User Constraints (from CONTEXT.md)

**No `170-CONTEXT.md` exists.** Phase 170 was created directly by the roadmap; there are no
phase-level locked decisions, no discretion block and no deferred-ideas list. The binding
constraints are therefore the milestone-level locked decisions carried in `STATE.md` and
`REQUIREMENTS.md`, reproduced verbatim below.

### Locked Decisions (milestone-level, verbatim from `.planning/STATE.md`)

- "Milestone baseline carried from v3.24 (D-05 re-freeze): ordinary gate **3528 tests / 3494 pass / 0 fail / 34 skipped, exit 0** (skip multiset with named allowance)"
- "QUAL-01 is integrated gate closure — it lives as Phase 170, not spread across fix phases"
- "Phases 168 and 169 are independent (disjoint surfaces: scripts/qualify vs server.js + ledger) and may execute in parallel"
- Blockers/Concerns, verbatim: "Sealed v3.24 evidence under `.planning/milestones/v3.24-phases/167-*/evidence/` is append-only — any product/instrument byte change is fine, evidence bytes are not" / "Broken-windows ledger (`.planning/WINDOWS.md`, 19 open rows: 1–15, 17–20): edit the fenced JSON first, then regenerate the table — the CLI writer refuses when table/JSON drift exists" / "Every REVIEW-01..06 fix must add a named case in `test/qualify-gate-tools.test.mjs` (122 cases, must stay green)" / "House standard: no retry masking, no assertion weakening, no sleep-based waits"

### House Standard (verbatim, `.planning/REQUIREMENTS.md:5`)

> "fix at the identified cause with a small regression test proving it; no retry masking; no assertion weakening; the ordinary gate stays clean on the integrated candidate (baseline **3528 tests / 3494 pass / 0 fail / 34 skipped**, exit 0, skip multiset with the named allowance — re-frozen at QUAL-01, D-05). The phase-167 seal is historical: product and instrument bytes may change freely, but sealed evidence under `.planning/milestones/v3.24-phases/167-*/evidence/` remains append-only and untouched. The qualify-instrument regression suite (122 cases, `test/qualify-gate-tools.test.mjs`) must stay green."

### Out of Scope (verbatim, `.planning/REQUIREMENTS.md` "Out of Scope")

- "Any change to sealed v3.24 evidence bytes (append-only history)"
- "New product features"
- "Retry masking, assertion weakening, or sleep-based waits under any circumstance"
- "Re-opening the FLK-03/D89-01 bounded negatives without fresh owner input"

### Deferred Ideas (OUT OF SCOPE)

- "SEED-261203-7kp start/stop timer — trigger NOT met (needs logged-usage evidence); stays dormant"
- "FLK-03 / D89-01 — terminal-honest negatives carried from v3.24; reopen only via fresh owner decision or a new same-signature red"

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Executing the four gate commands (lint/format/build/test) | Instrument (`scripts/qualify/gate.mjs`) | — | The instrument already owns bounded spawns, raw capture, digests and the verdict — never re-implement with a shell one-liner |
| Deciding green/red | Instrument (`gateAllGreen`/`gateExitCode`) | — | Timeout-authoritative verdict logic is already pinned by REVIEW-04 cases; a hand-rolled `&&` chain would bypass the SIGKILL bound semantics |
| Skip-multiset reconciliation | Instrument (`reconcileWithAllowance`) | Sealed reference file | Only the instrument reproduces the sealed `grep|sed|sort` transformation byte-for-byte |
| Candidate identity | Git (`rev-parse HEAD` + clean non-planning status) | Evidence row `candidateSha` | Identity must be a 40-hex commit SHA the gate accepts, and drift must be provable with `git diff --exit-code` |
| Evidence persistence | Phase dir (`.planning/phases/170-…/evidence/`) | — | Writes must never land in `.planning/milestones/` (the instrument refuses by default) |
| Sealed-evidence integrity proof | Digest manifest over `.planning/milestones/v3.24-phases/167-*/evidence/` | `git status` | SC4 is a byte statement; only a digest comparison states it |
| Release identity | `package.json` + `package-lock.json` + `CHANGELOG.md` + `test/release-identity.test.mjs` | Git tag | Four surfaces are pinned by a test; a partial bump reddens the suite |
| Milestone-close record | `.planning/REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, `PROJECT.md` | — | The traceability flips and shipped-state prose are the milestone's account of itself |

## Project Constraints (from AGENTS.md)

`./AGENTS.md` exists (the project-root one) and carries a hard release rule. Directives the
planner must honor verbatim:

| # | Directive (verbatim from `./AGENTS.md`) | Impact on Phase 170 |
|---|------------------------------------------|---------------------|
| AC-1 | "**One or more commits pushed to `main` → one new tag before the session ends.**" | Phase 170 cannot end at the verification commit; a `v*` tag must be created and pushed in the same session |
| AC-2 | "Determine the next version from the latest existing tag: `git tag --list 'v*' --sort=-v:refname \| head -1`" and "New feature / update (new phases, new functionality, breaking change): bump the minor level" | Latest tag is `v3.25.10`; closing a three-phase milestone is a *new phases* event → minor bump `v3.26` / `3.26.0` |
| AC-3 | "Keep `package.json` `version` in sync with the new tag (patch or minor bump, matching the tag) — include it in the same change or a follow-up commit before tagging." | The bump must also satisfy `test/release-identity.test.mjs`'s four-surface pin (see Pitfall 2) |
| AC-4 | "Confirm the publish ran: `gh run list --repo jmaillot/Projects-Studio --limit 1` — the `docker-publish` job must succeed." | `gh` is installed and authenticated as `jmaillot` with `repo` scope (verified this session); the remote is `git@github.com:jmaillot/Projects-Studio.git` |
| AC-5 | "Never reuse or move an existing tag. If the intended tag already exists, go to the next free number." | `v3.26.0` does not exist today (highest is `v3.25.10`) |

Global `~/.config/opencode/AGENTS.md` adds two applicable rules: "Avant d'inventer une API,
une signature, un chemin ou une valeur de config → la vérifier" (every value used below was
read or measured, none invented) and "jamais de devinette présentée comme un fait".

<phase_requirements>
## Phase Requirements

| ID | Description (verbatim from `.planning/REQUIREMENTS.md:26`) | Research Support |
|----|------------------------------------------------------------|------------------|
| QUAL-01 | "The ordinary gate is clean on the final integrated candidate — baseline held at **3528/3494/0/34, exit 0** (or honestly re-frozen at new observed figures with the skip multiset explained), lint/format/build green, and the qualify-instrument regression suite (122 cases) passes with new cases for each REVIEW-01..06 fix" | Holding 3528 is impossible (+48 legitimate cases); the re-freeze route is the live one. Observed today: **3576/3542/0/34, exit 0**. Skip multiset digest `7b68e6aa…` is *identical* to the frozen gate row, so "explained" = "unchanged, digest-equal, allowance still reconciles". Format is red today and must be repaired first (below). The REVIEW-01..06 cases already exist and pass: 10 `REVIEW-0x`-named cases + 13 `FIX-168` cases in the 84-case suite |

**Also verified inside QUAL-01's evidence (no separate requirement IDs):** REVIEW-01..06
(Phase 168) and HARD-01 (Phase 169) both surface in the same gate run — the suite that
carries their cases is part of `npm test`, and `server.js` is part of the measured tree.

</phase_requirements>

## Measured State at HEAD (this session)

Everything in this section is a measurement taken on 2026-12-10 in this working tree, not a
reading of a prior artifact.

**Candidate under test:** `fb699a407eb498f5b48cf00a489d4d8e10f23249` on branch `main`,
`git status --porcelain` empty, message `docs(phase-169): complete phase execution`.

| Gate command | Exit | Evidence |
|---|---|---|
| `npm run lint` (`eslint .`) | **0** | no output |
| `npm run format:check` (`prettier --check .`) | **1** | `[warn] test/pass-token.test.mjs`, `[warn] test/webhook-routes.test.mjs`, "Code style issues found in 2 files." |
| `npm run build` (`vite build`) | **0** | `✓ built in 354ms` (with a pre-existing `[INEFFECTIVE_DYNAMIC_IMPORT]` warning for `src/core/download.js`) |
| `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) | **0** | `ℹ tests 3576` / `ℹ suites 18` / `ℹ pass 3542` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 34` / `ℹ todo 0` / `duration_ms 562261` |

Zero `✖` failure marks in the whole run, so the gate's D-06 attestation would be `EMPTY`.

**Skip multiset (computed with the instrument's own exported functions, not a re-implementation):**

```
observed skip names: 34
observed digest: 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e
reference names: 33
reference digest: d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7
reconcile ok: true added: 2 removed: 1
```

`7b68e6aa…` is *exactly* the `skipMultisetDigest` the sealed 167 gate row recorded
(`[VERIFIED: .planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:4]`
— the row reads `"tests":3528,"pass":3494,"fail":0,"skip":34 … "skipMultisetDigest":"7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e"`).
The 34-name set did not move across Phases 168 and 169.

**Delta accounting, frozen candidate `c41da990` → HEAD `fb699a40`** (top-level `test(`
occurrences per file; the seven deltas sum to exactly the +48 observed in both `tests` and
`pass`, which is what makes this an accounting rather than an assertion):

| File | Frozen | HEAD | Δ |
|---|---|---|---|
| `test/qualify-gate-tools.test.mjs` | 55 | 84 | +29 |
| `test/qualify-runner.test.mjs` | 16 | 22 | +6 |
| `test/qualify-contrast.test.mjs` | 6 | 12 | +6 |
| `test/qualify-audit.test.mjs` | 9 | 14 | +5 |
| `test/webhook-routes.test.mjs` | 12 | 13 | +1 |
| `test/pass-token.test.mjs` | 9 | 10 | +1 |
| `test/release-identity.test.mjs` | 2 | 2 | 0 |
| **Total** | | | **+48** |

Attribution: the last two are Phase 169's `HARD-01` cases; the four qualify suites carry the
post-gate 167 commits (`20881f73`, `42de19ce`) plus Phase 168's `REVIEW-01..06` and
`FIX-168` sections.

**Suite composition of `test/qualify-gate-tools.test.mjs` at HEAD:** 84 top-level cases,
`node --test test/qualify-gate-tools.test.mjs` → `pass 84 / fail 0 / skipped 0`,
`duration_ms 4241`. Contains **10** `REVIEW-0x:`-named cases (REVIEW-01 ×1, 02 ×1, 03 ×2,
04 ×4, 05 ×1, 06 ×1) and **13** `FIX-168 …` cases.

**The "122 cases" figure explained:**

| Reference point | Sum of top-level cases across the five `test/qualify-*.test.mjs` | `test/qualify-gate-tools.test.mjs` alone |
|---|---|---|
| Tag `v3.25.8` | 115 | — |
| Tag `v3.25.9` (v3.24 close) | **122** | 55 |
| Tag `v3.25.10` | 145 | 84 |
| HEAD `fb699a40` | 145 | 84 |

`122` therefore names the *qualify family* at v3.24 close, not the single gate-tools file.
Restate SC3 honestly (see Open Question Q2).

**Sealed 167 evidence integrity (pre-state for SC4):**

- Files under `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/`: **1273**
- Aggregate digest over `sha256sum` of the byte-sorted `"<sha256>  <path>"` listing: **`1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18`**
- `git status --porcelain .planning/milestones/` → empty (tracked bytes clean)
- Sealed skip reference: `.planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`, digest `d5dc5eee…` (33 lines, unchanged)

## Standard Stack

No new dependencies. Node built-ins + the repo's own instruments. The Package Legitimacy Gate
is not applicable (zero installs in this phase); if a plan ever proposes one, it must run the
gate first.

### Core

| Tool | Version (verified) | Purpose | Why standard here |
|---|---|---|---|
| `scripts/qualify/gate.mjs` | in-repo instrument | Runs the four fixed commands, reconciles the skip multiset, writes the gate row + receipt | Already implements bounded SIGKILL spawns, raw digests, timeout-authoritative verdicts (`gateExitCode`), the sealed extraction and the archive write guard. `[VERIFIED: scripts/qualify/gate.mjs:125-130,139,423-432,639-648]` |
| `node --test` (Node's test runner) | node v24.21.0, npm 11.19.0 | The ordinary gate's test command | `"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs"` `[VERIFIED: package.json:21]` |
| `git` | 2.53.0 | Candidate identity + drift proof | `git rev-parse HEAD`, `git diff --exit-code <sha> HEAD -- . ':!.planning'` |
| `gsd-tools` CLI | `~/.config/opencode/gsd-core/bin/gsd-tools.cjs` | Ledger oracle (`windows status` reports `open_count: 0`) | Already the milestone's oracle for WINDOWS-01 `[VERIFIED: ran `windows status` → `"open_count": 0`]` |
| `gh` | installed, authed as `jmaillot` (`repo` scope) | Confirm `docker-publish` after the tag | Required by AC-4 |

### Supporting

| Tool | Purpose | When to use |
|---|---|---|
| `prettier` (project devDependency) | The exact format gate + the repair command | `npx prettier --write test/pass-token.test.mjs test/webhook-routes.test.mjs` |
| `eslint` (project devDependency) | The lint gate | `npm run lint` |
| `vite` (project devDependency) | The build gate | `npm run build` |

### Alternatives Considered

| Instead of | Could use | Tradeoff |
|---|---|---|
| `scripts/qualify/gate.mjs --run` | A shell line `npm run lint && npm run format:check && npm run build && npm test` | The shell line produces **no durable row**, no skip-multiset digest, no raw digests, no D-06 attestation, and no `allGreen` field. Use it only as an exploratory pre-check, never as the phase's evidence. |
| `seal-candidate.mjs` for candidate identity | `git rev-parse HEAD` + clean-status + later `git diff --exit-code` | `seal-candidate.mjs` is **not reusable here**: its `PINNED_INPUTS` still names `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/upload-preload.mjs`, which no longer exists (the preload lives under `.planning/milestones/v3.24-phases/164-…`), so a seal today records `{missing:true}` for an executed input and warns `[VERIFIED: scripts/qualify/seal-candidate.mjs:56-65 + filesystem check MISS]`. Its filename is also `167-SEAL.json` and its default dir is the archived 167 phase. |
| Copying the archived 167 allowance file | Re-deriving it | The archived file still reconciles `ok: true` today. Copy it forward with a provenance header (or reference the archived path directly — `--allowance` is a **read**, and the archive guard only inspects `rawDir`/`manifestPath`/`gateMdPath` `[VERIFIED: scripts/qualify/gate.mjs:639-648]`). |

**Installation:** none.

## Architecture Patterns

### System Architecture Diagram

```
            ┌──────────────────────────────────────────────────────────────┐
            │  PRE-GATE (non-planning bytes — must be committed FIRST)     │
            │                                                              │
  HEAD ────►│ 1. prettier --write  (2 files, format gate currently red)    │
            │ 2. [optional] 169 WR-02 robustness fix (pass-token.test.mjs) │
            │ 3. release identity: package.json + lockfile + CHANGELOG +   │
            │    test/release-identity.test.mjs literal → 3.26.0           │
            └───────────────────────────┬──────────────────────────────────┘
                                        │  commit → CANDIDATE SHA (git rev-parse HEAD)
                                        │  require: git status --porcelain -- . ':!.planning' == ∅
                                        ▼
            ┌──────────────────────────────────────────────────────────────┐
            │  GATE (scripts/qualify/gate.mjs --run --candidate <SHA>)     │
            │                                                              │
            │  preflight (no DB_URL/POSTGRES_TEST_URL/MINIO_/VSFTPD_/       │
            │            SAMBATEST_/GSD_*_TRACE, no NODE_OPTIONS)          │
            │      │                                                       │
            │      ├─► npm run lint         ─┐                             │
            │      ├─► npm run format:check  │ spawnSync, SIGKILL bound     │
            │      ├─► npm run build         │ 900_000 ms each             │
            │      └─► npm test              ─┘  → raw files + sha256      │
            │      │                                                       │
            │      ├─► parseSpecFooter   → tests/pass/fail/skipped/suites  │
            │      ├─► extractSkipNames  → multiset digest                 │
            │      ├─► reconcileWithAllowance vs sealed 33-name reference  │
            │      ├─► d06AttestationFor → EMPTY only if supported         │
            │      └─► gateAllGreen + buildGateRow                         │
            │                                                              │
            │  writes: evidence/gate-raw/<SHA>/*, <manifest>.jsonl,        │
            │          <receipt>.md      (all outside .planning/milestones)│
            └───────────────────────────┬──────────────────────────────────┘
                                        │ exit 0 = green row recorded
                                        ▼
            ┌──────────────────────────────────────────────────────────────┐
            │  INTEGRITY PROOF                                             │
            │  digest manifest over 167 evidence tree (1273 files)         │
            │  git status --porcelain .planning/milestones/ == ∅           │
            └───────────────────────────┬──────────────────────────────────┘
                                        ▼
            ┌──────────────────────────────────────────────────────────────┐
            │  RECORD + RELEASE                                            │
            │  REQUIREMENTS traceability → Complete; ROADMAP/STATE;        │
            │  PROJECT.md shipped record; SC3 fix→case map;                │
            │  tag v3.26.0 + push; gh run list → docker-publish success    │
            └──────────────────────────────────────────────────────────────┘
```

### Recommended Evidence Layout (phase dir, never the archive)

```
.planning/phases/170-integrated-qualification-gate-closure/
├── 170-RESEARCH.md                     (this file)
├── 170-CONTEXT.md                      (optional; created by discuss)
├── 170-01-PLAN.md / 170-01-SUMMARY.md
├── 170-GATE.md                         (receipt rendered by the instrument)
├── 170-VERIFICATION.md                 (gsd-verifier)
└── evidence/
    ├── 170-EVIDENCE-MANIFEST.jsonl     (gate row; append-only)
    ├── skip-allowance.txt              (copy of the 167 allowance + provenance header)
    ├── gate-raw/<candidateSha>/        {lint,formatCheck,build,test}-{stdout,stderr}.txt
    ├── sealed-167-evidence.sha256      (1273-line digest manifest, pre)
    └── sealed-167-evidence.post.sha256 (same listing, post — byte-identical)
```

### Pattern 1: Re-freeze with an accounting, never a stretch

**What:** Record the observed quadruple verbatim (`refrozen: {tests, pass, skip}` is written
by the instrument from the footer) and put the *explanation* beside it — the +48 per-file
table above and the "skip multiset digest unchanged" statement.
**When to use:** Always, when the observed figures differ from the frozen ones. It is the
D-05 route and the only honest option here.
**Why:** The 167 plan's own lesson — "the stale 3384/3351/0/33 text is never asserted as the
gate criterion" — generalizes: the frozen text is history, the observed footer is the fact.

### Pattern 2: Explicit write targets, no environment indirection

**What:** Pass `--out`, `--manifest` and `--receipt` explicitly; do not rely on
`GSD_QUALIFY_EVIDENCE_ROOT` or on defaults.
**Why:** The instrument's default write root is hardcoded to the **168** phase dir
(`const WRITE_ROOT = process.env.GSD_QUALIFY_EVIDENCE_ROOT ? … : resolvePhaseDir('168-qualify-instrument-review-fixes');`
`[VERIFIED: scripts/qualify/gate.mjs:106-112]`), and the default manifest filename is
`167-EVIDENCE-MANIFEST.jsonl`. A default-shaped run silently appends to the wrong phase's
evidence with the wrong filename. Explicit flags are also what makes the archive guard
(`archiveTargets.length > 0 && !flags['allow-archive-write']` → exit 2) easy to reason about
`[VERIFIED: scripts/qualify/gate.mjs:642-648]`.

### Pattern 3: Instrument-as-oracle for the skip multiset

**What:** When you want to state the multiset fact *without* running a 10-minute gate, import
the instrument's own functions:
`extractSkipNames`, `multisetDigest`, `reconcileWithAllowance` from
`scripts/qualify/gate.mjs` — as this research did.
**Why:** Re-implementing the sealed `grep|sed|sort` transformation by hand is where a
"the multiset is unchanged" claim would silently drift.

### Anti-Patterns to Avoid

- **Running the gate before the format repair.** The row would land `allGreen: false`,
  `hygiene.formatCheck: exit 1` and the gate would exit 1 — a permanently red gate row in
  append-only evidence that no later commit can retract. Repair first, then measure.
- **Editing any non-planning byte after the gate run.** The row's `candidateSha` becomes a
  lie the moment `git diff --exit-code <sha> HEAD -- . ':!.planning'` is non-empty.
- **Widening or rewording the allowance to "make it fit".** It already fits (`ok: true`,
  `+2/-1`); any edit here is unforced risk against the house standard.
- **Touching `scripts/qualify/gate.mjs` cosmetics.** Its receipt title is hardcoded
  `# 167-GATE — ordinary-gate attempt receipt` and its receipt body prints the pre-archive
  path `.planning/phases/160-evidence-intake-baseline-freeze/…`
  `[VERIFIED: scripts/qualify/gate.mjs:535-577]`. Both are cosmetic; changing them costs a
  non-planning byte, a re-run of the instrument's own suite, and buys nothing. Note the
  staleness in the surrounding phase doc instead.
- **Asserting "122 cases" beside `test/qualify-gate-tools.test.mjs`.** It is 84.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| Running the four gate commands with honest verdicts | `&&`-chained shell | `gate.mjs --run` | Timeout authority, per-command exit codes, raw sha256, `allGreen`, D-06 separation all already exist and are pinned by REVIEW-04 cases |
| Skip-name extraction | New `grep/sed/sort` pipeline | `extractSkipNames()` | Must be byte-identical to the sealed transformation or the digest comparison is meaningless |
| Allowance reconciliation | Custom set-diff | `reconcileWithAllowance()` | Handles multiplicity (`WR-12`), sign-awareness (`WR-01`), comment-only entries (`WR-02`) and sum equality |
| Candidate identity / drift proof | A new "seal" script | `git rev-parse HEAD` + `git diff --exit-code <sha> HEAD -- . ':!.planning'` | `seal-candidate.mjs` carries a stale pinned input (see Alternatives) |
| Evidence-tree integrity | A bespoke hashing script | `sha256sum` listing + aggregate `sha256sum`, plus `git status` | Both are auditable in one line each; no new code to review |
| Milestone ledger oracle | Reading `.planning/WINDOWS.md` by hand | `gsd-tools windows status` | Already reports `open_count: 0`, `counts 0/6/14/20` |

**Key insight:** every capability this phase needs already exists as a *pinned, tested*
instrument or a one-line git command. Any new code in Phase 170 is a defect: it adds
non-planning bytes that the gate must then re-measure, and it adds review surface to a
closure phase whose whole value is that nothing was improvised.

## Runtime State Inventory

Phase 170 is not a rename/refactor, but it *is* a state-integrity phase (SC4). The five
categories, answered explicitly:

| Category | Items Found | Action Required |
|---|---|---|
| Stored data | None — no database row, key or ID names anything this phase touches. The gate's only persistent output is append-only JSONL in the phase dir. | none |
| Live service config | None. The gate performs no network calls; `npm run build` is local; `docker-publish` is triggered *by the tag*, not by this phase editing workflow config. | none |
| OS-registered state | None — no scheduler task, service unit or pm2 entry. | none |
| Secrets / env vars | The gate **refuses to run** if any of `DB_URL`, `POSTGRES_TEST_URL`, `MINIO_*`, `VSFTPD_*`, `SAMBATEST_*`, `GSD_WAL_TRACE*`, `GSD_164_TRACE*`, `GSD_156_TRACE*` is set `[VERIFIED: scripts/qualify/gate.mjs:146-147]`. Verified unset in this shell. `GSD_QUALIFY_EVIDENCE_ROOT` is *not* to be used (see Pattern 2). | verify unset immediately before the run |
| Build artifacts | `dist/` is regenerated by the build gate (gitignored, prettier-ignored) — no impact on the suite (the build tests build into their own `mkdtemp` dir `[VERIFIED: test/build-chunk-size.test.mjs:22-31]`). Sealed 167 evidence tree: 1273 files, aggregate `1bfb3fbc…`. | record pre/post evidence digests |

## Common Pitfalls

### Pitfall 1: The format gate is already red, and nothing in Phase 169 noticed

**What goes wrong:** A plan that starts at "run the gate" records `allGreen: false` in
append-only evidence, and the milestone closes on a red row.
**Why it happens:** Phase 169's verification asserted only `npm test` (plus scoped eslint on
three other files); the tree-wide `prettier --check .` was never re-run after
`cf2d7a49`. Phase 168's own verification also used a *scoped* prettier check on four wave
files.

**How to avoid:** First task is the repair, verified with `npm run format:check` → exit 0
across the whole tree, committed before anything else. The prettier diff is exactly three
whitespace collapses (a `.split('\n').filter(...)` chain and two `withDb(…)` arrow bodies),
zero semantic change — but it *is* a change to two files whose case counts feed the baseline,
so the gate must be run after it, not before.

**Warning signs:** `format:check` output listing `test/pass-token.test.mjs` and
`test/webhook-routes.test.mjs`; any verification claim of "format green" that names files
instead of the whole tree.

### Pitfall 2: The release-identity four-surface trap

**What goes wrong:** A version bump that touches `package.json` only reddens
`test/release-identity.test.mjs`, which asserts a **hardcoded literal**:
`assert.equal(pkg.version, '3.25.10', …)` `[VERIFIED: test/release-identity.test.mjs:34-38]`,
plus lockfile root, lockfile `packages[""].version`, and the CHANGELOG's first
`## [x.y.z]` heading `[VERIFIED: test/release-identity.test.mjs:29-54]`.
**Why it happens:** Four surfaces, one of them a test literal that a `npm version` bump cannot
reach.
**How to avoid:** Bump with `npm version 3.26.0 --no-git-tag-version` (writes both lockfile
fields — the documented mechanic in that test's own header, `D-121-5`), add the
`## [3.26.0] — <date> — <title>` CHANGELOG heading, and update the literal (plus its
decision-cited message, following the existing style). Then run
`node --test test/release-identity.test.mjs` **before** the gate.
**Warning signs:** `package.json version must be 3.25.10`; `CHANGELOG first heading version
must equal package.json version`.

### Pitfall 3: The candidate SHA drifts because a "docs" edit was not docs

**What goes wrong:** Someone fixes a typo in `CHANGELOG.md`, a test, or `package.json` after
the gate run — the row's `candidateSha` no longer describes HEAD, and the drift check
(`git diff --exit-code <sha> HEAD -- . ':!.planning'`) fails.
**Why it happens:** `CHANGELOG.md`, `package.json`, `package-lock.json` and everything under
`test/` are all *non-planning* paths. Only `.planning/` is exempt.
**How to avoid:** After the gate row exists, the phase may edit **only** `.planning/`
(evidence, plans, SUMMARY, REQUIREMENTS/ROADMAP/STATE/PROJECT). Verify with
`git status --porcelain -- . ':!.planning'` → empty before every commit after the gate.
**Warning signs:** `git status` showing `CHANGELOG.md` or a `test/` file in the post-gate
window.

### Pitfall 4: Assuming the 34 skips still match because the count matches

**What goes wrong:** A count of 34 is asserted as "the multiset is unchanged" while a name
changed inside the set (a substitution keeps the count identical).
**Why it happens:** Count equality is not digest equality.
**How to avoid:** State the **digest** (`7b68e6aa…`) and the reconciliation result, not the
count. The instrument already refuses any unnamed delta — let it be the witness.

### Pitfall 5: Writing evidence into the archived milestone

**What goes wrong:** A default-shaped `gate.mjs` run, or a `retire`/`proof` invocation
without explicit targets, writes into `.planning/milestones/v3.24-phases/167-…` (the
instrument's default write root is the **168** phase dir, and the archive guard only refuses
paths under `.planning/milestones/` when `--allow-archive-write` is absent — so a *legacy*
`.planning/phases/167-…` path would slip through the guard if that directory existed).
**Why it happens:** Two hardcoded defaults (`WRITE_ROOT`, manifest filename).
**How to avoid:** Explicit `--out/--manifest/--receipt`; then re-verify the 1,273-file digest
manifest post-run. The digest check is the backstop for every write path in the phase.
**Warning signs:** a new file under `.planning/milestones/`; a non-empty
`git status --porcelain .planning/milestones/`.

### Pitfall 6: Trusting a scoped "format/lint green" claim

**What goes wrong:** `npx prettier --check <4 files>` or `npx eslint <3 files>` is reported as
"format green" / "lint green".
**Why it happens:** Scoped checks pass on a red tree — this is precisely how Pitfall 1
happened twice in this milestone.
**How to avoid:** Only `npm run lint` and `npm run format:check` (tree-wide) count as the
gate. The instrument runs exactly those `[VERIFIED: scripts/qualify/gate.mjs:125-130]`.

## Code Examples

### Repair the format gate (verified diff shape, 3 hunks, semantics unchanged)

```bash
# Source: measured this session — `npx prettier <file> | diff -u <file> -`
npx prettier --write test/pass-token.test.mjs test/webhook-routes.test.mjs
npm run format:check          # must print "All matched files use Prettier code style!" and exit 0
```

### Pin the candidate and prove the tree is frozen

```bash
git status --porcelain -- . ':!.planning'        # must be empty
CANDIDATE=$(git rev-parse HEAD)                  # 40-hex, accepted by --candidate
test "${#CANDIDATE}" -eq 40 && echo "candidate=$CANDIDATE"
```

### Run the gate with explicit write targets

```bash
# --allowance is a READ (archive reads are legal; only writes are guarded).
P=.planning/phases/170-integrated-qualification-gate-closure
cp .planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt \
   "$P/evidence/skip-allowance.txt"     # add a provenance header comment block

node scripts/qualify/gate.mjs --run \
  --allowance "$P/evidence/skip-allowance.txt" \
  --candidate "$(git rev-parse HEAD)" \
  --out      "$P/evidence/gate-raw/$(git rev-parse HEAD)" \
  --manifest "$P/evidence/170-EVIDENCE-MANIFEST.jsonl" \
  --receipt  "$P/170-GATE.md"
# exit 0 = green verdict recorded; 1 = honest refusal/red; 2 = usage
# [VERIFIED: scripts/qualify/gate.mjs:48-64, 594-727]
```

### Judge the recorded row (the 167-10 pattern, adapted)

```bash
node -e '
const fs=require("node:fs");
const p=".planning/phases/170-integrated-qualification-gate-closure/evidence/170-EVIDENCE-MANIFEST.jsonl";
const rows=fs.readFileSync(p,"utf8").trim().split("\n").map(JSON.parse);
const g=rows.filter(r=>r.kind==="gate").pop();
if(!g) throw new Error("no gate row");
if(g.exitCode!==0) throw new Error("gate exit != 0");
if(g.allGreen!==true) throw new Error("allGreen false");
if(g.d06Attestation!=="EMPTY") throw new Error("D-06 not EMPTY");
if(g.candidateSha!==process.argv[1]) throw new Error("row not at the candidate");
for (const k of ["skipMultisetDigest","allowance","refrozen","rawDigests"]) if(!g[k]) throw new Error("missing "+k);
console.log("GATE_ROW_OK", g.tests, g.pass, g.fail, g.skip, g.skipMultisetDigest.slice(0,8));
' "$(git rev-parse HEAD)"
```

### Assert the skip multiset without a 10-minute run

```bash
node --input-type=module -e '
import fs from "node:fs";
import { extractSkipNames, multisetDigest, reconcileWithAllowance } from "./scripts/qualify/gate.mjs";
const names = extractSkipNames(fs.readFileSync(process.argv[1],"utf8"));
const ref = fs.readFileSync(".planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt","utf8").split("\n").filter(Boolean);
const r = reconcileWithAllowance({referenceNames:ref, observedNames:names, allowanceText: fs.readFileSync(".planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence/skip-allowance.txt","utf8")});
console.log(names.length, multisetDigest(names), r.ok, r.added.length, r.removed.length);
' <captured-npm-test-stdout>.txt
# measured today: 34 7b68e6aa… true 2 1
```

### Prove the sealed evidence tree unchanged

```bash
E=.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/evidence
find "$E" -type f | LC_ALL=C sort | while read -r f; do
  printf '%s  %s\n' "$(sha256sum "$f" | cut -d' ' -f1)" "$f"
done > /tmp/sealed-167.sha256
sha256sum /tmp/sealed-167.sha256
# pre-state measured today: 1273 lines, 1bfb3fbc854bbfeb157cf36323fd4949f50ec0d9b2f35fa1e985da7f5b156c18
git status --porcelain .planning/milestones/    # must be empty
```

## State of the Art

| Old approach (v3.24 / 167) | Current approach (this milestone) | When changed | Impact |
|---|---|---|---|
| Baseline 3384/3351/0/33 | 3528/3494/0/34 (re-frozen at 167-10, D-05) | 2026-12-09 | Now itself stale: the honest figure is 3576/3542/0/34 |
| Gate row written into the reading phase's own dir | Reads and writes are separate roots; default write root moved to the *calling* phase; archive writes refused without `--allow-archive-write` | 2026-12-10 (168-05, CR-03) | A gate run can no longer truncate sealed evidence |
| Unbounded `spawnSync` in gate/pg-contrast | Bounded at 900_000 ms / 240_000 ms, SIGKILL-hard, timeout authoritative over exit status | 2026-12-10 (REVIEW-04, CR-01) | A wedged child yields a red row, never a hang |
| Scoped `prettier --check <files>` accepted as "format green" | (Should be) tree-wide `npm run format:check` only | — | **Not yet adopted in practice** — this is how the current red slipped through |

**Deprecated/outdated:**
- "122 cases" as a property of `test/qualify-gate-tools.test.mjs` — it is 84; 122 was the
  five-suite total at v3.25.9.
- `seal-candidate.mjs` as a live identity tool — it pins a path that no longer exists.
- The hardcoded frozen text 3528/3494 as a criterion to *hold* — it is a criterion to
  *compare against*.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The owner wants the milestone closed inside Phase 170 (bump to `3.26.0`, tag, PROJECT.md shipped record) rather than at a separate `/gsd-complete-milestone` step | Project Constraints / Open Question Q3 | A tag at a version the owner did not intend; re-tagging is forbidden by AC-5, so a wrong number is permanent |
| A2 | Re-freezing at 3576/3542/0/34 without a new owner amendment is acceptable (D-05 already authorizes re-freeze "at gate time") | Summary / Q1 | If an explicit owner ratification is expected, the plan needs a blocking `checkpoint:human-verify` before the gate row is written |
| A3 | The 8 open Phase 169 review findings (WR-01, WR-02, IN-01..06) may be disposed `waived` at close except WR-02, which is worth fixing | Open Question Q4 | Leaving them `open` at a milestone close is a bookkeeping loose end; fixing more than WR-02 adds non-planning bytes and gate risk |
| A4 | No new test case is needed to satisfy "at least one new case per REVIEW-01..06 fix" — the 10 `REVIEW-0x` cases + 13 `FIX-168` cases already delivered them in Phase 168 | Phase Requirements / Q2 | If a *170-authored* case is expected, it must be added **before** the gate (non-planning byte) |

## Open Questions (RESOLVED)

1. **Is an owner ratification of the re-freeze required before the row is written?**
   - What we know: D-05 explicitly authorizes re-freezing "at gate time"; the 167 precedent
     used a blocking owner checkpoint (Q4) only because the allowance wording was
     arithmetically false — that is *not* the case here (`ok: true`, `+2/-1`, digest
     unchanged).
   - What's unclear: whether the milestone-close re-freeze wants the same signature weight.
   - Resolution (RESOLVED — adopted by 170-03/170-04): keep `autonomous: true` for the gate plan, but record a short
     `170-DECISION-Q1.md` capturing the re-freeze figures + the per-file accounting, and let
     the verifier and the split UAT check read it. Add a blocking checkpoint only if the
     owner asks for one.

2. **How should SC3's "122 cases" be re-stated?**
   - What we know: `test/qualify-gate-tools.test.mjs` = 84 (84/84 pass); the five qualify
     suites = 145 at HEAD; 122 was the five-suite total at `v3.25.9`.
   - What's unclear: whether the owner wants the requirement text corrected in
     `REQUIREMENTS.md`/`ROADMAP.md` at close (they are `.planning`, so free to edit post-gate).
   - Resolution (RESOLVED — adopted by 170-04/170-05): correct both artifacts to "the qualify-instrument regression suite — 84
     cases in `test/qualify-gate-tools.test.mjs` (145 across the five qualify suites) —
     passes, including the 10 `REVIEW-01..06` cases and 13 `FIX-168` cases", and record the
     original 122/its derivation in the phase SUMMARY so the correction is auditable.

3. **Version and tag: `3.26.0` or a patch?**
   - What we know: latest tag `v3.25.10`; Phase 169 shipped a `server.js` product change
     with **no** version bump; AGENTS.md routes new phases to a minor bump.
   - Resolution (RESOLVED — adopted by 170-02/170-06): `3.26.0` / tag `v3.26.0`, covering phases 168–170 in one CHANGELOG
     entry (and noting 169's unversioned product change in that entry).

4. **What happens to the 8 open Phase 169 review findings?**
   - What we know: `169-REVIEW-DISPOSITION.md` lists WR-01, WR-02, IN-01..06 all `open`;
     verdict was `ship-with-warnings`, 0 critical. WR-02 is a real (small) test-robustness
     defect: `test/pass-token.test.mjs:57-59` counts comment lines, and its suggested fix
     (exclude `//` / `*`, match the call shape) is fully specified in the review.
   - Resolution (RESOLVED — adopted by 170-01/170-02): fix WR-02 in the pre-gate repair commit (it edits a file already being
     reformatted — same commit family, no extra gate risk) and dispose the remaining seven
     as `waived` with one-line reasons (WR-01 needs a comment/record correction only, IN-06
     needs two cells in `169-01-SUMMARY.md` corrected from `13→14 / 10→11` to
     `12→13 / 9→10`). All of it is `.planning` or test-only; none weakens an assertion.

5. **Does Phase 170 also flip the traceability table and PROJECT.md?**
   - What we know: `.planning/REQUIREMENTS.md` Traceability still reads `Pending` for
     REVIEW-01..06 and QUAL-01 (169-VERIFICATION flagged this as a "milestone-close step, not
     a phase gap"); `PROJECT.md` still describes v3.24 as the latest shipped milestone.
   - Resolution (RESOLVED — adopted by 170-04/170-05): Phase 170 flips REQUIREMENTS traceability + ROADMAP phase status +
     STATE.md, and writes the v3.26 shipped record into PROJECT.md. Archive/move of the
     milestone remains the dedicated command's job.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| Node.js | Everything | ✓ | v24.21.0 (`.nvmrc` = `24`) | — |
| npm | Gate commands | ✓ | 11.19.0 | — |
| git | Identity/drift/tag | ✓ | 2.53.0 | — |
| `gh` CLI (authed `jmaillot`, `repo`) | AC-4 publish check | ✓ | installed | `docker-publish` job status can be read from the Actions URL instead |
| eslint / prettier / vite | Gate commands | ✓ | in `node_modules/.bin` | — |
| `gsd-tools.cjs` | `windows status` oracle | ✓ | `~/.config/opencode/gsd-core/bin/gsd-tools.cjs` | read `.planning/WINDOWS.md` frontmatter |
| Postgres / Docker / MinIO / vsftpd / SMB | — | ✗ (not needed) | — | The gate refuses to run if these are *configured*; the 34 skips are exactly those optional-backend cells |
| DB_URL / POSTGRES_TEST_URL / MINIO_* / VSFTPD_* / SAMBATEST_* / GSD_*_TRACE / NODE_OPTIONS | gate preflight | ✓ unset | — | unset them; the gate refuses otherwise |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none.

## Validation Architecture

`workflow.nyquist_validation` is **absent** from `.planning/config.json` (which contains only
`model_profile`, `model_overrides`, `workflow{use_worktrees, code_review, _auto_chain_active}`,
`git.allow_default_branch_commits`, `models`) → treated as **enabled**.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `node --test` (Node's built-in runner), Node v24.21.0 |
| Config file | none — the glob and flags live in `package.json:21` |
| Quick run command | `node --test test/qualify-gate-tools.test.mjs` (84 cases, 4.2 s measured) |
| Full suite command | `npm test` (3576 cases, 18 suites, 562 s measured) |
| Gate command | `npm run lint && npm run format:check && npm run build && npm test` — or, as evidence, `node scripts/qualify/gate.mjs --run …` |
| Lint / format | `npm run lint` (`eslint .`), `npm run format:check` (`prettier --check .`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| QUAL-01 (SC1) | Ordinary gate clean at the re-frozen figures, exit 0, skip multiset explained | integration (gate row) | `node scripts/qualify/gate.mjs --run --allowance … --candidate … --out … --manifest … --receipt …` then the row-judge `node -e` above | ✅ instrument + allowance exist |
| QUAL-01 (SC2) | lint / format / build all exit 0 on the candidate | smoke | `npm run lint; npm run format:check; npm run build` | ✅ (format is **red today** → repair task) |
| QUAL-01 (SC3a) | `test/qualify-gate-tools.test.mjs` passes | unit | `node --test test/qualify-gate-tools.test.mjs` → 84/84 | ✅ |
| QUAL-01 (SC3b) | ≥1 named case per REVIEW-01..06 | structural | `grep -c "^test('REVIEW-0" test/qualify-gate-tools.test.mjs` → 9 (+1 double-quoted = 10) and `grep -c "^test('FIX-168" …` → 13 | ✅ |
| QUAL-01 (SC4) | Sealed v3.24 evidence bytes unchanged | integrity | digest manifest (1273 lines) + `git status --porcelain .planning/milestones/` | ✅ pre-state recorded (`1bfb3fbc…`) |
| AC-1..AC-5 | Tag exists at the shipped commit; version surfaces agree; publish succeeded | smoke | `git tag --list 'v3.26*'`; `node --test test/release-identity.test.mjs`; `gh run list --limit 1` | ✅ |

### Sampling Rate

- **Per task commit:** `node --test test/qualify-gate-tools.test.mjs` (4.2 s) for anything
  touching `scripts/qualify/` or that suite; `node --test test/release-identity.test.mjs`
  after any version/edit; `npm run format:check` after any non-`.planning` edit.
- **Per wave merge:** `npm run lint && npm run format:check && npm run build` (~27 s total,
  measured 10 s + 12 s + 0.4 s at 167, similar today).
- **Phase gate:** the full instrument run (`gate.mjs --run`, ~10 min) — one run, on the final
  candidate, after every non-planning byte is committed.

### Wave 0 Gaps

- [ ] `prettier --write` on `test/pass-token.test.mjs` + `test/webhook-routes.test.mjs` —
      closes the tree-wide format red that blocks SC2. (Not a new test; a repair.)
- [ ] `170-DECISION-Q1.md` (re-freeze record + +48 accounting) — the artifact the verifier
      will read to judge SC1's "explained" clause.
- [ ] `evidence/sealed-167-evidence.sha256` (pre) + `.post.sha256` (post) — the SC4 witness.
- [ ] No new test framework, no new fixtures, no new test files are needed.

## Security Domain

`security_enforcement` is not disabled in config (the key is absent), so this section is
included. Phase 170 ships no product surface — its security content is *instrument and
evidence integrity*.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No auth surface touched (`passTokenOk` is unchanged by this phase beyond formatting) |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | no | No request path touched |
| V6 Cryptography | yes (indirect) | sha256 digests only, via `node:crypto` in the instrument; **never hand-rolled** — this phase adds zero hashing code |
| V7 Error handling / logging | yes | Every instrument failure must remain an honest written verdict + non-zero exit (the honest-row philosophy); the phase adds no new failure path |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Writing into sealed evidence (silent history rewrite) | Tampering | Explicit write targets + the instrument's archive guard (`insideArchive` → exit 2) + the 1,273-file digest comparison |
| Claiming green over a red/aborted command | Repudiation | `gateAllGreen` requires `timedOut !== true && exitCode === 0` for every command; `allGreen` is persisted in the row, not just the exit code |
| Stretching the skip allowance to swallow a drift | Repudiation | Every delta must be named verbatim with matching sign and multiplicity; sums must equal the observed diff; the digest is recorded |
| Fabricating a candidate identity | Tampering | `candidateSha` must match `/^[0-9a-f]{40}$/` and the row is compared to `git rev-parse HEAD` by the judge snippet |
| Installing a package to "help" | Tampering (supply chain) | Zero installs; the gate runs only the repo's existing scripts; the Package Legitimacy Gate stays inapplicable |
| Weakening an assertion to get green | Repudiation | House standard + the 169 WR-02 fix only *tightens* a pin; the format repair is whitespace-only and provably so (`npx prettier <file> \| diff -u`) |

## Sources

### Primary (HIGH confidence — verified this session)

- `package.json:7-27` — script definitions (`test`, `lint`, `format:check`, `build`), version `3.25.10`, `engines.node >= 24`
- `scripts/qualify/gate.mjs:20-70,106-147,189-214,237-357,392-433,443-535,594-735` — CLI contract, exit codes (0/1/2), `GATE_COMMANDS`, `GATE_CMD_TIMEOUT_MS = 900_000`, `gateExitCode`/`gateAllGreen`, `refrozen`, archive guard, receipt template
- `test/release-identity.test.mjs:29-94` — the four-surface pin + the `'3.25.10'` literal
- `.planning/milestones/v3.24-phases/167-…/evidence/167-EVIDENCE-MANIFEST.jsonl:4` — the frozen gate row (3528/3494/0/34, digest `7b68e6aa…`)
- `.planning/milestones/v3.24-phases/167-…/167-GATE.md` — the receipt shape (attempt table, skip reconciliation, hygiene, D-06 EMPTY, re-frozen baseline)
- `.planning/milestones/v3.24-phases/167-…/167-10-PLAN.md` — the closure-plan template (owner checkpoint → seal → gate → judge)
- `.planning/milestones/v3.24-phases/167-…/evidence/skip-allowance.txt` — the three named deltas (`-1`, `+1`, `+1`)
- `.planning/milestones/v3.24-phases/160-…/evidence/skip-reference/skip-multiset-33.txt` — 33-name reference, `d5dc5eee…`
- `scripts/qualify/seal-candidate.mjs:56-65,129-170` — pinned inputs (one stale) and one-shot seal semantics
- `.planning/REQUIREMENTS.md:5,18,22,24-46` · `.planning/ROADMAP.md:57-71` · `.planning/STATE.md:54-71` — the binding requirement text and locked decisions
- `.planning/phases/169-…/169-VERIFICATION.md:47` · `169-REVIEW.md:72-238` · `169-REVIEW-DISPOSITION.md` — the 3576 baseline, the 8 open findings, WR-02's exact fix
- `./AGENTS.md:1-39` — release-tagging directives AC-1..AC-5
- Measurements this session: `npm test` (3576/3542/0/34, exit 0, 562 s), `npm run lint` (0), `npm run format:check` (**1**, 2 files), `npm run build` (0), `node --test test/qualify-gate-tools.test.mjs` (84/84, 4.2 s), skip-multiset digest `7b68e6aa…` + `reconcile ok: true`, 167-evidence aggregate `1bfb3fbc…` (1273 files), `git status` clean, `gh auth status` OK, preflight env clean

### Secondary (MEDIUM confidence)

- Suite-count archaeology via `git show <tag>:<file>` for `v3.25.8/9/10` — the "122 = five-suite total at v3.25.9" derivation (method: `grep -c "^test("`; correlates exactly with node's own footer deltas, but a dynamic test generator would break the identity)

### Tertiary (LOW confidence)

- None used as a basis for a decision.

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — no new dependencies; every tool version and script measured in-session
- Architecture (closure order, write targets, evidence layout): **HIGH** — derived from the instrument's own source plus the 167 closure precedent
- Measured baseline / skip digest / format red: **HIGH** — reproduced in this session, not read from an artifact
- Pitfalls: **HIGH** — three of the six were observed in this milestone's own verification records
- Release/version decision (A1): **MEDIUM** — AGENTS.md is unambiguous about *tagging*, but the minor-vs-patch choice for a closure is a judgement call
- Owner-ratification expectation (A2): **LOW** — no CONTEXT.md exists to say whether the re-freeze wants a signature

**Research date:** 2026-12-10
**Valid until:** 2026-12-17 (the figures are only valid for this exact tree; re-measure if HEAD moves before the plan is executed)