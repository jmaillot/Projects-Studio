# Phase 165: D89-01 CI Restore Readiness - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 165 fixes the restore-instance `pollDb` timeout under CI load (D89-01) at the identified cause — NOT another adjudication, NOT a relaxed deadline. Delivery: (1) diagnosis against the unchanged baseline first (temp storage, quota, scratch bytes/inodes and runner capacity measured, with the discriminating timeout joined to the actual restore-instance seam — not the sibling, not an early boot failure); (2) a correction landing at the identified cause (CI infra or TMPDIR policy where evidence demands) with `pollDb` deadlines and predicates preserved — sealed contract `timeoutMs:60000` = 3/0, `setTimeout(tick,40)` = 1/2 unchanged; (3) if provisioning is causal, codification in the actual CI job with a demonstrated matched A/B — D89 never conflated with WAL; (4) SC1 met under representative CI load with proof slots run 20/20 first-attempt, retiring the sealed reopening trigger ("the next discriminating bundle from either restore family reopens the record") by fix. Path allowlist per 160-CONTRACTS §D89-01: `test/restore-instance.test.mjs` seam + restore family tests; product paths only where the evidence demands (CI infra / TMPDIR policy in the actual CI job).

</domain>

<decisions>
## Implementation Decisions

### PG availability (resolves the 160-SIGNOFF owner-gated exception)
- **D-01:** Real non-matrix PostgreSQL is acquired locally via Docker — `docker 29.9.3` with `postgres:16/17/18-alpine` images confirmed usable by the 160-04 inventory (availability row 6). Diagnosis and proof run on SQLite locally plus real PG under the 161 dual-engine discipline. This closes the `UNCONFIRMED — escalation: owner-gated` retained exception. — **Reversibility:** reversible — container lifecycle is local and disposable; the engine choice affects evidence joins, not shipped bytes.
- **D-02:** Engine scope for diagnosis and 20/20 proof slots: SQLite + real Docker PG (dual), following the Phase 161 fresh-reader dual-engine pattern. The restore-instance seam itself is `DatabaseSync`-based (SQLite); PG legs ride the adapter like 161-02/03 did. Never conflated with the WAL lane (SC3).

### Diagnosis venue
- **D-03:** Local hunt + CI capture (the 164 D-09 pattern): the parameter-space hunt and PG legs run locally on CI-class conditions (Docker PG, controlled load); a dispatch-only instrumented CI job in `.github/workflows/ci.yml` captures terminal bundles on the actual runner. Both venues, joined evidence — SC1 "representative CI load" is judged on the real-runner capture, not on local simulation alone. — **Reversibility:** reversible — the CI job is dispatch-only and inert on push/PR/tag triggers, mirroring `flk06-diagnosis` (164-03 / D-09).
- **D-04:** The dispatch-only CI job is the watch instrument — it runs the restore-instance named case with the existing timeout-branch probe; the owner triggers dispatched runs during the campaign. Ordinary push/PR CI runs stay untouched and contribute no watch evidence — the ordinary gate the milestone promises to keep clean is never instrumented.

### TMPDIR / temp-storage policy
- **D-05:** Evidence-first, defer the correction form: the diagnosis measures temp storage, quota, scratch bytes/inodes and runner capacity FIRST (SC1), and the correction shape — explicit TMPDIR env in the workflow, scratch-cleanup pre-step, or quota sizing — is chosen from evidence only if provisioning proves causal (SC2/SC3). No pre-committed policy form. The matched A/B (SC3) is then demonstrated in the actual CI job with the chosen form.

### Fail-first capture strategy
- **D-06:** Watch + parallel hunt, in the sealed 158-ROUTE-D89 order: the dispatch-only CI watch runs first; the local Docker-PG parameter-space hunt runs in parallel; induced capture only at budget exhaustion, requiring explicit owner authorization. The consumed 158 induction (setup defect, C4) is not re-extended by this phase. — **Reversibility:** reversible — watch/hunt are diagnosis-side; the sealed budget bars are unchanged.
- **D-07:** Fail-first gating per 161-CONTEXT D-04: the qualifying discriminating bundle (identity-complete per 160-CONTRACTS §D89-01 D-12: bundle identity, restore-run coordinates, raw refs sha256-recorded, candidate `7a6eb2a4…` + HEAD pin) is captured BEFORE any correction lands; the diagnosis note gates the fix.

### the agent's Discretion
- The dispatch-only CI job's exact step composition, artifact names and redaction guards (following the `flk06-diagnosis` template), as long as it is inert on push/PR/tag and never a proof slot.
- Local CI-class load simulation parameters for the hunt (disk pressure, concurrency), as long as SC1 is judged on the real-runner capture (D-03).
- The PG container's exact version/image choice from the already-pulled `postgres:16/17/18-alpine` set, and its lifecycle management (compose vs ad-hoc).
- Which of the three poll sites (line 664, 715, 756 patterns in `test/restore-instance.test.mjs`) the discriminating bundle must join, per evidence.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sealed lane contract & protocol
- `.planning/phases/160-evidence-intake-baseline-freeze/160-CONTRACTS.md` §D89-01 — sealed contract: fail-first qualification (D-12 signature/identity fields), controls/stop bars (`CONTROLS_OK spawns=0 campaignRows=0` 60/60, `PREFLIGHT_OK checkpoint=verified`, `AUDIT_D89_OK stage=slot`, `AUDIT_D89_OK stage=capture` rows=94), protected sources + poll contract, path allowlist, 20/20 budget. Amendment 1 resolves the D-15 precondition row (D89-01 owner-gated → resolved by D-01 here).
- `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md` — adopted evidence protocol (P1–P9, D-01–D-08), by reference.
- `.planning/milestones/v3.23-phases/158-d-89-wal-dispositions/158-ROUTE-D89.md` — terminal record: watch-first order, induced-only-at-exhaustion, owner escalation for incomplete budgets, consumed induction (C4).

### Ledger & trigger records
- `.planning/milestones/v3.23-phases/159-disposition-ledger-integrated-qualification/159-LEDGER.md` §D89-01 — verbatim sealed reopening trigger (line ~86), disposition `environment-class` confidence low, `candidateSha=null`, SC1 explicitly UNMET carried.
- `.planning/phases/160-evidence-intake-baseline-freeze/160-SIGNOFF.json` — the owner-gated PG acquisition exception this phase's D-01 resolves.
- `.planning/phases/160-evidence-intake-baseline-freeze/evidence/d89-01/witness.jsonl` — zero-execution baseline witness (no natural red in the frozen window; slot recipe C1-ISOLATED-INSTANCE).

### Prior lane patterns
- `.planning/phases/161-wal-02-commit-fresh-reader-contract/161-CONTEXT.md` — D-04 diagnosis-gating pattern; dual-engine discipline (SQLite AND PostgreSQL legs).
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-CONTEXT.md` — restore-lane decision vocabulary; engine-scope precedent (D-10).
- `.planning/phases/164-flk-06-upload-completion-cleanup/164-03-PLAN.md` and the `flk06-diagnosis` job in `.github/workflows/ci.yml` — the dispatch-only instrumented CI capture pattern D-03/D-04 follow verbatim.

### Requirement
- `.planning/REQUIREMENTS.md` §ENV-01 — requirement text this phase closes (diagnosis first, correction at identified cause, deadlines/predicates preserved).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `pollDb` + timeout-branch fork probe (`test/restore-instance.test.mjs:444-545`) — the permanent Phase 150 diagnostics (D-01 ring, `forkProbeLeg`, `asReaderApi` shim, writer/reader legs with `wal_checkpoint(PASSIVE)` capture). The discriminating bundle rides this existing rejection evidence — no new probe infrastructure needed.
- Second `pollDb` instance (`test/restore-routes.test.mjs:405-441`) — same shape on the routes seam; the sibling the diagnosis must discriminate against (SC1: the actual restore-instance seam, not the sibling).
- `flk06-diagnosis` workflow job (`.github/workflows/ci.yml:174-198`) — the dispatch-only instrumented CI job template: `workflow_dispatch` gate, artifact upload, redaction guard discipline.
- Local Docker inventory (`postgres:16/17/18-alpine` images present, docker 29.9.3) — confirmed usable per 160-04; D-01's PG legs need no new tooling.
- Boot sweep staging hygiene (`server.js:15609` — D-13 crash hygiene sweeping `DATA_DIR/tmp/backup-*`) — existing temp-storage behavior the TMPDIR policy diagnosis must measure against.

### Established Patterns
- Watch first, induced only at budget exhaustion, immediate owner escalation on incomplete budgets (158-ROUTE-D89) — D-06 preserves this order.
- Dispatch-only diagnosis job is never a proof slot (164-03 / D-08) — proof slots run 20/20 first-attempt after the fix, in the same venue as the discriminating capture.
- Fail-first → diagnosis note → gated fix (161 D-04, 163 D-08) — no correction before the identity-complete bundle.

### Integration Points
- `.github/workflows/ci.yml` — the dispatch-only job is added here; SC3's codified provisioning change (if causal) lands in the actual job that runs restore tests, with a matched A/B.
- `test/restore-instance.test.mjs` seam — poll sites at 20s/60s contract; sealed contract fields `timeoutMs:60000` = 3/0, `setTimeout(tick,40)` = 1/2 must remain unchanged.
- Local runner parity — node v24.21.0 sealed (160-04 row 1); PG legs via the db-adapter engine seam (Phase 161's proven dual-engine surface).

</code_context>

<specifics>
## Specific Ideas

- The owner's concrete concern: "representative CI load" is judged on the actual GitHub runner — local simulation alone never satisfies SC1 (D-03's join rule). The 164 flk06-diagnosis job is the exact template to clone.
- The D89 lane must never blend with WAL: same venue discipline (158's two-lane separation), separate evidence files, separate proof-slot batches.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. WAL-02 (completed Phase 161) and FLK-05/FLK-04 guards remain separate lanes; no evidence conflation.

</deferred>

---

*Phase: 165-D89-01 CI Restore Readiness*
*Context gathered: 2026-12-08*
