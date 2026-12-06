# 157-ROUTE.md — FLK-06 / UPL-01 diagnosis route (Plan 157-01, task 157-01-01)

Frozen: 2026-12-06, BEFORE the first invocation (D-02/D-05). Canonical protocol:
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`
(cited per P8). Frozen records: [FLK-06.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-06.md) · [UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md).
Historical provenance: [157-HISTORICAL.md](157-HISTORICAL.md).

route: owner-review-on-verdict (this file is the predeclaration; the verdict is
recorded by the driver ledgers + Plan 157-03 closure)

## Immutable predeclaration (recorded before C1-I01)

### Slot manifest (frozen, serial, no replacement)

| Cycle | Slots | Kind | Command shape |
|---|---|---|---|
| 1 | `C1-I01` … `C1-I15` (15) | isolated — named case only | exact argv below |
| 2 | `C2-L01` (1) | loaded replay — historical full test set, NO name filter | `LOADED_OPTS` + frozen tracked expansion of `test/*.test.mjs` at the anchor |
| 2 | `C2-I01` … `C2-I15` (15) | isolated | exact argv below |

- Serial order exactly as listed; first unconsumed slot is the only launchable
  slot; a consumed/refused-out-of-order slot authorizes nothing; **no
  replacement, no skipping, no rerun of a consumed slot.**
- Stop conditions (whichever comes first): mechanism **proved** (determinate
  joined-chronology classification), discriminator **disproved** (contradictory
  evidence), or **budget exhaustion** (31 slots consumed).
- Blocked validity (missing witnesses, ties, unjoined child, teardown not
  clean) → owner checkpoint; the slot is never replaced.

### Exact command (cycle-1 isolated slots)

```
node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap \
  --test-name-pattern='^uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive$' \
  test/upload.test.mjs
```

Selector: the escaped case title above, anchored at both ends. Loaded replay
(C2-L01, Plan 157-02): same options, no `--test-name-pattern`, explicit frozen
tracked file list — never a shell glob.

### Execution environment (D-07)

- PRIVATE detached checkout at anchor `91f0fc8f17d33a61ff33d4a0232fbc09da882537`
  (`git worktree add --detach`, removed after each attempt).
- Pre/post attestation: HEAD == anchor, `git diff --exit-code <anchor> -- . ':(exclude).planning'`
  clean, no untracked files. Overlay applied, attested byte-exact against this
  patch's SHA-256, then removed and teardown re-attested.
- Overlay: `diagnostics/capture.patch` — SHA-256
  `450ffd572863ba0ee9f10b57881e85f653c455b9b3e795669dd6ece54ea47c4a`.
  Passive capture only (worker stage marks gated on `GSD_157_TRACE_JSONL`,
  private child preload via `NODE_OPTIONS --import` writing `events-child-*.jsonl`):
  client stage marks (boot/login/fetch/status/json/code/error/dir-read/health),
  server-side writer open/destroy/close/error, unlink invoked + callback result,
  request end/data(capped)/error, response end (status + bounded head). The
  original test statements, their order, their single boot and every assertion
  are byte-unchanged in semantics; the natural red is retained, never an error.
- Local runtime (frozen as the condition of record, fidelity limit vs
  historical node v24.22.3 noted in 157-HISTORICAL.md §4): node
  `v24.21.0`, linux, `npm 11.19.0`. No installs, no pin moves.

### Eligibility of an observation (freeze)

An isolated attempt is an ELIGIBLE observation iff ALL hold:
1. TAP contains the exact named case line, unskipped (`ok N - <title>` or
   `not ok N - <title>`); no zero-test wrapper; no signal death.
2. Exactly one test ran (isolated shape: `# tests 1`).
3. Boot/login failures are **infrastructure, not upload reds** — they are
   recorded but never attributed to the upload mechanism.
4. Stage marks are consistent with the recorded failure to the reached stage.
5. Teardown attestation is clean (overlay removed, tree == anchor bytes).

A red with coherent evidence **can** prove the mechanism at the failed stage;
contradictory evidence **can** disprove; greens, missing witnesses and
timestamp ties are **never** disproof and never proof — indeterminate.

### Discriminator (frozen, mechanism classification — not a cause claim)

Compare the joined overflow/writer/unlink/send/read chronology and the ACTUAL
leftover operand to classify, at the directory read:

| Classification | Meaning |
|---|---|
| `unlink-pending-at-read` | unlink invoked, callback absent, ordering gap ≥ 5 ms, basis valid |
| `unlink-failed` | unlink callback delivered an error before the read |
| `unlink-callback-before-read-leftover` | clean callback completed before the read yet the file remained (writer ordering) |
| `indeterminate-*` | tie (< 5 ms), missing witness, unjoined child, or invalid basis — never a claim |

Determinate claims REQUIRE: child joined by port, validated-or-ties
cross-process timestamp basis, ordering gap ≥ 5 ms, and the file's
writer-open witness. Anything else is indeterminate, not evidence.

### Experiment criteria (D-01)

- `diagnose --slot C1-I01` records: intent BEFORE invocation, raw outcome
  metadata (exit, TAP digest, event-file hashes) BEFORE interpretation, then
  the classified outcome row — all in append-only `evidence/attempts.jsonl`.
- Every real attempt counts toward `diagnosis-budget(P6)` with
  `proofCredit: 'none'`. Historical observations (including the same-SHA tag
  green) are provenance only and can NEVER make a slot eligible or consume
  budget (P2/P4).
- Synthetic controls (`driver.mjs controls`) run BEFORE the first real launch:
  no fixture spawn, no attempt rows, negative fixtures must FAIL their gates.

### Audit gate (Plan 157-01 exit)

`driver.mjs audit-calibration --boundary FLK-06` must print
`CALIBRATION_AUDIT_OK` with: exactly one frozen reservation matching this
manifest, exactly one consumed slot = `C1-I01`, exactly one invocation outcome,
intent → raw → interpretation ordering, byte-exact overlay attestation, clean
teardown, one eligible observation (attributed pass or stage-identified red),
zero proof credit.

---

## Plan 157-02 budget execution + derived route states (appended 2026-12-06T21:00Z, AFTER the budget; the predeclaration above is untouched)

### Execution (frozen recipe, zero deviation)

All 31 slots consumed serially, exactly as predeclared: `C1-I01` (Plan 157-01,
first-in-line eligible observation) → `C1-I02`…`C1-I15` → `C2-L01` (loaded
replay, frozen tracked expansion of 227 `test/*.test.mjs` files, no name
filter) → `C2-I01`…`C2-I15`. **No refusals, no replacements, no re-runs, no
post-stop rows.** Every attempt: private detached anchor tree at
`91f0fc8f17d33a61ff33d4a0232fbc09da882537` (pre/post attested, diff clean, no
untracked), passive overlay `450ffd57…` applied and byte-attested then removed,
teardown clean, `node v24.21.0` local linux (frozen condition of record), zero
proof credit. Ledger: 100 append-only rows in `evidence/attempts.jsonl`; 31
slot files `evidence/diagnosis-*.json`.

### Results

- **Cycle 1 isolated (`C1-I01`…`C1-I15`):** 15/15 ELIGIBLE passes — exact
  unskipped named-case TAP line, `# tests 1`, exit 0, ~5.68 s each,
  `no-leftover` with full unlink witnesses (unlink invoked + clean callback +
  writer-open) and child joined; basis `ties-present` per attempt.
- **`C2-L01` loaded replay:** ELIGIBLE pass — 3384 tests / 3351 pass /
  **0 fail** / 33 skipped, exit 0, 534.96 s; the named case green under
  full-suite load. (Coincides numerically with the Phase 153 comparison
  reference at feefd23b — a different coordinate; recorded as this anchor's
  own measurement only.)
- **Cycle 2 isolated (`C2-I01`…`C2-I15`):** 15/15 ELIGIBLE passes (same shape
  as cycle 1).

**Zero reds captured anywhere in the ledger.** Stop state:
`budget-exhaustion` (no mechanism proved — there is no captured red; no
discriminator disproof — passes never disprove).

loaded-overlap-witness: slot=C2-L01 overlap=witnessed companionWorkersInWindow=0 companionChildBootsInWindow=2 workerBootsTotal=243 windowMs=542 stdoutSha256=8a1e34d858ad9786bd200c521b1e849b7a9b548bf0c1f6465c67644d2fd8c962 computed=2026-12-06T20:59:42.905Z

Companion work over the named-case interval is proven from the raw scratch of
the actual C2-L01 run: during the named case's 542 ms in-flight window, 2
server children of companion test files booted (of 243 recorded worker boots
across the 227-file replay) — the loaded shape carried real concurrent
companion work over the named case, never a bare upload file.

loaded-unrelated-failures: 0 (TAP fail=0 at C2-L01 — no unrelated suite failures to attribute independently)

loaded-ci-local-difference: historical CI = ubuntu-26.04 GH runner (image 20261111.635), node v24.22.3, npm 11.19.1, CI runner load; this loaded replay = local linux-7.0.0-44-generic, node v24.21.0, npm 11.19.0, `--test-concurrency=2` (same command shape, different scheduler and machine) — identical seam bytes ≠ identical schedules; fidelity limit unchanged (157-HISTORICAL §4).

Loaded timestamp-basis honesty note: the C2-L01 joined cross-process basis is
**invalid** (47 inversions) — under full-suite concurrency, companion children
boot and send responses after the named case's `boot-ok`/`fetch-resolved`, so
the naive causal pairing cannot attribute chronology under load. Per the
freeze this suppresses determinate lifecycle claims (`determinate=false`) and
is recorded as-is. It does not affect eligibility (TAP, stage marks and
teardown attestation all clean) and no red occurred to classify.

### Derived routes (D-03/D-04 — independently derived from the joined ledger by `driver.mjs audit-diagnosis`)

- **UPL-01 → `not reproduced in 30 isolated attempts`** (D-15 negative-result
  path; the D-03 bar is met in full: all 30 isolated reservations completed
  with selector-confirmed clean evidence, the predeclared loaded slot validly
  completed, no early stop, no replacement, exact conditions and links
  recorded). Zero proof credit; this verdict does NOT relabel the historical
  CI red (P4) and does NOT close FLK-06. The separate record is appended to
  [UPL-01.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/UPL-01.md).
- **FLK-06 → `owner-review`** — no fix route: the D-04 fail-first bar requires
  a comparable captured cleanup red plus a determinate joined mechanism, and
  zero reds exist in 31 bounded attempts. `exception-eligible` is ALSO
  unavailable: its D-04 bar requires the historical lifecycle discriminator to
  have actually run — it never did (the CI excerpt yields stage
  classification only; 157-HISTORICAL §6, controls C28/C29). Cause class
  stays not-yet-declared (record open). Per P6, an immediate owner-review
  checkpoint to @jmaillot follows — never batched.

[PLAN-157-02-ROUTE-STATES:BEGIN]
route-state flk-06: owner-review
route-state upl-01: not-reproduced-in-30-isolated-attempts
[PLAN-157-02-ROUTE-STATES:END]

### Owner decisions (task 157-02-02 — dated, attributed, append-only; earlier entries preserved)

decision: DEC-157-02-FLK-06 | 2026-12-06T21:21:29Z | owner: @jmaillot | record: FLK-06 | choice: keep-open | reopening-trigger: Verifiable historical lifecycle data (e.g., CI log level exposing server-side unlink/writer chronology) or a comparable stage-identified anchor red in a separately authorized reopened cycle. | status: NOT-FIXED with zero proof credit; fix route unavailable (no comparable captured cleanup red + determinate mechanism in 31 bounded attempts); exception route unavailable (D-04 bar unmet — the historical lifecycle discriminator never ran); cause class not-yet-declared (record stays open; P7 class declared only at close, owner-driven)

- **DEC-157-02-FLK-06 (keep-open, 2026-12-06T21:21:29Z, @jmaillot):** FLK-06 stays open with the reopening trigger recorded verbatim above. Explicit **not-fixed** — executable bytes unchanged, zero proof credit claimed. No slots are reopened by this decision; the 31-slot budget remains closed at `budget-exhaustion`. UPL-01 required no decision (its supported D-15 negative verdict was recorded with task 157-02-01 — supported routes are never re-asked).
- Decisions audit: `driver.mjs audit-diagnosis --decisions` → `DECISIONS_AUDIT_OK` (run after this entry; see 157-02-SUMMARY.md for the recorded output).
