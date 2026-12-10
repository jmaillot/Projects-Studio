# Phase 167: Integrated Qualification & Ledger Closure - Research

**Researched:** 2026-12-09
**Domain:** Evidence-sealed qualification closure — ordinary gate green + append-only disposition ledger (Node 24 built-in test runner, eslint 10 flat config, prettier 3, Docker PG contrast)
**Confidence:** HIGH on every code/config/runtime fact below (all read or executed this session); MEDIUM on the recommended tooling shape (design judgement); two decisions are genuinely blocked on an owner call (flagged in `## Open Questions`).

## Summary

Phase 167 is not a feature phase — it is a **measurement and record-keeping phase with three code-adjacent hygiene jobs** (lint, format, carry-list fixes) that must all land *before* the tree is sealed. The research surfaced four facts that change the plan's shape compared with a naive reading of CONTEXT.md, and the planner must build the waves around them:

1. **The lint gate cannot reach green by "fixing all 118 in place" — 5 of the 10 erroring files are byte-attested evidence modules.** 100 of the 118 errors are `no-undef` on Node globals (`console` 56, `fetch` 12, `AbortSignal` 9, `setTimeout` 7, `Buffer` 6, `clearTimeout` 5, `setInterval` 2, `clearInterval` 2, `ReadableStream` 1). The repo's **own v3.23 precedent** for exactly this defect was to add explicit `node:` imports in-place (`import console from 'node:console'`, `import { setTimeout } from 'node:timers'`, …) — verified: the v3.23 diagnostics drivers are lint-clean with zero configured globals. But the same idiom applied to the 5 sealed Phase 162/165 modules would rewrite bytes that `launch.mjs`/`manifest.json` re-derive and refuse on. The reachable-green route is therefore a **one-block eslint config addition for `.planning/**/*.mjs` (node globals + `^_` ignore patterns, mirroring the existing `test/**/*.mjs` block)** plus in-place fixes for the 8 real findings in unsealed files (7 unused declarations, 1 dead store), plus a narrow allowance for 3 sealed-file identifiers. This contradicts CONTEXT's code-context line "eslint.config.js untouched" and needs an owner checkpoint.
2. **`npm run format:check` is currently RED on 5 files** (`CHANGELOG.md`, `export/restore.js`, `test/dependencies.test.mjs`, `test/restore-overwrite.test.mjs`, `test/upload.test.mjs`) — a QUAL-01 gate item that D-09/D-10 never mention. Two of those are *executed inputs* of the FLK-04/FLK-06 proofs, so formatting must happen in Wave 1, never after a proof run.
3. **All three proof lanes require full 20/20 requalification at the final candidate** under D-13's strict reading: every lane's pinned executed inputs changed after its proof ran. WAL-02 (161) proof ran 2026-12-07T19:06–19:59Z, then `db-adapter.mjs` changed at 20:39Z (d4f7b835) and the harness at 19:59Z (f00a317b). FLK-04 (163) proof ran 2026-12-08T09:35–09:37Z, then `server.js` + `test/restore-overwrite.test.mjs` changed at 11:00Z (f3649fc5) and again at 2026-12-09 (e7e71a9a). FLK-06 (164) proof ran 2026-12-08T15:21–15:23Z at `server.js` b9104722…, which is now 046a8d62… (166-01), and its preload hash moved 4e075e46… → 45ab0564…. Budget the phase for **120 first-attempt proof invocations (80 WAL incl. PG, 20 FLK-04, 20 FLK-06) + the PG contrast batch**, not for an audit-only pass.
4. **The suite baseline has drifted twice since the frozen text** (3384/3351/0/33 → 3389/3356/0/33 at 161 → 3426/3392/0/34 at 166, re-measured live this session as 3426/3392/0/34, exit 0). QUAL-01's frozen figures are stale by construction; D-05's re-freeze-at-gate-time is the only honest route. **D-06 as written cannot hold**: the skip delta is a *substitution*, not an addition — 163-05 retired one `pg matrix` cell and added two shape-specific ones, so the live multiset is frozen−1+2, all optional-backend. The allowance must name the substitution, and that is an owner amendment.

Everything else in the phase is transcription with strict conventions: the 167 ledger mirrors `159-LEDGER.md` row shape, the four owner receipts were already captured in CONTEXT (transcribe verbatim, never re-ask), and the WAL-02 retirement note is *already* receipted (`kind=receipt`, `signedBy: "owner @jmaillot (attributable interactive response)"`, `signoffTextVerbatim: "signed — retirement accepted as recorded"`, 2026-12-07T20:14:07.564Z) so 161-ROUTE-WAL-RETIREMENT.md §7's gating clause is satisfied and 167 may consume it.

**Primary recommendation:** Four waves as D-15 prescribes, with the hygiene wave **expanded** to include format + the eslint config decision, and with the proof requalification wave planned as a real execution (120 slots) rather than a paper audit. Put all tooling in `scripts/*.mjs` (never under `.planning/`, which is outside the lint config's node-globals surface and outside prettier). Seal only after every byte edit is committed; treat the seal as one-shot and make the ledger (docs-only) the sole post-seal change.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Ledger semantics for bounded negatives**
- **D-01:** QUAL-02's "every scoped item `fixed`" is amended (owner decision recorded in the ledger) to "every scoped item reaches a terminal honest disposition with exact-SHA proof". FLK-03 closes as **bounded-negative terminal** (162-DISPOSITION: 17/17 sealed cells, ~1465 boots, zero same-signature reds, cause unresolved, SC1 explicitly unmet) — no new hunt. D89-01 SC1–SC4 close as **terminal-unmet** with the sealed honest negative (single authorized re-capture run 4824914334, no-bundle PASSED on the real runner, SC1 not credited, nothing re-labelled) as the proof. No keep-open rows remain.
- **D-02:** The owner decision **consumes all three sealed triggers** at close: WAL-02 standing watch (retired), D89-01 reopenTriggerD89 (consumed), FLK-03 reopening trigger (consumed). None stay dormant.
- **D-03:** The honest-terminal reinterpretation is recorded by **amending requirement rows**: REQUIREMENTS.md FLAKE-01 row (currently an unchecked "is fixed root-cause" box) and the ENV-01/D89-01 row get terminal-honest wording with a dated owner-decision note; ROADMAP.md Phase 162 annotation gets an appended closure note (append, don't rewrite history). MILESTONES.md gets the closeout summary.
- **D-04:** "Exact-SHA proof" for bounded-negative rows = **cite the existing sealed digests** (162-DIAGNOSIS sha256, 165 sealed verdict, sealed hunt/budget accounting). No new sealing ceremony, no fresh per-row tree SHAs for negative rows. Fixed rows (WAL-02 fix `826488bc…`, FLK-04, FLK-06) cite their existing fix SHAs.

**Baseline re-baselining + skips**
- **D-05:** The suite baseline is **re-frozen at the final candidate's actual numbers** at gate time; QUAL-01's frozen-text figures (3384/3351/0/33) are amended in REQUIREMENTS.md to the re-frozen values. Multiset **identity** (captured fresh at the final SHA) replaces the frozen 33-name list as the gate criterion.
- **D-06:** Skip delta reconciles via a **named skip allowance**: the gate requires the multiset to be exactly {frozen-33 + the named environmental skip} (the optional-backend availability skip recorded in 166 deferred-items.md), with the environmental reason recorded. If the skip is absent at gate time, multiset = frozen 33 exactly.
- **D-07:** Final candidate = **the last commit of Phase 167's execution**, sealed with the seal-candidate record; `qualify --stage proof` exercises the 20/20 slots against that sealed candidate. Ordinary gate runs at that exact SHA.
- **D-08:** The **PG contrast batch (dual-engine D-01/D-02) must run** at the sealed candidate as part of QUAL-01 requalification; if it cannot run (no PG available), record `not exercisable` with the reason — never silently close (165's explicit instruction).

**Lint gate route**
- **D-09:** **Fix all 118 pre-existing lint errors in place** (`.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs`), NOT eslint-ignore. The batch carries a **Phase 166 D-02-style guard**: pre-edit SHA pin per file, grep diagnostics manifests/evidence for byte-seal digests of each path, receipt the lint-repair batch as post-seal hygiene in the 167 ledger. Any file found byte-sealed by a live seal is excluded from the fix batch and recorded honestly instead.
- **D-10:** Phase 166 review carry-list folded into 167 scope as small fixes before the gate: **MN-01** (real compose-tag guard replacing the vacuous one), **MN-02** (discriminating pass-token regression tests — must fail against the old `===` compare), **MN-04** (dedupe the 9th fakeSmtp copy), **MN-06** (correct DEPLOY.md "send refused" overstatement for notification kinds), **MN-07** (reconcile DEPLOY §10 recipe contradiction). **MN-03** (`server.js:9512` webhook test compare) stays documented pre-existing — outside the 5 named routes, owner already declined widening scope.
- **D-11:** The owner acknowledges **MJ-01** (passTokenOk fail-closed on empty/unset env token, tested at `04f02aee`) as intended semantics — recorded in the ledger, no behavior change.

**SC1 audit mechanics**
- **D-12:** Audit covers **four lanes**: WAL-02 (161, 80 slots), FLK-04 (163), FLK-06 (164), plus **165's retained bundles as audit-only**. Per slot: selector execution verified (exact named test ran exactly once — not skipped, wrapper-only, or zero-match), first-exit integrity, raw logs present; red→green causality checked per lane.
- **D-13:** If the audit finds a lane's executed inputs changed since its proof (e.g. Phase 166 edits after 161's WAL proof), **full 20/20 re-run** of that lane's proof batch at the final candidate — the strict reading of "changed executed inputs requalified". No differential shortcuts.

**Tooling placement**
- **D-14:** Gap-4 tools are **project-local scripts** (under `scripts/` or `test/` helpers, plus an npm `qualify` script) — milestone-specific qualification machinery, not generic GSD verbs; they live with the repo they qualify. **One plan builds all three** (seal-candidate record, proof-stage gate, retirement writer).

**Sequencing**
- **D-15:** **Four-wave pipeline**:
  - Wave 1: Gap-4 tooling + carry-list fixes (MN-01/02/04/06/07) + lint batch (guarded per D-09) — parallelizable.
  - Wave 2: seal candidate at final SHA → ordinary gate + skip multiset + D-06 attestation EMPTY.
  - Wave 3: SC1 audit + requalification (per D-12/D-13) + PG contrast batch (D-08).
  - Wave 4: append-only ledger close + retirement receipts transcription + requirement-row amendments (D-03).
  - Gate (SC2) must pass before ledger close (SC3/SC4) records "gate clean".

### Owner Receipts (captured 2026-12-09, verbatim transcriptions — executor does NOT re-ask)
- **WAL-02 standing watch: RETIRED.** Owner @jmaillot accepts the retirement as recorded (RETIRED-WITH-OPEN-CAUSAL-GAP, honest causal gap stated in 161-VERIFICATION §6); watch deactivated; 161-ROUTE-WAL-RETIREMENT.md consumed verbatim per its gating clause (append-only, receipt-gated `kind=receipt` row present).
- **D89-01 reopenTriggerD89: CONSUMED.** Owner accepts the sealed honest negative (run 48244914334, no-bundle PASSED on the real runner, SC1 not credited, nothing re-labelled); SC1–SC4 close terminal-unmet.
- **FLK-03 reopening trigger: CONSUMED.** Owner accepts the bounded negative (17/17 sealed cells, ~1465 boots, zero same-signature reds, two intact-control campaigns) as terminal; FLAKE-01 closes honest-terminal.
- **MJ-01 passTokenOk fail-closed semantics: ACKNOWLEDGED** as intended (empty/unset env → fail closed, all requests 404).

### the agent's Discretion
- Script naming/placement within `scripts/`, CLI shape of the qualify tooling, ledger row formatting — follow existing evidence/manifest conventions in the phase dirs.
- Which files the lint-fix batch excludes if seals are found (record each exclusion honestly).
- Internal structure of the SC1 audit report.

### Deferred Ideas (OUT OF SCOPE)
- CI tag-rule change (deterministic two-component `type=raw` pins so `:vX.Y` publish tags work) — recorded as observation in 166 (MJ-02 disposition), out of 167 scope; candidate for a future CI milestone.
- MN-03 (`server.js:9512` webhook test token `===` compare) — documented pre-existing, outside the 5 named routes; future hardening candidate if the pass-route family grows.
- WINDOWS.md fenced-JSON drift (165 deferred-items: table rows 16–18 disagree with JSON source) — pre-existing planning-bookkeeping drift, not a gate item; repair opportunistically if touched.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QUAL-01 | The full ordinary gate is clean on the final integrated candidate — suite baseline held or improved, lint/format/build green, D-06 attestation EMPTY (zero new flake signatures) | §Findings C (requalification deltas per lane), §Findings A (lint is 118 errors over 10 files with a 5-file seal conflict — owner decision required), §Findings B (format:check currently red on 5 files), §Findings D (baseline drift + skip multiset), §Architecture Patterns P1/P2/P3, §Environment Availability (docker + `postgres:17-alpine` already local → PG contrast exercisable) |
| QUAL-02 | The disposition ledger closes with every scoped item marked `fixed` with exact-SHA proof — no keep-open rows remain; WAL-02 watch and D89-01 trigger retired by owner decision recorded in the ledger | §Runtime State Inventory (the four retire/consume objects and their exact carriers), §Architecture Patterns P4 (verbatim-trigger + joined-receipt row), §Code Examples (159-LEDGER row shape, 161 receipt row, 162 route-receipt), §Findings E (ledger scope = all 8 v3.23 tracked items, not just the 5 open ones) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Gap-4 tooling (seal-candidate record, `qualify --stage proof`, retirement writer) | Repo-local Node CLI under `scripts/` (D-14) | Existing per-lane drivers under `.planning/phases/*/diagnostics/` (read-only reuse) | Must ship with the tree it qualifies; `scripts/**/*.mjs` is already lint-covered as Node ([VERIFIED: eslint.config.js:27]) while `.planning/**` is not — placing new tooling under `.planning/` would re-break the lint gate it is meant to prove |
| Ordinary gate measurement (suite, lint, format, build) | Local machine, uninstrumented, normal concurrency | — | 159/161/163/164 all measured this way; `npm test` already pins `--test-concurrency=2` ([VERIFIED: package.json:20]) |
| Proof requalification (80 WAL + 20 FLK-04 + 20 FLK-06 slots) | Lane harnesses executed locally | Disposable local Docker PG for the PG half of WAL + contrast | 161 used `postgres:17-alpine` (image already present locally); proof identity is SHA-bound and does not transfer across SHAs |
| Seal-candidate record | Git SHA + sha256 byte digests of executed inputs | — | No service tier; the seal is a declaration joined to git identity (D-07) |
| PG contrast batch (D-08, dual-engine) | Disposable Docker PG container | Local SQLite leg | 165's budget declared 6 PG contrast runs; the DSN must stay env-only and never printed (165 truth 31 / `assertRedacted` precedent) |
| Disposition ledger close (QUAL-02) | Append-only planning artifacts under `.planning/phases/167-*` | Cross-references into 161/162/163/164/165 evidence | Append-only discipline: never rewrite sealed upstream rows; append new receipts/digests only |
| Requirement/roadmap/milestone amendments (D-03) | `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/MILESTONES.md` | — | History rows are annotated, never rewritten; `MILESTONES.md` has no v3.24 section yet — 167 adds it at the top |

## Standard Stack

### Core (all already installed — **zero new dependencies**)

| Library / Tool | Version (verified this session) | Purpose | Why Standard here |
|---|---|---|---|
| Node built-in test runner (`node --test`) | Node v24.21.0 ([VERIFIED: `node --version`]) | Ordinary gate + every proof slot | The project's only test runner ([VERIFIED: package.json:20]) |
| eslint (flat config) | ^10.15.0 ([VERIFIED: package.json:33]) | Lint gate | `npm run lint` → `eslint .` ([VERIFIED: package.json:19]) |
| prettier | ^3.10.1 ([VERIFIED: package.json:36]) | Format gate | `npm run format:check` → `prettier --check .` ([VERIFIED: package.json:25]) |
| vite | ^8.3.8 ([VERIFIED: package.json:37]) | Build gate (`npm run build`, with `prebuild` i18n-scan) | Passed in 4 s during research |
| Docker + `postgres:17-alpine` | Docker 29.9.3; image `postgres:17-alpine` 424 MB present locally ([VERIFIED: `docker images`]) | WAL PG proof half + PG contrast batch (D-08) | 161's approved non-matrix PG vehicle; no pull needed |
| `pg` client | ^8.23.1 ([VERIFIED: package.json:41]) | PG DSN connections in harnesses | Already the project's PG driver |

### Supporting (existing in-repo machinery to reuse, not rebuild)

| Module | Path | Reusable capability (verified) |
|---|---|---|
| 164 upload driver | `.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs` | `seal-candidate` (one-shot candidate block), `capture --proof`, `audit proof --require-20-first-attempt --require-no-retries --require-selector-verified --require-tap-single-case --require-load-liveness --require-ledger-separation` ([VERIFIED: file lines 300-330, 3142-3170, 3311]) |
| 165 D89 driver | `.planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs` | `qualify --lane d89 --stage red|green` (sealed credit gate), `audit capture|ci|diagnosis|anchor|controls|contract|preflight|budget`, `reseal-manifest`, `record` ([VERIFIED: usage line 2495]) |
| 162 FLK-03 driver/launch/audit | `.planning/phases/162-*/diagnostics/` | `launch.mjs` re-derives `frozen-digests.json` before every sealed cell and refuses on `driver.mjs`/`capture.mjs` mismatch ([VERIFIED: launch.mjs:159-164]) |
| 163 FLK-04 proof ledger | `.planning/phases/163-*/evidence/proof-attempts.jsonl` | 21 intent + 21 outcome rows, `slotConsumed`, TAP `1/1/0`, `releaseBeforeDone` witness — the exact row vocabulary an audit reads ([VERIFIED: row keys attemptId/slotKind/slotConsumed/exit/tap]) |
| 161 WAL manifest | `.planning/phases/161-*/evidence/161-EVIDENCE-MANIFEST.jsonl` | 115 rows: `seal:1, decision:3, hunt:12, deviation:1, diagnosis:1, contrast:12, attestation:1, harness:2, proof:80, gate:1, receipt:1` ([VERIFIED: node parse]) |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|---|---|---|
| eslint config block for `.planning/**/*.mjs` (node globals) | In-place `import console from 'node:console'` in all 10 files (v3.23 precedent) | In-place is byte-clean and precedent-proven, but **2 files are hard-sealed** (`launch.mjs` refuses on digest mismatch) and a 3rd (`165/driver.mjs`) is bound to `manifest.json.driverSha256` — so in-place alone cannot reach lint-green. Use in-place only for unsealed files |
| New `scripts/qualify.mjs` aggregator | Extend 165's `driver.mjs` `qualify` verb | 165's driver is byte-sealed (`manifest.driverSha256 = 6c4655be…` matches the live file — verified); editing it breaks `reseal-manifest`/`audit preflight`. A new script that *reads* the sealed lanes is the only non-destructive route |
| New npm script `qualify` | Generic GSD verb | D-14 locks this: milestone machinery lives with the repo |

**Installation:** none. `npm install` must not run; zero pin moves (milestone house rule: zero new deps, zero DDL).

**Version verification:** every version above was read from the committed `package.json` or printed by the live toolchain this session; no registry lookup was needed because **no package is being added**.

## Package Legitimacy Audit

**Not applicable — this phase installs zero external packages.** No `npm install`, no pin moves, no new devDependencies; all tooling is repo-local Node ESM using `node:` built-ins plus the already-installed `pg` client. The Package Legitimacy Gate is therefore vacuous for this phase; the only "package" surface touched is `eslint.config.js` (already in-tree) and `package.json`'s `scripts` map (adding a `qualify` alias). If a plan ever proposes a new dependency, that is a scope violation of the milestone's zero-dependency rule and must be refused at plan-check.

## Architecture Patterns

### System Architecture Diagram

```
                       ┌──────────────────────────────────────────┐
  Wave 1 (bytes)       │ hygiene + tooling + carry-list fixes     │
                       │  • eslint route (config and/or in-place) │
                       │  • prettier --write on 5 red files       │
                       │  • MN-01/02/04/06/07                     │
                       │  • scripts/{seal-candidate,qualify,      │
                       │             retire}.mjs  (new)           │
                       └───────────────┬──────────────────────────┘
                                       │ commit (last byte edit)
                                       ▼
                       ┌──────────────────────────────────────────┐
  Wave 2 (seal)        │ seal-candidate @ final SHA               │
                       │  pins: full SHA, tree, executed-input    │
                       │  digests, node/platform, wall            │
                       └───────────────┬──────────────────────────┘
                                       │
        ┌──────────────────────────────┼───────────────────────────────┐
        ▼                              ▼                               ▼
┌───────────────────┐        ┌───────────────────┐          ┌──────────────────┐
│ ordinary gate     │        │ proof requal      │          │ PG contrast (D-08)│
│ npm test (3426+)  │        │ WAL 4×20 (sqlite  │          │ disposable        │
│ npm run lint (0)  │        │  + pg)            │          │ postgres:17-alpine│
│ format:check (0)  │        │ FLK-04 20         │          │ dual-engine D-01/ │
│ npm run build (0) │        │ FLK-06 20         │          │ D-02 batch        │
│ skip multiset ==  │        │ selector+exit+raw │          │ DSN env-only,     │
│   frozen ∪ named  │        │ per slot          │          │ redaction asserted│
│ D-06 EMPTY        │        └─────────┬─────────┘          └────────┬─────────┘
└─────────┬─────────┘                  │                             │
          │        qualify --stage proof aggregates:                  │
          │        20/20 per lane, one candidateSha, exit 0,          │
          │        selector executed exactly once, raw log hashed     │
          └────────────────────────────┬──────────────────────────────┘
                                       ▼
                       ┌──────────────────────────────────────────┐
                       │ Wave 4 (records only)                    │
                       │ 167-DISPOSITION-LEDGER.md (append-only)  │
                       │  • 8 rows, all terminal, exact-SHA proof │
                       │  • 4 owner receipts transcribed verbatim │
                       │  • 3 triggers retired/consumed           │
                       │ REQUIREMENTS / ROADMAP / MILESTONES amend│
                       └──────────────────────────────────────────┘
```

### Recommended Project Structure (new files only)

```
scripts/
├── qualify.mjs              # entry: `npm run qualify -- --stage proof|gate`
├── qualify/
│   ├── seal-candidate.mjs   # write-once candidate record (D-07)
│   ├── proof-gate.mjs       # 20/20 aggregate across lanes (D-12/D-13)
│   ├── pg-contrast.mjs      # D-08 dual-engine batch, DSN env-only
│   └── retire.mjs           # retirement/consumption writer (QUAL-02)
.planning/phases/167-integrated-qualification-ledger-closure/
├── 167-DISPOSITION-LEDGER.md      # the close (mirrors 159-LEDGER.md)
├── evidence/
│   ├── 167-SEAL.json              # candidate record (one-shot)
│   ├── 167-EVIDENCE-MANIFEST.jsonl# append-only rows
│   ├── sc1-audit.md               # per-slot audit report (D-12)
│   └── proof/<lane>/<slot>/       # fresh raw logs at the final candidate
└── 167-GATE.md                    # attempt receipt + skip multiset + D-06
```

> **Placement rule (hard):** tooling in `scripts/` (lint-covered as Node by `eslint.config.js:27`, and `.planning` is prettier-ignored so evidence never trips `format:check`). New `.mjs` under `.planning/` would be linted with **no** Node globals and would re-create the very 100 `no-undef` errors being closed.

### Pattern 1: Append-only evidence row (161/162/163/164/165 house style)

**What:** One JSONL row per attempt/decision, `kind`-tagged, hash-linked to a raw artifact, never rewritten; audits are verbs over these rows.
**When to use:** every gate, proof slot, seal, receipt, and retirement in 167.
**Example (verified shape from 161 manifest):**
```json
{"kind":"receipt","engine":"n/a","version":"n/a (joint owner sign-off — D-22)","machine":"local",
 "cohort":"joint-owner-signoff (addendum + evidence incl. 161-ROUTE-WAL-RETIREMENT.md)",
 "sha256":"e7086cd7…","artifact":".planning/phases/161-…/161-ROUTE-WAL-RETIREMENT.md",
 "signedBy":"owner @jmaillot (attributable interactive response)",
 "signoffTextVerbatim":"signed — retirement accepted as recorded",
 "timestamp":"2026-12-07T20:14:07.564Z"}
```

### Pattern 2: One-shot seal with zero post-seal byte edits

**What:** `seal-candidate` writes a candidate block **once**; re-running is forbidden; every later proof slot is judged against it.
**Why it matters here:** 164's review found the anti-pattern the hard way — sealing a digest of a file the same phase still had to edit made the surface non-operational ([CITED: 164-REVIEW.md:127]). 167's Wave 1 must therefore contain **every** byte edit, and the seal is Wave 2's first act.
**Rule for the planner:** the seal must pin only files that Wave 3–4 will not touch. Plans and the ledger are `.planning` docs → excluded from the non-planning drift check, which must be `git diff --exit-code <seal> HEAD -- . ':!.planning'` (161/159 precedent).

### Pattern 3: Lane requalification at the final candidate (D-13)

**What:** For each lane: re-run the lane's full predeclared batch (20 slots; 4×20 for WAL) on the sealed candidate, first attempt, no retry, selector-verified; then aggregate.
**Per-slot acceptance (verified vocabulary from 163/164):** `slotConsumed:true`, `attempt:1`, `exitCode:0`, TAP `tests:1 pass:1 fail:0 skipped:0`, named selector matched exactly once, `instrumented` as the lane requires, raw stdout/TAP retained with sha256.

### Pattern 4: Verbatim trigger + joined receipt (QUAL-02 close)

**What:** The ledger row for each retired/consumed trigger **quotes the trigger text verbatim** and joins the owner receipt to the existing sealed digest — exactly the 162 `kind=route-receipt` pattern (`decision=stop-branch-b`, joined to diagnosis sha256 `5224a279…`).
**Why:** D-02 consumes three triggers; a paraphrase would be indistinguishable from a rewrite. Verbatim is the only auditable form.

### Anti-Patterns to Avoid

- **eslint-ignore / `ignores` entry / disabling `no-undef`.** Owner explicitly overrode the recommended ignore route (D-09). Environment *declaration* (globals) and rule *configuration* with `^_` patterns are not ignores; a blanket rule-off is.
- **Re-sealing or rewriting a sealed upstream artifact.** Append-only: new digests live in the 167 ledger, never in 161/162/165 manifests.
- **Appending unknown row kinds into another phase's ledger.** 165's `LEDGER_KINDS` allowlist rejects foreign kinds (`[QUALIFICATION]: Set(['fix-green','proof-slot','qualify-verdict'])`, [VERIFIED: 165 driver.mjs:212-214]); write retirement receipts in the **167** ledger instead.
- **Running proofs before the last byte edit.** Any later edit to `server.js`, `db-adapter.mjs`, `export/restore.js`, the lane harnesses or the two proof test files voids the batch by D-13.
- **Blending cohorts.** 158 historical 40+4, 158 fresh 40, 161's 80, 167's new batch stay separate denominators (D-18 precedent).
- **Claiming lint green by scoping the command** (`eslint server.js …`) — owner rejected "scope the gate command".

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| 20/20 aggregate proof gate | A fresh counter script | `scripts/qualify.mjs` **reading** the existing row vocabularies + 164's `audit proof` bar set | `--require-20-first-attempt/--require-no-retries/--require-selector-verified/--require-tap-single-case/--require-load-liveness` already encode every SC1 acceptance the phase needs |
| Selector-execution verification | Custom TAP greps | The lane harnesses' own selector checks (`--test-name-pattern` + TAP `tests:1` check) and 165's `requireNamedCase` | Already proven across 161/163/164/165; re-implementing risks accepting a wrapper-only run |
| DSN redaction assert | New sanitizer | 165's `assertRedacted` idiom (grep every artifact + stdout for the canary DSN before sealing) | Truth 31 was never exercised in 165 — 167 exercises it; do not invent a second mechanism |
| SHA-pinned pre-edit guard (D-09) | Ad-hoc `sha256sum` calls in prose | The 166 D-02 recipe: pin pre-edit SHA, grep evidence/manifests for that digest, receipt post-edit digest | Already audited as the correct ceremony shape (166-PLAN-VERIFICATION W-4 tightened exactly this) |
| Skip-multiset identity | New normalization rules | 159/161's method: read the native spec footer, strip reporter prefix/timing, `LC_ALL=C sort`, sha256 the multiset | The digest `d5dc5eee…` is already the repo's canonical skip identity |

## Runtime State Inventory (ledger & trigger state)

This phase's "runtime state" is not code — it is **four governance objects that live outside the tree** plus one piece of suite state. Each must be addressed explicitly; leaving one blank is how a "closed" ledger gets re-opened.

| Category | Items found | Action required |
|---|---|---|
| Sealed triggers / watches (the objects SC4 retires) | (1) WAL-02 standing watch — carried in `161-ROUTE-WAL-RETIREMENT.md` §5/§6 and `159-LEDGER.md` WAL-02 row; **receipt row already exists** in `161-EVIDENCE-MANIFEST.jsonl` (`kind=receipt`, 2026-12-07T20:14:07.564Z). (2) `reopenTriggerD89` — sealed in `.planning/phases/165-…/diagnostics/manifest.json` → `reopenTriggerD89` key, wording "the next discriminating bundle from either restore family reopens the record". (3) FLK-03 reopening trigger — `162-DISPOSITION.md` §5 (verbatim, sealed in `162-CONTRACT-ADDENDUM.md`). | Append one `kind=retirement`/`kind=receipt` row **per trigger in the 167 ledger**, quoting the trigger verbatim and joining the owner receipt + the existing sealed digest (D-02/D-04). Do **not** write into 162/165 manifests (their audits reject foreign kinds). |
| Stored data | None — no database, no datastore holds phase-167 state. Verified: no `data/` mutation planned; all evidence is file-based JSONL. | None. Record explicitly as "none". |
| Live service config | GitHub Actions: `d89-diagnosis` + `d89-proof.yml` are **dispatch-only** and inert on push/PR/tag ([VERIFIED: 165-VERIFICATION truth 8/11]). No workflow change is in 167 scope; `ci.yml` must not be edited (the 165 `allowlist-deviation` precedent exists, but 167 has no need). | None — do not touch workflows. Note in the ledger that the dispatch venues stay dormant, not retired. |
| OS-registered state | None. No launchd/systemd/pm2/Task Scheduler entries reference this milestone. | None. |
| Secrets / env vars | `POSTGRES_TEST_URL` (PG contrast + pg-matrix), `MINIO_TEST_URL`/`VSFTPD_TEST_URL`/`SAMBATEST_URL`/`SAMBATEST_SMB3_URL` (must stay **unset** for the ordinary gate), `GSD_WAL_TRACE*` (unset for the gate; set for WAL proof slots). | Gate preflight asserts all opt-ins absent and `GSD_WAL_TRACE*` unset; contrast asserts the DSN is never printed. |
| Build artifacts | `dist/` is build output (gitignored; `prebuild` runs i18n-scan). Verified: repo stayed clean after `npm run build`. | None — never commit `dist/`. |
| Suite state (skips) | Live skip count is **34**, not the frozen 33; 166 recorded the delta as environmental (optional-backend availability) and "no skips added". | D-05/D-06: capture the multiset fresh at the final SHA, name the allowance, record the reason, then amend QUAL-01's figures. |

## Findings (A–F)

### Finding A — The lint gate: 118 errors, 10 files, and a 3-finding seal collision

`npm run lint` (`eslint .`, [VERIFIED: package.json:19]) is **RED on the live tree (HEAD `598c9152`, clean worktree): 118 errors, 0 warnings, 10 files**, all under `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs` [VERIFIED: live `npm run lint` + `eslint -f json` this session].

| Rule | Count | Identifiers |
|---|---|---|
| `no-undef` | 100 | `console` 56, `fetch` 12, `AbortSignal` 9, `setTimeout` 7, `Buffer` 6, `clearTimeout` 5, `setInterval` 2, `clearInterval` 2, `ReadableStream` 1 |
| `no-unused-vars` | 17 | 7 `_`-named (cleared by an ignore pattern), 7 real in unsealed files, 3 real in sealed 162 modules (see below) |
| `no-useless-assignment` | 1 | `164/upload-preload.mjs:159` `issuedRow` |

**Root cause is configuration, not code.** The flat config grants `globals.browser` to `files: ['**/*.js']` ([VERIFIED: eslint.config.js:8-10]) and `globals.node` only to an enumerated list that includes `'scripts/**/*.mjs'` and `'test/**/*.mjs'` — and **not** `.planning/**` ([VERIFIED: eslint.config.js:16-32]). `npx eslint --print-config` on both a `.planning` diagnostics driver and a milestones driver reports `globals count 0` [VERIFIED: live]. So every Node built-in in those files is undefined-by-configuration. Note `.mjs` never matches `**/*.js`, so no block in the file currently gives `.mjs` any globals outside that list.

**The repo's own precedent for this defect is imports, not globals.** The v3.23 diagnostics drivers are lint-clean with **zero configured globals** because they import the built-ins explicitly — `import console from 'node:console'; import process from 'node:process'; import { clearTimeout, setTimeout } from 'node:timers';` ([VERIFIED: `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs:35-37`]; `npx eslint` on that file exits 0 with `errorCount: 0` [VERIFIED: live]). That idiom is byte-safe only where the file is not attested.

**The seal collision.** Five of the ten erroring files are evidence-attested, and they carry 71 of the 118 errors:

| File | Errors | Seal | Enforced where |
|---|---|---|---|
| `162/diagnostics/driver.mjs` | 15 | `frozen-digests.json.driverSha256` (`d23f4eec…`) | **HARD**: `if (frozen.driverSha256 !== d) problems.push('FROZEN DIGEST MISMATCH: driver.mjs changed after calibration — refusing (sealed module)')` ([VERIFIED: launch.mjs:160-161]) |
| `162/diagnostics/capture.mjs` | 1 | `frozen-digests.json.captureSha256` (`fbb1ec75…`) | **HARD**: same refusal shape for `capture.mjs` ([VERIFIED: launch.mjs:162]) |
| `162/diagnostics/audit.mjs` | 33 | `frozen-digests.json.auditSha256` (`b9633d22…`) | **Soft only**: the comment at [VERIFIED: launch.mjs:154-156] reads `audit.mjs digest: recorded, not equality-asserted (it is the declared expansion module — see frozen-digests.json note + audit header)`; live digest is `0894771b…`, already ≠ the frozen value |
| `162/diagnostics/launch.mjs` | 15 | no self-pin, but **digest-recorded**: every sealed hunt row carries `"launchModuleSha256":"3bd53b7e…"`, which equals the live file [VERIFIED: `sha256sum` vs `162/evidence/hunt.jsonl`] | nothing asserts it; correspondence is evidence-level |
| `165/diagnostics/driver.mjs` | 7 | `manifest.json.driverSha256` (`6c4655be…`) — **live file matches exactly** [VERIFIED: `sha256sum` + `manifest.json`] | `reseal-manifest` / `audit preflight`, not a launch refusal |

Live-state check this session: `162/driver.mjs` = `d23f4eec…` and `162/capture.mjs` = `fbb1ec75…` **match** `frozen-digests.json` exactly, so the hard gate currently passes; `162/audit.mjs` = `0894771b…` ≠ the frozen `b9633d22…` (already drifted, soft); `165/driver.mjs` = `6c4655be…` matches its manifest. Consequently: editing `driver.mjs`/`capture.mjs` permanently breaks the FLK-03 instrument's reproducibility; editing `audit.mjs` breaks its correspondence with the `auditModuleSha256AtLaunch: "0894771b…"` value recorded in the sealed hunt rows; editing `launch.mjs` breaks the same correspondence for `launchModuleSha256`. **None of the five need editing**: all 15 of `launch.mjs`'s and all 7 of `165/driver.mjs`'s errors are `no-undef`, and `162/audit.mjs` is 32 `no-undef` + 1 unused (`CASE_NAME`) — the globals block alone clears 54 of those 55, leaving only the one soft-sealed dead declaration.

**Empirical arithmetic for the reachable-green route.** A probe config adding only `.planning/**/*.mjs` → `globals.node` plus the `^_` ignore family (`argsIgnorePattern`, `varsIgnorePattern`, `destructuredArrayIgnorePattern`, `ignoreRestSiblings`) drops the tree from **118 → 11** errors [VERIFIED: live `npx eslint --config /tmp/opencode/eslint-probe.mjs .planning/phases/16*/diagnostics -f json`]. Decomposition: the globals block removes exactly the 100 `no-undef`; the ignore family removes 7 `_`-named leftovers; **11 remain**:

| File | Line | Rule | Message (verbatim) | Sealed? |
|---|---|---|---|---|
| 162 `audit.mjs` | 40 | no-unused-vars | `'CASE_NAME' is assigned a value but never used.` | soft |
| 162 `capture.mjs` | 34 | no-unused-vars | `'fileURLToPath' is defined but never used.` | **HARD** |
| 162 `driver.mjs` | 47 | no-unused-vars | `'RAW_ROOT' is assigned a value but never used.` | **HARD** |
| 163 `driver.mjs` | 589 | no-unused-vars | `'requireIdentity' is defined but never used.` | no |
| 163 `driver.mjs` | 1011 | no-unused-vars | `'ledger' is assigned a value but never used.` | no |
| 164 `capture-upload.mjs` | 72 | no-unused-vars | `'destroy' is assigned a value but never used.` | no |
| 164 `driver.mjs` | 993 | no-unused-vars | `'testFileUnchangedSinceBaseline' is assigned a value but never used.` | no |
| 164 `driver.mjs` | 1162 | no-unused-vars | `'attemptId' is defined but never used.` | no |
| 164 `driver.mjs` | 1162 | no-unused-vars | `'model' is defined but never used.` | no |
| 164 `driver.mjs` | 1364 | no-unused-vars | `'procExitRow' is assigned a value but never used.` | no |
| 164 `upload-preload.mjs` | 159 | no-useless-assignment | `The value assigned to 'issuedRow' is not used in subsequent statements.` | no (but see Finding C) |

[VERIFIED: live probe output, verbatim messages]. The 8 unsealed findings are all genuinely dead declarations — deletable with zero behaviour change (the preload's is a dead store at a single line).

So the only arithmetic that reaches `eslint .` exit 0 without touching sealed bytes is: **globals block (100) + `^_` rule config (7) + 8 in-place deletions + a named per-file, per-symbol exemption for the 3 sealed dead declarations**. D-09's own clause — *"Any file found byte-sealed by a live seal is excluded from the fix batch and recorded honestly instead"* — is the authority for the last term; the exemption is a declaration in `eslint.config.js` (e.g. a block for those three paths with `varsIgnorePattern: '^(CASE_NAME|RAW_ROOT|fileURLToPath)$'` and a comment citing the seal digests), **not** an `ignores` entry and **not** a rule turned off. This still edits `eslint.config.js`, which 167-CONTEXT's code context calls untouched — hence it is an owner checkpoint (see Open Questions Q1).

### Finding B — `format:check` is already RED, on five files, and two of them are proof inputs

`npm run format:check` (`prettier --check .`, [VERIFIED: package.json:25]) fails on **5 files**: `CHANGELOG.md`, `export/restore.js`, `test/dependencies.test.mjs`, `test/restore-overwrite.test.mjs`, `test/upload.test.mjs` [VERIFIED: live run]. QUAL-01 requires a green format gate; D-09/D-10 never mention it, so the planner must add it explicitly.

Two of the five are **executed inputs of the lanes being requalified**: `export/restore.js` (FLK-04's product surface, pinned as `productSha256`), `test/restore-overwrite.test.mjs` (FLK-04's test file, also in `PRODUCT_FILES` [VERIFIED: 163 driver.mjs:77-78]) and `test/upload.test.mjs` (FLK-06's `uploadTestSha256`, pinned `47abea18…` [VERIFIED: 164 pins.json]). Reformatting them **changes their sha256** — so formatting must be a Wave-1 act, before any seal and before any proof slot; never after.

`.prettierignore` already excludes `.planning`, `.gsd`, `dist`, `node_modules`, `package-lock.json`, `public/sw.js`, `src/lib/timezones.js`, `docs`, `README.md` [VERIFIED: `.prettierignore` read]. Consequences the plan must respect: (a) new evidence files under `.planning/` can never trip `format:check`; (b) the MN-06/MN-07 `docs/DEPLOY.md` edits are prettier-exempt but are **pinned by `test/oidc-docs.test.mjs`'s §19 snippet contract** — edit prose only, never the snippet.

### Finding C — All three lanes need requalification, and only two of them can be re-run as-is

**Every lane's pinned executed inputs moved after its proof ran.** The deltas are not marginal:

| Lane | Proof ran | Inputs changed after | Pin then → live now |
|---|---|---|---|
| WAL-02 (161) | 2026-12-07T19:06–19:59Z, 80 rows | `db-adapter.mjs` @21:39Z (`d4f7b835`); `test/wal-visibility-trace.test.mjs` @20:59Z (`f00a317b`) | `db-adapter.mjs` `ebe9a654…`; `wal-visibility-trace.test.mjs` `bc6056fe…` |
| FLK-04 (163) | 2026-12-08T09:35–09:37Z, 1 reference + 20 slots | `server.js` `c565b348…`→`ec95df79…`→`046a8d62…` (`f3649fc5`, `e7e71a9a`); `export/restore.js` `8a535b0a…`→`1ddee333…` (`89e919e4`); `test/restore-overwrite.test.mjs` `13e30bac…`→`9e8e1f67…` (`f3649fc5`) | all four drifted |
| FLK-06 (164) | 2026-12-08T15:21–15:23Z, 20 slots | `server.js` `b9104722…`→`046a8d62…` (`e7e71a9a`); `test/upload.test.mjs` `47abea18…`→`e91f2224…` (`e9f33a2a`); preload `4e075e46…`→`45ab0564…` | all three drifted |

[VERIFIED: `git log -1 --format=%cI` on each path; `sha256sum` of each file this session; pinned values read from 161 manifest proof rows, 163 proof rows (`productSha256`, `preloadSha256` `5dd5a07d…` — the **only** pin that still matches), and 164 `pins.json`.]

D-13's strict reading therefore fires for all three lanes: **full 20/20 re-runs**, not differential audit. Budget 80 (WAL: SQLite/WAL-SEQ, SQLite/WAL-PAIR, PG/WAL-SEQ, PG/WAL-PAIR — 4 cohorts × 20 [VERIFIED: distinct `batch` values in the 161 manifest]) + 20 (FLK-04) + 20 (FLK-06) = **120 first-attempt slots**, plus the PG contrast batch.

**But the FLK-06 harness refuses to run at any later SHA.** `pinsCheck()` compares `PRODUCT_FILES` against the **candidate block** when present ([VERIFIED: 164 driver.mjs:216-227]), and the block pins `server.js` at `b9104722…` while the tree is `046a8d62…` → `sha256 mismatch against the sealed candidate block — integrity gate refuses (T-164-01)`. `seal-candidate` is one-shot: the block's own `sealedBy` text is `driver.mjs seal-candidate (post-fix pin protocol, 164-04) — written once, never silently rewritten` [VERIFIED: `164/diagnostics/pins.json`]. `anchorCheck()` refuses on the same drift. This is exactly the contradiction 164's own review flagged ([CITED: `.planning/phases/164-flk-06-upload-completion-cleanup/164-REVIEW.md:127`]).

**FLK-04 is re-runnable as-is.** `baselineIntegrityProof()` asserts *clean product bytes* and, per its own header, `No candidate-pin equivalence bar: the corrected bytes ARE the candidate.` ([VERIFIED: 163 driver.mjs:1222-1226]) — it records `productSha256` without comparing them to a pin, and its only hard engine gate is SQLite-only (`DB_URL`/`PG*` presence refuses). Its preload `reader-preload.mjs` is unmodified (`5dd5a07d…` = the pin in every proof row).

**WAL-02 has no driver gate at all.** There is no `161-*/diagnostics/` directory; the proof rows carry a literal `recipe` string — e.g. `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=1 GSD_WAL_TRACE_HELD_MODE=tx GSD_WAL_TRACE_HOLD_MS=0 GSD_WAL_TRACE_OUT=<fresh-abs-path> node --test test/wal-visibility-trace.test.mjs` and the PG variant with `GSD_WAL_TRACE_BACKEND=pg GSD_WAL_TRACE_PG_URL=<env-secret>` [VERIFIED: 161 manifest proof rows]. Replay is a shell invocation, not a driver call.

**Planning consequence (the single most important one).** 167 cannot delegate the FLK-06 requalification to 164's driver. D-14's repo-local qualify tooling must own that lane's slot execution — spawn `node --test --test-name-pattern="uploadTooLarge 413" test/upload.test.mjs` with `NODE_OPTIONS=--import <164 upload-preload.mjs>` (the identical instrumentation vehicle, [VERIFIED: 164 driver.mjs:701,721]) 20 times, record `attempt:1`, TAP `tests 1 / pass 1 / fail 0`, the preload/tree digests it ran against, and retain the raw log — a 167-owned attestation against the 167 candidate, leaving 164's sealed instrument untouched. For FLK-04 the 167 runner should either drive 163's driver (permitted) or reproduce the same argv (`--test-name-pattern=<CASE_LOCK> test/restore-overwrite.test.mjs`, [VERIFIED: 163 driver.mjs:193]) so all four lanes emit one uniform row shape.

### Finding D — The baseline has drifted twice; the frozen QUAL-01 figures are stale by construction

| Where | tests / pass / fail / skip | SHA |
|---|---|---|
| Frozen bar quoted by 161's gate row (`STATE.md:42`, candidate `7a6eb2a4`) | 3384 / 3351 / 0 / 33 | `7a6eb2a4` |
| 161's own gate row | **3389 / 3356 / 0 / 33** (delta `+5 tests / +5 pass` = the 5 verdict-parity units added by 161-04) | `eec55ca2` |
| 166's live measurement | **3426 / 3392 / 0 / 34** | (166 head) |
| **Live, this session** (full `npm test`, exit 0, 536.7 s) | **3426 / 3392 / 0 / 34**, `suites 18`, `cancelled 0`, `todo 0` | HEAD `598c9152`, clean tree |

[VERIFIED: 161 gate row parsed verbatim: `"candidateSha":"eec55ca218a38c632517ba6cd5588aa9f00eb26f","tests":3389,"pass":3356,"fail":0,"skip":33,"exitCode":0,"digest":"d5dc5eee…","d06Attestation":"EMPTY","hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0 (incl. prebuild i18n-scan)"}`; the live row is this session's `npm test` footer (`ℹ tests 3426 / ℹ pass 3392 / ℹ fail 0 / ℹ skipped 34 / EXIT=0`); the 166 figures are [CITED: `.planning/phases/166-hardening-carried-debt/166-VERIFICATION.md`].]

Two facts the planner should carry: (1) **the lint regression is post-161** — at `eec55ca2` the gate recorded `lint: exit 0` because the 162–165 diagnostics did not exist yet; the 118 errors are a downstream cost of those instruments, which is why the honest fix route (Finding A) matters more than the count. (2) The suite itself is **green and stable** at 3426/3392/0/34 — the same numbers 166 measured, so no test regressed since.

**The skip delta is a substitution, not an addition — D-06 as written is unsatisfiable.** The sealed reference `160-…/evidence/skip-reference/skip-multiset-33.txt` re-sorts to exactly `d5dc5eee…` [VERIFIED: `LC_ALL=C sort` + `sha256sum` of the committed file]. Diffing that file against the 34 live skip names captured from this session's run:

| Change | Name |
|---|---|
| **− 1 (retired)** | `pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)` |
| **+ 2 (added)** | `pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg` · `pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale` |

[VERIFIED: `comm -13`/`comm -23` of the sealed 33-name file vs the live 34-name set; the two additions are the cells introduced by `04cbe727` `feat(163-05): PG sweep cells model the real crash shapes + tokenRequired locale entries (task 3)`.] All three are optional-backend (`pg`) skips, so 166's "environmental, no skips added" is right about *166* and wrong about the *delta*: 163-05 replaced one pg cell with two shape-specific ones. D-06's "exactly {frozen-33 + the named environmental skip}" therefore **cannot be satisfied** — the honest allowance is a named **substitution** (−1 retired cell, +2 added cells, each named with its reason), recorded as a D-06 amendment. The comparable re-frozen multiset digest for the gate is `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` (plain `LC_ALL=C sort` of the 34 names — the same method that reproduces the sealed 33 digest byte-for-byte) [VERIFIED: computed this session]. The gate must still recompute both the quadruple and the multiset at its own sealed candidate; the 3426/3392/0/34 and `7b68e6aa…` figures are the expected values at HEAD `598c9152`, not a licence to skip the capture.

### Finding E — The ledger's scope is eight items, and one owner receipt already exists in sealed form

`159-LEDGER.md` is the shape to mirror; the v3.23 disposition set is **eight** tracked items ("each unexplained nonmatching red gets its own exception row there (signature, stage, SHA/attempt/evidence and disposition), separate from the eight" [CITED: `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-01-PLAN.md:84`]). 167 must close all eight, not only the five with open rows, and reuse 159's gate attempt-receipt table + D-06 attestation section rather than inventing a layout.

**The WAL-02 retirement receipt is already sealed and must not be re-asked.** `161-EVIDENCE-MANIFEST.jsonl` holds `kind: "receipt"`, `cohort: "joint-owner-signoff (addendum + evidence incl. 161-ROUTE-WAL-RETIREMENT.md)"`, `sha256: "e7086cd7…"`, `signedBy: "owner @jmaillot (attributable interactive response)"`, `signoffTextVerbatim: "signed — retirement accepted as recorded"`, `timestamp: "2026-12-07T20:14:07.564Z"` [VERIFIED: parsed from the manifest this session]. Note `161-ROUTE-WAL-RETIREMENT.md` §7 still reads `Pending: the receipt row (`kind=receipt`, sha256-hashed, covering the addendum + evidence …` and its gating clause says `… that receipt; Phase 167 must not consume it before the receipt row exists.` ([VERIFIED: `161-ROUTE-WAL-RETIREMENT.md:105,108`]) — the receipt was appended by a later commit (`25e21e82`, `evidence(161-05): joint owner sign-off receipt — WAL-02 retirement accepted (D-22)`), so the condition is satisfied and the note text may be left as history. 167 transcribes the receipt and cites the commit; it does not edit the note.

The other two triggers are sealed in place and quotable: `reopenTriggerD89` lives in `165/diagnostics/manifest.json`; the FLK-03 reopening trigger is `162-DISPOSITION.md` §5, sealed into `162-CONTRACT-ADDENDUM.md`. Neither target ledger accepts foreign row kinds — 165's `LEDGER_KINDS` allows `[QUALIFICATION]: new Set(['fix-green', 'proof-slot', 'qualify-verdict'])` and `[EVIDENCE_MANIFEST]: new Set(['seal'])` [VERIFIED: 165 driver.mjs:212-214], and a wrong-file row is a **repudiation fault**. Retirement receipts therefore go in the **167** ledger only.

### Finding F — The SC1 audit reads four different row vocabularies; the checks are mechanical

The lane evidence is structurally heterogeneous, and the audit must enumerate per lane rather than assume one schema:

| Lane | Carrier | Rows | Per-slot fields the audit must read |
|---|---|---|---|
| WAL-02 | `161/evidence/161-EVIDENCE-MANIFEST.jsonl` | `seal 1, decision 3, hunt 12, deviation 1, diagnosis 1, contrast 12, attestation 1, harness 2, proof 80, gate 1, receipt 1` | `batch, attempt, engine, version, machine, cohort, sha256, stdoutSha256, stderrSha256, artifact, recipe, exitCode, durationSec, classification, operands{identityComplete, fresh, writer, held{…}, backend}, timestamp` |
| FLK-04 | `163/evidence/proof-attempts.jsonl` | `session 1, intent 21, outcome 21` (1 reference `slotConsumed:false` + slots 1..20 `countsToward:"proof budget (D-10) slot N/20"`) | `attemptId, sessionId, slotKind, slotConsumed, wall, exit{code,durationMs}, tap{matched, summary{tests,pass,fail,cancelled,skipped,todo}}, countsToward` |
| FLK-06 | `164/evidence/proof-attempts.jsonl` | `proof-reference 1, proof-declaration 1, proof-intent 20, proof-outcome 20, proof-load 1` | `attemptId, slot, attempt, selector ("uploadTooLarge 413"), slotConsumed, countsToward, exitCode, tap, rawTail, stderrTail, instrumented, seamStages, missingStages, fixContractOrderHolds, attest{serverJsSha256, uploadBinaryRegionSha256} ` |
| D89-01 | `165/evidence/{d89-attempts.jsonl, 165-EVIDENCE-MANIFEST.jsonl, recapture/, regrade/, ci/, raw/}` | audit-only (D-12) | the sealed honest negative + `recapture-*` rows |

[VERIFIED: each ledger parsed this session; field lists are the keys of the first row of each kind.] The four acceptance checks D-12 names map cleanly: **selector executed exactly once** → `tap.summary.tests===1 && pass===1 && fail===0` (163/164) or the named-case check in 161's `operands`; **first-exit integrity** → `attempt===1`, no `replaced`/`retryOf`, `exitCode===0`, slots 1..20 each exactly once (164's own `audit proof --require-20-first-attempt --require-no-retries` already encodes this [VERIFIED: 164 driver.mjs:3144-3170]); **raw logs present** → every row's `artifact`/`rawTail` resolves and its sha256 re-matches; **red→green causality** → 163 `releaseBeforeDone`, 164 `fixContractOrderHolds`, 161 `operands.held.afterTxEnd===1` with `fresh===1`.

## Common Pitfalls

### Pitfall 1: Editing a sealed or one-shot instrument to make a gate green
**What goes wrong:** The lint fix rewrites `162/driver.mjs` or `162/capture.mjs`, and `launch.mjs` thereafter refuses every sealed cell with `FROZEN DIGEST MISMATCH … refusing (sealed module)`; or someone re-runs 164's `seal-candidate`, silently replacing the identity the sealed 20/20 proof was judged against.
**Why it happens:** Lint is scoped to the file, not to the attestation graph; the seal is invisible from inside the file.
**How to avoid:** Wave 1 edits only unsealed files; sealed findings are exempted at config level and receipted (Finding A). No verb that writes a `candidate`/`frozen` block may be re-run — hard `fails_when` on any diff to `162/evidence/frozen-digests.json`, `164/diagnostics/pins.json`, or any `manifest.json`.
**Warning signs:** `launch.mjs` exit 1 with `FROZEN DIGEST MISMATCH`; `git status` showing a modified `pins.json`.

### Pitfall 2: Any byte edit after the seal
**What goes wrong:** A formatter pass, a doc tweak inside a pinned input, or a "tiny" harness fix lands after `seal-candidate` and silently voids 120 proof slots.
**Why it happens:** D-07 seals a SHA; the phase keeps working for another two waves.
**How to avoid:** The seal is Wave 2's first act, after **every** byte edit is committed. Drift check is `git diff --exit-code <sealSha> HEAD -- . ':!.planning'` (161/159 precedent — planning artifacts are the only allowed post-seal change).
**Warning signs:** proof rows whose `attest` digests differ from the seal; a dirty worktree during a proof wave.

### Pitfall 3: Formatting an executed input after its lane ran
**What goes wrong:** `prettier --write test/upload.test.mjs` changes `uploadTestSha256`, and FLK-06's session is void; worse, running format after the seal voids everything.
**Why it happens:** `format:check` is red on 5 files and is the last thing anyone looks at.
**How to avoid:** Prettier runs in Wave 1, in the same commit batch as the lint fixes and the carry-list fixes, and its `git diff` is reviewed for single-line/intent-only changes.
**Warning signs:** `test/upload.test.mjs` or `test/restore-overwrite.test.mjs` modified in a commit dated after the seal.

### Pitfall 4: Attributing a green proof run to a lane whose instrument has changed
**What goes wrong:** Re-running FLK-06 with a *new* preload digest and calling it "the same 20/20" conflates instrument and evidence.
**Why it happens:** the preload carries one lint error, so fixing lint necessarily changes `upload-preload.mjs` (`45ab0564…`).
**How to avoid:** Record the new preload digest in the 167 seal and in every new row's `attest`; keep the cohort label distinct (`167 requalification`), never merged into 164's 20; re-run `driver.mjs selftest preload` after the edit to prove instrumentation semantics are unchanged.
**Warning signs:** a proof row with no `attest` digests; a claim that 164's 20/20 "still holds".

### Pitfall 5: Writing a retirement row into an upstream ledger
**What goes wrong:** 162/165 audits treat a foreign `kind` as a repudiation fault and fail the audit.
**Why it happens:** the retirement "belongs" to the trigger's home phase.
**How to avoid:** write the receipt in `167`'s ledger, quote the trigger verbatim, join the upstream digest by reference.
**Warning signs:** `audit capture`/`audit proof` failing with an unknown-kind problem on an append you just made.

### Pitfall 6: Blending cohorts or denominators
**What goes wrong:** 167's 20 slots get added to 164's 20 to claim "40/40", or 158's historical runs get folded in.
**Why it happens:** the totals look better.
**How to avoid:** one cohort label per batch, separate denominators, 159/161's D-18 precedent.
**Warning signs:** a row whose `cohort` is not unique to its batch; any aggregate not keyed by (lane, cohort, candidateSha).

### Pitfall 7: Printing the PG DSN
**What goes wrong:** `GSD_WAL_TRACE_PG_URL` or a compose command lands in a retained raw log, and a credential enters the evidence tree.
**Why it happens:** the recipe string is echoed into the row.
**How to avoid:** the recipes already use `<env-secret>` placeholders ([VERIFIED: 161 proof rows]); run the 165 `assertRedacted` pass over every artifact before sealing, and spawn with argv arrays (never shell string interpolation).
**Warning signs:** any evidence line matching `/postgres(ql)?:\/\/[^<]/`.

## Code Examples

### The gate receipt row 167 must emit (verbatim shape from 161)
```json
{"kind":"gate","engine":"sqlite","version":"node v24.21.0 / sqlite 3.53.4","machine":"local","cohort":"ordinary-gate",
 "candidateSha":"eec55ca218a38c632517ba6cd5588aa9f00eb26f","tests":3389,"pass":3356,"fail":0,"skip":33,"exitCode":0,
 "digest":"d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7","d06Attestation":"EMPTY",
 "hygiene":{"lint":"exit 0","formatCheck":"exit 0","build":"exit 0 (incl. prebuild i18n-scan)"}}
```
Source: `.planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl` (gate row, read this session). 167 reuses the keys verbatim and adds `skipMultisetDigest`, `allowance`, and `refrozen:{tests,pass,skip}` per D-05/D-06.

### The pre-edit seal guard (D-09 / 166 D-02 recipe)
```bash
# 1. pin pre-edit identity of every file the batch will touch
for f in $(git diff --name-only HEAD~0 -- .planning/phases/16*/diagnostics) ; do echo "$f $(sha256sum "$f" | cut -d' ' -f1)"; done > /tmp/167-pre-edit-pin.txt
# 2. fail if any target is byte-attested by a live seal
grep -rl "driverSha256\|captureSha256\|auditSha256\|uploadBinaryRegionSha256" .planning/phases/16*/ .planning/milestones/v3.23-phases/*/evidence/ \
  | xargs -r grep -o '"\(driver\|capture\|audit\)Sha256"[^,}]*'
# 3. after the batch, receipt both pins in the 167 ledger
```
Every grep must be part of the runnable `<verify>`, not prose (166-PLAN-VERIFICATION W-4 flagged exactly this omission).

### Selector-executed-exactly-once check (any lane)
```bash
node --test --test-name-pattern="uploadTooLarge 413" test/upload.test.mjs 2>&1 | tail -12
# accept only: "# tests 1 / # pass 1 / # fail 0" with no "# skipped"
```
The 163/164 rows encode this as `tap.summary = {tests:1,pass:1,fail:0,cancelled:0,skipped:0,todo:0}` and `tap.matched === true` [VERIFIED: 163 proof-attempts.jsonl outcome row].

### Skip multiset identity (D-05/D-06) — verified method and expected value
```bash
# capture the live multiset (Node spec reporter emits: "﹣ <name> (<dur>ms) # SKIP")
npm test 2>&1 | grep '# SKIP' | sed -E 's/^﹣ //; s/ \([0-9.]+ms\) # SKIP$//' | LC_ALL=C sort > /tmp/167-skip-34.txt
sha256sum /tmp/167-skip-34.txt
# expectation at HEAD 598c9152: 34 names, 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e
# comparison base (sealed): .planning/phases/160-…/evidence/skip-reference/skip-multiset-33.txt
#   LC_ALL=C sort that file → d5dc5eeeede9767b38bfde37e38c913e986f2018075e1af67bc4d4ce10ddeda7  (reproduced this session)
diff <(LC_ALL=C sort .planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt) /tmp/167-skip-34.txt
# expect exactly: -1 (89-02 pg matrix cell retired), +2 (163-05 CR-01 / WR-03-CR-01 pg matrix cells)
```
The frozen digest `d5dc5eee…` and the live `7b68e6aa…` are method-comparable: the plain `LC_ALL=C sort` extraction reproduces the sealed 33-name digest byte-for-byte, so the diff above is the whole story of the delta — no reporting-artifact noise to argue about.

## State of the Art

| Old approach | Current approach | When changed | Impact |
|---|---|---|---|
| `no-undef` false positives on `.mjs` | explicit `node:` imports (v3.23) or a scoped globals block (this phase) | v3.23 (imports) | imports are byte-safe only on unsealed files |
| Re-running a lane driver at a new SHA | driver refuses: candidate block is one-shot | 164-04 (`seal-candidate`) | requalification must be done by 167-owned tooling, not the sealed driver |
| Frozen suite numbers as the gate criterion | re-freeze at the final candidate + multiset identity | 161 gate row, adopted by D-05 | QUAL-01's 3384/3351/0/33 must be amended |
| Per-row tree SHAs for negative dispositions | cite the existing sealed digest | D-04 | zero new sealing ceremony for FLK-03/D89-01 |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| Node | every gate + proof slot | ✓ | v24.21.0 | — |
| npm | scripts | ✓ | 11.19.0 | — |
| eslint (local) | lint gate | ✓ | ^10.15.0 (`node_modules`) | — |
| prettier (local) | format gate | ✓ | ^3.10.1 | — |
| vite (local) | build gate | ✓ | ^8.3.8 (`npm run build` passed in 334 ms + prebuild) | — |
| `pg` client | PG cohorts + contrast | ✓ | ^8.23.1 in `node_modules` | — |
| Docker | disposable PG for the two PG cohorts + contrast | ✓ | 29.9.3 | if absent → `not exercisable` (D-08) |
| `postgres:17-alpine` image | same | ✓ | 424 MB, already pulled locally | `postgres:18-alpine` also present |
| `psql` CLI | — | ✗ | — | never needed: connect via `pg` from Node (161 precedent) |
| `POSTGRES_TEST_URL` / `MINIO_*` / `VSFTPD_*` / `SAMBATEST_*` | optional backends | ✗ (unset) | — | **must stay unset** for the ordinary gate |
| `GSD_WAL_TRACE*` | WAL proof slots | ✗ (unset) | — | set per-slot; must be unset for the gate |

**Missing dependencies with no fallback:** none that block execution.
**Missing dependencies with fallback:** `psql` (not needed), Docker (only if absent, and then D-08 records `not exercisable` — do not silently drop the PG cohorts).

## Validation Architecture

### Test Framework
| Property | Value |
|---|---|
| Framework | Node built-in test runner (`node --test`), Node v24.21.0 |
| Config file | none — the runner is the config; `npm test` pins `--test-concurrency=2 --test-timeout=120000` ([VERIFIED: package.json:20]) |
| Quick run command | `npx eslint <changed files> && node --test test/qualify-tooling.test.mjs` |
| Full suite command | `npm test` (536.7 s measured this session, exit 0; the four-gate quadruple is `npm run lint && npm run format:check && npm run build && npm test`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| QUAL-01 | `eslint .` exits 0 with the sealed-file exemption documented | gate | `npm run lint` | ✅ (command exists, currently 118 errors — Finding A) |
| QUAL-01 | `prettier --check .` exits 0 | gate | `npm run format:check` | ✅ (currently 5 files red — Finding B) |
| QUAL-01 | `vite build` + `prebuild` i18n-scan exit 0 | gate | `npm run build` | ✅ |
| QUAL-01 | suite quadruple captured, skip multiset == frozen ∪ named allowance, D-06 EMPTY | gate + ledger assertion | `npm test` → 167 gate row | ❌ Wave 0: `scripts/qualify/gate.mjs` assertion |
| QUAL-01 | seal-candidate writes once and refuses a second write | unit | `node --test test/qualify-tooling.test.mjs` (case: second `seal-candidate` exits non-zero, pins unchanged) | ❌ Wave 0 |
| QUAL-01 | `qualify --stage proof` accepts 20/20 and **rejects** 19/20, `attempt:2`, or a two-case TAP | unit | same file (fixture ledgers under `test/fixtures/qualify/`) | ❌ Wave 0 |
| QUAL-01 | PG contrast batch runs, DSN never appears in any artifact | integration | `node scripts/qualify/pg-contrast.mjs && npm run qualify -- --audit-redaction` | ❌ Wave 0 |
| QUAL-02 | ledger closes 8 rows, all terminal, 4 receipts verbatim, 3 triggers quoted | unit + audit | `npm run qualify -- --verify-ledger` | ❌ Wave 0 |
| QUAL-02 | retirement writer refuses a trigger whose receipt text is not verbatim | unit | same file | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** the quick command above.
- **Per wave merge:** `npm run lint && npm run format:check && node --test test/qualify-tooling.test.mjs`.
- **Phase gate:** the full quadruple + `npm test` green at the sealed candidate, before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `test/qualify-tooling.test.mjs` — covers every tooling requirement above; must exist before the tooling is trusted.
- [ ] `test/fixtures/qualify/{nineteen-of-twenty,retry-marker,two-case-tap,foreign-kind}.jsonl` — negative fixtures, because a proof gate that only ever sees green is untested.
- [ ] No framework install needed (built-in runner); no config file needed.

## Security Domain

`security_enforcement` is absent from `.planning/config.json` → treated as **enabled**.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---|---|---|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | **yes** | the qualify tooling parses on-disk JSONL ledgers and env vars: validate `kind` against per-file allowlists, never `eval`, never shell-interpolate a recipe, spawn with argv arrays (163 precedent `spawn(argv[0], argv.slice(1))`) |
| V6 Cryptography | **yes** | sha256 via `node:crypto` only; never hand-roll a digest, never accept a caller-supplied digest as equality proof without recomputing |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Evidence tampering (rewrite a proof row, re-seal a candidate) | Tampering | append-only ledgers; one-shot `seal-candidate` that refuses on a second write; `git diff --exit-code` drift check post-seal |
| Secret leakage of the PG DSN into retained raw logs | Information Disclosure | `<env-secret>` placeholders in recipes; 165 `assertRedacted` sweep before sealing; redaction audit as a gate item |
| Command injection through env/recipe interpolation | Elevation of Privilege | argv-array spawn; no `exec` of composed strings; recipes stored as data, rendered with placeholders |
| Forged "verification" by narrowing the command | Repudiation | gate commands are fixed npm scripts; a scoped `eslint <subset>` is explicitly not a pass (owner rejected it) |
| Path traversal in an evidence `artifact` field | Tampering | resolve every artifact path under the phase dir before hashing; refuse absolute or `..` paths |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | The four owner receipts transcribed in `167-CONTEXT.md` are authoritative and complete; the executor must not re-ask | User Constraints, Finding E | Re-asking wastes an owner turn; worse, re-litigating a signed retirement re-opens a closed lane |
| A2 | A scoped `globals` block + a named `varsIgnorePattern` for three sealed dead declarations satisfies D-09's "not eslint-ignore" | Finding A, Q1 | If the owner reads any config-level change as an ignore, the route is rejected and the lint gate cannot go green at all |
| A3 | A 167-owned slot runner using 164's preload reproduces the FLK-06 contract faithfully enough to count as requalification | Finding C | If the owner requires the original instrument, FLK-06 requalification is impossible without authorizing a new candidate block |
| A4 | Disposable Docker PG is acceptable for the two PG cohorts and the contrast batch on this machine | Finding C, Environment | If not, D-08 forces `not exercisable` on 40 WAL slots + the contrast batch, and QUAL-01 is materially weaker |
| A5 | No further change to the skip set occurs before the gate, so the live multiset stays frozen−1+2 | Finding D | If a new skip appears, the allowance does not cover it and the gate must stop rather than stretch the wording |
| A6 | Formatting `CHANGELOG.md` and the three test/product files is intent-neutral | Finding B | Reformatting `test/upload.test.mjs` could in principle alter a regex or fixture string; review the diff line-by-line |

## Open Questions

1. **Lint route for the three sealed dead declarations (blocks QUAL-01).**
   - What we know: 118 → 11 with a globals block + `^_` rules; 8 are fixable in place; 3 sit in attested 162 modules (2 hard-gated by `launch.mjs`, 1 soft).
   - What's unclear: whether the owner accepts a named per-file `varsIgnorePattern` exemption for those 3 (documented under D-09's seal-exclusion clause), or prefers editing `audit.mjs` only (soft seal → 2 exemptions remain), or accepts a red lint gate (contradicts QUAL-01).
   - Recommendation: **globals block + `^_` rules + 8 in-place fixes + 3 named exemptions**, receipted in the ledger with the seal digests. Needs a `checkpoint:human-verify` before the config edit.

2. **The FLK-06 requalification vehicle (blocks D-13 for that lane).**
   - What we know: 164's `pinsCheck` refuses at the 167 candidate; `seal-candidate` is one-shot; 163 is re-runnable; 161 is recipe-replayable.
   - What's unclear: whether the owner authorizes a 167-owned runner (new instrument, new attestation) or a new candidate block in 164's pins.
   - Recommendation: 167-owned runner + preload reuse + `selftest preload`, new cohort label. Record the instrument change explicitly rather than presenting it as "the same proof".

3. **PG contrast batch shape.**
   - What we know: docker + `postgres:17-alpine` are present; 165 declared 6 PG contrast runs; no `psql` needed.
   - What's unclear: whether D-08's batch means 165's declared 6 or a fresh 167-declared table.
   - Recommendation: declare the table in the 167 ledger before the first launch (predeclared, never extended), and treat "cannot run" as `not exercisable` with the reason — never as a silent close.

4. **D-06's skip allowance is arithmetically unsatisfiable as written (blocks QUAL-01's D-06 attestation).**
   - What we know: the live multiset is frozen−1+2 (one `89-02` pg matrix cell retired by 163-05, two 163-05 CR-01 cells added), all optional-backend; the sealed 33-name reference re-derives `d5dc5eee…`, the live 34-name set derives `7b68e6aa…`.
   - What's unclear: whether the owner amends D-06 to "frozen set, minus the retired cell, plus the two named 163-05 cells" (the only accurate wording) or re-freezes the multiset wholesale.
   - Recommendation: amend D-06 with the substitution table above, quote it in the ledger, and record `d06Attestation: EMPTY` separately from the multiset allowance so the two D-06 claims are not conflated.

## Sources

### Primary (HIGH confidence — read or executed this session)
- `eslint.config.js:1-56` (globals routing; node block omits `.planning`)
- `package.json` (`version` 3.25.4, `lint`/`test`/`format:check`/`build` scripts, dev-dep versions)
- `.prettierignore` (planning/docs/build exclusions)
- live `npm run lint`, `npm run format:check`, `npm run build`, `npm test` (3426/3392/0/34, exit 0, 536.7 s), `npx eslint --print-config`, `npx eslint --config /tmp/opencode/eslint-probe.mjs`
- `.planning/phases/160-…/evidence/skip-reference/skip-multiset-33.txt` (sealed skip reference; re-derives `d5dc5eee…`)
- `.planning/phases/161-*/evidence/161-EVIDENCE-MANIFEST.jsonl` (gate row, proof rows, receipt row, batch names, kind counts) + `161-ROUTE-WAL-RETIREMENT.md:85-108`
- `.planning/phases/162-*/diagnostics/{launch.mjs:148-172, audit.mjs:34-59, capture.mjs:28-40, driver.mjs:41-52}` + `evidence/frozen-digests.json` + `evidence/hunt.jsonl`
- `.planning/phases/163-*/diagnostics/driver.mjs` (CANDIDATE_PIN, PRODUCT_FILES, argv, `baselineIntegrityProof`) + `evidence/proof-attempts.jsonl`
- `.planning/phases/164-*/diagnostics/{driver.mjs, pins.json}` + `evidence/proof-attempts.jsonl`
- `.planning/phases/165-*/diagnostics/{driver.mjs, manifest.json}` (`LEDGER_KINDS`, `qualify` verbs, `reopenTriggerD89`, `budgets.pgContrastRuns: 6`) + `evidence/` layout
- `.planning/phases/166-hardening-carried-debt/{166-VERIFICATION.md, 166-PLAN-VERIFICATION.md, deferred-items.md}`
- `.planning/phases/167-*/{167-CONTEXT.md, 167-DISCUSSION-LOG.md}`

### Secondary (MEDIUM confidence)
- `.planning/milestones/v3.23-phases/159-*/159-LEDGER.md`, `159-01-PLAN.md:84` (ledger row shape, "the eight")
- `.planning/milestones/v3.23-phases/155-*/diagnostics/driver.mjs:35-37` (explicit node-import precedent)
- `git log -1 --format=%cI` on the six changed executed inputs (timestamps used for the D-13 deltas)

### Tertiary (LOW confidence)
- The recommended four-wave execution shape and the `scripts/qualify/` file split — design judgement, not observed practice; the planner may restructure as long as D-14/D-15 hold.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — every version read from `package.json`/`node_modules` or printed by the live toolchain; zero packages added.
- Architecture (waves, seal boundary, lane vehicles): HIGH on the constraints (all verified by reading the sealed instruments), MEDIUM on the recommended 167-owned runner for FLK-06 (design judgement, owner checkpoint).
- Pitfalls: HIGH — each is anchored to a verified refusal path or a verified red gate in this repo.
- Ledger semantics: HIGH for the row shapes and the existing receipt; MEDIUM for the eight-item scope wording (sourced from 159-01-PLAN prose).

**Research date:** 2026-12-09
**Valid until:** 2026-12-16 (fast-moving: the tree is being edited across phases; every digest in this document is SHA-bound and goes stale the moment a file changes).