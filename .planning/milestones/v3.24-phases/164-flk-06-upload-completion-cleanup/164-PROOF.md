# 164-PROOF — FLK-06 corrected-candidate proof record (20/20 first-attempt + load liveness)

**Status:** sealed — manifest line 1 (proof seal), over the sealed diagnosis (historical pin below).
**Ledger:** `evidence/proof-attempts.jsonl` (append-only; rows appended AFTER the raw outcome was produced, raw kept before interpretation — P4).

## 1. Record identity

| Field | Value |
| --- | --- |
| Stage | `corrected-candidate-proof` (predeclared, written once at first use, never extended) |
| Cap | 20 slots, attemptsPerSlot 1 — predeclared in the ledger's `proof-declaration` row |
| Selector | `uploadTooLarge 413` (pre-existing reserved phrase, byte-exclusive in `test/upload.test.mjs` line 37) |
| Campaign window (wall) | 2026-12-08T15:21:30Z → 2026-12-08T15:23:32Z |
| Commit(s) | driver/ledger `feat(164-6)` 6b59f611; seal in the docs commit that carries this file |

## 2. Candidate hashes (attested on every slot)

| Surface | sha256 |
| --- | --- |
| Candidate head (sealed 164-04, never rewritten) | `07b7797b3717890b2d4400b0b5a583df70e9b7e3` |
| Pre-fix anchor | `7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046` |
| `server.js` | `b910472284b0c97d84945b8d8cd7a64496b31ca1c29c718346fd9869ebe01afb` |
| `uploadBinary` region | `10f5406e0df1c2233a8d9ea96452593c7946a17faedde6f199cc17b44e7b7815` |
| `test/upload.test.mjs` (current bytes) | `e91f22246a9fb1bff69abc23616ee2776b06a1290cf642041d5af9a2520b612d` — pure-addition extension (`testFilePureAddition: true`) of candidate test bytes `47abea18…` |
| Observer preload | `4e075e46ba0a5ec69438ef25e53026f19b5ee80250bd5ec5518dbeb6eb1f1c0d` (diagnosis-side only; inert product bytes) |
| Engine / platform | node v24.21.0, linux/x64 |

The candidate-integrity gate re-verified this block BEFORE EVERY SLOT (T-164-15) — drift aborts the run, never a re-pin.

## 3. Engine & budget

| Engine | Budget | State |
| --- | --- | --- |
| Diagnosis (`evidence/capture-attempts.jsonl`) | 30 slots | CLOSED 29/30 — sealed by the diagnosis seal (manifest line 1 at seal time, now line 2). Zero proof rows inside it (P5 verified by `audit proof --require-ledger-separation`). |
| Proof (`evidence/proof-attempts.jsonl`) | 20 slots | CLOSED 20/20 first-attempt. Zero diagnosis-kind rows inside it. |

## 4. Campaign protocol order (P2)

1. **Selector pinned FIRST** — `audit selector --name "uploadTooLarge 413" --require-single-match --require-tests 1 --require-pass 1`: one TAP run, summary exactly `tests 1 / pass 1 / fail 0`. No-match proves nothing, multi-match broadens every slot, a red is a failure — any aborts before slot one.
2. **Passive-first uninstrumented reference** — that same run recorded as `proof-reference` with `consumesNoSlot: true`, `slotConsumed: false` (never counted).
3. **20 instrumented slots** — each a FRESH process running the single named case under the TAP reporter with the observer preload injected (`NODE_OPTIONS=--import`), candidate re-checked before every launch, `proof-intent` row then raw `proof-outcome` row (`slotConsumed: true`, `attempt: 1`).
4. **Load-liveness batch** — `capture --proof-load --concurrency 4`, its own identity, `consumesNoSlot: true`.
5. **Read-only audit** — `audit proof` over the six bars below; nothing launched.

## 5. Slot table — 20/20, all attempt 1, zero retries

| Slot | attempt | exit | TAP tests/pass/fail | durationMs | fixContractOrder | observer dropped |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 0 | 1 / 1 / 0 | 5687 | true | 0 |
| 2 | 1 | 0 | 1 / 1 / 0 | 5679 | true | 0 |
| 3 | 1 | 0 | 1 / 1 / 0 | 5685 | true | 0 |
| 4 | 1 | 0 | 1 / 1 / 0 | 5686 | true | 0 |
| 5 | 1 | 0 | 1 / 1 / 0 | 5685 | true | 0 |
| 6 | 1 | 0 | 1 / 1 / 0 | 5698 | true | 0 |
| 7 | 1 | 0 | 1 / 1 / 0 | 5688 | true | 0 |
| 8 | 1 | 0 | 1 / 1 / 0 | 5687 | true | 0 |
| 9 | 1 | 0 | 1 / 1 / 0 | 5692 | true | 0 |
| 10 | 1 | 0 | 1 / 1 / 0 | 5681 | true | 0 |
| 11 | 1 | 0 | 1 / 1 / 0 | 5685 | true | 0 |
| 12 | 1 | 0 | 1 / 1 / 0 | 5692 | true | 0 |
| 13 | 1 | 0 | 1 / 1 / 0 | 5686 | true | 0 |
| 14 | 1 | 0 | 1 / 1 / 0 | 5695 | true | 0 |
| 15 | 1 | 0 | 1 / 1 / 0 | 5693 | true | 0 |
| 16 | 1 | 0 | 1 / 1 / 0 | 5689 | true | 0 |
| 17 | 1 | 0 | 1 / 1 / 0 | 5687 | true | 0 |
| 18 | 1 | 0 | 1 / 1 / 0 | 5692 | true | 0 |
| 19 | 1 | 0 | 1 / 1 / 0 | 5683 | true | 0 |
| 20 | 1 | 0 | 1 / 1 / 0 | 5689 | true | 0 |

Every slot carried the full seam stage set (`writer-open`, `overflow-detect`, `writer-destroy-issued`, `writer-close`, `unlink-issued`, `unlink-complete`, `reject-emitted`, `response-written`) and the fix-contract order `writer-close ≤ unlink-complete ≤ reject-emitted ≤ response-written` held in all 20.

## 6. Witness — load liveness under affected load (P2/SC4)

One watched overflow raced 4 concurrent large uploads against the real `/w/acme/files` route:

| Bar | Observed |
| --- | --- |
| Watched overflow status | `413` with `code: "uploadTooLarge"` (keyed) |
| Partial-file absence after response read | `true` |
| Concurrent upload statuses | `[413, 413, 413, 413]` |
| Health probe under load | answered (`ok: true`) |
| Survivors under `files/` after settle | `0` |

`consumesNoSlot: true`, `slotConsumed: false` — its own identity, never a named-case slot.

## 7. Conflation guard (P5/P6)

The two budgets are separate **by construction, not convention**: distinct ledger files, distinct stage names, distinct row kinds. `audit proof --require-ledger-separation` verified in both directions — zero proof rows inside `capture-attempts.jsonl`, zero diagnosis-kind rows inside `proof-attempts.jsonl` — and the proof declaration carries the predeclared stage name and cap 20.

## 8. Fail-first → fix → proof chain

| Link | Evidence |
| --- | --- |
| Fail-first (pre-fix, 164-02/164-04) | historical leftover-file signature captured on the pre-fix anchor `7a6eb2a4…` — shapes F1–F6 in the sealed `164-DIAGNOSIS.md`, 29/30 diagnosis slots |
| Fix | ordered cleanup funnel inside `uploadBinary` — close → unlink → settle on every termination path (commit `07b7797b`) |
| Post-fix proof (this record) | 20/20 first-attempt slots on the sealed candidate, keyed 413 with partial-file absence on every slot, fix-contract order held in all 20 |

## 9. Ordinary gate row

| Gate | Result |
| --- | --- |
| `npm test` (single undisturbed run) | **exit 0** — 3413 tests / 3379 pass / 0 fail / 0 cancelled / 34 skipped / 0 todo (duration ≈ 536 s) |
| Frozen baseline (`STATE.md`, candidate `7a6eb2a4…`) | 3384 / 3351 pass / 0 fail / 33 skipped — held or improved |
| Skip-name multiset | frozen 33 + the two `pg matrix (163-05 …)` cells, one pre-existing pg cell superseded by them; all landed with phase 163 commits **before this plan** — pre-existing, out of scope (noted in the plan summary), zero deltas caused by 164-06 |
| Seam audit | `AUDIT_SEAM_OK` — `uploadBinary` region lines 14888–14963, changedLines=0, drain + keyed-413 bars, read-only |
| Pure-addition diff gate | `git diff -U0 7a6eb2a4 -- test/upload.test.mjs` captured BEFORE grep (exit 0, 288 added lines): 0 removals after excluding `^---` and `^-import ` (the single `-import` line is the rewritten import, re-added expanded on the `+import` side) — non-vacuous |

## 10. Verification commands (as run)

```bash
D=.planning/phases/164-flk-06-upload-completion-cleanup/diagnostics/driver.mjs
node "$D" audit selector --name "uploadTooLarge 413" --require-single-match --require-tests 1 --require-pass 1
node "$D" capture --proof --slots 20 --selector "uploadTooLarge 413"
node "$D" capture --proof-load --concurrency 4
node "$D" audit proof --require-20-first-attempt --require-no-retries --require-selector-verified \
  --require-tap-single-case --require-load-liveness --require-ledger-separation
npm test
node "$D" audit seam --require-ordered --require-drain --require-keyed-413 --only-function uploadBinary
node "$D" seal-proof
jq -es --arg h "$H" '.[0].sealedKind=="proof" and .[0].sha256==$h' "$M"
git diff -U0 7a6eb2a4 -- test/upload.test.mjs   # captured before grep
```
