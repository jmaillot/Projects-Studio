---
phase: "196"
slug: "campaign-close"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-19"
---

# Phase 196 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| **Config file** | none — CLI flags in `package.json` `test` script (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| **Quick run command** | `node --test test/release-identity.test.mjs test/ci-action-pinning.test.mjs` |
| **Full suite command** | `npm test` (then `npm run lint && npm run format:check && npm run build`) |
| **Estimated runtime** | ~60–180 seconds (full suite) |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/release-identity.test.mjs test/ci-action-pinning.test.mjs` + `npx prettier --check .github/workflows/*.yml CHANGELOG.md test/release-identity.test.mjs test/ci-action-pinning.test.mjs`
- **After every plan wave:** Run `npm test` (record counts verbatim; rerun isolated if the known `EADDRINUSE` flake on `test/domain-admission.test.mjs` recurs)
- **Before `/gsd-verify-work`:** Full integral gate (`npm test`, `npm run lint`, `npm run format:check`, `npm run build`) must be green at the release candidate
- **Max feedback latency:** 180 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 196-01-01 | 01 | 1 | CLOSE-01 (SC1/SC2) | T-196-01 / — | 8-row NV1–NV8 verdict ledger all terminal with named tests; NV2 red re-observed | unit + doc check | `node --test test/pg-tx-semantics.test.mjs test/compose-config.test.mjs test/proxy-client-identity.test.mjs test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/proxy-docs-pin.test.mjs` | ✅ existing | ⬜ pending |
| 196-01-02 | 01 | 1 | CLOSE-01 (SC3) | T-196-02 / — | No mutable action tag; guard in suite; 26 semgrep rows closed | unit | `node --test test/ci-action-pinning.test.mjs` | ✅ `f6469fa9` | ⬜ pending |
| 196-02-01 | 02 | 1 | CLOSE-01 (SC4) | T-196-03 / — | 195 review findings (WR-01..04, IN-01/02) dispositioned 0 open | unit (new fixtures) | `node --test test/ci-action-pinning.test.mjs` | ❌ Wave 0 | ⬜ pending |
| 196-02-02 | 02 | 1 | CLOSE-01 (SC4) | T-196-04 / — | `npm test` 0 fail incl. CHANGELOG link sweep | full suite | `npm test` | ✅ (1 pre-existing failure to fix) | ⬜ pending |
| 196-02-03 | 02 | 1 | CLOSE-01 (SC4) | T-196-05 / — | lint / format / build exit 0 | tooling | `npm run lint && npm run format:check && npm run build` | ✅ | ⬜ pending |
| 196-03-01 | 03 | 2 | CLOSE-01 (SC5) | T-196-06 / — | release identity 3.31.0 across 4 surfaces | unit | `node --test test/release-identity.test.mjs` | ✅ pinned literal | ⬜ pending |
| 196-03-02 | 03 | 2 | CLOSE-01 (SC5) | T-196-07 / — | annotated tag by explicit SHA; `docker-publish` success | command/manual | `git cat-file -t v3.31.0`, `git rev-parse 'v3.31.0^{commit}'`, `git ls-remote origin refs/tags/v3.31.0`, `gh run view <id> --json conclusion,jobs` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/ci-action-pinning.test.mjs` — add red-first fixture cells for 195 WR-01 (inline `- run: |` + sibling-key `uses:`; dedented comment terminator), WR-02 (quoted ref + trailing comment), WR-03 (uses-less workflow does not fail), then apply scanner fixes; IN-01 shared parser; IN-02 comment↔SHA binding or documented header note
- [ ] `.github/workflows/d89-proof.yml` — WR-04 `matrix.slot` via `env` (`PROOF_SLOT`) and quoted `"$PROOF_SLOT"`; re-run prettier + pin guard; update `195-SEMGREP-CLOSURE.md` line citations if shifted
- [ ] `CHANGELOG.md` — fix the three broken links to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`
- [ ] `.planning/v3.31-MILESTONE-AUDIT.md` — 8-row verdict ledger + residual ledger + integrated gate + release/tag/publish facts
- Framework install: none — `node:test` already present.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Annotated tag by explicit SHA + push + `docker-publish` confirmation | CLOSE-01 (SC5) | Requires remote push + GitHub Actions | `git tag -a v3.31.0 -m "..." <sha> && git push origin v3.31.0`; verify `git ls-remote origin refs/tags/v3.31.0`, then `gh run list --repo jmaillot/Projects-Studio --limit 1` and `gh run view <id> --json conclusion,jobs` shows `docker-publish` success |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 180s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
