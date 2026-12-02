---
phase: "134"
slug: "docs-triage-wiki-content-structure"
status: verified
# threats_open = count of OPEN threats at or above workflow.security.block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 134 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

This phase is docs-only — no route, no renderer, no new dependency. Its threat
surface is therefore *information* rather than execution: derived pages that
drift from their canonical source, operator material leaking into end-user
guides, and secret-shaped strings reaching a published corpus. The register was
authored at plan time (all twelve plans carry `<threat_model>`); the audit
verified each mitigation against the live tree.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| canonical docs → wiki corpus | Developer Guide pages are derived from `DEPLOY.md`, `MCP.md`, `POSTGRES.md`, `DEVELOPMENT.md` | operator commands, env matrix, runbooks |
| end-user guide → operator material | The User Guide must not carry OIDC/SSO operator content (D-08) | guide prose |
| repository → published corpus | Everything under `docs/wiki/` is served by the app | hostnames, credentials, personal data |
| phase plans → executable checks | Plan `<verify>` blocks decide what "done" means | shell snippets, assertions |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-134-01 | Tampering | `test/wiki-structure.test.mjs` contract | medium | mitigate | Front-matter schema, EN↔FR pairing, unique order, GitHub-URL ban and the SSO fence are asserted mechanically (`test/wiki-structure.test.mjs:57,69,81,95,119-129`), so a derived page cannot silently violate a ruling. 7/7 pass, sentinel armed. | closed |
| T-134-02 | Tampering | `docs/DEPLOY.md` pinned anchors | **high** | mitigate | §0–22 numbering frozen (`test/wiki-validation-134.test.mjs:279-287`). The three pin suites execute the documented commands rather than quoting them — `totp-rewrap` runs the §13 one-liner and its query ("runbook parity … equals keyIdFor", "returns ≥1 on a stale fixture"): 31 pass / 0 fail. DEPLOY stays at its pinned path (`.env.example` pointers and the `src/pages/auth.js:78` comment resolve). | closed |
| T-134-03 | Information Disclosure | DEPLOY.md OIDC guidance | medium | mitigate | The three-mode surface matches the implementation (`src/core/oidc.js:223` derives `pkce\|secret\|cert`; `:406` emits `oidc: mode=<enum>` to the boot log only). Disclosure stays doc + boot log: `src/pages/auth.js:77-80` records the UI-hint removal, and `test/wiki-phase-gate.test.mjs:544-614` asserts both SSO pages state the rule and no page advertises the mode — with a negative control. 23/23. | closed |
| T-134-04 | Tampering | `docs/MCP.md` mirrored halves | medium | mitigate | Seam at line 1266 intact; 9 `##` + 18 `###` headings per half, section-for-section (§1–§7 each side). The wiki manuals' EN↔FR heading sets are identical (51/51). | closed |
| T-134-05 | Information Disclosure | wiki outline / user-guide scope | medium | mitigate | `REQUIRED_USER_SLUGS` carries no SSO/OIDC slug (`test/wiki-structure.test.mjs:141-153`); the outline declares the exclusion explicitly; a marker scan over all 14 user-guide pages × 2 languages returns 0 hits; outline→corpus sections asserted (`test/wiki-validation-134.test.mjs:76-103`). | closed |
| T-134-06 | Information Disclosure | user-guide SSO fence / apikeys-tfa sections | medium | mitigate | `docs/wiki/en/settings.md:72-84` and `fr/settings.md:110-135` document password/2FA/sessions/API keys as **user usage only** — no secret material, no operator procedure. Key creation detail lives in the Developer Guide (`mcp-connect-agent.md:42-100`). | closed |
| T-134-07 | Information Disclosure | FR user-guide SSO fence | medium | mitigate | The fence loops both languages (`test/wiki-structure.test.mjs:120-128` over `LANGS`). A direct scan of all 14 FR user-guide pages for `OIDC_CLIENT_SECRET_FILE\|private_key_jwt\|AADSTS\|x5t#S256` returns 0 hits. | closed |
| T-134-08 | Tampering | derived operator pages | **high** | mitigate | **Realized, fixed, fenced.** `d41f37ff` wrote `jmaillot/Projects Studio` (a repository name with a space) into DEPLOY §4 and both derived pages, so `gh repo deploy-key add` and `git clone` could not run. Fixed in `968d038c`: DEPLOY restores `jmaillot/gr8r`; the wiki pages use `YOUR_ORG/YOUR_REPO` (the wiki ships to self-hosters who fork, and rendered wiki output must never contain "gr8r"). Every command line in the EN derived deploy pages now traces verbatim to DEPLOY.md, and all 14 `postgres-backend` command lines trace to POSTGRES.md/DEPLOY.md — 0 invented commands. Regression fence: `test/wiki-validation-134.test.mjs:303-323`. | closed |
| T-134-09 | Information Disclosure | SSO surface placement | medium | mitigate | Operator markers appear only in `docs/wiki/{en,fr}/deploy-sso-oidc.md`, and both declare `section: developer-guide` — asserted at `test/wiki-validation-134.test.mjs:202-219`. | closed |
| T-134-10 | Tampering | rotation runbook wiki copy | **high** | mitigate | Independent byte comparison: all **35/35** fenced lines of DEPLOY §13 appear byte-identically in `docs/wiki/en/deploy-key-custody-totp.md` (0 missing). | closed |
| T-134-11 | Tampering | Postgres content duplication | medium | mitigate | Exactly one `postgres-backend.md` per language; `sslmode` appears in that page only (12 hits, single file); `POSTGRES_PASSWORD` / `db:init` content is not duplicated elsewhere. | closed |
| T-134-12 | Tampering | MCP command docs drift | medium | mitigate | **Realized, fixed, fenced.** README claimed 35 tools while `mcp.js` exposes 61 and `docs/MCP.md` plus both wiki manuals already said 61. Fixed in `968d038c`. The regression fences derive the count from the live `TOOLS` registry (`test/wiki-validation-134.test.mjs:250-256` for the manual, `:289-295` for the README), so a future drift fails. | closed |
| T-134-13 | Tampering | FR rotation runbook copy | **high** | mitigate | EN↔FR fenced-line sets of the key-custody page are identical in both directions (35 lines, 0 missing each way). Identifiers (env vars, SQL, log lines, `D-K7`) stay untranslated. | closed |
| T-134-SC | Tampering | package installs (supply chain) | **high** | mitigate | No `package.json`/`package-lock.json` change in any phase-134 commit. Tests use `node:test` only; `test/wiki-phase-gate.test.mjs:616-620` asserts runtime dependencies byte-equal. | closed |

---

## Accepted Risks Log

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 14 | 14 | 0 | gsd-security-auditor |

---

## Unregistered Flags

None. `134-04-SUMMARY.md:117` and `134-10-SUMMARY.md:104` both record `## Threat Flags: None`, and no other summary introduces new surface.

## Secret / private-info sweep

Requested as an adversarial class for a published corpus:

- **Emails** across `docs/` + `README.md`: all `example.com` / `exemple.com` (95 + 3 + 1). No real address; the owner's personal address appears nowhere.
- **Credential shapes** (`ghp_`, `github_pat_`, `AKIA`, `sk-`, `BEGIN … PRIVATE KEY`, `xox…`, 40+ char base64 blobs): **0 matches**.
- **Literal assignments**: placeholders only (`<long unique password>`, `your-app-password`, empty `MASTER_KEY=`), plus the pre-existing fictional local test-container credentials `postgres:secret` and `projects-studiotest-password` — canonical DEPLOY/POSTGRES content, not real secrets.
- **Hostnames**: `*.internal` placeholders, `your-domain.example`, public vendor hosts. No private or production hostname, no private IPs.

## Observations (no verdict impact)

1. **T-134-10 / T-134-13 have no permanent automated fence.** Their mitigation is a verification check, performed at plan time and re-confirmed by this audit (35/35 each way), but nothing in `test/` re-compares DEPLOY §13 ↔ wiki or EN ↔ FR fenced lines. A small assertion in a later phase would close it. Not a gap in the mitigation as declared.
2. `docs/wiki/{en,fr}/index.md` carries a one-sentence pointer that the Developer Guide covers SSO/OIDC — sanctioned by D-08 and explicitly a pointer, not operator content.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
