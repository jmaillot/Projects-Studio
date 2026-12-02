---
phase: "141"
slug: "operator-surface-recipes-real-idp-ship-gate"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-02"
---

# Phase 141 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source: `141-RESEARCH.md` §Validation Architecture, extended with the D-141-14 discovery-join defect.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (built-in; zero runtime deps) |
| **Config file** | none — `test/*.test.mjs`, discovered by `npm test` |
| **Quick run command** | `node --test test/oidc-config.test.mjs test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs` |
| **Full suite command** | `rm -rf /tmp/projects-*; flock /tmp/gr8r-test.lock -c 'npm test'` |
| **Lint command** | `npx eslint oidc.js test/oidc-config.test.mjs` (expect **only** the two pre-existing `preserve-caught-error` at `oidc.js:175/:177`) |
| **Estimated runtime** | quick ~5 s; full ~3–5 min |

---

## Sampling Rate

- **After every task commit:** the quick run above (touched files at minimum).
- **After every plan wave:** full suite; record pass/fail/skip and confirm the only red is the accepted `WIKI-01` (untracked `docs/draft-sso-generic-idp.md`).
- **Before `/gsd-verify-work`:** full suite green-except-accepted-`WIKI-01`, lint unchanged, and `141-SMOKE.md` complete for both providers.
- **Max feedback latency:** 60 s.

---

## Per-Task Verification Map

> Task IDs are indicative; the plan's actual numbering is authoritative. Every row has a runnable command.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 141-01-01 | 01 | 1 | COMPAT-01 / ruling 5 | T-141-01 | Trailing-slash issuer fetches `<issuer>/.well-known/...` with **no** `//`; `doc.issuer === config.issuer` still exact; `claims.iss === issuer` unchanged; Entra path untouched | unit | `node --test test/oidc-config.test.mjs` (+ `node --check oidc.js`) | ✅ (edit) | ⬜ pending |
| 141-01-02 | 01 | 1 | DOCS-01 | T-141-02 | `.env.example` states exactly-one-selector, both-set refusal, neither = SSO off; 5 issuer examples; `OIDC_TRUST_TENANT_EMAIL` comment stays contiguous | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (edit) | ⬜ pending |
| 141-01-03 | 01 | 1 | DOCS-02 | T-141-02 | DEPLOY.md §5 retitled "Optional: single sign-on (OIDC)"; Entra content intact under `#### Microsoft Entra`; AADSTS scoped Entra-only; generic subsection states claim-literal rule + groups UNMAPPED; TOC anchor updated | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (edit) | ⬜ pending |
| 141-01-04 | 01 | 2 | DOCS-03 / COMPAT-04 | T-141-03 | Four recipes (Google, Okta, Keycloak, Authentik) + Auth0 row; cert-mode limits table + `prompt=select_account` quirk | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (edit) | ⬜ pending |
| 141-01-05 | 01 | 2 | DOCS-03 / DOCS-04 | T-141-03 | New assertions pin the new sections; the 12 Entra-behavior pins unchanged; only the 2 stale activation pins rewritten | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (edit) | ⬜ pending |
| 141-01-06 | 01 | 3 | DOCS-03 | T-141-04 | Wiki EN/FR summary + `OIDC_ISSUER_URL` in both languages (census 10→11), no invented `OIDC_*`; FENCE sentences intact | census + fence | `node --test test/wiki-validation-134.test.mjs test/wiki-phase-gate.test.mjs` | ✅ (edit) | ⬜ pending |
| 141-01-07 | 01 | 3 | DOCS-02 | — | Quickstart + README provider-neutral (no contradiction with the new title) | grep | `grep -c 'single sign-on with Microsoft Entra' docs/DEPLOY.md README.md docs/wiki/en/deploy-quickstart.md docs/wiki/fr/deploy-quickstart.md` | ✅ (edit) | ⬜ pending |
| 141-01-08 | 01 | 4 | VERIFY-02 | T-141-05 | **Manual-only:** owner runs Authentik + Google; evidence recorded | manual | n/a — completeness of `141-SMOKE.md` (issuer triple-match, redacted token, outcome) | ❌ Wave 4 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] **Wave-0 probe is superseded by D-141-14**: the join fix lands first, so the `//` probe is no longer a gate. Keep a recorded `curl` of `https://accounts.google.com/.well-known/openid-configuration` and the Authentik discovery URL as pre-smoke evidence in `141-SMOKE.md`.
- [ ] `test/oidc-config.test.mjs` — one new vector: trailing-slash issuer, stubbed fetch asserts no `//` in the discovery URL and a successful match against a slash-suffixed `doc.issuer`.
- [ ] `141-SMOKE.md` created with the evidence fields and the redaction header **before** the owner run.
- [ ] No framework install needed — `node:test` is built in.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Authentik sign-in end-to-end (discovery, authorize, token, `email_verified`, JIT/link) | VERIFY-02 | Requires a browser session and real credentials; the agent never receives them (D-141-2) | Follow the checklist in `141-SMOKE.md`; capture the boot line, discovery JSON, decoded id_token (redacted), and outcome |
| Google sign-in end-to-end (secret mode, `email_verified: true`) | VERIFY-02 | Same | Same checklist, Google section |
| Authentik `email_verified` property mapping | VERIFY-02 / DOCS-03 | UI-only configuration at the IdP | Apply the recipe step (property mapping) before the run; record the mapping expression used |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or an explicit manual-only row
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references (only `141-SMOKE.md` is new)
- [ ] No watch-mode flags
- [ ] Feedback latency < 60 s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending