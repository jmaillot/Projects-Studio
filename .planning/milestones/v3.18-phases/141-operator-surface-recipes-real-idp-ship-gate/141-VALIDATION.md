---
phase: "141"
slug: "operator-surface-recipes-real-idp-ship-gate"
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| **Quick run command** | `node --test test/oidc-config.test.mjs test/oidc-docs.test.mjs && node --test --test-name-pattern='WIKI-03' test/wiki-validation-134.test.mjs && node --test test/wiki-phase-gate.test.mjs` (the WIKI name-pattern skips the accepted WIKI-01; running the whole file would always be red) |
| **Full suite command** | `rm -rf /tmp/projects-*; flock /tmp/gr8r-test.lock -c 'node --test --test-concurrency=1 test/*.test.mjs'` (serial — the project's `npm test` uses `--test-concurrency=2`, which fires two pre-existing cross-file flakes) |
| **Lint command** | `npx eslint oidc.js test/oidc-config.test.mjs` (expect **only** the two pre-existing `preserve-caught-error` at `oidc.js:175/:177`) |
| **Estimated runtime** | quick ~5 s; full suite ~566 s serial (measured 2026-12-02: 3198 tests / 3165 pass / 1 fail = WIKI-01 / 32 skipped); ~282 s at `--test-concurrency=2` but with two extra flakes |

---

## Sampling Rate

- **After every task commit:** the quick run above (touched files at minimum).
- **After every plan wave:** full suite, serial; record pass/fail/skip and confirm the only red is the accepted `WIKI-01` (untracked `docs/draft-sso-generic-idp.md`).
  - **Why serial (W4):** `npm test` (`--test-concurrency=2`) has two pre-existing cross-file flakes, both green in isolation — `test/backup-scheduler.test.mjs:171` (`skipped_overlap … 0 !== 1`) and `test/restore-overwrite.test.mjs:960` (`0 !== 2`). At `--test-concurrency=1` the run is deterministic: measured 2026-12-02 → `tests 3198 · pass 3165 · fail 1 (WIKI-01) · skipped 32`. Any failing file other than `test/wiki-validation-134.test.mjs` stops the phase.
- **Before `/gsd-verify-work`:** full suite green-except-accepted-`WIKI-01`, lint unchanged, and `141-SMOKE.md` complete for both providers.
- **Max feedback latency:** 60 s.

---

## Per-Task Verification Map

> Task IDs match the PLAN task ids one-to-one (`141-01-NN` = Task NN of `141-01-PLAN.md`, `141-02-NN` = Task NN of `141-02-PLAN.md`). Every row has a runnable command; every `grep -c` reads **one** file (a multi-file `grep -c` prints `file:count` and can never equal `"0"` — B1).

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 141-01-01 | 01 | 1 | COMPAT-01 / ruling 5 | T-141-01 | Trailing-slash issuer fetches `<issuer>/.well-known/...` with **no** `//`; `doc.issuer === config.issuer` still exact; `claims.iss === issuer` unchanged; Entra path untouched | unit | `node --check oidc.js && node --test test/oidc-config.test.mjs` | ✅ (edit) | ✅ green |
| 141-01-02 | 01 | 1 | DOCS-01 | T-141-02 | `.env.example` states exactly-one-selector, both-set refusal, neither = SSO off; 5 issuer examples; `OIDC_TRUST_TENANT_EMAIL` comment stays contiguous | doc-contract | `node --test test/oidc-docs.test.mjs` | ✅ (edit) | ✅ green |
| 141-01-03 | 01 | 1 | DOCS-02 / COMPAT-04 | T-141-02, T-141-04, T-141-06 | DEPLOY.md §5 retitled "Optional: single sign-on (OIDC)"; neutral blocks above `#### Microsoft Entra` in the fixed order; AADSTS scoped Entra-only; generic rules + limits table; **selector-aware matrix** (`OIDC_TENANT_ID` = Entra selector, `OIDC_TRUST_TENANT_EMAIL` = Entra only) pinned once | doc-contract | Task 3 `<automated>` — `node --test test/oidc-docs.test.mjs` + heading-order node check | ✅ (edit) | ✅ green |
| 141-01-04 | 01 | 1 | DOCS-03 / COMPAT-04 / DOCS-04 | T-141-03, T-141-07 | Four recipes (Google, Okta, Keycloak, Authentik) + Auth0 row; Authentik mapping `gr8r email (verified)` before `**Run it.**`; cert-mode limits table + `prompt=select_account` quirk; census 11 (literal + derived) | doc-contract | Task 4 `<automated>` — `node --test test/oidc-docs.test.mjs` + census node check | ✅ (edit) | ✅ green |
| 141-01-05 | 01 | 1 | DOCS-03 / DOCS-04 | T-141-07 | Wiki EN/FR: selector-aware rows, `OIDC_ISSUER_URL` in both languages (joins the DEPLOY census, already 11), dual-selector text, provider-neutral smoke checklist, generic summary at a matching `##` ordinal; FENCE sentences intact | census + fence | Task 5 `<automated>` — WIKI-03 + wiki-phase-gate + per-file greps + EN/FR heading-parity node check | ✅ (edit) | ✅ green |
| 141-01-06 | 01 | 1 | DOCS-02 / DOCS-03 | T-141-05 | Quickstart EN/FR + both README occurrences (`:27`, `:151`) provider-neutral; each file gated by its own single-file greps (EN and FR phrases) | grep | per-file `grep -c` chain (see Task 6 `<verify>`) | ✅ (edit) | ✅ green |
| 141-02-01 | 02 | 2 | VERIFY-02 | T-141-08, T-141-10 | `141-SMOKE.md` skeleton exists with redaction header, ≥20 `[[FILL:]]` markers, `status: awaiting-owner-run`, **zero** `idp=generic` (unobserved); `docs/` has no new path besides the accepted untracked draft | doc gate | Task 1 `<verify>` / validation block A | ✅ (created; complete) | ✅ green — 141-SMOKE.md exists with redaction header, `status: complete`, verdict: PASS, zero [[FILL: markers |
| 141-02-02 | 02 | 2 | VERIFY-02 | T-141-09, T-141-11, T-141-12 | **Manual-only:** owner runs Authentik + Google in a real browser; issuer triple, boot line, redacted id_token, `email_verified` type and linking outcome recorded | manual | n/a — owner run, recorded in `141-SMOKE.md` | ✅ owner run COMPLETE | ✅ green — manual-only by design; the owner run is recorded: 141-SMOKE.md `status: complete`, `verdict: PASS` |
| 141-02-03 | 02 | 2 | VERIFY-02 | T-141-09, T-141-13 | Zero `[[FILL:` markers remain; no JWT/PEM/cookie; `status:`/`verdict:` set; two `VERIFY-02:` lines; leak scan clean; `REQUIREMENTS.md`/`ROADMAP.md` untouched | doc gate | Task 3 `<verify>` / validation block B | ✅ (created) | ✅ green — zero [[FILL: markers, verdict set, leak scan clean |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] **Wave-0 probe is superseded by D-141-14**: the join fix lands first, so the `//` probe is no longer a gate. Keep a recorded `curl` of `https://accounts.google.com/.well-known/openid-configuration` and the Authentik discovery URL as pre-smoke evidence in `141-SMOKE.md`.
- [x] `test/oidc-config.test.mjs` — one new vector: trailing-slash issuer (T15, present and green), stubbed fetch asserts no `//` in the discovery URL and a successful match against a slash-suffixed `doc.issuer`.
- [x] `141-SMOKE.md` created with the evidence fields and the redaction header before the owner run.
- [x] No framework install needed — `node:test` is built in.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Authentik sign-in end-to-end (discovery, authorize, token, `email_verified`, JIT/link) | VERIFY-02 | Requires a browser session and real credentials; the agent never receives them (D-141-2) | Follow the checklist in `141-SMOKE.md`; capture the boot line, discovery JSON, decoded id_token (redacted), and outcome |
| Google sign-in end-to-end (secret mode, `email_verified: true`) | VERIFY-02 | Same | Same checklist, Google section |
| Authentik `email_verified` property mapping | VERIFY-02 / DOCS-03 | UI-only configuration at the IdP | Apply the recipe step (property mapping) before the run; record the mapping expression used |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or an explicit manual-only row
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (only `141-SMOKE.md` is new)
- [x] No watch-mode flags
- [x] Feedback latency < 60 s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03 (Phase 142 Task 4 / D-12 Nyquist backfill — inline audit; nested subagent dispatch unavailable, workflow executed by the executor). The manual-only VERIFY-02 rows stay manual by design (real browser + real IdP credentials, D-141-2); the owner run is COMPLETE — 141-SMOKE.md `status: complete`, `verdict: PASS` — so the phase is nyquist-compliant with honest manual-only rows.

## Validation Audit 2026-12-03 (Phase 142 Task 4 / D-12 backfill)

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Evidence at promotion time: test/oidc-docs.test.mjs 21/21, test/oidc-config.test.mjs 88/88 (incl. the T15 trailing-slash vector), test/wiki-validation-134.test.mjs 14/14; full suite 3208/3176/0/32; 141-SMOKE.md verdict PASS.