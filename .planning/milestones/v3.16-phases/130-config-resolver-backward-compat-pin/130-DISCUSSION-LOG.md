# Phase 130: Config Resolver & Backward-Compat Pin - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 130-Config Resolver & Backward-Compat Pin
**Areas discussed:** PKCE-mode activation & D-02 rework; Fail-closed vs legacy boundary; `*_FILE` mechanics; Byte-pin test scope; Boot log shape & placement

---

## PKCE-Mode Activation & D-02 Rework

| Option | Description | Selected |
|--------|-------------|----------|
| Tenant+clientId suffice | Enabled + tenant + clientId activates; credential presence selects mode | ✓ |
| Require explicit PKCE opt-in | Secret-less needs an explicit marker (weaker "documented default") | |
| Tenant+clientId + loud warning | Activates but warns on missing credential at boot | |

**User's choice:** Tenant+clientId suffice.
**Notes:** Follow-up: missing tenant/clientId with OIDC_ENABLED=true → disabled as today (readConfig null), not boot-refuse — D-02's never-half-enables survives; no extra warning beyond the mode line.

## Fail-Closed vs Legacy Boundary

| Option | Description | Selected |
|--------|-------------|----------|
| Trim-then-judge | Non-empty-after-trim counts as set; empty/whitespace = unset | ✓ |
| Empty ignored, whitespace counts | Whitespace-only values would refuse (boot-refuse risk on legacy) | |
| Strict presence check | Any present-but-empty var alongside another mode → refuse | |

**User's choice:** Trim-then-judge.
**Notes:** Follow-up 1: unknown/stale OIDC_* vars (e.g. `OIDC_CERT_PATH`) are ignored entirely — only the documented var set is read. Follow-up 2: ambiguous config = process exits at boot with a named reason (literal fail-closed).

## `*_FILE` Mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| Boot-refuse on unreadable/missing file | Config error at boot, no lazy failure (P5) | ✓ |
| Fail at use | Surfaces as `{ok:false}` at first token exchange | |

**User's choice:** Boot-refuse.
**Notes:** Follow-up: file content read UTF-8, whitespace-trimmed (Docker-secret trailing newline), empty-after-trim refused. Inline+file same credential already refused per OIDC-05.

## Byte-Pin Test Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full body golden fixture | Exact POST body string (params, order, encoding, secret value) compared byte-for-byte | ✓ |
| Parsed map equality | Order-insensitive — weaker than "byte-identical" | |
| Body + request envelope | Also pins URL/headers — strongest fixture surface | |

**User's choice:** Full body golden fixture.
**Notes:** Sequencing enforced by plan structure: pin committed in first task, green against unchanged `exchangeCode` before resolver lands, must keep passing unchanged.

## Boot Log Shape & Placement

| Option | Description | Selected |
|--------|-------------|----------|
| New `oidc:` line in oidc.js | `oidc: mode=pkce|secret|cert`; server.js `sso:` line untouched | ✓ |
| Extend existing `sso:` line | One line, but couples resolver output to server.js boot | |
| Mode + source annotation | Also logs env vs `*_FILE` source | |

**User's choice:** New `oidc:` line in oidc.js.
**Notes:** Follow-up: mode line only when OIDC is enabled; disabled/incomplete config logs nothing new.

---

## Agent's Discretion

- Resolver internal structure and exact error wording beyond the named-reason requirement.
- Byte-pin fixture file organization within existing test layout.

## Deferred Ideas

None — discussion stayed within phase scope.
