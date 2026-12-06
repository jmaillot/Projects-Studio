# Phase 152: Evidence-Backed Remediation (Conditional) — Pattern Map

- **Mapped:** 2026-12-06
- **Files analyzed:** 2 tracked-deliverable candidates (1 required create, 1 discretionary edit)
- **Analogs found:** 2 / 2

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `.planning/phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md` (create; D-01–D-05) | Planning evidence / disposition record | File I/O + transform: upstream findings, JSONL and current checks → one auditable Markdown record → Phase 153 gate | `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md`; use the explicitly requested 147 evidence format for provenance | Exact role/flow |
| `.planning/REQUIREMENTS.md` (modify only if traceability closes in 152) | Planning registry / traceability | File I/O + status update: verified disposition → requirement checkbox and traceability row | `.planning/REQUIREMENTS.md` in `8bb9ebda` (Phase 151 STO-01 close-out) | Exact role/flow |

**Scratch only (D-05):** A fresh out-of-tree `runs.jsonl` (test evidence; append/write then batch-validate; analog: Phase 151's tracked JSONL pair) and `tap.log` (test execution log; stdout/stderr to file; analog: the ephemeral log pointer in Phase 150 `D89-EVIDENCE.md:25`). Neither is a new tracked deliverable. Capture compact verified results in the disposition itself. The harness and both restore tests are read-only inputs; existing findings, deferred ledgers, historical JSONLs and the roadmap criteria are citation sources, not edits. Routine GSD plan/summary/status bookkeeping is separate from the user-facing evidence artifact. No source, test, CI, manifests, pins or release changes.

## Pattern Assignments

### `152-DISPOSITION.md` — single evidence record

**Verdict first, then link the evidence and state the consequence.** Copy the structure of `.planning/phases/151-wal-visibility-reproduction-or-refutation/151-WAL-TRACE-FINDING.md:108–115,119–124`, excerpted below:

```markdown
## 9. Verdict + Phase 152 Routing (D-06)

**Verdict: refuted — "reproduction failed at app level."** STO-01 closes with the bounded non-reproduction record above; **STO-02 collapses to "no adapter change required."**
```

```markdown
| Artifact | Contents |
|----------|----------|
| `wal-trace-runs.jsonl` | 24 records (Plan 01 verification: 1 + 3 runs; primary declared budget: 20 runs) — all `outcome: 'normal'` |
| `wal-trace-runs-concurrency2.jsonl` | 20 records from the H-D concurrency-2 invocation — all `outcome: 'normal'` |
```

For Phase 152 link both artifacts, distinguishing **40 fidelity attempts** (sequential JSONL `:5–24`, concurrency-2 JSONL `:1–20`) from **44 physical rows** (sequential `:1–4` are earlier controls). Use the artifact index above, not the conflicting counts in other parts of the Phase 151 narrative. State H-A as the best-supported explanation, not a proven reconstruction (`151-WAL-TRACE-FINDING.md:92,98`). Keep the original 147 observation as a separate named watch (`151/deferred-items.md:7–13`, path expanded below), not a fifth transient or a proven link to D-89.

**Provenance and scope fence.** The D-01 style reference is `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md:3–5,81–83,107–109`. Copy the form of the verification statement, not its historical conclusion or commands:

```markdown
**Protocol:** D-01/D-08 — throwaway trace, kept evidence, instrumentation removed.
**Tested code SHA:** `87b782bb92e1c5bf3b1670298ef31412a1bdfe40` (server.js, test file, export/backup.js byte-identical to HEAD after trace removal — `git diff --exit-code HEAD -- test/backup-scheduler.test.mjs server.js export/backup.js` clean)
**Date:** 2026-12-05
```

The exact run-record shape is in `.planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/D89-EVIDENCE.md:18–25`:

```markdown
| Field | Value |
|---|---|
| Timestamp | 2026-12-05T20:27:12Z |
| Git SHA | `fd73aee2` (docs commit atop instrumentation `4a58ff6b`) |
| Command | `node --test test/restore-instance.test.mjs test/restore-routes.test.mjs` |
| Exit code | 0 |
| Result | 32/32 pass, 0 fail (10 instance + 22 routes), 21.9s |
| Log | /tmp/opencode/150-natural-watch.log (ephemeral; counts recorded here) |
```

For the single D-05 control, follow the alternate-output command pattern in `151-WAL-TRACE-FINDING.md:137–138`, with five runs and a **new private scratch path**, using the specific settings in `152-RESEARCH.md:123–137`. Record phase-start and tested SHA, UTC timestamp, exact command, exit status, runtime/FS, JSONL validation and five compact row summaries. TAP success does not prove visibility: check the writer confirmation and count `1`, fresh reader count `1` in WAL before the harness checkpoint, rollback count `0` and `outcome: normal` independently for each row. Record held snapshot `0 → 1` and post-hoc checkpoint separately. If the control disagrees or aborts, preserve the evidence and escalate instead of retrying into a pass. Keep these rows separate from Phase 151's historical sample. This map did not run D-05.

**D-89 diagnosis closed, red retained.** Use the named retained-item format in `.planning/phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md:19–36`:

```markdown
**D-89 pollDb timeout — evidence-instrumented, awaiting next occurrence.**
```

```markdown
- Status: **RETAINED, NOT FIXED.** All reproduction attempts this phase were green
  (provenance in D89-EVIDENCE.md); green reruns are never read as resolution.
```

Bind `diagnosed-and-retained` to CI run `47521563470`, current case `test/restore-instance.test.mjs:617` and Boot B poll `:640–660`, instrumentation commits `14561c3a` and `4a58ff6b` (`D89-EVIDENCE.md:8–14`), and the four unresolved hypotheses (Phase 150 `deferred-items.md:12–17`). Keep `@jmaillot` as owner for the next terminal bundle and route to Phase 153 or later. Record fresh literal file-level counts `timeoutMs: 60000` = `3/0`, `setTimeout(tick, 40)` = `1/2` (instance/routes); handle grep's expected no-match status. No captured natural red means the fix branch is N/A, not that the red is closed as fixed or that Phase 151's WAL result rules out the D-89 hypothesis.

**Watch ledger: source, actual failure count, isolation, next action.** The closest row format is `.planning/phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md:5` (opening excerpt):

```markdown
- **test/restore-overwrite.test.mjs:1003** — `claims.length 0 !== 2` (restore-alert outbox claims) red once during a full-suite run and once in isolation, then passed 3/3 consecutive isolated runs and the follow-up full suite (0 fail).
```

| Ledger seam | Evidence to cite | Isolation to record |
|---|---|---|
| `test/groups-config-api.test.mjs:195` — `EADDRINUSE 127.0.0.1:35055` | `.planning/phases/149-t2-deterministic-replay-stabilization/deferred-items.md:5–9` | One full-suite red; isolated 8/8, exit 0 |
| `test/restore-overwrite.test.mjs:882` — `restore_lock.claimed_by` | Phase 150 deferred items `:43–51` | One full-suite red; immediate isolated 24/24; suite rerun green |
| `test/restore-overwrite.test.mjs:1003` — outbox claims | Phase 151 deferred items `:3–5` | One full-suite **and one isolated red**; then isolated 3/3 and suite green |
| `test/upload.test.mjs:36` (assertions `:45–49`) — `uploadTooLarge` 413 | Phase 151 deferred items `:15–17` | One main CI red at `55e62896`; identical-byte `v3.21.9` tag CI passed; isolated result **not documented** |

Every ledger row routes recurrence → preserve exact failure and chase root cause in Phase 153; silence through close-out → close that watch as environment-class without claiming a fix. Neither rule silently retires D-89 or the older 147 WAL observation.

**Explicit conditional criteria matrix.** Adapt the evidence-linked table form of `151-WAL-TRACE-FINDING.md:94–102` (`| # | Hypothesis | Verdict | Evidence |`). Use `| Criterion | Outcome / branch | Evidence (file:line) | Unselected branch would require |` and anchor to `.planning/ROADMAP.md:167–171`:

| Criterion | What the plan must record |
|---|---|
| 1 | **N/A — adapter correction not selected.** Cite the Phase 151 fresh-read results/verdict and both JSONLs. Counterfactual: proven minimal adapter correction with topology/API/`sqliteOnly` preserved, separate fresh-reader proof, PostgreSQL verification and the enumerated blast-radius checks. |
| 2 | **Met once verified — no adapter change required.** Link the same historical evidence, current control, and empty non-planning diff. |
| 3 | **Correction and 20/20 proof N/A; retention and escalation apply.** Cite Phase 150's non-capture and unresolved table. Counterfactual: smallest proven correction and the named case 20/20 at retries=0. |
| 4 | **N/A — no correction shipped.** Cite both findings and the actual diff; counterfactual: red on unfixed tree and green after every shipped correction. Do not count an induced diagnostics smoke as fail-first proof. |

### `.planning/REQUIREMENTS.md` — optional traceability edit

**Analog:** `.planning/REQUIREMENTS.md:21,48`, backed by the same-file transition in `git show 8bb9ebda -- .planning/REQUIREMENTS.md` (checkbox hunk around line 21; traceability hunk around line 48). The historical edit changed `[ ]` to `[x]` on `STO-01` without rewriting its contract and synchronized the row:

```diff
-| STO-01 | 151 | Pending |
+| STO-01 | 151 | Complete |
```

If done in 152, apply the same paired status edit to STO-02 (`:22,49`) only after the evidence gate passes, and point to the disposition as the reason for completion. FLK-02 is already checked and Complete (`:17,47`); preserve that status and, if annotating, use `diagnosed-and-retained`, not `fixed`. Keep requirement text and coverage unchanged. If traceability is deferred, leave requirements untouched and record the handoff explicitly in the disposition.

## Shared Patterns

- **Cite instead of rewriting.** Use tracked relative Markdown links plus line ranges, tested SHA and run provenance. Link `152-DISPOSITION.md` from status bookkeeping if used; Phase 153 reads that one artifact rather than reconstructing branch decisions from historical records.
- **Enforce the docs-only boundary.** Compare the committed and working changes to the phase-start SHA, include cached and untracked paths in the review, and allowlist planning docs only. Run the existing test as-is, with an alternate JSONL output to avoid appending to Phase 151 evidence. No new executable artifact, PostgreSQL runtime claim, or retry/timeout/assertion edit.
- **Keep records honest and sanitized.** Record negative results, unknowns and control outcomes separately. Markdown evidence has no imports/auth middleware to copy; its integrity checks are counts, provenance, evidence links, diff and data minimization. Keep credentials, cookies and raw diagnostic dumps out of the tracked artifact. Do not pre-sign Phase 153's integrated suite, skip-cap or publication gates.

## No Analog Found

None for the two in-repo deliverable candidates. The consolidated criterion/counterfactual and watch tables adapt the cited prior evidence tables; they do not require separate tracked artifacts.

## Metadata

- **Analog search scope:** Tracked `.planning/phases/149-*` through `151-*`, archived `.planning/milestones/v3.21-phases/147-*`, and `.planning/REQUIREMENTS.md` history.
- **Files scanned:** 7 analog/source documents, plus the two Phase 152 inputs and roadmap criteria.
- **Pattern extraction date:** 2026-12-06.
