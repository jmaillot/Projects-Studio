# 155-ROUTE.md — FLK-03 diagnosis route (Plan 155-02, task 155-02-01)

Frozen: 2026-12-06, at the P6/D-14 bounded stop. Canonical protocol:
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
(cited per P8). Historical record: `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-03.md`.
Offline historical reconstruction: [155-HISTORICAL.md](155-HISTORICAL.md) (classification **indeterminate**).

route: owner-review

Unresolved diagnosis at the declared budget stop (2 completed cycles, no named
mechanism) **and** missing historical identity acceptance (the archived red has
no owner/stage/identity data — never backfilled from replay). Per the plan
task action, owner-review is mandatory for either condition; both are present.
Task 155-02-02 (blocking-human checkpoint to @jmaillot) is therefore triggered
immediately — never batched to Phase 159 (P6/D-03).

## Predeclaration (recorded before the first invocation, 2026-12-06 15:32Z)

- Cycle 1: exactly 1 loaded replay — `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`
  (full suite, no selector, no forced :35055); up to 15 isolated exact-name invocations.
- Cycle 2 (warranted only if cycle 1 left the mechanism unresolved): exactly 1
  loaded overlapping-subset replay — `node --test --test-concurrency=2 --test-timeout=120000
  test/groups-config-api.test.mjs test/group-mappings-api.test.mjs`, worker
  overlap verified in the event stream; up to 15 isolated (planned ≤5).
- Stop: mechanism proved · discriminator disproved · earlier of 30 isolated or
  2 completed cycles without a named mechanism. No other loaded or isolated retries.
- Attestation: the main working tree **is** the anchor-equivalent checkout —
  `git diff --exit-code 91f0fc8f… -- . ':!.planning'` clean at every run
  (re-verified after all runs). Executable identity per attempt = tree HEAD SHA
  in each intent row; diagnostic overlay attested separately by hash:
  capture.mjs `8b2563644c42f304bfe5b8bfced4f755f4fe94703ef7173a6cbb7ff4c7292bf6`,
  driver.mjs at run time `37bc77a04544bffae06d972a29ac568d6bddcf60c8ae065918e8cf3d6fa72858`
  (two post-run driver fixes below are audit/writer fixes, not discriminator
  refinements). No discriminator refinement was made — none logged, none run.

## Attempt ledger (append-only: evidence/attempts.jsonl, DIAGNOSIS_AUDIT_OK)

| Attempt | Kind | Command/conditions | Result | Coverage |
|---|---|---|---|---|
| diag-c1-loaded | loaded replay | full suite, conc 2, 534s, exit 0 | **3384/3351/0/33 — byte-identical to the Phase 153 pre-chase gate reference (feefd23b, separately attributed)**; named case passed at 885ms | 685 boots; 587 exact kernel joins; 677 independent post-exit release observations |
| diag-c1-iso-01…10 | isolated ×10 | exact-name command, fresh process+fixture, traced | all 15 TAP-qualified passes | per attempt: 2 boots; child-side kernel self-join on boot 1; boot 2 overlay-only (listening window 43ms < one ss round-trip ~60ms) |
| diag-c2-loaded | loaded replay | groups-config + group-mappings subset, conc 2, 20s, exit 0 | no EADDRINUSE; **worker overlap PROVED** (workers 2612276: 29 boots 04.623–18.997, 2612277: 8 boots 04.622–08.025 — windows intersect) | 37 boots; 30 exact kernel joins; 37 independent release observations |
| diag-c2-iso-11…15 | isolated ×5 | exact-name command, fresh process+fixture, traced | all 5 TAP-qualified passes | same shape as c1 isolated |

Trace links: per attempt, the paired `-outcome-raw` row's `rawStorage` points at
the private raw dir (`/tmp/phase155-raw-*`, events-*.jsonl + samples-driver.jsonl).
Raw scratch is non-durable; durable evidence is the ledger row metadata itself.
`eaddrinuseSeen` on stdout: false in both loaded replays (nothing surfaced).

## Counts (separate counters; unknown ≠ zero)

- **Complete:** loaded 2/2 cycles; isolated 15/15 ran and passed (NOT proof credit — P2 qualification slots are a separate, unspent artifact).
- **Leakage instances:** **0.** No stale holder after a completion boundary, no
  live-sibling contention, no external owner, in any of 722 boots across 17 attempts.
- **Unknown / partial-coverage (counted, not zeroed):**
  - 41 while-listening samples whose ss-resolved owner's `/proc` start read raced
    child death (start:null → PID-reuse unexcludable → classifier `inaccessible`,
    never counted as owner or as no-owner) — 40 in c1, 1 in c2.
  - Isolated attempts: no independent post-exit kernel sample per attempt
    (runAttempt has no sidecar sampler; release observed via overlay
    listener-close + child-self-exit only) and kernel identity join on 1 of 2
    boots per attempt (boot-2 listening window shorter than ss latency).
    Independent join+release for this exact case exists from the Wave-1 tracer
    (TRACER_OK ×3, calibration.jsonl rows on committed bytes).
- **Unrun:** 0 of the predeclared attempts; 15 isolated reservations and 1
  loaded slot per cycle remain unspent under the caps (15/cycle, 30 total).

## The only two EADDRINUSE events (both designed refusals — NOT the FLK-03 mechanism)

One per loaded replay, identical shape, attributed to the T-147-01 test
(`test/group-mappings-api.test.mjs:417–452`):

- Worker pre-binds a **decoy** 200-responder on an ephemeral port
  (`group-mappings-api.test.mjs:427` — c1: port 46633 @15:36:48.669; c2: port 40813 @15:44:10.788).
- `startServer({ port: decoyPort })` spawns the child; the child's bind at
  `server.js:15481` refuses with EADDRINUSE ~290–340ms later **because the
  test's own decoy still holds the port by design**; child exits 1.
- The owned-readiness gate refuses the boot (`/did not start/`), `assert.rejects`
  passes as designed, the decoy closes in `finally` (worker close events
  seq 91/92 in both replays), and the next freePort probe shows the normal
  same-millisecond assign→close shape.

This is the **occupied-port control shape**, which the plan explicitly bars
from serving as a deterministic red: the holder is known, same-worker,
same-test, and absorbed. It never surfaced to test output.

## Join of archived red × replay evidence (distinctions preserved)

| Distinction | Archived red (FLK-03) | This replay campaign |
|---|---|---|
| Stale holder after completion | **not recorded in cited archive** | 0 instances in 722 boots |
| Temporary predecessor (teardown in progress) | not recorded | 0 instances |
| Live sibling after probe release | not recorded | 0 instances (cycle-2 worker overlap proved — siblings coexisted and did not collide) |
| External owner | not recorded | 0 instances |
| Designed occupied-port refusal (T-147-01) | n/a | 2 instances, fully attributed, absorbed |
| Indeterminate | **the archived red's classification** (no owner/stage/boot-ordinal data exists anywhere in linked archives) | 41 partial samples, honestly counted, none hidden |

No same-case red was captured: the exact historical command shape passed
cleanly, byte-identical totals to the pre-chase gate reference. Therefore:

- **route: fix is NOT available** — no named mechanism on the historical red,
  no preserved P1 fail-first evidence, no comparable red. Nothing is corrected;
  helper bytes are unchanged (anchor diff clean).
- **route: exception is NOT self-serviceable** — the D-03 bar requires the
  discriminator to have run on the historical red; the historical red's
  identity is `not recorded in cited archive`. Acknowledgement alone does not
  satisfy the locked bar; only @jmaillot can resolve the gap explicitly.

## What remains unknown

1. Whether the Phase 149 red would reproduce at all on the anchor bytes (one
   full-suite replay + one overlapping-subset replay say: not in these runs).
2. The historical red's owner identity, boot ordinal and failing stage —
   absent from all linked records (see 155-HISTORICAL.md archive search).
3. Whether a rarer contention shape exists outside the two sampled load shapes.

## Proposed reopening trigger

Any **same-signature red** — `EADDRINUSE` refusing a `server.js` bind in a
`groups-config-api`/`group-mappings-api` boot under suite load — captured with
an active identity trace (pid + /proc starttime + socket inode + fd join +
netns), at the then-current anchor-equivalent bytes; **or** provision of the
original Phase 149 raw logs with independently verifiable provenance (checkpoint
option `provide-historical-trace`). Either reopens the chase without waiving
the protocol.

## Owner decision (task 155-02-02) — RECORDED

Options presented to @jmaillot at the immediate blocking checkpoint:
`accept-exception` (only if the historical-identity gap is explicitly
acknowledged AND zero adequately-sampled isolated leakage stands — leakage is
0, sampling has the recorded partial-coverage caveats above),
`provide-historical-trace` (original evidence reference; reclassification
appended here, then route re-evaluated without spending more attempts), or
`keep-open` (chase stays blocked until evidence or an explicit replan resolves
it). Owner response with reference/date to be appended below. Never proceed on
silence or inferred approval.

> **Owner decision: keep-open (option 3).** Decided by @jmaillot,
> 2026-12-06, via the task 155-02-02 blocking-human checkpoint response.
> The chase stays **open**; no exception is granted, no fix is credited,
> helper bytes remain unchanged. Outstanding evidence condition (standing,
> as recorded above): the missing historical identity (original Phase 149
> raw logs, `provide-historical-trace`) and the insufficient-coverage
> blocker. Reopening trigger: as proposed above — a traced same-signature
> red (`EADDRINUSE` refusing a `server.js` bind in a
> `groups-config-api`/`group-mappings-api` boot under suite load, captured
> with pid+starttime+inode+fd+netns identity at anchor-equivalent bytes),
> or independently verifiable Phase 149 raw logs. Phase 155 Wave 3 (155-03)
> remains **blocked** until evidence or an explicit replan resolves the
> chase. No further diagnosis attempts were spent after the bounded stop;
> no immutable evidence row was rewritten.

`audit-diagnosis --require-route` is intentionally NOT satisfied at this stop
(owner-review/keep-open exits nonzero and blocks Wave 3 until an
evidence-qualified fix route or a signed exception route exists). The
intended-failure output of the post-decision route audit is recorded in
[155-02-SUMMARY.md](155-02-SUMMARY.md) — it is the gate working as designed.
