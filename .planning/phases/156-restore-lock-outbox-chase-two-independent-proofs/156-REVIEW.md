---
phase: 156-restore-lock-outbox-chase-two-independent-proofs
reviewed: 2026-12-06T19:01:16Z
depth: deep
files_reviewed: 1
files_reviewed_list:
  - server.js
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 156: Code Review Report

**Reviewed:** 2026-12-06T19:01:16Z
**Depth:** deep (cross-file trace into `db-adapter.mjs` tx semantics)
**Files Reviewed:** 1 (`server.js` — commits `5e505622` + `67670df1`, changed hunks in current HEAD context)
**Status:** issues_found

## Summary

The FLK-05 correction (tx-join of the terminal `restore_runs` CAS with the eligible `restore_alert` claim writes) is **mechanically sound**. I traced the fix against the adapter implementation rather than accepting the commit narrative, and every load-bearing assumption holds:

1. **Return-value propagation through `db.tx`** — `pgTx` (db-adapter.mjs:667-687) and `sqliteTx` (646-663) both resolve to the callback's return value *after* `commit`, so `claimsEligible = await db.tx(...)` is true only once the claims are durable, and `runEmailDeliveryPass()` at server.js:4367 genuinely kicks post-commit, un-awaited, as the plan requires.
2. **CAS contract on both backends** — `scope.run` returns `{ changes }` on pg (`rowCount`, db-adapter.mjs:675) and sqlite (`sqliteRun`, :636-638), so the `!res.changes` D-89-28 duplicate-terminal guard at server.js:4359 behaves identically to the pre-fix `db.run` path.
3. **Concurrent duplicate terminal events cannot double-claim** — sqlite txs serialize on the `sqliteTxTail` mutex; on pg the second tx's guarded UPDATE blocks on the row lock and re-evaluates `status = 'running'` against the committed row (0 changes). The `restore-alert:<runId>:<email>` dedup key + `insert or ignore` (rewritten to `on conflict do nothing` by `pgRewrite`, db-adapter.mjs:112-151) remain as a second fence.
4. **No global writer calls inside the tx** — `handleRestoreRunOutcome` (server.js:4391-4432) uses only `scope.get/all/run`; on pg nothing lands outside the checked-out client. The paramless-scope trap was caught honestly by the first green-contrast refusal and fixed at the callsite (`[]`, server.js:4404); no paramless scope call remains in the changed hunks.
5. **Semantics preserved** — MAILER.enabled gate → `false` (no pass kicked, CAS still commits: matches pre-fix behavior), DR `trigger='instance'` skip → `false`, recipient union / dedup key / ctx JSON shapes byte-equivalent, empty-recipient case still kicks the pass (`true`) exactly as before. The sole caller of `handleRestoreRunOutcome` is the new wrapper (grep-verified; the only other repo references are source-text assertions in `test/email-outbox.test.mjs:376`, which still hold).
6. **Rollback path is race-safe** — on an ambiguous pg commit error (commit actually succeeded), the best-effort re-land CAS at server.js:4364 matches 0 rows via the guard; claims survive and the 30-second delivery tick (server.js:15516) picks them up even though the post-commit kick is skipped. Errors no longer propagate out of `writeRestoreRunRow` on claim failure — a deliberate, strictly safer change from the pre-fix behavior (which left the CAS committed and threw to the emitter).

The findings below concern the **failure-path observability** of the new catch block, not the happy path or the race fix itself. Note the protocol constraint on all of them: candidate `67670df1` is the exact SHA handed to Phase 159 for integrated qualification — any byte change invalidates that handoff, so none of these should be fixed ad-hoc on this SHA; route them through the owner / a subsequent authorized correction.

## Warnings

### WR-01: Re-land failure is silently swallowed and the log asserts success before the attempt

**File:** `server.js:4362-4366` (`settleRestoreRunTerminal` catch block)
**Issue:** Three compounding defects in the same error path:
- The warning at :4363 says "terminal history **re-landed** best-effort" in past tense, but it is logged *before* the re-land at :4364 is attempted. If the re-land also fails — likely, since the tx failure may indicate DB unhealth (on pg, pool exhaustion makes both `db.tx` and the follow-up `db.run` fail) — the run row is actually left `running` forever while the only log line claims it re-landed. That inverts the plan's own invariant ("never silently leave a successful restore running") at exactly the moment the invariant matters, and edges toward the phase prohibition "conceal restored data with a permanently running history row".
- `.catch(() => {})` at :4364 discards the re-land error with zero logging — the second failure leaves no trace at all.
- The message hardcodes "claim enqueue failed", but the tx also contains the terminal CAS itself, which can fail before any claim is attempted (connection loss, pool exhaustion, sqlite busy). It also omits `event.runId`, making the line hard to correlate.

**Fix:** (post-159 / owner-routed — do NOT mutate the qualified candidate bytes) Attempt the re-land first, then log the actual outcome, including the run id and a distinct escalation when the re-land itself fails:

```js
} catch (err) {
  let reLanded = false;
  try {
    await db.run(terminalSql, terminalParams);
    reLanded = true;
  } catch (reLandErr) {
    logWarn(`restore run ${event.runId} ${outcome}: terminal re-land ALSO failed (${reLandErr.message}) — row may be stuck 'running'; original tx error: ${err.message}`);
  }
  logWarn(`restore run ${event.runId} ${outcome}: terminal tx failed (${err.message}); history ${reLanded ? 're-landed best-effort under the transition guard, claims NOT enqueued' : 'NOT re-landed'}`);
  claimsEligible = false;
}
```

## Info

### IN-01: Alert loss on the re-land path has only a transient log trace — no persistent marker

**File:** `server.js:4362-4367`
**Issue:** When claim insertion fails, the tx rolls back and the re-land writes the terminal state *without* the claims. The restore-alert email for that run is then permanently skipped — no mechanism re-creates the claims, and the 30-second delivery tick only delivers rows that exist. This behavior is exactly what the plan prescribed ("best-effort terminal history on enqueue error with explicit reviewed outcome"), so it is not a defect in the correction; but the "explicit reviewed outcome" currently lives only in a transient warn log, not in any DB-visible state. Operators cannot later distinguish "done with alert" from "done, alert lost".
**Fix:** Advisory, owner-routed after Phase 159: consider a persistent marker on the re-land path (e.g., a summary suffix on the terminal row, or an audit/ledger row keyed by `runId`) recording that claims were rolled back. Any such change alters the qualified candidate bytes and must go through a new authorization, not a hotfix.

### IN-02: Intermediate commit `5e505622` is not independently correct (bisect hazard) — already documented, no action

**File:** `server.js` at commit `5e505622` (superseded by `67670df1`, both ancestors of HEAD `0829db0b`)
**Issue:** At `5e505622` alone, every sqlite terminal restore transition with MAILER enabled and a non-DR run threw `params is not iterable` at the paramless `scope.all` (adapter tx scopes, unlike the global facade, do not default `params = []` — db-adapter.mjs:691-697 vs :703-714), rolling back the tx and re-landing `done` with zero claims — i.e., silently dropping restore alerts. Fixed three minutes later in `67670df1`. Anyone bisecting onto `5e505622` will observe a claims regression, not the surrounding bug. Recorded here for completeness only: the failure was caught honestly by the green-contrast gate, the refusal row is retained in `evidence/contrast.jsonl`, and the commit message and 156-03-SUMMARY deviation record document it fully. History must not be rewritten (append-only evidence protocol).
**Fix:** None. No action required or permitted on this item.

---

_Reviewed: 2026-12-06T19:01:16Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: deep_
