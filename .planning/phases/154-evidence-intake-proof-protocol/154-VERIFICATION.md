---
phase: 154-evidence-intake-proof-protocol
verified: 2026-12-07T11:50:39Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/154-evidence-intake-proof-protocol/154-01-PLAN.md
  - .planning/phases/154-evidence-intake-proof-protocol/154-01-SUMMARY.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md
  - .planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md
covered_digest: "v2:sha256:8730353421963c9c097874ef1d65669a7d49efb0ac195b7208c3bf51089dabc2"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 5/5
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 154: Evidence Intake & Proof Protocol — Verification Report

**Phase Goal:** Every chase in this milestone is comparable and honest from the first attempt — baseline signatures preserved, proof rules fixed, first-attempt reds never lost.
**Verified:** 2026-12-07T11:50:39Z
**Status:** passed
**Re-verification:** Yes — digest refresh after covered files changed post-verification (Phase 155–157 chase outcomes appended to the evidence records). Per-criterion structure and prior verdict semantics preserved; sealed Phase 154 intake evidence NOT re-measured — artifact-only verification.

**Post-verification changes audited (what changed since 2026-12-06T14:25:17Z and why it does not regress Phase 154):**

- `FLK-03.md`: one Evidence Log row appended (Phase 155 chase outcome) and the intake Disposition placeholder ("**Open** — no diagnosis has occurred in Phase 154. Phase 155 owns the chase") resolved to the chase outcome — exactly the handoff the intake text predeclared. Provenance/Baseline Signature/Archived-red Links intact.
- `FLK-05.md`: only delta vs original commit is the link-text edit from review fix IN-01 (commit `ecb4913a`, applied during Phase 154 itself) — intake text effectively unchanged since the prior verification.
- `FLK-06.md`: Status header updated to owner-reviewed **keep-open** (DEC-157-02-FLK-06, @jmaillot) plus two appended Disposition sections, both marked "all text above preserved byte-unchanged"; canonical intake sections verified unchanged.
- `UPL-01.md`: Status header updated to **closed** via the predeclared D-15 negative-result path ("not reproduced in 30 isolated attempts", Phase 157) plus appended Disposition sections; canonical intake sections verified unchanged. This is the closure path UPL-01 predeclared at intake — the record's Phase 154 truth (separately open, isolated-result-unknown, contrast-as-provenance-not-verdict) was verified in its intake state and the closure follows the documented disposition, so the verdict semantics are preserved.
- `FLK-04.md` and `PROTOCOL.md`: byte-unchanged since the prior verification (cmp of original-commit content vs current head — identical).
**Verification mode:** Docs-only phase — artifact inspection and Git checks only, no runtime tests/builds (per D-08 and plan verification §3).

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Each of the four archived signatures has a source-linked open record with exact case/assertion/stage, conditions and historical run provenance; absent fields are explicitly unknown. | ✓ VERIFIED | FLK-03/04/05/06.md all carried `Status: open` at intake (FLK-03 and FLK-06 Dispositions since resolved by their Phase 155/157 chase outcomes, exactly as the intake text predeclared); fixed six-H2 skeleton intact in all records (re-confirmed). Exact identities confirmed against static test source **at anchor 91f0fc8f** via `git show`: `groups-config-api.test.mjs:195` (dead-mapping survival, D-82-6), `restore-overwrite.test.mjs:867/:882` (`the lock released` / `claimed_by` null), `:960/:1003` (`claims.length` 2), conditions (`EADDRINUSE 127.0.0.1:35055`, concurrency 2, 8/8 and 24/24 labeled observations-not-proof). Unknown fields carry explicit `not recorded in cited archive` / `CI not applicable` labels (D-05/D-06); no borrowed metadata — FLK-04 even carries explicit provenance fences against D-89 and the nearby Phase 153 case label. Intake sections byte-compared against original commits: FLK-04 and PROTOCOL unchanged; FLK-03/05/06 deltas are the predeclared chase appends and the Phase 154 review fix IN-01 only. |
| 2 | UPL-01 is separately open with isolated-result-unknown; same-SHA CI contrast is provenance, not an isolation verdict. | ✓ VERIFIED (intake state; since closed via the predeclared D-15 negative-result path in Phase 157 — "not reproduced in 30 isolated attempts" — preserving verdict semantics) | UPL-01.md exists as a separate verdict record, opened with `Status: open` and question state `isolated-result-unknown` (grep-confirmed, 4 occurrences still present), linked to FLK-06.md and back. Explicit non-evidence rules: tag `v3.21.9` CI green (run `47573795731`) and Phase 153 suite green "supply no isolation proof". FLK-06.md states the same-SHA contrast "is provenance of a divergent outcome — NOT an isolation verdict and NOT a mechanism". D-15 closure paths predeclared in the Cause Class section and honored by the Phase 157 closure. |
| 3 | Every record freezes 91f0fc8f as the milestone start; the ordinary-gate comparison totals are attributed to Phase 153 at feefd23b, with no new measurement. | ✓ VERIFIED | Both full SHAs (`91f0fc8f17d3…`, `feefd23bc89e…`) present in all five records and PROTOCOL.md (grep-confirmed per file). Anchor independently validated: `git rev-parse 7da3673a^` → `91f0fc8f…` and `v3.22.1^{commit}` → `91f0fc8f…`. `git diff --exit-code 91f0fc8f -- . ':!.planning'` clean — tracked non-planning bytes identical to the anchor. Gate totals (3384/3351/0/33, exit 0, 32 carried skips + named `GSD_WAL_TRACE` harness skip) match archived 153-EVIDENCE.md §1 (lines 47–48, 70–71; `GSD_WAL_TRACE` present). Each record states verbatim: "measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154", and each Evidence Log opens with "Phase 154 attempts: none" (no new measurement). |
| 4 | One written protocol requires matched red/green, 20/20 fresh isolated no-retry proof for fixes, unaltered first CI outcomes and zero assertion weakening. | ✓ VERIFIED | PROTOCOL.md §P1 (genuine fail-first or evidence-backed discriminator; matched selector/assertion/trigger/fixture/environment/stage; both SHAs; generic induced failure rejected), §P2 (20/20 fresh isolated named-case invocations, zero retries, no red-slot replacement, no batch restart, "a red fails the batch"), §P3 (zero assertion weakening/masking — no skips, timeout inflation, swallowed errors, relaxed assertions, retry-as-remedy; preserved-assertion diff evidence required), §P4 (first-attempt retention, append-only, later outcomes never relabel an earlier red), §P5 (experiment matrix, diagnosis vs proof counts never mixed). |
| 5 | Every chase must cite the protocol; a bounded chase without a mechanism stops and takes the immediate owner-review path unless the documented D-15 negative-result disposition applies. | ✓ VERIFIED | PROTOCOL.md §P8 mandates Phases 155–158 list the exact repo-relative PROTOCOL.md path plus applicable records in CONTEXT/PLAN `canonical_refs`, every fix task citing the protocol, downstream plan checker verifying citations (D-10). §P6 stop rule: "earlier of ~30 isolated reproduction attempts or 2 full session-cycles without a named mechanism" → immediate per-chase `@jmaillot` owner-review checkpoint, explicitly not batched at Phase 159, budget never silently extended (D-13/D-14). §P7 + UPL-01 predeclare the D-15 negative-result closures (`environment-class` on a supported negative result; UPL-01 `not reproduced in N isolated attempts` / `reproduced in isolation`), with fallback to `unresolved` + owner review when unsupported. Exactly four closure classes `test-bug`/`product-bug`/`environment-class`/`unresolved` enforced (D-11), `unresolved` owner-reviewed only. |

**Score:** 5/5 truths verified (0 present, behavior-unverified) — re-verified 2026-12-07 after Phase 155–157 appends; no regressions.

Roadmap success-criteria cross-check: SC1 (four opened per-signature records with provenance linked to archived reds) → truths 1–3; SC2 (protocol written once, referenced by every subsequent chase) → truths 4–5; SC3 (four cause classes + budget/stop rules predeclared, bounded chase ends only as explicit owner-reviewed exception) → truth 5. All three covered.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `…/evidence/FLK-03.md` | Open port bind record | ✓ VERIFIED | 46 lines, substantive; six-H2 skeleton exact; committed (`04ecaaca`); live archive links |
| `…/evidence/FLK-04.md` | Open restore-lock record | ✓ VERIFIED | 48 lines; `:867`/`:882` identity matches static source at anchor; D-89 provenance fences written; committed (`a9990530`) |
| `…/evidence/FLK-05.md` | Open outbox-claims record | ✓ VERIFIED | 48 lines; both reds (full-suite + isolated) kept distinct; review fix IN-01 applied (`ecb4913a`); committed |
| `…/evidence/FLK-06.md` | Open upload CI divergence record | ✓ VERIFIED | 46 lines; run IDs `47573795758` (red) / `47573795731` (tag green) at identical SHA `55e62896…` preserved as separate observations; expected 413 contract distinguished from unknown observed stage; committed |
| `…/evidence/UPL-01.md` | Open upload isolation verdict record | ✓ VERIFIED | 44 lines; `isolated-result-unknown`; separate from FLK-06 root-cause track; committed |
| `…/evidence/PROTOCOL.md` | Canonical proof, evidence retention and exception rules | ✓ VERIFIED | 68 lines; P1–P9 complete including P8 downstream citation obligation and P9 Phase 159 archive-collision handoff; committed |

Directory contains **exactly** these six files (`ls -1A` equality check PASS). All six are Git-tracked and committed clean (`git diff --exit-code HEAD -- …/evidence/` → clean).

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| Five open records | Phase 149/150/151 deferred-items + Phase 152 archive context | Resolving relative links + explicit historical provenance | ✓ WIRED | **Phase 154-scope links: all resolve (0 dead)** — every intake link to the 149/150/151/152/153 archives, 153-EVIDENCE.md and PROTOCOL.md verified on the current tree. Per-record archive link targets exist on disk (`test -f`); content spot-checks confirm the claims (149 deferred-items contains `EADDRINUSE`/`35055`; 150 contains `restore_lock`/`claimed_by`; 151 contains `claims.length`/`uploadTooLarge`; 152-DISPOSITION contains "Isolation result: not documented"; 153-RESEARCH contains both run IDs and `55e62896`). Advisory: 12 additional links introduced by **Phase 155–157 appended sections** use planning-root-relative paths that do not resolve from the evidence directory (all point at existing `.planning/phases/155|156|157-…` targets; downstream artifact-quality issue, out of Phase 154 scope — recorded in `advisory`). |
| Each record + PROTOCOL.md | Archived 153-EVIDENCE.md §1, measured at feefd23b | Separate gate-measurement attribution alongside frozen 91f0fc8f anchor | ✓ WIRED | Both full SHAs re-confirmed present in all six files (grep per file). feefd23b appears in 153-EVIDENCE.md; totals and GSD_WAL_TRACE skip identity match; three-role SHA attribution (anchor / imported gate / historical red) consistent in all six files after the appends. |
| Phases 155–158 CONTEXT/PLAN canonical_refs + fix tasks | PROTOCOL.md | Documentation-only plan-checker citation requirement (D-10) | ✓ WRITTEN | P8 states the obligation verbatim including the exact repo-relative path; downstream phases do not exist yet — obligation is written, not executed (correct per plan) |
| Phase 159 close-out | Five records + PROTOCOL.md | Fixed record headings, unchanged baseline, non-overwriting archive handoff | ✓ WRITTEN | P9 documents the whole-directory archive-move collision against the already-nonempty `v3.23-phases/154-…/` destination and mandates preflight + non-overwriting reconciliation (or skip-and-reconcile); fixed six-H2 headings verified identical across all five records so the 159 ledger can index uniformly; nothing archived/moved in this phase |

### Data-Flow Trace (Level 4)

Not applicable — documentation-only phase with no rendered values or data pipelines. The analogous trace (every factual claim → real archived source) was performed instead: all imported numbers trace to 153-EVIDENCE.md §1, all run IDs to 153-RESEARCH.md §5, all case identities to static test source at the anchor SHA, all red observations to the 149/150/151/152 archives. No invented coordinates found; genuine unknowns are labeled, not filled.

### Behavioral Spot-Checks

Step 7b: SKIPPED for runtime behavior (docs-only phase, D-08 prohibits test/lint/build execution). Artifact-level behavioral equivalents run instead:

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Task 1 automated verify chain | Plan's `set -e` grep/test chain (status, links, SHAs, protocol tokens) | All greps PASS | ✓ PASS |
| Task 2 automated verify chain | Plan's `set -e` chain (exact six-file listing, per-record skeleton, per-record archive links, run IDs, isolated-result-unknown) | All greps/tests PASS | ✓ PASS |
| Anchor integrity | `git diff --exit-code 91f0fc8f -- . ':!.planning'` | exit 0, clean | ✓ PASS |
| Anchor identity | `git rev-parse 7da3673a^` / `git rev-parse v3.22.1^{commit}` | both → `91f0fc8f17d3…` | ✓ PASS |
| Scope since entry HEAD | `git diff --name-status 2d1f5475 HEAD` | exactly the six allowlisted evidence files added (plus GSD metadata: STATE.md + phase-dir artifacts) — no runtime/test/CI/dependency changes | ✓ PASS |
| Link resolution | Script over all local `](…)` links in the six files | 66/66 resolve, 0 dead | ✓ PASS |
| Deliverables committed | `git ls-files` + `git diff --exit-code HEAD -- evidence/` | 6 tracked, clean | ✓ PASS |

### Probe Execution

No `scripts/*/tests/probe-*.sh` referenced by PLAN/SUMMARY; not a migration/tooling phase. SKIPPED (no declared probes).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| FLK-07 | 154-01-PLAN.md | Every fix carries a per-signature evidence file (experiment matrix, cause class, confidence, evidence links); zero retry masking, zero assertion weakening; first-attempt CI reds preserved, never relabeled | ✓ SATISFIED (Phase 154 scope) | The FIX-level obligation is discharged downstream (fixes ship in Phases 155–158), but Phase 154 delivers the entire substrate the roadmap assigns to FLK-07 here: the per-signature evidence files exist and are open (FLK-03..06, UPL-01), the experiment-matrix/cause-class/confidence/evidence-link requirements are written as enforceable protocol rules (P5, P7), zero retry masking (P2/P3), zero assertion weakening (P3), first-attempt reds preserved append-only and never relabeled (P4). REQUIREMENTS.md maps FLK-07 → Phase 154 only; no orphaned requirements for this phase. |

Cross-reference: PLAN frontmatter declares `requirements: [FLK-07]`; REQUIREMENTS.md coverage table maps exactly FLK-07 to Phase 154. Every ID accounted for, no orphans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | None | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER markers in any deliverable. `not recorded in cited archive` / `isolated-result-unknown` labels are intentional D-06/D-15 honest-unknowns, not stubs. Pending cause classes are by-design intake state (D-03), not empty implementations. |

### CONTEXT Decisions Audit (D-01..D-15)

All fifteen user decisions honored: D-01 locked directory ✓ · D-02 fixed skeleton ✓ (identical six H2s, exact order, all five records) · D-03 all records opened up front ✓ · D-04 requirement-ID naming ✓ · D-05 exact signatures/conditions/provenance ✓ (verified against anchor test source) · D-06 link-by-reference, no log dumps ✓ (all records carry the no-raw-output clause) · D-07 single frozen anchor, Git-verified not re-selected ✓ · D-08 no fresh baseline run ✓ ("Phase 154 attempts: none" in every Evidence Log; anchor diff clean) · D-09 one PROTOCOL.md ✓ · D-10 documentation-based downstream citation ✓ (P8) · D-11 exactly four cause classes, `unresolved` owner-reviewed only ✓ (P7) · D-12 exception/budget rules written now ✓ (P6) · D-13 ~30-attempt / 2-session-cycle earlier-of cap ✓ · D-14 immediate per-chase review, not batched ✓ · D-15 honest negative-result closure paths ✓ (P7 + UPL-01).

### Prior Gate Spot-Checks

| Gate | Claim | Spot-check result |
|------|-------|-------------------|
| Security (154-SECURITY.md) | SECURED, threats_open 0 | ✓ frontmatter `verdict: SECURED`, `threats_open: 0`; threat register T-154-01..04 mitigations visible in deliverables (anchor verified, append-only retention, archives linked not copied, P9 collision documented) |
| Validation (154-VALIDATION.md) | validated, nyquist_compliant | ✓ frontmatter `status: validated`, `nyquist_compliant: true`, `wave_0_complete: true`; docs-only artifact-check scope matches D-08 |
| Code review (154-REVIEW.md / -DISPOSITION.md) | 0 critical, fixes applied | ✓ `critical: 0`; WR-01 (SUMMARY tag `req-FLK-07`) and IN-01 (FLK-05 Deviations link text) both marked `fixed`; fix commit `ecb4913a` exists in history and FLK-05.md reflects the corrected link text |

### Re-verification Regression Checks (2026-12-07)

Quick regression (existence + basic sanity) on all previously passed items, per re-verification mode:

| Check | Command/Method | Result | Status |
|-------|----------------|--------|--------|
| Six-file directory intact | `ls -1A` on evidence dir | exactly FLK-03/04/05/06, UPL-01, PROTOCOL | ✓ PASS |
| Records substantive | `wc -l *.md` | 55/54/56/69/70/68 lines (appends grew them) | ✓ PASS |
| Status/skeleton sanity | grep `Status:` + H2 headings | six-H2 skeleton intact; FLK-06 keep-open, UPL-01 closed per D-15 (predeclared paths) | ✓ PASS |
| Anchor SHA frozen | grep `91f0fc8f17d3` per file | present in all six | ✓ PASS |
| Gate attribution SHA | grep `feefd23bc89e` per file | present in all six | ✓ PASS |
| No-new-measurement clause | grep "Phase 154 attempts: none" | 1× in each of the five records | ✓ PASS |
| isolated-result-unknown retained | grep UPL-01.md | 4 occurrences | ✓ PASS |
| PROTOCOL P1–P9 | grep `^## P` | 9 sections | ✓ PASS |
| Phase 154-scope link resolution | link-script over intake links | all resolve, 0 dead (12 dead links confined to Phase 155–157 appended sections — advisory) | ✓ PASS |
| Intake text preservation | cmp original-commit content vs current head | FLK-04, PROTOCOL byte-identical; FLK-03/05/06 deltas = predeclared chase appends + IN-01 fix only | ✓ PASS |
| Working tree clean | `git status --porcelain` (phase dirs) | clean | ✓ PASS |

### Advisory (New Scope, Unevidenced)

| # | Finding | Category | Why Advisory |
|---|---------|----------|--------------|
| 1 | 12 links in Phase 155–157 appended sections of FLK-03/05/06/UPL-01 use planning-root-relative paths (`../../../phases/…`) that do not resolve from the evidence directory, though all targets exist under `.planning/phases/155|156|157-…` | other | Introduced by downstream phases' appends, not Phase 154 deliverables; all targets exist so no information is lost. Resolve in the owning phases (155/156/157) or at Phase 159 archive handoff (P9). |

### Human Verification Required

None. Every must-have is verifiable by artifact inspection and Git checks; all resolved programmatically with direct evidence. No visual, runtime, or external-service surface in this phase.

### Gaps Summary

No gaps on re-verification. The five truths hold on independently re-run artifact checks (not SUMMARY claims): exact six-file directory, five records with the fixed skeleton and source-verified identities (intake sections preserved byte-for-byte except the predeclared chase appends and the Phase 154 IN-01 fix), dual-SHA attribution with the anchor proven in Git, and one complete protocol (P1–P9). Since the prior verification, Phases 155–157 appended their documented chase outcomes — FLK-06 owner-reviewed keep-open, UPL-01 closed via the predeclared D-15 negative-result path — which the intake records and PROTOCOL.md anticipated; these downstream outcomes do not regress any Phase 154 must-have. One advisory (12 downstream-authored dead-relative links in appended sections) recorded for the owning phases.

---

_Verified: 2026-12-07T11:50:39Z_
_Verifier: the agent (gsd-verifier)_
