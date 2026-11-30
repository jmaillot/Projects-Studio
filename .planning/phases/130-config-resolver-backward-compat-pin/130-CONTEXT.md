# Phase 130: Config Resolver & Backward-Compat Pin - Context

**Gathered:** 2026-11-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Derived, fail-closed auth-mode resolution at boot for the Entra OIDC token endpoint — mode is computed from env vars (pkce / secret / cert), never declared. Covers: mode derivation, ambiguity refusal (fail-closed), `*_FILE` credential variants, the byte-pin proof that secret-mode token POST bodies are unchanged, and the named-mode boot log line. PKCE generation/verification hardening and the assertion builder live in Phases 132 and 131 respectively — here PKCE only keeps working exactly as it does today in secret mode and as the pkce-mode default layer.

</domain>

<decisions>
## Implementation Decisions

### PKCE-Mode Activation (D-02 rework)
- **D-130-1:** `OIDC_ENABLED=true` + non-empty tenant + non-empty clientId activates SSO; the secret/cert presence only *selects* the mode. No explicit PKCE opt-in marker — secret-less is the derived default, not a special activation path. — **Reversibility:** costly — D-02 is a locked contract quoted in oidc.js header comments and 30-CONTEXT; flipping activation semantics back later would re-couple "enabled" to "secret present" across readConfig, docs and tests.
- **D-130-2:** Missing tenant or clientId (with OIDC_ENABLED=true) keeps today's behavior: readConfig returns null, SSO disabled, no boot error. D-02's "never half-enables" survives; only the secret requirement is dropped. Consistent with OIDC-06 (legacy configs never boot-refuse).
- **D-130-3:** No new warning for a missing credential at boot — the mode line itself (`oidc: mode=pkce`) is the signal (see D-130-9).

### Fail-Closed vs Legacy Boundary
- **D-130-4:** Trim-then-judge: an env var counts as "this credential is set" only if non-empty after trim. Empty string and whitespace-only are identical to unset. `OIDC_CLIENT_SECRET=""` alongside full cert config = cert mode, boots fine. Real secret+cert values together still refuse (OIDC-05).
- **D-130-5:** The resolver reads only the documented var set (`OIDC_CLIENT_SECRET[_FILE]`, `OIDC_CLIENT_CERT[_FILE]`, `OIDC_CLIENT_KEY[_FILE]` + existing OIDC_* vars). Unknown/stale OIDC_* vars (e.g. a stray `OIDC_CERT_PATH` from a compose template) are invisible — no warning, no tolerance logic needed.
- **D-130-6:** Ambiguous config → the process exits at boot (throw) with a named reason, e.g. `oidc: ambiguous config — OIDC_CLIENT_SECRET and OIDC_CLIENT_CERT both set; exactly one credential mode allowed`. Fail-closed literally: no server, no ambiguity possible.

### `*_FILE` Mechanics
- **D-130-7:** A set `*_FILE` path pointing to a missing or unreadable file → boot-refuse (process exit, named reason). The file was explicitly configured, so unreadable content is a config error, not a runtime condition — no lazy failure at first exchange (P5).
- **D-130-8:** File content is read as UTF-8 with leading/trailing whitespace trimmed (including the trailing newline Docker/K8s secrets append), then rejected if empty. Guarantees `*_FILE` parity with inline values (success criterion 3) despite secret-mount newlines.
- Inline + `_FILE` for the same credential is ambiguous → boot-refuse (already locked by OIDC-05, restated for the resolver).

### Byte-Pin Proof
- **D-130-10:** The byte-pin test pins the **full token POST body string** — params, ordering, encoding, and the real secret value — as a golden fixture, compared byte-for-byte after the resolver/dispatch changes. Not a parsed map; ordering and encoding drift must be caught.
- **D-130-11:** Sequencing is enforced by plan structure: the golden-body test is committed in Phase 130's first task, asserted green against the *unchanged* `exchangeCode`, and must keep passing unchanged after the resolver lands. No same-commit self-attestation.

### Boot Log
- **D-130-9:** One new `logInfo` in oidc.js at resolver completion: `oidc: mode=pkce|secret|cert` — never credential content. The existing server.js `sso: enabled via …` line (server.js:14686) stays untouched. The mode line appears **only when OIDC is enabled**; a disabled or incomplete config logs nothing beyond today's `sso: disabled`.

### Agent's Discretion
- Internal resolver code structure (pure function, error messages' exact wording beyond the named-reason requirement) is the planner/executor's call.
- Exact test file organization for the byte-pin fixture within the existing test layout.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Requirements
- `.planning/ROADMAP.md` §Phase 130 — goal, success criteria 1–5
- `.planning/REQUIREMENTS.md` — OIDC-01, OIDC-02, OIDC-04, OIDC-05, OIDC-06, OIDC-07 (this phase); OIDC-08/09/10/11 (deferred to 131/132 — do not implement here)
- `.planning/seeds/SEED-261130-oidc-token-auth-modes.md` — seed with the three-mode design decisions and owner rulings
- `.planning/research/SUMMARY.md` — HIGH-confidence milestone research; resolver-first refactor shape, owner decisions table
- `.planning/research/STACK.md` — stack constraints (zero deps invariant)

### Prior Locked Decisions
- `.planning/phases/` prior 30-CONTEXT — D-01 (confidential client, secret in POST body), D-02 (activation, partially reworked by D-130-1/2 here), D-10 (server ground truth). Phase 30 dirs are archived under `.planning/milestones/` — locate the 30-CONTEXT there before citing.
- `.planning/MILESTONES.md` — standing invariants (zero new npm dependencies, pinned by `test/dependencies.test.mjs`)

### Code Contracts
- `oidc.js` header comment block — current D-01/D-02/D-10 contracts and env-var documentation the resolver must update
- `server.js:14686` — existing `sso:` boot line (untouched per D-130-9)
- `server.js:6903` — the sole `exchangeCode` call site (callback path)
- `test/dependencies.test.mjs` — pins the zero-dependency invariant
- `.env.example` and `DEPLOY.md` — env-var documentation touchpoints the research flags as needing the new vars (docs content itself is Phase 133, but the resolver's var names must match what these files will document)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `oidc.js` `readConfig(env)` (line 50) — the single seam where mode derivation lands; already a pure env→config function, ideal for resolver refactor and direct unit testing.
- `oidc.js` fail-closed `{ ok:false, reason }` pattern — reuse for file-read results inside the resolver.
- `flag()` / `text()` helpers in oidc.js — the trim-then-judge rule (D-130-4) extends these.

### Established Patterns
- D-02 no-oracle fail-closed pattern: ambiguity refuses rather than silently picks — Phase 130's boot-exit refusal is its strictest expression.
- Boot-time `logInfo` affirmations (server.js `sso:` line precedent) — the mode line follows the same one-line, no-credential-content house style.
- AbortSignal.timeout(10_000) on outbound fetch (house rule) — byte-pin tests must not alter the token request envelope's transport behavior.

### Integration Points
- `server.js:378` `const OIDC = createOidc()` — resolver output surfaces here at boot; the throw-on-ambiguity must fire inside createOidc/readConfig so boot exits before the server accepts traffic.
- `server.js:6903` `OIDC.exchangeCode(code, verifier, redirectUri)` — the token POST body assembly the byte-pin fixture captures; only the credential portion changes per mode in Phase 131.

</code_context>

<specifics>
## Specific Ideas

- Error messages for ambiguity must name the conflicting vars explicitly (owner wants "clear named reason" — the variable names, not just "ambiguous config").
- `oidc: mode=…` wording is fixed: exact prefix `oidc:`, exact key `mode=`, values `pkce|secret|cert`.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 130-Config Resolver & Backward-Compat Pin*
*Context gathered: 2026-11-30*
