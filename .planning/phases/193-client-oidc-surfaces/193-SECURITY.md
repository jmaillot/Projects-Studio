---
phase: "193"
slug: "client-oidc-surfaces"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-18"
---

# Phase 193 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| workspace member profile → `workspaces.doc` JSON → API GET | stored member `c` is untrusted document content; the read and write funnels are the only choke points normalising it | member colour string (`c`), member names / initials, workspace doc JSON |
| stored member `c` → client `av()` HTML string → DOM | `c` and computed initials are interpolated into a `style` attribute and element body; the browser is the final HTML sink | member colour string, display-name initials |
| `src/ui/helpers.js` → i18n scanner / shell pins | new string literals or markup in the helper can regress tree-wide i18n pins | module source text |
| request headers → `/api/auth/oidc/start` redirect_uri | `Host` / `x-forwarded-host` are attacker-influenceable; without `APP_URL` the authorize redirect_uri would derive from them | HTTP request headers, OIDC redirect_uri |
| environment config → boot | `OIDC_ENABLED=true` with empty `APP_URL` must fail closed at boot rather than silently fall back to a request-derived base | env vars `OIDC_ENABLED`, `APP_URL` |
| operator documentation → deployed OIDC environment | incomplete guidance leads operators to enable OIDC without `APP_URL` or register a host-derived redirect URI | docs text (`.env.example`, `DEPLOY.md`, EN/FR wiki SSO pages) |
| npm dependency surface | plan introduces no packages — fixes use existing deps | dependency manifest / lockfile |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-193-01 | Tampering / Spoofing | `server.js` `normalizeMemberColors` in `normalizeDoc` + `docFromClient`; `src/ui/helpers.js` `av()` | high | mitigate | `normalizeMemberColors` rewrites a present invalid member `c` to `#6B7280` at both doc funnels (read heal + write persist) and passes absent-c / null-primitive roster shapes through; `av()` validates `c` against `HEX_COLOR = /^#[0-9a-f]{6}$/i` with `#6B7280` fallback and escapes initials with `esc(ini)` (`server.js:1679, 1734, 6142, 6367`, `src/ui/helpers.js:12, 22`); red-first `test/nv3-member-color.test.mjs` 9/9 green | closed |
| T-193-02 | Spoofing | `server.js` `main()` OIDC boot gate; `appBase(req)`; `/api/auth/oidc/start` `redirectUri` | high | mitigate | Fail-closed boot gate `if (OIDC.enabled && !APP_URL)` after the WR-04 MAILER gate and before `server.listen`, logging both variable names and exiting 1 (`server.js:17538-17548`); `test/nv8-oidc-redirect.test.mjs` pins boot refusal, gate placement/naming, and positive control that `APP_URL` overrides a forged `x-forwarded-host`; existing OIDC suites boot with fixed `APP_URL` (`test/oidc-sso.test.mjs`, `test/domain-admission-sso.test.mjs`, `test/groups-sso.test.mjs`) | closed |
| T-193-03 | Spoofing | `.env.example`, `docs/DEPLOY.md`, `docs/wiki/{en,fr}/deploy-sso-oidc.md` | medium | mitigate | All four surfaces document `APP_URL` as mandatory under `OIDC_ENABLED=true` and the exact `${APP_URL}/api/auth/oidc/callback` redirect URI; `test/oidc-docs.test.mjs` pins the claims and EN/FR wiki parity suites stay green (`test/wiki-validation-134.test.mjs`, `test/wiki-phase-gate.test.mjs`) | closed |
| T-193-SC | Tampering | npm/pip/cargo package installs | high | mitigate | no package install or dependency change occurs in this phase — `package.json` / `package-lock.json` unchanged across all three plans; runtime dependencies stay `@office-kit/xlsx`, `pg`, `web-push` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

*Accepted risks do not resurface in future audit runs.*

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-18 | 4 | 4 | 0 | gsd-secure-phase (L1 grep verification, ASVS L1 short-circuit — register authored at plan time; mitigations confirmed in code + 193-0x-SUMMARY.md + targeted suites) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-18
