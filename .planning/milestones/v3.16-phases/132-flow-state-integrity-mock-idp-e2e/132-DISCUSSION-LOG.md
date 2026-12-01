# Phase 132: Flow State Integrity & Mock-IdP E2E - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 132-Flow State Integrity & Mock-IdP E2E
**Areas discussed:** Consume-once scope, Restart handling docs, Mode-matrix shape, Flow-cookie & replay edges

---

## Consume-once scope

| Option | Description | Selected |
|--------|-------------|----------|
| Map deletion only | OIDC_FLOWS entry deleted at first callback; oidc.js stays stateless; replay protection = deleted entry + IdP one-time code | ✓ |
| Verifier ledger in oidc.js | Internal Set keyed by verifier hash; defense-in-depth but adds state to frozen exchangeCode | |
| IdP-side rejection only | Mock IdP byte-level rejection; no server-side ledger | |

**User's choice:** Map deletion only
**Notes:** Follow-up — which e2e rows: selected "Replayed-callback row" (replay exact callback, assert sso=error, no new token POST); declined aborted-login and map-size rows. Follow-up — IdP code-reuse knob: selected "Yes, IdP knob too" (mirrors 131's seen-jti Set).

---

## Restart handling docs

| Option | Description | Selected |
|--------|-------------|----------|
| Setup checklist note | Document limitation in the Entra setup checklist (Phase 133 delivers docs) | |
| Checklist + boot log line | Both checklist note AND boot log line in the oidc: family | ✓ |
| Code comment only | Developers-first documentation | |

**User's choice:** Checklist + boot log line
**Notes:** Follow-up — SC3 test shape: selected "Restart e2e row" (true process kill/restart, not simulated map-clear).

---

## Mode-matrix shape

| Option | Description | Selected |
|--------|-------------|----------|
| Extend gating matrix | One fresh-verifier row per mode in test/oidc-sso.test.mjs, reusing harness + knobs | ✓ |
| Dedicated matrix suite | New test/oidc-mode-matrix.test.mjs | |
| Byte-pin per mode + thin e2e | Wire-captured verifier literals per mode | |

**User's choice:** Extend gating matrix
**Notes:** Follow-up — assertion depth: selected "Full S256+aud byte assertions" (64-char verifier regex, recomputed challenge, code_challenge_method=S256 literal, aud byte-equals token endpoint, freshness across logins).

---

## Flow-cookie & replay edges

| Option | Description | Selected |
|--------|-------------|----------|
| Cookie cleared on exit | Locked as invariant; proven by replayed-callback row | ✓ |
| Add two-sequential-logins row | Extra row proving fresh flowKey per start | |
| No dedicated cookie rows | Cookie as transport detail only | |

**User's choice:** Cookie cleared on exit
**Notes:** Follow-up — failure-branch rows: selected "TTL expiry row" (entry older than TTL rejected at callback; proves expiry arm). Tampered-state row declined (state-hash arm already covered). Follow-up — TTL ageing mechanism: selected "Injectable clock seam" in server.js (mirrors 131's nowFn options-bag).

---

## the agent's Discretion

- Freshness-proof helper structure (shared helper vs inline per row)
- IdP code-reuse knob naming (follow D-131-28/29 style)
- Boot log line placement in the oidc: log family
- Restart row process-spawn mechanics

## Deferred Ideas

None — discussion stayed within phase scope
