# Deferred Items — Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline

## D-89 Hypothesis Disposition Table (D-05 / ROADMAP criterion 2)

> Format note (2026-12-06): the four rows below are carried as bullet entries (this
> section's original GFM table shape is preserved in git history) because the CLI
> acknowledge writer cannot anchor GFM table rows. Content is unchanged. The
> "UNRESOLVED — no capture" rows remain historically accurate for Phase 150's close;
> the v3.22 audit update block below supersedes their basis with the two 2026-12-06
> captures.

> **v3.22 audit update (2026-12-06, post-verification).** Two captures now exist and this
> table's "no capture" basis is amended accordingly:
>
> 1. **CI main run 47635835842** (2026-12-06, the milestone publication window) — the
>    instrumentation's first live firing. The bundle DID arrive but both probe legs were
>    degraded: `"error":{"message":"db.get is not a function"}` (raw `DatabaseSync` handles
>    passed to wrapper-API callables — v3.22 milestone-audit BLOCKER-1). Its still-valid
>    signal: `errors: []` across `ticks: 1492` — zero read failures for the poll's full 60s
>    lifetime, which **contradicts a persistent observer-error** hypothesis during polling
>    (row 2 below: downgraded from UNRESOLVED to *unlikely-during-poll*; a read that never
>    errored cannot have misread all poll). The other three hypotheses remain UNRESOLVED —
>    the leg rows (the discriminator) were lost in that capture.
> 2. **Local induced smoke 2026-12-06** (post-repair, against the committed 60s call site
>    with a temporarily unsatisfiable predicate): both legs carried full run rows + diverging
>    checkpoint counts (writer `log:19/checkpointed:19` vs reader `log:0`) + `journal_mode:
>    wal` — the D-03 discrimination capability is restored and field-proven.
>
> Repair shipped same-day: `asReaderApi` shim in test/restore-instance.test.mjs
> (transparent for both callable styles), file green 10/10. The NEXT terminal bundle is
> fully discriminating.

Evidence basis: **no D-89 capture occurred** (honest non-reproduction, see
[D89-EVIDENCE.md](./D89-EVIDENCE.md) — 1 natural watch + 10 isolated + 3 concurrency-2
rounds, all green, SHA `fd73aee2`, 2026-12-05). Per D-05 and the plan's Task 2
contract, a hypothesis can only be ruled in/out from a captured evidence bundle; with
no capture, rows are UNRESOLVED unless static file:line analysis permits a bounded
ruling. The instrumentation from 150-01 makes the NEXT occurrence self-diagnosing.


> Table archived verbatim above (2026-12-06); the four rows are carried as bullet
> entries below because the CLI acknowledge writer cannot anchor GFM table rows.
> Content is unchanged.

- Producer failed/delayed (server never wrote or was late writing the run row) — **UNRESOLVED** — no capture. Bounded static note: the writer seam is best-effort by design (restore_runs writer persists start/update/fail/finish events, never failing the caller — `server.js:4292-4333` seam, schema `server.js:1005-1019`), so a swallowed writer exception is architecturally possible; only a capture (writer-leg row at timeout) can rule it in/out. — D89-EVIDENCE.md "Consequence"; server.js:4292-4333
  status: acknowledged
- Observer error (the `ro` reader connection misread or errored all poll) — **UNRESOLVED** — no capture. Bounded static note: the bare catch that swallowed read errors for years is replaced by the D-01 ring (test/restore-instance.test.mjs:476-491, restore-routes equivalent) so any future occurrence exposes persistent reader-side failures in `bundle.errors[]`; the Task-3 smoke proved ring capture works (`no such table` / `ERR_SQLITE_ERROR`). — 150-01-SUMMARY.md Task 3; test/restore-instance.test.mjs noteError ring
  status: acknowledged
- Wrong run/DB identity (polling a different runId or dbPath than the writer used) — **UNRESOLVED** — no capture. Bounded static note: identity is statically sound at the D-89 site — the poll reads `restore_runs where id = ?` with the `runId` returned by the trigger's own API response (test/restore-instance.test.mjs:567-580) against `srv.dbPath` (the same path `openReader` and the server child use). The fork probe's bundle carries `dbPath` + both legs' `journal_mode` to confirm identity on any future capture. — test/restore-instance.test.mjs:567-580 (post-instrumentation numbering); bundle `dbPath`/`journal_mode` fields
  status: acknowledged
- WAL invisibility (writer sees the row, reader does not — true visibility failure) — **UNRESOLVED** — no capture. The D-03 decision table's full signature (writer-sees-row + reader-doesn't + diverging checkpoint log counts, all timestamped) can only be ruled IN from a bundle; checkpoint counts alone never prove divergence, and a checkpoint is never applied as a remedy (Pitfall 3 guard). The 147-BACKUP-EVIDENCE.md fork precedent (PASSIVE log:0 vs log:4) remains the reason this hypothesis stays live. — D89-EVIDENCE.md; 147-BACKUP-EVIDENCE.md fork pattern
  status: acknowledged

## Retained item (D-05, inconclusive-evidence escalation)

**D-89 pollDb timeout — evidence-instrumented; first occurrence captured 2026-12-06 (degraded); seam repaired same-day.**

- Original red: test/restore-instance.test.mjs:620 (`timeoutMs: 60000` — ceiling
  untouched, ROADMAP criterion 3 grep-gated: counts 3/0 and 1/2 held throughout), from
  the 89-05 Boot B phrase-matrix test; CI run 47521563470 (docs-only commit —
  timing/environment-class, not code-class).
- Status: **RETAINED, NOT FIXED.** All reproduction attempts this phase were green
  (provenance in D89-EVIDENCE.md); green reruns are never read as resolution.
- **First live occurrence (CI main run 47635835842, 2026-12-06):** bundle arrived but
  both probe legs errored (`db.get is not a function` — v3.22 audit BLOCKER-1);
  quoted verbatim in 153-EVIDENCE.md §6d; owner adjudicated the recurrence
  environment-class ("Accept & close out"). See the amended hypothesis table above.
- **Seam repair (2026-12-06, post-audit):** `asReaderApi` shim in
  test/restore-instance.test.mjs — timeout-branch legs now pass raw handles through a
  transparent wrapper-API shim; induced-timeout smoke against the committed 60s call
  site proves the bundle carries `row` + `checkpoint` + `journal_mode` on both legs
  (writer log:19/checkpointed:19 vs reader log:0). File 10/10 green.
- Evidence seam live: any future occurrence rejects with
  `pollDb timeout — {predicate, errors[], writer{row,checkpoint,journal_mode,t},
  reader{...}, dbPath, deadlineMs, ticks}` — now fully discriminating.
- Owner: @jmaillot — ping: the next CI or local red in either restore family now
  self-reports its writer/reader fork evidence; feed the bundle to the next
  milestone's remedy selection.
  status: acknowledged

## Carried from 150-CONTEXT.md

- pollDb helper unification into test/helpers/ — rejected for this phase (D-04);
  revisit as hygiene if a third copy ever appears. **DECIDED 2026-12-06 (v3.22
  close): still two copies (restore-instance, restore-routes); no third copy appeared
  — decision stands, no action. Note: the two copies' probe contract intentionally
  diverges (wrapper-API callables vs prepare()-style callables); the v3.22 shim fix
  applies only to the restore-instance copy, which is the only one that needed it.**
  status: acknowledged

## Out-of-scope observation (logged, not acted on — scope boundary) — ROUTED to next milestone 2026-12-06

- **Transient load-class flake, test/restore-overwrite.test.mjs:882** — under full-suite
  concurrency (first `npm test` run, 2026-12-05, this phase), `restore_lock.claimed_by`
  was still set right after a done overwrite run; green on immediate isolated rerun
  (24/24) and green on full-suite rerun (3383/3351/0 fail/32 skipped). Same timing/
  contention class as the previously logged EADDRINUSE :35055 flake; the file is
  untouched by Phase 150's diff, so no causal link to the instrumentation. Deferred to
  the existing suite-stabilization track.
  status: acknowledged
