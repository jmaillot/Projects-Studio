# Phase 132: Flow State Integrity & Mock-IdP E2E - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

PKCE is a constant layer in every auth mode (pkce/secret/cert) and the login flow state machine survives all three modes without regression — proven end-to-end against the mock IdP. Deliverables: fresh-S256-verifier-per-attempt proof per mode, consume-once flow invariants (replay, TTL expiry, restart mid-login), the per-mode e2e matrix rows with S256-literal and aud byte assertions, an IdP-side code-reuse rejection knob, and the documented single-process limitation (checklist note + boot log line). No DDL, no persistent flow store (owner ruling), no new capabilities.

</domain>

<decisions>
## Implementation Decisions

### Consume-once scope
- **D-132-1:** The consume-once invariant is enforced by Map deletion ONLY — the OIDC_FLOWS entry is deleted at first callback (existing T-30-01 delete-on-use); oidc.js stays stateless with NO per-verifier ledger in exchangeCode. Replay protection = deleted entry + IdP one-time code. — **Reversibility:** reversible — local mechanism, no contract change
- **D-132-2:** The matrix carries a replayed-callback e2e row: replay the exact callback request (same code/state + flow cookie) and assert the second attempt lands on the generic `sso=error` redirect with NO new token POST to the IdP.
- **D-132-3:** The mock IdP gains a code-reuse rejection knob mirroring Phase 131's seen-jti Set (tokenConfig knob; second token POST with the same code+verifier pair → 400), so consume-once is also asserted from the IdP's byte-level view per mode. Only one user-selected e2e row (replayed callback); no dedicated aborted-login or map-size rows — the agent has discretion on whether a lightweight secondary assertion adds value.

### Restart handling / single-process limitation
- **D-132-4:** The single-process limitation is documented in BOTH: (a) the Entra setup checklist (Phase 133 delivers those docs — the note lands in this phase's doc source so 133 can format it) covering multi-instance deployments needing sticky sessions or shared state; and (b) a boot log line in the `oidc:` family noting flow state is in-memory/single-process. Boot log must carry no credential content (D-130-9 discipline).
- **D-132-5:** SC3 is proven by a TRUE process-restart e2e row: boot server → start login (flow entry created) → kill/restart the process mid-flow → hit callback with the old flow cookie → assert clean `sso=error`, no crash, no orphan state. No simulated map-clear substitute.

### Mode-matrix shape
- **D-132-6:** The per-mode PKCE matrix extends the EXISTING e2e gating matrix in `test/oidc-sso.test.mjs` (where 131-03's cert rows landed) — one fresh-verifier row per mode (pkce/secret/cert), reusing the harness, IdP knobs and assertion helpers. No dedicated matrix suite.
- **D-132-7:** Assertion depth per mode row is FULL: verifier is exactly 64-char base64url (`^[A-Za-z0-9_-]{64}$`), challenge recomputed server-side by the mock IdP equals the sent `code_challenge`, `code_challenge_method=S256` literal in the POST body, and `aud` byte-equals the derived token endpoint. Freshness also proven (two logins in the same mode → different verifiers).

### Flow-cookie & replay edges
- **D-132-8:** The flow-cookie invariant is: cleared on EVERY callback exit (both errorRedirect and success path already reset it) — locked as the invariant and proven by the replayed-callback row. Already-true fresh-flowKey-per-start is not given a dedicated row.
- **D-132-9:** One additional failure-branch row: TTL expiry mid-flow — an entry older than the TTL is rejected at callback even though still in the map (proves the expiry arm, not just the deletion arm). Tampered-state row not selected; the state-hash arm is already covered.
- **D-132-10:** TTL ageing uses a test-injectable clock seam in server.js for the OIDC_FLOWS TTL (mirroring the nowFn options-bag seam Phase 131 added to oidc.js) — a tiny production change; no env-var override, no test-side map surgery.

### the agent's Discretion
- Whether the freshness proof (two logins → different verifiers) is one helper shared by all three mode rows or asserted inline per row.
- Exact knob naming for the IdP code-reuse Set (follow the D-131-28/29 naming style).
- Where the boot log line sits in the existing `oidc:` log family.
- The restart row's process-spawn mechanics (child_process spawn vs existing harness pattern).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Flow-state implementation (the code under test)
- `server.js` § OIDC flow constants (lines ~356-374) — OIDC_FLOW_COOKIE, OIDC_FLOW_TTL_MS, OIDC_FLOWS Map, timingSafeHex
- `server.js` § /api/auth/oidc/start handler (lines ~6860-6882) — flow entry creation, TTL pruning, cookie append
- `server.js` § /api/auth/oidc/callback handler (lines ~6885-6980+) — errorRedirect funnel, delete-on-use, state-hash compare, exchangeCode call
- `oidc.js` § pkcePair (lines ~251-257) — S256 pair generation (Phase 130 pattern)
- `oidc.js` § exchangeCode (frozen in 130, cert dispatch added in 131) — token POST param assembly

### Test infrastructure (reuse, do not rebuild)
- `test/helpers/oidc-idp.mjs` — mock IdP: tokenConfig knob pattern (99-104), tokenBodies capture (88-92), 131's assertion verify + seen-jtis replay Set (the code-reuse knob mirrors this)
- `test/oidc-sso.test.mjs` — e2e gating matrix (mode rows incl. 131's cert rows) — D-132-6 extends THIS file
- `test/oidc-byte-pin.test.mjs` — wire-capture / segment-pin discipline (130 goldens + 131 CERT_GOLDEN)

### Phase 131 context (prior decisions that bind)
- `.planning/phases/131-assertion-builder-mode-dispatch/131-CONTEXT.md` — D-131-28/29 (IdP knobs, replay Set), D-131-30 (no log content), nowFn/jti seam decisions, segment-pin golden discipline

### Requirements
- `.planning/REQUIREMENTS.md` — OIDC-08 (PKCE in all three modes, RFC 9700/OAuth 2.1 mandate), OIDC-11 (consume-once, fresh verifier, restart mid-login, multi-instance limitation documented, no DDL)
- RFC 9700 (OAuth 2.0 Security Best Current Practice) and OAuth 2.1 PKCE mandate — referenced by OIDC-08 wording; no local copy

No external specs — requirements fully captured in decisions above plus the code refs.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `OIDC_FLOWS` Map + delete-on-use + TTL pruning (server.js) — the invariant this phase PROVES is mostly already implemented; tests are the deliverable
- `pkcePair()` (oidc.js) — S256 pair generation, established in Phase 130
- Mock IdP `tokenConfig` knob pattern + `tokenBodies` wire capture — extends for code-reuse rejection (D-132-3)
- Phase 131's nowFn/jti options-bag seam — the template for D-132-10's injectable clock in server.js
- Gating matrix harness in test/oidc-sso.test.mjs — hosts the new mode rows

### Established Patterns
- Byte-pin / segment-pin discipline for wire assertions (PSS salt randomness made full-literal pins impossible — use segment pins where needed)
- Generic `sso=error` failure surface (no-oracle) — every new failure row must land on it
- Boot-frozen config, no per-request process.env reads (D-130-9)
- In-memory flow state per owner ruling — no DDL, no persistent store

### Integration Points
- `/api/auth/oidc/start` + `/api/auth/oidc/callback` handlers (server.js)
- `exchangeCode` cert/pkce/secret dispatch branches (oidc.js)
- Phase 133's Entra setup checklists (docs destination for D-132-4's limitation note)

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 132-Flow State Integrity & Mock-IdP E2E*
*Context gathered: 2026-11-30*
