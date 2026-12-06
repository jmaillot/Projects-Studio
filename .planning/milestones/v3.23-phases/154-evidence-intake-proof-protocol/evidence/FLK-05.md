# FLK-05 — restore-overwrite `:1003` outbox claims (`claims.length 0 !== 2`)

Status: open

Requirement: FLK-05 · Chase phase: 156 (Restore Lock & Outbox Chase) · Rules: [PROTOCOL.md](PROTOCOL.md)

## Provenance

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main at the v3.23 milestone start (parent of milestone-opening commit `7da3673a020f99006e31ca34460a9cc037fdae3f`; also the peeled `v3.22.1`). Unchanged-baseline coordinate for every chase.
- **Ordinary-gate comparison reference (imported, separately attributed):** archived [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md), measured at full SHA `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — **3384 tests / 3351 pass / 0 fail / 33 skipped, exit 0** (plain `npm test`, single undisturbed run). Skip identity: 32 carried skips plus the named intentional default-off `GSD_WAL_TRACE` harness skip (`WAL visibility trace: 147 held-upload replay, fresh-vs-held two-process comparison, N-run driver (D-01/D-02, N=20)`). **These totals were measured in Phase 153 at feefd23b — not on 91f0fc8f and not in Phase 154.** Comparison target, never a measurement of the anchor bytes.
- **Historical red provenance (a third, separate role from both SHAs above) — TWO distinct red observations:**
  - SHA/ref/event: not recorded in cited archive for either red — attributed by phase context only.
  - Run/attempt/job: CI not applicable — documented local runs, Phase 151 / Plan 02, 2026-12-05. No CI run or job ID exists for either.
  - Case/assertion/stage: `test/restore-overwrite.test.mjs:1003` — `assert.equal(claims.length, 2, ...)`, evaluated after the exact overwrite run lands `done`; observed `claims.length 0 !== 2`.
  - Symptom: zero `restore_alert` outbox claims where exactly two (one per recipient) were expected after a done overwrite.
  - Observed conditions — kept distinct, never merged: **Red 1: one full-suite run red. Red 2: one isolated run red.** Then 3/3 consecutive isolated passes and a follow-up full suite with 0 fail. The archive does not further specify the isolated red's exact selector/load — not recorded in cited archive; do not invent an isolation selector.

## Baseline Signature

- **Exact identity:** `test/restore-overwrite.test.mjs:960` — `89-05 overwrite route outbox gate: a done overwrite claims one restore_alert per recipient (Super Admins + Backup Operators — D-89-28 via the 89-04 Task 3 machinery)`; the failing assertion sits at `:1003`.
- **Assertion/stage:** `:1003` — `assert.equal(claims.length, 2, ...)` over `email_outbox` rows keyed `restore-alert:<runId>:%`, evaluated after the exact run row lands `done` via pollRoute.
- **Expected behavior (static test source at the anchor):** after a done overwrite, exactly one claim per recipient: `claims.length === 2`; recipients equal the union Backup Operator + Super Admin with no duplicates (`assert.deepEqual` on sorted recipients); each claim has `kind === 'restore_alert'`, `ctx.outcome === 'done'`, and `ctx.runId` equal to the triggered run's ID.
- **Symptom:** `claims.length 0 !== 2` — no outbox claims at the post-`done` observation point.
- **Conditions:** as recorded in Provenance — one full-suite red AND one isolated red (two separate observations), then 3/3 consecutive isolated passes and a green follow-up suite. The 3/3 is a later observation, not a fix claim and not green proof under [PROTOCOL.md](PROTOCOL.md).

## Archived-red Links

- Primary routing record: [Phase 151 deferred-items, transient flake observed during the Plan 02 protocol](../../../v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md) — the canonical archive entry for both reds.
- Corroborating summary: [151-02-SUMMARY.md, Deviations](../../../v3.22-phases/151-wal-visibility-reproduction-or-refutation/151-02-SUMMARY.md) — the fuller in-phase description of the two reds and the later passes.
- Transient-watch ledger inputs carried into the chase: [152-RESEARCH.md](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-RESEARCH.md) and [152-DISPOSITION.md §4](../../../v3.22-phases/152-evidence-backed-remediation-conditional/152-DISPOSITION.md) (ledger row 3 — which itself insists both reds be preserved, not truncated to "failed once"). Archives stay canonical — no raw output, secrets or row dumps copied here.
- Imported gate source: [153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md) — see Provenance.

## Cause Class

- **Pending classification — no cause class declared at intake.** Confidence: not yet assessable.
- The Phase 156 chase declares exactly one of `test-bug` / `product-bug` / `environment-class` / `unresolved` before closing, under [PROTOCOL.md](PROTOCOL.md). Nothing in the cited archives supports a causal classification at intake.

## Evidence Log

- **Phase 154 attempts: none.** This phase ran no tests, reproductions, CI lookups or measurements (D-08). The entries below are intake-only observations carried from the archives.
- 2026-12-05 (Phase 151 / Plan 02, full suite): `claims.length 0 !== 2` — red observation 1.
- 2026-12-05 (Phase 151 / Plan 02, isolation): `claims.length 0 !== 2` — red observation 2, distinct from red 1 with its own (unspecified-in-archive) conditions.
- 2026-12-05 (Phase 151 / Plan 02, after the two reds): 3/3 consecutive isolated passes, then follow-up full suite 0 fail — later observations; not a repair, not proof.
- 2026-12-06 (Phase 153 qualifying run at feefd23b): the outbox gate passed under normal suite load — no `claims.length 0 !== 2` ([153-EVIDENCE.md §1](../../../v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md)). Pass observation only; not isolation proof.

## Disposition

- **Open.** No diagnosis, fix, qualification or adjudication has occurred in Phase 154. Phase 156 owns the chase under [PROTOCOL.md](PROTOCOL.md): its FLK-05 proof is an independent record plus joint verification with FLK-04 — the two restore boundaries must not be conflated — with fail-first matched proof, 20/20 fresh isolated no-retry green after any correction, append-only first-attempt retention, zero assertion weakening, and exactly one cause class declared before closure.

## Phase 156 Chase Outcome (2026-12-06, plan 156-03)

- **Diagnosed (156-02):** mechanism `done-poll-precedes-enqueue-completion`, cause class **product-bug** (severity high), sealed natural red `diag-c1-FLK-05-iso-26-2649779` (`claims.length 0 !== 2` — the terminal done CAS and the poller's claims read both preceded the per-recipient enqueue inserts). Route frozen: `fix`.
- **Correction (156-03):** candidate `67670df1` (server.js only; diff vs anchor `91f0fc8f` = exactly `[server.js]`) — the terminal restore_runs CAS and its eligible `restore_alert` claim writes now commit in ONE `db.tx` via scoped tx operations, so `done` becomes visible only together with its claims. D-89-28 terminal guard, MAILER.enabled gate, DR skip, recipient union, dedup key/ctx shapes preserved unchanged; delivery pass still kicks post-commit un-awaited.
- **Proof (156-03):** red contrast sealed from the frozen recipe observation (no replay); one honest green refusal retained (candidate `5e505622` — paramless tx-scope query bug, fixed by an explicit `[]` at the callsite, adapter untouched); green sealed on candidate `67670df1` (classification `clean`); proof batch `proof-156-03-flk05` **20/20 fresh isolated, zero retries** (CONTRAST_OK / PROOF_AUDIT_OK / FIX_STEP_OK).
- **Qualification (156-03):** exact 8-suite gate run once at candidate `67670df1` on an owned disposable Postgres — **exit 0, 116/116 pass, 0 fail, 0 skipped, 11 live pg-matrix cases** (see `156-03-gate.log`; machine rows in [156-QUALIFICATION.md](../../../phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/156-QUALIFICATION.md)).
- **Disposition: fixed by candidate `67670df1` under PROTOCOL.md P1–P5/P8 — pending exact-SHA ordinary qualification (Phase 159) before any release citation.** Evidence: `.planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/{contrast,proof}.jsonl`.
