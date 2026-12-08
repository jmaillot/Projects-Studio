# Phase 163 Proof Record — FLK-04 Restore Lock Lifecycle (plan 163-04)

Status: **PROOF SEALED** — this record is pinned by a `kind:"seal"` row with
`sealedKind:"proof"` prepended as **manifest line 1** in
`evidence/163-EVIDENCE-MANIFEST.jsonl` (162-01 proven jq-gate command shape).
Any later edit of this file requires a NEW prepended seal pinning the new
bytes; earlier seals remain historical pins. The diagnosis seal chain
(depth 5, latest `c7d67d1b924f…` on `163-DIAGNOSIS.md`) is untouched.

---

## 1. What this record is — and is not (Amendment 4 discipline)

Per **Amendment 4** of the sealed `163-DIAGNOSIS.md` (diagnosis seal
`c7d67d1b924f…`), the FLK-04 gate is **OPEN under structural bars**: the
original red is unobtainable by timing under the corrected bytes, so
reproduction carries **zero correction signal** and is never claimed anywhere
in this record. The proof's value is **record integrity**, demonstrated by
four structural bars only:

1. **SC3 — first-attempt cleanliness**: every one of the 20 slots passed on
   its first and only launch. The manifest contains zero FLK-05 rows (lane
   separation), and the proof ledger contains zero retries, zero refusals,
   zero reds, zero session-cycle restarts.
2. **D-09 — identity-complete witnesses**: every slot row carries the full
   identity block (run id/token, claim CAS result, committed release
   visibility, actual `:882` read, in-process completion) — completeness is
   enforced mechanically by `requireIdentityComplete()` at capture time; an
   incomplete row is a refused slot, not a pass.
3. **Token binding (Amendment 4 bar iii)**: the claimant IS the attempt's run
   id — `claimedBy` digest === runId digest on every slot (the 163-02
   token-identity seam, D-01/D-02, witnessed on the statement plane).
4. **Seal**: sha256 of these exact bytes joins to the manifest at line 1,
   against the candidate commit below.

**Never claimed:** "the red no longer reproduces." **Claimed:** 20/20 fresh
isolated first-attempt slots on the corrected candidate produced
identity-complete `clean-release` witnesses with the release CAS committed
and visible BEFORE the terminal run row — the structural shape the sealed
diagnosis prescribed (D-04 exit-gate ordering).

## 2. Candidate

| Field | Value |
| --- | --- |
| Candidate commit (HEAD at campaign) | `50acd9860c89c71742b8dcecd9eeb0b32083b581` |
| Corrected bytes | 163-02 (`8a2f3387`, `628ca2e7`, `92704472`) + 163-03 (`89e919e4`, `4cf3fe46`) |
| `server.js` sha256 | `ec95df791dc0926dee134f27b0a497db26b51aa48654111c6615018eeec1ca2d` |
| `export/restore.js` sha256 | `1ddee3338bcd984568438f303a12966e18d69b2223de6002cb5c86c837dd3b0c` |
| `test/restore-overwrite.test.mjs` sha256 | `7009578fcc600daf45e1acc183fd087bcb3cbed0b4aec39936ce22588dd02f3e` |
| `reader-preload.mjs` (observer) sha256 | `5dd5a07d7b0ba5b9e8bb901b7210a95634e90fbfe8fee6958af48029810f0b43` |
| Node / platform | `v24.21.0` / `linux/x64` |
| Pre-fix anchor pin (provenance only) | `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` |

The pre-fix anchor pin is recorded for provenance only. Per Amendment 4 the
D-08 anchor-equivalence bar does not bind to proof slots — proof slots judge
the **correction** (the corrected bytes ARE the candidate). The driver's
proof-stage baseline enforced: clean product bytes (T-163-01, zero diff on
all three files at every per-slot check), one fixed candidate commit across
the whole campaign.

## 3. Engine & budget

| Field | Value |
| --- | --- |
| Engine | **SQLite only** (`node:sqlite` `DatabaseSync`; engine gate refused any `DB_URL=postgres://` or `PG*`/`POSTGRES*` env at baseline and refused nothing — `engineGate: {engine:"sqlite", dbUrlPg:false, pgEnvKeys:[]}`) |
| Budget consumed | **20/20 proof slots** (D-10 sealed budget, 160-CONTRACTS §FLK-04) |
| Session-cycles | **1 of ≤2** (`163-flk04-proof-s1-2026-12-08T09-35-08-344Z`) — no restart needed |
| Cap shape | Mirrors 156-ROUTE (≤30 isolated launches per lane shape; here 20 isolated launches, zero retries — the campaign used 20 launches for 20 slots, nothing wasted) |
| Ledger | `evidence/proof-attempts.jsonl` (append-only; intent row before each launch, outcome row after — P4/P5 discipline). The exhausted diagnosis budgets (30/30 isolated, 30/30 amended full-suite) are sealed lanes and were never touched. |
| Campaign wall | 2026-12-08T09:35:08Z → ~09:37:44Z (~2m36s: reference + 20 slots) |
| Harness | 163-01 driver (`diagnostics/driver.mjs`), `capture --proof` — traced isolated exact-name runs (`node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern=<CASE_LOCK> test/restore-overwrite.test.mjs`), reader-preload observer plane inert to product bytes (zero-byte observation, D-15/D-21), per-attempt private `mkdtemp` scratch, stale-debris sweep at start |

## 4. Campaign protocol (what ran, in order)

1. **Baseline gate (per-slot enforced)**: product bytes clean, SQLite env
   clean, fixed HEAD. Mid-campaign drift → honest stop, no retry.
2. **Passive-first reference run** (`reference-uninstrumented`, NOT a slot):
   the exact named case passed uninstrumented on the corrected candidate
   first (`1 tests / 1 pass`, exit 0, 5971 ms) — D-02 passive-first ordering.
3. **20 instrumented proof slots**, each: intent row → traced launch →
   sidecar committed-visibility sampling → statement-plane join →
   classification → `requireIdentityComplete()` → outcome row → manifest
   capture row. First-attempt only (SC3): a red or refusal would have been
   an honest campaign stop consuming the slot — none occurred.

Test case (CASE_LOCK, frozen from 163-01):
`89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)`
— assertion under witness: `test/restore-overwrite.test.mjs:882`
`assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released')`.

## 5. Slot outcomes (20/20 — first attempt, no retries)

| # | Attempt (ts tail) | Exit | Duration | Result | Class | Token bound | Dropped markers |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `1796722514943` | 0 | 6002ms | pass | clean-release | true | 0 |
| 2 | `1796722521572` | 0 | 5997ms | pass | clean-release | true | 0 |
| 3 | `1796722528196` | 0 | 5996ms | pass | clean-release | true | 0 |
| 4 | `1796722534817` | 0 | 6000ms | pass | clean-release | true | 0 |
| 5 | `1796722541442` | 0 | 6000ms | pass | clean-release | true | 0 |
| 6 | `1796722548067` | 0 | 6032ms | pass | clean-release | true | 0 |
| 7 | `1796722554723` | 0 | 6014ms | pass | clean-release | true | 0 |
| 8 | `1796722561363` | 0 | 5999ms | pass | clean-release | true | 0 |
| 9 | `1796722567987` | 0 | 6000ms | pass | clean-release | true | 0 |
| 10 | `1796722574612` | 0 | 6003ms | pass | clean-release | true | 0 |
| 11 | `1796722581241` | 0 | 6008ms | pass | clean-release | true | 0 |
| 12 | `1796722587873` | 0 | 5956ms | pass | clean-release | true | 0 |
| 13 | `1796722594454` | 0 | 5995ms | pass | clean-release | true | 0 |
| 14 | `1796722601074` | 0 | 6002ms | pass | clean-release | true | 0 |
| 15 | `1796722607701` | 0 | 5961ms | pass | clean-release | true | 0 |
| 16 | `1796722614288` | 0 | 5996ms | pass | clean-release | true | 0 |
| 17 | `1796722620910` | 0 | 5997ms | pass | clean-release | true | 0 |
| 18 | `1796722627538` | 0 | 5993ms | pass | clean-release | true | 0 |
| 19 | `1796722634157` | 0 | 5998ms | pass | clean-release | true | 0 |
| 20 | `1796722640780` | 0 | 6000ms | pass | clean-release | true | 0 |

All 20 attempts share the attempt-id prefix `163-flk04-proof-slot<N>-`
(session `163-flk04-proof-s1-2026-12-08T09-35-08-344Z`); full TAP stdout /
stderr are pinned by `stdoutSha256` / `stderrSha256` on each manifest capture
row. Duration band 5956–6032 ms, total 119,949 ms across 20 slots.

## 6. D-09 identity-complete witness (every slot, mechanically enforced)

Each manifest capture row carries the identity block; `requireIdentityComplete()`
refused nothing — meaning every slot witnessed ALL of:

- **Run id/token**: the overwrite attempt's run id, with the writer-plane
  `restore_run` start row keyed to it.
- **Claim CAS result**: `restore_lock` claim `changes=1`, `claimedBy` digest
  **=== the run id digest** (token binding, Amendment 4 bar iii) — true on
  20/20 rows.
- **Committed release**: the release CAS (`claimed_by → null`) observed
  committed by the independent read-only sidecar plane (not merely by the
  writer's own statement result) — `committedRelease.observedBy: sidecar-readOnly-sample`.
- **Actual `:882` read**: the reader role's REAL assertion read observed
  `claimed_by = null` (`claimedByDigest: null, claimedAt: null`) on 20/20.
- **In-process completion**: both the terminal done CAS and the release CAS
  observed inside the server process, with the ORDER recorded as fact —
  **`releaseBeforeDone: true` on 20/20**: the release CAS precedes the
  terminal done CAS in-process (statement plane). This is the corrected
  D-04 exit-gate ordering, witnessed, not assumed. The capture adapter
  records the order explicitly for both worlds (`true` corrected /
  `false` pre-fix), so this block is evidence of the correction, not of
  the vocabulary.

Classification on every row: `clean-release` (156 frozen vocabulary, never
rewritten). Join problems: none (20/20 empty). Dropped decisive markers: 0.

## 7. SC3 conflation guard

- FLK-05 rows in `evidence/163-EVIDENCE-MANIFEST.jsonl`: **0** (mechanically
  counted at seal time). The `:1003` claims.length guard is a separate lane
  and stayed uncaptured here.
- `qualifying` flag on proof rows: `false` by design — the
  fail-first→qualifying-red flag belongs to the diagnosis lane only; proof
  rows carry no qualifying red.
- Proof budget never touched the sealed diagnosis ledgers
  (`capture-attempts.jsonl`, `capture-attempts-amended.jsonl` untouched).

## 8. Fail-first → fix → proof chain

1. **Fail-first (sealed diagnosis)**: `163-DIAGNOSIS.md`
   (sha256 `c7d67d1b924f…`, sealed by the 5-deep diagnosis seal chain ending
   `c7d67d1b924f…` / Amendment 4). The original `:882` red
   (`claimed_by` still set after a done overwrite run) was reproduced
   fail-first under the sealed 156/159/160 protocol; the finish-then-release
   window (`export/restore.js` pre-fix ordering) was identified as the cause
   class, and the gate was re-scoped OPEN-under-structural-bars (Amendment 4)
   after the timing-reproduction surface became unobtainable on corrected
   bytes.
2. **Fix (163-02 + 163-03, TDD red→green, all three product files)**:
   - 163-02: token-identity lock seam (`92704472`), identity-bearing refusal
     409s + same-user cross-release proof (`628ca2e7`), dead-run-only boot
     sweep (`8a2f3387`) — the claimant is now the run id token.
   - 163-03: loud release funnel with CAS-loss warning (`4cf3fe46`),
     exit-gate release ordering — release BEFORE the terminal run row
     (`89e919e4`), the D-04 correction this proof judges. RED cells first
     (`152d11ee`, `a10560aa`), then green.
3. **Proof (this record)**: 20/20 first-attempt isolated slots on candidate
   `50acd986…`, SQLite only, every slot an identity-complete token-bound
   `clean-release` witness with `releaseBeforeDone: true`.

## 9. Ordinary gate + SC4 assert-strength audit

**Ordinary gate (full suite, `npm test` — the 162 sealed-witness-gate lane).**
Two independent full-suite runs on the task-1 candidate, both recorded as
`kind:"gate"` rows in the manifest, both **green**:

| Run | Exit | Tests | Pass | Fail | Skipped | Candidate | Recorded |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 3403 | 3370 | **0** | **33** | `cd343a4c` | 2026-12-08T09:49:54Z |
| B (verify chain) | 0 | 3403 | 3370 | **0** | **33** | `cd343a4c` | 2026-12-08T09:59:15Z |

- **Zero retry masking**: both runs recorded honestly in one pass; no re-run
  was needed, none is hidden — the verify chain (`npm test && audit gate
  --require-green && audit assert-strength …`) was executed verbatim and
  passed.
- **Skip multiset vs frozen baseline**: 33 skipped == the frozen 163-01
  Amendment-1 full-suite baseline (33 skipped at 3389 tests; 156 cycle-1
  ordinary gate also 33) — the phase's added cells (163-02/163-03: +14
  tests, 3389 → 3403) are all unskipped. **Zero assertion weakening by skip
  regression** (enforced mechanically by `audit gate --require-green`).
- Suite summary consistency is audited (pass+fail+skipped+cancelled+todo ≤
  tests) — holds for both rows.

**SC4 assert-strength audit** (`audit assert-strength --anchor-baseline
--require-unchanged` — mechanical, exit 0):

- **(a) :882 assert + route-cell region byte-equivalence**: lines :867–886 of
  `test/restore-overwrite.test.mjs` are **byte-identical** to the 160-baseline
  anchor bytes (`git show 7a6eb2a4:…`), and the assert line itself
  (`'the lock released'` on the `claimed_by` read) is byte-identical and
  still at **:882** (no drift, no shift).
- **(b) Masking scan over the whole phase product diff**
  (`7a6eb2a4..HEAD`, added lines only): **0** lines match
  `setTimeout|setInterval|sleep|retry` — no poll/sleep/retry construct was
  added anywhere in `server.js`, `export/restore.js`, or the test file. The
  correction was structural (release ordering), not a wait-loop.
- **(c) Guard chain byte-identical**: all **242** anchor guard-chain lines
  (`sameOrigin(` / `await requireUser(req` / `requireCapability` /
  `hasInstanceRole(` / `tooMany(`) remain byte-present in `server.js`, and
  **0** diff lines since the anchor touch any guard marker — the
  sameOrigin → requireUser → capability/throttle gate chain is untouched by
  the phase.

**Never claimed:** that the gate passing or the audits passing proves the red
cannot reproduce (Amendment 4 bar ii). **Claimed:** the ordinary gate is
clean on the corrected candidate with zero retry masking and zero assertion
weakening, and the assertion strength that guards the correction is exactly
the anchored strength.

