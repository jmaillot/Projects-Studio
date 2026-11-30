# Phase 133: Docs, Settings Surface & Security Review - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-30
**Phase:** 133-Docs, Settings Surface & Security Review
**Areas discussed:** Doc structure, AADSTS table scope, Settings surface, Static review gates, Rotation runbooks, plus follow-ups (mode exposure, SEED tracking, matrix scope, doc validation)

---

## Doc structure

| Option | Description | Selected |
|--------|-------------|----------|
| In DEPLOY.md | Single operator surface: "Choosing a mode" + per-mode checklists + one env-var matrix + PKCE-always rationale | ✓ |
| Dedicated OIDC doc | New docs/OIDC-MODES.md; DEPLOY.md links | |
| Split setup/troubleshooting | Setup in DEPLOY.md; troubleshooting in docs/OIDC-TROUBLESHOOTING.md | |

**User's choice:** In DEPLOY.md

---

## AADSTS table scope

| Option | Description | Selected |
|--------|-------------|----------|
| One merged table | AADSTS rows + email_verified rows in one table ordered by failure point | ✓ |
| Two separate tables | Keep existing table, add separate AADSTS table | |
| AADSTS rows only | Minimal; email_verified table untouched | |

**User's choice:** One merged table

---

## Settings surface

| Option | Description | Selected |
|--------|-------------|----------|
| Mode display + copy | oidcMode in /api/config, cheap mode-aware copy; no admin config editing | ✓ |
| Docs-only discharge | Zero UI code changes | |
| Admin status card | Full OIDC status card in settings | |

**User's choice:** Mode display + copy

---

## Static review gates

| Option | Description | Selected |
|--------|-------------|----------|
| Grep-gate tests | Permanent suite tests for log-hygiene, no-===-on-credentials, no-oracle shapes | ✓ |
| Audit + SECURITY.md only | One-time human review evidence | |
| Gates + SECURITY.md | Both automated gates and threat-register doc | |

**User's choice:** Grep-gate tests

---

## Rotation runbooks

| Option | Description | Selected |
|--------|-------------|----------|
| DEPLOY.md subsection | Secret + cert rotation inside the OIDC section with zero-downtime notes | ✓ |
| Dedicated runbook file | docs/OIDC-ROTATION.md | |

**User's choice:** DEPLOY.md subsection

---

## Follow-up: mode exposure in /api/config

| Option | Description | Selected |
|--------|-------------|----------|
| Public | oidcMode visible to everyone next to oidcEnabled | ✓ |
| Authenticated-only | Conditional in /api/config handler | |
| No config change | Boot log only | |

**User's choice:** Public — mode is wire-observable by anyone initiating a login; not a secret.

---

## Follow-up: SEED discharge tracking

| Option | Description | Selected |
|--------|-------------|----------|
| SEED ticks + SUMMARY map | Checkboxes in SEED + item-by-item mapping in SUMMARY | ✓ |
| SEED ticks only | | |
| SUMMARY map only | SEED untouched | |

**User's choice:** SEED ticks + SUMMARY map

---

## Follow-up: env-var matrix scope

| Option | Description | Selected |
|--------|-------------|----------|
| All OIDC_* vars | Mode vars + all knobs + _FILE variants | ✓ |
| Mode vars only | Other knobs stay in prose | |

**User's choice:** All OIDC_* vars

---

## Follow-up: doc validation source

| Option | Description | Selected |
|--------|-------------|----------|
| Code + mock knowledge | Docs from code, mock-IdP tests, public AADSTS semantics; UAT drift = small follow-up | ✓ |
| Two-pass: after UAT | Hold Entra-dependent docs until milestone-end UAT | |

**User's choice:** Code + mock knowledge (real-Entra verification stays with the deferred milestone-end UAT)

---

## Deferred Ideas

- Timing-safe compare house-wide for the 5 pre-existing internal test-token routes (132 review backlog observation) — code change, out of 133's doc scope.
