# Phase 196: Campaign Close - Research

**Researched:** 2026-12-19
**Domain:** Milestone closure — 8-row verdict ledger, code-review disposition, release identity + explicit-SHA tag/publish, integrated gate
**Confidence:** HIGH

> No `196-CONTEXT.md` exists for this phase. This research is constrained by the ROADMAP success criteria (SC1–SC5), `REQUIREMENTS.md` CLOSE-01, the repo's `AGENTS.md` release-tagging rule, and the locked release precedent from v3.30 (`190-07`/`190-13`/`190-14`/`190-17`).

## Summary

Phase 196 is a **bookkeeping-and-release phase with almost no product code**. Every one of the eight needs-validation leads NV1–NV8 was closed `fixed` during phases 191–194 with a named regression test and (for seven of eight) a separate recorded red-first commit. CI pinning (CI-01/CI-02) is closed in Phase 195 with `test/ci-action-pinning.test.mjs` (26 pinned `uses:` references across 3 workflows; `EXPECTED_SHAS` allow-list 8 actions / 10 SHAs). What Phase 196 must actually *do* is:

1. Write the **8-row verdict ledger** (`NV1`–`NV8`, all `fixed`, zero `needs-validation`) in a v3.31 close record, citing each lead's named regression test and red-first evidence. `[VERIFIED: ROADMAP.md:138-146 SC1–SC5; REQUIREMENTS.md:38 CLOSE-01]`
2. **Close the one red-first evidence gap**: NV2's named tests (`test/compose-config.test.mjs:80` and `:94`) were added inside the same commit as the fix (`e1931b75`, `fix(192-01): default compose TRUST_PROXY to false (NV2)`), with no separate persisted RED commit. SC2 requires every `fixed` lead to ship a named test that fails without its fix with red-then-green evidence recorded — so the close must re-observe and record NV2's RED evidence (e.g. against the pre-fix tree using `e1931b75^`'s `docker-compose.yml` with the current test file) or record the detailed pre-fix observation. `[VERIFIED: git show --stat e1931b75; git show e1931b75^:docker-compose.yml]`
3. **Disposition the 6 open 195-REVIEW findings** (WR-01..WR-04, IN-01, IN-02) so every review ledger on the milestone diff is at zero open or documented rationale (SC4). WR-01/02/03/IN-01/IN-02 are guard-suite robustness fixes inside `test/ci-action-pinning.test.mjs`; WR-04 is a real `.github/workflows/d89-proof.yml:58-60` `${{ matrix.slot }}` shell-interpolation hardening (same class `ci.yml` already fixed). `[VERIFIED: .planning/phases/195-ci-supply-chain-pinning/195-REVIEW-DISPOSITION.md open: 6 total: 6]`
4. **Fix the three broken CHANGELOG links** (`CHANGELOG.md:18,28,39` point at `.planning/v3.30-MILESTONE-AUDIT.md`, moved to `.planning/milestones/v3.30-MILESTONE-AUDIT.md` by archive commit `b6cfeef4`). SC4 requires `npm test` to exit 0 with 0 fail; `test/release-identity.test.mjs:77-94` fails on those three targets today. The pre-existing carve-out carried by phases 191–195 must now be **closed, not carried**. `[VERIFIED: test/release-identity.test.mjs:77-94; CHANGELOG.md:18,28,39; STATE.md:130]`
5. **Release identity bump 3.30.2 → 3.31.0 red-first** — `npm version 3.31.0 --no-git-tag-version` writes `package.json` + `package-lock.json` root + `packages[""]`; update the REL-01 literal `'3.30.2'` in `test/release-identity.test.mjs:36`; insert the new `## [3.31.0]` first CHANGELOG heading. RED first (test fails with version mismatch), then fix, then GREEN. `[VERIFIED: package.json:3; test/release-identity.test.mjs:34-54]`
6. **Run the integrated gate at the candidate** (`npm test`, `npm run lint`, `npm run format:check`, `npm run build` all exit 0 — one chained run at the tagged candidate; run again if any fix commits land after). `[VERIFIED: package.json:12,20,21,26]`
7. **Tag and publish**: annotated `v3.31.0` tag by explicit commit SHA (never `HEAD~1`), push `main` and the tag, confirm `docker-publish` success with `gh run list`/`gh run view`, record the run conclusion honestly (overall run may be `failure`/`cancelled` via the unrelated e2e job while `docker-publish` succeeded — v3.30.1 / v3.30.2 precedent). `[VERIFIED: AGENTS.md:5-49; .github/workflows/ci.yml:6,134-136]`
8. **Close the bookkeeping**: flip `CLOSE-01` in `.planning/REQUIREMENTS.md`, update `.planning/STATE.md` (Close Baseline v3.31), `.planning/PROJECT.md`, `.planning/MILESTONES.md`, `.planning/ROADMAP.md` progress row, and record the 192/193/194 deferred rows plus 191's out-of-scope observation in a Phase 196 residual/follow-up disposition table.

**Primary recommendation:** Plan Phase 196 in **4 plans / 4 sequential waves** (same shape as v3.30's close: audit-ledger, review-fixes, release, seal) — (1) write the v3.31 milestone audit/close record with the 8-row ledger + NV2 red-evidence re-observation + residual disposition ledger; (2) close the 195 review findings red-first (guard tests + `d89-proof.yml` env indirection) and fix the 3 CHANGELOG links; (3) release-identity bump 3.31.0 red-first + CHANGELOG entry; (4) single integrated gate at the candidate → push main → annotated tag `v3.31.0` by explicit SHA → push tag → confirm `docker-publish` → close REQUIREMENTS/STATE/PROJECT/MILESTONES/ROADMAP. Do **not** create a new test for the daily suite except inside `test/ci-action-pinning.test.mjs` / `test/release-identity.test.mjs`; no new external packages.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| 8-row verdict ledger NV1–NV8 (terminal verdicts, named tests, red-first evidence) | Planning artifacts (`.planning/`) | — | The ledger is the milestone decision record; evidence is already in phase artifacts (`191..194-VERIFICATION.md`, `*-SUMMARY.md`, test suites) |
| Residual / deferred review disposition (192/193/194 deferred rows + 191 observation) | Planning artifacts (`.planning/phases/196-campaign-close/` ledger) | — | Explicitly queued "for Phase 196 ledger" in 191-02/193-04/194-05 SUMMARYs and 194-REVIEW-DISPOSITION |
| 195 review-finding closure (WR-01..04, IN-01/IN-02) | Test tier (`test/ci-action-pinning.test.mjs`) + CI workflow tier (`.github/workflows/d89-proof.yml`) | — | Guard-suite scanner robustness lives in the test; WR-04 is a workflow `run:` shell-interpolation hardening |
| CHANGELOG link repair | Repo docs (`CHANGELOG.md`, root) | Test tier (`test/release-identity.test.mjs`) | Root-relative link targets are asserted by REL link sweep; only the root `CHANGELOG.md` is edited (never `.planning/milestones/`) |
| Release identity bump | Repo manifests (`package.json`, `package-lock.json`) + `CHANGELOG.md` + test pin (`test/release-identity.test.mjs:36`) | — | Four version surfaces pinned by REL-01..03; `npm version --no-git-tag-version` avoids lockfile split-brain |
| Integrated gate | Build/test tooling (Node `node:test`, eslint, prettier, vite) | — | SC4; single chained run at the tagged candidate |
| Tag + Docker publish | Git (annotated tag, explicit SHA) + GitHub Actions (`docker-publish` job in `ci.yml`) | GitHub CLI (`gh run`) | AGENTS.md tagging rule; `v*` tag trigger (`ci.yml:6`) gates `docker-publish` (`ci.yml:136`) |
| Milestone close bookkeeping | Planning artifacts (`.planning/REQUIREMENTS.md`, `STATE.md`, `PROJECT.md`, `MILESTONES.md`, `ROADMAP.md`) | — | SC5; flip CLOSE-01, record publish facts |

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CLOSE-01 | an 8-row verdict ledger records for each lead NV1–NV8 its terminal verdict (fixed / accepted-risk), evidence cited (named test or observed check), and no lead remains `needs-validation`; every fixed lead ships with a named regression test that fails without the fix, and the close runs the integrated gate and release sequence | Ledger rows + named tests + red-first commit SHA map below (all 8 leads `fixed`); NV2 red-evidence re-observation gap; 195 review disposition closure; CHANGELOG-link fix; release-identity bump red-first; explicit-SHA tag + `docker-publish` confirmation; closure records |

**All 8 leads are terminal `fixed`** — no lead is `accepted-risk`:

| Row | Lead fingerprint | Phase | Verdict | RED commit | Fix commit(s) | Named regression test(s) | Status |
|-----|------------------|-------|---------|------------|---------------|--------------------------|--------|
| NV1 | `db-adapter.mjs:pgTx.scope-bypass` | 191 | fixed | `19e6368a` (test(191-01)) | `d1ef1b8a` | `test/pg-tx-semantics.test.mjs:96` `NV1: mid-tx throw rolls back every module-level facade write on live pg`; `:145` `NV1: concurrent tx bodies do not interleave (ambient write invisible until commit)` — live-PG opt-in (`PG_LIVE=1`), UAT 5/5 passed | fixed |
| NV6 | `server.js:db.tx.put-revision-guard-nonatomic` | 191 | fixed | `c211c1d8` (test(191-02)) | `3ba51cd2` | `test/pg-tx-semantics.test.mjs:348` `NV6: concurrent same-revision doc PUTs elect one winner`; `:40` `NV6: retrying a stale revision is refused idempotently without side effects` — deterministic via external `for update` row lock | fixed |
| NV2 | `docker-compose.yml:services.projects.trust-proxy-default-shared-network` | 192 | fixed | **none separate — see gap below** (`e1931b75` includes fix + tests) | `e1931b75` (+ docs `a8b01afd`/`0d0924a9`, pins `c82db438`) | `test/compose-config.test.mjs:80` `compose defaults TRUST_PROXY to false (explicit opt-in, NV2)`; `:94` `docker compose config renders TRUST_PROXY as "false" with the variable unset (NV2)`; `test/proxy-docs-pin.test.mjs:27,38,46,62` | fixed (RED evidence to re-observe in 196) |
| NV5 | `server.js:clientIp.trust-proxy-first-xff-throttle-key` | 192 | fixed | `3f3166b6`, `2e461d7c` (test(192-01/192-02)) | `e94fb138`, `36e6f88a` | `test/proxy-client-identity.test.mjs:96` `NV5: rotating the left-most X-Forwarded-For hop cannot evade the signup throttle under TRUST_PROXY`; `:280` `NV5: rotating X-Forwarded-For cannot evade the 2FA enable account budget`; `:323` `NV5: rotating X-Forwarded-For cannot evade the 2FA login account budget`; `:127` hop semantics | fixed |
| NV3 | `helpers.js:av.member-color-raw-style` | 193 | fixed | `6982081c`, `52c470df`, `e606049c` (test(193-01/193-04)) | `0a5ccdc2`, `3c6bf070`, `0d88ad7c`, `285d963f` | `test/nv3-member-color.test.mjs:62,97,125,160,191,213,245,283,328,373,470,509` (suite) — e.g. `:62` `NV3 server write: admin doc PUT with malicious member c stores a safe hex colour`, `:125` `NV3 client: av() never breaks out of style or injects markup` | fixed |
| NV8 | `server.js:oidcStart.redirectUri-request-derived` | 193 | fixed | `1a7b04b6` (test(193-02)) | `13c6042c` | `test/nv8-oidc-redirect.test.mjs:20` `NV8 boot gate: OIDC_ENABLED without APP_URL refuses to start and names both variables`; `:54` positive control; `:76` gate placement; `:101` no-fire | fixed |
| NV4 | `scripts/qualify/gate.mjs:buildGateRow` | 194 | fixed | `07327825`, `d7e3003d` (test(194-01/194-03)) | `9d38c8ec`, `d9c3dd0f`, `b9b4bb4e` | `test/nv4-gate-tree-binding.test.mjs:36` `NV4 red-first: a clean sealed tree binds and a drifted working tree refuses`; `:61` placement; `:70` drift boundaries; `:142` fabricated SHA; `:311` seal binding; `:442` placement; `:568` archive guard | fixed |
| NV7 | `server.js:deliverWebhook.claim-stale-attempt-overlap` | 194 | fixed | `a00ad930`, `cf2cebc8`, `37285ba5` (test(194-02/194-04/194-06)) | `c8a18c3b`, `296bb4c0`, `160096a3` | `test/nv7-webhook-overlap.test.mjs:131` `NV7 delayed fetch: a second concurrent pass cannot re-claim or double-send an in-flight delivery`; `:157` test-send route; `:188` queued-pass-ahead; `:224` 500-delayed outcome; `:285` ordering; `:312` source pins | fixed |

## Standard Stack

### Core (no new packages — zero dependencies installed)

| Tool | Observed version | Purpose in Phase 196 | Why standard for this repo |
|------|------------------|----------------------|----------------------------|
| Node.js built-in `node:test` + `node:assert/strict` | node `v24.21.0` (`engines.node >=24`) | Runs the existing suites via `npm test` (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) | Zero-dependency test infra used by every existing phase (`package.json:21`; 257 `test/*.test.mjs` files) |
| npm CLI | `11.19.0` | `npm version 3.31.0 --no-git-tag-version` (writes both lockfile version fields), `npm test`, `npm run lint`, `npm run format:check`, `npm run build` | Locked D-121-5 bump mechanic: `npm version --no-git-tag-version` avoids the package-lock split-brain class |
| git | `2.53.0` | Commit, push, annotated tag by explicit SHA, `cat-file -t`, `rev-parse 'v3.31.0^{commit}'`, `ls-remote` | Release facts verification recipe from 190-14/190-17 |
| GitHub CLI (`gh`) | `2.107.0`, authenticated as `jmaillot` (scopes incl. `repo`) | `gh run list --repo jmaillot/Projects-Studio --limit 1`, `gh run view <run> --json …` to confirm `docker-publish` | AGENTS.md rule 5 |
| Existing dev tooling (no install) | `eslint .`, `prettier --check .`, `vite build` (`prebuild` runs `node scripts/i18n-scan.mjs`) | Integrated gate (SC4) | Already in `package.json` scripts |
| Docker (optional) | `29.10.2` | Only needed if re-running the docker-gated `test/compose-config.test.mjs:94` cell for NV2 red evidence | Present locally; the cell skips gracefully on `ENOENT` otherwise |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| — | — | None required — Phase 196 adds no dependency and touches no new surface | — |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| — (no choice exists in this phase) | — | Phase 196 is a close/release phase; all libraries are already pinned in `package.json`. Introducing anything new would violate "no new packages" close discipline and trigger a Package Legitimacy Audit for no benefit. |

**Installation:** none — zero new packages. Do **not** run `npm install <new-pkg>`.

**Version verification:** Observed in this session via shell: `node v24.21.0`, `npm 11.19.0`, `git 2.53.0`, `docker 29.10.2`, `gh 2.107.0`; `package.json:3` `"version": "3.30.2"`. `[VERIFIED: shell probes, 2026-12-19]`

## Package Legitimacy Audit

**No external package is installed by Phase 196.** The phase edits repository files only (`package.json` version field, `package-lock.json` version fields, `CHANGELOG.md`, `test/release-identity.test.mjs`, `test/ci-action-pinning.test.mjs`, `.github/workflows/d89-proof.yml`, `.planning/*`). No `gsd_run query package-legitimacy check` call is required and no `checkpoint:human-verify` install gate is needed.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| — (none) | — | — | — | — | — | — |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
 Phase artifacts (191..195)            needs-validation evidence base
  VERIFICATION / SUMMARY / REVIEW       ~/security-audit-skill/…/NEEDS-VALIDATION.md (READ-ONLY)
        │                                        │
        └──────────────┬─────────────────────────┘
                       ▼
        ┌──────────────────────────────────────────────┐
        │  .planning/v3.31-MILESTONE-AUDIT.md  (new)   │
        │   · 8-row ledger NV1–NV8 (all fixed)         │
        │   · red-first SHAs + named test cells        │
        │   · residual/deferred disposition table      │
        │   · Semgrep closure pointer (195)            │
        │   · Requirements traceability (CLOSE-01)     │
        │   · Integrated Gate table (candidate SHA)    │
        │   · Release & Tag Facts + Publish Record     │
        └──────────────────────────────────────────────┘
                       ▲                          ▲
                       │                          │
   ┌───────────────────┴───────────┐   ┌──────────┴──────────────────┐
   │ Review closure (195 6 open)   │   │ Release identity bump       │
   │  test/ci-action-pinning.test  │   │  package.json version        │
   │  .github/workflows/d89-proof  │   │  package-lock (root+[ ])     │
   │  CHANGELOG link fix (3 links) │   │  test/release-identity :36   │
   └───────────────────┬───────────┘   │  CHANGELOG first heading     │
                       │               └──────────────┬──────────────┘
                       ▼                              ▼
              RED→GREEN commit                RED→GREEN commit
                       │                              │
                       └──────────────┬───────────────┘
                                      ▼
                       ┌──────────────────────────────┐
                       │  Integrated gate (1 chained)  │
                       │  npm test (0 fail)            │
                       │  npm run lint                 │
                       │  npm run format:check         │
                       │  npm run build                │
                       └──────────────┬───────────────┘
                                      ▼
                    git push origin main  (candidate commit)
                                      ▼
        git tag -a v3.31.0 -m "<summary>" <explicit-candidate-SHA>
                                      ▼
                    git push origin v3.31.0   ──► GitHub Actions
                                      │            ci.yml:6 `tags: ['v*']`
                                      │            ci.yml:136 docker-publish if
                                      ▼            `startsWith(github.ref,'refs/tags/v')`
                     gh run list / gh run view
                     confirm docker-publish conclusion
                                      ▼
                 Close bookkeeping: REQUIREMENTS CLOSE-01 [x],
                 STATE, PROJECT, MILESTONES, ROADMAP progress row
```

Requirements for a good diagram: entry points (phase artifacts, NEEDS-VALIDATION read-only), processing stages (ledger → review closure → bump → gate → tag → confirm → bookkeeping), decision points (tag target = candidate vs seal; 195 findings fix vs defer), external boundary (GitHub Actions `docker-publish`, `gh`), arrows follow the primary flow from evidence to publish confirmation.

### Recommended Project Structure

```
.planning/
├── v3.31-MILESTONE-AUDIT.md              # NEW — v3.31 close record (ledger + gate + release facts)
└── phases/196-campaign-close/
    ├── 196-RESEARCH.md                   # this file
    ├── 196-01-PLAN.md … 196-04-PLAN.md   # planner output
    ├── 196-VALIDATION.md                 # validation strategy (seeded by plan-phase)
    ├── 196-REVIEW-DISPOSITION.md         # optional — if 195 review fixes are re-reviewed; 0 open
    └── 196-0x-SUMMARY.md
test/
├── release-identity.test.mjs             # edit: REL-01 literal '3.30.2' → '3.31.0' (line 36)
└── ci-action-pinning.test.mjs            # edit: 195 WR-01/02/03 + IN-01/IN-02 scanner hardening
.github/workflows/
└── d89-proof.yml                         # edit: WR-04 matrix.slot via env (lines 55-60)
CHANGELOG.md                              # edit: 3 broken v3.30 links + new first `## [3.31.0]` entry
package.json / package-lock.json          # edit: npm version 3.31.0 --no-git-tag-version
.planning/REQUIREMENTS.md, STATE.md, PROJECT.md, MILESTONES.md, ROADMAP.md   # close bookkeeping
```

Note: `.planning/milestones/` is **read-only** for this phase (it holds archived v3.30 evidence, byte-identity anchored at `02eefc28`; 195 CI-02 states `.planning/milestones/` byte-identical vs `02eefc28`). A new close record belongs at `.planning/v3.31-MILESTONE-AUDIT.md` — the same location older audits keep (`v3.30-MILESTONE-AUDIT.md` was moved to `.planning/milestones/` later by the archive commit; `v3.28-CLOSURE-RECORD.md` also lives at `.planning/` root).

### Pattern 1: Disposition ledger as the single source of truth (v3.30 audit shape)

**What:** The milestone close record opens with a machine-readable ledger table — one row per lead — that the planner and verifier can check row-by-row. v3.30's audit frontmatter + table: `[VERIFIED: .planning/milestones/v3.30-MILESTONE-AUDIT.md:1-14,14-40]`

```markdown
---
milestone: v3.31
audited: 2026-12-19
status: complete
ledger_rows: 8
---

# v3.31 Milestone Audit — Needs-Validation Verdicts Campaign Close

## Disposition Ledger

| Row | Lead fingerprint | Phase | Verdict | RED commit | Fix commit(s) | Named regression test | Status |
|-----|------------------|-------|---------|------------|---------------|-----------------------|--------|
| NV1 | `db-adapter.mjs:pgTx.scope-bypass` | 191 | fixed | `19e6368a` | `d1ef1b8a` | `test/pg-tx-semantics.test.mjs` — `NV1: mid-tx throw …` | fixed |
| … (8 rows, NV1–NV8, zero `needs-validation`) |
```

**When to use:** always — SC1 and SC2 are satisfied by the presence and completeness of this table plus the linked test cells.

### Pattern 2: Red-first release-identity bump (four surfaces)

**What:** `npm version <ver> --no-git-tag-version` bumps `package.json` and both `package-lock.json` fields (`version` root + `packages[""].version`); the REL-01 literal in `test/release-identity.test.mjs:36` and the first `## [x.y.z]` heading in `CHANGELOG.md:8` must be updated in the same change. Run the test first to see RED (`'3.31.0' !== '3.30.2'`), then update the pin + CHANGELOG entry, then GREEN. `[VERIFIED: 190-13/190-14 precedent; test/release-identity.test.mjs:33-55]`

**When to use:** the release-identity commit of the close.

### Pattern 3: Single integrated gate at the measured candidate

**What:** after all code/doc commits, run **one chained gate** at the candidate commit and record its verbatim output in the audit (`Integrated Gate` section), with `git status --porcelain -- . ':!.planning'` empty after the run. If any non-`.planning` commit lands after the gate, the gate must be re-run at the new HEAD (190-14 precedent: file-format-only commit `1e46016d` became the tagged candidate after the second gate run). `[VERIFIED: 190-14-SUMMARY.md Task 2]`

### Pattern 4: Explicit-SHA annotated tag + publish confirmation

**What:** `git tag -a v3.31.0 -m "<one-line summary>" <explicit-commit-sha>` → `git push origin v3.31.0` → `gh run list --repo jmaillot/Projects-Studio --limit 1` → `gh run view <id> --json conclusion,jobs` → confirm the `docker-publish` job conclusion and record the overall run conclusion verbatim (even when it differs from `docker-publish`, as with v3.30.1/v3.30.2 where the e2e job failed/cancelled the overall run while `docker-publish` succeeded). Verify tag facts with `git cat-file -t v3.31.0` (`tag`), `git rev-parse 'v3.31.0^{commit}'` (equals the candidate SHA), `git ls-remote origin refs/tags/v3.31.0`. `[VERIFIED: AGENTS.md:13-49; 190-14-SUMMARY.md; 190-17-SUMMARY.md]`

**When to use:** the release plan's final tasks. Tag target may be the candidate commit itself (v3.30.1/v3.30.2 precedent) or a `.planning`-only seal commit (v3.30.0 precedent); both are accepted; choosing the candidate avoids needing a separate seal commit before the tag.

### Pattern 5: Closing review findings (0 open or documented rationale)

**What:** the 195 review ledger carries `open: 6`. SC4 requires findings on the milestone diff are dispositioned **0 open** or documented with rationale. Prefer **fixing** the guard-suite findings red-first (`test/ci-action-pinning.test.mjs` fixture cells added before the scanner change) and WR-04 (`d89-proof.yml` env indirection), then flipping the rows to `fixed` in `195-REVIEW-DISPOSITION.md` with source commit + test cells, matching 190's format (`open: 0` frontmatter). If any finding is instead `deferred`/`skipped`, the Source cell must carry the rationale. `[VERIFIED: 190-REVIEW-DISPOSITION.md:1-45; 195-REVIEW-DISPOSITION.md]`

### Anti-Patterns to Avoid

- **Tag by `HEAD~1` or a relative ref:** forbidden by AGENTS.md rule 3 — always tag by explicit SHA (`v3.29.4` ghost-run precedent). `[VERIFIED: AGENTS.md:31-38]`
- **Editing `.planning/milestones/` (archived v3.30 evidence):** breaks the byte-identity invariant (`02eefc28`) and the annotate-not-rewrite discipline. Fix the broken CHANGELOG links instead (root `CHANGELOG.md` is not archived evidence).
- **Using `npm version 3.31.0` without `--no-git-tag-version`:** creates a lightweight tag immediately on a non-candidate commit; forbidden flow.
- **Carrying the pre-existing CHANGELOG-link failure as a carve-out into the close:** SC4 demands `npm test` with `0 fail`; the carve-out ends in Phase 196.
- **Re-tagging or moving an existing tag:** forbidden (AGENTS.md rule 2).
- **Editing `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md`:** the evidence base is read-only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Version bump across `package.json` + both lockfile fields | Manual JSON edits to 3 fields | `npm version 3.31.0 --no-git-tag-version` | Writes `version` and `packages[""].version` atomically; the split-brain class (3.6.0 vs 3.12.0) is what REL-02 exists to catch (`test/release-identity.test.mjs:39-48`) |
| Release-identity verification | Custom grep/sed checks | `node --test test/release-identity.test.mjs` | Already asserts all four surfaces + every CHANGELOG relative link (`:33-55`, `:77-94`) |
| Tag/publish verification | Ad-hoc `git log`/API calls | `gh run list --repo jmaillot/Projects-Studio --limit 1` + `gh run view <id>` (AGENTS.md rule 5) | Required by repo rule; produces the run id/conclusion to record verbatim |
| CI pin guard | New ad-hoc script | Extend existing `test/ci-action-pinning.test.mjs` (pure scanner + classifier + fixtures) | The guard already exists and runs in the daily suite; `EXPECTED_SHAS` allow-list (8 actions / 10 SHAs) and `26` total count pin live there |
| Disposition ledger formatting | Free-form prose | The `gsd` review-disposition file shape (`open:` / `total:` frontmatter + `| Finding | Severity | Disposition | Source |` table) | v3.30's `190-REVIEW-DISPOSITION.md` is the template the close verifier expects |

**Key insight:** every artifact in this phase already has an existing gate or template in the repo — the close is about completing and recording, not building new machinery.

## Common Pitfalls

### Pitfall 1: NV2 lacks a separate persisted RED commit (SC2 evidence gap)
**What goes wrong:** The 8-row ledger claims every `fixed` lead has red-then-green evidence, but NV2's named tests (`test/compose-config.test.mjs:80`, `:94`) and the compose fix (`TRUST_PROXY: ${TRUST_PROXY:-false}`) landed together in `e1931b75` — there is no `test(192-01)` commit for the compose cells (the pre-fix test file had 0 `NV2` matches: `git show e1931b75^:test/compose-config.test.mjs | grep -c NV2` → `0`). `[VERIFIED: git show --stat e1931b75; pre-fix grep]`
**Why it happens:** 192-01 ran Task 3 (compose flip) as a single fix commit rather than a RED→GREEN pair (unlike NV1/NV3/NV4/NV5/NV6/NV7/NV8).
**How to avoid:** In Phase 196, record **real re-observed RED evidence** for NV2 without rewriting history: e.g. `git worktree add /tmp/nv2-red e1931b75^` (or `f1c95c84`), copy the current `test/compose-config.test.mjs` into it (it contains the NV2 pins), run `node --test test/compose-config.test.mjs` → observe the NV2 cells fail against `TRUST_PROXY: ${TRUST_PROXY:-true}` (line 77 pre-fix) → record output verbatim in the audit ledger's NV2 row; restore/remove the worktree. Then GREEN is the current tree passing. Do **not** claim a RED commit that doesn't exist.
**Warning signs:** ledger row for NV2 citing a `test(192-01)` SHA that is actually `3f3166b6` or `2e461d7c` (those are NV5 signup/2FA cells, not NV2). The docker-gated cell `:94` runs only when Docker is on PATH (Docker 29.10.2 is present locally; on `ENOENT` it skips).

### Pitfall 2: The three CHANGELOG links break `npm test` before any new work
**What goes wrong:** `test/release-identity.test.mjs:77-94` fails at HEAD with 3 missing targets (`CHANGELOG.md:18,28,39` → `.planning/v3.30-MILESTONE-AUDIT.md`; actual file is `.planning/milestones/v3.30-MILESTONE-AUDIT.md`). SC4 requires `npm test` (0 fail). `[VERIFIED: test/release-identity.test.mjs:77-94; CHANGELOG.md:18,28,39; ls .planning/milestones/v3.30-MILESTONE-AUDIT.md]`
**How to avoid:** fix the three link targets to `.planning/milestones/v3.30-MILESTONE-AUDIT.md` in the same commit as (or before) the release-identity bump; the new `## [3.31.0]` entry's own links must resolve from the repo root too — point `[Milestone audit]` at `.planning/v3.31-MILESTONE-AUDIT.md` and create that file at that path (never at `.planning/milestones/`, which is archived). Re-run `node --test test/release-identity.test.mjs` to confirm 2/2 green. These `CHANGELOG.md` links are documented by copy on the three entries. `[VERIFIED: 190-14-SUMMARY.md:Task 1; STATE.md:130]`

### Pitfall 3: REL-01 pin literal is `'3.30.2'`, and its error-message text is stale
**What goes wrong:** The test asserts `pkg.version === '3.30.2'` at `test/release-identity.test.mjs:36` (the assertion-message text says "must be 3.29.12 …" — stale prose, not the assertion). Bumping via `npm version` alone leaves the test RED. `[VERIFIED: test/release-identity.test.mjs:34-38]`
**How to avoid:** bump the pin literal to `'3.31.0'` and append the v3.31.0 sentence to the message text (keep prior history text, matching 190-14's append style); also assert the CHANGELOG first heading (`:49-54`) matches, i.e. `## [3.31.0]`.

### Pitfall 4: Tag target and tag hygiene
**What goes wrong:** tagging `HEAD~1` or a relative ref silently tags the wrong commit when `.planning` commits land after the gate; reusing an existing tag (`v3.31.0` if already present) is forbidden. `[VERIFIED: AGENTS.md:13-49]`
**How to avoid:** push the code-bearing commits to `main`, note the exact candidate SHA from `git rev-parse HEAD` **before** any post-tag `.planning` seal commit (or tag the candidate directly — v3.30.1/v3.30.2 precedent), then `git tag -a v3.31.0 -m "<summary>" <explicit-sha>` and `git push origin v3.31.0`. Before tagging confirm `git tag --list 'v*' --sort=-v:refname | head -1` shows `v3.30.2` (no `v3.31.*` yet). Verify with `git cat-file -t v3.31.0` → `tag`, `git rev-parse 'v3.31.0^{commit}'` equals candidate, `git ls-remote origin refs/tags/v3.31.0`.

### Pitfall 5: `docker-publish` success is not the same as workflow-run conclusion
**What goes wrong:** the tag-triggered run's overall conclusion can be `failure` or `cancelled` via the unrelated e2e job while the `docker-publish` job succeeded (v3.30.1 run `50111573959` conclusion `failure`; v3.30.2 run `50149495776` conclusion `cancelled`; both with `docker-publish` success). `[VERIFIED: 190-14-SUMMARY.md; 190-17-SUMMARY.md]`
**How to avoid:** record both facts verbatim — the `docker-publish` job conclusion and the overall run conclusion — and confirm the image was published. Use `gh run list --repo jmaillot/Projects-Studio --limit 1` then `gh run view <id> --json conclusion,jobs`. If `docker-publish` itself fails, report it and do **not** delete/retag unless the user asks (AGENTS.md rule 5).

### Pitfall 6: `test/ci-action-pinning.test.mjs` edits must not break the 26/19/3/4 counts
**What goes wrong:** test 2 asserts `total === 26`, `ci.yml === 19`, `d89-proof.yml === 3`, `pages.yml === 4` (`test/ci-action-pinning.test.mjs:132-135`). The WR-04 `d89-proof.yml` fix adds `env:` lines (no new `uses:`), so counts stay valid; but a scanner rewrite could change `scanUsesLines` hits and silently break the counts or the existing fixture cell at `:164-166` (hidden uses inside a block scalar must stay invisible). `[VERIFIED: test/ci-action-pinning.test.mjs:132-135,164-166]`
**How to avoid:** run `node --test test/ci-action-pinning.test.mjs` after every edit; keep the fixture discrimination cell green; add targeted fixtures for the new edge cases (inline `- run: |` + sibling-key `uses:`; quoted ref + trailing comment; uses-less workflow). After the WR-04 edit, re-run `npx prettier --check .github/workflows/d89-proof.yml`.

### Pitfall 7: `d89-proof.yml` line shifts invalidate line numbers cited in `195-SEMGREP-CLOSURE.md`
**What goes wrong:** The closure record cites `d89-proof.yml` pins at lines `45`, `48`, `66` (`195-SEMGREP-CLOSURE.md:51-53`). The WR-04 fix inserts `env:` lines around line 55-60, shifting the upload-artifact `uses:` line. `[VERIFIED: .planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md:51-53; d89-proof.yml:55-66]`
**How to avoid:** either (a) keep the `d89-proof.yml` edit line-neutral (e.g. add `env:` inline without extra line count? not possible for YAML mapping — adding `env:` needs +2 lines), or (b) after the edit, update the line-number references in `195-SEMGREP-CLOSURE.md` (this file is under `.planning/phases/195-...`, NOT archived at `.planning/milestones/`, so editing is allowed) and note the shift in the v3.31 audit. Do **not** edit `.planning/milestones/` files. Also verify SC4 test still matches regexes (`test/ci-action-pinning.test.mjs:169-180`).

### Pitfall 8: Environmental `EADDRINUSE` flake on parallel `npm test`
**What goes wrong:** at the Phase 195 gate `npm test` reported one `EADDRINUSE` flake in `test/domain-admission.test.mjs` ("dedupe idempotency", port 34117) that passed isolated 1/1; the suite uses `--test-concurrency=2`. `[VERIFIED: 195-VERIFICATION.md gate note]`
**How to avoid:** if the gate run shows exactly that failure, rerun that file isolated (`node --test test/domain-admission.test.mjs`) and, if green, re-run the full gate at the candidate; record the rerun fact honestly in the Integrated Gate section. Never ship a gate with a failure.

### Pitfall 9: Final `npm run format:check` drift from edits
**What goes wrong:** v3.30's 190-14 run 1 failed `format:check` due to prettier drift in a test file edited earlier.
**How to avoid:** run `npx prettier --write` on edited files before committing (format-only commit is allowed as a deviation and becomes the tagged candidate after a gate re-run); gate must be re-run at the final candidate if a format commit lands.

### Pitfall 10: `.planning/milestones/` byte-identity and read-only evidence
**What goes wrong:** editing archived v3.30 evidence breaks the 195 CI-02 byte-identity statement (`.planning/milestones/` byte-identical vs `02eefc28`) and violates annotate-not-rewrite. `[VERIFIED: 195-SEMGREP-CLOSURE.md; STATE.md:93]`
**How to avoid:** write new records at `.planning/v3.31-MILESTONE-AUDIT.md` and `.planning/phases/196-.../`; never touch `.planning/milestones/`. The only "archive" edit allowed is the CHANGELOG links in root `CHANGELOG.md`.

### Pitfall 11: Deferred rows from 192/193/194 are still queued for the 196 ledger
**What goes wrong:** the close ledger only covers NV1–NV8; the deferred review rows (`192` WR-02/WR-03/IN-03; `193` WR-01/IN-01/IN-02; `194` WR-01/IN-02/IN-01) and out-of-scope observations (`191-02` `mcp.js` `writeDoc` / `server.js` `updateDoc` cross-writer revision predicate; `193-04` `pageMembers()` malformed roster; `194` sibling sites) were explicitly tagged "Phase 196 ledger". `[VERIFIED: 192/193/194-REVIEW-DISPOSITION.md; 191-02-SUMMARY.md:156-158; STATE.md:131-133]`
**How to avoid:** add a **Residual / Follow-up Ledger** section in the v3.31 audit (or a separate disposition file in `.planning/phases/196-campaign-close/`) that re-dispositions each deferred/skipped row with a rationale — either `fixed` (if a small red-first fix is taken in 196), `deferred` (documented with reason + owning future phase), or `skipped` (with reason). Marking them "documented rationale" satisfies SC4 ("0 open or documented with rationale"). Do not let them silently disappear.

### Pitfall 12: Do not touch `NEEDS-VALIDATION.md` or the security-audit run directory
**What goes wrong:** the evidence base at `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` is external, read-only evidence; editing it would falsify the campaign record.
**How to avoid:** reference its lead headers/fingerprints in the ledger; never write there.

## Code Examples

Verified patterns from repo sources.

### Release-identity bump RED→GREEN (190-14 precedent)

```bash
# 1) Bump all manifest surfaces (package.json + lock root + packages[""])
npm version 3.31.0 --no-git-tag-version

# 2) RED — test fails: pin literal + CHANGELOG heading still 3.30.2
node --test test/release-identity.test.mjs

# 3) Fix: test/release-identity.test.mjs line 36 literal '3.30.2' → '3.31.0'
#    + append v3.31.0 sentence to the assertion message;
#    CHANGELOG.md insert new first entry `## [3.31.0] — 2026-12-19 — …`
#    with resolving root-relative links:
#    [Milestone audit](.planning/v3.31-MILESTONE-AUDIT.md), [ROADMAP](.planning/ROADMAP.md), [REQUIREMENTS](.planning/REQUIREMENTS.md)

# 4) GREEN
node --test test/release-identity.test.mjs
# expected: 2 tests / 2 pass / 0 fail (identity + every-CHANGELOG-link)

# 5) Fix the 3 pre-existing v3.30 links (CHANGELOG.md:18,28,39):
#    .planning/v3.30-MILESTONE-AUDIT.md → .planning/milestones/v3.30-MILESTONE-AUDIT.md
```

### NV2 red-evidence re-observation (pre-fix tree + current test)

```bash
# scratch worktree at the commit before the compose fix
git worktree add --detach /tmp/nv2-red e1931b75^
# bring the NV2-pinning test cells into the pre-fix tree
cp test/compose-config.test.mjs /tmp/nv2-red/test/compose-config.test.mjs
# observe RED (NV2 parse cell should fail against `TRUST_PROXY: ${TRUST_PROXY:-true}`)
( cd /tmp/nv2-red && node --test test/compose-config.test.mjs ); echo "exit=$?"
# remove the scratch worktree (must not remain in `git worktree list`)
git worktree remove --force /tmp/nv2-red
```

### Explicit-SHA annotated tag + publish confirmation (AGENTS.md rules 3–5)

```bash
# candidate is the commit that passed the integrated gate
CAND=$(git rev-parse HEAD)             # explicit 40-hex SHA
git push origin main
git tag -a v3.31.0 -m "v3.31.0 closes the Needs-Validation Verdicts campaign (phases 191–196)" "$CAND"
git push origin v3.31.0
git cat-file -t v3.31.0                # → tag
git rev-parse 'v3.31.0^{commit}'       # → equals $CAND
git ls-remote origin refs/tags/v3.31.0 # → pushed tag object id

gh run list --repo jmaillot/Projects-Studio --limit 1
gh run view <run-id> --json conclusion,jobs --jq '{conclusion: .conclusion, jobs: [.jobs[] | {name, conclusion}]}'
# confirm docker-publish conclusion == success; record overall run conclusion verbatim
```

### 195 review findings — red-first scanner hardening shape (195-REVIEW fixes)

From `195-REVIEW.md` (algorithmic fixes; add fixture cells to `test/ci-action-pinning.test.mjs` before applying):

```js
// WR-01: effective key column for inline sequence-item block scalars, and
// block-scalar termination before the comment early-return
const seqMatch = line.match(/^(\s*)(-\s+)?/);
const keyIndent = seqMatch[1].length + (seqMatch[2] ? seqMatch[2].length : 0);
if (blockIndent >= 0) {
  if (line.trim() !== '' && indent <= blockIndent) blockIndent = -1;
  else {
    if (/^\s*#/.test(line)) return;
    return;
  }
}
if (/^\s*#/.test(line)) return;
if (/\b(run|script):\s*[|>][-+]?\s*$/.test(line)) {
  blockIndent = keyIndent;
  return;
}
```

```js
// WR-02: split the comment marker before stripping quotes; strip quotes from the ref only
const hash = raw.lastIndexOf('#');
const rawRef = (hash >= 0 ? raw.slice(0, hash) : raw).trim();
const comment = hash >= 0 ? raw.slice(hash + 1).trim() : '';
const ref = rawRef.replace(/^(['"])(.*)\1$/s, '$2').trim();
```

```js
// WR-04: route matrix.slot through env instead of direct ${{ }} interpolation
- name: Observer-free proof slot (shipped bytes, D-08)
  env:
    PROOF_SLOT: ${{ matrix.slot }}
  run: |
    set -o pipefail
    RUN_DIR=.planning/phases/165-d89-01-ci-restore-readiness/evidence/ci/${GITHUB_RUN_ID}-proof-${PROOF_SLOT}
    mkdir -p "$RUN_DIR"
    node .planning/phases/165-d89-01-ci-restore-readiness/diagnostics/driver.mjs capture --proof --slot "$PROOF_SLOT" --shape full-suite --out "$RUN_DIR/report.json" 2>&1 | tee "$RUN_DIR/driver-stdout.log"
```

For WR-03, gate the per-file `hits.length > 0` assertion on `WORKFLOW_FILES.includes(name)`; for IN-01 extract a shared `parseUsesRef(raw)`; for IN-02 either key the allow-list by file+action or document explicitly in the test header that the version comment is not cross-checked (tightening the comment regex to `/^v\d+\.\d+\.\d+$/` is optional). These are the exact fixes recommended by the 195 reviewer — use them unless the plan deliberately defers a row with documented rationale.

### Milestone audit sections to fill (v3.30 shape)

```markdown
## Disposition Ledger          # 8 rows NV1–NV8 (all fixed) + named tests + RED/fix SHAs
## Residual / Follow-up Ledger # 192/193/194 deferred rows + 191/193/194 observations
## Requirements Traceability   # CLOSE-01, NV1–NV8, CI-01, CI-02 → evidence
## CI Pinning & Semgrep Closure # pointer to 195-SEMGREP-CLOSURE.md (26 rows closed, scan_sha 91054854…)
## Integrated Gate             # verbatim output at candidate SHA
## Release & Tag Facts        # version 3.31.0, candidate SHA, tag object id, ^{commit}, ls-remote
## Publish Record             # run id, docker-publish conclusion, overall run conclusion
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Release-identity bump via manual JSON edits | `npm version <ver> --no-git-tag-version` writes package.json + lock root + lock `packages[""]` | Phase 121 (D-121-5) | Prevents lockfile split-brain (root vs `packages[""]`) |
| Tag by `HEAD~1` / relative ref | Annotated tag by explicit SHA | v3.29.4 ghost-run precedent (AGENTS.md rule 3) | Prevents tagging the wrong commit when docs/state commits follow the release commit |
| Mutable GitHub action tags (`@v7`) | 40-hex commit SHA pins + `# vX.Y.Z` comment + guard test | Phase 195 (CI-01/CI-02, commit `f6469fa9`, guard `78171290`) | Closes 26 semgrep accepted-risk rows; supply-chain pinning invariant enforced in the suite |
| Carrying pre-existing CHANGELOG-link failure as carve-out | Close it in Phase 196 (SC4 requires `npm test` 0 fail) | This phase | Removes the last known failure in the daily suite |
| 195 review findings `open: 6` | dispositioned to 0 open (or documented rationale) at close | This phase (SC4) | Milestone-diff review ledger is clean |

**Deprecated/outdated:**
- Manual version bumps and lightweight tags on non-candidate commits — forbidden by the repo tagging rule and D-121-5.
- Tagging a `.planning`-only seal commit vs the candidate: both remain acceptable, but tagging the candidate directly (`v3.30.1`/`v3.30.2`) avoids an extra seal-commit round trip. If a `.planning`-only commit lands after the tag, it is exempt from retagging (`AGENTS.md:5-7`).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The v3.31 close record belongs at `.planning/v3.31-MILESTONE-AUDIT.md` (new file), matching the repo's `.planning/vX.Y-MILESTONE-AUDIT.md` convention and the CHANGELOG `Full detail` link convention; not in `.planning/milestones/` (archived, byte-identity-anchored) | Architecture Patterns / Recommended Project Structure | If the project wants it archived immediately, the CHANGELOG link would need `.planning/milestones/…` and the archive byte-identity invariant would need review |
| A2 | The planner should fix (not just defer) the 195 open findings WR-01..WR-03 + IN-01/IN-02 + WR-04, using the reviewer's recommended fixes, so all review ledgers close at 0 open | Architecture Patterns Pattern 5 | If fixing is out of scope, rows must be `deferred` with the reviewer rationale (SC4 allows "0 open or documented with rationale") |
| A3 | NV2's RED evidence can be re-observed against `e1931b75^` with the current `test/compose-config.test.mjs` in a scratch worktree, and this counts as recorded red-then-green evidence for SC2 | Common Pitfalls 1 | If a scratch worktree/re-run is judged insufficient, an alternative is a fixture-style unit test through `docker compose config` that constructs the pre-fix interpolation; planner should state which form the verifier expects |
| A4 | Tag target = the candidate commit directly (v3.30.1/v3.30.2 precedent), no separate `.planning`-only seal commit needed before the tag | Architecture Patterns Pattern 4 | If a seal commit is preferred, tag that commit by explicit SHA; either is compliant |
| A5 | The 3 pre-existing CHANGELOG link edits and the new `## [3.31.0]` entry belong in the release-identity commit (same commit as the version bump), so the REL test goes RED→GREEN in one step | Pitfall 2 / Code Examples | If split, keep the REL link test green at every commit boundary (link fix may land first) |

## Open Questions (RESOLVED)

1. **Where should the v3.31 close record live, and should it be archived later?**
   - What we know: older audits sit at `.planning/vX.Y-MILESTONE-AUDIT.md`; v3.30's audit was moved to `.planning/milestones/v3.30-MILESTONE-AUDIT.md` by archive commit `b6cfeef4`; `v3.28-CLOSURE-RECORD.md` sits at `.planning/` root.
   - What's unclear: whether a separate archive step (`docs: archive v3.31…`) is planned after close (not part of Phase 196 SCs).
   - Recommendation: create `.planning/v3.31-MILESTONE-AUDIT.md` now; link from `CHANGELOG.md` `## [3.31.0]` as `[Milestone audit](.planning/v3.31-MILESTONE-AUDIT.md)`. Archiving, if desired, is a later `.planning`-only commit that must also update the CHANGELOG link.
   - **RESOLVED:** Adopted as recommended (assumption A1). Plan 196-01 creates `.planning/v3.31-MILESTONE-AUDIT.md` at the root `.planning/` path (never `.planning/milestones/`); plan 196-03 links it from the `## [3.31.0]` CHANGELOG entry. No in-phase archive step.

2. **195 review findings — fix all six or disposition some as deferred/skipped?**
   - What we know: WR-01/02/03 are guard-scanner bugs with ready-made fixes in `195-REVIEW.md`; WR-04 is a real hardening (`d89-proof.yml:58-60`); IN-01/IN-02 are info-level (refactor / optional hardening).
   - What's unclear: whether the planner wants to spend the close phase on code changes (WR-01..03 + WR-04) vs deferring with rationale.
   - Recommendation: fix WR-01, WR-02, WR-03 red-first in `test/ci-action-pinning.test.mjs`, fix WR-04 in `d89-proof.yml` via `env`, extract the `parseUsesRef` helper (IN-01), and either tighten the comment/SHA binding (IN-02) or document in the test header that the comment is not cross-checked — then flip `195-REVIEW-DISPOSITION.md` rows to `fixed` with source cells (0 open). Remember Pitfall 7's line-number note if WR-04 shifts lines.
   - **RESOLVED:** Adopted all six as fixed red-first (assumption A2). Plan 196-02 Task 1 fixes WR-01/02/03 + IN-01/IN-02 in `test/ci-action-pinning.test.mjs`, Task 2 fixes WR-04 in `d89-proof.yml` (with closure row-22 line re-measure), Task 3 flips `195-REVIEW-DISPOSITION.md` to `open: 0`.

3. **Residual ledger scope — where do 192/193/194 deferred rows get closed, and do any get fixed in 196?**
   - What we know: 192 (`WR-02`, `WR-03`, `IN-03`), 193 (`WR-01`, `IN-01`, `IN-02`), 194 (`WR-01`, `IN-01`, `IN-02`) deferred/skipped; plus `191-02` observation (`mcp.js` `writeDoc` / `server.js` `updateDoc` cross-writer predicate) and `193-04` `pageMembers()` observation; `194` WR-01 (`lane-runner.mjs` archive guard scoped to `ARCHIVE_ROOT`/`v3.24-phases`) explicitly says "follow-up for Phase 196 ledger".
   - What's unclear: which (if any) are cheap enough to fix in 196 vs documented rationale only.
   - Recommendation: create a `Residual / Follow-up Ledger` table in the audit listing each row with a disposition (`deferred` with rationale + future owner, `skipped` with rationale, or `fixed` with commit/test if taken). Do not leave any row `open`. Note that fixing `lane-runner.mjs` guard scope touches qualified tooling and needs red-first test cells if taken.
   - **RESOLVED:** Adopted as recommended. Plan 196-01 Task 3 writes the `## Residual / Follow-up Ledger` in `.planning/v3.31-MILESTONE-AUDIT.md` with ≥13 rows, every row terminal (`deferred` or `skipped` with rationale/owner, zero `open`); only the pre-existing CHANGELOG-link failure is recorded as fixed-by-196-02. No other residual is fixed in 196.

4. **Does the close need a re-sweep of semgrep or knip?**
   - What we know: SC3 only asks that "the 26 semgrep accepted-risk rows are recorded closed" — done in `195-SEMGREP-CLOSURE.md` (`90fda02d`); SC4 asks for the four gate commands only. A semgrep binary exists on PATH (`/home/jmaillot/.local/bin/semgrep`).
   - What's unclear: whether the user wants a fresh `npx semgrep --config auto` re-sweep recorded alongside the v3.31 close (v3.30 had a re-sweep; v3.31's campaign was needs-validation leads, not a semgrep campaign).
   - Recommendation: not required by SCs; if run, record as evidence only, and do not modify `.planning/milestones/` triage files.
   - **RESOLVED:** Adopted as recommended — no fresh semgrep/knip re-sweep in Phase 196. Plan 196-01 Task 1 records the CI Pinning & Semgrep Closure section as a pointer to `195-SEMGREP-CLOSURE.md` (26 rows closed, scan_sha 91054854ac4d70637ad833cc83a4b37f29edd2d5); no new scan is run.

5. **Which test output claims count as "0 fail" given skipped tests?**
   - What we know: `npm test` output at Phase 195: 3921 tests / 3879 pass / 1 pre-existing failure / 41 skipped; live-PG tests in `test/pg-tx-semantics.test.mjs` are opt-in (`PG_LIVE=1`, guarded via `maybe(...)` → skipped without live PG).
   - What's unclear: whether SC4's "0 fail" tolerates the skipped count (yes — "0 fail" = fail count 0; skipped is not fail) and whether the planner should re-run the live-PG suite as extra evidence.
   - Recommendation: record exact counts verbatim (tests/pass/fail/skipped) at the candidate; optionally cite the Phase 191 live-PG UAT (5/5 passed, 7/7 live suite) in the ledger as extra NV1/NV6 evidence.
   - **RESOLVED:** Adopted as recommended — "0 fail" tolerates skipped tests. Plan 196-01 cites the Phase 191 live-PG UAT (5/5 passed) in the NV1/NV6 ledger rows; plan 196-03 Task 2 records the exact tests/pass/fail/cancelled/skipped/todo counts verbatim at the candidate with the gate asserting fail 0 only.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | `node:test` suite, `npm version`, build | ✓ | v24.21.0 (`engines.node >=24`) | — |
| npm | test/lint/format/build/version scripts | ✓ | 11.19.0 | — |
| git | commits, push, annotated tag, worktree scratch | ✓ | 2.53.0 | — |
| `gh` CLI | run confirmation (`gh run list`/`view`), authenticated as `jmaillot` | ✓ | 2.107.0 | Could use GitHub REST via curl, but `gh` is authenticated and is the AGENTS.md-mandated tool |
| Docker | docker-gated NV2 rendered-config cell (`test/compose-config.test.mjs:94`), optional | ✓ | 29.10.2 | Cell skips on `ENOENT`; NV2 parse cell (`:80`) still runs without Docker |
| GitHub remote `origin` (github.com/jmaillot/Projects-Studio) | push main + tag, Actions trigger | ✓ | — | — |
| semgrep CLI | optional re-sweep only | ✓ (on PATH at `~/.local/bin/semgrep`) | — | Not required by SC3/SC4 |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none (all present).

## Validation Architecture

> Enabled: `workflow.nyquist_validation` is absent from `.planning/config.json` (absent ⇒ enabled). `security_enforcement` is also absent (⇒ enabled). `[VERIFIED: .planning/config.json workflow block]`

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `node:test` + `node:assert/strict` (Node v24.21.0 built-in) |
| Config file | none — CLI flags in `package.json:21` `test` script (`node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs`) |
| Quick run command | `node --test test/release-identity.test.mjs test/ci-action-pinning.test.mjs` (fast, <10s) |
| Full suite command | `npm test` (then `npm run lint && npm run format:check && npm run build`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| CLOSE-01 (SC1/SC2) | 8-row ledger NV1–NV8 all terminal (`fixed`), named tests exist and pass; zero `needs-validation` | unit (named cells across existing suites) + doc check | `node --test test/pg-tx-semantics.test.mjs test/compose-config.test.mjs test/proxy-client-identity.test.mjs test/nv3-member-color.test.mjs test/nv8-oidc-redirect.test.mjs test/nv4-gate-tree-binding.test.mjs test/nv7-webhook-overlap.test.mjs test/proxy-docs-pin.test.mjs` | ✅ existing (live-PG cells only when `PG_LIVE=1`) |
| CLOSE-01 (SC2 NV2 gap) | NV2's named cells fail against pre-fix compose (`TRUST_PROXY: ${TRUST_PROXY:-true}`) | unit (red re-observation in scratch worktree) | scratch worktree repro (Pitfall 1/Code Examples) then `node --test test/compose-config.test.mjs` green on current tree | ✅ test exists; RED evidence must be recorded in 196 |
| CLOSE-01 (SC3) | no mutable action tag in `.github/workflows/`; guard in suite; 26 semgrep rows closed | unit | `node --test test/ci-action-pinning.test.mjs` (4 tests) | ✅ `f6469fa9`/`78171290`, guard green 4/4 |
| CLOSE-01 (SC4) | 195 review findings 0 open / documented rationale | unit (new fixture cells for WR-01/02/03 + IN-01/02; regex/workflow check for WR-04) | `node --test test/ci-action-pinning.test.mjs` | ❌ Wave 0: fixture cells to add red-first before scanner fix |
| CLOSE-01 (SC4) | `npm test` 0 fail incl. CHANGELOG link sweep | full suite | `npm test` | ✅ but currently 1 pre-existing failure (3 CHANGELOG links) → fix in 196 |
| CLOSE-01 (SC4) | lint / format / build exit 0 | tooling | `npm run lint && npm run format:check && npm run build` | ✅ |
| CLOSE-01 (SC5) | release identity 3.31.0 across 4 surfaces | unit | `node --test test/release-identity.test.mjs` | ✅ pinned literal at `:36`; RED observed before fix |
| CLOSE-01 (SC5) | tag by explicit SHA + `docker-publish` success | command/manual | `git cat-file -t v3.31.0`, `git rev-parse 'v3.31.0^{commit}'`, `git ls-remote origin refs/tags/v3.31.0`, `gh run view <id> --json conclusion,jobs` | ✅ repo + `gh` available |

### Sampling Rate
- **Per task commit:** `node --test test/release-identity.test.mjs test/ci-action-pinning.test.mjs` (fast targeted checks) + `npx prettier --check .github/workflows/*.yml CHANGELOG.md test/release-identity.test.mjs test/ci-action-pinning.test.mjs`
- **Per wave merge:** `npm test` (recording counts verbatim; rerun isolated if the known `EADDRINUSE` flake on `test/domain-admission.test.mjs` recurs)
- **Phase gate:** full integrated gate (`npm test`, `npm run lint`, `npm run format:check`, `npm run build`) green at the tagged candidate before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `test/ci-action-pinning.test.mjs` — add red-first fixture cells for 195 WR-01 (inline `- run: |` + sibling-key `uses:`; dedented comment terminator), WR-02 (quoted ref + trailing comment), WR-03 (uses-less workflow does not fail), then apply scanner fixes; IN-01 shared parser; IN-02 comment↔SHA binding or documented header note
- [ ] `.github/workflows/d89-proof.yml` — WR-04 `matrix.slot` via `env` (`PROOF_SLOT`) and quoted `"$PROOF_SLOT"`; re-run prettier + pin guard; update `195-SEMGREP-CLOSURE.md` line citations if shifted
- [ ] `CHANGELOG.md:18,28,39` — fix the three broken links to `.planning/milestones/v3.30-MILESTONE-AUDIT.md`
- [ ] `.planning/v3.31-MILESTONE-AUDIT.md` — 8-row ledger + residual ledger + integrated gate + release/tag/publish facts (created by the close; no test framework change needed)
- Framework install: none — `node:test` already present.

## Security Domain

> `security_enforcement` is absent from `.planning/config.json` ⇒ treated as enabled. This phase closes a security-audit campaign (8 lead verdicts + 26 semgrep accepted-risk rows), hardens a CI workflow (`d89-proof.yml`) and a supply-chain guard — security relevance is HIGH even though no new product code lands.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (no auth code changes in 196; NV5/2FA fixes verified in 192) | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | 195 guard-suite hardening (WR-01/02/03 scanner parsing; IN-01 shared parser); WR-04 shell-injection hardening via `env` indirection (`d89-proof.yml`) — never interpolate `${{ }}` into `run:` |
| V6 Cryptography / Supply Chain | yes | every workflow action pinned to a 40-hex SHA with allow-list (`EXPECTED_SHAS`); annotated tag by explicit SHA; publish only via tag-triggered `docker-publish` |
| V14 Configuration | yes | compose `TRUST_PROXY` default false (NV2); `.env` opt-in documented; CHANGELOG/doc links resolve truthfully |

### Known Threat Patterns for this stack (GitHub Actions + git release flow)

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Mutable action tag (`uses: actions/checkout@v7`) hijacked by upstream force-push | Tampering / Supply chain | 40-hex SHA pin + `EXPECTED_SHAS` allow-list guard (`test/ci-action-pinning.test.mjs`) — already in suite |
| Shell injection via `${{ matrix.slot }}` directly in `run:` (`d89-proof.yml:58-60`) | Tampering / Elevation | Route through `env:` and quote the shell variable (WR-04 fix; same as `ci.yml` precedent) |
| Guard-scanner bypass (false negative: a `uses:` line hidden inside a mis-parsed block scalar or comment) | Tampering | WR-01 fix: effective key-column tracking + terminate block scalar on dedented lines including comments; fixture cells |
| Guard false positive blocking legitimate workflows (quoted ref + comment; uses-less workflow) | Denial of service on CI hygiene | WR-02 / WR-03 fixes + fixtures |
| Weak allow-list allowing cross-major SHA swap within one action (IN-02) | Tampering | Optional hardening: key allow-list by file+action or SHA→version; or documented limitation in test header |
| Wrong commit tagged / ghost CI run (relative ref) | Repudiation / Integrity | Annotated tag by explicit SHA + `rev-parse^{commit}` equality + `ls-remote` verification (AGENTS.md rule 3) |
| Tag moved/reused to re-publish an image | Tampering | AGENTS.md rule 2 "Never reuse or move an existing tag"; if `docker-publish` fails, report — do not retag |
| Attempting to hide a broken evidence trail (editing archived triage / NEEDS-VALIDATION) | Repudiation | `.planning/milestones/` read-only (annotate-not-rewrite); `NEEDS-VALIDATION.md` read-only; only root `CHANGELOG.md` links are corrected, and root `CHANGELOG.md` is not archived evidence |

## Project Constraints (from AGENTS.md)

Directives from `/home/jmaillot/Projects/Projects-Studio/AGENTS.md` (authoritative — research must not contradict them):

1. **Release tagging is mandatory for code-bearing pushes** to `main`; `.planning`-only pushes are exempt. Any change outside `.planning/` — including `CHANGELOG.md`, `package.json`, `test/`, `.github/` — is code-bearing for tagging purposes. (lines 5-9)
2. **Next version rule:** new feature / update (new phases, new functionality, breaking change) → bump minor. Latest tag is `v3.30.2` (tags have no patch component at minor level) → the v3.31 close tag is **`v3.31.0`**, and `package.json` `version` must be `3.31.0`. (lines 17-29)
3. **Never reuse or move an existing tag.** If the intended tag already exists, go to the next free number. (line 25-26)
4. **Always tag by explicit SHA, never `HEAD~1`/relative refs** — v3.29.4 ghost-run precedent. `git tag -a vX.Y.Z -m "<one-line summary>" <commit-sha>` then `git push origin vX.Y.Z`. (lines 31-38)
5. **Keep `package.json` `version` in sync with the new tag** — include it in the same change or a follow-up commit before tagging. (lines 39-41)
6. **Confirm the publish ran** via `gh run list --repo jmaillot/Projects-Studio --limit 1` — the `docker-publish` job must succeed. If it fails, report it; do not delete/retag unless the user asks. (lines 42-47)
7. Global AGENTS.md directives applying here: verify paths/APIs before claiming (read/grep — done); cite verification commands with results; update project documentation at phase end; GSD cycle (no code before plan); hybrid GSD×T3 mode — dispatch execution via subagents (only a trivial single-plan phase may run inline, with a one-line justification); Kanzo task flow if the work is tracked on a Kanzo board; `knip` and `semgrep` are one-shot audits only, not installed gates — no need to run them unless asked (and the close does not require a new semgrep re-sweep).

## Sources

### Primary (HIGH confidence — read in this session)
- `.planning/ROADMAP.md:136-146` — Phase 196 goal + SC1–SC5 verbatim
- `.planning/REQUIREMENTS.md:5,11-38,58-68` — NV1–NV8, CI-01/CI-02, CLOSE-01 text + traceability
- `.planning/STATE.md:31-139,186-192` — current position, decisions per phase, blockers (CHANGELOG link, 194 residual, 195 6 open)
- `AGENTS.md:1-49` — release tagging rule, explicit-SHA rule, publish confirmation
- `package.json:1-30` — version `3.30.2`, scripts (`test`, `lint`, `format:check`, `build`, `prebuild`)
- `package-lock.json` — `lock.version` and `packages[""].version` both `3.30.2`
- `test/release-identity.test.mjs:1-94` — four-surface pin, REL-01 literal `'3.30.2'` (`:36`), CHANGELOG heading (`:49-54`), relative-link sweep (`:77-94`)
- `CHANGELOG.md:1-45` — first heading `## [3.30.2]` (`:8`), 3 broken links (`:18,28,39`)
- `.github/workflows/ci.yml:6,134-140` — `tags: ['v*']`, `docker-publish`, `if: startsWith(github.ref, 'refs/tags/v')`, `needs: docker-build`
- `test/ci-action-pinning.test.mjs:1-180` — guard scanner, `EXPECTED_SHAS` (8 actions / 10 SHAs), count pins 26/19/3/4, fixture discrimination cell
- `.github/workflows/d89-proof.yml:50-66` — WR-04 `${{ matrix.slot }}` interpolation
- `.planning/phases/195-ci-supply-chain-pinning/195-REVIEW.md` + `195-REVIEW-DISPOSITION.md` — 6 open findings + exact fixes
- `.planning/phases/195-ci-supply-chain-pinning/195-SEMGREP-CLOSURE.md:51-53` — 26 rows closed; d89-proof line citations 45/48/66
- `.planning/phases/191..194-*/…-REVIEW-DISPOSITION.md`, `191-02-SUMMARY.md:156-158` — deferred/skipped rows + out-of-scope observation
- `.planning/phases/191..195-*/…-SUMMARY.md`, `…-VERIFICATION.md` — named tests + RED/fix commits (all SHAs verified via `git show -s`)
- `test/` named suites: `pg-tx-semantics.test.mjs`, `compose-config.test.mjs`, `proxy-client-identity.test.mjs`, `proxy-docs-pin.test.mjs`, `nv3-member-color.test.mjs`, `nv8-oidc-redirect.test.mjs`, `nv4-gate-tree-binding.test.mjs`, `nv7-webhook-overlap.test.mjs`
- `.planning/milestones/v3.30-MILESTONE-AUDIT.md:1-14,14-40` + headings 14/41/54/69/86/101 — close-record template
- `.planning/milestones/v3.30-phases/190-campaign-close/190-07/13/14/17-SUMMARY.md`, `190-REVIEW-DISPOSITION.md` — release precedent, disposition format
- `.planning/config.json` — workflow block (no `nyquist_validation`, no `security_enforcement`)
- `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` (lead headers) — read-only evidence base

### Secondary (MEDIUM confidence)
- None required — all claims sourced from repo files read this session; no external docs lookup was needed (no library API, no new package, no external service integration).

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard Stack: HIGH — no package choices; all tools observed locally with versions; no new dependency.
- Architecture: HIGH — release/disposition precedent is in-repo and verbatim (190-14/190-17, v3.30 audit, 195 review fixes); the only inferred choice is the audit file location (A1).
- Pitfalls: HIGH — every pitfall is anchored to an observed file/line or verified git object (`e1931b75` stat, pre-fix grep, broken CHANGELOG lines, REL pin literal, run conclusions).
- Validation Architecture: HIGH — test framework and commands read from `package.json` and the guard/REL test files; Wave 0 gap list derived from the 195 review's explicit file:line findings.

**Research date:** 2026-12-19
**Valid until:** 2026-12-26 (short — fast-moving close state; re-check HEAD/tag/run state at execution)

