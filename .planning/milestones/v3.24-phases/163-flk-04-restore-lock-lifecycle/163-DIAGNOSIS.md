# 163-DIAGNOSIS.md — FLK-04 restore-lock `:882` release lifecycle diagnosis

```
Sealed diagnosis note (163-01 Task 3, D-08 / 161-CONTEXT D-04 pattern).
This note GATES plans 163-02 and 163-03: no product-byte edit for FLK-04
may land while this note exists in its sealed form — the seal (manifest
line 1, evidence/163-EVIDENCE-MANIFEST.jsonl) carries the sha256 of these
exact bytes; any later edit invalidates the seal and is an append-only
amendment, never an in-place rewrite.
Written on diagnosis-side files ONLY; zero product bytes touched.
```

## GATE status: CLOSED — the fix is NOT yet authorized

**This note is the GATE over plans 163-02 and 163-03.** Per D-08 (strict fail-first
gating), the qualifying `:882` red — fresh traced, identity-complete (D-09), anchor-
equivalent bytes per the sealed 160 CONTRACTS §FLK-04 — must be captured BEFORE any
token-model change lands.

**The qualifying red was NOT captured.** The reopened budget (2026-12-06 owner ruling,
routed to this phase: 2 session-cycles, ≤30 isolated traced exact-name launches, never
extended mid-plan) was executed to honest exhaustion: **30/30 slots consumed, 1 of 2
session-cycles used, zero `:882` reds observed**. Capture conditions were never relaxed,
no retry was masked, the budget was never extended (D-07).

**Consequence:** the gate stays CLOSED. Plans 163-02/163-03 must NOT edit `server.js`
or `export/restore.js` on the strength of this evidence. The owner must either (a)
authorize a fresh diagnosis budget / an alternative predeclared capture shape (e.g. a
traced full-suite-load replay — the historical red originated under suite load, see
below), or (b) accept a revised gate per an append-only amendment to this note.

## Fail-first campaign record (slots consumed / cap 30)

| Item | Value |
|---|---|
| Budget cap (D-07 / 156-ROUTE reopened ruling) | ≤30 isolated traced exact-name launches, 2 session-cycles |
| Slots consumed | **30 / 30** (1 harness-fault + 2 + 27, all recorded first-attempt, P4) |
| Session-cycles used | **1 / 2** |
| Qualifying `:882` reds | **0** |
| TAP outcomes | 29/29 completed runs green at the exact named case (`1 tests / 1 pass / 0 fail`); 1 run unparsed (harness crash, pre-fix) |
| Observer classifications (valid rows) | `clean-release` ×3 (identity-complete manifest rows) |
| Refusals | 27 observer-fault refusals (harness defect, disclosed below) |
| Baseline integrity (T-163-01) | every run asserted `git status --porcelain` empty on `server.js` / `export/restore.js` / `test/restore-overwrite.test.mjs` AND byte-identity with the sealed candidate pin `7a6eb2a4` on all three files (D-08 anchor-equivalence) — verified before every launch |

### Harness-fault disclosure (honest record, never papered over)

- **Slot 1** — the identity join crashed pre-fix (`routeRunIdDigest` ReferenceError)
  after a completed launch; outcome row retained as `harness-fault`, slot consumed.
- **Chase slots 4–30 (27 runs)** — a driver defect shared one raw scratch directory
  across attempts, so every post-first join saw mixed-generation events and was
  refused on identity-mismatch problems. The observer fault affected ONLY the
  identity-join plane: red detection is TAP-level and was recorded per-run at capture
  time — **all 27 were green, zero reds masked**. The defect is fixed (per-attempt
  private scratch, budget re-read per iteration, 3-refusal circuit breaker, commit
  `e151d756`); the budget was still consumed honestly (a faulty-observer launch is a
  spent slot per P4) and no rerun was manufactured.

## Observed evidence join (identity-complete rows, D-09)

Three identity-complete capture rows sealed in `evidence/163-EVIDENCE-MANIFEST.jsonl`
(all at candidate-pin-equivalent bytes; run coordinates per sealed 160 contract —
candidate `7a6eb2a4…` + HEAD pins `f61ca76a`/`0cce8338` + stage `isolated-traced` +
attempt ids):

| Slot | Attempt | Run/token (sha16) | Claim CAS | Committed release (witness) | Actual `:882` read | In-process completion | Class |
|---|---|---|---|---|---|---|---|
| 2 | `163-flk04-slot2-1796684457115` | `f5573775f74d7cd5` | changes=1 @wall …458018, claimant digest `6d69f77c00a6f327` | @…458102, `actual-882-read-independent-connection` | present, claimed_by **null** @…458102 | observed (done …458064 ≤ release …458064) | `clean-release` |
| 3 | `163-flk04-slot3-1796684476143` | `3b5dc6f730550e2d` | changes=1 @wall …477039, claimant digest `6bbd019258607aeb` | @…477086, `sidecar-readOnly-sample` | present, claimed_by **null** @…477125 | observed (done = release …477086) | `clean-release` |
| 4 | `163-flk04-slot4-1796684494485` | `3b776397bac49486` | changes=1 @wall …495387, claimant digest `10ce5c0bd033887e` | @…495472, `actual-882-read-independent-connection` | present, claimed_by **null** @…495472 | observed (done …495433 < release …495434) | `clean-release` |

Every observed lifecycle classified `clean-release` — the release CAS committed by its
own holder before the actual `:882` read, which saw null. Notably, in-process
completion ordering shows `done` and `release` landing within the same millisecond or
release one tick after done (slot 4: release strictly AFTER done in-process, yet still
committed before the reader's `:882` read reached the lock) — the finish-then-release
window is real but closed before the isolated reader arrives.

## SC1 discrimination framework — mapped to the frozen 156 vocabulary

The four release-failure classes the correction must discriminate (CONTEXT.md SC1),
each mapped to the byte-identical 156 classification vocabulary term it will be
observed as:

| SC1 class | 156 vocabulary term | Discriminator at the `:882` join |
|---|---|---|
| **late** release | `late` | same generation (claimant + claimed_at) still held AT the actual `:882` read, then cleared by its own committed CAS (release CAS wall > read wall) |
| **ineffective** release | `leak` | same generation still held through observed in-process completion, with an explained absent/failed release CAS (or `changes=0` — the D-06 loud-loss signature) |
| **foreign** release | `distinct` | the claim present at the actual read differs from the joined claim generation (actor or claimed_at) — a different holder freed or replaced it |
| **invisible** release | `visibility-indeterminate` | a committed release already preceded the actual read, yet the read saw a claim — stale reader view, never a leak by itself |

(The fifth 156 term, `clean-release`, is the passing shape — release committed by its
own holder before the actual read, which saw null. Terms are byte-identical to the
frozen 156-01 header and were never rewritten.)

## Root-cause surfaces (statically verified at the cited coordinates, bytes identical to candidate pin `7a6eb2a4`)

1. **Identity surface** — `server.js:6940-6947` (read verbatim this session): the CAS
   trio keys the lock on `userId`. `releaseRestoreLock(userId)` matches
   `claimed_by = userId`, so two attempts by the same user store the same claimant and
   either attempt's release can free the other's lock — a **foreign**-release shape
   structurally possible, invisible, and unattributable today.
2. **Ordering surface** — `export/restore.js:1879-1892` (read verbatim): the success
   path awaits the terminal run-row commit (`emitRestoreEvent {kind:'finish'}`) and
   only then releases; identical pattern at `export/restore.js:2122` (project branch).
   A reader resolving the done poll inside that window sees `done` while the lock is
   still claimed — the **late** shape of the `:882` assert
   (`test/restore-overwrite.test.mjs:882`, "the lock released").
3. **Silent-loss surface** — `export/restore.js:1917-1923` (read verbatim): the unit's
   `release()` swallows release errors (`catch { /* best-effort */ }`) and callers
   ignore the `releaseRestoreLock` boolean — an **ineffective** release is currently
   invisible to evidence (D-06 will make CAS loss loud).

**Honest caveat:** these surfaces are code-verified, but the `late` mechanism is NOT
confirmed by a captured red — the isolated traced shape closed the window 30/30 times.
The historical red (Phase 150 full-suite log, sha256 `f88368d6…bf002ae`, independently
validated in 156-02 against `:867:1` / `:882:12`) originated under full-suite load;
the isolated traced shape may be structurally unable to reproduce it, which is itself
diagnostic signal (the window closes within one scheduler tick without suite load).

## Budget consumed

**Slots: 30 used / cap 30. Session-cycles: 1 used / cap 2.** The budget is exhausted;
no further capture launches are authorized under D-07 ("never extended mid-plan").
Any further chase requires an owner ruling (fresh budget or predeclared alternative
shape) recorded as an append-only amendment to this note or its successor.

## What 163-02/163-03 may do while the gate is CLOSED

Nothing on product bytes. Permitted: further diagnosis-side work, planning, and this
note's append-only amendments. The moment a qualifying red exists (identity-complete,
sealed in the manifest), an amendment recording it re-opens the gate and the sealed
correction plans may proceed against it.

---

*Phase: 163-FLK-04 Restore Lock Lifecycle · Plan: 163-01 Task 3 · Sealed: 2026-12-08*

---

## AMENDMENT 1 (2026-12-08) — Owner ruling: predeclared alternative capture shape (append-only per the seal above)

- **Owner decision (2026-12-08, option 1 — amendment route):** a fresh capture is authorized under a **PREDECLARED ALTERNATIVE CAPTURE SHAPE**: a traced full-suite-load replay — `npm test` (= `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`, 227 test files) with the reader-preload instrumentation active (`NODE_OPTIONS=--import reader-preload.mjs`, `GSD_156_TRACE=1`), i.e. **the historical red's actual shape** per `150-full-suite.log` (the Phase 150 red was a full-suite run).
- **Rationale:** the isolated traced shape closed the done↔release window 30/30 times (zero reds; every observed lifecycle `clean-release`, done↔release landing within ~1 ms in-process) while the historical red originated under full-suite load. Under suite concurrency the scheduler can stretch the window between the terminal `restore_runs` commit and the `restore_lock` release CAS arbitrarily — the exact `late` shape the sealed contract qualifies.
- **Budget rules for the amended shape (reset per this ruling — never invented beyond it):** a **fresh slots ledger** (`evidence/capture-attempts-amended.jsonl`, append-only, intent-before/outcome-after, P4 first-attempt outcomes retained) with the same caps mirrored from D-07/156-ROUTE: **≤30 slots, ≤2 session-cycles, never extended mid-plan**. One full-suite replay = one slot. A session/time boundary reached before the cap is an honest hard-stop, reported as such.
- **Identity requirements unchanged (D-08/D-09):** fresh traced, identity-complete (run id/token, claim CAS result, committed release, actual `:882` read, in-process completion — no honest-gap captures), anchor-equivalent bytes (baseline-integrity refusal re-asserted before every launch), classified against the frozen 156 vocabulary, zero FLK-05 rows (SC3). Qualifying := TAP red at the named case (`:882`, "the lock released") AND classification `late`.
- **Loaded-shape join scoping (predeclared before any launch):** under suite concurrency, events are scoped to the failing/replaying lifecycle by writer child pid (each test case boots its own fixture server child, so the writer pid's statement rows are one case's lifecycle), the reader worker pid (done-poll rows joining the writer's run digest), time windows from the writer child's boot row, and the fixture dir whose sidecar sample series contains the claim's claimedBy digest. Join classification is computed by the same frozen `joinLock` classifier on the scoped rows — the vocabulary and identity bar are byte-identical to the isolated shape.
- **Observer perturbation (recorded, never chased):** full-suite instrumentation may surface failures in OTHER test files (timing-sensitive tests under the preload's buffered-emission overhead). Per the 156 loaded-replay discipline, run-level anomalies in other files are recorded as run-level facts in the slots ledger and are never chased, never attributed to the FLK-04 boundary, and never grant or deny qualification credit — the named `:882` case alone is judged.
- **Gate effect:** the GATE over 163-02/163-03 REMAINS CLOSED until a qualifying identity-complete red from this amended shape is sealed in the manifest. If the amended budget expires with no red, the honest negative for the amended shape is recorded here and the gate stays CLOSED. On a qualifying red, a closing amendment marks the gate OPEN on that sealed evidence.

---

## AMENDMENT 2 (2026-12-08) — CLOSING: amended shape exhausted honestly — NO qualifying red — GATE STAYS CLOSED (append-only per the seal chain above)

- **Amended budget fully consumed:** **slots 30 used / cap 30, session-cycles 1 / cap 2** (ledger `evidence/capture-attempts-amended.jsonl`, 30 intent/outcome pairs, intent-before/outcome-after, P4 first-attempt outcomes retained; nothing rerun, no slot manufactured).
- **Result: honest negative, same shape as the isolated chase.** 30/30 traced full-suite replays of the historical red's actual shape (`npm test` + reader-preload) produced **zero reds at the named case** (`:882`, "the lock released") — every lifecycle classified `clean-release` against the frozen 156 vocabulary, every sealed manifest row identity-complete under D-09 (`runIdToken`, `claimCas`, `committedRelease`, `actual882Read`, `inProcessCompletion` all present), zero FLK-05 rows, zero refusals, zero dropped decisive markers. The baseline-integrity refusal check passed before every one of the 30 launches.
- **Recorded coverage limitation (not a refusal):** under suite load the 40 ms sidecar sampler can miss the ~1 ms claim window, so the scoped-dir join fails on some rows; per the predeclared loaded-shape join scoping, this is a recorded per-row coverage limitation — a genuine `late` red would still yield `qualifying=true` (the named-case TAP failure and the frozen-vocabulary classification do not depend on the sidecar join), so the negative is sound: no red occurred to qualify.
- **Bookkeeping transparency (driver, not evidence):** the background chase loop was interrupted after ordinal 28 (machine-sleep window); ordinal 28 landed and is counted. A `budgetState()` slot-count bug (filtering on the isolated shape's `slotKind`) mislabeled amended rows `slot=1` and deferred the cap — fixed (commit `01761b05`), slots re-established by outcome-row ordinal via annotation row 1 in the amended ledger, and resumed launches carried correct slots 29–30. The bug affected bookkeeping labels only; every evidence byte (identity, classification, red) is independent of the slot label.
- **Gate effect (final for this plan):** the GATE over **163-02/163-03 REMAINS CLOSED**. Two independent capture shapes — isolated traced (30/30) and traced full-suite load, the historical red's actual shape (30/30) — closed the done↔release window in this candidate every time. The historical red (150-full-suite.log) stays attributed to the pre-fix build; both budgets are exhausted and **cannot be extended** (D-07). Any further chase requires a new owner ruling with a fresh budget against a successor note.
- **Carry-forward for 163-02/163-03 planning:** the fix targets in `export/restore.js:1879-1892` (release swallows CAS loss; callers ignore `releaseRestoreLock`) stand as code-verified regardless of capture outcome; the D-06 loud-CAS-loss requirement in the sealed diagnosis is the actionable correction surface. FLK-04's reproduce-at-will red remains uncaptured; any future reopening must state a new mechanism hypothesis, not rerun these shapes.

---

*Phase: 163-FLK-04 Restore Lock Lifecycle · Plan: 163-01 Amendment 2 (closing) · Sealed: 2026-12-08*

---

## AMENDMENT 3 (2026-12-08) — Owner ruling option 1: hypothesis validation BEFORE capture — all three predeclared hypotheses refuted by attribution evidence — NO fresh budget opened — GATE STAYS CLOSED (append-only per the seal chain above)

- **Owner decision (2026-12-08, Amendment 3):** before any capture, validate the historical red's BUILD ATTRIBUTION and byte-diff the lock-lifecycle path from the red's build to the current pinned baseline; choose among three predeclared hypotheses — (a) pre-fix attribution / verified-fixed-upstream, (b) inter-test lock carryover, (c) multi-tenant concurrent restore — and only then predeclare a capture shape. Resolution recorded below; **validation refuted all three**, so no capture budget is opened and no chase is run.
- **Build attribution (validated):** the historical red (`150-full-suite.log`, sha256 `f88368d6…bf002ae`) ran against `projects-studio@3.21.5` (log header) with the red retained at the then-main tip — tag `v3.21.5` = commit `f326fde1` (2026-12-05, per 147-04 record `8f31fb38`: "main-tip red retained un-rerun"). Within the v3.21.5→v3.21.6 window the only commit touching the lifecycle files is `6cd2bb42` (148-02 wiki breadcrumb, zero restore content), so the attribution is window-stable: the red's lock-lifecycle bytes are `f326fde1`'s bytes regardless of the exact in-window run point.
- **Byte-diff red-build → current pinned baseline (`7a6eb2a4…` family, HEAD `d78c1fd6`):**
  - `export/restore.js` — **byte-identical**: blob `8a95fb179563e04dfe6a2f7fdfc97d8221bd19bd` at BOTH `f326fde1` and HEAD. The entire release path — finish-then-release (`:1879-1892`), the silent best-effort catch (`:1917-1923`), the release-CAS idempotence note (`:2734`) — is **unchanged since the red's build**.
  - `test/restore-overwrite.test.mjs` — **byte-identical**: blob `9ee8c898e8484473fdf1858722cfd4c5a6a0fe9c` at both refs (the `:882:12` assertion is the same bytes that failed in the red).
  - `server.js` — changed (`be624a40…f098` → `54886958…ae01`): exactly two hunk clusters, both accounted for — (1) the **156-03 FLK-05 tx-join** (`5e505622`, 2026-12-06: `settleRestoreRunTerminal` joins the terminal `restore_runs` CAS with its outbox claim writes in one `db.tx`) — which POST-DATES the red and does not touch any lock CAS; (2) wiki page hunks (`sendWikiHtml`/`wikiNotFoundPage`/`handleWiki`) — zero restore content. The lock CAS trio (`claimRestoreLock :6941`, `releaseRestoreLock :6946`, `restoreLockHeld :6954`) and the boot sweep (`sweepStaleRestoreRuns :4710-4720`) are unchanged.
- **Hypothesis adjudication:**
  - **(a) PRE-FIX ATTRIBUTION — NOT VALIDATED.** The ruling's (a) trigger ("the release path bytes genuinely changed since the red's build") is FALSE: the release path is byte-identical. No prior phase corrected the lock lifecycle; 161/162 listener/boot work did not touch `export/restore.js`. The honest resolution is therefore NOT "verified fixed upstream". (Recorded nuance, diagnostic signal only: the tx-join incidentally **narrows the observable done→release window** — `done` becomes visible only at the heavier joined commit instead of mid-sequence before the claim enqueues — which is a plausible timing explanation for why the Amendment-1 replays stayed clean; it is NOT a fix: the root surfaces and the release-after-finish ordering survive byte-identical.)
  - **(b) INTER-TEST LOCK CARRYOVER — REFUTED STRUCTURALLY.** `bootOverwriteWorld()` (`test/restore-overwrite.test.mjs:792`) boots a **private fresh world per case** (`fs.mkdtempSync` dataDir, own server, own SQLite DB, `closeWorld` rmSync's it at teardown), and `sweepStaleRestoreRuns` releases any stale claim at boot. The failing read at `:882:12` targets `w.ro` — the case's own fresh DB. A prior test's claim cannot exist in it. The red's `actual` (`claimed_by = '49136560-323f-4acc-b206-37422c90f734'`) is a `claimed_by` **userId** (the CAS at `server.js:6941` stores the triggering user's id) — i.e. THIS case's own claimant (the `ow-op@test.local` Backup Operator), not a foreign lock.
  - **(c) MULTI-TENANT/CONCURRENT RESTORE — REFUTED STRUCTURALLY.** The named case triggers **exactly one restore** on a private per-world DB; `node --test` runs each file as its own process against its own worlds, so cross-file restores cannot share the single-row lock. There is no second restore to race at this assertion.
  - **Net:** the red's anatomy (one restore, private DB, poll observed `done`, `claimed_by` still this case's op user at the `:882` read) is **exactly the sealed diagnosis's `late` shape** — same-run finish-then-release. All three predeclared alternatives are refuted; the sealed diagnosis stands unchanged.
- **Resolution rule (predeclared, applied):** with (a) not validated and (b)/(c) refuted, there is no evidence-supported mechanism left to chase — running a capture against a refuted hypothesis would manufacture evidence, and D-07 precludes re-running the two exhausted shapes. **No fresh slots ledger is opened; no capture budget is consumed (0/0).** The GATE over 163-02/163-03 **REMAINS CLOSED** on the sealed Amendment-2 evidence; 163-02/163-03 remain CORRECTION plans (not verification/no-op re-scopes — the lifecycle was never fixed).
- **Carry-forward for 163-02/163-03 planning (new, evidence-based):** (1) the root correction targets are byte-stable since the red's build — the diff surface for the fix is exactly the sealed one; (2) the 156-03 tx-join's incidental window-narrowing means the flake's reproduction floor under current bytes is likely LOWER than at the red's build — verification of any 163-02/163-03 correction must not use "red no longer reproduces" as its success bar (it may already be near-zero by timing luck); the bar stays structural (loud CAS-loss release per D-06, release-after-finish ordering made verifiable); (3) `claimed_by` stores a userId, not a runId — D-09 identity captures keyed on run tokens remain the only way to bind a held claim to its lifecycle.
- **Attribution evidence:** sealed as an `attribution` row in `163-EVIDENCE-MANIFEST.jsonl` (blob hashes above are the machine-checkable pins).

---

*Phase: 163-FLK-04 Restore Lock Lifecycle · Plan: 163-01 Amendment 3 (validation, no chase) · Sealed: 2026-12-08*

---

## AMENDMENT 4 (2026-12-08) — Owner ruling: fail-first rig exhausted by evidence — GATE RE-SCOPED to OPEN-under-structural-bars over 163-02/163-03 (append-only per the seal chain above)

- **Owner decision (2026-12-08, Amendment 4):** the fail-first qualification bar for FLK-04 is discharged **by evidence, not by capture**. Rationale: the rig is honestly exhausted — 60/60 capture slots across two independent predeclared shapes (30 traced isolated + 30 traced full-suite-load, the historical red's actual shape) produced zero named-case reds and 30/30 + 30/30 `clean-release` identity-complete lifecycles; Amendment 3 refuted every alternative mechanism hypothesis by attribution and byte-diff evidence; and the tx-join timing finding explains why reproduction is unobtainable under current bytes (the 156-03 tx-join incidentally narrowed the observable done→release window). Requiring a fresh red before correction would demand evidence the current build is timed to withhold — the rig's own signal says the mechanism is understood and the correction surface is pinned.
- **Re-scope:** the gate over **163-02/163-03 moves from CLOSED-pending-red to OPEN-under-structural-bars.** Product-byte edits in those plans are now **authorized** — within the sealed diagnosis's correction scope (the three verbatim root surfaces: `server.js:6941-6947` userId CAS discipline · `export/restore.js:1879-1892 + :2122` finish-then-release · `:1917-1923` silent best-effort catch) and under the structural bars below. The original "no product-byte edit before a qualifying sealed red" clause of the depth-1 seal is superseded BY THIS APPEND-ONLY AMENDMENT (earlier seal rows remain historical pins of prior note states; this row + the depth-5 seal govern).
- **Structural success bars (mandatory for 163-02/163-03 verification — carried from Amendment 3, now binding):**
  - **(i) Loud CAS loss per D-06:** a lost/failed release or claim CAS must produce an explicit, observable failure path — error return, log, or telemetry — never a silent continue. The `catch { /* best-effort */ }` at `export/restore.js:1917-1923` and the ignored `releaseRestoreLock` boolean are the named anti-patterns; any plan diff must eliminate silence on the loss path.
  - **(ii) Structural verification ONLY:** success is verified by review of the CAS-trio code (claim `server.js:6941`, release `:6946`, probe `:6954`, release path in `export/restore.js`) and by **behavioral test assertions on the loud-loss path** (simulate a lost claim, assert the observable failure). **NEVER by "the red no longer reproduces"** — reproduction is already near-zero by tx-join timing luck and carries zero correction signal.
  - **(iii) Identity discipline:** `claimed_by` stores a **userId**, not a runId — D-09 run-token identity remains the only binding between a held claim and its lifecycle; any new observability added by the correction should preserve or strengthen this (run-token binding), never weaken it.
  - **(iv) Minimal, scoped diff:** the release path has been byte-stable since the red build (`8a95fb17…` from `f326fde1` to the Amendment-3 baseline); any change must be minimal and scoped to the sealed diagnosis's narrow correction scope — no opportunistic refactors, no schema changes near the lock (D-89-31: no DDL ever runs near the lock), no widening of the blast radius beyond the three root surfaces.
- **Budget effect:** no capture budget is opened by this amendment (the rig is closed at 60/60 + 0/0-attribution). Verification of 163-02/163-03 is structural; if a future phase needs runtime evidence, it requires a NEW owner ruling with a fresh mechanism hypothesis (the two exhausted shapes are precluded from rerun per Amendment 2).
- **Seal:** this amendment is pinned by seal chain **depth 5**; the audit (`audit diagnosis --require-gated --budget-check`) must report the depth-5 seal and gates 163-02/163-03.

---

*Phase: 163-FLK-04 Restore Lock Lifecycle · Plan: 163-01 Amendment 4 (gate re-scope) · Sealed: 2026-12-08*
