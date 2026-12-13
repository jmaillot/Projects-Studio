# Phase 178: Gate Re-Freeze & Close - Research

**Researched:** 2026-12-13
**Domain:** Milestone-close gate re-freeze + release tag + docker-publish confirmation (records-only phase, one product-byte change)
**Confidence:** HIGH on mechanics (instrument, tag rule, release procedure all read from source this session); MEDIUM on the predicted quadruple (derived from records, not from a per-file `node --test` measurement this session); **LOW / CONFLICTED on SC4** (see §Critical Finding).

## Summary

Phase 178 is a **procedure-replication** phase, not a design phase. Every mechanism it needs already exists and was exercised once at the v3.27 close by Phase 175: `scripts/qualify/gate.mjs` (the gate instrument), `evidence/skip-allowance.txt` (the named-delta reconciliation), `175-GATE.md` (the receipt shape), `175-PREDICTION.md` (the predeclaration shape), `175-RELEASE.md` (the tag + publish shape), and `AGENTS.md §Release tagging`. The work is: predict → run once → match → rewrite baseline → bump four identity surfaces → tag → confirm publish → close records.

The single genuine planning risk is **not** mechanism, it is the **predicted quadruple arithmetic**. The baseline enters at 3648/3614/0/34, Phase 176 added 6 named cases, and Phase 177 moved zero test bytes. Naive arithmetic gives `3654 / 3620 / 0 / 34`. But that arithmetic presumes `pass = tests − skip`, which the v3.27 close falsified by exactly 1 (3648 − 34 = 3614 ✓, but 3576 − 34 = 3542 ✓... both hold). The arithmetic is therefore self-consistent and 3654/3620/0/34 is the defensible prediction — **but it must be re-derived per-file at execution time (175-PREDICTION method), not asserted from this document**, and 175's precedent explicitly forbids pre-scanning the whole-suite total.

The second genuine risk is **SC4**. `audit-open is structurally empty` is not currently true: `177-REVIEW-DISPOSITION.md` carries 3 major + 3 minor rows marked `open`/`acknowledged-open` ([VERIFIED: .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md:17-22], quoted verbatim in §Assumptions). D-14's materialization of SC4 greps exactly that file. Answered literally, SC4 fails unless those rows are dispositioned in 178 — which contradicts "no work may move bytes" for MAJ-01/02/03 (instrument hardening + a record correction) and contradicts D-11's "no exhaustive sweep". **This needs an owner decision before planning** (see Open Question 1).

**Primary recommendation:** Replicate 175 verbatim in two sequential plans (178-01 predict+run+judge; 178-02 bump+baseline+tag+publish+close), with the four-surface bump executed BEFORE the gate invocation in the same candidate commit (D-17), and resolve the SC4 disposition question with the owner before the plan is written.

## Architectural Responsibility Map

Phase 178 is a single-tier repository-records phase; the "tiers" here are the artifact classes that own each capability.

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Full-suite measurement (quadruple, skip multiset, D-06) | Gate instrument (`scripts/qualify/gate.mjs`) | Filesystem (`evidence/gate-raw/<SHA>/`) | 175 D-01/D-06: the instrument produces the row, digest, allowance reconciliation and attestation; a hand-run `npm test && …` chain produces none of them. |
| Predeclaration (prediction before measurement) | Planning records (`178-PREDECLARATION.md`, timestamped) | Git commit order | 175/177/174 precedent: file timestamps + commit order prove precedence, never the run's own output. |
| House-standard rewrite | `.planning/STATE.md` § Entering Baseline | `178-GATE.md` re-frozen line, `ROADMAP.md` progress table | D-11 fixes exactly three places by role; no other file may restate the quadruple. |
| Version identity (4 surfaces) | Product bytes: `package.json`, `package-lock.json`, `CHANGELOG.md`, `test/release-identity.test.mjs` | — | `test/release-identity.test.mjs` asserts all four agree; a partial bump makes the gate's own `npm test` red. |
| Release tag | Git (`v3.28.0` annotated tag on the measured candidate) | — | D-16: the tag goes on the pinned candidate commit, not on a later records commit. |
| Publish confirmation | CI (`docker-publish` job, `.github/workflows/ci.yml`) | `gh run list` verdict recorded verbatim | AGENTS.md rule #5 + 175-RELEASE precedent. |
| Audit-open emptiness (SC4) | Existing ledgers (read-only grep/count) | `178-GATE.md` record | D-14: materialized as a verification, no new ledger file. |

## Standard Stack

No new dependencies. This phase installs **nothing** — `test/release-identity.test.mjs:18` states "Zero dependencies: node: builtins + package.json only", and 175's threat model recorded "Zero installs this phase" as a hard constraint. The Package Legitimacy Audit section is therefore omitted (no external packages installed); the relevant gate is "any unexpected install is a stop condition".

### Core — the tools this phase invokes as-is

| Tool | Version (verified) | Purpose | Why this one |
|------|--------------------|---------|--------------|
| `scripts/qualify/gate.mjs` | in-repo, unchanged | The gate instrument: preflight → 4 commands → footer parse → skip multiset → D-06 → manifest row + receipt | 175 D-01 + CONSTRAINT "no gate-mechanism rewrite" [VERIFIED: scripts/qualify/gate.mjs:1-64] |
| `node` | v24.21.0 local (`engines: >=24`) | Runs the suite and the instrument | [VERIFIED: package.json:38 `"node": ">=24"`; `node --version` → v24.21.0] |
| `npm` | 11.19.0 local | `run lint` / `run format:check` / `run build` / `test`; `npm version … --no-git-tag-version` | [VERIFIED: `npm --version`] |
| `gh` | installed, authed as `jmaillot` | `gh run list` / `gh run view --json` for the docker-publish verdict | [VERIFIED: `gh auth status` → "✓ Logged in to github.com account jmaillot"] |

### Supporting

| Tool | Purpose | When to Use |
|------|---------|-------------|
| `git diff --stat <CAND> HEAD -- . ':!.planning'` | Prove tagged tree == measured tree | Pre-tag checks (175-03 task 2) |
| `git merge-base --is-ancestor` | Prove the measured candidate is an ancestor of the tag | Pre-tag check 3 |
| `gh run list --repo jmaillot/Projects-Studio --limit 10 --json …` | Locate the tag-triggered run by `headBranch` | After `git push origin v3.28.0` |
| `sha256sum` + `cmp` | Sealed-evidence listing pair (175 D-07/D-08) | Optional — see Open Question 3 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `node scripts/qualify/gate.mjs --run …` | `npm test && npm run lint && …` | **Rejected.** Produces no manifest row, no skip digest, no raw digests, no D-06 attestation, and cannot represent a timeout honestly [VERIFIED: 175-02-PLAN.md, "Never substitute a hand-run chain"]. |
| `npm version 3.28.0 --no-git-tag-version` | Hand-edit all four surfaces | **Rejected.** Hand-editing `package-lock.json` reopens the split-brain class `test/release-identity.test.mjs:44-48` was written to catch. |
| Tag `v3.28` (no patch) | — | **Rejected.** `docker/metadata-action`'s `type=semver,pattern={{version}}` skips a non-semver tag, so only `latest` publishes [VERIFIED: 175-RELEASE.md, "Tag-shape decision (D-10 reading)", and .github/workflows/ci.yml:158-159 `type=semver,pattern={{version}}`]. |

**Installation:** none.

## Critical Finding — SC4 `audit-open` is NOT currently empty

This is the one item that can sink the plan. It is stated plainly rather than resolved, because resolving it is an owner decision.

`177-REVIEW-DISPOSITION.md` current state, verbatim rows [VERIFIED: .planning/phases/177-evidence-re-seal-housekeeping/177-REVIEW-DISPOSITION.md:17-22]:

```
| MAJ-01 | major | Validator accepts a rewritten outcome row (duplicate outcome runId last-wins, no 1:1 count assertion) | **open** — instrument hardening; doesn't affect the recorded verdict (13/13 green, ledger committed). Track for a future validator fix. |
| MAJ-02 | major | Validator fail-open on corrupt/empty ledger (early return before corrupt check; no `attempted: 13` cross-check) | **open** — same instrument-hardening bucket as MAJ-01. |
| MAJ-03 | major | `177-SEED-RETIREMENT.md:45-51` archival claim false for the untracked seed | **open** — record-accuracy defect in a phase-177 artifact. Candidate for a correction row in a later phase. |
| MIN-01 | minor | "eslint ran ONCE" contradicted by plan verify re-running it | acknowledged-open (wording) |
| MIN-02 | minor | §0 predeclares measurement at `a3a5b720`, §3 measures at `cecaa535`, undeclared shift | acknowledged-open (wording) |
| MIN-03 | minor | Validator checks membership, not ordering, despite comment | open (with MAJ-01/02 fix) |
```

Three distinct readings of SC4 are possible, and they differ by an order of magnitude in scope:

1. **Literal (D-14 as written):** grep the ledgers that D-14 names (`167-DISPOSITION-LEDGER`, `175-REVIEW-DISPOSITION` frontmatter `open: 0`, `REQUIREMENTS` 5/5) — and `177-REVIEW-DISPOSITION.md` was also named in the canonical refs as an "open-item ledger to verify empty". Under the literal reading, SC4 **fails**: 6 rows read `open`/`acknowledged-open`. Fixing MAJ-01/02 means **hardening `177-evidence/diagnostics/flk03-audit.mjs`** — a non-`.planning` byte, which 177's zero-byte attestation currently certifies as unmoved, and which the phase boundary forbids ("no work may move bytes"). Fixing MAJ-03 means **editing `177-SEED-RETIREMENT.md`** — allowed (`.planning` is exempt) but it rewrites a phase-177 artifact.
2. **Scoped (what D-14 actually lists):** only `167-DISPOSITION-LEDGER.md` (status TERMINAL, 8 items [VERIFIED: 167-DISPOSITION-LEDGER.md:3]), `175-REVIEW-DISPOSITION.md` (`open: 0`, `total: 11` [VERIFIED: 175-REVIEW-DISPOSITION.md:61-62]), `REQUIREMENTS.md` (10/10 mapped, 9 Complete + QUAL-04 pending → 10/10 after 178). Under this reading SC4 **passes** at close, and the 177 rows are outside its scope because D-14's own text names the 177 file only as "phase 177 dispositions" — and those are dispositions of review findings, not open debt items.
3. **Milestone-audit reading:** the `v3.28-MILESTONE-AUDIT.md` produced by `/gsd-complete-milestone` is what makes `audit-open` structurally empty; Phase 178 prepares the evidence for it and cannot satisfy it alone. Precedent: **no `v3.27-MILESTONE-AUDIT.md` exists** in `.planning/` (the v3.27 production list is `.planning/v3.27-INTEGRATION-CHECK.md`), consistent with the audit being a `complete-milestone` deliverable, not a phase-175 deliverable.

**Recommendation:** adopt reading 2 as the plan's working definition, but **make reading 1 honest by re-dispositioning the 177 rows in a `178-GATE.md` §SC4 subsection**: MAJ-03 → `fixed` (correct the false archival claim in `177-SEED-RETIREMENT.md` — `.planning` bytes, tag-exempt); MAJ-01/02/MIN-03/MIN-04 → `waived with reason` (validator hardening out of scope for a byte-frozen close; the validator's outputs were independently re-run at 177 verification and agreed) or carry them to a **`v3.28 Carry-forward` record** — except that REQUIREMENTS.md's Future Requirements says plainly "Aucun — ce milestone ne reporte rien" [VERIFIED: REQUIREMENTS.md:30]. **Therefore MAJ-01/02 cannot be waived-and-carried; they must be waived-with-reason and recorded as terminal, or the phase must be told to fix them.** This must be the owner's call (Open Question 1).

## Architecture Patterns

### System Architecture Diagram

```
                          ┌─────────────────────────────────────────┐
PHASE 178-01 (measure)    │  CANDIDATE COMMIT (one commit)          │
                          │   package.json        3.27.0 → 3.28.0   │
                          │   package-lock.json   root + packages[""]│
                          │   CHANGELOG.md        new ## [3.28.0]   │
                          │   test/release-identity.test.mjs        │
                          │                       literal + reason  │
                          │   .planning/…/178-PREDECLARATION.md     │
                          │   .planning/…/evidence/skip-allowance.txt│
                          └────────────────┬────────────────────────┘
                                           │ git rev-parse HEAD  → CAND (pinned once)
                                           ▼
                          git status --porcelain  == empty  (tree IS CAND)
                                           │
                                           ▼
         ┌───────────────────── scripts/qualify/gate.mjs --run ─────────────────────┐
         │ 1 PREFLIGHT (env must be uninstrumented)  ──refuse exit 2 if instrumented│
         │ 2 lint → format:check → build → test   (4 child procs, 900 s bound each) │
         │ 3 parse native footer → tests/pass/fail/skipped                          │
         │ 4 extract skip multiset → sha256 → reconcile vs 33-name sealed reference │
         │       + allowance deltas must be named verbatim (+/− sums exact)         │
         │ 5 D-06 flake attestation (EMPTY iff 0 ✖ and 0 cancelled)                 │
         │ 6 append kind:"gate" row → manifest; render 178-GATE.md                  │
         └───────────┬───────────────────────────────────────────────┬──────────────┘
                     │ evidence/gate-raw/<CAND>/*-{stdout,stderr}.txt│ 178-GATE.md
                     ▼                                               ▼
              OBSERVED QUADRUPLE  vs  PREDICTED (written before)   │
                     │                                               │
        ┌────────────┴────────────┐                                  │
        │ MATCH                   │ MISMATCH / any exit≠0            │
        ▼                         ▼                                  │
  ── OWNER STOP POINT (D-21) ──   honest negative → STOP,           │
        │                         STATE=blocked, owner decides      │
        ▼                         (D-07/D-08/D-22). No auto re-run. │
PHASE 178-02 (close)                                             ◄──┘
  baseline rewrite → STATE.md §Entering Baseline, 178-GATE.md, ROADMAP table
  v3.28-CLOSURE-RECORD.md
  git push origin main  (branch first)
  tag v3.28.0 on CAND  → git push origin v3.28.0
        │
        ▼
  CI (.github/workflows/ci.yml on tags:['v*']) → docker-publish job
        │
        ▼
  gh run list / gh run view --json  → conclusion copied VERBATIM → 178-GATE.md
```

### Pattern 1: Predeclaration before measurement (record-precedes-run)
**What:** A timestamped file carries the predicted figures, predicted digest, candidate SHA and the binary verdict enum, and is **committed before** the instrument is invoked.
**When to use:** Always, for this phase's SC1. 175 and 176 both did it; 176's ordering is proven from commit order alone (`176-SUITE-RECORD.md:13-17`).
**Example** (shape, from the 176/175 predeclaration headers) [VERIFIED: 176-PREDICTION.md:3-8]:
```
Status: PREDICTED — before the full-suite invocation
authoredAt: <ISO-8601 Z>
baseline: v3.27 close (candidate da66fe9e7a4c1985524d3421f2e633cc03c1f6d5) — 3648 / 3614 / 0 / 34, skip digest 7b68e6aa…
candidate: <CAND pinned once>
```

### Pattern 2: Explicit write targets, always
**What:** Pass `--allowance`, `--candidate`, `--out`, `--manifest`, `--receipt` explicitly; never rely on defaults.
**When to use:** The single gate invocation. 175's plan forbids the defaults because they resolve into **`168-qualify-instrument-review-fixes`** and then get refused by the archive guard — or worse, would append to preserved evidence [VERIFIED: scripts/qualify/gate.mjs:105-113 `WRITE_ROOT` default; :636-646 archive refusal].
**Example:**
```bash
CAND=$(git rev-parse HEAD)
node scripts/qualify/gate.mjs --run \
  --allowance .planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt \
  --candidate "$CAND" \
  --out       .planning/phases/178-gate-re-freeze-close/evidence/gate-raw/"$CAND" \
  --manifest  .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl \
  --receipt   .planning/phases/178-gate-re-freeze-close/178-GATE.md
```
Never pass `--allow-archive-write` and never set `GSD_QUALIFY_EVIDENCE_ROOT`.

### Pattern 3: Named-delta skip allowance, copied forward, header re-pointed
**What:** Copy the archived 175 allowance's three ± lines byte-identically; re-point only the `#` provenance header to 178.
**When to use:** SC1's skip reconciliation. 175's own CHANGELOG correction is explicit: "the three ± delta lines copied forward byte-identically … with its `#` provenance header re-pointed to 175 (**the file as a whole is not byte-identical**)" [VERIFIED: CHANGELOG.md §[3.27.0] Phase 175 bullet]. Do not repeat the v3.27 claim that the whole file was byte-identical — that was WR-01.
**Expected allowance content** (D-12; names taken verbatim from the archived 175 file) [VERIFIED: .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/evidence/skip-allowance.txt]:
```
-1 pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)
+1 pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
+1 pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
```
Because Phase 177 moved **zero test bytes** [VERIFIED: 177-ZERO-BYTE-ATTESTATION.md:57-60 `git diff --stat 72bef93d HEAD -- … test e2e eslint.config.js` → empty] and Phase 176 added only **non-skipped** cases, the observed 34-name multiset and its digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` should be **unchanged** from v3.27.

### Pattern 4: Halt, never repair (binary verdict)
**What:** On any mismatch — quadruple axis, exit≠0 on any of the four commands, unnamed skip delta, non-EMPTY D-06 — the phase stops with an honest negative and an owner checkpoint. No hot-fix, no automatic re-run.
**When to use:** D-07/D-08/D-09. Precedent: 175 run 1 was red on lint/format and the D-14 halt preserved the row unedited; the re-run was **owner-authorized**, not automatic [VERIFIED: 175-PREDICTION.md "Addendum — candidate re-pin after the D-14 halt"].

### Anti-Patterns to Avoid
- **Pre-scanning the whole-suite total to derive the prediction.** 175's plan says: "Count each file's cases by running `node --test` on that single file and record the observed `ℹ tests` figure … a pre-scan of the collected whole-suite total is not" [VERIFIED: 175-01-PLAN.md:145]. A whole-suite pre-scan makes the prediction post-hoc.
- **Bumping `package.json` after the gate.** D-17 forbids it: the bump must ride **inside the candidate commit**, or the tagged tree is not the measured tree AND `test/release-identity.test.mjs` would go red on the next run.
- **Tagging HEAD after the records commits.** D-16: the tag goes on the pinned `CAND`. 175's pre-tag check asserts `git diff --stat "$CAND" "$TAGGED" -- . ':!.planning'` is empty — that is the proof the published bytes are the measured bytes.
- **Tagging `v3.28` (no patch).** See Alternatives; semver tag pattern silently skips it.
- **Editing a sealed prior-milestone tree.** `scripts/qualify/gate.mjs:636-646` refuses writes inside `.planning/milestones/` unless `--allow-archive-write`; D-13 forbids editing the 33-name v3.27 skip reference.
- **Committing an edited gate row or receipt.** The manifest is append-only; 175's halt row stayed in the manifest untouched.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Running the four gate commands + capturing evidence | A shell chain with `tee` | `node scripts/qualify/gate.mjs --run` | 8 raw digests, skip digest, allowance `ok`, D-06 attestation, timeout-as-authoritative; a chain produces none [VERIFIED: gate.mjs:416-440] |
| Skip-multiset extraction | A fresh grep/sed pipeline | The instrument's sealed method (name + `\n`, sha256) | Any re-implementation drifts from the sealed reference; `reconcileWithAllowance` is exported and tested [VERIFIED: gate.mjs:262-350] |
| Version bump across 4 surfaces | Editing each file by hand | `npm version 3.28.0 --no-git-tag-version` | Writes `package.json` + **both** lockfile fields atomically; the split-brain class is exactly what the pin suite catches [VERIFIED: 175-01-PLAN.md:81; test/release-identity.test.mjs:39-48] |
| Publish verdict | Scraping the Actions HTML | `gh run list --json …` + `gh run view <id> --json jobs` | AGENTS.md rule #5 names `gh run list`; 175 recorded id/URL/status/conclusion/job verbatim |
| Finding the tag-triggered run | Assuming `headBranch: main` | Match `headBranch` equal to the tag (175: `v3.27.0`) | A branch push also fires a run; only the tag run publishes [VERIFIED: 175-RELEASE.md "Publish confirmation"] |

**Key insight:** every one of these already exists and has been exercised once at v3.27 with a recorded failure mode (175 run 1's lint/format red). Re-deriving any of them re-opens a defect class the repo has already paid for.

## Common Pitfalls

### Pitfall 1: Over-confident quadruple arithmetic
**What goes wrong:** The prediction is written as `3654 / 3620 / 0 / 34` from `3648 + 6 / 3614 + 6 / 0 / 34`, and the run then reports a pass count one lower — e.g. because an existing case now reports as a subtest failure or a skip grew a `todo`.
**Why it happens:** `pass = tests − skip` is an *observed* invariant at the last two closes (3648−34=3614, 3654−34=3620), not a guaranteed one.
**How to avoid:** Derive per-file with `node --test test/<file>` at the candidate tree, exactly as 175 and 176 did, and **stop on any per-file disagreement** before writing the sum [VERIFIED: 175-01-PLAN.md:145; 176-PREDICTION.md:17-20].
**Warning signs:** A per-file count that doesn't match the record; a new `skipped`/`todo` line in any new file.

### Pitfall 2: The version bump invalidating the gate
**What goes wrong:** `test/release-identity.test.mjs:36` asserts `pkg.version === '3.27.0'` **as a literal**. Bumping `package.json` to 3.28.0 without editing the literal makes `npm test` fail — and the gate run is red on its own fourth command.
**Why it happens:** The literal is pinned deliberately (REL-01); the bump is a five-surface edit, not four.
**How to avoid:** In the same commit: `npm version 3.28.0 --no-git-tag-version`; edit the literal `'3.27.0'` → `'3.28.0'`; **append** (never shorten/reword) one clause to the long reason string in the established shape `; v3.28.0 closes the v3.28 Zero Open milestone (…)`; add the CHANGELOG `## [3.28.0]` heading. Then run `node --test test/release-identity.test.mjs` before the gate [VERIFIED: test/release-identity.test.mjs:33-55; 175-01-PLAN.md:79-92].
**Warning signs:** `npm test` red with "package.json version must be 3.27.0"; `git status` showing `package-lock.json` with a split-brain (only possible if hand-edited).

### Pitfall 3: CHANGELOG link sweep reds the gate
**What goes wrong:** `test/release-identity.test.mjs:77-94` resolves **every** relative markdown link in **every** CHANGELOG section from the repo root. A new `## [3.28.0]` entry citing `.planning/phases/178-…` or a not-yet-existing `milestones/v3.28-ROADMAP.md` makes that test fail.
**Why it happens:** v3.16 shipped broken links for a day exactly this way (the test's own docstring).
**How to avoid:** Either cite only paths that exist at the candidate commit, or cite none. Precedent: the `[3.27.0]` section contains **zero relative markdown links** (§ verified by extraction). **Caveat:** if the closure record is cited as a link, it must exist **before** the candidate commit — but `v3.28-CLOSURE-RECORD.md` is written in 178-02, *after* the gate. Therefore: **no link to the closure record in the CHANGELOG entry**, or the closure record must be authored before the bump.

### Pitfall 4: `npm test` duration vs the instrument's 900 s bound
**What goes wrong:** The test leg measured 575,860 ms at v3.27 and 575,760 ms at Phase 176 — ~96% of a 600 s read. The instrument's per-command bound is **900,000 ms** (`GATE_CMD_TIMEOUT_MS`), which is fixed in code and not configurable.
**Why it happens:** Real suite time plus machine load.
**How to avoid:** Don't run anything heavy concurrently; leave the machine undisturbed; if `test` ever times out the instrument records `timedOut` and the run is a stop, not a retry [VERIFIED: gate.mjs:132-139].
**Warning signs:** Any other build/dev server running; a worktree building in the same checkout.

### Pitfall 5: Preflight refuses the run
**What goes wrong:** Exit 2 with a usage/preflight complaint rather than a gate.
**Why it happens:** `DB_URL`, `POSTGRES_TEST_URL`, any `MINIO_*`/`VSFTPD_*`/`SAMBATEST_*`/`GSD_WAL_TRACE*`/`GSD_164_TRACE*`/`GSD_156_TRACE*`, or a `NODE_OPTIONS` carrying `--import|--require|-r|--loader|--experimental-loader` [VERIFIED: gate.mjs:145-147, 211-228].
**How to avoid:** Run preflight first — `import { preflightProblems } from 'scripts/qualify/gate.mjs'` and require `[]`; check `env | grep -E '^(DB_URL|POSTGRES_TEST_URL|MINIO_|VSFTPD_|SAMBATEST_|GSD_).*='` and `echo "$NODE_OPTIONS"`.
**Warning signs:** An agent-session environment with telemetry preloads.

### Pitfall 6: The `?? .planning/agent-history.json` dirty file
**What goes wrong:** `git status --porcelain` is non-empty in this working tree because `.planning/agent-history.json` is untracked GSD runtime scaffolding, not covered by `.gitignore` [VERIFIED: `git status --porcelain` → `?? .planning/agent-history.json`].
**Why it happens:** The GSD agent writes it; 177's attestation noted it explicitly and left it alone.
**How to avoid:** Either add `.planning/agent-history.json` to `.gitignore` as part of the candidate commit (a non-.planning byte — decide once, in the candidate), or **assert the pre-run cleanliness predicate as "every dirty path is under `.planning/`"** rather than "empty". 175 asserted plain empty because its tree was clean. State the chosen predicate explicitly in the gate task; do not silently relax it.
**Warning signs:** A gate task whose precondition "tree is clean" fails for a reason that has nothing to do with the phase.

### Pitfall 7: Confusing the branch-triggered CI run with the tag-triggered one
**What goes wrong:** The recorded run id belongs to the `main` push and never published an image.
**Why it happens:** `.github/workflows/ci.yml` triggers on both `branches: [main]` and `tags: ['v*']` [VERIFIED: .github/workflows/ci.yml:3-6].
**How to avoid:** Select the run whose `headBranch` equals the tag string; corroborate with the `docker-publish` job's presence.

## Code Examples

### Pre-tag verification chain (adapted from 175-03, which is the proven shape)
```bash
# Source: .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-03-PLAN.md (task 2)
CAND=$(node -e 'const fs=require("fs");const rows=fs.readFileSync(process.argv[1],"utf8").trim().split("\n").filter(Boolean).map(JSON.parse).filter(x=>x.kind==="gate");process.stdout.write(rows[rows.length-1].candidateSha)' \
  .planning/phases/178-gate-re-freeze-close/evidence/178-EVIDENCE-MANIFEST.jsonl)
TAGGED=$(git rev-parse HEAD)
git status --porcelain -- . ':!.planning'        # must be empty
git diff --stat "$CAND" "$TAGGED" -- . ':!.planning'   # must be empty → tagged tree IS measured tree
git merge-base --is-ancestor "$CAND" "$TAGGED"  # exit 0
git show "$TAGGED":package.json                 # "version": "3.28.0"
git tag --list 'v3.28*'                         # must be empty (no reuse)
```
Note the divergence from 175: 175 tagged a `.planning`-only descendant (`f67c8f62`) of the candidate. **D-16 here says the tag goes on the pinned candidate itself** — so either `TAGGED == CAND` (commit nothing between the gate and the tag), or the plan adopts 175's descendant form and proves the non-.planning diff empty. Both are defensible; D-16's wording favours tagging `CAND`. **Pick one and state it** — the checker will look for the empty-diff proof either way.

### Publish verdict capture
```bash
gh run list --repo jmaillot/Projects-Studio --limit 10 \
  --json databaseId,event,headBranch,status,conclusion,displayTitle,createdAt
gh run view <id> --repo jmaillot/Projects-Studio --json status,conclusion,jobs
# record verbatim: run id, URL, status, conclusion, docker-publish job conclusion,
# image ghcr.io/jmaillot/projects-studio  (.github/workflows/ci.yml:134-168)
```

### SC4 verification (D-14 shape, to be confirmed against Open Question 1)
```bash
grep -nE '^(open|total):' .planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md
# expect: open: 0 / total: 11
grep -c '^    disposition: open$' .planning/milestones/v3.27-phases/175-.../175-REVIEW-DISPOSITION.md   # expect 0
grep -c '^- \[x\]' .planning/REQUIREMENTS.md   # expect 10 after QUAL-04 flips
grep -n '^- \[' .planning/REQUIREMENTS.md      # expect no unchecked requirement
# plus whatever disposition resolves 177-REVIEW-DISPOSITION.md (Open Question 1)
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Bare `v3.x` tag | `v3.x.0` (minor + patch component) | v3.26 | Semver pattern in `docker/metadata-action` needs three components or the image tag is skipped |
| Records-seal commit tagged, candidate cited | Candidate cited **and** tagged-tree empty-diff proof | 175 | "The published bytes are the measured bytes" becomes mechanically checkable |
| Hand-edited `package-lock.json` | `npm version --no-git-tag-version` only | Phase 121 (D-121-5) | Split-brain class closed |
| Claims of byte-identical copy-forward | Bounded claim ("the three ± delta lines … the file as a whole is not byte-identical") | 176 (WR-01) | Record accuracy: don't repeat v3.27's overstatement |

**Deprecated/outdated:**
- `.planning/phases/160-…/evidence/skip-reference/…` as a path from the repo root: it lives at `.planning/milestones/**v3.24-phases**/160-…/evidence/skip-reference/skip-multiset-33.txt` (archived). The instrument resolves it through `resolvePhaseDir` [VERIFIED: gate.mjs:83-92, 113]. Any plan that greps the un-archived path will fail.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Predicted quadruple for v3.28 is **3654 / 3620 / 0 / 34** (3648+6 / 3614+6 / 0 / 34), skip digest `7b68e6aa…` unchanged | Summary, Pitfall 1 | If a 176 case carries a skip or `pass` drifts, the prediction mismatches → SC1 fails → honest negative + owner checkpoint. **Must be re-derived per-file at execution, not taken from this doc.** |
| A2 | The 34-name skip multiset and its digest are unchanged since v3.27 | Pattern 3 | If a test file changed skip behaviour, the allowance needs new named deltas. 177's zero-test-byte attestation supports the claim; 176's prediction lists no skip additions. |
| A3 | SC4's `audit-open` scope is the ledgers D-14 names, with the 177 review rows needing some disposition but not necessarily "closed by fixing" | Critical Finding | Wrong scope → either an impossible plan (forbidden byte movement) or a false SC4 claim. |
| A4 | D-16 permits tagging `CAND` itself (no `.planning`-only descendant needed) | Code Examples | If the checker expects 175's descendant form, the pre-tag proof shape changes (still empty-diff either way). |
| A5 | `docker-publish` conclusion can be fetched within the session | Environment | If the CI queue stalls >~15 min, the verdict is recorded as "pending" and the phase stops honestly rather than fabricating. |

**Every item in this table needs user confirmation before it becomes a locked planning decision.**

## Open Questions (RESOLVED)

All four questions below were closed before planning; each carries a **Resolved:** line naming the decision or plan step that settles it. Nothing in this section is open at execution time — the plans read them as settled inputs, not as forks.

1. **How is SC4's `audit-open is structurally empty` correctly read, and what happens to the 6 open rows in `177-REVIEW-DISPOSITION.md`?**
   - What we know: `167-DISPOSITION-LEDGER.md` is TERMINAL (8 items); `175-REVIEW-DISPOSITION.md` is `open: 0 / total: 11`; REQUIREMENTS goes to 9/9 after QUAL-04 (the inherited `Coverage: 10/10` line is an arithmetic error — nine bullets, nine traceability rows — that 178-03 corrects); **but** 177 carries 3 major + 3 minor rows as `open`/`acknowledged-open`, and MAJ-01/02 require hardening `177-evidence/diagnostics/flk03-audit.mjs` (corrected: this is a `.planning/` path, outside the zone 177's zero-byte attestation measured — it is a tracked executable *evidence* artifact, not a product byte, which is why fixing it does not falsify that attestation).
   - What's unclear: whether "structurally empty" means "no open debt rows in the D-14-named ledgers" (passes) or "no `open` string anywhere in the phase records" (fails), and whether the milestone audit is 178's deliverable.
   - Recommendation: **owner question (blocking).** Options: (a) waive-with-reason all six in `178-GATE.md`, fix MAJ-03's false claim (`.planning` only), keep the validator untouched, declare SC4 scoped — *recommended, cheapest, honest*; (b) fix MAJ-01/02 (moves `177-evidence/` bytes, needs a byte-scope exception and re-attestation); (c) declare SC4 a `complete-milestone` deliverable and 178 satisfies only its ledger half.
   - **Resolved:** scope **(a)**, then upgraded by owner decision (2026-12-13) to fix rather than waive. Reading settled as "no open debt rows in the D-14-named ledgers, every row at a terminal honest disposition" — *not* "no `open` string anywhere in the phase records". Disposition: `flk03-audit.mjs` is hardened (MAJ-01/02 with the coupled MIN-03/MIN-04) in 178-01 task 1, MAJ-03's false archival claim corrected in 178-01 task 2, all seven 177 rows set terminal (`fixed`/`closed`, `0 open`) in the same task, and the emptiness re-counted on the record in `178-PREFLIGHT.md` §SC4 (178-01 task 3) and `178-GATE.md` §SC4 (D-14). The fix precedes the version bump so the gate measures the post-fix tree; it does not falsify 177's zero-byte attestation because the validator lives under `.planning/`, outside that attestation's zone (178-01 task 3 §Byte classification).

2. **Is the `v3.28-CLOSURE-RECORD.md` authored before or after the gate?**
   - What we know: D-23 says it is written in 178-02; D-17 says nothing product-side moves after the gate; the CHANGELOG link sweep means a CHANGELOG entry cannot cite a file that doesn't yet exist at the candidate commit.
   - What's unclear: whether the CHANGELOG `[3.28.0]` entry should link to the closure record at all.
   - Recommendation: no relative link to the closure record from CHANGELOG; name it in prose without a markdown link (the `[3.27.0]` section cites zero relative links — follow it).
   - **Resolved (D-23 + D-19):** the closure record is authored **after** the gate, in the 178-04 window, and pushed after the tag alongside the other `.planning` records; the CHANGELOG `[3.28.0]` section cites **zero relative links**, which 178-02 task 2 asserts mechanically (`grep -c ']('` over the new section must be 0). No CHANGELOG byte depends on a file that does not exist at the candidate commit.

3. **Does 178 repeat the sealed-evidence listing pair (`sealed-evidence.sha256` / `.post.sha256` + `cmp`)?**
   - What we know: 175 did (D-07/D-08; 1,273 files, aggregate `1bfb3fbc…`). D-06 here lists only `gate-raw/<SHA>/`, `skip-allowance.txt` and sha256 manifests — it does **not** name the sealed-listing pair.
   - What's unclear: whether the "sha256 manifests (append-only)" in D-06 means the manifest JSONL only, or the listing pair too.
   - Recommendation: do the listing pair anyway — it is cheap, read-only, and 177 already proved the archive untouched; it makes "no work moved bytes" mechanical rather than asserted.
   - **Resolved (D-06 read as including the listing pair):** the pair **is** done. 178-02's gate task sha256s every file under `.planning/milestones` into `evidence/sealed-evidence.sha256` *before* the run, again into `evidence/sealed-evidence.post.sha256` *after*, and `cmp`s them (silence = byte identity); 178-04 re-asserts the pair in its closing attestation. The sealed archive is read, never written — no expansion of scope, no new writing into prior-milestone trees (D-13).

4. **Does `.planning/agent-history.json` get `.gitignore`d in the candidate commit, or does the cleanliness predicate relax to "dirty only under `.planning/`"?**
   - Recommendation: add it to `.gitignore` in the candidate commit — it is a one-line, tag-bearing byte that makes the gate's own `git status --porcelain` assertion strict instead of qualified.
   - **Resolved in favour of the relaxed predicate:** the `.gitignore` route was **rejected, not deferred**. Editing `.gitignore` would be a second product-byte change outside this phase's boundary (D-01/D-17 admit exactly one: the `package.json` version bump), so `.planning/agent-history.json` stays untracked and the predicate is the qualified one — "dirty paths only under `.planning/`" — asserted in 178-02 step 1, with `git status --porcelain .planning/milestones/` empty as the compensating strictness (the sealed archive cannot be dirtied even though `.planning/` may be).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | suite + instrument (`engines: >=24`) | ✓ | v24.21.0 | — |
| npm | gate commands, `npm version` | ✓ | 11.19.0 | — |
| gh (authed `jmaillot`) | docker-publish verdict | ✓ | installed, keyring token | Only if unavailable: record "gh unavailable — verdict not fetched", stop honestly |
| git remote `origin` = `github.com:jmaillot/Projects-Studio.git` (ssh) | tag push | ✓ | — | — |
| `origin/main` | `--is-ancestor` / push target | ✓ (local `main` is **72 commits ahead** of `origin/main`) | — | — |
| Network (tag push + gh API) | release | ✓ (gh authed) | — | none — release cannot complete offline |

**Notes:** local `main` is 72 commits ahead of `origin/main` (`git rev-list --left-right --count origin/main...HEAD` → `0  72`), so the plan **must push the branch before the tag** — a tag push alone would leave GitHub's branch behind the release (175 precedent).

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** `gh` (fallback = honest "not fetched").

## Validation Architecture

`workflow.nyquist_validation` is not present in `.planning/config.json` → treat as enabled.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node --test` (built-in, Node 24), `--test-concurrency=2 --test-timeout=120000` |
| Config file | none — the runner is the `test` script in `package.json:21` |
| Quick run command | `node --test test/release-identity.test.mjs` (~1 s) |
| Full suite command | `npm test` (~576 s) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| QUAL-04 (SC1) | Gate quadruple measured == predeclared prediction, skip multiset reconciles, D-06 EMPTY | integration (instrument) | `node scripts/qualify/gate.mjs --run … ` then a node assertion over the manifest row (`exitCode===0 && allGreen && d06Attestation==="EMPTY" && tests/pass/fail/skip == predicted`) | ✅ instrument exists; row assertions must be written in the plan's `<verify>` |
| QUAL-04 (SC1) | Prediction predates the run | smoke | `git log --diff-filter=A --format=%ct -- 178-PREDECLARATION.md` < mtime of the manifest row / `authoredAt` < `observedAt` | ✅ pattern proven in 176 |
| QUAL-04 (SC2) | 4 version surfaces agree at 3.28.0 | unit | `node --test test/release-identity.test.mjs` | ✅ exists (literal must be edited in the same commit) |
| QUAL-04 (SC2) | Baseline rewritten in exactly 3 places | smoke | `grep -qF '3654 tests / 3620 pass / 0 fail / 34 skipped'` in `STATE.md` (and the observed figures), `178-GATE.md` re-frozen line, ROADMAP row `| 178. … | 2/2 | Complete |` | ❌ Wave 0 — assertion authored in 178-02 |
| QUAL-04 (SC3) | Tag on measured tree + publish success | smoke | pre-tag chain above; `gh run view <id> --json jobs` conclusion `success` | ✅ precedent 175-03 |
| QUAL-04 (SC4) | audit-open empty | smoke | grep/count over the named ledgers + 177 disposition resolution | ❌ Wave 0 — depends on Open Question 1 |

### Sampling Rate
- **Per task commit:** the task's own `<automated>` verify.
- **Per wave merge:** `node --test test/release-identity.test.mjs` (fast identity gate) — the full suite runs exactly ONCE, in the gate.
- **Phase gate:** the gate row + 178-02's record assertions; full suite green before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] Manifest-row assertion for the gate task (the 175-02 `<verify>` node snippet is the template — copy and change the expected quadruple + digest).
- [ ] `178-PREDECLARATION.md` — the prediction file itself (SC1 artifact).
- [ ] `evidence/skip-allowance.txt` — the three ± lines + a 178-pointed header.
- [ ] `178-GATE.md` receipt — **rendered by the instrument** via `--receipt`, not hand-written.
- [ ] `v3.28-CLOSURE-RECORD.md` — D-23.
- [ ] SC4 verification block (pending Open Question 1).
- No framework install needed.

## Security Domain

`security_enforcement` is not disabled (absent from config) → included.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V1 Architecture | yes (marginally) | The phase is a release procedure; no new attack surface. The constraint that matters is **supply chain**: zero installs. |
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | yes | `gh` token is keyring-backed (`gho_…`); never echo it into a record. `git push` over ssh to `github.com:jmaillot/Projects-Studio.git`. |
| V5 Input Validation | yes | The gate instrument validates its own inputs (flag values not starting with `--`, allowance lines parsed as `[+-]<count> <text>`, unnamed delta = refusal) [VERIFIED: gate.mjs:190-206, 293-310] |
| V6 Cryptography | no hand-rolling | sha256 digests via `node:crypto` only; never compute a digest by hand. |
| V11 Business Logic | yes | The tag rule itself is the control: `.planning`-only pushes exempt, anything else requires a tag. Getting this wrong (tagging a `.planning` descendant that isn't the measured tree) publishes unmeasured bytes — the one unrecoverable-action class in this repo. |
| V14 Configuration | yes | Preflight: the gate refuses to run in an instrumented environment (`NODE_OPTIONS` preloads, DB/backend opt-ins). |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Tag placed on an unmeasured tree | Tampering | Pre-tag check: `git diff --stat "$CAND" "$TAGGED" -- . ':!.planning'` empty + `merge-base --is-ancestor` |
| Partial 4-surface version bump shipping | Tampering | `npm version --no-git-tag-version` (atomic both lockfile fields) + `test/release-identity.test.mjs` asserts all four |
| Tag reuse / force-move | Tampering / Repudiation | `git tag --list 'v3.28*'` must be empty before tagging; AGENTS.md forbids reuse; failure path is a **new** release, never `-f` |
| Skip-allowance widened to make a red pass | Tampering | Instrument refuses any unnamed delta; ± sums must equal the observed diff exactly; the allowance file diff should be **only the `#` header** vs the 175 copy |
| Record overstatement (claiming byte-identity that `cmp` disproves) | Repudiation | Bound every copy-forward claim (v3.27 WR-01 lesson); copy `gh` output verbatim |
| Sealed archive mutated by a gate run | Tampering | Instrument refuses writes under `.planning/milestones/` without `--allow-archive-write`; never pass it |
| Secret leakage into a record | Information disclosure | Record only `gh`-printed ids/URLs/conclusions; never `env`, never the token |

## Sources

### Primary (HIGH confidence — read this session)
- `scripts/qualify/gate.mjs` — lines 1-64 (purpose, exit codes, CLI), 83-113 (`resolvePhaseDir`, `WRITE_ROOT`, `SKIP_REFERENCE_PATH`), 132-147 (`GATE_CMD_TIMEOUT_MS`, preflight constants), 186-228 (`parseArgs`, `preflightProblems`), 262-350 (multiset text/digest/reconcile), 636-646 (archive guard).
- `test/release-identity.test.mjs` — lines 1-94 (four-surface assertions, literal pin, append-only reason string, every-section link sweep).
- `package.json` — `version: 3.27.0`, scripts (`test`, `lint`, `format:check`, `build`), `engines.node >= 24`.
- `.github/workflows/ci.yml` — lines 3-6 (triggers `main` + `tags:['v*']`), 134-168 (`docker-publish`, `type=semver,pattern={{version}}` / `{{major}}.{{minor}}`, ghcr target).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-GATE.md` (39 lines, whole).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-PREDICTION.md` (whole, incl. the red-run-1 addendum).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-RELEASE.md` (whole, incl. tag-shape decision + publish confirmation).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-01-PLAN.md` (lines 79-92 bump task, 145 prediction method).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-02-PLAN.md` (gate task + verify snippet, lines 40-120).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-03-PLAN.md` (lines 25-172: pre-tag chain, push order, gh verdict, failure path).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/evidence/skip-allowance.txt` (whole).
- `.planning/milestones/v3.24-phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt` (33 names, whole).
- `.planning/phases/176-v3-27-debt-closure/176-PREDICTION.md` and `176-SUITE-RECORD.md` (whole).
- `.planning/phases/177-evidence-re-seal-housekeeping/177-ZERO-BYTE-ATTESTATION.md` (whole), `177-REVIEW-DISPOSITION.md` (whole), `177-VERIFICATION.md` (frontmatter + SC table).
- `.planning/milestones/v3.24-phases/167-integrated-qualification-ledger-closure/167-DISPOSITION-LEDGER.md` (status line).
- `.planning/milestones/v3.27-phases/175-integrated-gate-re-freeze-release/175-REVIEW-DISPOSITION.md` (frontmatter, `open: 0 / total: 11`).
- `.planning/STATE.md` (whole), `.planning/REQUIREMENTS.md` (whole), `.planning/ROADMAP.md` (§Phase 178, progress table, checkboxes), `CHANGELOG.md` (head + `[3.27.0]` section).
- `.planning/phases/178-gate-re-freeze-close/178-CONTEXT.md` (whole), `.planning/milestones/v3.27-phases/174-reopen-evidence-at-the-sealed-candidate/174-PREDECLARATION.md` (whole).
- `AGENTS.md` § Release tagging (rules 1–5).

### Secondary (MEDIUM confidence)
- `.planning/PROJECT.md:19`, `.planning/MILESTONES.md:22-64`, `.planning/RETROSPECTIVE.md:988-1044` — corroborate the v3.27 quadruple, digest, sealed-file count, and release verdict; not used as primary for any decision.

### Tertiary (LOW confidence)
- The derivation of A1 (3654/3620/0/34) is arithmetic over records, **not** a per-file `node --test` measurement at the current tree — this session did not run the suite. It is `[ASSUMED]` for planning purposes and must be re-derived before the predeclaration is written.

## Metadata

**Confidence breakdown:**
- Standard stack / mechanics: **HIGH** — the instrument, the tag rule, the CI wiring and the release procedure were all read from source this session, and a working precedent (175) exists with a recorded failure mode.
- Predicted quadruple: **MEDIUM** — the 176 deltas (+2 pass-token, +4 new eslint-config) are unambiguous and 177 moved zero test bytes, but the sum was not re-measured. Re-derive per file.
- SC4 / audit-open: **LOW / CONFLICTED** — six open rows exist in `177-REVIEW-DISPOSITION.md`; whether they are in scope is an unresolved owner decision.
- Pitfalls: **HIGH** — each one is a defect the repo has already paid for (175 run-1 red, 176 WR-01 overstatement, v3.16 broken links, Phase 121 lockfile split-brain).
- Environment: **HIGH** — node/npm/gh/git remote all probed this session; the 72-commit-ahead branch state is measured.

**Research date:** 2026-12-13
**Valid until:** 7 days (fast-moving: HEAD advances with every records commit, and the prediction is only valid for one specific tree).
