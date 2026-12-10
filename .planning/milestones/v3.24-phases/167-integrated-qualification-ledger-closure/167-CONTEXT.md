# Phase 167: Integrated Qualification & Ledger Closure - Context

**Gathered:** 2026-12-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Final integrated qualification of the v3.24 combined tree and append-only closure of the disposition ledger. Four deliverables:

1. **Gap-4 tooling** (deferred from Phase 165, owner-routed here): seal-candidate record, `qualify --stage proof` 20/20 gate, PG contrast batch, retirement writer — built as project-local scripts and actually exercised at the final candidate (165's routing instruction: 167 must NOT assume they are `fixed`; it must build and exercise them).
2. **SC1 audit**: red→green causality + 20/20 reserved proof slots audited across all four lanes (WAL-02/161, FLK-04/163, FLK-06/164, plus 165's retained bundles as audit-only) — selector execution, first exits, raw logs checked; changed executed inputs requalified.
3. **Ordinary gate clean at the sealed final candidate** (QUAL-01): suite baseline re-frozen, exact skip-name multiset, lint/format/build green, D-06 attestation EMPTY.
4. **Append-only ledger close** (QUAL-02): new `167-DISPOSITION-LEDGER.md`, every scoped item terminal with proof, WAL-02 standing watch + D89-01 + FLK-03 sealed triggers retired/consumed by owner receipts (captured during this discussion, 2026-12-09), requirement rows amended honestly.

Owner receipts were captured at planning time (see <decisions> §Owner Receipts) — the executor transcribes them verbatim into the ledger; it does NOT re-ask.

Two Phase 166 review-carry conditions are also this phase's gate inputs: the baseline figure discrepancy (166-PLAN-VERIFICATION: QUAL-01 says 3384/3351/0/33, live suite is 3426/3392/0/34 — re-baselining is 167's concern) and conditions C-1…C-6 from 166-VERIFICATION.

</domain>

<decisions>
## Implementation Decisions

### Ledger semantics for bounded negatives
- **D-01:** QUAL-02's "every scoped item `fixed`" is amended (owner decision recorded in the ledger) to "every scoped item reaches a terminal honest disposition with exact-SHA proof". FLK-03 closes as **bounded-negative terminal** (162-DISPOSITION: 17/17 sealed cells, ~1465 boots, zero same-signature reds, cause unresolved, SC1 explicitly unmet) — no new hunt. D89-01 SC1–SC4 close as **terminal-unmet** with the sealed honest negative (single authorized re-capture run 4824914334, no-bundle PASSED on the real runner, SC1 not credited, nothing re-labelled) as the proof. No keep-open rows remain.
- **D-02:** The owner decision **consumes all three sealed triggers** at close: WAL-02 standing watch (retired), D89-01 reopenTriggerD89 (consumed), FLK-03 reopening trigger (consumed). None stay dormant.
- **D-03:** The honest-terminal reinterpretation is recorded by **amending requirement rows**: REQUIREMENTS.md FLAKE-01 row (currently an unchecked "is fixed root-cause" box) and the ENV-01/D89-01 row get terminal-honest wording with a dated owner-decision note; ROADMAP.md Phase 162 annotation gets an appended closure note (append, don't rewrite history). MILESTONES.md gets the closeout summary.
- **D-04:** "Exact-SHA proof" for bounded-negative rows = **cite the existing sealed digests** (162-DIAGNOSIS sha256, 165 sealed verdict, sealed hunt/budget accounting). No new sealing ceremony, no fresh per-row tree SHAs for negative rows. Fixed rows (WAL-02 fix `826488bc…`, FLK-04, FLK-06) cite their existing fix SHAs.

### Baseline re-baselining + skips
- **D-05:** The suite baseline is **re-frozen at the final candidate's actual numbers** at gate time; QUAL-01's frozen-text figures (3384/3351/0/33) are amended in REQUIREMENTS.md to the re-frozen values. Multiset **identity** (captured fresh at the final SHA) replaces the frozen 33-name list as the gate criterion.
- **D-06:** Skip delta reconciles via a **named skip allowance**: the gate requires the multiset to be exactly {frozen-33 + the named environmental skip} (the optional-backend availability skip recorded in 166 deferred-items.md), with the environmental reason recorded. If the skip is absent at gate time, multiset = frozen 33 exactly.
- **D-07:** Final candidate = **the last commit of Phase 167's execution**, sealed with the seal-candidate record; `qualify --stage proof` exercises the 20/20 slots against that sealed candidate. Ordinary gate runs at that exact SHA.
- **D-08:** The **PG contrast batch (dual-engine D-01/D-02) must run** at the sealed candidate as part of QUAL-01 requalification; if it cannot run (no PG available), record `not exercisable` with the reason — never silently close (165's explicit instruction).

### Lint gate route
- **D-09:** **Fix all 118 pre-existing lint errors in place** (`.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs`), NOT eslint-ignore. The batch carries a **Phase 166 D-02-style guard**: pre-edit SHA pin per file, grep diagnostics manifests/evidence for byte-seal digests of each path, receipt the lint-repair batch as post-seal hygiene in the 167 ledger. Any file found byte-sealed by a live seal is excluded from the fix batch and recorded honestly instead.
- **D-10:** Phase 166 review carry-list folded into 167 scope as small fixes before the gate: **MN-01** (real compose-tag guard replacing the vacuous one), **MN-02** (discriminating pass-token regression tests — must fail against the old `===` compare), **MN-04** (dedupe the 9th fakeSmtp copy), **MN-06** (correct DEPLOY.md "send refused" overstatement for notification kinds), **MN-07** (reconcile DEPLOY §10 recipe contradiction). **MN-03** (`server.js:9512` webhook test compare) stays documented pre-existing — outside the 5 named routes, owner already declined widening scope.
- **D-11:** The owner acknowledges **MJ-01** (passTokenOk fail-closed on empty/unset env token, tested at `04f02aee`) as intended semantics — recorded in the ledger, no behavior change.

### SC1 audit mechanics
- **D-12:** Audit covers **four lanes**: WAL-02 (161, 80 slots), FLK-04 (163), FLK-06 (164), plus **165's retained bundles as audit-only**. Per slot: selector execution verified (exact named test ran exactly once — not skipped, wrapper-only, or zero-match), first-exit integrity, raw logs present; red→green causality checked per lane.
- **D-13:** If the audit finds a lane's executed inputs changed since its proof (e.g. Phase 166 edits after 161's WAL proof), **full 20/20 re-run** of that lane's proof batch at the final candidate — the strict reading of "changed executed inputs requalified". No differential shortcuts.

### Tooling placement
- **D-14:** Gap-4 tools are **project-local scripts** (under `scripts/` or `test/` helpers, plus an npm `qualify` script) — milestone-specific qualification machinery, not generic GSD verbs; they live with the repo they qualify. **One plan builds all three** (seal-candidate record, proof-stage gate, retirement writer).

### Sequencing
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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/ROADMAP.md` §Phase 167 — goal, 4 success criteria (SC1–SC4)
- `.planning/REQUIREMENTS.md` QUAL-01/QUAL-02 (lines 32–33) + FLAKE-01/ENV-01 rows to be amended

### Phase 165 deferred routing (the contract this phase must fulfill)
- `.planning/phases/165-d89-01-ci-restore-readiness/deferred-items.md` — Gap-4 deferral table, owner routing to 167 QUAL-01/QUAL-02, "must not assume they are `fixed`"
- `.planning/phases/165-d89-01-ci-restore-readiness/165-GAP-PLAN-VERIFICATION.md` — W1 resolution, deferred truths 25/29/30/32 + PBU 26/31
- `.planning/phases/165-d89-01-ci-restore-readiness/165-VERIFICATION.md` — goal_attainment partial, sealed verdict, honest-negative record

### WAL-02 retirement
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-VERIFICATION.md` — SC4 verification, retirement note gating clause (§7), receipt row, §6 RETIRED-WITH-OPEN-CAUSAL-GAP
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-ROUTE-WAL-RETIREMENT.md` — append-only retirement note to consume verbatim

### FLK-03 bounded negative
- `.planning/phases/162-flk-03-owned-listener-boot/162-DISPOSITION.md` — terminal bounded negative, verbatim reopening trigger (§5), sealed diagnosis digest
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` — sealed lane contracts incl. FLK-03 trigger language

### Phase 166 gate inputs
- `.planning/phases/166-hardening-carried-debt/166-VERIFICATION.md` — conditions C-1…C-6 owned by the 167 gate
- `.planning/phases/166-hardening-carried-debt/166-PLAN-VERIFICATION.md:86` — baseline figure discrepancy (3384 vs 3389) recorded for the 167 planner
- `.planning/phases/166-hardening-carried-debt/166-REVIEW-DISPOSITION.md` — MN-01…MN-07 dispositions (open rows folded per D-10)
- `.planning/phases/166-hardening-carried-debt/deferred-items.md` — lint 118 errors, skip delta 34-vs-33, MN-03 webhook compare

### Fixed-lane proof sources (for the SC1 audit)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-VERIFICATION.md` — FLK-04 SATISFIED row, fix SHA
- `.planning/phases/164-flk-06-upload-completion-cleanup/164-VERIFICATION.md` — FLK-06/FLAKE-03 SATISFIED row, 20/20 proof
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/` evidence dirs — 80 WAL proof invocation dirs

### Historical precedents (patterns to reuse)
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` — the v3.23 ledger format this close mirrors (append-only rows, receipt kinds)
- `.planning/phases/166-hardening-carried-debt/166-01-PLAN.md` — the D-02 guard recipe (SHA pin, seal check, hygiene receipt) D-09 reuses

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `npm test` / `npm run lint` / `npx prettier --check` — the ordinary gate command set, proven at 166 (verify commands in prior_verify_commands).
- The 161 evidence scaffold (`evidence/` dirs, `hunt.jsonl` append-only manifest pattern, `kind=receipt` JSONL rows) — the 167 ledger and seal record follow the same JSONL append-only conventions.
- `server.js` pass routes + `passToken.mjs` — MN-02 regression tests extend `test/pass-token.test.mjs`; the static call-site guard test pins the `!process.env.X ||` precheck shape.

### Established Patterns
- Sealed evidence: sha256 digests frozen into manifests; post-seal edits allowed only as documented hygiene with pre-edit SHA receipts (166 D-02 precedent).
- Honest-negative recording: budget-exhausted/unmet rows recorded explicitly, never re-labelled (162/165 precedent).
- Owner receipts recorded as `kind=route-receipt` rows joined to diagnosis digests (162-DISPOSITION precedent).

### Integration Points
- `eslint.config.js` — untouched per D-09 (fixes, not ignores); verify the diagnostics files are actually lint-covered (they are — that's where the 118 errors live).
- `docker-compose.yml` + `docs/DEPLOY.md` — MN-01/MN-06/MN-07 surfaces; compose-config test (`test/compose-config.test.mjs`) is MN-01's guard target.
- `.planning/REQUIREMENTS.md` / `.planning/ROADMAP.md` / `.planning/MILESTONES.md` — D-03 amendment surfaces (docs commits, atomic).

</code_context>

<specifics>
## Specific Ideas

- The ledger close must quote each retired/consumed trigger **verbatim** (162-DISPOSITION §5 pattern) with the owner receipt joined to the existing sealed digest — same join pattern as 162's route-receipt.
- The D-06 attestation (flake signatures) check rides the existing gate machinery from v3.23's integrated qualification (159) — reuse its attestation-empty check shape.
- REQUIREMENTS.md amendment wording for FLAKE-01: keep the historical "fixed root-cause" requirement text intact in ROADMAP Phase 162 (history), amend the FLAKE-01 checkbox row to "terminal honest disposition (bounded negative, owner 2026-12-09)" with proof pointer to 162-DISPOSITION digest.

</specifics>

<deferred>
## Deferred Ideas

- CI tag-rule change (deterministic two-component `type=raw` pins so `:vX.Y` publish tags work) — recorded as observation in 166 (MJ-02 disposition), out of 167 scope; candidate for a future CI milestone.
- MN-03 (`server.js:9512` webhook test token `===` compare) — documented pre-existing, outside the 5 named routes; future hardening candidate if the pass-route family grows.
- WINDOWS.md fenced-JSON drift (165 deferred-items: table rows 16–18 disagree with JSON source) — pre-existing planning-bookkeeping drift, not a gate item; repair opportunistically if touched.

</deferred>

---

*Phase: 167-Integrated Qualification & Ledger Closure*
*Context gathered: 2026-12-09*
