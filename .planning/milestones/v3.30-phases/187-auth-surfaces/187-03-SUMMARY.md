---
phase: 187-auth-surfaces
plan: 03
subsystem: auth
tags: [recovery-codes, salted-scrypt, format-tagged-storage, legacy-tolerance, race-safe-burn, red-first, low-04]

# Dependency graph
requires:
  - phase: 187-01
    provides: login throttle changes confined to the :8671 handler (disjoint from the recovery burn site)
  - phase: 187-02
    provides: stampInstanceAdmin gate at :6166 + harness fixture-operator seed (disjoint from recovery surfaces; burn tests unaffected)
provides:
  - `hashRecoveryCode` / `verifyRecoveryCode` in totp.js — `scrypt$16384$8$1$<b64salt>$<b64key>` per-code salt (D-05), format-tagged legacy sha256 tolerance (D-06)
  - Race-safe id-based conditional burn (Pitfall 1) — fetch-unused → JS verify → `UPDATE ... WHERE id = ? AND used_at IS NULL`
  - All three rotation sites write salted rows; no boot invalidation sweep exists
  - Red-first unit suite `test/recovery-hash.test.mjs` (6 cases) + D-06 legacy-burn e2e in tfa-login
affects: [future recovery-code consumers (verify contract unchanged), pg-parity port of the burn, any suite asserting code_hash shape]

# Actuals (#2632)
actuals:
  tokens: 5779      # chars/4 over the realized diff (23116 chars, 212+/37- across 8 files)
  tasks: 3
  commits: 3        # MEASURED: git rev-list --count a388574e..d8e99b98

# Tech tracking
tech-stack:
  added: []         # zero-dep project — Node stdlib crypto only
  patterns: [format-tagged hash family reuse (scrypt$N$r$p$salt$key), verify-time legacy discrimination (no migration sweep), fetch-verify-conditional-update burn]

key-files:
  created:
    - test/recovery-hash.test.mjs
  modified:
    - totp.js
    - server.js
    - test/tfa-login.test.mjs
    - test/tfa-recovery-regen.test.mjs
    - test/tfa-enrollment.test.mjs
    - test/bootstrap-stamp.test.mjs      # prettier only
    - test/domain-admission-sso.test.mjs # prettier only

key-decisions:
  - "Recovery scrypt params = password params (N=16384/r=8/p=1, dkLen 32) per the CONTEXT discretion grant — one family, one parser shape; verify honors STORED params + maxmem so future re-tuning never orphans rows (Pitfall 5)"
  - "D-06 're-salt at next successful burn' is satisfied by construction: the only legacy-row touchpoint IS the consuming burn (RESEARCH A2) — verified-then-consumed in the same UPDATE; no sweep (documented in the burn-site comment)"
  - "Post-salt test assertions verify plaintext codes against stored rows (verifyRecoveryCode) instead of re-deriving deterministic hashes — per-code salt makes hash re-derivation impossible by design"

requirements-completed: [LOW-04, SEC-08]

coverage:
  - id: SC4
    description: "Recovery codes verify against salted storage; legacy unsalted hashes remain verifiable until naturally consumed (D-06)"
    requirement: LOW-04
    verification:
      - kind: unit
        ref: "test/recovery-hash.test.mjs#D-05: verifyRecoveryCode accepts the matching salted row and rejects a different code"
        status: pass
      - kind: unit
        ref: "test/recovery-hash.test.mjs#D-06: a legacy unsalted sha256 row still verifies (timing-safe compare with a length guard)"
        status: pass
      - kind: integration
        ref: "test/tfa-login.test.mjs#D-06: a legacy sha256-seeded recovery row burns successfully via tfa/login"
        status: pass
    human_judgment: false
  - id: SC5
    description: "Named regression tests fail pre-fix (red), pass post-fix"
    requirement: LOW-04
    verification:
      - kind: other
        ref: "RED evidence: node --test test/recovery-hash.test.mjs pre-fix → 1 'not ok' (hashRecoveryCode export absent); scratch-run proved the scrypt$-tag and salt-uniqueness assertions both fail against bare sha256 recoveryHash; red commit 6c7ed62a precedes fix 3803a050"
        status: pass
      - kind: unit
        ref: "test/recovery-hash.test.mjs#D-05: two hashes of the same code use different salts AND different keys"
        status: pass
    human_judgment: false
  - id: SC-burn-race
    description: "Burning the same code twice fails the second time; lost race still detected via changes !== 1 (must_have truth 3)"
    requirement: LOW-04
    verification:
      - kind: integration
        ref: "test/tfa-login.test.mjs#D-72: a recovery code authenticates exactly once and reports the remaining count (reuse → 400 invalidTfaCode, no second session)"
        status: pass
    human_judgment: false

# Metrics
duration: 24min (wall; full-suite gate ran clean in ~15 min, no wedge)
completed: 2026-12-16
status: complete
plan_head_before: a388574e181450fa4290a35f098355b75ef266a9
plan_head_after: d8e99b985b9b119c0adc325cfb82edbdbbd97d9d
---

# Phase 187 Plan 03: Salted Recovery-Code Storage (LOW-04) Summary

**Recovery codes now store per-code-salted scrypt in the `scrypt$N$r$p$salt$key` password format family (D-05), legacy unsalted sha256 rows verify at verify time until their consuming burn (D-06, no boot sweep), and the burn is race-safe by row-id conditional UPDATE under per-code salts (Pitfall 1) — pinned red-first by a 6-case unit suite plus a legacy-burn e2e test**

## Performance

- **Duration:** 24 min wall (06:40 → 07:04 UTC)
- **Started:** 2026-12-16T06:40:45Z
- **Completed:** 2026-12-16T07:04:01Z
- **Tasks:** 3 (Task 3 = gate only, no code)
- **Files modified:** 7 (1 created, 6 modified; 2 of them prettier-only)

## Accomplishments
- `hashRecoveryCode` (per-code 16-byte `randomBytes` salt, scrypt 16384/8/1 dkLen 32, tagged `scrypt$16384$8$1$…`) and `verifyRecoveryCode` (stored-params parse + `maxmem` 128MB + `timingSafeEqual`; legacy bare-sha256 path with length guard) live in totp.js — D-09 intact: hash-only, no decrypt path, no MASTER_KEY use (grep hits are comment-only contract notes)
- All three rotation insert sites (enroll :9300, regen :9417, first-enable :9551) swap `recoveryHash` → `hashRecoveryCode`, keeping the ONE normalization (Pitfall 6); `recoveryHash` import removed from server.js
- Burn reworked per Pitfall 1: `select id, code_hash … used_at is null` → `verifyRecoveryCode` in JS → conditional `UPDATE … WHERE id = ? AND used_at IS NULL`; `changes !== 1` preserves the exact lost-race `'code'` signal the hash-matching UPDATE had (must-have truth 3 — D-72 double-burn test stays green)
- No boot migration/invalidation sweep exists (prohibition verified); D-06's re-salt-at-burn documented as satisfied-by-construction at the burn site (A2)
- Red-first discipline satisfied: red commit `6c7ed62a` (suite fails pre-fix) precedes fix `3803a050`

## Task Commits

Each task was committed atomically:

1. **Task 1 (tracer, TDD): red-first suite** - `6c7ed62a` (test) — 6-case recovery-hash suite; RED pre-fix (1 `not ok` + scratch-proved tag/salt-uniqueness assertions fail against bare sha256)
2. **Task 1 (tracer, TDD): green implementation** - `3803a050` (feat) — hashRecoveryCode/verifyRecoveryCode in totp.js; suite 6/6; includes prettier cleanup of 3 wave-1/2 test files (see Deviations 1)
3. **Task 2: rotation swaps + id-based burn + legacy e2e** - `d8e99b98` (feat) — 3 insert sites, Pitfall-1 burn, D-06 legacy-burn e2e test, salted-aware test assertions; 4 suites 33/33, remaining tfa-* 36/36
4. **Task 3: phase gate** — verification only, no commit (see SEC-08 gate below)

**Plan metadata:** (docs commit follows this summary)

## Files Created/Modified
- `totp.js` — new exports + header D-51 note updated to the tagged-storage reality; legacy `recoveryHash` kept for D-06 verification and test fixtures
- `server.js` — import swap, 3 rotation comments/inserts updated, burn reworked with the Pitfall-1/A2 rationale inline
- `test/recovery-hash.test.mjs` (new) — 6 cases: tagged format + salt sizes, per-call salt/key uniqueness, salted verify true/false, legacy sha256 verify + malformed-digest no-throw guards (Pitfall 4), stored-params + maxmem honor (Pitfall 5), normalized-surface-only verify (Pitfall 6)
- `test/tfa-login.test.mjs` — new `D-06` e2e: legacy sha256-seeded row (only unused row) burns through the real `/api/auth/tfa/login`, `recoveryRemaining` 0, then ineligible; pinned to server B (A's 5-signup IP budget is exactly consumed)
- `test/tfa-recovery-regen.test.mjs` — REGEN-01 membership assertion now verifies plaintext codes against stored salted rows
- `test/tfa-enrollment.test.mjs` — `code_hash` shape pin moved from bare-sha256-hex to the tagged scrypt$ contract (field sizes asserted); legacy burned-row fixture unchanged (D-06 exemption)

## Decisions Made
- **Password-identical scrypt params for codes** (discretion grant): N=16384/r=8/p=1/dkLen 32 — keeps one mental model and one parser shape; verify reads stored params so re-tuning is forward-compatible
- **A2 by construction:** the only legacy-row touchpoint is the consuming burn, so "re-salt at next successful burn" needs no code — the comment at the burn site records this
- **Test assertions verify, not re-derive:** post-salt membership checks use `verifyRecoveryCode(plaintext, stored)`; deterministic-hash matching is impossible under per-code salts

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] format:check failed on 4 test files — 3 pre-existing from waves 1-2**
- **Found during:** Task 1 green check
- **Issue:** `npm run format:check` failed on `test/bootstrap-stamp.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/tfa-login.test.mjs` (wave-1/2 commits pre-dated any prettier pass) plus the new recovery-hash suite. The Task 3 phase gate chains `format:check`, so this blocks the gate.
- **Fix:** `prettier --write` on all four; diff reviewed — whitespace/line-wrap only, no logic changes. The wave-file cleanup rides the Task 1 commit.
- **Files modified:** the three wave test files
- **Committed in:** 3803a050

**2. [Rule 2 - Missing test] Legacy-row burn had no end-to-end coverage**
- **Found during:** Task 2
- **Issue:** the plan's Task 2 behavior list requires "a legacy sha256-seeded row burns successfully (legacy-hash-verification end-to-end)", but no existing suite burns a live legacy row (the tfa-enrollment fixture row is pre-burned). Only unit-level legacy verify existed.
- **Fix:** new tfa-login case seeds a single legacy-format unused row via DB and burns it through the real login second step. First draft consumed one of server A's 5-signup IP budget slots (starving the later `matrix` signup → 429) — moved to server B with a comment.
- **Files modified:** test/tfa-login.test.mjs
- **Committed in:** d8e99b98

**3. [Planned-adjacent] Two suites pinned the bare-sha256 contract**
- **Found during:** Task 2 verify (tfa-recovery-regen 31/32)
- **Issue:** REGEN-01 re-derived deterministic hashes to check row membership (impossible under per-code salt); tfa-enrollment asserted `/^[0-9a-f]{64}$/` on new rows.
- **Fix:** membership via `verifyRecoveryCode`; shape pin moved to the tagged contract — both are the plan's "update assertions that inspect code_hash shape" clause applied one suite further than named.
- **Files modified:** test/tfa-recovery-regen.test.mjs, test/tfa-enrollment.test.mjs
- **Committed in:** d8e99b98

### Environment / Gate Incidents (documented, not deviations)
- None. The wave-2 pending-promise wedge did NOT recur: the full-suite gate ran once in the background and completed cleanly (GATE_EXIT=0, ~15 min).

## Phase Gate (SEC-08)

`npm test` → **exit 0 — 3773 tests / 3739 pass / 0 fail / 34 skipped** (`/tmp/opencode/p187-full-suite.log`; 187-02 baseline 3766, +7 = the 6-case recovery-hash suite + the legacy-burn e2e). `npm run format:check` → exit 0. All three fixes (throttle :8671, stamp :6166, recovery salt) land together without regression — SEC-08 closed.

## Issues Encountered
- None beyond the deviations above.

## User Setup Required
None - no external service configuration required. Operator note: recovery codes already in the wild keep working (D-06); newly issued codes are salted at every rotation path, so stored rows migrate to scrypt$ as users cycle codes — no action needed.

## Next Phase Readiness
- Phase 187 surfaces complete: throttle (187-01), stamp gate (187-02), salted recovery storage (187-03) — all committed, gate green
- `verifyRecoveryCode` is the single verify entry point for any future recovery-code consumer; format tag makes storage self-describing

## Known Stubs

None - no stubs, placeholders, or skipped verifications in this plan's files.

---

*Phase: 187-auth-surfaces*
*Completed: 2026-12-16*

## Self-Check: PASSED

All created files exist on disk (`test/recovery-hash.test.mjs`, modified `totp.js`/`server.js`); all three commits (6c7ed62a, 3803a050, d8e99b98) present in git history; commit count matches the ledger measurement (`git rev-list --count a388574e..d8e99b98` = 3); prohibition greps verified (0 `recoveryHash(normalizeRecoveryCode` in server.js; no boot sweep — the only `delete from recovery_codes` sites are the pre-existing rotation deletes, unchanged); no unexpected deletions in any commit; the SUMMARY itself is committed by the docs commit that follows. Phase gate at HEAD: `npm test` exit 0 — 3773 tests / 3739 pass / 0 fail / 34 skipped; `format:check` exit 0.
