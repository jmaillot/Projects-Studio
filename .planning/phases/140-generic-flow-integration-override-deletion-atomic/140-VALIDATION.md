---
phase: "140"
slug: "generic-flow-integration-override-deletion-atomic"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 140 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> All tasks ship in ONE atomic commit (D-140-13): the suite is allowed to be red between task edits but must be green at the commit boundary.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test (built-in runner), node:assert/strict |
| **Config file** | none — `node --test` glob in `package.json` |
| **Quick run command** | `node --test test/oidc-config.test.mjs` |
| **Full suite command** | `rm -rf /tmp/projects-* 2>/dev/null; flock /tmp/gr8r-test.lock -c 'npm test'` |
| **Estimated runtime** | ~120 seconds full suite; ~1 second quick run |

---

## Sampling Rate

- **After every task edit:** Run `node --test test/oidc-config.test.mjs` (unit surface) — expect red until the atomic unit closes.
- **After every plan wave:** Run the four spawned suites + `test/oidc-assertion.test.mjs`.
- **Before commit (atomic boundary):** ALL of V1–V7 green, except the accepted `WIKI-01` red.
- **Before `/gsd-verify-work`:** Full suite must be green except `WIKI-01`.
- **Max feedback latency:** 2 seconds (quick run).

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 140-01-01 | 01 | 1 | FLOW-01, COMPAT-01, COMPAT-02 | T-140-01, T-140-02 | async `buildAuthUrl` reads `authorization_endpoint` only in generic; entra body byte-identical; `ensureDisco` completeness gated on `config.idp === 'generic'`; generic cert `aud` = POSTed `token_endpoint`; `resolveEmailTrust` exported pure function; generic boot note value-free; `OIDC_ISSUER_OVERRIDE` read deleted | unit | `node --test test/oidc-config.test.mjs` | ✅ (extend) | ✅ green |
| 140-01-02 | 01 | 1 | COMPAT-02, FLOW-03 | T-140-03 | server callback delegates to `resolveEmailTrust`; gate `existing && !(canLink && verifiedEmail)` and already-linked immunity untouched; `await` added at `:6916` | unit + e2e | `node --test test/oidc-config.test.mjs test/oidc-sso.test.mjs` | ✅ (extend) | ✅ green |
| 140-01-03 | 01 | 1 | COMPAT-03, FLOW-01 | — | mock IdP issuer = origin; discovery at `/.well-known/openid-configuration` advertising `authorization_endpoint`; authorize route/queries capture unchanged | e2e | `node --test test/oidc-sso.test.mjs test/oidc-byte-pin.test.mjs` | ✅ | ✅ green |
| 140-01-04 | 01 | 1 | COMPAT-03, FLOW-03, FLOW-01 | T-140-02 | 20 env sites migrated to `OIDC_ISSUER_URL`; module-load constants (`ASSERTION_KNOBS`, `FSV_ENV`) made call-time; guest e2e rows ported to `resolveEmailTrust` vectors with generic claim-literal set; omitted-`email_verified` vector | unit + e2e | `node --test test/oidc-config.test.mjs test/oidc-byte-pin.test.mjs test/oidc-sso.test.mjs test/groups-sso.test.mjs test/domain-admission-sso.test.mjs` | ✅ (extend) | ✅ green |
| 140-01-05 | 01 | 1 | COMPAT-03, FLOW-01 | T-140-04 | override row removed from DEPLOY + wiki EN/FR together; `oidc-docs` assertion flipped to absence; WIKI-03 census stays 10 | static | `node --test test/oidc-docs.test.mjs test/wiki-validation-134.test.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

> **Atomic-unit note (D-140-13):** rows 140-01-01..03 record *eventual* coverage — their commands name suites that stay red until 140-01-04 migrates the 20 env sites (the mock reshape in 03 breaks the not-yet-migrated suites by design). The executable per-task gates are the `<automated>` blocks in `140-01-PLAN.md`; rows 04–05 plus V1–V7 are the green boundary.

---

## Wave 0 Requirements

- [x] Existing infrastructure covers all phase requirements — `test/oidc-config.test.mjs` owns readConfig/`ensureDisco`/boot-log coverage (env scaffolding + log sink exist); this phase appends `buildAuthUrl`, `resolveEmailTrust` and boot-note vectors.
- [x] No framework install, no new fixture, no config file.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | — | All phase behavior is unit- or e2e-testable; the loopback mock substitutes for a real generic IdP (real-provider interoperability is Phase 141). |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-03 (Phase 142 Task 4 / D-12 Nyquist backfill — inline audit; nested subagent dispatch unavailable, workflow executed by the executor)

## Validation Audit 2026-12-03 (Phase 142 Task 4 / D-12 backfill)

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Evidence at promotion time: test/oidc-config.test.mjs 88/88, test/oidc-sso.test.mjs 56/56, test/oidc-byte-pin.test.mjs + test/oidc-gates.test.mjs 9/9, test/groups-sso.test.mjs 35/35, test/domain-admission-sso.test.mjs 18/18, test/oidc-docs.test.mjs 21/21, test/wiki-validation-134.test.mjs 14/14; full suite 3208/3176/0/32.