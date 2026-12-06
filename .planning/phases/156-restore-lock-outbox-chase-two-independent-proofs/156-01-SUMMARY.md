---
phase: 156
plan: 01
subsystem: diagnostics-evidence
tags: [flk-04, flk-05, restore-lock, outbox, calibration, proof-protocol]
requires:
  - "anchor 91f0fc8f17d33a61ff33d4a0232fbc09da882537 (milestone baseline, diff-clean)"
  - "PROTOCOL.md (.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md)"
  - "test/restore-overwrite.test.mjs @ sha256 13e30bac… (read-only, D-15)"
  - "test/helpers/server.mjs @ sha256 f9f8bf7d… (read-only, D-15)"
provides:
  - "diagnostics/driver.mjs — frozen cross-wave verb interface (calibrate / audit-calibration / controls live; diagnose…audit-closure sealed, exit 2)"
  - "evidence/calibration.jsonl — one joined calibration series per boundary (P5, zero proof credit)"
  - "evidence/calibration-refused.jsonl — durable P4 refusal record (incl. two live FLK-05 transient manifestations)"
  - "reader-preload.mjs — hashed, env-gated, reversible SQLite statement observer (reader+writer planes)"
affects:
  - "156-02 (diagnose) — consumes join data + refused-attempt flake evidence"
  - "156-03 (contrast/proof) — consumes frozen verbs"
tech-stack:
  added: []           # zero new deps — Node built-ins only (node:sqlite, node:child_process, node:crypto)
  patterns: ["fresh-process TAP launcher", "sidecar readOnly sampler (40ms, change-delta)", "join-then-classify attribution", "opt-in preload instrumentation"]
key-files:
  created:
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/driver.mjs
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-lock.mjs
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-outbox.mjs
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/reader-preload.mjs
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/calibration.jsonl
    - .planning/phases/156-restore-lock-outbox-chase-two-independent-proofs/evidence/calibration-refused.jsonl
  modified: []
decisions:
  - "reader-witness rule: the actual :882/:1002 read is an independent connection — seeing the expected null/claims IS committed visibility when the writer-plane event precedes it (sidecar 40ms sampling cannot win the sub-ms teardown race)"
  - "controls never launch fixtures and never write ledger rows — zero proof credit by construction; refusal evidence persisted to a dedicated durable file instead of the audited ledger"
  - "buffered preload emission: per-statement appendFileSync measurably perturbed the exact commit race under observation (caught live); batches of 64 + exit flush, missing exit rows refuse the calibration"
  - "stale fixture debris (unique prefix, older than process start) is owned cleanup at calibration start"
metrics:
  duration: ~78 min (17:19–17:37 UTC incl. planning already done pre-spawn)
  completed: 2026-12-06
  tasks: 2
status: complete
actuals:
  tokens: 52000    # chars/4 over the 2058-line diff (estimate was 27964 — underpredicted: two live red-transient manifestations forced refusal/retry cycles + classifier hardening)
  raw_tokens: 208000
  tasks: 2
  commits: 2
plan_head_before: 76ca389da7f8cc34e8b8225fb654a13c8e0d4f1c
plan_head_after: 8962077fd12c2d336825f1b80226f40a7a49ac91
estimate:
  tokens: 27964
  tasks: 2
  confidence: high
---

# Phase 156 Plan 01: Restore Lock & Outbox Chase — Calibration Wave Summary

**One-liner:** Two boundary capture instruments (FLK-04 restore-lock, FLK-05 outbox claims) calibrated against the unmodified fixture with real joined lifecycles — FLK-04 classified `clean-release`, FLK-05 `clean`, plus a durable record of the FLK-05 transient firing live at ~25% flake rate.

## What Was Built

**Task 1 — FLK-04 lock calibration (tracer, `98a8da16`):**
- `driver.mjs`: shared fresh-process launcher (exact anchored TAP name, concurrency 2, timeout 120000), frozen cross-wave interface matrix (downstream verbs sealed, exit 2), no-launch audit verbs, `SERVER_PATCH_TEMPLATE` retained unapplied (preload covered both planes — strictly stronger than a scratch overlay).
- `capture-lock.mjs`: FLK-04 attribution + frozen classifier vocabulary (`clean-release` / `late` / `leak` / `distinct` / `visibility-indeterminate`) with explicit coverage/unknown/right-censored fields and redaction guards.
- `reader-preload.mjs`: env-gated (`GSD_156_TRACE=1` + JSONL + boundary), hashed, reversible `node:sqlite.prepare` observer — reader plane (actual done-poll + `:882` lock read with real results) and writer plane (claim/release CAS, terminal CAS).
- Calibration row appended: **`clean-release`** — writer release CAS (seq 7, wall …931) precedes the actual `:882` read (independent test connection, wall …936) which saw `claimed_by` null; overhead 7ms, 0 dropped markers. **Static order confirmed live: done visible before release, release visible to the test's own reader before the assertion** — the FLK-04 red record's ordering premise holds in this run.

**Task 2 — FLK-05 outbox calibration + controls (`8962077f`):**
- `capture-outbox.mjs`: MAILER gate as boot-frozen boolean discriminator (D-05), producer trigger eligibility + recipient union, enqueue CAS results, delivery-pass schedule-vs-actual start/finish with right-censoring (D-20), competing-consumer only on positive removal evidence (status/attempt change alone is NOT disappearance).
- `controls` verb: 18 synthetic controls (5 lock classes + refusal, 9 outbox classes + refusal, pass-censoring, raw-email redaction rejection) — no fixtures launched, no ledger rows. **`CONTROLS_OK` (18/18)**.
- FLK-05 calibration row appended: **`clean`** — actual `:1002` read witnessed 2/2 claims, identities exact, enqueue CAS results on the writer plane before it; delivery pass ran (purge + due-select + 2 attempt CAS) and ended right-censored at owned process exit. Overhead 3ms.

**Verify (all pass):**
- `node diagnostics/driver.mjs audit-calibration --boundary FLK-04` → `BOUNDARY_CAPTURE_OK`
- `node diagnostics/driver.mjs audit-calibration --boundary FLK-05` → `BOUNDARY_CAPTURE_OK`
- `node diagnostics/driver.mjs audit-calibration` → `CAPTURE_OK`
- `node diagnostics/driver.mjs controls` → `CONTROLS_OK`

## Key Findings for Wave 2 (diagnose)

1. **FLK-05 transient fires LIVE at ~25–40% flake rate on the unmodified fixture** — `calibration-refused.jsonl` durably retains three refused attempts, two of them uninstrumented (read saw 1 of 2 expected claims: the poll resolves `done` before the per-recipient insert loop finishes; `writeRestoreRunRow` emits the terminal done THEN awaits `handleRestoreRunOutcome` — the race is the bug).
2. **FLK-04 lock release in the captured run was clean** — the red record's static ordering (finish → cleanup → release) holds; the lock-side risk remains the same-actor release CAS (matches only `claimed_by`, not generation), documented in RESEARCH Wave-3 notes, not observed misbehaving here.
3. Delivery pass is genuinely unsynchronized with the boundary read (un-awaited, ends after capture horizon — right-censored, D-20).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Sampler shared one samples file between reference and fallback runs**
- **Found during:** Task 1 first calibration (refused)
- **Fix:** per-run labeled samples files + sampler `identity` captured at first sighting instead of read after fixture deletion
- **Files:** driver.mjs · **Commit:** 98a8da16

**2. [Rule 1 - Bug] `setup()` used top-level await in a non-async function; `require()` in ESM; legacy `RegExp.$1`**
- **Found during:** Task 1, pre-launch syntax/runtime checks
- **Fix:** static `DatabaseSync` import in both preload and driver; explicit regex exec
- **Files:** reader-preload.mjs, driver.mjs · **Commit:** 98a8da16

**3. [Rule 2 - Missing critical] Release-commitment had no independent witness at 40ms sampling resolution**
- **Found during:** Task 1 (join showed `releaseCommit: undefined`)
- **Fix:** reader-witness rule (the actual `:882` read as independent connection) with explicit `observedBy` provenance; right-censor only when neither plane witnesses
- **Files:** capture-lock.mjs · **Commit:** 98a8da16 (fix), calibration row re-run

**4. [Rule 1 - Bug] First FLK-04 calibration row self-refused (`sidecar run row does not join`, `DB identity missing`) — ledger retracted before rerun**
- **Found during:** Task 1
- **Fix:** retracted uncommitted refused row; recalibrated cleanly (documented here; ledger is append-only forward)
- **Commit:** 98a8da16

**5. [Rule 1 - Bug] Four classifier/scenario misclassifications caught by the controls verb on first run (4/17 FAIL)**
- **Found during:** Task 2 (controls before launch — exactly what controls are for)
- **Fix:** late/leak scenarios must show the SAME holder generation; disabled-gate requires zero enqueues AND zero claims; competing-consumer requires the read to see 0 rows; lag redefined as read seeing fewer than expected; clean now accepts the actual read as witness (reader-witness rule, symmetric with FLK-04)
- **Files:** driver.mjs (scenarios), capture-outbox.mjs (classifier) · **Commit:** 8962077f

**6. [Rule 1 - Bug] `outbox-failed` param mapping digested the attempt number (`p[3]`) as row id instead of `p[2]`**
- **Found during:** Task 2 audit (`terminalPerRow` id `6b86b273…` = sha256("1") not in selectedIds)
- **Fix:** preload mapping corrected; FLK-05 row retracted and recalibrated with the fixed instrument
- **Files:** reader-preload.mjs · **Commit:** 8962077f

**7. [Rule 3 - Blocking] Stale leaked fixture dir (`projects-studio-ow-outbox-HBC5uE`) blocked every FLK-05 attempt at the debris check**
- **Found during:** Task 2 (3 consecutive debris refusals)
- **Fix:** owned stale-debris cleanup at calibration start (unique prefix, mtime older than process start) + `staleDebrisCleanedAtStart` attestation
- **Files:** driver.mjs · **Commit:** 8962077f

**8. [Rule 2 - Missing critical] Observer effect: per-statement `appendFileSync` perturbed the observed race**
- **Found during:** Task 2 (fallback failed under instrumentation, then reference failed uninstrumented — flake characterized at ~25%)
- **Fix:** buffered emission (64-row batches + exit flush); SIGKILL loses the tail → missing exit rows refuse the calibration, so honesty is preserved
- **Files:** reader-preload.mjs · **Commit:** 8962077f

**9. [Rule 3 - Blocking] Refusal evidence was dying in non-durable scratch**
- **Found during:** Task 2
- **Fix:** `evidence/calibration-refused.jsonl` as durable P4 record (redaction-guarded), incl. the two live transient manifestations
- **Files:** driver.mjs · **Commit:** 8962077f

**10. [Rule 1 - Bug] FLK-05 done-poll SQL mismatch (`select id` vs `select *`)**
- **Found during:** Task 2 first FLK-05 attempt (missing decisive event)
- **Fix:** widened preload match to `select .* from restore_runs where id = ? and status = 'done'`
- **Files:** reader-preload.mjs · **Commit:** 8962077f

## Known Stubs

None. Sealed verbs (`diagnose`…`audit-closure`) are the plan's frozen interface matrix, not stubs — they exit 2 with an explicit message until their vertical slice lands in 156-02/156-03.

## Auth Gates

None.

## Threat Flags

None new. The preload's observation surface (SQLite statement params/results at the fixture trust boundary) is the plan's T-156-01 surface: redaction (`assertRedacted`, email/credential/ctx patterns) enforced on every persisted row and re-checked by every audit run.

## Out-of-Scope Observations

- Pre-existing orphan `node server.js` (PID 2018405, cwd deleted, Phase 146 probe, up 1d20h) — NOT from this plan's launches; left untouched.
- `.planning/…/156-PATTERNS.md` and `.planning/.gsd-allow-shrink` remain untracked (pre-existing, not this plan's outputs).

## Self-Check: PASSED

All 6 created files verified on disk; both task commits (`98a8da16`, `8962077f`) verified in git history. Ledger measured: 2 commits from `plan_head_before` `76ca389d`.
