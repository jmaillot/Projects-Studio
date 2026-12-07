# 156-HISTORICAL.md — Per-boundary archive coordinates & independently indeterminate provenance

Phase 156 (Restore Lock & Outbox Chase — two independent proofs). One shared historical
file for both boundaries per D-13: per-boundary indeterminate sections, each boundary's
owner checkpoint offers `provide-historical-trace` independently. Written from the cited
archives only — no raw logs were provided at discussion time, so every missing coordinate
stays explicitly `not recorded in cited archive` (never borrowed from nearby records, per
P4 of the proof protocol). Late-arriving raw logs are covered by the reopening trigger in
[156-ROUTE.md](156-ROUTE.md), not by retroactive edits here.

Canonical protocol (cited verbatim, P8):
`.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`

**Provenance roles are kept separate throughout (PROTOCOL.md):**

- **Frozen milestone baseline (anchor):** `91f0fc8f17d33a61ff33d4a0232fbc09da882537` — main
  at v3.23 milestone start. The unchanged-baseline coordinate every chase diagnose runs
  against. **Not** a red provenance and **not** a gate measurement.
- **Ordinary-gate comparison reference:** archived 153-EVIDENCE.md §1, measured at full SHA
  `feefd23bc89e2b1f714a3b557de7074cfdb407f3` — 3384 tests / 3351 pass / 0 fail / 33 skipped,
  exit 0. Comparison target only — measured in Phase 153 at feefd23b, **not** on 91f0fc8f
  and **not** in Phase 154/155/156.
- **Historical red provenance:** a third, separate role — per boundary below.

---

## FLK-04 — restore-overwrite `:882` restore_lock release (`claimed_by` still set after done)

Canonical record: [.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-04.md)
Primary routing archive: [Phase 150 deferred-items, out-of-scope observation](../../milestones/v3.22-phases/150-d-89-diagnosis-on-the-unchanged-storage-baseline/deferred-items.md)

### Historical provenance (independently indeterminate)

- **SHA/ref/event: not recorded in cited archive.** The red is attributed by phase context
  only; no commit SHA or CI event is documented for it.
- **Run/attempt/job:** CI not applicable — documented local run: the **first** `npm test`
  full-suite run of Phase 150, 2026-12-05. No CI run or job ID exists for it.
- **Case/assertion/stage:** `test/restore-overwrite.test.mjs:882` —
  `assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released')`,
  evaluated after pollRoute observes the exact run row landing `done` (case declared at `:867`).
- **Symptom:** `restore_lock.claimed_by` still set right after a done overwrite run.
- **Observed conditions (kept distinct, never merged):** one full-suite red under the
  ordinary `npm test` shape (concurrency 2); then two **distinct later observations** — an
  immediate isolated file run passing 24/24, and a later full-suite rerun 3383 tests /
  3351 pass / 0 fail / 32 skipped. None of the later greens is a fix or proof (P4/P2).

### Provenance fences (do not borrow)

- The **D-89 red is NOT this red's provenance**: different site (`test/restore-instance.test.mjs`),
  CI run 47521563470, the DR phrase-matrix case. Its runs/SHAs/metadata never attribute here.
- The **Phase 153 §1 named case `89-05 DR route CR regression … releases the restore_lock`
  is NOT the FLK-04 identity** — a nearby different case label. FLK-04 uses `:867`/`:882`
  exclusively; the DR label is not provenance.

### Owner-provided historical trace (2026-12-06) — validation findings (append-only)

Owner @jmaillot located the original Phase-150 red log in response to the task 156-02-02
checkpoint (decision `provide-historical-trace`). Retained copy:
[evidence/150-full-suite.log](evidence/150-full-suite.log) — sha256
`f88368d6f3e138e022549c18e0d018478801155dceddeb2528cc4f712bf002ae` (original
`/tmp/opencode/150-full-suite.log` untouched, mtime 2026-12-05 21:40).

- **Case identity: VALIDATED.** The failing case at `test/restore-overwrite.test.mjs:867:1`
  (`89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200
  {runId}; …`) is an exact-name match against the Baseline Signature above (log line 2559).
- **Assertion/stage: VALIDATED.** Failure block at log lines 3573–3595:
  `AssertionError [ERR_ASSERTION]: the lock released` at `:882:12`, actual
  `'49136560-323f-4acc-b206-37422c90f734'` (claimed_by still set) vs expected `null`,
  operator strictEqual — exactly the archived assertion, stage and symptom.
- **Run shape: VALIDATED.** `npm test` = `node --test --test-concurrency=2
  --test-timeout=120000 test/*.test.mjs`; totals 3383 tests / 3350 pass / 1 fail /
  32 skipped — the first-run red shape (the archived later rerun, 3351 pass / 0 fail,
  stays a distinct later observation; never merged, P4).
- **SHA/ref: partially verifiable — honestly recorded, not invented.** The log carries no
  commit SHA; the originating commit SHA therefore **remains not recorded in cited
  archive**. Verifiable provenance from the trace itself: `projects-studio` package
  **version 3.21.5** in the log header + file mtime 2026-12-05 21:40, corroborated by the
  git window `cad92698` (3.21.5 bump, 13:23) → `89d66604` (3.21.6 bump, 22:11), which
  contains the Phase-150 working-state commits `fd73aee2` (21:27) / `8faaddd8` (21:30).
  The strict pinning-SHA element of the reopening trigger stays unmet on the trace alone.
- **Provenance fences unchanged:** the D-89 red is still NOT this red's provenance; the
  Phase 153 DR label is still NOT the FLK-04 identity. This validation changes no prior
  line above and no canonical FLK-04.md field; the archived "first full-suite red"
  attribution is now corroborated by a retained raw log instead of phase context only.

### Discriminator carried into Phase 156 (D-19, SQLite only)

Late release vs leaked lock vs wrong identity vs visibility-indeterminate — frozen
vocabulary from Wave 1 (`clean-release` / `late` / `leak` / `distinct` /
`visibility-indeterminate`). Static Wave-1 note: the same-actor release CAS matches only
`claimed_by`, not generation (server.js:6880–6899) — a risk noted, never observed
misbehaving; the Wave-1 calibration run classified `clean-release` (P5, zero proof credit).

---

## FLK-05 — restore-overwrite `:1003` outbox claims (`claims.length 0 !== 2`)

Canonical record: [.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md](../../milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/FLK-05.md)
Primary routing archive: [Phase 151 deferred-items, transient flake observed during the Plan 02 protocol](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/deferred-items.md)
Corroborating: [151-02-SUMMARY.md Deviations](../../milestones/v3.22-phases/151-wal-visibility-reproduction-or-refutation/151-02-SUMMARY.md)

### Historical provenance (independently indeterminate — TWO distinct reds)

- **SHA/ref/event: not recorded in cited archive for either red** — attributed by phase
  context only.
- **Run/attempt/job:** CI not applicable — documented local runs, Phase 151 / Plan 02,
  2026-12-05. No CI run or job ID exists for either.
- **Case/assertion/stage:** `test/restore-overwrite.test.mjs:1003` —
  `assert.equal(claims.length, 2, ...)` over `email_outbox` rows keyed
  `restore-alert:<runId>:%`, evaluated after the exact overwrite run lands `done` via
  pollRoute (case declared at `:960`).
- **Symptom:** zero `restore_alert` outbox claims where exactly two (one per recipient:
  Backup Operator + Super Admin, no duplicates) were expected after a done overwrite.
- **Observed conditions (kept distinct, never merged):**
  - **Red 1 — one full-suite run red.**
  - **Red 2 — one isolated run red.** The isolated red's **exact selector/load: not
    recorded in cited archive** — do not invent an isolation selector.
  - Then 3/3 consecutive isolated passes and a follow-up full suite with 0 fail — later
    observations, not a repair, not green proof (P4/P2).

### Provenance fences (do not borrow)

- The FLK-04 `:882` lock red is a **different boundary** — same file family, never merged
  into FLK-05 attribution (P8: the two restore boundaries must not be conflated).
- The Phase 153 feefd23b gate run is a comparison observation, not FLK-05 provenance.

### Discriminator carried into Phase 156 (D-05/D-19/D-20, SQLite only)

Lag vs failed enqueue vs wrong identity vs competing consumer, with `MAILER.enabled` gate
state as a first-class discriminator input and the un-awaited post-commit
`runEmailDeliveryPass()` as a named dimension (schedule vs actual start/finish,
right-censored when unobserved). Frozen Wave-1 vocabulary: `clean` / `lag` /
`failed-enqueue` / `disabled-gate` / `wrong-identity` / `competing-consumer` /
`visibility-indeterminate`.

Wave-1 durable P4 record (`evidence/calibration-refused.jsonl`): **three refused
calibration attempts, two live transient manifestations** of this boundary's red on the
unmodified fixture (~25–40% flake rate in that session) — zero proof credit (P5), retained
as flake-rate calibration context only. One manifestation read `1 of 2` expected claims;
the joined statement planes showed the terminal `done` CAS resolving the poll before the
per-recipient enqueue loop finished — the hypothesis Phase 156's diagnosis must confirm or
refute at this boundary with its own fail-first evidence.

---

## Wave-1 calibration cross-reference (P5 — zero proof credit)

- `evidence/calibration.jsonl`: one joined calibration series per boundary
  (FLK-04 `clean-release`, FLK-05 `clean`), CAPTURE_OK; `evidence/calibration-refused.jsonl`:
  durable refusals above. Both are experiment rows — they never authorize a fix or count
  as diagnosis/proof slots (P5).
- Provenance status after Wave 1: unchanged — both boundaries' historical SHAs and the
  FLK-05 isolated selector remain `not recorded in cited archive`; the Phase 156
  diagnosis wave (this phase, Plan 02) runs on anchor-equivalent bytes
  (91f0fc8f) and can never retroactively supply the missing historical coordinates.
