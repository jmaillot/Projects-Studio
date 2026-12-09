# 165-DIAGNOSIS.md — D89-01 restore-instance `pollDb` timeout under CI load: campaign diagnosis

```
Sealed diagnosis note (165-03 Task 1, D-07, 163/164 pattern).
This note is the GATE over plan 165-04 and over every correction in 165-03
Task 2: no product, test or workflow byte for D89-01 may land while this
note exists in its sealed form — the seal (manifest line 1,
evidence/165-EVIDENCE-MANIFEST.jsonl) carries the sha256 of these exact
bytes; any later edit invalidates the seal and must be an append-only
amendment (a new seal row with sealedKind 'amendment' pinning the amended
bytes), never an in-place rewrite.
Written on diagnosis-side files ONLY; zero product, test or workflow bytes
touched at seal time (verified by the empty protected-path diff in the
Task 1 verify chain).
```

## GATE status: CLOSED — no correction is authorized by this note

**This note is the GATE over plan 165-04.** Per D-07 (strict fail-first gating),
a correction may land only at a cause this note names, and per D-05 no mechanism
is written before the capture that discriminates it. The capture that would
discriminate the mechanism — a `full` + `repairedSeamPass: true` bundle from a
real `ci-dispatch` run — **does not exist**: the six-dispatch watch campaign and
the six-run local hunt campaign exhausted their sealed budgets with zero
qualifying bundles (the best bundle ever captured is `grade: 'degraded'`, which
can never pass the repaired-seam bar). The mechanism verdict below is therefore
the honest one, and SC1 stays OPEN.

Bundle ref: budget-exhausted

*(The gate resolves this line mechanically: it is the single
`kind:"budget-exhausted"` row in `evidence/d89-attempts.jsonl`,
`sc1Status:"OPEN"`, dispatchesConsumed 6, huntRunsConsumed 6,
at `2026-12-08T20:15:16Z`. An exhausted campaign carries no bundle, so under
`--require-full-bundle` semantics no causal verdict is possible — only
`indistinguishable-with-this-bundle`.)*

## SECTION: signature — what was actually captured (and why none of it is qualifying)

**No `full` + `repairedSeamPass` bundle exists anywhere in this campaign.** The
strongest bundle ever captured (named case FAILED at the instance seam on the
real runner, both legs parsed, classifier produced a structured classification)
is the one below — and it is `grade: 'degraded'` because `repairedSeamPass` is
false: the legs saw the `restore_runs` row absent (present-null), never the
predicate-true shape.

### Best bundle: D89W-05 — CI run 48146345960 (degraded, informative only)

| Coordinate | Value |
|---|---|
| Run / attempt / job | `48146345960`, attempt `1`, job `d89-diagnosis` (dispatch-gated, observer attached) |
| Head SHA / event / ref | `247fabe4a73416895fb08837dd424d3d25442ee4`, `workflow_dispatch`, `refs/heads/main` |
| Runner / Node | GitHub Actions `1000003441`, image `ubuntu26-20261129.15.1`, Node `v24.22.3` |
| Shape / venue | `full-suite` / `ci-dispatch` |
| Suite TAP | executed `3413`, pass `3377`, **fail `2`**, skip `34`; named case `89-05 DR route phrase matrix` **seen and FAILED** |
| Classification | `grade: 'degraded'`, `topology: 'instance-seam'`, `seamSite: 'pre_restore'`, `provenance: 'natural'`, **`repairedSeamPass: false`**, `route: immediate-owner-routing-gap-explicit` |
| Legs (both) | `writer` {rowPresent: true, rowNull: true, full: false}, `reader` {rowPresent: true, rowNull: true, full: false} — the `row` FIELD was present in each leg and its VALUE was null: the polled `restore_runs` row was absent at both read planes |
| Reader trace | preload `op:get` on `restore_runs` with the polled id (`paramsSha16 16a4edffd350cb5d`): **1491 reads, every one `hasRow:false`, every one `err:null`** — at the poll's 40 ms cadence ≈ one full 60 s deadline of successful reads that never saw the row |
| Capacity bracket (runner) | pre `2026-12-08T19:48:29.027Z`: ext4, ~92.9 GB free (`bavail 22680082 × 4096`), `f_ffree 17642449`, nproc 4, loadavg [0.79, 0.24, 0.08], `throttled_usec: null`; post `19:57:23.697Z`: loadavg [0.79, 0.91, 0.54] |
| Artifact digests | report `4564b641…`, preload `e8ac7ac0…`, driver stdout `ae14e314…`, capacity `b4a77d6e…` (sha256, in `evidence/ci/48146345960/`) |

### The rest of the campaign (all rows in `evidence/d89-attempts.jsonl`)

| Slot | Venue | Result |
|---|---|---|
| D89W-01/02/03/04/06 (runs 48134668202, 48137153776, 48141218490, 48143741434, 48148919262) | ci-dispatch | `no-bundle (named-case-not-failing)` — named case PASSED (suite 3413/3378/fail 1); same head `247fabe4` as D89W-05. **The CI red is intermittent: 1 of 6 dispatches reproduced it.** |
| D89H-01…06 (local hunts: baseline, pg-attached, disk-pressure ×2, raised-concurrency-4, ext4-fsType-control) | local | ALL `degraded`, named failed (suite 3413/3372/fail 7 in every hunt — the named case plus six venue-dependent companions; only the named case's bundle is evidence here), identical present-null leg shape across every load profile. `credit: none` — local reds never qualify (T-165-22). |
| D89-TRACER-01 (165-01) | local, isolated | named case passed; green shape — consistent with the load-shape lead. |

The six free `ci-build` observations additionally recorded that the ordinary
`build` job failed at its pre-existing `npm run lint` step on every dispatch —
never a test observation (gate-prerequisite, 165-03 Task 3 disclosure).

## SECTION: chronology — what the suite was doing around the timeout window

**Boundary discipline:** every reading below comes from exactly one stated
plane — the preload observer's poll-read events (reader role, `op:get` on
`restore_runs`) and the suite's TAP summary. No route-emitted or
response-written boundary was captured by this campaign's instruments, and
none is mixed in.

- **The poll loop ran at full cadence to its deadline.** The reader trace shows
  1491 consecutive successful reads (`err: null`) of the polled `restore_runs`
  id — 1491 ticks × 40 ms ≈ 59.6 s, i.e. one complete `timeoutMs: 60000`
  deadline. The **test process was not starved**: every read returned, none
  errored, and the predicate simply never became true (same shape as the
  archived run 47635835842 capture: `ticks: 1492`, `errors: []`).
- **The suite was under full load around the window.** D89W-05's suite ran
  19:48:29 → 19:57:23 UTC (534.5 s), 3413 tests, with the named case failing
  inside it; the suite continued past the timeout (the post-bracket loadavg
  0.91 on 4 vCPUs shows moderate, not saturating, load).
- **Other test files ran concurrently** (full-suite shape, concurrency 2 baked
  into the sealed test script) — this is the load-shape lead: across Phases
  150/158/165, isolated and paired shapes have produced zero reds
  (33 historical greens + the 165 tracer), while every observed red has been
  inside the full suite.
- **The server-child log window was NOT captured** by this campaign's bundle
  surface: the preload records DB operations, not server logs, and the degraded
  classification surface carries no server-side chronology. The absence of
  server-side timing evidence is itself recorded here as a limitation — the
  chronology above bounds the TEST side only.
- **The `restore_runs` row was never visible to the reader for the entire
  deadline.** 1491/1491 reads of the same id returned no row; the writer-side
  probe leg reports the same null. Whatever the export/restore path was doing,
  the `snapshot_tag: 'pre_restore'` update it owes never became visible at
  either read plane during the window.

## SECTION: hypothesis — the discriminator table (H-A…H-F)

One row per class. **"Not distinguishable with this bundle" is recorded where
true; an absent field is never upgraded into a confirmation** (D-05; research
Open Question 2).

| Hypothesis | Discriminating field | Value observed | Distinguishable with this bundle | Verdict |
|---|---|---|---|---|
| **H-A**: export never claimed (`backupRunInProgress`) | `restore_runs.error` matching `restoreSnapshotFailed…backupRunInProgress`; timeout-instant `backup_runs` row set; server log `instance restore run …` failure line | **Not captured.** The bundle surface carries neither the `restore_runs.error` column nor the timeout-instant `backup_runs` rows, and no server log. The observed row-absent shape (both legs null) cuts against H-A's simplest form — `failWith` writes `status:'failed'` into the EXISTING row — but the row cannot be read at all, so the cut is not a refutation. | **partially** (at most) — research Open Question 2 resolved exactly this: absent reads → `partially` ceiling | Unverifiable with this evidence; never confirmed |
| **H-B**: export claimed but stalled in the fence / VACUUM / hash / publish | `backup_runs` row stuck in `collecting`/`archiving`/`verifying` with no `finished_at`; fork-probe `checkpoint.busy/log`; `journal_mode` | **Not captured.** The degraded classification surface does not carry checkpoint or journal-mode values (the legs' null-row shape stops before them), and no `backup_runs` stage read at the timeout instant exists. The preload shows generic `backup_runs` write traffic during the run but no stage values. | **no** | Not distinguishable with this bundle |
| **H-C**: temp storage / inode / quota exhaustion (ENOSPC / EMFILE / SQLITE_FULL) | `fs.statfsSync` free bytes + inodes at the timeout instant; `errors[]` carrying ENOSPC/SQLITE_FULL/EMFILE codes | Capacity brackets captured: runner had **~92.9 GB free, 17.6M free inodes** (ext4); NO exhaustion-shaped signal anywhere. Locally, the disk-pressure hunts (225 MB headroom — 200× tighter than baseline) AND the ext4-fsType control (D89H-06) still reproduced the identical red — storage pressure did not change the failure shape. `errors[]` for D89W-05 is not preserved in the classification surface, and the failing call may sit outside the polled read path. | **partially** — capacity is measured and clean, but the bracket ≠ timeout instant and `errors[]` is absent | Evidence leans AGAINST H-C (especially the unchanged red under 200×-tighter local headroom); never confirms or fully excludes on the CI venue |
| **H-D**: runner CPU/cgroup starvation of the server child | server-side timer drift vs the test process's tick cadence; `cpu.stat throttled_usec`; `/proc/loadavg` at the instant | Test-side cadence is proven intact (1491 full-cadence ticks). The **server-side drift measurement was never captured**, and `throttled_usec` is `null` (cgroup sample unavailable in this capture). Loadavg brackets show moderate load, not starvation — but they are brackets, not the timeout instant, and they do not see the server child's event loop. | **no** | Not distinguishable with this bundle |
| **H-E**: sibling (`restore-routes`) contract leak, `deadlineMs: 20000` | bundle `deadlineMs` field → classifier topology | `topology: 'instance-seam'`, `seamSite: 'pre_restore'` — the classifier confirms `deadlineMs: 60000` at the instance seam. | **yes** | **EXCLUDED** — the sibling contract never appeared in any captured bundle (all 6 hunts and D89W-05 graded instance-seam) |
| **H-F**: early boot / route failure — the `restore_runs` row never created | probe legs `row`: absent (`row: null` both legs) vs present with `snapshot_tag: null` | **The H-F shape is what was observed**: `rowPresent: true, rowNull: true` at BOTH legs — the row field is present and its value is null; the reader read the same polled id 1491 times with zero sightings. The route had already returned `ok` with a `runId` (the poll started), so the row the route promised was never visible. | **partially** — the discriminating *shape* is observed, but the bundle lacks the route response, server log and boot timing needed to separate H-F's sub-causes (early-boot failure vs route refusal vs id-scope/db mismatch) | The observed signature matches H-F's shape more than any other class; it is NOT a confirmation — sub-cause attribution and load-dependence are undetermined with this bundle |

**Honest summary of the table:** exactly one hypothesis (H-E) is fully
discriminated (excluded). One (H-F) matches the observed shape but cannot be
confirmed past `partially`. H-C is leaned against by measured capacity and the
unchanged red under tight local headroom. H-A, H-B and H-D are not
distinguishable with this evidence. **No hypothesis crosses the confirmation
bar, and the vocabulary constraint below forbids writing the one H-F-shaped
reading as a mechanism.**

## SECTION: mechanism — what the observations actually support

The campaign establishes, with real captured evidence:

1. **Load-shape dependence is real and reproduced.** Every observed red or
   degraded bundle across the entire phase came from the full-suite shape
   (6/6 local hunts, 1/6 CI dispatches); every isolated/paired observation
   ever made (33 historical greens + tracer D89-TRACER-01) was green. Six
   additional CI dispatches at the same head produced the red only once — the
   divergence is intermittent at CI timescales and reliable under sustained
   local full-suite load.
2. **The test-side poll loop is healthy.** Full-cadence ticks, zero read
   errors, deadline fully consumed — the failure is on the export/restore
   path that owes the `pre_restore` snapshot update, not in the reader.
3. **The storage dimension is measured and clean** at CI-class headroom and
   200×-tighter local headroom alike; H-E (sibling leak) is excluded outright.
4. **The `restore_runs` row was never visible** at either read plane for the
   whole deadline — the H-F *shape* — but the evidence needed to say WHY
   (route response, server log, boot chronology, dbPath identity at the
   server child) was not captured.

What the evidence does NOT support: any causal attribution. The one bundle
with a parseable seam classification is `degraded` (repairedSeamPass false);
the campaign exhausted its sealed budget without ever capturing the
predicate-true/repaired-seam bundle whose fields would discriminate H-A vs
H-B vs H-D, or confirm H-F past its sub-cause ambiguity. Per D-05 (no
pre-committed policy form) and the `--require-full-bundle` semantics of the
audit gate — a degraded bundle can never authorise a causal verdict, and an
exhausted campaign's Bundle ref is the budget-exhausted row — the only
falsifiable verdict these observations support is:

**Mechanism verdict: indistinguishable-with-this-bundle**

*(rests on: the `budget-exhausted` row — `Bundle ref: budget-exhausted` —
six consumed dispatches + six consumed hunts with zero
`full`+`repairedSeamPass` ci-dispatch bundles; field evidence: the H-F-shaped
present-null legs of D89W-05, the clean capacity brackets against H-C, the
excluded H-E, and the absent H-A/H-B/H-D discriminators, each recorded per
row in the hypothesis table above. This verdict is falsifiable by exactly
one event: the next discriminating bundle from either restore family — a
`full` + `repairedSeamPass: true` instance-seam bundle from venue
`ci-dispatch` — which reopens the record per the sealed reopen trigger
D-12/158.)*

**Consequence, by design:** no correction is authorised (165-03 Task 2 records
`no-correction-authorized`), no A/B is authorised (165-03 Task 3 records
`ab-not-authorized`), and plan 165-04 may not run a proof batch against a
candidate that does not exist. The owner holds three options — extend the
watch budget, authorise an induced capture (D-06 requires explicit owner
authorisation; none given), or carry the gap honestly. The owner accepted
carrying SC1 OPEN (checkpoint decision 165-03 entry); this note seals that
state.

## SECTION: non-borrowing — what this note does NOT claim (D89 ≠ WAL)

- **No WAL-02 evidence is borrowed as proof.** The WAL lane's sealed receipts
  (ENV-02, phase 162) are not D89 evidence; nothing from the WAL lane's
  ledger, proof batch or diagnosis enters this note or this campaign's
  ledgers.
- **Separate ledger, separate proof batch.** D89 rows live ONLY in
  `.planning/phases/165-d89-01-ci-restore-readiness/evidence/*`; the 158
  WAL-era ledgers are never appended to (research Pitfall 8); `audit ab
  --require-no-wal` (when an A/B ever runs) refuses any WAL reference in the
  A/B rows.
- **No proof-slot transfer between lanes.** The 20 D89 proof slots are
  untouched (zero rows in `qualification.jsonl`) and are not substitutable by
  any WAL-lane capture.

## SECTION: budget — budget consumed at seal time

- **Watch dispatches: 6 of 6 consumed** (D89W-01…06, runs 48134668202,
  48137153776, 48141218490, 48143741434, 48146345960, 48148919262).
- **Local hunt runs: 6 of 6 consumed** (D89H-01…06).
- **Capture rows: 18 of 18** — 6 watch slots + 6 local hunts + 6 free
  `ci-build` observations (the build-job lint-failure rows; never test
  observations).
- **Proof slots: 20, untouched.** `qualification.jsonl` does not yet exist
  (zero rows); no proof row exists in the diagnosis ledger
  (`audit diagnosis --budget-check` enforces this mechanically).
- **PG contrast runs: 6, still owed** (165-04's Docker-PG contrast — cannot
  proceed without a sealed candidate).
- **The 158 C4 induction was NOT re-extended**: the budget-exhausted row
  records exhaustion at the sealed caps; D-06's induced-capture option was
  surfaced to the owner and NOT authorised; no budget row was extended
  mid-campaign (`audit budget --require-declaration` stays green).
- Tracer slot D89-TRACER-01 (165-01) consumed no campaign budget
  (`slotConsumed: false`, basis tracer-wiring-proof).

## Amendments

None yet. Any later change to this note is an append-only amendment sealed by
a new manifest seal row (`sealedKind: 'amendment'`); the `audit diagnosis`
gate reads the LATEST seal against the current bytes and refuses a digest
mismatch.

---

*Phase: 165-d89-01-ci-restore-readiness · Plan: 165-03 Task 1 · Sealed: 2026-12-08 · Gates: 165-04*

## Amendment 1 — 2026-12-09 — re-grade of the sealed campaign bundles (append-only)

<!-- SECTION: amendment -->

**Discipline line.** This section is APPENDED below the sealed footer. The sealed
bytes above are untouched by design — the pre-amendment file is, byte for byte,
a PREFIX of this amended file, and the verify chain proves that mechanically
(`cmp` of the HEAD blob against the first 17897 bytes of the amended file). This
amendment supersedes the `None yet.` line under `## Amendments` above without
editing it: the sealed discipline is append-only, so the older statement remains
readable as history and the new seal (`sealedKind: 'amendment'`, manifest line 1)
pins these amended bytes while the original `diagnosis` seal row survives as the
historical pin of the pre-amendment state.

### A.1 What was sealed, and what is unchanged

The sealed body asserted, verbatim: `No \`full\` + \`repairedSeamPass\` bundle
exists anywhere in this campaign.` That premise is hereby **WITHDRAWN** — not as
an observation of the seam, but as an **instrument artefact** of the classifier
defect established in A.2 below: complete live bundles existed all along; the
sealed instrument mis-graded them. Everything else sealed stands unchanged: the
`Bundle ref: budget-exhausted` line still resolves mechanically to the same
single `budget-exhausted` row in `evidence/d89-attempts.jsonl`
(`sc1Status:"OPEN"`, dispatchesConsumed 6, huntRunsConsumed 6), and the sealed
verdict line is unchanged (A.6).

### A.2 The instrument defect, established

The sealed classifier's `legIsFull` required `typeof leg.journal_mode === 'string'`,
while the live seam emits `raw.prepare('pragma journal_mode').get()`, which
`node:sqlite` returns as an **object** — `{ journal_mode: 'wal' }`. Consequence:
every complete live bundle graded `degraded`, so `repairedSeamPass` was always
false, and the campaign recorded "no qualifying bundle" that was in fact an
instrument false negative. Established by:

- the pin: fixture 8 in `diagnostics/driver.test.mjs` — the live object shape
  (`{journal_mode: 'wal'}` on both legs) grades `full` with `repairedSeamPass: true`,
  and the malformed variants stay incomplete;
- the widened `legIsFull` in `diagnostics/driver.mjs` (accepts the raw object or a
  pre-unwrapped string; null / number / empty-value objects stay incomplete);
- the mechanical re-grade of all six committed hunt bundles through the fixed
  classifier: `evidence/regrade/summary.jsonl` and the six artefacts
  `evidence/regrade/REG-D89H-01.json` … `REG-D89H-06.json` (A.3 table), each pinned
  by `tapSha256` to the committed `evidence/raw/D89H-0N/stdout.tap` bytes it was
  graded from, all carrying `classifierDriverSha256: 04c28ff0609fc331645f984cd1e84df2f4e3c2f94851c6605ae65a49077e3c24`
  (the fixed driver at re-grade time). Per-slot `tapSha256` prefixes:
  D89H-01 `1f4c88a9df0f…`, D89H-02 `8cab4457636d…`, D89H-03 `7404644b8d89…`,
  D89H-04 `3efe9487a509…`, D89H-05 `0f403580ce4c…`, D89H-06 `1a5cafb7216a…`.

### A.3 Re-grade table (fixed classifier, as-emitted bytes)

Values come ONLY from the Task 1 artefacts (`evidence/regrade/REG-D89H-0N.json`,
produced by `diagnostics/regrade.mjs` from the committed raw TAP bytes — never
from prose).

| Slot | Venue | As-emitted grade (sealed campaign) | Re-grade (fixed) | repairedSeamPass | Leg shape (rowPresent/rowNull, both legs) | Ticks | deadlineMs |
|---|---|---|---|---|---|---|---|
| D89H-01 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1493 | 60000 |
| D89H-02 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1492 | 60000 |
| D89H-03 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1492 | 60000 |
| D89H-04 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1493 | 60000 |
| D89H-05 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1492 | 60000 |
| D89H-06 | local | degraded | **full** | true | rowPresent: true, rowNull: true (both legs — present-null) | 1493 | 60000 |
| D89W-05 | ci-dispatch | degraded | **not re-gradeable** — the parsed bundle was not retained in the run artifact (the `capture ci` report persisted the classification only), so its legs cannot be re-adjudicated; its grade is never guessed from the summary shape | — | — | — | — |

### A.4 What the re-grade does and does not change

The six full-grade re-grades are all `venue: local`. Under the sealed D-03 join
rule a local red shapes the diagnosis but can never satisfy SC1 — so no credit
follows, and this amendment credits nothing itself. SC1's status is recorded by
reference to A.7 and NOWHERE else in this amendment. Its basis, where it stays
open, is venue-and-retention (one un-retained `ci-dispatch` bundle — D89W-05's
parsed payload was not persisted, Gap 3), never absence of a complete bundle.

The bar distinction, explicit: SC1's bar is a bundle **CLASS** — `full` +
`repairedSeamPass` at `venue: ci-dispatch` — while the causal verdict's bar is a
**discriminating field**; a future qualifying bundle can credit SC1 mechanically
without by itself naming a cause.

### A.5 Re-adjudicated hypothesis rows

Grounded in 165-REGRADE and the Task 1 artefacts and nothing else. Completeness
is not discrimination: no cell is upgraded because the legs are now complete.

| Hypothesis | Discriminator needed | Now available in a full-grade leg? | Re-adjudicated distinguishability | Verdict |
|---|---|---|---|---|
| H-A (export never claimed — backupRunInProgress) | `restore_runs.error` matching `restoreSnapshotFailed…backupRunInProgress`; timeout-instant `backup_runs` stage rows; server failure log | **No** — the full legs carry row/checkpoint/journal_mode/t only; the `error` column of the polled row and the timeout-instant `backup_runs` row set are absent from every artefact | The present-null shape cuts against H-A's simplest form but cannot be read past the row's absence — unchanged | **not distinguishable** (missing: `restore_runs.error` + timeout-instant `backup_runs` rows) |
| H-B (export claimed but stalled in fence / VACUUM / hash / publish) | `backup_runs` row stuck in `collecting`/`archiving`/`verifying` with no `finished_at` at the timeout instant; fork-probe stage values beyond the seam snapshot | **No** — the artefacts prove the seam legs healthy (journal_mode wal, checkpoints drained) but carry no `backup_runs` stage read at the timeout instant | Leg completeness says the DB the legs saw was not mid-stall, but the legs may not share the writer's DB view; nothing new discriminates | **not distinguishable** (missing: timeout-instant `backup_runs` stage rows) |
| H-C (temp storage / inode / quota exhaustion) | `fs.statfsSync` free bytes + inodes at the timeout instant; `errors[]` ENOSPC/SQLITE_FULL/EMFILE codes | **Partially** — `errors` is `[]` on all six artefacts (no exhaustion-shaped code across one full 60 s deadline each), and capacity was measured clean in the sealed brackets | Capacity clean in the sealed brackets, unchanged red under tight local headroom, and now zero error codes on six complete legs — still leaned against, never confirmed or fully excluded | **not distinguishable beyond the sealed lean-against** (capacity ≠ timeout instant) |
| H-D (runner CPU/cgroup starvation of the server child) | server-side timer drift vs the test process tick cadence; `cpu.stat throttled_usec`; `/proc/loadavg` at the instant | **No** — the artefacts prove test-side cadence intact (1492–1493 full-cadence ticks, zero errors) but carry no server-side drift or cgroup sample | Unchanged | **not distinguishable** (missing: server-side timer-drift measurement or `cpu.stat`) |
| H-E (sibling `restore-routes` contract leak, `deadlineMs: 20000`) | bundle `deadlineMs` → classifier topology | **Yes** — `deadlineMs: 60000` and `topology: 'instance-seam'` on every artefact, `seamSite: 'pre_restore'` | Identical to the sealed discriminator; the sibling contract never appeared | **EXCLUDED** (unchanged) |
| H-F (early boot / route failure — the `restore_runs` row never created) | route response, server log, boot timing, dbPath identity at the server child | **No** — the present-null shape (rowPresent: true, rowNull: true, both legs, full cadence to deadline, zero errors, journal_mode wal) is now backed by COMPLETE legs on six bundles, but the legs still carry nothing separating H-F's sub-causes (early-boot failure vs route refusal vs id-scope/db mismatch) | The H-F *shape* is confirmed on complete legs — but completeness is not discrimination | **partially** at most (sub-cause undetermined) |

### A.6 Amended verdict

Mechanism verdict: indistinguishable-with-this-bundle

Only the verdict's BASIS is amended. The sealed verdict literal stands verbatim
on the next line. The amended basis: the
bundle set cannot discriminate the causal hypotheses — each lacks its named field
per A.5 — which is a different claim from "no complete bundle exists" (withdrawn
in A.1). The falsifier is unchanged in kind and now explicitly named: a `full` +
`repairedSeamPass: true` instance-seam bundle from `venue: ci-dispatch` — the
single owner-authorised re-capture planned as 165-06 — would credit SC1
mechanically and must be recorded as a NEW append-only amendment, never as a
rewrite of this one.

Where that credit lands, precisely: plan 165-06 runs in the same wave and does
not write this note. The credit is recorded by `evidence/qualification.jsonl`
(a `qualify-verdict` row with `stage: "red"` credited to the `recapture-import`
row) plus `165-RECAPTURE.md` at the phase root. Folding it into this sealed note
requires a further append-only amendment, which this plan does not write and
which the phase verifier must not skip.

### A.7 Bounded non-claims

This amendment:

- authorises **no correction** and no A/B;
- credits **no SC1**;
- retires **no reopening trigger**;
- extends **no budget** (no dispatch is made and no slot consumed by this plan);
- re-labels **no sealed ledger row** (every row in `evidence/d89-attempts.jsonl`
  stands as written);
- leaves **SC2/SC3/SC4 untouched**. The Gap-4 proof/contrast/retirement tooling
  (`seal-candidate`, `qualify --stage proof` 20/20, the PG contrast batch, the
  retirement writer — truths 25/29/30/32 and PBU 26/31 of 165-VERIFICATION) is
  outside this amendment's scope and is deferred by name, with reason and
  destination (Phase 167 QUAL-01/QUAL-02), in the phase's `deferred-items.md` —
  the untouched SCs are a recorded deferral rather than an omission.

Status sentence (the ONLY status sentence in the amended note): at the time this
amendment task ran, `evidence/qualification.jsonl` did not exist (zero rows — no
`qualify-verdict` row with `stage: "red"`), so **SC1 remains OPEN pending plan
165-06's single authorised re-capture**; if and when 165-06 credits a full
`ci-dispatch` bundle, that credit lands in `qualification.jsonl` +
`165-RECAPTURE.md` and, if folded here, as a further append-only amendment —
never by editing this one.

---

*Phase: 165-d89-01-ci-restore-readiness · Plan: 165-05 Task 2 (Amendment 1) · Appended: 2026-12-09 · Append-only per the seal discipline*
