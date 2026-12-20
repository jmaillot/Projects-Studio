---
phase: "196"
slug: "campaign-close"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-20"
---

# Phase 196 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| External audit evidence → v3.31 verdict ledger | `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` is read-only external evidence; any write falsifies the campaign record | audit evidence (`NEEDS-VALIDATION.md`) |
| Archived v3.30 evidence → close record | `.planning/milestones/` is byte-identity anchored at `02eefc28`; only additive records at `.planning/` root are allowed | archived planning evidence |
| Git history (commits) → ledger / disposition claims | A ledger or disposition row must not cite RED/fix SHAs or test cells that do not exist | commit SHAs, test cells |
| Scratch worktree (`/tmp/nv2-red`) → working repo state | Temporary pre-fix tree used for red re-observation must leave no traces | git worktree metadata |
| Workflow YAML (`matrix.slot`, `uses:` text) → GitHub Actions shell + pin guard scanner | CI step interpolation into `run:` is an injection sink; YAML layout variants must not hide mutable `uses:` refs or misclassify block scalars | `.github/workflows/*.yml` text |
| Test fixture text → pin guard verdict | Weakened scanner/classifier or invariants would let mutable refs pass | fixture strings, `EXPECTED_SHAS` |
| Release identity surfaces → published release | `package.json`, lockfile root + `packages[""]`, `EXPECTED_VERSION` and CHANGELOG first heading must agree before a candidate is tagged | version fields, CHANGELOG heading |
| Integrated gate ↔ candidate commit | Gate results are only valid for the exact commit they ran on; post-gate code-bearing commits invalidate them | gate counts, exit codes, candidate SHA |
| Local tag → origin remote | A pushed annotated tag is remote-visible and immutable; a wrong target or moved tag corrupts the release record | tag object / target SHA |
| Tag push → CI publish workflow | `v*` tag trigger runs `docker-publish`; the observed run is the only source of the publish claim | GH run id, job conclusions, image tags |
| Closure bookkeeping → archived evidence | Bookkeeping touches only root planning files; archived evidence is byte-identity evidence | REQUIREMENTS / STATE / PROJECT / MILESTONES / ROADMAP |
| npm/pip/cargo package installs | No dependency change in this phase | `package.json` / `package-lock.json` |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-196-01 | Repudiation | `.planning/v3.31-MILESTONE-AUDIT.md` ↔ `.planning/milestones/` / `NEEDS-VALIDATION.md` | high | mitigate | Additive writes only under `.planning/` (`v3.31-MILESTONE-AUDIT.md`); task prohibitions forbid writes under `.planning/milestones/` or the external evidence base. L1 check: `git diff 02eefc28..HEAD -- .planning/milestones/` empty, `git status` on it clean, `NEEDS-VALIDATION.md` mtime 2026-12-14 unchanged | closed |
| T-196-02 | Tampering / Repudiation | Disposition Ledger NV1–NV8 evidence claims | high | mitigate | Every row cites existing git commit SHAs and existing named test files/cells; tracer verify runs all eight named suites. L1 check: 32 short SHAs cited in the NV rows all resolve (`git cat-file -t` = commit), 8 fixed rows, zero `needs-validation` | closed |
| T-196-03 | Tampering | NV2 scratch worktree re-observation | medium | mitigate | Detached worktree at `e1931b75^`, copied current test file only, output captured verbatim in the ledger, worktree removed. L1 check: `/tmp/nv2-red` absent, `git worktree list` shows only the main checkout and the two opencode session worktrees | closed |
| T-196-04 | Tampering | Residual / Follow-up Ledger completeness | medium | mitigate | All 192/193/194 deferred/skipped rows and 191/193/194 out-of-scope observations enumerated with terminal dispositions; three spec-less CLOSE-01 edge rows recorded as flagged assumptions. L1 check: ledger at `.planning/v3.31-MILESTONE-AUDIT.md:41` has 15 rows, 0 open, includes the WR-04 follow-up and archive-repoint rows | closed |
| T-196-05 | Elevation / Tampering | `.github/workflows/d89-proof.yml` proof-slot step | high | mitigate | `matrix.slot` routed through step `env: PROOF_SLOT` (line 57) and quoted `"$PROOF_SLOT"` / `${PROOF_SLOT}` in the run body (lines 60/62); no direct `${{ matrix.slot }}` interpolation in the run body (name/upload-path lines only); SC4 permission/trigger pins green | closed |
| T-196-06 | Tampering | `test/ci-action-pinning.test.mjs` scanner/classifier | high | mitigate | Red-first fixture cells for WR-01/02/03 + IN-01/02; invariant pins preserved — 26/19/3/4 workflow counts, `EXPECTED_SHAS` 8 actions / 10 SHAs, block-scalar/comment discrimination; suite 4/4 green with eslint/prettier clean | closed |
| T-196-07 | Repudiation / Tampering | `CHANGELOG.md` links, `195-REVIEW-DISPOSITION.md`, `195-SEMGREP-CLOSURE.md` | medium | mitigate | `test/release-identity.test.mjs` link sweep verifies relative targets resolve (7/7 with the pin guard); disposition Source cells cite real `git log` SHAs and named fixture cells; closure line citation verified against `grep -n 'uses:'`; no write under `.planning/milestones/` | closed |
| T-196-08 | Tampering / Repudiation | `package.json`, `package-lock.json`, `test/release-identity.test.mjs`, `CHANGELOG.md` (3.31.0) | high | mitigate | `npm version 3.31.0 --no-git-tag-version` updated all manifest/lockfile version fields; REL-01/02/03 suite RED before edits, GREEN after; tag target `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` carries `"version": "3.31.0"` and first heading `## [3.31.0]`; no tag created in plan 196-03 | closed |
| T-196-09 | Repudiation / Tampering | Integrated gate at candidate (3.31.0) | high | mitigate | Single chained gate recorded at candidate `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611`: `npm test` 3921 tests / 3880 pass / fail 0 / 41 skipped exit 0, lint / format:check / build exit 0; post-candidate diff `.planning`-only | closed |
| T-196-10 | Tampering | `git tag -a v3.31.0` target and push | critical | mitigate | Annotated tag created by explicit 40-hex candidate extracted from the audit Integrated Gate row (never HEAD~1/relative ref), gated behind the blocking-human checkpoint:decision; `git cat-file -t v3.31.0` = tag, object `48a70f945a5b5218bc7986a7755af1a41e9088bf`, `v3.31.0^{commit}` == candidate `07c4569c…`, `ls-remote` matches; never moved/reused | closed |
| T-196-11 | Repudiation | Audit `## Publish Record` / `## Release & Tag Facts` (v3.31.0) | high | mitigate | Values recorded verbatim from `git cat-file`/`git ls-remote`/`gh run view --json conclusion,jobs`: run `50509049721` overall `failure` (unrelated e2e job), `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.0`) | closed |
| T-196-12 | Tampering / Repudiation | Closure bookkeeping (v3.31.0) in REQUIREMENTS/STATE/PROJECT/MILESTONES/ROADMAP | medium | mitigate | Scoped edits only; CLOSE-01 traceability and v3.31.0 release rows recorded; archive immutability check against `02eefc28` empty; post-candidate diff `.planning`-only | closed |
| T-196-13 | Tampering | `test/ci-action-pinning.test.mjs` `scanUsesLines` / `parseUsesRef` (WR-02, WR-03, IN-01) | high | mitigate | Red-first fixture cells for multi-line `uses:` fail-closed, `\| # shell` / `\|2-` / `\|+2` block-scalar headers, and quoted ref/comment observed failing before the scanner/parser edits (commit `2373b0b5`, `1a70c4c2`); guard suite 4/4 green, eslint + prettier clean; invariants 26/19/3/4 and 8 action keys preserved | closed |
| T-196-14 | Repudiation | `test/release-identity.test.mjs` REL-01 failure message (WR-01) | medium | mitigate | `EXPECTED_VERSION` const + `rel01Message(expected)` helper (lines 102–109); red-first cell proves the message derives from its input and rejects the stale literal (`rel01Message('9.9.9')`); suite GREEN 7/7 | closed |
| T-196-15 | Repudiation / Tampering | `196-REVIEW-DISPOSITION.md` rows and `.planning/v3.31-MILESTONE-AUDIT.md` IN-02 residual row | high | mitigate | Every `fixed` row cites a real commit (`c63b9ecb`, `2373b0b5`, `1a70c4c2`, `9aa3d2ed`); observed RED recorded; archive-repoint obligation recorded in the residual ledger; CHANGELOG link left resolving; prohibition against unobserved evidence | closed |
| T-196-16 | Tampering / Repudiation | Release identity surfaces (3.31.1) | high | mitigate | `npm version 3.31.1 --no-git-tag-version` updated both lockfile fields atomically; RED observed at the suite before pin/CHANGELOG edits; tag target `c2f78eebb11e575fceea274e814614f39656b541` carries `"version": "3.31.1"` and first heading `## [3.31.1]`; v3.31.0 object unchanged; no tag/push in plan 196-06 | closed |
| T-196-17 | Tampering / Repudiation | Integrated gate at candidate + audit gate record (3.31.1) | high | mitigate | One chained run at candidate `c2f78eebb11e575fceea274e814614f39656b541`: `npm test` 3922 tests / 3881 pass / fail 0 / 41 skipped exit 0, lint / format:check / build exit 0; v3.31.0 candidate row unchanged; post-candidate diff `.planning`-only | closed |
| T-196-18 | Tampering | `git tag -a v3.31.1` target and push | critical | mitigate | Explicit 40-hex candidate from the `### Integrated Gate (v3.31.1)` row (never HEAD~1/relative ref), gated behind the blocking-human checkpoint:decision; `git cat-file -t v3.31.1` = tag, object `7af86b380a9e26fde5064913262e20f21eef8a3c`, `v3.31.1^{commit}` == candidate `c2f78eeb…`, `ls-remote` matches; v3.31.0 untouched | closed |
| T-196-19 | Repudiation | Audit `### Publish Record (v3.31.1)` / `### Release & Tag Facts (v3.31.1)` | high | mitigate | Values recorded verbatim: run `50536312944` overall `failure` (unrelated e2e job), `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.1`) | closed |
| T-196-20 | Tampering / Repudiation | Gap-closure bookkeeping (v3.31.1) + CLOSE-01 traceability | medium | mitigate | Scoped edits only; ticked CLOSE-01 + Complete, `## Gap closure (v3.31.1)` recorded, ROADMAP 7/7 then 10/10, audit v3.31.0 candidate row unchanged; archive immutability check empty; post-candidate diff `.planning`-only | closed |
| T-196-21 | Tampering | `test/ci-action-pinning.test.mjs` `scanUsesLines` key-spelling bypass (WR-04) | high | mitigate | Red-first fixture cells (`uses :`, `"uses":`, `'uses':`, `run : \|`, `"run": \|`, split hardened forms) observed RED before the regex edits (commit `18517b3c` red, `9aa3d2ed` fix, `0169a2e9` split fixtures); `USES_LINE`/`USES_SPLIT`/`BLOCK_HEADER` (lines 65–67) accept optional whitespace before the colon and quoted keys with the `(?:^\|\s)` anchor; guard suite 4/4 green, eslint + prettier clean; invariants 26/19/3/4 and 8 action keys preserved; flow-style `{ uses: ... }` not-enforced limitation documented (suite header + residual ledger) | closed |
| T-196-22 | Repudiation | `196-REVIEW-DISPOSITION.md` WR-04 row and `.planning/v3.31-MILESTONE-AUDIT.md` WR-04 follow-up row | high | mitigate | Disposition row cites real commit `9aa3d2ed` (`git cat-file -t` = commit); observed RED recorded; flow-mapping limitation documented in the suite header and mirrored in the residual ledger (`deferred`); prior five rows left byte-identical; ledger closed `open: 0 / total: 6` | closed |
| T-196-23 | Tampering / Repudiation | Release identity surfaces (3.31.2) | high | mitigate | `npm version 3.31.2 --no-git-tag-version` updated both lockfile fields atomically; RED observed at the suite before pin/CHANGELOG edits; tag target `62378ea664ce3f610258ab11857826cabf0abbd4` carries `"version": "3.31.2"` and first heading `## [3.31.2]`; v3.31.0 / v3.31.1 objects unchanged; no tag/push in plan 196-09 | closed |
| T-196-24 | Tampering / Repudiation | Integrated gate at candidate + audit gate record (3.31.2) | high | mitigate | One chained run at candidate `62378ea664ce3f610258ab11857826cabf0abbd4`: `npm test` 3922 tests / 3881 pass / fail 0 / 41 skipped exit 0, lint / format:check / build exit 0; v3.31.0 / v3.31.1 candidate rows unchanged; post-candidate diff `.planning`-only | closed |
| T-196-25 | Tampering | `git tag -a v3.31.2` target and push | critical | mitigate | Explicit 40-hex candidate from the `### Integrated Gate (v3.31.2)` row (never HEAD~1/relative ref), gated behind the blocking-human checkpoint:decision; `git cat-file -t v3.31.2` = tag, object `f08052529011304e222fa6cd84f7319bbd82b2c8`, `v3.31.2^{commit}` == candidate `62378ea6…`, `ls-remote` matches; v3.31.0 / v3.31.1 untouched | closed |
| T-196-26 | Repudiation | Audit `### Publish Record (v3.31.2)` / `### Release & Tag Facts (v3.31.2)` | high | mitigate | Values recorded verbatim: run `50546483169` overall `failure` (unrelated e2e job), `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.2`) | closed |
| T-196-27 | Tampering / Repudiation | Gap-closure bookkeeping (v3.31.2) + CLOSE-01 traceability | medium | mitigate | Scoped edits only; ticked CLOSE-01 + Complete, `## Gap closure (v3.31.2)`, STATE 26/26, ROADMAP 10/10 Complete + `Release (patch)` lines + ticked plans in both Plans list and wave entries, MILESTONES/PROJECT v3.31.2 mentions, v3.31.0/v3.31.1 audit candidate rows unchanged; archive immutability check empty; post-candidate diff `.planning`-only | closed |
| T-196-SC | Tampering | npm/pip/cargo package installs | high | mitigate | No package install or dependency change across plans 196-01..196-10 — `npm version --no-git-tag-version` rewrites version fields only; `npx eslint`/`prettier` are pre-existing devDependencies; lockfile dependency entries untouched; `dependencies` = `@office-kit/xlsx`, `pg`, `web-push` unchanged vs `02eefc28` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*
*Register authored at plan time: yes (all 10 PLAN files carry a `<threat_model>` block; 27 unique T-196-01..27 threats + the shared T-196-SC row).*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-196-01 | T-196-21 (residual edge) | YAML flow-style `{ uses: ... }` mappings are not scanned by the pin guard — documented not-enforced limitation in the `test/ci-action-pinning.test.mjs` suite header and the `.planning/v3.31-MILESTONE-AUDIT.md` Residual / Follow-up Ledger (disposition `deferred`); the repository's 26 `uses:` refs are block-style and pinned | Recorded by plan 196-08 (user-selected WR-04 disposition) | 2026-12-19 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-20 | 28 | 28 | 0 | gsd-execute-phase orchestrator (L1 grep-depth verification; register authored at plan time, ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-20
