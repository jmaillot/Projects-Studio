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
| 196-01-01 | 01 | 1 | CLOSE-01 (SC1/SC2) | T-196-01 / T-196-02 / T-196-SC | 8-row NV1–NV8 verdict ledger all terminal `fixed` with named tests; no write to archived evidence or NEEDS-VALIDATION.md | unit + doc check | `node --test test/pg-tx-semantics.test.mjs test/compose-config.test.mjs test/proxy-client-identity.test.mjs test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/proxy-docs-pin.test.mjs && awk -F'\|' '/^\| NV[1-8] \|/ { n++; if ($5 ~ /fixed/ && $9 ~ /fixed/) f++ } END { exit !(n == 8 && f == 8) }' .planning/v3.31-MILESTONE-AUDIT.md && awk '/^## (Disposition Ledger\|Residual \/ Follow-up Ledger\|Requirements Traceability\|CI Pinning \& Semgrep Closure\|Integrated Gate\|Release \& Tag Facts\|Publish Record)$/ { n++ } END { exit !(n == 7) }' .planning/v3.31-MILESTONE-AUDIT.md` | ✅ existing suites + new audit | ⬜ pending |
| 196-01-02 | 01 | 1 | CLOSE-01 (SC2) | T-196-03 | NV2 red re-observed at `e1931b75^` in scratch worktree with current test file; worktree removed; current tree green | unit + git check | `node --test test/compose-config.test.mjs && ! git worktree list --porcelain \| grep -q '/tmp/nv2-red' && grep -q 'e1931b75' .planning/v3.31-MILESTONE-AUDIT.md && sed -n '/^\| NV2 \|/p' .planning/v3.31-MILESTONE-AUDIT.md \| grep -qE 'TRUST_PROXY\|AssertionError\|not ok\|exit code\|RED re-observed'` | ✅ existing `test/compose-config.test.mjs` | ⬜ pending |
| 196-01-03 | 01 | 1 | CLOSE-01 (SC1) | T-196-04 | Residual / Follow-up Ledger carries terminal dispositions (zero `open`); three spec-less CLOSE-01 edge rows recorded as flagged assumptions | doc check | `awk '/^## Residual \/ Follow-up Ledger$/{f=1} /^## Requirements Traceability$/{f=0} f && /^\|/ && /\| open \|/{bad=1} f && /^\| (192\|193\|194\|191)/{n++} END{ exit (bad \|\| n < 12) }' .planning/v3.31-MILESTONE-AUDIT.md && grep -q 'CLOSE-01 adjacency' .planning/v3.31-MILESTONE-AUDIT.md && grep -q 'CLOSE-01 empty' .planning/v3.31-MILESTONE-AUDIT.md && grep -q 'CLOSE-01 ordering' .planning/v3.31-MILESTONE-AUDIT.md` | ✅ new audit | ⬜ pending |
| 196-02-01 | 02 | 2 | CLOSE-01 (SC4) | T-196-06 / T-196-SC | 195 review findings WR-01/WR-02/WR-03/IN-01/IN-02 fixed red-first; counts 26/19/3/4 and `EXPECTED_SHAS` 8 actions / 10 SHAs preserved | unit (new fixture cells) + lint/format | `node --test test/ci-action-pinning.test.mjs && npx eslint test/ci-action-pinning.test.mjs && npx prettier --check test/ci-action-pinning.test.mjs && grep -q 'function parseUsesRef' test/ci-action-pinning.test.mjs` | ❌ Wave 0 (fixture cells added by this task) | ⬜ pending |
| 196-02-02 | 02 | 2 | CLOSE-01 (SC4) | T-196-05 | WR-04 `matrix.slot` routed through step `env: PROOF_SLOT`; no direct `${{ matrix.slot }}` in run body; closure row 22 line re-measured | unit + YAML/prettier check | `node --test test/ci-action-pinning.test.mjs && npx prettier --check .github/workflows/d89-proof.yml && grep -q 'PROOF_SLOT: ${{ matrix.slot }}' .github/workflows/d89-proof.yml && ! grep -q -- '--slot ${{ matrix.slot }}' .github/workflows/d89-proof.yml && L=$(grep -n 'uses: actions/upload-artifact' .github/workflows/d89-proof.yml \| cut -d: -f1) && grep -q "\| 22 \| .github/workflows/d89-proof.yml \| $L \|" .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md` | ✅ existing | ⬜ pending |
| 196-02-03 | 02 | 2 | CLOSE-01 (SC4) | T-196-07 | 3 CHANGELOG archive links resolve; 195 disposition `open: 0` / `total: 6` all fixed with real fix SHAs | unit + doc check | `node --test test/release-identity.test.mjs test/ci-action-pinning.test.mjs && npx prettier --check CHANGELOG.md test/ci-action-pinning.test.mjs test/release-identity.test.mjs .github/workflows/d89-proof.yml && grep -q '^open: 0$' .planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md && ! grep -q '\| open \|' .planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md` | ✅ (1 pre-existing failure fixed here) | ⬜ pending |
| 196-03-01 | 03 | 3 | CLOSE-01 (SC5) | T-196-08 / T-196-SC | release identity 3.31.0 across package.json, lockfile root + `packages[""]`, REL-01 pin, CHANGELOG first heading; no tag created | unit | `node --test test/release-identity.test.mjs && npx prettier --check CHANGELOG.md test/release-identity.test.mjs && grep -q '^## \[3\.31\.0\]' CHANGELOG.md && test -z "$(git tag --list 'v3.31.0')"` | ✅ pinned literal (`test/release-identity.test.mjs:36`) | ⬜ pending |
| 196-03-02 | 03 | 3 | CLOSE-01 (SC4) | T-196-09 | One chained integrated gate exits 0 at the recorded candidate; audit `## Integrated Gate` filled with observed plain-cell facts | full suite + tooling | `npm test && npm run lint && npm run format:check && npm run build` (+ audit pending-marker and candidate-SHA greps from the task verify) | ✅ | ⬜ pending |
| 196-04-01 | 04 | 4 | CLOSE-01 (SC5) | T-196-10 | Candidate SHA valid (40-hex, package.json 3.31.0), pushed to `origin/main`; no tag yet; post-gate diff `.planning`-only | git check | `CAND=$(sed -nE 's/^\| Candidate SHA \(release-identity commit\) \| ([0-9a-f]{40}) \|$/\1/p' .planning/v3.31-MILESTONE-AUDIT.md) && echo "$CAND" \| grep -qE '^[0-9a-f]{40}$' && git merge-base --is-ancestor "$CAND" origin/main && test -z "$(git tag --list 'v3.31.0')"` | ✅ existing repo state | ⬜ pending |
| 196-04-02 | 04 | 4 | CLOSE-01 (SC5) | T-196-10 | `checkpoint:decision` records the one-way tag/push risk; tagging proceeds only on explicit user Proceed | manual checkpoint | no automated command — checkpoint:decision resolved by explicit user selection of Proceed | ✅ | ⬜ pending |
| 196-04-03 | 04 | 4 | CLOSE-01 (SC5) | T-196-10 / T-196-11 / T-196-12 | annotated tag by explicit SHA; `docker-publish` observed via gh; closure bookkeeping; archive untouched | command/manual | `git cat-file -t v3.31.0`, `git rev-parse 'v3.31.0^{commit}'`, `git ls-remote origin refs/tags/v3.31.0`, `gh run view <id> --json conclusion,jobs` (+ audit/closure greps from the task verify) | ✅ | ⬜ pending |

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
| Checkpoint: approve the one-way annotated tag push (196-04-02) | CLOSE-01 (SC5) | `checkpoint:decision` — requires explicit human approval before a remote-visible, immutable action | Present candidate SHA, tag name `v3.31.0`, and the one-way consequences; proceed only on explicit Proceed selection |
| Annotated tag by explicit SHA + push + `docker-publish` confirmation (196-04-03) | CLOSE-01 (SC5) | Requires remote push + GitHub Actions | `git tag -a v3.31.0 -m "..." <sha> && git push origin v3.31.0`; verify `git ls-remote origin refs/tags/v3.31.0`, then `gh run list --repo jmaillot/Projects-Studio --limit 1` and `gh run view <id> --json conclusion,jobs` shows `docker-publish` success |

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
