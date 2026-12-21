---
gsd_state_version: "1.0"
milestone: v3.31
status: Awaiting next milestone
stopped_at: Milestone v3.31 complete and archived (v3.31.0 + v3.31.1 + v3.31.2 shipped); ready for /gsd-new-milestone
last_updated: "2026-12-20T08:38:07.058Z"
last_activity: 2026-12-20
last_activity_desc: Milestone v3.31 completed and archived
state_head: 63c31b16a419f2a6f1f011d921347c8f85f8291c
progress:
  total_phases: 6
  completed_phases: 6
  total_plans: 26
  completed_plans: 26
milestone_name: Needs-Validation Verdicts
current_phase: 196
---

# STATE.md

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-20)

**Core value:** Self-hosted, zero-dependency, multi-tenant PM workspace — hand-rolled Node server (~14k lines), Vite SPA, dual-engine SQLite/PostgreSQL, backup/restore across local/S3/FTP/SMB, OIDC SSO multi-mode, bilingual wiki, MCP agent surface.

**Current focus:** Planning next milestone (`/gsd-new-milestone`)

## Current Position

Phase: Milestone v3.31 complete
Plan: —
Status: Awaiting next milestone
Last activity: 2026-12-20 — Milestone v3.31 completed and archived

## Milestone Phases

| Phase | Goal | Requirements | Status |
|-------|------|--------------|--------|
| 191 | PostgreSQL transaction semantics — reusable live-PG harness, NV1 db.tx facade atomicity, NV6 doc-PUT revision guard (live local Postgres container) | NV1, NV6 | Complete 2026-12-18 |
| 192 | Proxy & client identity — compose TRUST_PROXY default + docs, X-Forwarded-For throttle evasion under TRUST_PROXY | NV2, NV5 | Complete 2026-12-18 |
| 193 | Client & OIDC surfaces — member-color avatar style injection, OIDC redirect_uri derivation when APP_URL unset | NV3, NV8 | Complete 2026-12-18 |
| 194 | Delivery & tooling integrity — qualification gate sealed-candidate tree binding, webhook delivery claim-overlap double-send | NV4, NV7 | Complete 2026-12-19 |
| 195 | CI supply-chain pinning — pin all GitHub Actions to 40-hex SHAs, pinning guard test, close 26 semgrep accepted-risk rows | CI-01, CI-02 | Complete 2026-12-19 |
| 196 | Campaign close — 8-row verdict ledger NV1–NV8 terminal, integrated gate, code-review disposition, release sequence | CLOSE-01 | Complete 2026-12-19 |

## Entering Baseline (v3.28 close)

- Suite: **3654 tests / 3620 pass / 0 fail / 34 skipped, exit 0**
- Candidate: `cc871c42891c2a41a2fe0be779f5fff847f4f1d7` · skip digest `7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e` — `state_head` is the measured candidate
- Audit base: `projects-studio-run-1` at source `bbcac375` (`~/security-audit-skill/Projects-Studio/run-1/`) — 5 high findings closed this milestone (v3.29); the 20 medium/low confirmed findings closed in v3.30.

## Close Baseline (v3.30 close)

- Candidate: `219748a443fc0aff4d4d2524ed1fceadedf6e02d` (release-identity commit; `state_head` is the measured candidate) — gate 2026-12-17T10:51:24Z → 11:02:23Z UTC, one chained run, rc=0 (`.planning/phases/190-campaign-close/190-VERIFICATION.md`)
- Gate: `npm test` 3825 tests / 3791 pass / **fail 0** / 34 skipped, exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` (prebuild `node scripts/i18n-scan.mjs` + `vite build`) exit 0
- Ledger: 20/20 confirmed findings `fixed` (10 audit-medium + 10 audit-low) — `.planning/v3.30-MILESTONE-AUDIT.md`; all 185–189 disposition ledgers at zero open rows
- Semgrep: `--config auto` re-sweep exit 0 (local 1.189.0 CLI, `npx semgrep` deviation recorded), 91 results / 9 errors / 541 files, triage 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated — `.planning/phases/190-campaign-close/evidence/`

## Close Baseline (v3.31 close)

- Candidate: `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` (release-identity commit; `state_head` is the tagged candidate) — gate 2026-12-19 15:37:15Z → 15:48:37Z UTC, one chained run, rc=0 (`.planning/milestones/v3.31-MILESTONE-AUDIT.md` Integrated Gate)
- Gate: `npm test` 3921 tests / 3880 pass / **fail 0** / 41 skipped, exit 0; `npm run lint` exit 0; `npm run format:check` exit 0; `npm run build` (prebuild `node scripts/i18n-scan.mjs` + `vite build`) exit 0
- Release: annotated tag `v3.31.0` by explicit candidate SHA (object `48a70f945a5b5218bc7986a7755af1a41e9088bf`, `^{commit}` = candidate, `ls-remote` matches) — run 50509049721, overall `failure` via the unrelated `e2e` job, **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:3.31.0`) — `.planning/milestones/v3.31-MILESTONE-AUDIT.md` Release & Tag Facts + Publish Record
- Ledger: 8/8 needs-validation leads NV1–NV8 terminal `fixed` with named red-first regression tests — `.planning/milestones/v3.31-MILESTONE-AUDIT.md`; 195 review disposition 0 open; 26 CI actions pinned to 40-hex SHAs

## Run-2 security audit closure (v3.31.5 + v3.31.6 + v3.31.7)

- Audit `projects-studio-run-2` at source `c000d3bd` (`v3.31.4`): 18 confirmed findings F1–F18 + 8 needs-validation leads NV1–NV8, all 26 fixed in `ea9041dd` with regression pins; disposition record `.planning/milestones/v3.31-RUN2-AUDIT-CLOSURE.md` — 0 open.
- `v3.31.5` (`550b6a87`): tag run `50679676739` fully green (`build`, `e2e`, `docker-build`, `wiki-fence`, `docker-publish` all `success`); full suite 3969 tests / 3921 pass / 0 fail / 48 skipped.
- `v3.31.6`: WR-14/WR-15 fixture coverage rebound in `test/qualify-gate-tools.test.mjs` (both reach their own branches under a committed fixture repo) + post-fix one-shot semgrep (`--config auto`, 552 files, 65 results = 40 non-literal-regexp + 25 known false positives, zero on security surfaces) and knip 6.57.0 (32 unused files / 87 exports / 2 duplicate exports, 0 actionable); `npm test` 3969 tests / 3921 pass / 0 fail / 48 skipped, exit 0; lint / format:check / build exit 0.
- `v3.31.7`: D89-01 flake fixed at its root — `collectInstanceFiles()` in `export/backup.js` excluded the live SQLite engine files (`projects.db`, `-wal`, `-shm`, `-journal`); regression + parallel repro harness verification recorded in [v3.31-RUN2-AUDIT-CLOSURE.md](v3.31-RUN2-AUDIT-CLOSURE.md) (section D). Release commit `4977205a`, tag `v3.31.7` by explicit SHA (tag object `083ebf4f`), tag run `50782829100` all success on attempt 1 including `docker-publish`; main run `50782790952` success; Pages `50782790845` success.

## Gap closure (v3.30.1)

- 2026-12-17: the verification refresh (`190-VERIFICATION.md`) returned `gaps_found` (33/36 must-haves) and `190-REVIEW.md` opened 7 findings against the premature v3.30.0 close. The v3.30.0 close baseline above stays history.
- Gap-closure plans 190-09..190-12 fixed all 7 findings red-first: CR-01 `4c58448c` (MCP get_backup_status visibility), CR-02 `b3df4f17`/`3f0fff98` (F15 pg row lock + in-tx role re-reads), WR-01 `b3df4f17`/`3f0fff98` (scoped updateDoc + deferred emit), WR-02 `dca68c3a`/`05274527`/`46d56052` (restore list/preview/download/stat per-run visibility), WR-03 `dabd83b7` (IPv6 deny-list alternate shapes), IN-01 `9c0da407` (pushTest id guard), IN-02 `513f0a8f` (legacy keptPosition visibility filter).
- Disposition ledger `190-REVIEW-DISPOSITION.md` reconciled to 0 open / 7 fixed by plan 190-13 (bookkeeping: audit addendum, REQUIREMENTS, ROADMAP, PROJECT, MILESTONES, this file).
- The gap-closure candidate re-ships as release `v3.30.1` in plan 190-14 (release/tag/publish facts appended there).
- 2026-12-17 plan 190-14: release identity synced to 3.30.1 red-first (`92389391` — RED observed: `'3.30.1' !== '3.30.0'` on the REL-01 pin, GREEN after pin + CHANGELOG edits, 2/2); one format-only prettier fix of `test/membership.test.mjs` (`1e46016d`) between gate runs. Integrated gate re-run at the final candidate `1e46016d`: `npm test` 3832 tests / 3798 pass / fail 0 / 34 skipped, exit 0; lint / format:check / build exit 0 (first run: format:check exit 1 on `test/membership.test.mjs`, fixed per the plan's format-only protocol).
- 2026-12-17 plan 190-14 publish: `main` pushed `f2a867f5..1e46016d` (24 commits); annotated tag `v3.30.1` by explicit candidate SHA (object `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274`, `^{commit}` = candidate, `ls-remote` matches); tag-triggered run `50111573959` concluded `failure` via the unrelated `e2e` job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:v3.30.1`) — recorded verbatim in the audit's v3.30.1 Publish Record; `.planning`-only follow-up push exempt from retagging.

## Gap closure round 2 (v3.30.2)

- 2026-12-17: the fresh review round (`190-REVIEW.md`, reviewed 2026-12-17T19:28:26Z) opened 8 findings against the v3.30.1 close — CR-03, CR-04, WR-04, IN-03, IN-04, IN-05, CR-05, IN-06. Fix plans 190-15 (CR-03/CR-04/WR-04/IN-04: `8b809b31`, `4bc58588`), 190-16 (IN-03/IN-05: `aa876677`, `bb001b69`) and 190-18 (CR-05/IN-06: `37078efc`, `e933b549`) fixed all eight red-first; the disposition ledger reads 0 open / 15 fixed. `190-VERIFICATION.md` stays historical.
- 2026-12-17 plan 190-17: release identity synced to 3.30.2 red-first (release-identity commit `6e8b208c` — RED observed `'3.30.2' !== '3.30.1'` on the REL-01 pin, GREEN after pin + CHANGELOG edits, 2/2). Integrated gate at the candidate: `npm test` 3840 tests / 3806 pass / fail 0 / 34 skipped, exit 0; lint / format:check / build exit 0. `main` pushed `be422444..6e8b208c` (16 commits); annotated tag `v3.30.2` by explicit candidate SHA (object `694ab1c5f371d57868d76a769b58f92bfcfd1874`, `^{commit}` = candidate, `ls-remote` matches); tag-triggered run `50149495776` concluded `cancelled` via the cancelled `e2e` job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:v3.30.2`) — recorded verbatim in the audit's v3.30.2 Publish Record.

## Gap closure (v3.31.1)

- 2026-12-19: the verification refresh (`196-VERIFICATION.md`) returned `gaps_found` (28/29) and `196-REVIEW.md` opened 3 warning + 2 info findings against the v3.31.0 close. The v3.31.0 close baseline above stays history.
- Plan 196-05 fixed all five findings red-first — WR-02 fail-closed split-uses scanner (`1a70c4c2`), WR-03 full block-scalar header/comment support (`2373b0b5`), IN-01 single-scalar parseUsesRef unwrap (`c63b9ecb`), WR-01 dynamic rel01Message/EXPECTED_VERSION, IN-02 archive-repoint obligation in the v3.31 residual ledger; `196-REVIEW-DISPOSITION.md` closed to 0 open / 5 fixed (ledger close `caec3f29`).
- Release identity synced to 3.31.1 red-first (release-identity commit `c2f78eebb11e575fceea274e814614f39656b541`); the single chained integrated gate facts are in `.planning/milestones/v3.31-MILESTONE-AUDIT.md` `### Integrated Gate (v3.31.1)`.
- Annotated tag `v3.31.1` created by explicit candidate SHA (object `7af86b380a9e26fde5064913262e20f21eef8a3c`, `^{commit}` = candidate, `ls-remote` matches); tag-triggered run `50536312944` concluded overall `failure` via the unrelated `e2e` job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:3.31.1`) — `.planning/milestones/v3.31-MILESTONE-AUDIT.md` Release & Tag Facts (v3.31.1) + Publish Record (v3.31.1).
- The v3.31.0 tag stays untouched (object `48a70f945a5b5218bc7986a7755af1a41e9088bf`, target `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611`).

## Gap closure (v3.31.2)

- 2026-12-19: the incremental 196-REVIEW round (at commit `7fb3918a`) opened WR-04 (the only open finding) against the v3.31.1 close — the pin-guard scanner did not recognize whitespace-before-colon and quoted `uses`/`run`/`script` key spellings. The earlier v3.31.0/v3.31.1 baselines above stay history.
- Plan 196-08 fixed WR-04 red-first — commit `9aa3d2ed`: `USES_LINE`/`USES_SPLIT`/`BLOCK_HEADER` accept whitespace-before-colon and quoted `uses`/`run`/`script` keys ((?:^|\s) anchor covering quoted block-scalar headers); the YAML flow-mapping limitation ({ uses: ... }) is documented not-enforced in the suite header beside the cross-major SHA-comment caveat; `196-REVIEW-DISPOSITION.md` closed to 0 open / 6 fixed.
- Release identity synced to 3.31.2 red-first (release-identity commit `62378ea664ce3f610258ab11857826cabf0abbd4`); the single chained integrated gate facts are in `.planning/milestones/v3.31-MILESTONE-AUDIT.md` `### Integrated Gate (v3.31.2)` (npm test 3922/3881/fail 0/41 skipped, lint/format:check/build exit 0, wall 693s).
- Annotated tag `v3.31.2` created by explicit candidate SHA (object `f08052529011304e222fa6cd84f7319bbd82b2c8`, `^{commit}` = candidate, `ls-remote` matches) after the one-way push was approved at the blocking-human checkpoint:decision; tag-triggered run `50546483169` concluded overall `failure` via the unrelated e2e job while **`docker-publish` = `success`** (image `ghcr.io/jmaillot/projects-studio:3.31.2`) — `.planning/milestones/v3.31-MILESTONE-AUDIT.md` Release & Tag Facts (v3.31.2) + Publish Record (v3.31.2).
- The v3.31.0 and v3.31.1 tags stay untouched (objects `48a70f945a5b5218bc7986a7755af1a41e9088bf` / `7af86b380a9e26fde5064913262e20f21eef8a3c`, targets `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` / `c2f78eebb11e575fceea274e814614f39656b541`).

## Key Constraints (this milestone)

- **Terminal-verdict rule**: every lead NV1–NV8 ends `fixed` (named regression test that fails without the fix, demonstrated red-then-green) or `accepted-risk` (observed evidence + rationale); no lead remains `needs-validation` at close.
- **Live PostgreSQL**: NV1 and NV6 verdicts are backed by a live local disposable `postgres:17-alpine` container on loopback (Docker available); the default test suite keeps zero live-PostgreSQL dependency.
- **Verdict-scoped fixes only**: no architectural rewrites beyond the minimum fix each verdict requires; accepted-risk with observed rationale is a valid verdict.
- **CI pinning**: every `actions/*` / `docker/*` `uses:` reference pinned to a full 40-hex commit SHA with a trailing version comment; a repository guard test enforces the invariant; the 26 semgrep accepted-risk rows are recorded closed (annotate the archived triage, never rewrite it).
- **Evidence base read-only**: `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md` is reference only, never modified.
- **Zero new deps; pins discipline** as usual (data-a/v/r, verbs, locales ×5); phase numbering continues from v3.30 Phase 190.

## Accumulated Context

### Decisions (Phase 196, 2026-12-19)

- Release sequence: `main` pushed `3be94da0..cdf845c5` with no tag yet (tracer task verified origin/main reaches the gated candidate); annotated tag `v3.31.0` created by the explicit 40-hex candidate SHA `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` extracted from the audit Integrated Gate row — never HEAD~1 or a relative ref — after the user approved the one-way tag push at the checkpoint:decision (gate blocking-human).
- Publish observation: tag-triggered run `50509049721` concluded overall `failure` via the unrelated `e2e` job (4 failed in `e2e/time-timer-flows.spec.mjs` 172-02-02, 159 passed) while `docker-publish` = `success` (image `ghcr.io/jmaillot/projects-studio:3.31.0`, `:3.31`, `:latest`) — recorded verbatim in `.planning/milestones/v3.31-MILESTONE-AUDIT.md` Release & Tag Facts + Publish Record; no re-tag on failure per AGENTS.md.
- 196-05 review fixes: all five 196-REVIEW findings fixed red-first (WR-01 dynamic rel01Message/EXPECTED_VERSION, WR-02 fail-closed split-uses scanner, WR-03 full block-scalar header/comment support, IN-01 single-scalar parseUsesRef unwrap, IN-02 archive-repoint obligation) — `196-REVIEW-DISPOSITION.md` 0 open / 5 fixed.
- v3.31.1 patch release: the v3.31.0 tag is immutable (AGENTS.md), so the 196-05 code-bearing fixes re-ship as patch release 3.31.1 — release identity red-first, one-way tag push approved at the blocking-human checkpoint, annotated tag `v3.31.1` by explicit candidate SHA `c2f78eebb11e575fceea274e814614f39656b541` (object `7af86b38`), push and publish observed.
- v3.31.2 patch release (gap closure round 2): incremental 196-REVIEW raised WR-04 (pin-guard scanner vs valid YAML `uses`/`run`/`script` key spellings); plan 196-08 fixed it red-first (`9aa3d2ed`; flow-mapping limitation documented; disposition 0 open / 6 fixed), so the close surface re-shipped as patch release 3.31.2 — release identity candidate `62378ea664ce3f610258ab11857826cabf0abbd4`, integrated gate exit 0 at the candidate, annotated tag `v3.31.2` (object `f0805252`) after checkpoint approval, run 50546483169 `docker-publish` = `success`; v3.31.0 and v3.31.1 tags immutable.

### Decisions (Phase 195, 2026-12-19)

- CI-01: all 26 `uses:` refs across `ci.yml` (19), `d89-proof.yml` (3), `pages.yml` (4) pinned in place to 10 verified 40-hex SHAs with `# vX.Y.Z` comments (commit `f6469fa9`, 26 ins / 26 del); action majors preserved (pages v4/v3, ci/d89 v7/v3/v5/v6), triggers/permissions/tag gate byte-identical.
- CI-01 guard: zero-dependency `test/ci-action-pinning.test.mjs` with action-keyed `EXPECTED_SHAS` allow-list (8 actions / 10 SHAs), YAML block-scalar/comment/quote-aware scanner, fixture both-direction discrimination, SC4 preservation test; red-first proven at 26 violations on pre-fix tree (`78171290`) → green 4/4.
- CI-02: additive `195-SEMGREP-CLOSURE.md` records archived v3.30 semgrep rows 1–26 closed with pinned file:line evidence (`90fda02d`); archived triage and `.planning/milestones/` byte-identical vs `02eefc28`.
- Review 195-REVIEW.md: 0 critical / 4 warning / 2 info, all 6 recorded open in `195-REVIEW-DISPOSITION.md` and deferred to Phase 196 SC4 (WR-01/WR-02/WR-03 guard scanner robustness, WR-04 pre-existing `d89-proof.yml` matrix.slot interpolation, IN-01/IN-02 info); UAT 4/4 prohibition checks passed with structural diff evidence.
- Release sequencing deferred: no tag, no `package.json` bump, no `CHANGELOG.md` edit, pre-existing `test/release-identity.test.mjs` carve-out left untouched — Phase 196 owns the release.

### Decisions (Phase 194, 2026-12-19)

- NV4: `treeIdentityProblems` binds the executed tree to the sealed candidate (`candidateSha`, `treeSha`, `PINNED_INPUTS` digests, absent/malformed seal refusal) before `runGateCommands`; refusal exits 1 with no child/row, archived seal read-only via `--seal <file>`.
- NV4 residuals: `git status --porcelain --untracked-files=normal` pinned on argv, `git ls-files -v` refuses `assume-unchanged`/`skip-worktree` tags; CR-03 archive write guard widened to `.planning/milestones/` (reads stay `ARCHIVE_ROOT`); gitignored paths documented as outside the binding.
- NV7: webhook passes serialized on `webhookDeliveryChain` via `serializeWebhookWork` (rejection-suppressing tail); test-send route runs enqueue, row read, token-gated injectables/clock, `deliverWebhook` and outcome read in ONE serialized unit; serialization-only, no DDL/lease column.
- NV7 residuals: `delayMs` restricted to token-gated `webhookTestFetch` (finite, clamped 10 s); `/api/internal/webhook-pass` guard unchanged; fire-and-forget post-commit kick and 30 s tick keep `.catch`.
- Review disposition 0 open: WR-01 sibling `scripts/qualify/lane-runner.mjs` archive guard deferred to Phase 196 ledger; IN-01 dead guard skipped; IN-02 sparse-checkout operator note deferred; UAT 6/6 prohibition checks passed with structural diff evidence.

### Decisions (Phase 193, 2026-12-18)

- NV3: present invalid member `c` normalises to `#6B7280` on both read (`normalizeDoc`) and write (`docFromClient`) funnels, absent `c` is never injected; client `av()` validates hex and escapes initials, guarded `mem()` rejects id-less/array entries; malformed stored rosters pass through the read funnel unchanged and are dropped on the write roster only.
- NV8: `OIDC_ENABLED=true` with empty `APP_URL` refuses at boot (exit 1, names both variables), gate inserted after the WR-04 MAILER gate and before `server.listen`; `APP_URL` mandatory under OIDC documented in `.env.example`, `docs/DEPLOY.md`, EN/FR wiki twins.
- Review disposition: CR-01/WR-02/WR-03 fixed red-first; WR-01 deferred, IN-01 deferred, IN-02 skipped (193-REVIEW-DISPOSITION.md, 0 open). UAT 17/17 prohibition checks passed with Docker HTTP/boot probes + diff checks.

### Decisions (entering this milestone)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- Phase numbering continues from v3.30's Phase 190 → v3.31 phases are 191–196.
- v3.31 roadmap grouping: 191 = NV1 + NV6 (PostgreSQL transaction semantics, shared live-PG harness); 192 = NV2 + NV5 (proxy/client identity); 193 = NV3 + NV8 (client + OIDC); 194 = NV4 + NV7 (delivery/tooling integrity); 195 = CI-01 + CI-02 (CI supply-chain pinning); 196 = CLOSE-01 (campaign close).
- Phases 191–195 are independent surfaces (no inter-phase dependency); Phase 196 depends on Phases 191–195.
- Execution is sequential on `main` (`use_worktrees=false`); `code_review=true` (review findings dispositioned at close).
- The audit's `NEEDS-VALIDATION.md` carries per-lead bounded resolution plans — phases reference their fingerprints and treat the plans as research input, not mandate.

### Decisions (prior milestones)

- Tag rule (v3.27/171): code-bearing pushes to `main` require a release tag; `.planning`-only pushes exempt.
- Phase numbering continues from v3.28's Phase 178 → v3.29 phases are 179–182.
- Phases 181 and 182 touch disjoint surfaces (`mcp.js` vs `server.js` logo sites) — parallelizable with 179/180 if desired; 180 follows 179 on the shared archive-shape contract.
- The audit's `FINDINGS-DETAIL.md` carries per-finding remediation strategies and concrete code changes — phases reference their finding fingerprints and treat those strategies as research input, not mandate.

### Blockers

- (none open — milestone closed)
- RESOLVED 196-02: 191-01 discovery — test/release-identity.test.mjs CHANGELOG-link test fails after archive commit b6cfeef4 moved .planning/v3.30-MILESTONE-AUDIT.md; 3 CHANGELOG links healed red-first by plan 196-02 (see 196-REVIEW/audit residual ledger)
- RESOLVED 196-02 (recorded in the v3.31 residual ledger): Phase 194 review residual — `scripts/qualify/lane-runner.mjs` CR-03 archive write guard scope; accepted as residual per the ledger rationale
- CLOSED (operator note, no action): Phase 194 IN-02 — fail-closed `git ls-files -v` refusal rejects legitimate sparse-checkout `skip-worktree` entries; intentional per 194-05, no guard weakening
- RESOLVED 196-02: Phase 195 review findings (WR-01..WR-04, IN-01, IN-02) — all 6 fixed red-first with guard-scanner hardening + `d89-proof.yml` env-indirection; `195-REVIEW-DISPOSITION.md` closed to 0 open
- DONE 196-03/196-04: release executed — release identity 3.31.0, integrated gate exit 0 at candidate `07c4569c`, annotated tag `v3.31.0` pushed, docker-publish success (run 50509049721)
- RESOLVED 196-05: 196 review findings WR-01..WR-03, IN-01, IN-02 fixed red-first — 196-REVIEW-DISPOSITION.md 0 open
- DONE 196-06/196-07: v3.31.1 gap-closure patch — release identity 3.31.1, integrated gate exit 0 at candidate `c2f78eeb`, annotated tag `v3.31.1` pushed, docker-publish `success` (run 50536312944)
- RESOLVED 196-08: 196 review WR-04 fixed red-first — 196-REVIEW-DISPOSITION.md 0 open / 6 fixed
- DONE 196-09/196-10: v3.31.2 gap-closure patch — release identity 3.31.2, integrated gate exit 0 at candidate `62378ea6`, annotated tag `v3.31.2` pushed, docker-publish `success` (run 50546483169)

## Session Continuity

**Last session:** 2026-12-20T09:45:00.000Z
**Stopped at:** Milestone v3.31 complete and archived (phases 191–196 moved to milestones/v3.31-phases); v3.31.0 + v3.31.1 + v3.31.2 released and published
**Resume file:** None

- **Last action:** Milestone v3.31 archived — ROADMAP collapsed to milestone grouping, REQUIREMENTS archived, PROJECT evolved, RETROSPECTIVE updated; override_closeout recorded (all 6 phases stale at close after the residual debt pass, owner proceed-anyway; suite 3936/3888/0/48 green on the settled tree; 1 newly acknowledged, 51 carried forward). Prior action — residual debt pass fixed 11 actionable audit items red-first (commits `8553b16c`, `2d0ef347`, `9635ab32`, `60a91491`, `25e5dcb9`, `872f210c`, `6b58a9bc`), recorded dispositions in `.planning/milestones/v3.31-RESIDUAL-DISPOSITIONS.md`, and re-verified `npm test` 3936/3888/0/48, lint/format:check/build exit 0. Prior action — Plan 196-10 executed the v3.31.2 gap-closure release: annotated tag `v3.31.2` by explicit candidate SHA (object `f0805252`), run 50546483169 `docker-publish` = `success`.
- **Next action:** Run `/gsd-new-milestone` to define the next milestone.
- **Full context:** `.planning/milestones/v3.31-MILESTONE-AUDIT.md` · `.planning/milestones/v3.31-RESIDUAL-DISPOSITIONS.md` · `.planning/milestones/v3.31-phases/196-campaign-close/196-VERIFICATION.md` · `~/security-audit-skill/Projects-Studio/run-1/NEEDS-VALIDATION.md`

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| *(no plans executed yet this milestone)* | | | |
| Phase 179 P01 | 10 min | 3 tasks | 3 files |
| Phase 179 P02 | 21 min | 3 tasks | 4 files |
| Phase 187 P01 | 29 min | 2 tasks | 4 files |
| Phase 187 P02 | 576min wall (incl ~6h stalled gates) | 2 tasks | 5 files |
| Phase 187 P03 | 24min | 3 tasks | 7 files |
| Phase 187 P04 (gap closure) | 31min | 4 tasks | 3 files |
| Phase 188 P01 | 10 min | 3 tasks | 11 files |
| Phase 188 P02 | 45 min | 3 tasks | 4 files |
| Phase 188 P03 | 21 min | 3 tasks | 9 files |
| Phase 189 P189-01 | 14m | 3 tasks | 5 files |
| Phase 189 P02 | 26m | 3 tasks | 7 files |
| Phase 190 P01 | 4 min | 3 tasks | 3 files |
| Phase 190 P02 | 28 min | 2 tasks | 2 files |
| Phase 190 P03 | 25m | 3 tasks | 9 files |
| Phase 190 P04 | 24m | 3 tasks | 8 files |
| Phase 190 P05 | 19 min | 2 tasks | 9 files |
| Phase 190 P06 | ~18 min | 2 tasks | 4 files |
| Phase 190 P07 | ~25 min | 2 tasks | 6 files |
| Phase 190 P08 | 18min | 2 tasks | 5 files |
| Phase 191 P01 | 5 min | 2 tasks | 3 files |
| Phase 191-postgresql-transaction-semantics P02 | 20 min | 3 tasks | 3 files |
| Phase 192 P01 | 12 min | 3 tasks | 6 files |
| Phase 192 P03 | 7 min | 3 tasks | 9 files |
| Phase 192 P02 | 25 min | 2 tasks | 3 files |
| Phase 193 P01 | 19 min | 2 tasks | 3 files |
| Phase 193 P03 | 5 min | 3 tasks | 5 files |
| Phase 193 P02 | 13 min | 2 tasks | 5 files |
| Phase 193 P04 (gap closure) | 6 min | 2 tasks | 4 files |
| Phase 194 P01 | 5 min | 2 tasks | 2 files |
| Phase 194 P02 | 5 min | 2 tasks | 2 files |
| Phase 194 P03 | 20m | 2 tasks | 2 files |
| Phase 194 P04 | 35m | 2 tasks | 2 files |
| Phase 194 P05 | 20 min | 2 tasks | 2 files |
| Phase 194 P06 | 25 min | 2 tasks | 2 files |
| Phase 195 P01 | 28 min | 2 tasks | 5 files |
| Phase 196 P01 | ~15 min | 3 tasks | 1 files |
| Phase 196 P02 | ~5 min | 3 tasks | 5 files |
| Phase 196 P03 | 14 min | 2 tasks | 5 files |
| Phase 196 P05 | 4 min | 3 tasks | 4 files |
| Phase 196 P06 | ~14 min (gate wall 688s) | 2 tasks | 5 files |
| Phase 196 P07 | ~35 min (incl 18m CI watch) | 2 tasks | 6 files |
| Phase 196 P08 | 3 min | 2 tasks | 3 files |
| Phase 196 P09 | ~14 min (gate wall 693s) | 2 tasks | 5 files |
| Phase 196 P10 | 62 min | 3 tasks | 6 files |

## Decisions

- [v3.31 roadmap]: six phases (191–196) from the 11 milestone requirements — lead phases grouped by shared surface/verdict theme (NV1+NV6 live-PG, NV2+NV5 proxy identity, NV3+NV8 client/OIDC, NV4+NV7 delivery/tooling), CI pinning standalone (CI-01+CI-02), campaign close last (CLOSE-01) depending on 191–195
- [v3.31 roadmap]: phases 191–195 carry no inter-phase dependency; phase 196 depends on all five; execution sequential on `main` (`use_worktrees=false`)
- [v3.31 roadmap]: terminal-verdict rule embedded in every lead phase's success criteria — fixed (named red-first regression test failing without the fix) or accepted-risk (observed rationale); no lead left needs-validation
- [v3.31 roadmap]: phase 195 records the 26 semgrep accepted-risk rows closed via additive annotation to the archived v3.30 triage (annotate-not-rewrite discipline)
- [Phase 179]: tablesForScope instance branch returns the frozen TABLES array by reference (identity-pinned in test) so the DR path is provably unchanged
- [Phase 179]: CREDENTIAL_TABLES lives test-side only - the writer never grows a second classification list (single allow-list doctrine, export/restore.js:47-51)
- [Phase 179]: Old-contract assertions re-pinned in the same plan/commit as the fix (project 22-table pin, three skip-report sites) so the suite is green at every commit
- [Phase 179]: Pre-fix-shape tolerance pinned test-side: a re-widened 22-table workspace archive restores through the untouched reader (export/restore.js zero-diff), operational rows reported from the manifest, never inserted — SC3 - archives published before the fix are immutable and cannot be re-minted; tolerance must be exercised, never a reader-side branch
- [Phase 179]: Tier boundary documented canonical-first (DEPLOY.md §9 → EN → FR wiki); pre-change scoped archives stated as credential-bearing and immutable by design — no remediation claim — T-179-07/T-179-09: the docs are the only place an operator learns what a scoped archive contains; over-claiming remediation would be false
- [Phase 179]: SC4 recorded as a one-time manual red-then-green replay against 5d6a92a6^ (pre exit 1, post 21/21/0, backup.js restored byte-identically) — never a CI step; the verbatim 3.29.0 CHANGELOG bullet is queued in 179-02-SUMMARY.md for the milestone close — T-179-10/T-179-11: falsifiability requires mutating a tracked production file mid-run; the CHANGELOG is mechanically pinned by release-identity
- [Phase 187]: MED-05 stage-2 account budget is 10 (not plan's 5) to preserve the D-68/D-03 pinned one-budget-of-10 password-step contract; from one IP the effective limit is unchanged, distributed floods now drain one account budget
- [Phase 187]: Login throttle key vocabulary is now login-ip|<ip> (pre-lookup) + login-acct|<user.id> (pre-verifyPassword); both cleared on completed logins, neither touched by the 2FA-challenge branch (D-68); completed-2FA clear at ~server.js:9712 wipes both stages
- [Phase 187]: MED-06 gate keys on oidc_identities row presence (A1 verified-at-link-time); stamp by row id; refusals fail-closed citing D-114
- [Phase 187]: Test harness seeds a verified fixture operator (seedOperator opt-out) instead of weakening the D-03 gate
- [Phase 187]: LOW-04: recovery codes salt-scrypt under the password scrypt$ family (N=16384/8/1, dkLen 32); verify honors stored params; D-06 legacy sha256 rows verify until their consuming burn (re-salt by construction, no sweep)
- [Phase 188]: CR-01 closure: resolveEndpointSafe runs AFTER pushSubscriptionWorkspace on both push routes (POST: only when !existing, IN-03) — non-member uniform 404, no DNS oracle
- [Phase 188]: WR-02: PUSH_TEST_DNS_MAP is test-only — honored only under PUSH_TEST_DNS_MODE=1, boot hard-fails otherwise; the fake map is fail-closed (unmapped/malformed deny, trailing-dot normalizes, no public fallback)
- [Phase 188]: WR-07: deniedIp normalizes IPv4-mapped IPv6 (dotted/hex/uncompressed; unparsable tail fails closed) and denies CGNAT 100.64/10, 6to4 2002::/16, site-local fec0::/10
- [Phase 188]: WR-05: device-cap count+insert is one db.tx (pg user-row for update, SQLite mutex); WR-03: email lease stamps at claim time unless a test now is injected; WR-04: malformed-ctx dead write attempt-guarded; WR-06: enablePush unsubscribes on refusal
- [Phase 189]: MED-09: retention logic extracted to root module file-retention.mjs (tz.js/pass-token.mjs pattern) so tests import without booting server.js
- [Phase 189]: MED-09: orphan sweep is fail-closed — corrupt workspace doc aborts with zero removals + logWarn (unknown references, not no references)
- [Phase 189]: MED-09: delete-route purge matches exact uploadTag via tagged-upload regex only — never uploadOwnedBy (legacy allowance would delete foreign binaries)
- [Phase 189]: MED-09: fixed 24h grace ORPHAN_GRACE_MS, no env knob; warn callbacks carry basename + errno only
- [Phase 189]: D-04/D-05 timer gates sit after the archived refusal and enforce the PUT funnel's single permission ladder (canSeeProject + projectPermFor >= 'Can edit') on the stored doc project with live team ids
- [Phase 189]: Both timer gates fail CLOSED on a missing stored project with an explicit !project term — canSeeProject(undefined) returns true, so the predicates alone would fail open
- [Phase 189]: timerWriteStopEntry's D-05 gate returns { change: null } (refuse the ENTRY, never the CLOSE) — a throw would roll back the already-issued 'stopped' flip and strand the timer open (172-09 CR-02 dead end)
- [Phase 189]: err.projectPermDenied reuses the existing projectPermDenied code identifier (no new code); the x5 catalogue entries shipped in the same commit as the route emission
- [Phase 189]: 189-02 was the assigned owner of the wave merge gate: full npm test 3809/3775/0-fail/34-skip + format:check green after formatting exactly the 6 touched files
- [Phase 190]: Ledger mapping note doctrine: audit severity (MED-08 low, LOW-04 medium, F15 medium, F17 low) lives in the 20-row ledger + mapping notes only — requirement IDs never renumbered
- [Phase 190]: F15/F17 ledger rows stay open targeting plans 190-02/190-03; campaign close traceability row flips only in plan 190-07
- [Phase 190]: v3.30 severity accounting corrected to 10 medium + 10 low (audit-severity correction, not audit-evidence change)
- [Phase 190]: F15 race delivery: single-write pipelined raw-socket pair (pipePair) — separate-socket Promise.all serializes handlers in separate macrotasks on SQLite (measured 200/409 pre-fix); pipelined pair reproduces 200/200 + zero owners deterministically
- [Phase 190]: F15 PATCH×PATCH behavioral race is unobservable over HTTP (bodied pipelined dispatch deferred until previous body stream consumed; measured 200/403 x10 pre-fix) — covered by behavioral invariant pin + red-first static in-tx contract cell
- [Phase 190]: F15 keyed refusals throw inside db.tx and map outside (lastOwnerLeaves/needOwner unchanged), mirroring the WR-02 pushDeviceLimit precedent; pre-tx ownerCount sites at server.js:8552/8637 flagged out-of-scope for backlog
- [Phase 190]: F17: one shared fail-closed per-run backup visibility predicate (src/core/backup-visibility.js) with explicit per-surface instanceTier posture ('admin' history metadata / 'operator' gated surfaces)
- [Phase 190]: F17: verify surfaces refuse invisibly BEFORE any checksum write, joining the missing-filename guard (keyed restoreArchiveMissing / toolError, no existence oracle)
- [Phase 190]: 188 WR-02 behavioral race unobservable over HTTP on SQLite (bodied pipelined dispatch waits for the previous body stream; measured 200/200 pre-fix) — red-first static in-tx contract cell + behavioral invariant pins per the F15 membership precedent
- [Phase 190]: 188 WR-03 deniedIp is now numeric fail-closed (net.isIP, v6 hextet expander, embedded IPv4 extraction for ::/96 + ::ffff:0:0/96 + 64:ff9b::/96); textual IPv6 prefix regex removed
- [Phase 190]: 188 WR-01: enablePush unsubscribes only on the definitive 409 pushDeviceLimit; transient 0/429/5xx and 409 pushEndpointOwned keep the local subscription
- [Phase 190]: 190-05 flipped 185/186/187 VALIDATION to validated against live evidence (89 targeted tests exit 0, cells grep-verified) and closed all 185-189 disposition ledgers to zero-open with cited fixes + rationale-backed deferrals
- [Phase 190]: 190-05 finalized F15 (8d9d3144/ff0b2466) and F17 (d3ce327b/57e24c0e/8b9b3555) rows in the 20-row ledger as fixed with real cell names read from the test files; Campaign close traceability row stays Not started for 190-07
- [Phase 190]: 190-06 semgrep re-sweep ran once with the local 1.189.0 binary (npx semgrep exits 1 — deviation recorded verbatim); 91 results triaged 0 fixed / 26 accepted-risk / 65 false-positive, zero findings on touched surfaces, taint-rule timeouts on server.js/actions.js disclosed as coverage caveat, not escalated
- [Phase 190]: 190-07 release identity red-first: suite green at 3.29.14 -> npm version 3.30.0 -> observed RED (pin+heading stale) -> pin+CHANGELOG fix -> green; release commit 219748a4 is the measured D-06 candidate
- [Phase 190]: 190-07 integrated gate ran once at 219748a4 (npm test 3825/3791/fail 0/34 skip; lint/format:check/build exit 0, rc=0); counts recorded verbatim in 190-VERIFICATION.md ## Integrated Gate for 190-08 to copy
- [Phase 190]: 190-07 CHANGELOG: ## [3.29.15] phase-189 backfill placed above untouched ## [3.29.14] stating phase 189 shipped untagged; no 3.29.5/3.29.6 fabricated; Full-detail links limited to the three .planning files existing at the release commit
- [Phase 190]: close bookkeeping — the 20-row ledger is 10 audit-medium + 10 audit-low with stable IDs (audit severity lives in the ledger mapping note, never a renumber) and the close condition counts the 20 confirmed audit findings
- [Phase 190]: F15 in-transaction last-owner guard (leave/DELETE/PATCH count owners inside db.tx, keyed refusals mapped outside) and F17 shared fail-closed per-run backup visibility predicate fixed red-first
- [Phase 190]: 186 review warnings dispositioned deferred with per-row rationale; all 185–189 disposition ledgers closed to zero open rows
- [Phase 190]: semgrep `--config auto` re-sweep ran once with the local 1.189.0 CLI (`npx semgrep` deviation recorded verbatim); 91 results triaged 0 fixed / 26 accepted-risk / 65 false-positive, zero escalated
- [Phase 190]: release sequence locked — release-identity commit (candidate 219748a4) → single D-06 gate at the candidate → `.planning`-only seal commit → push main → explicit-SHA annotated tag `v3.30.0` → docker-publish confirmation
- [Phase 190, 2026-12-17]: 190-VERIFICATION gaps_found (33/36) superseded the premature v3.30.0 close — the gap-closure wave 190-09..190-14 re-ships the fix surface as v3.30.1; the v3.30.0 tag/history stays on record untouched
- [Phase 190, 2026-12-17]: the 7 190-REVIEW findings (CR-01, CR-02, WR-01..03, IN-01..02) are fixed red-first by plans 190-09..190-12; the disposition ledger is at 0 open / 7 fixed with each Source cell citing the fixing plan, real short SHA, test file and exact regression cell
- [Phase 190, 2026-12-17]: v3.30.1 release sequence executed and observed — release-identity candidate (`92389391`, 3.30.1 across package/lock/pin/CHANGELOG, RED-first) → format-only prettier fix (`1e46016d`) → integrated gate green at the candidate (3832/3798/fail 0/34 skip, lint+format:check+build exit 0) → push main (`f2a867f5..1e46016d`, 24 commits) → annotated tag `v3.30.1` by explicit candidate SHA (object `004b803dffcb3e53b83c78f6d61d6ba6ebbb2274`, `^{commit}` = candidate, ls-remote match) → docker-publish confirmed via `gh run view` on tag-triggered run `50111573959` (docker-publish `success`, run conclusion `failure` via unrelated e2e — recorded verbatim)
- [Phase 190, 2026-12-17]: v3.30.2 release sequence executed and observed — release-identity candidate (`6e8b208c`, 3.30.2 across package/lock/pin/CHANGELOG, RED-first) → integrated gate green at the candidate (3840/3806/fail 0/34 skip, lint+format:check+build exit 0) → push main (`be422444..6e8b208c`, 16 commits) → annotated tag `v3.30.2` by explicit candidate SHA (object `694ab1c5f371d57868d76a769b58f92bfcfd1874`, `^{commit}` = candidate, ls-remote match) → docker-publish confirmed via `gh run view` on tag-triggered run `50149495776` (docker-publish `success`, run conclusion `cancelled` via the cancelled e2e job — recorded verbatim); `.planning`-only closure-record push exempt from retagging
- [Phase 191]: 191-01: NV1 fixed at the adapter seam (AsyncLocalStorage ambient client in db-adapter.mjs), not per-call-site scope threading — one seam covers all 39 module-level-only tx bodies plus helper trees
- [Phase 191]: 191-01: live-PG harness test/helpers/pg-live.mjs supports PG_LIVE=1 (disposable postgres:17-alpine, freePort loopback, idempotent teardown) and POSTGRES_TEST_URL supplied mode; default npm test skips all live cells, exit 0, zero Docker
- [Phase 191]: 191-01: GREEN commit uses fix(191-01) scope per plan-mandated message (RED 19e6368a verified RED_EVIDENCE_OK, GREEN d1ef1b8a); no REFACTOR needed
- [Phase 191]: 191-02: NV6 fixed with conditional `update … where revision = ?` predicate; `changes === 0` returns `workspaceChanged` with fresh revision before `syncTaskFts`/webhook/email side effects; live concurrent cell holds an external `for update` row lock to force a deterministic RED
- [Phase 191]: 191-verify: live-PG UAT 5/5 passed against a disposable postgres:17-alpine container; 7/7 live suite; verification passed; 191-SECURITY.md threats_open 0; 191-VALIDATION.md validated 0 gaps; 191-REVIEW-DISPOSITION.md 9/9 fixed
- [Phase 191]: out-of-scope observation for Phase 196 ledger — `mcp.js` `writeDoc` and `server.js` `updateDoc` still lack a cross-writer revision predicate (concurrent writes there can lose updates as NV6 described)
- [Phase 192]: NV5 fixed at the single clientIp seam: hop-aware forwardedClientIp selects parts[parts.length - TRUST_PROXY_HOPS] (default 1, integer 1-10, empty=1, invalid boot-refuses) with net.isIP validation and socket-peer fallback — firstForwardedValue/proto/sameOrigin HARD-05 discipline untouched
- [Phase 192]: NV2: compose TRUST_PROXY flipped to explicit opt-in ${TRUST_PROXY:-false}; no TRUST_PROXY_HOPS environment entry (env_file .env passthrough + code default 1, no shadowing)
- [Phase 192]: 192-03: docs describe the 192-01 contract verbatim — compose TRUST_PROXY default false with explicit .env opt-in, TRUST_PROXY_HOPS default 1 (integer 1-10, boot-refuse, right-hop net.isIP selection, socket-peer fallback); the historic ${TRUST_PROXY:-true} literal is absent from docs/DEPLOY.md and pinned absent
- [Phase 192]: 192-03: Nginx XFF directive ships as the exact pinned literal 'proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;' — snippet spacing amended into the wiki commit instead of loosening the pin
- [Phase 192]: 192-03: NV2 marked complete in REQUIREMENTS.md; NV5 left to 192-02 per the shared-ID gate (192-02 declares NV5, no SUMMARY yet)
- [Phase 192]: 192-02: per-account 2FA companion budgets (2fa-verify-acct shared by both enable routes, 2fa-login-acct on login, 5/15min) bound XFF-rotation code guessing; enable budgets failure-consumed, login companion cleared on success
- [Phase 193]: NV8 docs leg: APP_URL documented mandatory under OIDC across env template, DEPLOY.md and both wiki SSO twins with the exact ${APP_URL}/api/auth/oidc/callback allowlist string pinned in test/oidc-docs.test.mjs
- [Phase 193]: 193-02: NV8 fixed fail-closed at boot — OIDC.enabled && !APP_URL exits 1 naming OIDC_ENABLED and APP_URL, gate immediately after the byte-identical WR-04 MAILER block and before server.listen
- [Phase 193]: 193-02: APP_URL 'https://app.test' pinned into every OIDC-enabled test boot (16 oidc-sso sites incl. FSV_ENV, domain-admission oidcEnv, groups oidcEnv/oidcEntraEnv); BASE_ENV deliberately NOT extended so the unset state stays exercisable
- [Phase 193]: 193-02: redirect_uri expectation moved to the APP_URL-pinned https://app.test/api/auth/oidc/callback; the mock IdP does not validate redirect_uri (oidc-idp.mjs:209) so flows stay green; boot-refusal test captures+stops the boot instead of assert.rejects (a booted RED-state server's pipes measurably hang the finished test process)
- [Phase 193]: 193-04: NV3 malformed-roster closure — `mem()` guards Array.isArray + object entries (arrow const kept, `me()` left unguarded by design); `av()` coerces a non-string name to '' keeping the empty-avatar early return, hex fallback and esc() sites; `avStack()` byte-identical
- [Phase 193]: 193-04: WR-02 reconciled — docFromClient drops non-object roster entries on WRITE only (Array.isArray stored guard + incoming filter); normalizeDoc/normalizeMemberColors still pass malformed entries through unchanged on READ; no new fail()/i18n key/400
- [Phase 193]: 193-04: out-of-scope observation for the Phase 196 ledger — `pageMembers()` still indexes roster entries directly, so a stored `[null,'x',7]` roster (served unchanged by the read funnel by design) still throws at the members-page render; prohibition 4 forbids touching src/pages/members.js
- [Phase 194]: NV4: gate treeIdentityProblems binds the executed tree to the sealed candidate (commit resolution, seal candidateSha/treeSha/files, non-planning diff+untracked) before runGateCommands; refusal exits 1, no child, no row
- [Phase 194]: NV4: read-only --seal <file> seam (default archived 167-SEAL.json); fresh-seal handoff via seal-candidate.mjs --out <dir> then --seal <dir>/167-SEAL.json — archived evidence never mutated; buildGateRow shape unchanged (Q5); sibling asserted-string sites (lane-runner/proof-gate/pg-contrast) are Phase 196 ledger observations (Q4); release-identity.test.mjs CHANGELOG-link failure stays a documented pre-existing carve-out (Q1)
- [Phase 194]: NV7: webhook passes serialized on webhookDeliveryChain (emailDeliveryChain mirror, rejection-suppressing tail); Q3 serialization-only — no lease column/DDL/db-adapter change; delayMs knob test-only in webhookTestFetch, finite non-negative, clamped 10 000 ms
- [Phase 194]: NV7 red-first: pass B re-claimed in-flight row pre-fix (callsOf(rb) 1 !== 0); 46/46 targeted tests + lint/format/build exit 0 post-fix; release-identity CHANGELOG-link failure stays the Q1 pre-existing carve-out
- [Phase 194]: 194-03: absent seal refuses even with explicit --candidate; extra non-pinned seal.files keys deliberately accepted (PINNED_INPUTS authoritative)
- [Phase 194]: 194-04: test-send route delivers through serializeWebhookWork on the shared webhookDeliveryChain (NV7 trigger-wide, serialization-only, no DDL)
- [Phase 194]: NV4 index-flag refusal accepts only normal H entries; lowercase/S tags refuse fail-closed, ls-files failures wrapped — T-194-10 mitigation; verified by temp-repo cells
- [Phase 194]: CR-03 write guard widened to MILESTONES_ROOT (.planning/milestones/); reads stay on ARCHIVE_ROOT — WR-03; sibling milestone writes are preserved evidence
- [Phase 194]: Gitignored paths documented as outside the NV4 binding (assumed provisioned from lockfile) — IN-02 policy edge flagged for review — Documentation-based trust boundary, not lockfile enforcement
- [Phase 194]: 194-06: test-send route enqueue/read/atMs/delivery/outcome in ONE serializeWebhookWork unit; red-first queued-pass-ahead cell (RED 37285ba5 pass B stole row, GREEN 160096a3); IN-01 clock in-unit; 500 enqueue-failure path preserved
- [Phase 196]: 196-02: all six 195 review findings fixed red-first (WR-01..WR-04, IN-01, IN-02) — guard scanner hardened via keyIndent block tracking + termination-before-comment, comment-split-before-quote-strip parseUsesRef(raw) shared helper, non-empty assertion scoped to WORKFLOW_FILES, 3-part comment regex with documented not-cross-checked limitation; invariants preserved (26/19/3/4 counts, EXPECTED_SHAS 8 actions / 10 SHAs)
- [Phase 196]: 196-02: WR-04 fixed via d89-proof.yml step env PROOF_SLOT indirection (upload-artifact line re-measured 66→68, 195-SEMGREP-CLOSURE row 22 annotate-only); 3 CHANGELOG archive links healed to .planning/milestones/v3.30-MILESTONE-AUDIT.md (release-identity 2/2, REL-01 untouched); 195-REVIEW-DISPOSITION.md at open: 0 with real fix SHAs 770bd506/df5b535d
- [Phase 196]: 196-03: release identity synced to 3.31.0 red-first (release-identity candidate 07c4569c — RED observed '3.31.0' !== '3.30.2' at the REL-01 pin, GREEN 2/2 after pin + CHANGELOG edits); integrated gate green in one chained run at the candidate (npm test 3921/3880/fail 0/41 skipped, lint+format:check+build exit 0, chained rc 0); no tag created — v3.31.0 tag owned by 196-04
- [Phase 196]: 196-05: all five 196-REVIEW findings fixed red-first — WR-02 fail-closed split-uses scanner, WR-03 full block-scalar header indicator/comment support, IN-01 single-scalar parseUsesRef unwrap, WR-01 dynamic rel01Message/EXPECTED_VERSION, IN-02 archive-repoint obligation in the v3.31 residual ledger; 196-REVIEW-DISPOSITION.md closed to open: 0 / total: 5 (fix commits 1a70c4c2, 2373b0b5, c63b9ecb; ledger close caec3f29)
- [Phase 196]: 196-06: release identity 3.31.1 synced red-first — candidate c2f78eebb11e575fceea274e814614f39656b541 (gate-green); integrated gate one chained run at the candidate (npm test 3922/3881/fail 0/41 skipped, lint+format:check+build exit 0, wall 688s); no tag, nothing pushed — v3.31.1 tag owned by 196-07
- [Phase 196]: [196-07]: v3.31.1 patch release executed — one-way tag push approved at the blocking-human checkpoint; annotated tag v3.31.1 by explicit candidate SHA c2f78eeb (object 7af86b38), push verified local==remote; run 50536312944 observed (overall failure via unrelated e2e, docker-publish success, image :3.31.1) — recorded verbatim in the audit; no re-tag on failure per AGENTS.md
- [Phase 196]: 196-08: WR-04 fixed red-first — USES_LINE/USES_SPLIT/BLOCK_HEADER accept whitespace-before-colon and quoted uses keys ((?:^|\s) anchor covering quoted block-scalar headers); flow-style { uses: ... } mappings documented not-enforced (suite header + audit residual row, deferred); 196-REVIEW-DISPOSITION hand-closed to open: 0 / total: 6 citing commit 9aa3d2ed
- [Phase 196]: 196-09: release identity 3.31.2 synced red-first — candidate 62378ea664ce3f610258ab11857826cabf0abbd4 (gate-green); integrated gate one chained run at the candidate (npm test 3922/3881/fail 0/41 skipped, lint+format:check+build exit 0, wall 693s); no tag, nothing pushed — v3.31.2 tag owned by 196-10
- [Phase 196]: [196-10]: v3.31.2 patch release executed — one-way tag push approved at the blocking-human checkpoint; annotated tag v3.31.2 by explicit candidate SHA 62378ea6 (object f0805252), push verified local==remote; run 50546483169 observed (overall failure via unrelated e2e, docker-publish success, image :3.31.2) — recorded verbatim in the audit; v3.31.0 and v3.31.1 immutable per AGENTS.md (no re-tag on failure policy)

## Deferred Items

Items acknowledged and deferred at milestone closes, tracked at the v3.31 close (1 newly acknowledged this close, 51 carried forward from prior closes; 52 total):

| Category | Items | Status | Milestone |
|----------|-------|--------|-----------|
| debug_sessions | 5 | acknowledged (prior close) | carried forward |
| uat_gaps | 6 | acknowledged (prior close) | carried forward |
| deferred_items | 41 | acknowledged (40 prior close + 1 newly acknowledged: 191 `deferred-items.md` pre-existing CHANGELOG-link failure, healed at close) | v3.31 |
| **Total** | **52** | 1 newly acknowledged, 51 carried forward | — |

## Operator Next Steps

- Milestone v3.31 fully closed and archived (26/26 plans; releases v3.31.0 + patches v3.31.1 and v3.31.2 published; residual dispositions 0 open; closeout override recorded). Next cycle starts with `/gsd-new-milestone` when the operator is ready.
