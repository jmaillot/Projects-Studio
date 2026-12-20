# 195-SEMGREP-CLOSURE.md — 26 semgrep accepted-risk rows closed (record, not a run)

```
Status: RECORD-ONLY. This note records the Phase 195 pinning closure; it runs
nothing, dispatches nothing, and manufactures no scan.
authoredAt: 2026-12-19T09:04:29Z
```

## Provenance

- **Archived source:** `.planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md` (plan 190-06 triage, v3.30 campaign close).
- **Scan identity:** `scan_sha: 91054854ac4d70637ad833cc83a4b37f29edd2d5`, `results: 91` (semgrep 1.189.0, `--config auto`, exit 0).
- **Closed rows:** 1–26 — the 26 `yaml.github-actions.security.github-actions-mutable-action-tag` results dispositioned `accepted-risk` in the archived triage (verdict line: 91 results / 26 accepted-risk). Rows 27–91 are out of this closure's scope.
- **Locator provenance:** the file:line pairs below were re-measured at the post-pin tree (Phase 195, plan 195-01, commit `f6469fa9`) — the pin edit replaced only the `@vN` suffix on the `uses:` lines, so every archived row's line locator is unchanged and the paired pinned value is what now sits at that exact line.

## Non-edit statement

Nothing under `.planning/milestones/` was modified by Phase 195. The archived v3.30 triage file is byte-identical against the pre-plan baseline:

```
git diff --exit-code 02eefc28c733bcdd7aa48264eca7049666f77c2e -- .planning/milestones/v3.30-phases/190-campaign-close/evidence/semgrep-triage.md
```

exits 0 with no output at the closure time recorded above (explicit revision range, so a committed change to the archived file is caught, not just a working-tree edit). This record and its table are the entire write surface of the closure — annotate, not rewrite.

## Closure table — rows 1–26

Guard test for every row: `test/ci-action-pinning.test.mjs` (asserts every `uses:` reference is `action@<40-hex SHA> # vX.Y.Z` and every action@SHA pair is in the 10-entry `EXPECTED_SHAS` allow-list).

| # | File | Line | Old mutable ref | Pinned action@SHA # version | Guard test |
|---|------|------|-----------------|-----------------------------|------------|
| 1 | .github/workflows/ci.yml | 28 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 2 | .github/workflows/ci.yml | 29 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 3 | .github/workflows/ci.yml | 43 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 4 | .github/workflows/ci.yml | 44 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 5 | .github/workflows/ci.yml | 52 | `actions/upload-artifact@v7` | `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` | test/ci-action-pinning.test.mjs |
| 6 | .github/workflows/ci.yml | 68 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 7 | .github/workflows/ci.yml | 69 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 8 | .github/workflows/ci.yml | 77 | `actions/upload-artifact@v7` | `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` | test/ci-action-pinning.test.mjs |
| 9 | .github/workflows/ci.yml | 88 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 10 | .github/workflows/ci.yml | 143 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 11 | .github/workflows/ci.yml | 146 | `docker/login-action@v3` | `docker/login-action@c94ce9fb468520275223c153574b00df6fe4bcc9 # v3.7.0` | test/ci-action-pinning.test.mjs |
| 12 | .github/workflows/ci.yml | 154 | `docker/metadata-action@v5` | `docker/metadata-action@c299e40c65443455700f0fdfc63efafe5b349051 # v5.10.0` | test/ci-action-pinning.test.mjs |
| 13 | .github/workflows/ci.yml | 164 | `docker/build-push-action@v6` | `docker/build-push-action@10e90e3645eae34f1e60eeb005ba3a3d33f178e8 # v6.19.2` | test/ci-action-pinning.test.mjs |
| 14 | .github/workflows/ci.yml | 186 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 15 | .github/workflows/ci.yml | 189 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 16 | .github/workflows/ci.yml | 198 | `actions/upload-artifact@v7` | `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` | test/ci-action-pinning.test.mjs |
| 17 | .github/workflows/ci.yml | 221 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 18 | .github/workflows/ci.yml | 224 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 19 | .github/workflows/ci.yml | 245 | `actions/upload-artifact@v7` | `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` | test/ci-action-pinning.test.mjs |
| 20 | .github/workflows/d89-proof.yml | 45 | `actions/checkout@v7` | `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` | test/ci-action-pinning.test.mjs |
| 21 | .github/workflows/d89-proof.yml | 48 | `actions/setup-node@v7` | `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0` | test/ci-action-pinning.test.mjs |
| 22 | .github/workflows/d89-proof.yml | 68 | `actions/upload-artifact@v7` | `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2` | test/ci-action-pinning.test.mjs |
| 23 | .github/workflows/pages.yml | 25 | `actions/checkout@v4` | `actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0` | test/ci-action-pinning.test.mjs |
| 24 | .github/workflows/pages.yml | 26 | `actions/setup-node@v4` | `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0` | test/ci-action-pinning.test.mjs |
| 25 | .github/workflows/pages.yml | 34 | `actions/upload-pages-artifact@v3` | `actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3.0.1` | test/ci-action-pinning.test.mjs |
| 26 | .github/workflows/pages.yml | 46 | `actions/deploy-pages@v4` | `actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4.0.5` | test/ci-action-pinning.test.mjs |

Annotate-only (plan 196-02): row 22's line locator was re-measured after the WR-04 fix routed `matrix.slot` through a step-level `env: PROOF_SLOT` indirection in `.github/workflows/d89-proof.yml`, which shifted the `actions/upload-artifact` step from line 66 to line 68 (rows 20 and 21 unchanged at 45 and 48). No scan was re-run and no pin was changed; nothing under `.planning/milestones/` was touched.

## SHA resolution provenance

All 10 pinned SHAs were resolved on 2026-12-19 via `git ls-remote` against the upstream action repositories and cross-checked with the GitHub REST API; all 10 tags are lightweight (the tag points directly at the commit SHA, so the pinned value is the exact commit the tag named at resolution time). Pages keeps its current v4/v3 majors; ci.yml and d89-proof.yml keep their v7/v3/v5/v6 majors — pinning upgraded nothing.

The `v*` tag trigger (`.github/workflows/ci.yml:6`, `    tags: ['v*']`) and the docker-publish tag gate (`.github/workflows/ci.yml:136`, `    if: startsWith(github.ref, 'refs/tags/v')`) are preserved byte-identically, as are the permissions blocks in all three workflows; both are asserted by the guard suite (SC4 test).

## Release sequencing note

Phase 195 makes no `package.json` version bump and creates/pushes no git tag — the release sequence is owned by Phase 196. (This defers AGENTS.md's code-bearing-push tagging rule to the Phase 196 release commit.)

## Known pre-existing failure carve-out

`test/release-identity.test.mjs:77-93` fails at HEAD because archive commit `b6cfeef4` moved `.planning/v3.30-MILESTONE-AUDIT.md` under `.planning/milestones/` without updating three `CHANGELOG.md` links (documented at `.planning/STATE.md` blockers and `.planning/phases/191-postgresql-transaction-semantics/deferred-items.md:4`). This failure is pre-existing, out of scope for Phase 195, and NOT fixed here; no `CHANGELOG.md` edit was made. The Phase 195 gate runs the focused suites (`test/ci-action-pinning.test.mjs`, `test/proxy-docs-pin.test.mjs`, `test/compose-config.test.mjs`), lint, and format:check instead of a full `npm test` exit-0 gate.
