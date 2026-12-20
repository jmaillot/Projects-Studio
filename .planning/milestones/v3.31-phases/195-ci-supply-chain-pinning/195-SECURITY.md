---
phase: "195"
slug: "ci-supply-chain-pinning"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-19"
---

# Phase 195 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Upstream action repositories → workflow `uses:` references → CI runner | A mutable tag (`@vN`) or branch ref can be repointed upstream to arbitrary code at run time; the pin is the choke point | GitHub Actions `uses:` references (`ci.yml`, `d89-proof.yml`, `pages.yml`) |
| Workflow YAML text → guard scanner → test verdict | Workflow text is parsed by a regex/line scanner; comments, block scalars, quotes, and malformed lines must not hide a mutable reference | workflow YAML source lines |
| Archived v3.30 triage → `195-SEMGREP-CLOSURE.md` | Archived evidence is immutable history; only an additive companion may record closure | archived semgrep triage (`semgrep-triage.md` rows 1–26) |
| Repository main branch → `v*` tag trigger / `docker-publish` job | A changed trigger or gate silently breaks image publishing or widens publish surface | `.github/workflows/ci.yml` trigger/permissions lines |
| npm/pip/cargo package installs | No dependency changes in this phase | `package.json` / lockfile |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-195-01 | Tampering (supply chain) | `.github/workflows/{ci,d89-proof,pages}.yml` `uses:` lines + `test/ci-action-pinning.test.mjs` | high | mitigate | All 26 `uses:` refs pinned in place to the 10 verified 40-hex commit SHAs with `# vX.Y.Z` comments (commit `f6469fa9`); guard asserts 40-hex + version comment + exact action-keyed `EXPECTED_SHAS` allow-list; red-first run observed 26 violations before pinning (commit `78171290`), green after (4/4); `EXPECTED_SHAS` in `test/ci-action-pinning.test.mjs` | closed |
| T-195-02 | Tampering / Repudiation | `test/ci-action-pinning.test.mjs` `scanUsesLines` / `pinViolations` scanner | medium | mitigate | Tracks YAML block-scalar indentation (`run: |` / `run: >`), skips full-line comments, strips quotes, exempts only `./` and `docker://`, rejects short/mutable/branch refs and unknown SHAs; fixture-level both-directions test rejects `@v7`, short SHA, missing comment, and an unexpected 40-hex SHA; per-file hit-presence assertion asserts each workflow contributes scanned hits; `npm test` includes the guard via `test/*.test.mjs` | closed |
| T-195-03 | Repudiation | `195-SEMGREP-CLOSURE.md` ↔ archived `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` | high | mitigate | Additive companion only — no write under `.planning/milestones/`; closure table maps all 26 archived rows to post-pin file:line evidence (commit `90fda02d`); gate runs `git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e` on the archived triage and exits 0 with no output (re-verified at phase gates) | closed |
| T-195-04 | Tampering / Denial of Service | `ci.yml` `tags: ['v*']` (line 6), `docker-publish` `if:` gate (line 136), workflow `permissions:` blocks | high | mitigate | Minimal in-place edits only (26 insertions / 26 deletions, line counts 255/74/46 unchanged); guard asserts the exact trigger and tag-gate lines and the unchanged permission lines across all three workflows (`SC4:` test); `npx prettier --check .github/workflows/*.yml` and `npm run format:check` exit 0 | closed |
| T-195-SC | Tampering | npm/pip/cargo package installs | high | mitigate | No package install or dependency change in this plan — guard uses Node built-ins (`node:test`, `node:assert/strict`, `node:fs`, `node:path`, `node:url`); `package.json` and lockfile untouched | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-19 | 5 | 5 | 0 | gsd-execute-phase orchestrator (L1 grep-depth verification; register authored at plan time, ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-19

**Notes:** Register authored at plan time in `195-01-PLAN.md`'s `<threat_model>` block. With `threats_open: 0`, `register_authored_at_plan_time: true`, and `asvs_level: 1`, the secure-phase workflow short-circuits to L1 grep-depth verification without spawning the auditor. Code review (`195-REVIEW.md`, 0 critical / 4 warning / 2 info) recorded 6 open findings in `195-REVIEW-DISPOSITION.md`; none is an open threat at or above the high threshold (WR-04 notes a latent static-matrix `run:` interpolation in `d89-proof.yml` outside this phase's pin delta, tracked as a review finding, not a phase-195 threat).
