# Phase 163: FLK-04 Restore Lock Lifecycle - Research

**Researched:** 2026-12-07
**Domain:** Restore-lock ownership semantics (single-row CAS), release-lifecycle ordering, fail-first flake evidence (Phase 156 harness reuse)
**Confidence:** HIGH (all product-side claims verified by reading source this session; all process claims verified from phase/milestone artifacts)

## Summary

The `:882` flake is an ordering + identity problem, not an exclusion-contract problem. Today the lock is a single-row CAS (`restore_lock`, id=1) whose claimant is the **user id**: `claimRestoreLock(userId)` / `releaseRestoreLock(userId)` (`server.js:6940-6947`). Three verified code facts define the fix surface:

1. **Identity collision:** `releaseRestoreLock` CAS-matches on `claimed_by = userId`. Two restore attempts by the same user each store the same claimant string, so either attempt's release can free the other's lock — "ineffective/foreign release" is structurally possible, invisible, and unattributable. D-01/D-02 (attempt token = `restore_runs.id` stored in `claimed_by`) closes this with zero DDL (`claimed_by` is `text` — `server.js:1031`).
2. **Release-after-terminal-write ordering:** in `restoreOverwriteUnit`'s success path, the terminal run-row commit (`emitRestoreEvent {kind:'finish'}` → `restore_runs.status='done'`) is awaited, **then** `await release()` runs (`export/restore.js:1879-1892` region; identical pattern `export/restore.js:2122` project branch). A reader (the test's `ro` reader connection) can observe `done` while the lock is still claimed — the exact "late = cleared after the actual assert read" shape of the `:882` assert (`test/restore-overwrite.test.mjs:882`). D-04's finally/exit gate is the correction site: release must be joined to the attempt lifecycle, not sequenced after the terminal write is externally visible.
3. **Silent CAS-loss:** the unit's `release()` helper swallows release errors (`catch { /* best-effort */ }`, `export/restore.js:1917-1923`), and `releaseRestoreLock` returns a boolean callers ignore on those paths. D-06 requires loud loss. The boot sweep (`sweepStaleRestoreRuns`, `server.js:4708-4717`) is currently **blanket** — it releases *any* held claim unconditionally at boot; D-05 narrows it to dead-run-only (token-joined).

The narrow correction is therefore: token-identity at the claim/release seam (route passes `runId`-backed token; release matches token), release gated by the unit's exit (finally) so it cannot be externally visible before/after inconsistently, loud CAS-loss logging, claimant identity in the two 409 refusal responses, and a dead-run-only boot sweep. Global exclusion (the `where id = 1 and claimed_by is null` CAS and the `restoreLockHeld()` probe at the export-side half, `server.js:11378`, `server.js:12011`, `server.js:12312`) is untouched — SC2 preserved by construction since only the *value* stored in `claimed_by` and the *matching predicate* change, not the exclusion mechanics.

Fail-first evidence reuses the Phase 156 diagnostics harness verbatim (`.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/`: `capture-lock.mjs`, `driver.mjs`, `reader-preload.mjs` — files confirmed present), adding token-identity fields (D-07). The qualifying red must be captured before any token-model change lands (D-08).

**Primary recommendation:** Fix at exactly two seams — (a) claim/release identity (`server.js:6940-6947` + the three route `releaseLock: () => releaseRestoreLock(...)` closures at `server.js:12052/12172/12354` plus the in-process API shim at `server.js:7208-7209`) and (b) the unit exit gate (`export/restore.js` `release()`/finally paths) — with the boot sweep narrowed, refusal 409s enriched, and the 156 harness extended for identity fields. Do not touch the CAS WHERE-clause shape, the D-89-1 refusal gates, or the export-side half.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Lock owner = per-attempt token backed by `restore_runs.id`; each attempt stores its run id as claimant. No new identifier namespace. — Reversibility: costly.
- **D-02:** `releaseRestoreLock` CAS matches on the attempt token (not userId) — two attempts by the same user can never free each other's lock.
- **D-03:** Refusal sites (manual trigger + scheduler, the two D-89-1 sites) expose current claim identity (token + `claimed_at`) in 409 responses.
- **D-04:** Release joins the attempt lifecycle in-process: every restore attempt path releases its own token via a finally/exit gate covering success, failure and throw. The lock never outlives the attempt within a live process; the boot sweep remains crash-recovery backstop only.
- **D-05:** Boot sweep (`sweepStaleRestoreRuns`) becomes dead-run-only: releases claims whose token matches a genuinely dead restore_runs row — never a live run's token.
- **D-06:** Release CAS loss (`changes=0`) is loud — logged and, where in-request, surfaced as a 409-style error. Never silently swallowed.
- **D-07:** Reuse the Phase 156 boundary-capture harness (captureLock adapter, `capture.patch` overlay, `reader-preload.mjs`, classification rules) as-is, adding token-identity fields to the capture schema. Prior indeterminates never rewritten; budget rules per 156-ROUTE caps (2 session-cycles, ≤30 slots, never extended mid-plan).
- **D-08:** Strict fail-first gating: qualifying `:882` red captured BEFORE any token-model change lands (161-CONTEXT D-04 pattern).
- **D-09:** Witness bar is identity-complete or invalid: run id/token, claim CAS result, committed release, actual `:882` read, in-process completion. No honest-gap captures.
- **D-10:** Diagnosis and 20/20 proof slots on SQLite only; CAS is engine-neutral by design (D-89-31).

### the agent's Discretion
- Exact capture-schema field names and layout for the added token-identity fields in the 156 harness.
- Internal structure of the finally/exit release gate, as long as every attempt path (success/failure/throw) is covered and release is loud on CAS loss (D-06).
- How the dead-run-only sweep determines liveness (status check vs token join), as long as it never releases a live run's claim (D-05).

### Deferred Ideas (OUT OF SCOPE)
None. FLK-05 (`:1003 claims.length`) explicitly remains a separate guard per SC3; no evidence conflation.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FLAKE-02 | FLK-04 (restore-overwrite :882 restore_lock) fixed root-cause — one durable lock owner per restore attempt, fail-first evidence, 20/20 proof | Verified root-cause surfaces: userId-keyed release (same-user cross-release), release-after-terminal-write ordering vs the `:882` reader assert, silent best-effort release swallowing CAS loss. Token model (D-01/D-02) + exit gate (D-04) + loud loss (D-06) address each; 156 harness reuse (D-07–D-09) supplies fail-first evidence and 20/20 proof on SQLite (D-10). |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Lock claim/release identity | API/Backend (`server.js` CAS trio) | `export/restore.js` units (consume `releaseLock` closure) | The single-row CAS is the ONLY serialization point (D-89-31); identity change slots into `claimed_by` |
| Release lifecycle gate | `export/restore.js` unit exit paths | Route closures passing `releaseLock` | Units own every exit (success/fail/throw); routes only hand the closure |
| Refusal identity exposure | API/Backend (two D-89-1 refusal sites) | — | 409 responses already built from `restoreLockHeld()` probe; identity is an added field |
| Crash-recovery sweep | Boot sequence (`server.js:15446`) | — | Boot-only backstop; dead-run-only per D-05 |
| Fail-first evidence capture | Diagnostics harness (156, outside product bytes) | Test reader (`ro` connection) | Diagnosis-side only; never ships in product bytes |

## Standard Stack

No new packages. This phase is a pure code+test correction on the existing stack — **Package Legitimacy Audit: N/A (zero external packages installed)**.

### Core (existing, verified)
| Component | Location | Purpose | Why |
|-----------|----------|---------|-----|
| `claimRestoreLock` / `releaseRestoreLock` / `restoreLockHeld` | `server.js:6940-6955` | Single-row CAS trio; WHERE clause IS the compare-and-set, engine-neutral | D-89-26/D-89-31 contract |
| `restore_lock` table (id=1, `claimed_by text`, `claimed_at integer`) | `server.js:1029-1034` | Lock storage — `claimed_by` already `text`, so a run-id token needs **no DDL** | "No DDL ever runs near the lock" rule |
| `sweepStaleRestoreRuns` | `server.js:4708-4717` | Boot sweep (currently blanket) — becomes dead-run-only | D-05 |
| `restoreOverwriteUnit` / `runRestore` / DR unit | `export/restore.js:1903`, `:2495+`, `:2689+` | Restore pipelines with `release()`/finally gates | D-04 correction sites |
| Phase 156 diagnostics harness | `.planning/milestones/…/156-…/diagnostics/{capture-lock.mjs,driver.mjs,reader-preload.mjs}` | Boundary capture + classification rig | D-07 reuse; files confirmed present |
| node:test runner | `package.json` test script | `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` | Existing suite |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Attempt-token in `claimed_by` | New `restore_lock_tokens` table | Rejected: violates "no DDL near the lock" and adds a second serialization surface |
| Event-listener release | Same finally gate | Rejected: weaker exit guarantee; D-04 names finally/exit gate explicitly |

## Architecture Patterns

### System Architecture Diagram

```
 POST /api/backup/restore/overwrite (and import_new / instance-DR / scheduler)
        │
        ▼
 [Refusal gate] exportActive? ──yes──► 409 restore_refused:restoreInProgress   (D-89-1 site A)
        │no            + restoreLockHeld()? ──yes──► 409 (+ NEW: claim identity per D-03)
        ▼
 [Claim] claimRestoreLock(TOKEN)  ── CAS: update restore_lock set claimed_by=TOKEN
        │                          where id=1 and claimed_by is null
        │lost──► 409 (+ identity per D-03)
        ▼
 emitRestoreRunEvent(start)  ──►  restore_runs row (runId = TOKEN basis)
        ▼
 restoreOverwriteUnit({runId, releaseLock: () => releaseRestoreLock(TOKEN)})   [fire-and-forget]
        │
        ├── validating/restoring/verifying stages (emitRestoreEvent → writer seam)
        ├── success: emitRestoreEvent(finish) → release()  ◄── ORDERING SURFACE (flake shape:
        │            terminal row visible BEFORE release committed — reader sees done + held)
        ├── failure: failWith → emit(fail) → release()
        └── throw: finally gate → release()
        ▼
 [Release] releaseRestoreLock(TOKEN) — CAS: claimed_by = TOKEN
        │changes=0 ──► LOUD: log + in-request 409-style surfacing (D-06)
        ▼
 Boot (only): sweepStaleRestoreRuns — dead-run-only:
   release claims whose token joins a dead restore_runs row (status interrupted/failed/done-crashed)
   never a live run's token (D-05)
```

### Recommended Pattern: Token-Identity CAS (verbatim existing shape, new predicate value)

Existing claim/release (the pattern to preserve — only the value changes):

```javascript
// Source: server.js:6940-6947 (verbatim, this session)
async function claimRestoreLock(userId) {
  const res = await db.run('update restore_lock set claimed_by = ?, claimed_at = ? where id = 1 and claimed_by is null', [userId, now()]);
  return res.changes === 1;
}

async function releaseRestoreLock(userId) {
  const res = await db.run('update restore_lock set claimed_by = null, claimed_at = null where id = 1 and claimed_by = ?', [userId]);
  return res.changes === 1;
}
```

Schema (token needs no DDL — `claimed_by` is already `text`):

```sql
-- Source: server.js:1029-1034 (verbatim, this session)
create table if not exists restore_lock (
  id          integer primary key check (id = 1),
  claimed_by  text,
  claimed_at  integer
);
```

Route closure today (the three sites to tokenize — note ALL route claims release via `user.id`):

```javascript
// Source: server.js:12354 (overwrite route; identical at 12052 import_new, 12172 DR) — verbatim
releaseLock: () => releaseRestoreLock(user.id),
```

Pattern 1: **Claim-before-token** fix detail. Routes currently claim (`server.js:12316` overwrite) **before** generating `restoreRunId` (`:12318`) and before the start event. The token basis (`restore_runs.id`) must exist at claim time — either generate the run id first, then claim with it, then emit start (id generation is `uid()`/crypto only, no DB dependency), or claim with a locally generated attempt token and pass it as the run id. The former keeps D-01's "backed by the attempt's restore_runs.id" exact.

Pattern 2: **Exit-gate release ordering.** In `restoreOverwriteUnit`, success currently sequences `emitRestoreEvent({kind:'finish'})` **then** `await release()`; failure releases inside `failWith` after the fail event; unexpected throws release via the outer try/finally region (`export/restore.js:2476-2490`). The correction: one finally gate that always runs release (loud per D-06), with the terminal event and release committed so no reader can observe a terminal run row while the token is still claimed — the exact `:882` "late" classification shape.

Pattern 3: **Probe-based refusal stays.** Refusal sites read `restoreLockHeld()`, never claim-to-test (race-free — `server.js:6951-6955` verbatim comment). D-03 extends these 409 payloads with the current claim identity; the lock row read (`select id, claimed_by, claimed_at from restore_lock where id = 1`, the existing `lockRow` shim at `server.js:7210`) already returns exactly the fields needed.

### Anti-Patterns to Avoid
- **Releasing by userId predicate:** the current bug class — same-user attempts cross-free. Never match release on anything but the attempt token.
- **Silent best-effort release:** `catch { /* best-effort */ }` in `restoreOverwriteUnit`'s `release()` hides CAS loss — D-06 forbids.
- **Blanket boot release:** `update restore_lock set claimed_by = null ... where claimed_by is not null` (`server.js:4716`) would free a live run's claim if a boot raced an active restore — D-05 dead-run-only.
- **Assert-weakening or retry masking:** the `:882` assert and the ordinary gate stay byte-equivalent in strength; no poll-before-assert insertions, no relaxed messages (SC4).
- **Extending the 156 budget mid-plan:** 2 session-cycles, ≤30 slots, hard cap (D-07 / 156-ROUTE).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Flake boundary capture | New capture rig | 156 harness (`capture-lock.mjs`/`driver.mjs`/`reader-preload.mjs`) | D-07 mandates as-is reuse; classification vocabulary aligned |
| CAS concurrency control | In-process mutex / advisory lock | The single-row CAS WHERE clause | Engine-neutral (D-89-31), already atomic on both engines |
| Dead-run detection | Heuristic timers/pollers | Token join on `restore_runs` status | The run row IS the liveness record |
| Witness evidence | Ad-hoc logs | 156 attempts.jsonl / classification fields + new token-identity fields | D-09 identity-complete bar |

**Key insight:** the lock's strength lives entirely in the WHERE clause of two UPDATEs; any "improvement" that adds a second synchronization mechanism creates a second truth. The fix changes *identity values*, not *exclusion mechanics*.

## Runtime State Inventory

Not a rename/refactor phase in the classic sense, but the token model changes the *stored value* of `claimed_by` — inventoried explicitly:

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `restore_lock.claimed_by` currently holds userId strings (transient — always null at steady state; sweep + release clear it). `restore_runs.id` becomes the token basis (ids already `uid()`/UUID — no format change). | Code edit only; no data migration (lock is single-row, cleared at every exit/boot) |
| Live service config | None — no external service holds lock state. Verified: lock exists only in the app DB (`restore_lock` table). | None |
| OS-registered state | None — nothing OS-registered references the lock. | None |
| Secrets/env vars | None touched. | None |
| Build artifacts | None — plain source modules, no compiled artifacts. | None |

## Common Pitfalls

### Pitfall 1: Claim-before-token ordering at the routes
**What goes wrong:** routes claim the lock (`server.js:12316`) *before* generating `restoreRunId` (`:12318`), so a naive token change would claim with `user.id` and release with the token — release never matches.
**Why:** the claim predates the id.
**Avoid:** generate the attempt token (= future run id) first; claim with it; emit start with the same id.
**Warning signs:** any test where release CAS reports `changes=0` on a happy path.

### Pitfall 2: The in-process API shim still speaks userId
**What goes wrong:** `server.js:7208-7209` exposes claim/release actions keyed `body.userId` (and `server.js:7202+` docs the trio). Leaving it userId-keyed creates a second release path that can free a token claim.
**Avoid:** the shim must ride the same token seam (or be updated per the sealed allowlist — it is inside `server.js`).
**Warning signs:** `grep` for `releaseRestoreLock(` showing any call site passing a userId after the change.

### Pitfall 3: Reader-visible terminal row before release
**What goes wrong:** the `:882` reader asserts `claimed_by === null` right after observing the run row `done`. If the finish commit and the release commit are ordered finish-then-release, a reader between the two commits sees a terminal row with the lock held — the flake, deterministically explorable.
**Avoid:** join release to the attempt exit gate so release is committed as part of / before the externally visible terminal state (D-04), and let the fail-first harness capture the late-release classification BEFORE the fix (D-08).
**Warning signs:** any poll loop added before the assert in a test — that would be retry masking (SC4).

### Pitfall 4: Dead-run sweep freeing a live claim
**What goes wrong:** a boot racing an in-flight restore could blanket-release a live token.
**Avoid:** dead-run-only (D-05): join `restore_runs` on the token and release only where the run row is genuinely dead (status crashed/interrupted per the sweep's own marking), never on status='running' rows of a live process.
**Warning signs:** any sweep test where a live run's claim disappears.

### Pitfall 5: Evidence conflation with FLK-05
**What goes wrong:** FLK-05 (`:1003 claims.length` guard) evidence leaking into the FLK-04 ledger violates SC3.
**Avoid:** separate capture runs, separate classification fields; FLK-05 files stay untouched.

### Pitfall 6: Weakening global exclusion via the 409 identity payload
**What goes wrong:** exposing claim identity could tempt callers to act on it (claim-to-test races).
**Avoid:** identity is display/evidence-only; refusal sites keep reading `restoreLockHeld()` (the race-free probe) — no behavior change on the gate itself.

## Code Examples

### Dead-run-only sweep sketch (liveness via token join — Discretion area D-05)

```javascript
// Sketch — final status-set/shape at planner's discretion; constraint: never release a live run's claim
async function sweepStaleRestoreRuns() {
  const marked = (await db.run(
    "update restore_runs set status = 'interrupted', stage = 'failed', error = 'interrupted at boot', finished_at = ? where status = 'running'",
    [now()],
  ))?.changes || 0;
  // After marking, any remaining held claim whose token does NOT join a live row is a crash leftover.
  // Join on token = restore_runs.id (D-01); release only dead ones.
  const released = (await db.run(
    `update restore_lock set claimed_by = null, claimed_at = null
      where claimed_by is not null
        and not exists (select 1 from restore_runs r where r.id = restore_lock.claimed_by and r.status = 'running')`,
  ))?.changes || 0;
  return { marked, released };
}
```

### Refusal identity exposure (D-03 — extends the existing probe pattern)

```javascript
// Existing probe (server.js:6953-6955, verbatim):
async function restoreLockHeld() {
  return !!(await db.get('select claimed_by from restore_lock where id = 1 and claimed_by is not null'));
}
// 409 sites (server.js:12011, 12312; scheduler site via the same gate) add:
//   claim: { token: row.claimed_by, claimedAt: row.claimed_at }  ← from the same single-row read
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| userId-keyed claim/release | Attempt-token keyed (D-01/D-02) | This phase | One durable owner per attempt; same-user cross-release impossible |
| Finish-then-release sequencing | Exit-gate release joined to attempt lifecycle (D-04) | This phase | No reader-observable terminal-with-held window |
| Blanket boot release | Dead-run-only sweep (D-05) | This phase | Crash backstop preserved, live claims never freed |
| Silent best-effort release | Loud CAS loss (D-06) | This phase | "Ineffective release" becomes visible evidence (SC1) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The scheduler refusal site rides the same `restoreLockHeld()` gate as the route sites (grep shows only route gates; scheduler path assumed to funnel through one of the three `claimRestoreLock` call sites) | Patterns/Pitfalls | Minor — D-03 lists "manual trigger + scheduler" as the two sites; if the scheduler has a distinct refusal branch, plan must cover it. Planner should add a verification step: enumerate all `claimRestoreLock` call sites (`server.js:7208, 12017, 12142, 12316` per grep) and confirm which are "manual trigger" vs "scheduler". |
| A2 | Reordering claim-after-id-generation is safe w.r.t. the audited refusal chain (no gate between id generation and claim depends on claim state) | Pitfall 1 | Low — verified route code shows all refusals precede the claim; but the plan should re-read each of the three route funnels before editing. |
| A3 | The 156 harness runs against the current test boot path without modification beyond capture-schema fields | Standard Stack | Medium — harness files exist but were not executed this session; first fail-first session will surface any drift. Mitigated by D-07's as-is mandate and the 156 calibration refusal conditions. |

## Open Questions

1. **Scheduler refusal site enumeration.**
   - What we know: grep shows four `claimRestoreLock` call sites (`server.js:7208` shim, `:12017` import_new, `:12142` DR, `:12316` overwrite); CONTEXT D-03 names "manual trigger + scheduler" as the two D-89-1 sites.
   - What's unclear: which call site(s) the scheduler paths route through (likely import_new/overwrite funnels shared with manual triggers).
   - Recommendation: plan task 0 = enumerate and classify the call sites; D-03 identity exposure applies wherever a 409 leaves.

## Environment Availability

Phase is code+test only on the existing stack; verified locally:

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | tests + server | ✓ | — (existing suite runs via `node --test`) | — |
| SQLite (db-adapter) | D-10 diagnosis/proof slots | ✓ | existing adapter | — |

**Missing dependencies with no fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | node:test (built-in), concurrency 2, timeout 120 s |
| Config file | none — flags live in `package.json` test script |
| Quick run command | `node --test --test-concurrency=2 --test-timeout=120000 test/restore-overwrite.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FLAKE-02 (SC1) | `:882` red captured fail-first, identity-complete (token, claim CAS, committed release, actual read, in-process completion) | diagnosis (harness run, outside suite) | 156 driver invocation against the unchanged baseline | ❌ Wave 0 (harness session, per D-07/D-08) |
| FLAKE-02 (SC2) | Same-user second attempt cannot release first attempt's lock; foreign claim untouched (extends `test/restore-overwrite.test.mjs:1063-1074` shape) | unit/integration | `node --test test/restore-overwrite.test.mjs` | ✅ (file exists; new cells Wave 0 of the fix plan) |
| FLAKE-02 (SC2) | Holder/contender refusal 409 carries claim identity; original release boundary; success + failure cleanup release | unit | `node --test test/restore-overwrite.test.mjs` | ✅ (extend existing suite) |
| FLAKE-02 (SC3) | 20/20 proof slots first-attempt, no retries (SQLite only, D-10) | proof slots | 156 budget protocol (≤30 slots cap, 2 session-cycles) | ❌ Wave 0 (budgeted session) |
| FLAKE-02 (SC4) | Ordinary gate clean; no retry masking / assert weakening | regression | `npm test` | ✅ |

### Sampling Rate
- **Per task commit:** quick run (`test/restore-overwrite.test.mjs`)
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green on the lane's candidate + 20/20 proof record per 156 protocol

### Wave 0 Gaps
- [ ] New test cells in `test/restore-overwrite.test.mjs`: token-identity release semantics (same-user cross-release), 409 identity payload, dead-run-only sweep, loud CAS loss
- [ ] Harness session 1: fail-first `:882` capture with token-identity fields BEFORE any product change (D-08) — gates everything else
- [ ] Harness session 2: 20/20 proof slots on the corrected bytes

## Security Domain

`security_enforcement` not disabled in `.planning/config.json` → included. No new authentication, session, or crypto surfaces. Applicable ASVS categories:

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V4 Access Control | yes (unchanged) | Existing RESTORE_USE / capability gates untouched; correction must not reorder the guard chain (house rule: sameOrigin → requireUser → CAP, guard chain copied verbatim per route comments) |
| V5 Input Validation | yes (new surface: 409 identity payload) | Identity fields come from the DB row (`claimed_by`, `claimed_at`) — pass-through only, no user input echoed; `claimed_at` integer, token is the run-id format (`[A-Za-z0-9_-]`) already validated at generation |
| V6 Cryptography | no | No crypto changes |
| V7 Logging | yes (D-06) | CAS-loss logging rides the existing `logRestoreWarn`/`logWarn` idiom — no secrets in log payload (token = run id, non-sensitive) |

Known threat patterns: none new. Threat note — the 409 identity payload must not become an oracle for unauthorized actors: refusal sites are already behind `requireUser` + capability gates, so identity exposure is operator-visible only. Confirm the refusal gate chain is intact in review.

## Sources

### Primary (HIGH confidence)
- `server.js:6940-6955` — CAS trio + probe (read verbatim this session)
- `server.js:4703-4717` — `sweepStaleRestoreRuns` blanket release (read verbatim)
- `server.js:1022-1034` — `restore_lock` schema + "no DDL near the lock" comment (read verbatim)
- `server.js:12011-12052, 12312-12354` — overwrite/import_new route guard chain, claim-before-runId, `releaseLock` closures (read verbatim)
- `server.js:7208-7210` — in-process lock shim (grep + surrounding read)
- `export/restore.js:1903-1931, 1879-1892, 2122, 2476-2490, 2689+` — unit release funnel, success/fail/throw paths, release-swallowing catch (read verbatim)
- `export/restore.js:631-645` — writer seam / best-effort emitter (read verbatim)
- `test/restore-overwrite.test.mjs:882, 1063-1074` — the flake assert + foreign-claim test shape (read verbatim)
- `.planning/phases/163-flk-04-restore-lock-lifecycle/163-CONTEXT.md` — all D-01…D-10 decisions (read verbatim)
- `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/` — harness files confirmed present (directory listing)
- `.planning/REQUIREMENTS.md` §FLAKE-02; `.planning/config.json`

### Secondary (MEDIUM confidence)
- `.planning/milestones/v3.23-phases/156-…/{156-ROUTE.md, 156-01-PLAN.md}` — budget caps and harness contract (referenced by D-07; not re-read in full this session — planner MUST read per Canonical References)

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Root-cause surfaces (identity, ordering, silence): HIGH — every claim anchored to a verbatim source read this session
- Process/budget rules: HIGH for what was read; MEDIUM for 156-ROUTE details delegated to planner's mandatory reading
- Pitfalls: HIGH (each maps to a verified code location)

**Research date:** 2026-12-07
**Valid until:** 2027-01-06 (stable codebase; no external deps)
