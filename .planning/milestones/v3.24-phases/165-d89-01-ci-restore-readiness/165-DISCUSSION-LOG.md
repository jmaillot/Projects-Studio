# Phase 165: D89-01 CI Restore Readiness - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-08
**Phase:** 165-D89-01 CI Restore Readiness
**Areas discussed:** PG availability decision, Diagnosis venue, TMPDIR / temp-storage policy, Fail-first capture strategy, Watch scope

---

## PG availability decision

| Option | Description | Selected |
|--------|-------------|----------|
| Docker PG local | Real non-matrix PostgreSQL acquired locally via Docker (images already present); diagnose and prove on SQLite locally + real PG under the 161 dual-engine discipline | ✓ |
| SQLite-only | Entire D89 lane on SQLite only — the restore-instance seam is DatabaseSync-based; leaner but "representative CI" stays SQLite-only | |
| PG only in CI | No local PG; real PostgreSQL only as a CI service container; local work stays SQLite-only | |

**User's choice:** Docker PG local
**Notes:** Resolves the owner-gated `UNCONFIRMED — escalation: owner-gated` retained exception from 160-SIGNOFF (real PG unreachable at inventory time). Docker 29.9.3 with postgres:16/17/18-alpine confirmed usable by the 160-04 inventory.

---

## Diagnosis venue

| Option | Description | Selected |
|--------|-------------|----------|
| Local hunt + CI capture | Local Docker PG hunt for the parameter-space search; dispatch-only instrumented CI job (164 flk06-diagnosis pattern) captures terminal bundles on the actual runner; both venues, joined evidence | ✓ |
| All on real CI | Everything on the actual GitHub CI runner via workflow_dispatch jobs — most representative, but each capture costs a CI round-trip | |
| All local | CI-class load simulated locally — fast iteration, but SC1 "representative CI load" judged on simulation | |

**User's choice:** Local hunt + CI capture
**Notes:** SC1 "representative CI load" is judged on the real-runner capture, not local simulation alone. Follows the 164-03 / D-09 precedent verbatim.

---

## TMPDIR / temp-storage policy

| Option | Description | Selected |
|--------|-------------|----------|
| Evidence-first, defer form | Diagnosis measures temp storage/quota/scratch conditions FIRST; correction form (TMPDIR env, cleanup pre-step, quota sizing) chosen from evidence only if provisioning proves causal | ✓ |
| Pre-commit TMPDIR env in job | Pre-commit to an explicit TMPDIR scratch dir configured in the CI job so the A/B has a fixed treatment from the start | |
| Pre-commit cleanup pre-step | Pre-commit to a scratch-measure/cleanup pre-step before restore tests run in CI | |

**User's choice:** Evidence-first, defer form
**Notes:** Matches SC1/SC2 ordering — measure first, correct at the identified cause, then codify with matched A/B (SC3) only if provisioning is causal.

---

## Fail-first capture strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Watch + parallel hunt | Dispatch-only CI watch for a natural red while the local Docker-PG hunt runs the parameter-space search in parallel; induced capture only at budget exhaustion with explicit owner authorization — mirrors the sealed 158-ROUTE-D89 order | ✓ |
| Designed reproduction recipe | Deterministic reproduction recipe at CI-class pressure as the fail-first red — faster, but induced-by-design, which the sealed contract only permits at budget exhaustion | |
| Owner-authorized induced capture | Request owner authorization up front for a controlled induced capture on CI (new budget line) | |

**User's choice:** Watch + parallel hunt
**Notes:** The single permitted 158 induction was consumed by a setup defect (C4); this phase does not re-extend it. Fail-first gating per 161-CONTEXT D-04: the identity-complete discriminating bundle is captured BEFORE any correction lands.

---

## Watch scope (follow-up)

| Option | Description | Selected |
|--------|-------------|----------|
| Dispatched runs only | The dispatch-only instrumented job runs the restore-instance named case with the existing timeout-branch probe; owner triggers dispatched runs during the campaign; ordinary push/PR CI untouched | ✓ |
| Ordinary CI too | Ordinary push/PR runs also contribute watch evidence — would instrument the main build job (preload/env gate), touching the ordinary gate | |
| Local hunt only | No dedicated CI watch; rely on the local hunt; CI job used only for post-fix SC1/SC4 proof slots | |

**User's choice:** Dispatched runs only
**Notes:** Ordinary push/PR CI runs stay untouched and contribute no watch evidence — the ordinary gate the milestone promises to keep clean is never instrumented.

---

## the agent's Discretion

- Dispatch-only CI job step composition, artifact names, redaction guards (flk06-diagnosis template), as long as inert on push/PR/tag and never a proof slot.
- Local CI-class load simulation parameters (disk pressure, concurrency) for the hunt.
- PG image/version choice from the already-pulled set and container lifecycle management.
- Which poll site (test/restore-instance.test.mjs:664/715/756 patterns) the discriminating bundle must join, per evidence.

## Deferred Ideas

None — discussion stayed within phase scope. WAL-02 and the FLK-04/FLK-05 guards remain separate lanes; no evidence conflation.
