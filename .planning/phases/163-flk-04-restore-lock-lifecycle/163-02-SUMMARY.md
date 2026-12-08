---
phase: 163-flk-04-restore-lock-lifecycle
plan: 02
subsystem: restore-lock-seam
tags: [flk-04, restore-lock, token-identity, cas, d-01, d-02, d-03, d-05, sc2]
requires:
  - "163-01 sealed diagnosis (Amendment 4: gate OPEN-under-structural-bars, depth-5 seal — verified sha256 match before first edit)"
  - "163-DIAGNOSIS sealed correction scope (server.js CAS trio + route funnels + sweep; NO export/restore.js bytes — that is 163-03)"
provides:
  - "Token-identity lock seam in server.js: claim/release/shim/sweep all speak the attempt's run-id token (D-01/D-02)"
  - "Identity-bearing refusal 409s at all six restore-route sites: { token, claimedAt } via restoreLockClaimIdentity() (D-03)"
  - "Dead-run-only boot sweep with release-first liveness (D-05) + { marked, released } shape preserved"
  - "New SC2 test cells: token tracer, same-user cross-release proof, four sweep cells (test/restore-overwrite.test.mjs)"
affects:
  - "163-03 (release lifecycle in export/restore.js — consumes the token-keyed releaseLock closures this plan lands)"
  - "163-04 (gate re-check)"
tech-stack:
  added: []
  patterns: ["attempt-token CAS claim/release (value change only, WHERE shapes byte-identical — D-89-31)", "release-first liveness read in the boot sweep (status snapshot before the 87 marking pass)", "DB pass-through identity payload on keyed refusals (evidence-only, gate reads restoreLockHeld() unchanged — Pitfall 6)"]
key-files:
  created: []
  modified:
    - server.js
    - test/restore-overwrite.test.mjs
    - test/restore-routes.test.mjs
    - test/pg-matrix.test.mjs
decisions:
  - "Claim/release parameters renamed token/claimant; stored VALUE is the attempt's run id (uid()); WHERE clauses byte-identical — no DDL near the lock (D-89-31)"
  - "Probe shim rides body.token (Pitfall 2) — shim test callers updated (Rule 3, files outside files_modified)"
  - "Sweep liveness read BEFORE the interrupted-marking pass (release-first): the only shape honoring D-05's binding 'never release a live run's claim'; tradeoff: a claim held over a running row is freed by the NEXT boot (documented deviation, WINDOWS #16)"
  - "Claim-CAS-loss 409 identity covered structurally (shared payload builder) — the race branch is not deterministically reachable in-process (WINDOWS #18)"
metrics:
  duration: "~11 min (2026-12-08T08:34Z → 08:45Z)"
  completed: "2026-12-08"
status: complete
actuals:
  tokens: 6728
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 7e0dfab180e5c5faedd9f60af5c48084548782fb
plan_head_after: 8a2f3387351ba6777855769e0303f165f19a6c49
estimate:
  tokens: 90000
  tasks: 3
---

# Phase 163 Plan 02: Token-Identity Lock Seam (D-01/D-02/D-03/D-05) Summary

**One-liner:** every restore attempt now claims and releases by its own run-id-backed token — same-user cross-release is structurally impossible, both refusal 409s expose `{ token, claimedAt }` from the same single-row read, and the boot sweep is dead-run-only with release-first liveness — all with the CAS WHERE shapes, guard chain, probe and export-side half byte-preserved (SC2).

## What shipped

- **CAS trio tokenized** (`server.js:6946-6952`): `claimRestoreLock(token)` / `releaseRestoreLock(claimant)` — the claimant is the attempt's run id. WHERE clauses byte-identical to the 89-02 CAS; only the stored value changed (no DDL, D-89-31). Grep gate: zero `releaseRestoreLock(user.id)` call sites survive.
- **Claim-after-token ordering at all three route funnels** (overwrite `:12335`, import_new `:12030`, DR `:12158`): `restoreRunId = uid()` generated FIRST, claim with it, start event carries the same id (Pitfall 1). A2 re-verified per funnel before editing: every refusal gate precedes the claim; `uid()` is `crypto.randomUUID()` (no DB dependency).
- **`releaseLock` closures** (`:12064/:12187/:12372`) close over the attempt token, matching the claim value exactly.
- **Probe shim token-seamed** (`:7217-7218`): `body.token` — no userId-keyed release path anywhere (Pitfall 2).
- **`restoreLockClaimIdentity()`** (`:6966`): `{ token, claimedAt }` from the same single-row read as the probe's `lockRow` action; undefined when no claim is held (payload purely additive). All six restore-route refusal 409s (holder gate + claim-loss branch × three funnels) expose it; the gates keep reading `restoreLockHeld()` (race-free, never claim-to-test — Pitfall 6); the export-side half (`:11402`) untouched per SC2.
- **Dead-run-only boot sweep** (`:4724`): release only where `claimed_by is not null and not exists (select 1 from restore_runs r where r.id = restore_lock.claimed_by and r.status = 'running')` — liveness read BEFORE the byte-unchanged 87 interrupted-marking pass; `{ marked, released }` return shape + boot log lines preserved.
- **Test cells** (`test/restore-overwrite.test.mjs`, +146 lines): the token tracer (claimed_by === res.data.runId observed mid-flight, release after done), the same-user cross-release cell (D-02/D-03), and four sweep cells via a `bootWithPlants` plant→boot→reader-assert helper.

## Verify results

| Gate | Result |
|---|---|
| Task 1 `node --test … test/restore-overwrite.test.mjs && ! grep 'releaseRestoreLock(user.id)' server.js` | ✅ PASS (47/47 with restore-routes; grep gate clean; re-run at the tracer feedback gate — ⚡ verified end-to-end) |
| Task 2 TDD RED → GREEN | ✅ RED confirmed (identity asserts failed pre-impl), GREEN 26/26 overwrite + 54/54 sibling restore suites |
| Task 3 TDD RED → GREEN | ✅ RED confirmed (live-run claim released by the blanket sweep — the exact D-05 violation), GREEN 4/4 sweep cells + 89/89 affected suites (11 PG-env-gated skips) |
| `:882` assert byte-untouched | ✅ PASS (diff shows zero deleted assert lines; the assert text is untouched) |
| Guard chain byte-identical | ✅ PASS (zero diff lines touching sameOrigin/requireUser/capability/throttle/confirm gates) |
| export/restore.js untouched | ✅ PASS (0 bytes — 163-03's sealed scope intact; `best-effort` catch still present there for 163-03 to remove) |

## Structural bars (Amendment 4) compliance

- **(i) Loud CAS loss per D-06:** 163-02's seam adds no new silent path — `releaseRestoreLock` still returns its boolean and 163-03 (next wave) makes loss loud in `export/restore.js` per its own sealed plan. The ignored-boolean anti-pattern is 163-03's named correction surface; zero 163-02 bytes touch it (bar iv).
- **(ii) Structural verification ONLY:** CAS-trio review done at diff level (WHERE shapes byte-identical; probe untouched; export-side half untouched) + behavioral cells on the observable paths. No "red no longer reproduces" claim anywhere.
- **(iii) Identity discipline:** `claimed_by` now stores the run-id token — the D-09 run-token binding between a held claim and its lifecycle is STRENGTHENED (the claim literally IS the run id); the 409 payload is DB pass-through (run-id format + integer), no user input echoed, behind the unchanged sameOrigin → requireUser → capability chain (T-163-04 mitigated).
- **(iv) Minimal scoped diff:** 4 files (2 planned + 2 forced caller-contract updates), +231/−40 lines, zero bytes in `export/restore.js`, no schema changes, no new endpoints beyond the payload extension of existing 409s.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Probe shim callers updated to the token field**
- **Found during:** Task 1(d)
- **Issue:** the shim's claim/release body field changed `userId` → `token` (Pitfall 2 mandate); its test callers (`test/restore-routes.test.mjs` ×8, `test/pg-matrix.test.mjs` ×4) still sent `userId`, which would claim/release with `''` and break the CAS cells
- **Fix:** callers send `token:` (values unchanged — the claimant is an opaque string); one test title reworded for honesty
- **Files:** test/restore-routes.test.mjs, test/pg-matrix.test.mjs (outside the plan's files_modified — forced by the in-scope seam change) · **Commit:** 92704472 · recorded WINDOWS #17

### Plan-spec deviations (documented, not silent)

**2. [Rule 1/2 - Behavioral correctness] Task 3 cell A sub-clause "marked=0 for that row"**
- **Found during:** Task 3 RED-phase design
- **Issue:** the behavior cell demands a claim joined to a `status='running'` row be untouched AND unmarked. Exhaustive analysis: any sweep shape satisfying that sub-clause (skipping the mark for claimed rows) permanently wedges single-instance crash leftovers (claim + running row left held forever — the exact scenario the 89-02 sweep exists to heal); the plan's own action text and RESEARCH sketch say "keep the marked-interrupted UPDATE"
- **Resolution:** implemented release-first liveness (the plan's BINDING constraint — CONTEXT D-05/Discretion: "never releases a live run's claim" — is only honored when liveness is read pre-mark); the joined running row IS honestly marked interrupted (marked=1) and its claim is freed by the NEXT boot. The plan's `<done>` criterion ("live-run and no-row cases behave per the behavior block") is met: live-run → claim untouched ✅, no-row → released ✅. Tradeoff documented here + WINDOWS #16; owner may amend the cell sub-clause or accept the two-boot recovery
- **Files:** server.js:4724, test cells · **Commit:** 8a2f3387

**3. [Structural coverage] Claim-CAS-loss 409 identity covered structurally**
- **Issue:** the behavior block asks for a behavioral test of the claim-loss 409; that branch fires only when the lock becomes claimed between the `restoreLockHeld()` probe and the claim CAS — a race interleaving unreachable deterministically in-process without new test hooks (out of scope per bar iv)
- **Resolution:** both branches share the same `restoreLockClaimIdentity()` payload builder (byte-same fields); the holder branch is behaviorally proven; the loss branch is covered by the shared-code structural review Amendment 4 bar (ii) explicitly permits. WINDOWS #18
- **Commit:** 628ca2e7

**4. [Wording] "drive a second attempt by the same user to completion"**
- **Issue:** with attempt 1's claim held, attempt 2 cannot complete — it is refused at the holder gate; the plan's own cited template (:1062-1075) is the refused shape
- **Resolution:** the cell drives attempt 2 through its full lifecycle (a keyed, audited refusal) and asserts attempt 1's token still held — the maximal D-02 proof available behaviorally; the same user's SECOND real attempt claiming/releasing its own token is covered by the existing route cells running green on token-keyed closures
- **Commit:** 628ca2e7

## Auth gates

None.

## Known Stubs

None — every path is wired; no placeholder values, no unwired data sources.

## Threat surface scan

No surface beyond the plan's threat model. T-163-04 (identity payload) mitigated as planned: DB pass-through only, behind the unchanged guard chain. T-163-05 (sweep live-claim clobber) mitigated: dead-run join + behavioral red→green cell. T-163-06 (shim second release path) mitigated: token seam + grep gate. Zero packages installed (T-163-SC N/A).

## Self-Check: PASSED

- All 3 task commits present: `92704472`, `628ca2e7`, `8a2f3387` (verified via git log).
- Commits measured from the persisted ledger: 3 (`7e0dfab1..8a2f3387`); plan_head_before/after recorded in frontmatter.
- Product bytes on the verified paths clean at commit time (`git status --porcelain` clean for the 4 modified files between commits).
- All success_criteria boxes verified: token funnels ×3, tokenized CAS+shim with zero DDL, six identity 409s with foreign-claim behavior unchanged, same-user cross-release cell green, dead-run sweep cells green, `:882` + guard chain byte-untouched.
- STATE.md and ROADMAP.md NOT modified by this executor (orchestrator-owned; the pre-existing `M .planning/STATE.md` was never staged).
