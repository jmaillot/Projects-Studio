# Phase 154: Evidence Intake & Proof Protocol — Research

**Researched:** 2026-12-06 · **Domain:** Planning evidence and reproducible flake proof · **Confidence:** HIGH for scope, source attribution and verification design; historical gaps are recorded explicitly.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

<!-- Verbatim from 154-CONTEXT.md:22–47; DATA_j8V2mQ4s_START -->
### Evidence record layout

- **D-01:** All evidence records live in a shared evidence directory inside the Phase 154 phase dir: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/` — one directory, one record per flake. Matches the existing per-phase evidence-file convention (152-EVIDENCE.md, D89-EVIDENCE.md).
- **D-02:** Each record is Markdown with a fixed section skeleton: provenance, baseline signature, archived-red links, cause class, evidence log, disposition. Freeform additions allowed within sections, but the skeleton is fixed so the Phase 159 ledger can index records uniformly.
- **D-03:** Phase 154 opens ALL records up front (status `open`, provenance + signature only) rather than seeding a template — the roadmap says "open the four evidence records" in this phase.
- **D-04:** Records are named by requirement ID: `FLK-03.md`, `FLK-04.md`, `FLK-05.md`, `FLK-06.md`, plus `UPL-01.md` (isolation verdict recorded separately from the FLK-06 root cause, per REQUIREMENTS.md). Requirement IDs are the milestone's cross-reference currency.

### Baseline signature content

- **D-05:** Each record freezes symptom + conditions + provenance: test file + exact test name/assertion, error signature (e.g. `EADDRINUSE 127.0.0.1:35055`), observed conditions (e.g. full-suite at concurrency 2, passes isolated 8/8), and provenance (SHA/ref, run/job). Straight from the 149 deferred-items routing record.
- **D-06:** Archived-red linkage is by reference to existing `.planning` archives — the 149/150/151 deferred-items records, `152-RESEARCH.md`, `152-DISPOSITION.md`. No CI log mining, no copied log excerpts; records stay lean and the archives stay canonical.
- **D-07:** Phase 154 freezes a single milestone baseline SHA (main at milestone start) recorded in every evidence record, so each chase's "unchanged baseline" is a specific commit and Phase 159's integrated qualification can verify nothing moved. — **Reversibility:** reversible — it is a recorded value in planning artifacts, not a code or config change.
- **D-08:** No fresh baseline test run in Phase 154. The recorded ordinary-gate numbers (3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0) are reused as the pre-chase green baseline.

### Protocol doc anchoring

- **D-09:** One `PROTOCOL.md` in the Phase 154 evidence dir covers: red-before/green-after matching rules, ×20 isolated no-retry, first-attempt CI reds preserved, zero assertion weakening, the four cause classes, and budget/stop/exception rules.
- **D-10:** Downstream enforcement is documentation-based: each chase phase's CONTEXT/PLAN lists `PROTOCOL.md` in its canonical_refs, and the plan checker verifies every fix task cites it. No new tooling, no CI enforcement — fits the zero-dependency constraint.
- **D-11:** Cause classes are exactly the four from the roadmap: `test-bug` / `product-bug` / `environment-class` / `unresolved`. Each chase must declare one before closing; `unresolved` can only close as an owner-reviewed exception. No finer taxonomy.
- **D-12:** The exception/budget rules (D-13..D-15) are written into PROTOCOL.md now — chases never renegotiate them mid-flight.

### Budget/stop & exception rules

- **D-13:** Diagnosis stop rule: if a discriminator has not named the failing mechanism after ~30 isolated reproduction attempts or 2 full session-cycles (whichever comes first), the chase stops, records its evidence, and routes to exception review. The ×20 isolated no-retry rule for green proofs stays as-is from the roadmap; this cap governs the diagnosis side.
- **D-14:** Exception handling is immediate per-chase review, not batched: when a chase hits its diagnosis cap, an owner-review checkpoint goes to @jmaillot at that point. Phase 159's ledger still aggregates all dispositions at close. Required exception content: cause class `unresolved` (or disproved discriminator), full attempt log (what was tried, counts, conditions), the honest state of what remains unknown.
- **D-15:** A reproducible non-reproduction is honest evidence and closes without escalation: e.g. UPL-01 closes as `not reproduced in N isolated attempts` with conditions documented; a chase that never goes red closes as `environment-class` (or `unresolved` → exception per D-14) with the negative result recorded — never silently extended.
<!-- DATA_j8V2mQ4s_END -->

### Agent's Discretion

<!-- Verbatim from 154-CONTEXT.md:51–53; DATA_Z3d8P6mT_START -->
- Exact section wording of the record skeleton and PROTOCOL.md (structure is locked by D-02/D-09, prose is not).
- How the baseline SHA is captured (git rev-parse at phase start) and presented in records.
- Formatting of the attempt log within records.
<!-- DATA_Z3d8P6mT_END -->

### Deferred Ideas (OUT OF SCOPE)

<!-- Verbatim from 154-CONTEXT.md:112; DATA_s4R3b9Kq_START -->
None — discussion stayed within phase scope.
<!-- DATA_s4R3b9Kq_END -->
</user_constraints>

## Summary

Recommend **one plan, one wave**: freeze and label the Git anchor and imported gate evidence; open four signature records **plus** the separate `UPL-01.md` verdict record; write `PROTOCOL.md` and verify all six artifacts by content, paths and diff. This phase does not reproduce failures, run suites, issue verdicts, or change product/test/CI bytes. [VERIFIED: `154-CONTEXT.md:7–15,22–47`; `.planning/ROADMAP.md:19–27`]

**Critical distinction:** The pre-milestone published main tip is `91f0fc8f17d33a61ff33d4a0232fbc09da882537` (also peeled `v3.22.1`). This is the recommended single D-07 anchor. The ordinary-gate totals are inherited from the Phase 153 run at **a different SHA**, `feefd23bc89e2b1f714a3b557de7074cfdb407f3` (peeled `v3.22`). Do not say the current baseline was measured in Phase 154, or that all v3.22 CI was green. [VERIFIED: local `git rev-parse`, main/remote-tracking reflogs, milestone-opening commit parent and non-planning diffs detailed below; archived `153-EVIDENCE.md:15–17,36–52,671–679`]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|---|---|---|---|
| Freeze baseline and record origins | Git + planning evidence | Archived Phase 153 result | An immutable commit and a separately attributed measurement, not a live gate. |
| Open signature and isolation records | Phase 154 shared Markdown | Archived reds and static test sources | Archives say what happened; source identifies what the test asks for. The two restore signatures and the upload verdict are separate evidence units. |
| Proof and stop rules | `PROTOCOL.md` | Downstream plan checker and owner | Phase 154 supplies the rules; 155–158 cite and apply them, Phase 159 reconciles the complete evidence and exact candidate. |

[VERIFIED: `154-CONTEXT.md:22–47,90–96`; `.planning/ROADMAP.md:29–76`]

<phase_requirements>
## Phase Requirements

| ID | Requirement | How the plan satisfies it |
|---|---|---|
| FLK-07 | Every fix has a per-signature evidence file: experiment matrix, cause class, confidence, evidence links; zero retry masking and assertion weakening; first-attempt CI reds preserved, never relabeled. [VERIFIED: `.planning/REQUIREMENTS.md:9–15,42–55`] | Open the evidence files now with source-backed intake only. Use a fixed skeleton that includes places for all of those fields, then make the fields and checks prerequisites for downstream closure. Phase 154 verifies the substrate, not downstream proof results. |
</phase_requirements>

## Project Constraints (from AGENTS.md)

Keep research and Phase 154 execution local; no push, tag, release package sync, or CI publication in this doc-only scope. If a later authorized session pushes to `main` (even docs), it must create and push one new release tag before ending: choose the next free version from version-sorted `v*` tags (patch for fixes/docs/CI/minor tweaks; minor for new features/updates/major additions), never reuse/move a tag, annotate the exact pushed SHA, sync `package.json`, and confirm `docker-publish` via `gh run list --repo jmaillot/Projects-Studio --limit 1`; report failure without delete/retag absent user instruction. [VERIFIED: `AGENTS.md:3–39`; `154-CONTEXT.md:7–15`]

## Standard Stack

Use Markdown, existing Git history, and read-only shell path/diff checks (`git version 2.53.0`, GNU grep `3.12`, as observed). No installation, external documentation/library dependency, package audit, CI login, or new enforcement tool needed. Existing `node:test` is downstream context only; the ordinary command is `npm test` → `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`. [VERIFIED: shell version probes; `154-CONTEXT.md:24–39`; `package.json:19–25`; archived `153-EVIDENCE.md:36–52`]

## Architecture Patterns

### 1. Freeze an anchor, not a moving branch name

- Read-only Git probes confirmed `refs/remotes/origin/main` (local remote-tracking evidence, no network refresh) = `91f0fc8f17d33a61ff33d4a0232fbc09da882537`; its reflog shows it was pushed before milestone opening. That SHA is also the parent of the local milestone-open commit `7da3673a020f99006e31ca34460a9cc037fdae3f`. Research-entry local `refs/heads/main` = `efbb4914a58dbf82776ade1df5d5cd4e30be491a`; all intervening changes are under `.planning`, and `git diff --exit-code 91f0fc8f main -- . ':!.planning'` returned 0. Capture execution-entry HEAD as an audit coordinate, not a new milestone baseline. If the non-planning preflight is different, stop and reconcile with the owner rather than silently rebaseline. [VERIFIED: `git rev-parse`, `git reflog show --date=iso`, `git show -s --format='%H %P' 7da3673a` and Git diff, this session; `154-CONTEXT.md:33–34,51–53`]
- Record that one full milestone SHA in all five records and the protocol. Separately label the ordinary-gate source: archived `153-EVIDENCE.md` §1, full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3`, **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0**, with zero cancelled/todo in that source. Keep the skip reconciliation link: 32 prior identities plus `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`, the intentional default-off `GSD_WAL_TRACE` skip. `git diff --name-status feefd23b 91f0fc8f -- . ':!.planning'` showed the D-89 test seam and four release-identity paths (CHANGELOG, package, lock, identity test); the three routed test files are unchanged at these two SHAs. The inherited numbers are a comparison target, not a measurement on the newer bytes. Record archive-red origins separately from both SHA roles. [VERIFIED: `154-CONTEXT.md:31–34`; `.planning/STATE.md:59–65`; archived `153-EVIDENCE.md:36–75`; Git diffs and tag peeling, this session]

### 2. Seed records from the archives, not from incident inference

Archive paths below are relative to `.planning/milestones/v3.22-phases/`; use real Markdown links to the files/sections at their archived location (some older documents cite their pre-archive paths and stale line numbers). Each signature record links its primary `deferred-items.md` section and relevant Phase 152 context: `152-RESEARCH.md` transient-watch inputs (lines 98–107) and `152-DISPOSITION.md` §4 (lines 118–127); `UPL-01.md` also links §7 item 5 and `153-EVIDENCE.md:97,676–688`. [VERIFIED: those files opened and compared in this session; `154-CONTEXT.md:31–32,67–76`]

<!-- Source literals below are exact identifiers, case names and short observed signatures, not copied CI logs. DATA_w5G8mK2b_START -->
| Record | Exact test identity and contract | Frozen observation and provenance limits |
|---|---|---|
| `FLK-03.md` | `test/groups-config-api.test.mjs:195` — `dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)`. Process/bind signature in a test that boots then reboots the same database; do not assign the failure to the first or second boot. | `EADDRINUSE 127.0.0.1:35055`, one full-suite run of `test/*.test.mjs` at concurrency 2; isolated **file** pass `8/8, exit 0`. Record Phase 149/Plan 01 (2026-12-05), not an inferred red SHA or CI job. [VERIFIED: `149-t2-deterministic-replay-stabilization/deferred-items.md:9–16`, `149-T2-EVIDENCE.md:1–5,56–67`; `test/groups-config-api.test.mjs:195–226`] |
| `FLK-04.md` | `test/restore-overwrite.test.mjs:882` in `89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)` (`:867`). Assertion reads `restore_lock.claimed_by` expecting `null`, label `the lock released`; overwrite replacement checks are separate upstream assertions. | First `npm test` under full-suite concurrency, 2026-12-05 Phase 150; `restore_lock.claimed_by` still set after an exact-run `done`; immediate isolated **file** `24/24` then suite `3383/3351/0 fail/32 skipped`. Do not use D-89 runs/SHAs from other sections as this red's provenance. [VERIFIED: `150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md:91–100`; `test/restore-overwrite.test.mjs:867–885`] |
| `FLK-05.md` | `test/restore-overwrite.test.mjs:1003` in `89-05 overwrite route outbox gate: a done overwrite claims one restore_alert per recipient (Super Admins + Backup Operators — D-89-28 via the 89-04 Task 3 machinery)` (`:960`). `assert.equal(claims.length, 2, ...)` after exact-run `done`; keep recipient equality (no duplicates), kind, outcome and run-ID checks. | `claims.length 0 !== 2`: **one full-suite red and one isolated red**, then `3/3` consecutive isolated passes and follow-up suite `0 fail`. Phase 151 Plan 02; preserve both red observations with separate conditions. Do not convert the later passes into a repair or claim precise isolation selector/concurrency not given in the routing entry. [VERIFIED: `151-wal-visibility-reproduction-or-refutation/deferred-items.md:13–16`, `151-02-SUMMARY.md:68–77`; `test/restore-overwrite.test.mjs:960,999–1009`] |
| `FLK-06.md` | `test/upload.test.mjs:36` — `uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive`. Real 2 MiB body with `MAX_UPLOAD_MB: '1'`; expected `413`, `uploadTooLarge`, `Upload too large`, empty `files/`, and health from the same child. | Main CI red vs `v3.21.9` tag CI green at `55e6289637e8cf9129666294767f69ce5e0696c5`; main run `47573795758`, tag run `47573795731` from archive 153-RESEARCH, not a new CI lookup. Exact failing stage/error, upload-specific job and attempt number: mark `not recorded in cited archive` where not explicitly attributed. Expected 413 is not the error actually observed. The contrast proves no isolation verdict or mechanism. [VERIFIED: `151-wal-visibility-reproduction-or-refutation/deferred-items.md:26–29`; `152-DISPOSITION.md:127`; archived `153-RESEARCH.md:145–146`; `test/upload.test.mjs:36–58`; local Git tag resolution] |
| `UPL-01.md` | Same upload identity/contract, separate question: does the same failure occur under unchanged-byte isolation? Open with carried signature `isolated-result-unknown`. | Cross-link `FLK-06.md` for CI provenance and link canonical archives directly. A green tag CI run or green Phase 153 ordinary-suite observation is not isolation. Phase 157 fills the measured verdict, not Phase 154. [VERIFIED: `152-DISPOSITION.md:127,155`; `153-EVIDENCE.md:61–66,97,676–688`; `.planning/ROADMAP.md:49–56`] |
<!-- DATA_w5G8mK2b_END -->

For all five records, explicitly label historical `SHA/ref/event`, `run/attempt/job`, `case/assertion/stage` fields. Use local command/run context and `CI not applicable` where documented as a local check; use `not recorded in cited archive` otherwise. Never borrow nearby candidate, D-89, or WAL SHAs/jobs; use test code for expected assertions only. For FLK-06, keep the two known refs and run IDs distinct; record the ref/event as a main-vs-tag CI observation, not inferred rerun metadata. Phase 149 and 150 file-pass denominators are test counts, not counts of fresh one-case attempts. [VERIFIED: `.planning/ROADMAP.md:23–25`; archival entries cited in table]

### 3. Make `PROTOCOL.md` enforceable by review

1. **Match mechanism, not just filename or a generic red.** Preserve a real fail-first observation on the frozen unfixed baseline, or an evidence-backed deterministic discriminator with an explicit mapping to the archived signature. Keep selector, assertion semantics, trigger, fixture, environment/load and observed stage comparable across red and green; pin both SHAs, log deliberate differences, and isolate the intended correction. Induced smokes that merely force an unrelated failure or demonstrate capture shape are not fail-first. Record test/product diff evidence; no skip, timeout extension, swallowed exception, narrower/weaker assertion, or automatic retry as a remedy. A matched suite/load contrast and the isolated proof are distinct when the signature needs suite load. [VERIFIED: `154-CONTEXT.md:38–47,88–91`; `.planning/ROADMAP.md:29–56,73–76`; `152-DISPOSITION.md:118–139`]
2. **Count proof accurately.** Require 20/20 fresh isolated named-case invocations on the correction with zero retries, selector confirmed to execute the named test (no skip/no-match counted), count/exit and evidence per attempt, no replacing a failed slot. A red fails that batch; any new batch after evidence-backed change is separately linked and labeled, not a retry that erases history. Phase 156 needs two independent proof records plus joint verification; the exact Phase 159 candidate is separately evidenced, not inferred from green on a different commit. [VERIFIED: `.planning/ROADMAP.md:34–46,54–56,73–76`; archived `149-T2-EVIDENCE.md:5–17`; `154-CONTEXT.md:38,45`]
3. **Retain the first result before investigating.** Preserve original CI run URL/ID, attempt, job, SHA/ref/event, named case/assertion/stage and immutable outcome/evidence link; append subsequent attempts alongside it. A same-SHA green on a different ref or attempt never changes the first red. A sign-off or accepted environmental exception does not relabel it. Exact first-attempt history for an older red is limited to what its archives establish. [VERIFIED: `.planning/REQUIREMENTS.md:15,28–29`; archived `153-EVIDENCE.md:671–689`; `154-CONTEXT.md:31–38`]
4. **Separate diagnosis and closure.** Predeclare and log the discriminator/conditions, isolated attempt count and session-cycle boundaries. Stop at the earlier of ~30 isolated reproduction attempts or 2 full session-cycles without a mechanism. At a cap with an unresolved/disproved discriminator, checkpoint immediately to `@jmaillot` with the complete attempt log, evidence links and unknowns; record adjudication and reopening trigger, never wait for the Phase 159 aggregate to review the exception. Distinguish this from the D-15 negative-result path: a documented, bounded and reproducible non-reproduction may close as a verdict for UPL-01 (`not reproduced in N isolated attempts`), or as `environment-class` for a chase if supported; otherwise `unresolved` and owner review. No silently extending the cap or claiming a fix from non-reproduction. For `reproduced in isolation`, UPL-01 requires identifying/addressing the isolation mechanism independently of the FLK-06 causal entry. Declare one of the four exact cause classes before closing a chase, with confidence and evidence basis. [VERIFIED: `154-CONTEXT.md:40–47`; `.planning/REQUIREMENTS.md:22–29`; `.planning/ROADMAP.md:49–56,69–76`]
5. **Hand off once.** Require `PROTOCOL.md` (full repo-relative path) and the applicable evidence records in phases 155–158's canonical refs, and require every fix task's plan-checker review to confirm its protocol citation. Phase 158 retains independent D-89 and WAL evidence and does not reopen `STO-02`. Phase 159 consumes the dispositions, preserves original anchor and ordinary-gate criteria, and separately qualifies the integrated candidate SHA. Do not require baseline SHA = candidate SHA after authorized fixes. [VERIFIED: `154-CONTEXT.md:38–40,93–96`; `.planning/STATE.md:44–48`; `.planning/ROADMAP.md:59–76`]

## Code Examples

### Suggested document shape (not a separate template file)

Place `Status: open` at the top. Use six stable H2 headings in this order: **Provenance** (frozen milestone SHA + archived provenance fields), **Baseline Signature** (exact identity, assertion/stage, symptom, conditions), **Archived-red Links**, **Cause Class** (pending classification and confidence, not a terminal `unresolved`), **Evidence Log** (no Phase 154 attempts), **Disposition** (open; no remediation or verdict). Future entries under Evidence Log can use an experiment matrix with attempt ID/time, SHA/ref/event and CI coordinates if relevant, hypothesis/discriminator, command and selector, runtime/runner/load and fixture conditions, observed signature/stage/exit, artifact link, and whether it counts toward diagnosis or green proof. Disposition later carries fix SHA/evidence, owner/decision and reopening trigger where applicable. [VERIFIED: `154-CONTEXT.md:24–32,40–53`; `.planning/REQUIREMENTS.md:15,28`]

Example lightweight preflight from the repo root (read-only; `$anchor` supplied from the frozen Git coordinate):

```bash
git rev-parse HEAD refs/remotes/origin/main 'refs/tags/v3.22.1^{commit}'
git diff --exit-code "$anchor" -- . ':!.planning'
git status --short --untracked-files=all
git diff --check "$anchor" --
```

For the strict six-file allowlist compare against the **execution-entry HEAD**, both tracked/staged and new/untracked path sets. Do not compare the whole planning path list against the older published anchor; milestone setup already added unrelated planning docs. The initial working tree has an untracked `.planning/.gsd-allow-shrink`; leave it untouched and exclude it from this phase's changes, not from visibility. [VERIFIED: research preflight commands; `154-CONTEXT.md:24–28,33–34`]

## Don't Hand-Roll / Common Pitfalls

- **No runner, bot, CI gate, JSON mirror, or new baseline test.** This phase delivers the written contract and opens the records. The gate is document and Git review; diagnosis, instrumentation, proof runs and end-to-end qualification are later. [VERIFIED: `154-CONTEXT.md:7–15,33–45`; `.planning/ROADMAP.md:29–76`]
- **Keep the locked evidence path even though GSD's active path differs.** The research/plan stays under `.planning/phases/154-evidence-intake-proof-protocol/`; the six deliverables go only in `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/`. Local `init.phase-op 154` selected the active path; the locked evidence parent did not exist at research entry. Relative links from `evidence/` to the sibling milestone start `../../../v3.22-phases/`; validate actual targets after authoring. **Phase 159 archival handoff:** installed GSD milestone completion uses a whole-directory rename into `${version}-phases`, including the same phase-name destination. A nonempty pre-existing archive target makes that move unsafe to assume. Have the close-out owner preflight and plan a non-overwriting reconciliation (or use the no-phase-archive option for that invocation and reconcile separately), preserving the stable evidence path. Do not move or duplicate the active phase now. [VERIFIED: `154-CONTEXT.md:24–28`; GSD `init.phase-op` and `realpath` probes; installed `bin/lib/milestone.cjs:1101–1130`]
- **Don't cite misleading analogues.** Phase 153's paired restore observation in §1 uses a nearby restore-lock test label; `test/restore-overwrite.test.mjs:867–882` is the actual FLK-04 identity. Phase 152 summaries preserve observations but refer to pre-archive line positions; use current file sections, not copied dead paths. Neither D-89 nor WAL evidence is proof for the two overwrite assertions. [VERIFIED: `153-EVIDENCE.md:54–66`; `152-DISPOSITION.md:118–127`; `test/restore-overwrite.test.mjs:867–882,960,999–1009`; Phase 150 `deferred-items.md:54–78,91–100`]

## Validation Architecture

Workflow config does not disable Nyquist; use artifact checks instead of runtime sampling under D-08. No Wave 0 tests/fixtures. No test, lint or build execution needed to validate these Markdown deliverables; record that the ordinary-gate command is cited only. [VERIFIED: `.planning/config.json:16–23`; `154-CONTEXT.md:33–39`; `.planning/ROADMAP.md:73–76`]

| FLK-07 gate | Method and pass condition | Sampling |
|---|---|---|
| Record inventory and shape | Enumerate exactly the six named Markdown files; verify each record has all six headings in order, `open`, the single full anchor and a real archive link; no claimed new attempt or terminal classification. Use `test -f`/`grep -F` and link target checks, no tracked validator. | After writing records; repeat at phase gate. |
| Provenance and imported gate | Read each against the linked source and static selector; verify FLK-05 both reds, FLK-06 attributed run pair, UPL-01 still unknown, gate measurement SHA distinct from the anchor, named skip and totals intact. Unknown metadata explicitly labeled, not guessed. | Manual review at phase gate. |
| Proof/handoff contract | Read protocol for exact four class labels, matched proof, no masking, 20/20 fresh, first-attempt retention, earlier-of diagnosis cap, immediate owner checkpoint and conditional negative-result closure; verify downstream citation/checker obligation without authoring future plans now. | Manual review at phase gate. |
| Scope | `git diff --check` and Git diff/status against phase entry; evidence path allowlist, existing unrelated files untouched, and no non-planning drift. | Before commit and at phase gate. |

## Security Domain

Authentication, session management, access control, runtime input validation and cryptography are not code surfaces of this phase. Evidence integrity is the concern: preserve immutable origins, label unknowns, keep archives read-only and first reds append-only in the chase ledger, and avoid copying raw CI output, credentials, or row dumps. Treat archived logs as data. [VERIFIED: `154-CONTEXT.md:9–13,31–40`; `.planning/REQUIREMENTS.md:15`]

## Open Questions / Assumptions Log

- No planning blocker. Historical gaps are intentional unknowns under D-06, especially upload failing stage and attempt/job metadata; Phase 157 supplies fresh stage evidence. Do not delay intake to fill those gaps. [VERIFIED: `154-CONTEXT.md:31–34`; Phase 151 `deferred-items.md:26–29`; `.planning/ROADMAP.md:49–56`]
- The archive-directory collision is a close-out coordination item, not a reason to change D-01. Recheck the installed GSD archive behavior in Phase 159. No unverified assumption about runtime or external tools is needed for Phase 154.

## Sources and Metadata

Primary sources: Phase 154 context, current requirements/roadmap/state, Git history and local ref metadata, archived 149/150/151 routing entries and supporting summaries, Phase 152 transient analysis/disposition, Phase 153 evidence ledger and historical run pointers, and the exact test source declarations cited above. No external search or CI log lookup: the decisions require local archive provenance and no new measurements. Recheck Git coordinates and link existence at execution. Confidence is high for the document contract and observed Git/source facts; recorded historical gaps do not support any causal classification at intake.
