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
