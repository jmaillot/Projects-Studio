---
phase: 163-flk-04-restore-lock-lifecycle
reviewed: 2026-12-08T10:09:55Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - server.js
  - export/restore.js
  - test/restore-overwrite.test.mjs
  - test/restore-routes.test.mjs
  - test/pg-matrix.test.mjs
findings:
  critical: 1
  warning: 6
  info: 10
  total: 17
status: issues_found
---

# Phase 163: Code Review Report (FLK-04 Restore Lock Lifecycle)

**Reviewed:** 2026-12-08T10:09:55Z
**Depth:** standard
**Files Reviewed:** 5 product/test files (+ 163-01..04 SUMMARY/PROOF/DIAGNOSIS/deferred-items read as governing context)
**Status:** issues_found

## Summary

Scope was established from git (`f61ca76a..HEAD`): `server.js`, `export/restore.js`,
`test/restore-overwrite.test.mjs`, `test/restore-routes.test.mjs`, `test/pg-matrix.test.mjs`.
The token-identity seam (D-01/D-02), the identity-bearing 409s (D-03), the once-per-attempt
exit gate (D-04) and the loud release funnel (D-06) are implemented as described, and the CAS
`WHERE` shapes are genuinely byte-identical (SC2 confirmed at diff level). I ran the three
affected suites: **38/38 overwrite, 32/32 restore-instance+restore-routes, 0 failures.**

The one serious defect is in the **D-05 boot sweep**. The liveness check uses
`restore_runs.status = 'running'` as a proxy for "a live process owns this claim". A crashed
predecessor's row is *also* `status='running'`, so the sweep now refuses to release exactly the
claim it was written to heal — and the marking pass in the same function destroys the liveness
signal forever (converts the row to `interrupted`). Net effect: after any crash mid-restore, the
first restart leaves the lock permanently claimed, which disables **restores and every backup run
(manual 409 + scheduled `skipped_overlap`)** until a *second* restart. There is no in-product
remedy. That is a regression against the 89-02 healing contract and it invalidates the
"boot sweep is the D-04 crash backstop" rationale recorded in `deferred-items.md #3`.

Secondary themes: D-04 ordering is applied to the overwrite unit only (the same
terminal-row-before-release window survives on the import_new and DR funnels), D-06 loudness is
partial (the DR funnel keeps the verbatim `catch { /* best-effort */ }` anti-pattern, plus a
double-release), and the new tracer cell asserts a mid-flight lock state with no barrier — a
timing-dependent assertion in a phase about exactly that class of flake.

## Critical Issues

### CR-01: Dead-run-only boot sweep never heals a crashed restore — lock stays claimed, disabling restores AND all backups for the rest of the process lifetime

**File:** `server.js:4718-4736` (release query `:4720-4726`, marking pass `:4729-4733`); comment `:4707-4717`
**Severity:** Critical

**Issue.** The sweep treats `restore_runs.status = 'running'` as proof of a live owner:

```sql
update restore_lock set claimed_by = null, claimed_at = null
 where claimed_by is not null
   and not exists (select 1 from restore_runs r
                    where r.id = restore_lock.claimed_by and r.status = 'running')
```

After Phase 163, `claimed_by` *is* the attempt's run id (D-01/D-02), so for any restore that
crashed mid-flight the claim **always** joins its own `status='running'` row → the claim is
**kept**. The very next statement then rewrites that row to `status='interrupted'`, so the
liveness signal the release depended on is gone for the remainder of the process's life. Nothing
else releases the claim (verified: no reaper, no staleness bound on `claimed_at`, no admin unlock
endpoint; `sweepStaleRestoreRuns()` is called exactly once at `server.js:15491`).

The resulting state after **one** restart:

| Surface | Behaviour | Evidence |
|---|---|---|
| any restore trigger | `409 backupRestoreInProgress`, forever | `server.js:12048`, `:12177`, `:12354` |
| manual backup run | `409 backupRestoreInProgress` | `server.js:11414-11419` |
| **scheduled** backup run | silently `skipped_overlap` row, no export | `server.js:4601-4610` |
| `/api/backup/restore/current` | `{ idle: true }` — UI says nothing is running | `server.js:12419-12426` |

So a single crash converts into a **silent, indefinite backup outage** that only a *second*
restart clears. The phase's own test pins this state
(`test/restore-overwrite.test.mjs:963-980`: claim untouched **and** row marked `interrupted`) and
the second-boot healing (`:1009-1030`) — i.e. the two-boot dependency is deliberate, but its
consequence (all backups stop) is nowhere stated, and the boot log emits nothing about the
*retained* claim (`server.js:15491-15493` logs only `marked`/`released` counts), so the outage is
invisible.

This also falsifies the D-04 crash-backstop rationale: `deferred-items.md #3` says "the unit's
claim then rides the boot sweep as the D-04-documented crash-recovery backstop". Under this
sweep it does not — it rides the boot sweep and stays claimed with a `running` row, so D-04's
"the lock never outlives the attempt" has no working fallback for crash-class escapes.

Note the pre-existing PG guard documents the contract that is now broken —
`test/pg-matrix.test.mjs:423-439` comments "the boot sweeps must heal both (D-89-31)" — but it
plants `claimed_by='user-pg-stale'` against a row `id='run-pg-stale'`, so the tokens never join
and the cell still passes. Post-163 that claimant shape cannot exist in production.

**Fix.** `status` alone cannot distinguish "crashed predecessor" from "live sibling process", so
one of these is required (all keep D-05's "never release a live run's claim" honest):
1. **Liveness marker (correct, needs owner authorization for the schema touch — D-89-31 bars it
   unilaterally):** store an instance/boot id with the claim and refresh a `claimed_at`
   heartbeat while the unit runs; at boot release claims whose owner boot-id is foreign *and*
   whose heartbeat is older than a bound. (`claimed_at` is written once today and never
   refreshed — `server.js:6964` — so a naive staleness bound would release legitimately long
   runs.)
2. **Pragmatic stopgap:** an admin-only endpoint that force-releases a stale claim (same guard
   chain as the restore triggers), plus a `logWarn` at boot naming the retained token/run id
   when `released` is 0 but a claim is held. That turns an unrecoverable silent outage into a
   recoverable, loud one without weakening D-05.
3. Whichever is chosen, the sweep comment must stop asserting the equivalence
   `status='running' ⇒ live run` (see IN-02).

## Warnings

### WR-01: D-04 ordering is applied to the overwrite unit only — the terminal-row-with-held-token window survives on the import_new and DR funnels

**File:** `export/restore.js:2606-2612` (runRestore finally), `:3311-3313` (DR success), `:3311` predecessor of `:1274`
**Issue.** The correction moves release *before* the terminal commit in `failWith` (`:1947`),
the workspace success path (`:2490-2492`) and the project fragment (`:1883`). The other two
restore funnels still emit the terminal row first and release afterwards:
- import_new: `restoreImportAsNew` emits `finish`/`fail` (`:1274`), then `runRestore`'s `finally`
  calls `releaseLock()` (`:2606-2612`);
- DR: `emitRestoreEvent({kind:'finish'})` (`:3311`) → `cleanup()` → `await release()` (`:3313`).

So a reader of `restore_runs` can still observe a terminal row while the token is claimed on
those two triggers. `163-03-SUMMARY.md:50` states the done-with-held window "is structurally
closed" without that qualifier; any future reader-assert test moved to import_new/DR will flake
identically to `:882`.
**Fix.** Either extend the same release-before-terminal gate to `runRestore`/`restoreInstanceUnit`
(a follow-up plan; the pattern ports directly, see `deferred-items.md #1`), or qualify the claim
to "closed on the overwrite trigger" in the SUMMARY/PROOF text so the invariant is not read as
global.

### WR-02: D-06 loudness is partial — the DR release funnel keeps the verbatim `catch { /* best-effort */ }` anti-pattern and ignores the boolean, and DR refusal paths still double-release

**File:** `export/restore.js:2764-2772` (DR release closure), `:2903`, `:2908`, `:2923`, `:2941`, `:3130`, `:3166`, `:3277`
**Issue.** Amendment 4 bar (i) states "any plan diff must eliminate silence on the loss path;
the `catch { /* best-effort */ }` at :1917-1923 and the ignored `releaseRestoreLock` boolean are
the named anti-patterns". Both named anti-patterns still exist verbatim in the same file, in the
DR funnel: the closure's `catch { /* best-effort */ }` swallows throws and discards the
`changes===1` boolean, so a CAS loss on the DR path is invisible. It is also not once-guarded:
each refusal does `await release(); return failWith(...)`, and `failWith` releases again
(`:2778`) — the exact silent second `changes=0` CAS that 163-03 called a bug and fixed in the
overwrite unit (deviation 1). A stranded DR lock blocks restores *and* backups, as the file's own
comment at `:2757-2761` warns.
**Fix.** Port the overwrite gate into `restoreInstanceUnit` (own `released` flag + `freed === false`
warn + throw warn) and drop the redundant pre-`failWith` `release()` calls. If bar (iv) forbids
that in this phase, state explicitly in the SUMMARY that bar (i) is satisfied only for the
overwrite funnel, rather than listing it as fully mitigated.

### WR-03: The sweep's liveness proxy releases a live run's claim one boot later — it violates D-05's binding constraint under overlapping instances

**File:** `server.js:4720-4733`
**Issue.** Boot 1 keeps a claim because its row is `running`, but then marks that row
`interrupted` (`:4729-4733`). On the *next* boot the same claim no longer joins a `running` row,
so it is released. If the original process is still alive — a rolling container restart, or any
second instance sharing the PG database (a supported backend, `db-adapter.mjs`) — the sweep
releases a **live** run's claim. A new restore (or a restore plus a backup) can then run
concurrently with the in-flight one: two destructive pipelines against the same DATA_DIR/DB, and
the live run's own `finish` CAS is dropped because its row is no longer `running`
(`server.js:4333-4341`), so history reports `interrupted` for a successful restore. The sweep's
own comment (`:4707-4717`) claims a `running` row "is a LIVE run's claim and is NEVER swept" —
true for one boot only.
**Fix.** Liveness must be attributable to a process (owner boot-id/heartbeat as in CR-01 fix 1),
and the marking pass must not rewrite another live instance's row. Until then, document the
single-live-process assumption in the sweep comment and deny/flag multi-instance operation
(`/api/backup` surface) explicitly.

### WR-04: Tracer cell asserts a mid-flight lock state with no barrier — a fresh flake in a phase about flake removal

**File:** `test/restore-overwrite.test.mjs:889-905`
**Issue.** The cell `await`s the POST (which returns immediately after firing the unit
fire-and-forget) and then immediately asserts
`claimed_by === res.data.runId` ("the claimant IS the attempt token"). Nothing orders that read
before the pipeline's release: if the unit completes — or exits early through `failWith` — between
the response and the read, `claimed_by` is `null` and the cell fails. On this machine the
pre-restore snapshot keeps the window wide (~700 ms), but it is a pure timing assumption in the
one test that is supposed to *prove* the token binding. Any environment where the archive/snapshot
path is faster (or any early refusal) makes it red for the wrong reason.
**Fix.** Add a barrier: pass `_hooks: { afterSnapshot: () => new Promise(r => (releaseBarrier = r)) }`
— but note the route does not accept hooks; the practical alternative is a dedicated unit-level
cell that awaits `plantUnitClaim` + an injected `releaseLock` capturing state before release (the
163-03 cells already do this correctly), or poll with `pollRoute` for "claim observed" and treat
"already released with a done row" as a distinct, explicit failure message.

### WR-05: A release failure still leaves a terminal row with the token held — the :882 window is narrowed, not structurally closed

**File:** `export/restore.js:1929-1940`, `:1947`, `:2490-2492`
**Issue.** When `releaseLock()` throws, the gate logs
`release ... closure threw — release not confirmed` and continues; the attempt then commits its
terminal `done` row (`:2492`). A reader doing exactly what the `:882` assert does
(poll `status='done'` → read `restore_lock`) still observes a held token. Likewise `released =
true` is set **before** the `await` (`:1931`), so neither the project backstop (`:2156`) nor any
future retry can re-attempt a transient failure. The CAS-loss path is sound (a `false` result
means we are not the owner), but the throw path leaves the invariant best-effort.
**Fix.** Do one bounded retry before marking `released` (e.g. set the flag only after the first
attempt resolves, and retry once on throw), and/or surface the unconfirmed release in the
terminal event payload (e.g. `releaseUnconfirmed: true` in `finish`/`fail`) so the reader/assert
can distinguish "late release" from "release failed". Also soften the SUMMARY wording from
"structurally closed" to "closed on the success path; release-throw leaves a logged residual
window".

### WR-06: The PG sweep cell now models an impossible production shape and masks CR-01

**File:** `test/pg-matrix.test.mjs:408-446`
**Issue.** The cell plants `restore_runs.id='run-pg-stale'` (status `running`) and
`restore_lock.claimed_by='user-pg-stale'` — two different values. Post-163 the claimant is
*always* the run id, so this configuration cannot occur; the assertion `stale claim released on
pg` therefore only exercises the orphan branch. The real crash shape (claimant == the crashed
run's id) is untested on PG and returns the opposite result (claim retained → CR-01). The cell's
own comment ("the boot sweeps must heal both") states the contract the implementation now breaks.
**Fix.** Extend the cell (or add one) with `claimed_by = 'run-pg-stale'` and assert the intended
post-fix behaviour, whatever the owner decides CR-01 should be: either "released in one boot"
(fix 1/2) or "retained, and the run marked interrupted" (accepted tradeoff) — but assert it
deliberately.

## Info

### IN-01: Stale doc comment — the overwrite unit has no `finally`

**File:** `server.js:12246-12247`
**Issue.** "the unit's finally ALWAYS releases the lock" — after 163-03 the overwrite unit has no
`finally`; it has a once-per-attempt gate plus a backstop. A future reader auditing D-04 ordering
will look for a `finally` that does not exist.
**Fix:** "the unit's once-per-attempt exit gate releases the token before every terminal run row".

### IN-02: Sweep comment asserts an equivalence that does not hold

**File:** `server.js:4707-4717`
**Issue.** "A claim whose token joins a row still status='running' is a LIVE run's claim and is
NEVER swept" — false for a crashed predecessor, which is the common case. The comment also omits
that the retained claim blocks backups (manual 409 + scheduled `skipped_overlap`), which is the
expensive part of the tradeoff.
**Fix:** state the assumption ("single live process per database") and the operational cost
("restores AND backup runs stay blocked until the next boot").

### IN-03: `restoreLockClaimIdentity()` is a second read, not "the same single-row read"

**File:** `server.js:6985-6988` (vs the gate's `restoreLockHeld()` `:6976-6978` and the probe's `:7246`)
**Issue.** The doc comment claims the identity comes "from the same single-row read the probe's
`lockRow` action uses". It is a *new* `db.get` issued after the probe read, so `token`/`claimedAt`
can describe a *different* claim than the one that triggered the refusal (released-and-reclaimed
in between). Evidence-only, so impact is low, but the comment overclaims atomicity. It also
duplicates the probe's SQL verbatim instead of sharing it.
**Fix:** reword to "a follow-up single-row read (display only, non-atomic with the gate)", and
extract the `select id, claimed_by, claimed_at from restore_lock where id = 1` statement into one
helper used by both call sites.

### IN-04: The probe shim accepts an empty token, which claims the lock as `''`

**File:** `server.js:7244-7245`
**Issue.** `String(body.token ?? '')` → a probe call with no token claims `claimed_by=''`, which
satisfies `restoreLockHeld()` (`is not null`) and blocks every restore and backup until the same
probe releases `''` or the next boot sweeps it (no `restore_runs` row has the empty id). Test-only
route, gated by `RESTORE_TEST_TOKEN`, and pre-existing shape — but now that the value is a token,
a cheap guard is worth having.
**Fix:** `const token = typeof body.token === 'string' && body.token ? body.token : null;` and
`return fail(res, 400, 'tokenRequired', 'token required')` when null.

### IN-05: Probe callers still use user-id-shaped token values

**File:** `test/pg-matrix.test.mjs:465-468`, `test/restore-routes.test.mjs:174-215`
**Issue.** `token: 'pg-user-1'`, `token: 'user-1'`, `token: 'restorer-1'` — the field is renamed
but the vocabulary still says "user", contradicting the new claimant semantics (a run id). This is
the kind of naming that lets the next reader reintroduce a userId-keyed release.
**Fix:** rename to `token-1`, `attempt-1`, etc., and adjust the assertion messages.

### IN-06: Global `console.warn` capture with a zero-line assertion is brittle

**File:** `test/restore-overwrite.test.mjs:1054-1064`, cell at `:1136-1144`
**Issue.** `captureWarn` swaps `console.warn` process-wide and the happy-path cell asserts
`lines.length === 0`. Any unrelated warning emitted during the run (db-adapter, emitter,
snapshot path) fails the cell for a reason unrelated to the property under test.
**Fix:** assert `lines.filter(l => l.includes(token)).length === 0`.

### IN-07: `resetWorld()` does not clear `restore_lock`

**File:** `test/restore-overwrite.test.mjs:109-118`
**Issue.** The table list omits `restore_lock`, so unit-level cells rely on each test's `finally`
clearing its own plant. A mid-test failure leaves a claim that silently changes the meaning of the
next cell.
**Fix:** `await db.run('update restore_lock set claimed_by = null, claimed_at = null where id = 1')`
inside `resetWorld`.

### IN-08: Four verbatim copies of the same explanatory comment

**File:** `server.js:12051-12055`, `:12179-12183`, `:12357-12361` (plus `:12088-12091`)
**Issue.** The "Phase 163 (D-01/D-02, Pitfall 1): the attempt token (= the run id) is generated
FIRST…" block is duplicated per funnel. Three copies of a four-line rationale drift independently.
**Fix:** one comment on a small helper (`claimRestoreAttempt()` returning `{ runId, claimed }`) or
a single comment above the first funnel referencing the others.

### IN-09: Identity lookup runs even when no claim can exist

**File:** `server.js:12048-12049`, `:12177-12179`, `:12354-12356`
**Issue.** The `exportActive`-only refusal still performs the extra `restore_lock` read to get an
`undefined` payload. One avoidable round-trip per refused trigger, on throttled destructive
routes.
**Fix:** `exportActive ? undefined : await restoreLockClaimIdentity()`.

### IN-10: `releaseGate` is optional inside the fragment, so the ordering guarantee is caller-dependent

**File:** `export/restore.js:1628-1629`, `:1883`
**Issue.** `if (releaseGate) await releaseGate();` silently skips the pre-finish release when the
gate is not supplied. `overwriteProjectFragment` is module-private today, but the D-04 invariant
now depends on an optional env field with no assertion.
**Fix:** require it (`if (typeof releaseGate !== 'function') throw new TypeError(...)`) or default
to a no-op that logs a warn, so a future caller cannot reopen the window silently.

---

## Verification performed

| Command | Result |
|---|---|
| `node --test test/restore-overwrite.test.mjs` | 38/38 pass, 0 fail (16.7 s) |
| `node --test test/restore-instance.test.mjs test/restore-routes.test.mjs` | 32/32 pass, 0 fail (22.0 s) |
| `git diff f61ca76a..HEAD -- server.js` | CAS `WHERE` shapes byte-identical (SC2); no DDL (D-89-31) |
| `grep -n 'releaseRestoreLock(user.id)' server.js` | 0 hits (token seam complete) |
| `grep -rn 'claimed_by'` outside server.js/export/db-adapter | 0 product consumers (no UI/API reads the claimant) |

The pg-matrix suite was not executed (PG env-gated, 11 skips as recorded in the SUMMARYs); its
analysis above is static.

---

_Reviewed: 2026-12-08T10:09:55Z_
_Reviewer: gsd-code-reviewer subagent_
_Depth: standard_