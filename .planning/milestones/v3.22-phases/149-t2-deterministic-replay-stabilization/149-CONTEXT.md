# Phase 149: T2 Deterministic Replay Stabilization - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Kill the tfa-multi-factor T2 flake by rewriting the replay proof to be deterministic: the exact TOTP code accepted by a first login is replayed while provably still within its 30s step, so the per-factor last_step guard rejection is proven — never expiry-green, never a fresh-code false pass. Test-only change; zero production diff.

</domain>

<decisions>
## Implementation Decisions

### Determinism mechanism
- **D-01:** Timestamp capture, no clock seam — T2 captures the exact unix timestamp used to compute the accepted code and asserts the replay is still within that step at rejection time. Determinism comes from the code being fixed, not from freezing time; "no production clock override" satisfied trivially (no server-code touch). — **Reversibility:** reversible
- **D-02:** Step-identity assertion — the captured timestamp's step (floor(t/30)) is asserted to match the guard hit: the code must be refused BY the last_step guard (replay), not by expiry or recomputation. The residual mid-test boundary-crossing edge is neutralized by asserting step identity rather than by waiting/aiming mid-window (no timing assumption left implicit, no wait logic). — **Reversibility:** reversible

### Test structure
- **D-03:** T2 becomes self-contained — it performs its own T1-style login (guard-zeroed baseline), captures the accepted code + timestamp, then replays that exact code through a fresh challenge. No dependency on T1's execution; T1 stays untouched. — **Reversibility:** reversible
- **D-04:** Companion contrast case T2b in the same file: a code computed at a DIFFERENT step (N±1 via timestamp arithmetic) after a successful step-N login is genuinely fresh and must authenticate — proving the guard rejects consumed steps specifically, not codes generally (fulfills the roadmap's adjacent-step contrast criterion). — **Reversibility:** reversible
- **D-05:** Guard-zeroing test seam stays (raw `last_step = 0` DB update, named in a comment as test-only) — isolates the variable under test so the only guard hit is the replay itself. Production always runs with a real last_step. — **Reversibility:** reversible
- **D-06:** Surgical scope — only T2 is rewritten and T2b added; all other `totpAt(Date.now()/1000)` call sites in the file (T1, T9..T13, M-cases) stay as-is. No file-wide normalization (out-of-scope churn per the no-opportunistic-repair rule). — **Reversibility:** reversible
- **D-07:** Cross-file scope is strictly T2/T2b in `test/tfa-multi-factor.test.mjs`. The replay-reset helper in `test/tfa-security-email.test.mjs` ("same pattern" comment) is a deliberate reset mechanism, not a flake — out of scope; CONTEXT records the distinction so planning does not drift. — **Reversibility:** reversible

### Proof protocol
- **D-08:** The v3.21 D-09 pattern closes FLK-01: named-selector runs (T2 + T2b) 20/20 isolated at retries=0 PLUS a representative joint run of the tfa test family at concurrency 2. No retry masking, no assertion weakening. — **Reversibility:** reversible

### the agent's Discretion
- Exact assertion wording, whether T2b is N+1 or N-1 (whichever the verifier's window tolerance supports deterministically), helper extraction shape (guard-zero reuse inline vs shared helper within the file), test names.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 149 section (goal + 3 success criteria, incl. the adjacent-step contrast and the no-production-clock-override rule)
- `.planning/REQUIREMENTS.md` — FLK-01 definition + milestone root-cause-not-mask protocol

### Research (v3.22)
- `.planning/research/SUMMARY.md` — T2 replay acceptance details
- `.planning/research/FEATURES.md` + `.planning/research/PITFALLS.md` — "replay the exact consumed code while still valid"; clock-control-must-reach-the-verifier nuance; TOTP boundary hypothesis confidence note

### Code surfaces (primary)
- `test/tfa-multi-factor.test.mjs` — T1 (line ~92, guard-zero baseline + loginTfa), T2 (line ~101, the recomputing replay to rewrite), guard-zero helper (line ~42)
- `test/totp.fixture.test.mjs` — `totpAt` fixture (timestamp arithmetic source of truth)
- `server.js` `verifyTotpAgainstFactors` — the guard being proven (read-only: no production change allowed)
- `test/tfa-security-email.test.mjs:85` — the out-of-scope "same pattern" comment (D-07)

### Prior decisions inherited
- v3.21 D-09 proof protocol (×20 named outcomes + joint run) — `.planning/MILESTONES.md` v3.21 entry

</canonical_refs>

<code_context>
## Codebase Notes

- The flake mechanism is identified: T2 recomputes `totpAt(secret, Date.now()/1000)` instead of replaying T1's code — a 30s-boundary crossing between the two calls yields a fresh valid code the guard cannot reject.
- `loginTfa(base, email, password, code)` drives the two-step login; T2's replay goes through the same helper with the captured code.
- The guard is per-factor `last_step` on `totp_factors`; zeroing is a direct DB update via `withDb(server.dbPath, ...)`.
- node:test with `--test-concurrency=2` at suite level — self-contained T2 matters because case order is not guaranteed.
- tfa family files: tfa-login, tfa-disable, tfa-enrollment, tfa-recovery-regen, tfa-security-email, tfa-state-fix, totp-encryption, totp-rewrap, totp.fixture — the joint run draws from these.

</code_context>

<deferred>
## Noted for Later

- File-wide `totpAt` timestamp normalization across the tfa suite — possible future hygiene phase if another case ever flakes (rejected for this phase as churn).
- `tfa-security-email` replay-reset hardening — revisit only if that family ever flakes.

</deferred>
