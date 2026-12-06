# PROTOCOL.md — v3.23 Transient Chase Proof & Evidence Protocol

Canonical proof, evidence-retention and exception rules for every chase in the v3.23 Transient Chase milestone (Phases 155–158) and its close-out (Phase 159). Written once in Phase 154; chases **cite** this file — they never restate or renegotiate it mid-flight.

- **Repo-relative path of this file (cite it verbatim downstream):** `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at milestone start (parent of milestone-opening commit `7da3673a`; peeled `v3.22.1`). Every chase treats this as its unchanged baseline. Authorized fixes create new commits; the anchor itself is never moved, rebased or re-selected.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived Phase 153 [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run; skip identity = 32 carried skips + the named intentional default-off `GSD_WAL_TRACE` harness skip `WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These numbers were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** They are the pre-chase green comparison target, never a fresh measurement claim. Historical red SHAs are a third, separate provenance role.
- **Open records:** [FLK-03.md](FLK-03.md), [FLK-04.md](FLK-04.md), [FLK-05.md](FLK-05.md), [FLK-06.md](FLK-06.md), [UPL-01.md](UPL-01.md) — siblings of this file.

## P1 — Fail-first before any fix

Every correction must be preceded by either:

1. a **genuine fail-first** observation on the frozen unfixed baseline (the archived red or a fresh natural red at the same named case), or
2. an **evidence-backed deterministic discriminator** explicitly mapped to the archived failure mechanism — for transients that cannot be reproduced on demand.

Across red and green, keep comparable: selector, assertion semantics, trigger, fixture, environment/load, and failing stage. Record both SHAs and log every deliberate difference. When the signature needs suite load, a matched suite/load contrast and the isolated proof are **distinct artifacts** — one never substitutes for the other. A generic induced failure (one that merely forces an unrelated failure or demonstrates a capture shape) is **not** fail-first.

## P2 — Green proof: 20/20 fresh isolated, no retries

For any shipped correction, require **20/20 fresh isolated named-case invocations** on the corrected bytes:

- selector confirmed to actually execute the named case — skipped or no-match slots count as nothing;
- evidence and outcome/exit recorded **per slot**;
- zero retries; no red-slot replacement; no restarting a batch to erase its failures;
- **a red fails the batch.** A new batch after an evidence-backed correction is a separate, linked batch — never a retry that rewrites history.

Isolated passes are proof of the correction only. Historical file-level pass counts (e.g. 8/8 or 24/24 whole-file results) are observations of test-count denominators, not proof slots.

## P3 — Zero assertion weakening / masking

Zero assertion weakening or equivalent masking: no skipped cases, no timeout inflation, no swallowed errors, no narrowed or relaxed assertions, no automatic retry as a remedy. Required evidence of preserved assertions: a reviewed diff of the test before and after the change, kept with the batch.

## P4 — First-attempt retention (append-only)

Before any analysis, preserve the original first-attempt outcome — CI or local — with its URL/ID, attempt number, job, SHA/ref/event, named case/assertion/stage and evidence link. Later outcomes are **append-only** and never relabel an earlier red: a same-SHA green on a different ref or attempt, a sign-off, or an accepted environmental exception does not change the first red. Exact first-attempt history for an older red is limited to what its archives establish — unknown coordinates stay explicitly unknown (`not recorded in cited archive`), never borrowed from nearby records.

## P5 — Experiment matrix

Every attempt records: hypothesis/discriminator; time; command/selector; conditions (environment/load/fixture); SHA/ref/event and run/attempt/job metadata where relevant; result/stage/exit; evidence link; and whether the attempt counts toward the **diagnosis budget** (P6) or the **green-proof count** (P2). Diagnosis attempts and proof slots are never mixed.

## P6 — Diagnosis budget, stop rule and immediate owner checkpoint

Predeclare conditions, discriminator and session-cycle boundaries before chasing. The diagnosis budget is tracked **separately** from the ×20 green proof. Stop at the **earlier of** ~30 isolated reproduction attempts or 2 full session-cycles without a named mechanism.

At that stop with `unresolved` (or a disproved discriminator): open an **immediate per-chase owner-review checkpoint to @jmaillot** — do not batch it at Phase 159, do not silently extend the budget. The checkpoint carries: the full attempt log (what was tried, counts, conditions), evidence links, what remains unknown; the record then captures the owner decision and the reopening trigger.

## P7 — Closure: four classes and honest negative results

Before closing, a chase declares **exactly one** cause class — precisely `test-bug`, `product-bug`, `environment-class`, `unresolved` — with confidence and its evidence basis. `unresolved` closes only as an owner-reviewed exception (P6). Closure also records: disposition; fix SHA where applicable; owner/decision; reopening trigger where applicable.

**Negative results are valid evidence.** A bounded, reproducible non-reproduction may close without escalation:

- a chase may close `environment-class` when the negative result supports it;
- UPL-01 may close separately as `not reproduced in N isolated attempts` (conditions + evidence recorded), or as `reproduced in isolation` with the mechanism identified and addressed.

None of this relabels a red or proves a fix. If the chase cannot support the negative-result disposition, it remains `unresolved` and takes the owner-review path — including when the UPL-01 isolation verdict separately closes.

## P8 — Downstream citation and handoff

- **Phases 155–158 MUST list the exact repo-relative path** `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` **plus their applicable records in their CONTEXT/PLAN `canonical_refs`; every fix task cites this protocol, and the downstream plan checker verifies those citations.**
- The FLK-04 and FLK-05 proofs are **independent records plus joint verification** — the two restore boundaries must not be conflated.
- Phase 158 keeps independent D-89 and WAL dispositions and does not reopen STO-02.
- Phase 159 reconciles all dispositions and original CI outcomes, keeps the start anchor and ordinary gate unchanged, and **separately qualifies the exact integrated candidate SHA** — the candidate is evidenced at itself, never inferred from green on a different commit.

## P9 — Phase 159 archive-collision handoff

Installed GSD milestone completion performs a **whole-directory archive move** into `${version}-phases` with a same-name destination — and that destination is already nonempty for this milestone (this evidence directory lives at `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/`). The Phase 159 close-out owner MUST preflight the installed whole-directory archive move against the existing nonempty destination, then use a **non-overwriting reconciliation** — or skip automated phase archiving for that invocation and reconcile separately. Preserve the stable evidence path; never move or duplicate the active phase directory as part of a chase.
