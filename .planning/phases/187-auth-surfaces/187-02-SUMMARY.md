---
phase: 187-auth-surfaces
plan: 02
subsystem: auth
tags: [bootstrap-stamp, operator-gate, oidc-identities, fail-closed, verified-email, test-fixture-parity, red-first]

# Dependency graph
requires:
  - phase: 187-01
    provides: two-stage login throttle on server.js (disjoint site: :6166 stampInstanceAdmin vs :8671 login handler)
provides:
  - Verification gate inside `stampInstanceAdmin` (server.js:6166): ADMIN_EMAIL promotion requires an `oidc_identities` row (A1: verified-at-link-time signal); refusals are fail-closed with named reasons and boot continues
  - Stamp by row id — the email-matching UPDATE is gone from the stamp path
  - Harness fixture-operator seed (`seedOperator` option, default on) in test/helpers/server.mjs — verified OIDC-linked operator fixture for 100+ suites
  - Red-first regression suite `test/bootstrap-stamp.test.mjs` (4 cases: password-only refusal, OIDC-linked stamp, no-match refusal + boot-continues, count-guard short-circuit)
affects: [187-03 (recovery codes), any future suite asserting boot operator state, pg-parity ports of the stamp]

# Actuals (#2632)
actuals:
  tokens: 4102      # chars/4 over the realized diff (231+/8- across 5 files = 16408 chars)
  tasks: 2
  commits: 4        # MEASURED: git rev-list --count 2111879a..97517a87

# Tech tracking
tech-stack:
  added: []         # zero-dep project — Node stdlib only
  patterns: [persisted-signal verification gate (oidc_identities row presence per A1), fixture-operator seed with count-guard parity, seedOperator opt-out for raw-gate suites]

key-files:
  created:
    - test/bootstrap-stamp.test.mjs
  modified:
    - server.js
    - test/helpers/server.mjs
    - test/creation-gate.test.mjs
    - test/domain-admission-sso.test.mjs

key-decisions:
  - "Gate keys on oidc_identities row presence (Assumption A1): rows are only inserted behind the SSO-03 verified gates (server.js ~8058/8061/8088), so presence means verified at link time — the best persisted approximation of D-03 without a new users.email_verified column"
  - "Fixture remedy over gate weakening (D-03 locked): the shared harness seeds the ADMIN_EMAIL account as a VERIFIED OIDC-linked operator after readiness, reproducing the pre-187 boot-stamp end state for 100+ suites; the raw gate contract is pinned separately via seedOperator:false"
  - "Seed mirrors the count-guard exactly: no-op when an operator exists, re-seeds a flag-less reboot — same observable behavior as the pre-fix boot stamp"

requirements-completed: [MED-06]

coverage:
  - id: SC3
    description: "Armed-boot promotion is fail-closed: password-only ADMIN_EMAIL match refused (no stamp, warning names unverified + D-114), no-match refused (warning names missing row + D-114), both without halting boot"
    requirement: MED-06
    verification:
      - kind: integration
        ref: "test/bootstrap-stamp.test.mjs#password-only ADMIN_EMAIL match is refused at boot; warning names the reason (MED-06a)"
        status: pass
      - kind: integration
        ref: "test/bootstrap-stamp.test.mjs#no users row matching ADMIN_EMAIL refuses and boot continues (MED-06c)"
        status: pass
    human_judgment: false
  - id: SC5
    description: "Named regression suite fails pre-fix: the refusal assertion produced `1 !== 0` against the unconditional stamp (red evidence in commit d7cb5dd2's run); OIDC-linked match stamps; count-guard short-circuit preserved"
    requirement: MED-06
    verification:
      - kind: integration
        ref: "test/bootstrap-stamp.test.mjs#ADMIN_EMAIL matching an OIDC-linked account is stamped (MED-06b)"
        status: pass
      - kind: integration
        ref: "test/bootstrap-stamp.test.mjs#a previously stamped operator short-circuits the whole gate"
        status: pass
      - kind: other
        ref: "RED evidence: node --test test/bootstrap-stamp.test.mjs pre-fix → 1 'not ok' (password-only refusal, flag 1 !== 0); post-fix → 4/4 pass"
        status: pass
    human_judgment: false

# Metrics
duration: 576min (wall; ~6h blocked on two stalled full-suite gates, active work ~1.5h)
completed: 2026-12-16
status: complete
plan_head_before: 2111879a98bfdfa085895830a125adf3015f6cd3
plan_head_after: 97517a87918354bc78307a69efe0192b9c2cfc14
---

# Phase 187 Plan 02: Armed-Boot Operator Verification Gate (MED-06) Summary

**`stampInstanceAdmin` now verifies before promoting: an ADMIN_EMAIL match is stamped only if it carries an `oidc_identities` row (the A1 verified-at-link-time signal), both refusal branches name their reason + the D-114 manual fallback, boot always continues, and the stamp writes by row id — pinned red-first by a 4-case regression suite that failed against the unconditional stamp**

## Performance

- **Duration:** 576 min wall (21:02 Dec 15 → 06:38 Dec 16 UTC; ~6 h consumed by two stalled full-suite runs, resolved below)
- **Started:** 2026-12-15T21:02:05Z
- **Completed:** 2026-12-16T06:38:28Z
- **Tasks:** 2 (plus 2 deviation commits)
- **Files modified:** 5 (1 created, 4 modified)

## Accomplishments
- Verification gate inside `stampInstanceAdmin` (server.js:6166), per D-03/D-04 and Assumption A1: row resolution keeps `collate nocase`; no row → refusal naming the missing-row reason; row without an `oidc_identities` match (password-only) → refusal naming the unverified reason; both cite the D-114 manual `is_instance_admin = 1` fallback and return without stamping — boot continues (D-04)
- Stamp UPDATE is now by `row.id`; the email-matching UPDATE is gone from the stamp path (prohibition verified: no `users.email_verified` column added, no mailer flow)
- Count-guard unchanged: a previously stamped operator still short-circuits the whole gate (pinned by test 4)
- Red-first discipline satisfied for MED-06: the refusal assertion failed pre-fix (`1 !== 0` against the unconditional stamp; red commit `d7cb5dd2` precedes the fix `30135c86`)
- Fixture parity without weakening the gate: `startServer` now seeds a verified OIDC-linked operator fixture (opt-out via `seedOperator: false`), so 100+ suites keep the operator fixture the pre-187 boot stamp used to provide

## Task Commits

Each task was committed atomically:

1. **Task 1: Red-first boot-refusal regression suite (tracer)** - `d7cb5dd2` (test) — 4-case suite; red shape exactly as planned (1 `not ok` = the password-only refusal; 3 green pre-fix)
2. **Task 2: Verification gate inside stampInstanceAdmin** - `30135c86` (fix) — gate + row-id stamp; suite 4/4 green
3. **Deviation fix: harness fixture-operator seed + re-pins** - `fd5eb185` (fix) — seedOperator in helpers/server.mjs, bootstrap-stamp opt-out, creation-gate stamp pin re-pinned to the D-03 contract; includes the dbPath ReferenceError fix
4. **Deviation fix: DP-4 anti-JIT oracle scoping** - `97517a87` (test) — oracle scoped to the refused email (seed inserts a fixture identity; a global count no longer proves the refusal wrote nothing)

**Plan metadata:** (docs commit follows this summary)

## Files Created/Modified
- `server.js` — `stampInstanceAdmin`: between the count-guard and the stamp, resolve the row by email (`collate nocase`), check `oidc_identities` for the user (A1 comment cites server.js ~8058/8061/8088), stamp by `row.id`; two refusal `logWarn`s name reason + D-114; fresh password-only installs now refuse — intended per D-03
- `test/bootstrap-stamp.test.mjs` (new) — 4 cases, one fresh server + explicit ADMIN_EMAIL per case (Pitfall 7), reboots reuse an explicit dataDir with `is_instance_admin = 0` resets to keep the count-guard active; `seedOperator: false` everywhere (raw gate); A1 caveat documented in the header
- `test/helpers/server.mjs — seedOperator` option (default true): after readiness, if no operator is flagged, insert a fixture `oidc_identities` row (verified signal per A1) for the effective ADMIN_EMAIL account and flag it — reproducing the pre-187 boot-stamp end state; pg-backend servers skipped (withDb is SQLite-only)
- `test/creation-gate.test.mjs` — the `stampInstanceAdmin still seeds...` pin re-pinned to the new contract (opt-out + refusal assertions + pointer to bootstrap-stamp for the full matrix)
- `test/domain-admission-sso.test.mjs` — DP-4 anti-JIT oracle scoped from a global `oidc_identities` count to identities for the refused email

## Decisions Made
- **Gate signal = `oidc_identities` row presence (A1, locked in CONTEXT).** No schema change; every insert site is behind a verified-email gate, so presence is the best persisted D-03 proxy. Caveat documented in code and test: the signal is "verified at link time" (linked accounts re-log in via identity lookup without rechecking the claim).
- **Fixtures, not the gate, absorb the D-03 consequence.** The gate is a locked security decision (D-03: password-only NEVER auto-stamped); the ~166-suite operator dependency is a fixture expectation. The seed reproduces the old end state with the gate untouched — verified by attribution (below).
- **Seed semantics mirror the old boot stamp exactly** (count-guard parity): suites that demote the admin and reboot get the re-seed the pre-fix boot would have performed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Harness seed referenced `dbPath` before definition — every seeded boot threw, orphaning servers**
- **Found during:** deviation bring-up (probe script: `ReferenceError: dbPath is not defined` at helpers/server.mjs)
- **Issue:** `dbPath` existed only as a property of startServer's return object; the seed block ran before the return. Every `startServer()` call with the default seed threw; the spawned server child was never stopped, and its stdout listeners kept the worker's event loop alive — the process never exited. This caused the uniform ~166 failures, the never-exit worker wedges ("Promise resolution is still pending" cascade), and the orphaned `server.js` processes behind both stalled full-suite gates.
- **Fix:** hoisted `const dbPath = path.join(dir, 'projects.db')` before the readiness loop and reused it in the return object.
- **Files modified:** test/helpers/server.mjs
- **Verification:** probe boot returns the keyed 404; attribution suites 20/20; creation-gate + bootstrap-stamp + server-boot 35/35; full suite green
- **Committed in:** fd5eb185

**2. [Rule 1 - Bug] The D-03 gate broke the shared operator fixture for ~100 suites (the "~166 failures" hypothesis — CONFIRMED)**
- **Found during:** full-suite gate after Task 2 (attempt 1)
- **Issue:** pre-187, every boot stamped the password-only ADMIN_EMAIL account, and dozens of suites rely on that operator fixture; the gate now refuses it → admin-gated reads 403 across unrelated suites. Attribution: same suites at base `2111879a` (in a read-only worktree with node_modules symlinked) = 20/20 green; at HEAD = failing. Introduced by `30135c86`, as the plan's fresh-install note anticipated.
- **Fix:** fixture-level remedy per the plan's deviation guidance — harness seed (decision above), NOT a gate weakening. Suites testing the raw gate opt out.
- **Files modified:** test/helpers/server.mjs, test/creation-gate.test.mjs
- **Verification:** operator-revoke + admission-policy 20/20 at HEAD; full suite 1 failure (deviation 3), then green after it
- **Committed in:** fd5eb185

**3. [Test-only] DP-4 anti-JIT oracle counted the whole `oidc_identities` table**
- **Found during:** full-suite gate (attempt 1: exactly 1 failure / 3766 tests)
- **Issue:** the seed's fixture identity makes a global count nonzero; the oracle's intent is "the refused flow minted no identity for the refused email".
- **Fix:** scoped the count to `join users ... where u.email = 'outsider@b.com'` with a comment; file 18/18 green.
- **Committed in:** 97517a87

### Environment / Gate Incidents (documented, not deviations in code)

- **Two stalled full-suite runs (Dec 15 21:12 → Dec 16 06:20).** Attempt 1 (post-Task 2, pre-fixture-fix) stalled with workers idle at 0% CPU and a frozen log; attempt 2 (post-seed, with the dbPath bug present) reproduced it. Diagnosis chain: killed the stalled trees → attributed failures to `30135c86` via the base worktree → probe isolated the `dbPath` ReferenceError → seed fix cured both the failures and the wedges (the wedge mechanism: a thrown seed left the spawned server child un-stopped; the harness's stdout listeners on that live child kept the worker's event loop alive forever). No pre-existing environmental hang remains: attempts 3 and 4 of `npm test` ran to completion (exit line printed), the last one fully green.
- **One invalid attribution pass:** the first base-worktree run failed with `ERR_MODULE_NOT_FOUND: '@office-kit/xlsx'` (worktree lacks node_modules); symlinked node_modules and re-ran — base green, validating the attribution.

## Issues Encountered
- None beyond the above. Final gate: `npm test` exit 0 — **3766 tests / 3732 pass / 0 fail / 34 skipped** (187-01 baseline: 3762/3728/0/34; +4 = the new suite).

## User Setup Required
None - no external service configuration required. Note for operators: fresh installs whose bootstrap account stays password-only will now see the refusal warning at boot and must set `is_instance_admin = 1` manually (D-114) or link the account via verified OIDC — intended per D-03.

## Next Phase Readiness
- `stampInstanceAdmin` surface stable for 187-03 (totp.js recovery codes — disjoint file)
- Harness note for future executors: `seedOperator: false` is the escape hatch for suites asserting the raw boot-stamp contract; do not assert globally-empty `oidc_identities`/operator tables in suites that use the default seed
- Milestone red-first discipline satisfied for MED-06: red evidence (d7cb5dd2 run: 1 `not ok`) precedes the fix (30135c86)

## Known Stubs

None - no stubs, placeholders, or skipped verifications in this plan's files.

---

*Phase: 187-auth-surfaces*
*Completed: 2026-12-16*

## Self-Check: PASSED

All created files exist on disk; all four commits (d7cb5dd2, 30135c86, fd5eb185, 97517a87) present in git history; commit count matches the ledger measurement (`git rev-list --count 2111879a..97517a87` = 4); no unexpected deletions (final tree diff vs base: 231+/8-, no deleted files); no untracked leftovers (the SUMMARY itself is committed by the docs commit that follows). Full suite exit 0 at HEAD: 3766 tests / 3732 pass / 0 fail / 34 skipped.
