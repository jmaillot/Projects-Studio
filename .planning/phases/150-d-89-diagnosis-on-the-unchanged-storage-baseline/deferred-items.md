# Deferred Items — Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline

## D-89 Hypothesis Disposition Table (D-05 / ROADMAP criterion 2)

Evidence basis: **no D-89 capture occurred** (honest non-reproduction, see
[D89-EVIDENCE.md](./D89-EVIDENCE.md) — 1 natural watch + 10 isolated + 3 concurrency-2
rounds, all green, SHA `fd73aee2`, 2026-12-05). Per D-05 and the plan's Task 2
contract, a hypothesis can only be ruled in/out from a captured evidence bundle; with
no capture, rows are UNRESOLVED unless static file:line analysis permits a bounded
ruling. The instrumentation from 150-01 makes the NEXT occurrence self-diagnosing.

| Hypothesis | Disposition | Basis / citation |
|---|---|---|
| Producer failed/delayed (server never wrote or was late writing the run row) | **UNRESOLVED** — no capture. Bounded static note: the writer seam is best-effort by design (restore_runs writer persists start/update/fail/finish events, never failing the caller — `server.js:4292-4333` seam, schema `server.js:1005-1019`), so a swallowed writer exception is architecturally possible; only a capture (writer-leg row at timeout) can rule it in/out. | D89-EVIDENCE.md "Consequence"; server.js:4292-4333 |
| Observer error (the `ro` reader connection misread or errored all poll) | **UNRESOLVED** — no capture. Bounded static note: the bare catch that swallowed read errors for years is replaced by the D-01 ring (test/restore-instance.test.mjs:476-491, restore-routes equivalent) so any future occurrence exposes persistent reader-side failures in `bundle.errors[]`; the Task-3 smoke proved ring capture works (`no such table` / `ERR_SQLITE_ERROR`). | 150-01-SUMMARY.md Task 3; test/restore-instance.test.mjs noteError ring |
| Wrong run/DB identity (polling a different runId or dbPath than the writer used) | **UNRESOLVED** — no capture. Bounded static note: identity is statically sound at the D-89 site — the poll reads `restore_runs where id = ?` with the `runId` returned by the trigger's own API response (test/restore-instance.test.mjs:567-580) against `srv.dbPath` (the same path `openReader` and the server child use). The fork probe's bundle carries `dbPath` + both legs' `journal_mode` to confirm identity on any future capture. | test/restore-instance.test.mjs:567-580 (post-instrumentation numbering); bundle `dbPath`/`journal_mode` fields |
| WAL invisibility (writer sees the row, reader does not — true visibility failure) | **UNRESOLVED** — no capture. The D-03 decision table's full signature (writer-sees-row + reader-doesn't + diverging checkpoint log counts, all timestamped) can only be ruled IN from a bundle; checkpoint counts alone never prove divergence, and a checkpoint is never applied as a remedy (Pitfall 3 guard). The 147-BACKUP-EVIDENCE.md fork precedent (PASSIVE log:0 vs log:4) remains the reason this hypothesis stays live. | D89-EVIDENCE.md; 147-BACKUP-EVIDENCE.md fork pattern |

## Retained item (D-05, inconclusive-evidence escalation)

**D-89 pollDb timeout — evidence-instrumented, awaiting next occurrence.**

- Original red: test/restore-instance.test.mjs:620 (`timeoutMs: 60000` — ceiling
  untouched, ROADMAP criterion 3 grep-gated: counts 3/0 and 1/2 held throughout), from
  the 89-05 Boot B phrase-matrix test; CI run 47521563470 (docs-only commit —
  timing/environment-class, not code-class).
- Status: **RETAINED, NOT FIXED.** All reproduction attempts this phase were green
  (provenance in D89-EVIDENCE.md); green reruns are never read as resolution.
- Evidence seam now live: any future occurrence rejects with
  `pollDb timeout — {predicate, errors[], writer{row,checkpoint,journal_mode,t},
  reader{...}, dbPath, deadlineMs, ticks}` (shape proven by the 150-01 Task-3 induced
  smoke, recorded in 150-01-SUMMARY.md).
- Owner: @jmaillot — ping: the next CI or local red in either restore family now
  self-reports its writer/reader fork evidence; feed the bundle to Phase 152's remedy
  selection (adapter-level WAL remedy is Phase 152's job, gated on this phase's and
  Phase 151's evidence).

## Carried from 150-CONTEXT.md

- pollDb helper unification into test/helpers/ — rejected for this phase (D-04);
  revisit as hygiene if a third copy ever appears.

## Out-of-scope observation (logged, not acted on — scope boundary)

- **Transient load-class flake, test/restore-overwrite.test.mjs:882** — under full-suite
  concurrency (first `npm test` run, 2026-12-05, this phase), `restore_lock.claimed_by`
  was still set right after a done overwrite run; green on immediate isolated rerun
  (24/24) and green on full-suite rerun (3383/3351/0 fail/32 skipped). Same timing/
  contention class as the previously logged EADDRINUSE :35055 flake; the file is
  untouched by Phase 150's diff, so no causal link to the instrumentation. Deferred to
  the existing suite-stabilization track.

