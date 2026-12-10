---
phase: "170"
slug: "integrated-qualification-gate-closure"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-10"
---

# Phase 170 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `node --test` (Node's built-in test runner, Node v24.21.0 / sqlite 3.53.4) |
| **Config file** | none — glob and runner flags live in `package.json:21` (`npm test` script) |
| **Quick run command** | `node --test test/qualify-gate-tools.test.mjs` (84 cases, ~4.3 s measured) |
| **Full suite command** | `npm test` (~562 s measured at the candidate: 3576 tests / 18 suites); gate command: `node scripts/qualify/gate.mjs --run --allowance .planning/phases/170-integrated-qualification-gate-closure/evidence/skip-allowance.txt --candidate <sha> --out .planning/phases/170-integrated-qualification-gate-closure/170-GATE.md --manifest .planning/phases/170-integrated-qualification-gate-closure/evidence/170-EVIDENCE-MANIFEST.jsonl --receipt .planning/phases/170-integrated-qualification-gate-closure/evidence/gate-receipt.txt` |
| **Estimated runtime** | ~4.3 s quick / ~27 s per-wave hygiene (`npm run lint && npm run format:check && npm run build`) / ~600 s full gate (`npm test` alone measured 562 s) |

Lint/format witnesses: `npm run lint` / `npm run format:check` — the format gate is tree-wide `prettier --check .` (`scripts/qualify/gate.mjs:125-130`); a scoped check is not the gate.

---

## Sampling Rate

- **After every task commit:** Run `node --test test/qualify-gate-tools.test.mjs` (or the task's own suite, e.g. `node --test test/pass-token.test.mjs`)
- **After every plan wave:** Run `npm run lint && npm run format:check && npm run build` (~27 s measured)
- **Before `/gsd-verify-work`:** the full instrument run once at the final candidate — `node scripts/qualify/gate.mjs --run …` (~600 s), which itself executes `npm test`
- **Max feedback latency:** ~600 s (the gate); ~30 s for per-wave hygiene gates

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 170-01-01 | 01 | 1 | QUAL-01 | T-170-01 / — | format repair only via `npx prettier --write`; whitespace-stripped sha256 must equal HEAD (no semantic change hidden in the repair) | unit | `npx prettier --check test/pass-token.test.mjs && node --test test/pass-token.test.mjs` | ✅ | ✅ green |
| 170-01-02 | 01 | 1 | QUAL-01 | T-170-01 / — | tree-wide format witness (`prettier --check .`), never a scoped check; suite count 23/23 guards semantics | unit | `npm run format:check && node --test test/pass-token.test.mjs test/webhook-routes.test.mjs` | ✅ | ✅ green |
| 170-01-03 | 01 | 2 | QUAL-01 | T-170-02 / — | HARD-01 structural pin preserved verbatim (comment/`*` exclusions added, count message unchanged — no pin deletion) | unit | `node --test test/pass-token.test.mjs && npm run format:check` | ✅ | ✅ green |
| 170-02-01 | 02 | 1 | QUAL-01 | T-170-03 / — | four release-identity surfaces moved only by `npm version 3.26.0 --no-git-tag-version` (D-121-5); stale-3.25.10 tree sweep | unit | `node -e '…four-surface check…' && node --test test/release-identity.test.mjs` | ✅ | ✅ green |
| 170-02-02 | 02 | 1 | QUAL-01 | T-170-04 / — | skip allowance reconciled with `reconcileWithAllowance` against the sealed 33-name reference: 34 names, digest `7b68e6aa…`, ok true, added 2, removed 1 | unit | `node --input-type=module -e "reconcileWithAllowance probe per 170-02-PLAN.md"` | ✅ | ✅ green |
| 170-02-03 | 02 | 1 | QUAL-01 | T-170-05 / — | all 8 review-disposition rows cite a commit SHA or specific reason; row arithmetic asserted (0 open, 2 fixed, 6 skipped) | unit | `node -e "169-REVIEW-DISPOSITION row check per 170-02-PLAN.md" && grep -qF '12 → 13' .planning/phases/169-webhook-hardening-broken-windows-disposition/169-01-SUMMARY.md` | ✅ | ✅ green |
| 170-03-01 | 03 | 1 | QUAL-01 | T-170-07 / — | preflight clean, candidate pinned at HEAD (40-hex), sealed 167 tree digested (1,273 files, digest `1bfb3fbc…`), non-planning tree clean | integration | `node --input-type=module -e "preflightProblems probe per 170-03-PLAN.md" && sha256sum .planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.sha256` | ✅ | ✅ green |
| 170-03-02 | 03 | 1 | QUAL-01 | T-170-08 / — | gate runs once with explicit write targets (`--out/--manifest/--receipt`, no `--allow-archive-write`); exactly one gate row at the candidate | integration | `node scripts/qualify/gate.mjs --run --allowance … --candidate "$(git rev-parse HEAD)" --out … --manifest … --receipt …` | ✅ | ✅ green |
| 170-03-03 | 03 | 1 | QUAL-01 | T-170-06 / — | verdict judged from the persisted row (exit 0, allGreen, D-06 EMPTY, digest, allowance, refrozen); sealed tree byte-identical post-run (`cmp`); candidateSha still describes HEAD | integration | `node -e "GATE_ROW_OK judge per 170-03-PLAN.md" && cmp .planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.sha256 .planning/phases/170-integrated-qualification-gate-closure/evidence/sealed-167-evidence.post.sha256` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky — all nine rows above ran before this file was written; each task's full `<automated>` probe lives in its plan (`170-01-PLAN.md`, `170-02-PLAN.md`, `170-03-PLAN.md`).*

---

## Wave 0 Requirements

- [x] Prettier repair (`npm run format:check` red on two Phase-169 test files) — closed by plan 170-01 (tree-wide green before the candidate was pinned)
- [x] `170-DECISION-Q1.md` — the D-05 re-freeze decision record with the +48 accounting — closed by plan 170-04
- [x] Pre/post sealed-tree digests (`sealed-167-evidence.sha256` / `.post.sha256`, 1,273 files) — closed by plan 170-03

*No new framework, fixture or test file is needed — existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| git-tag push and `docker-publish` job confirmation | QUAL-01 (release column) | Not automatable from a local shell — the GitHub Actions run must complete remotely before its verdict can be read | Owned by plan 170-06: `git tag -a v3.26 -m "…" <commit>` and `git push origin v3.26`, then confirm via `gh run list --repo jmaillot/Projects-Studio --limit 1` that `docker-publish` succeeded |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 170s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending — validation sign-off belongs to `/gsd-validate-phase`; this file stays `status: draft` / `nyquist_compliant: false` until that step runs.
