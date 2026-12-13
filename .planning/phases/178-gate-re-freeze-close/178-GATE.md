# 167-GATE — ordinary-gate attempt receipt

Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` — uninstrumented ordinary gate (preflight clean, every opt-in unset).

## Attempt receipt

| command | exit | duration | raw stdout (sha256 prefix) |
| --- | --- | --- | --- |
| `npm run lint` | 1 | 10775ms | `lint-stdout.txt` `909fbfd4fc34…` |
| `npm run format:check` | 0 | 12746ms | `formatCheck-stdout.txt` `9b833602c3d3…` |
| `npm run build` | 0 | 4950ms | `build-stdout.txt` `fea03d0fe3f8…` |
| `npm test` | 0 | 576519ms | `test-stdout.txt` `79d0d6233f36…` |

Suite footer (native spec): tests 3654 / pass 3620 / fail 0 / skipped 34 / cancelled 0 (observed).

## Skip reconciliation

- Sealed reference: 33 names (`.planning/phases/160-evidence-intake-baseline-freeze/evidence/skip-reference/skip-multiset-33.txt`).
- Observed multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e`.
- Allowance: `.planning/phases/178-gate-re-freeze-close/evidence/skip-allowance.txt`.

- ADDED (named in the allowance): pg matrix (163-05 CR-01): a crashed restore — the claim joined to its OWN running row, heartbeat stale — heals in ONE boot on pg
- ADDED (named in the allowance): pg matrix (163-05 WR-03/CR-01): a LIVE claim survives boot untouched on pg and the same process reaps it once stale
- REMOVED (named in the allowance): pg matrix: restore_runs + restore_lock exist on pg; stale sweep interrupts running rows and releases the lock (89-02)

## Hygiene

| command | result |
| --- | --- |
| lint | exit 1 |
| formatCheck | exit 0 |
| build | exit 0 |
| test | exit 0 |

## D-06 flake attestation

**EMPTY** — claimed separately from the skip multiset: the gate's own observed run shows zero failure marks and zero cancellations, so no new flake signature is attested by this gate.

Re-frozen baseline (167-10 judges this row): tests 3654 / pass 3620 / skip 34.

## Verdict (QUAL-04 / SC1)

Verdict: mismatch

- Observed quadruple: **3654 tests / 3620 pass / 0 fail / 34 skipped** — matches the predeclared prediction (`178-PREDECLARATION.md`, committed as `40511cb5` before the invocation) on every axis.
- Skip multiset digest: `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — equals the derived (and entering) digest.
- Allowance: added 2 / removed 1 — reconciled, no unnamed delta.
- D-06 flake attestation: EMPTY (zero failure marks, zero cancellations).
- Sealed archive listing pair: cmp-silent (4,516 files byte-identical before/after the run).
- Candidate SHA: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (the version-bump commit; `git diff --name-only <candidate> HEAD -- . ':!.planning'` empty at measurement).
- Judged at: 2026-12-13T08:18:11Z.

**The mismatch: hygiene.** `npm run lint` exited **1** (`commandExitCodes.lint = 1`, `allGreen = false`); `format:check`, `build` and `test` all exited 0. Per D-08, any hygiene command failing is a mismatch → honest negative → STOP.

**Attributed cause (known):** exactly one eslint error —
`.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs:206:7  no-useless-assignment  The value assigned to 'parsed' is not used in subsequent statements`. The line shape is the Phase 178-01 hardening's per-kind index-map loop (commit `b18ba51c`); the dead `null` initializer is overwritten unconditionally by the following try/catch. The plan's D-08 invariant ("`npx eslint .` must pass before the gate") was not exercised in 178-01's verify — the hardening verify ran the validator on fixtures, never the repo-wide lint.

**Disposition per the predeclared enum:** the instrument ran exactly ONCE (D-07); the row is durable and untouched; no re-run, no hot-fix, no repair during the gate. Execution halts here: 178-03 (tag/publish) and 178-04 (closure) are NOT executed. `STATE.md` is set to `status: blocked`, `stopped_at: Phase 178 gate mismatch — owner checkpoint` (D-22). Resume only via owner decision: authorize the one-line lint fix to `.planning` evidence bytes plus a fresh authorized gate run, a diagnostic, or a deferred close.

## Owner authorization (re-run)

- **Date:** 2026-12-13 (owner decision, in-session).
- **Mismatch cause (verbatim, from the durable first row's raw capture):**
  `.planning/phases/177-evidence-re-seal-housekeeping/177-evidence/diagnostics/flk03-audit.mjs`
  `  206:7  error  The value assigned to 'parsed' is not used in subsequent statements  no-useless-assignment`
  — the sole red; `format:check`, `build`, `test` all exited 0 and every suite axis matched the predeclaration.
- **Authorized fix (one line, nothing else in the file):** line 206 `let parsed = null;` → `let parsed;` — the declaration initializer was dead (both the try and the catch assign `parsed` before any read). Behavior verified unchanged post-fix: the hardened validator run against the real ledger returns `AUDIT_HUNT_OK`, exit 0, `slots: loaded 2/2, isolates 11/11, reclassified 0`; `hunt.jsonl` sha256 still `7e9f676d4b06d34b178faa3d79e539b24f7db32902ea37437185acbccdc80ebe`; `npx eslint .` exit 0; `npx prettier --check .` exit 0 (D-08 hygiene now proven BEFORE the re-run).
- **Owner's go:** exactly ONE fresh gate invocation at the SAME candidate `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` (re-read from the predeclaration's `candidate:` line, not memory), same four fixed commands, same flags, same output paths. The manifest gains a SECOND `kind:"gate"` row at this candidate: the FIRST row is the preserved mismatch record (never rewritten), the SECOND is the authorized re-run and is the row of judgment.


