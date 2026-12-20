# Roadmap: Projects-Studio

## Milestones

- ✅ **v3.31 Needs-Validation Verdicts** (started 2026-12-17, shipped 2026-12-19 as `v3.31.0` + patches `v3.31.1` + `v3.31.2`) — give each of the 8 needs-validation leads NV1–NV8 a terminal verdict (fixed with a named red-first regression test, or accepted-risk with observed rationale; NV1/NV6 validated against a live local PostgreSQL container) and pin every GitHub Actions reference in `.github/workflows/` to a full commit SHA (closing the 26 accepted-risk semgrep rows). 6 phases (191–196), 11 requirements. **Requirements:** [REQUIREMENTS.md](REQUIREMENTS.md)
- ✅ **v3.30 SEC-06+ Medium/Low Campaign** (shipped 2026-12-17; releases `v3.30.0` + `v3.30.1` + `v3.30.2`) — close the remaining 20 confirmed findings of security audit `projects-studio-run-1` (10 medium + 10 low, audit-severity corrected; 6 phases 185–190, 34 plans). **Details:** [milestones/v3.30-ROADMAP.md](milestones/v3.30-ROADMAP.md) · **Ledger:** [milestones/v3.30-MILESTONE-AUDIT.md](milestones/v3.30-MILESTONE-AUDIT.md)
- ✅ **v3.29 Security High Fixes** (shipped 2026-12-15) — fix every confirmed high finding of security audit `projects-studio-run-1` (source `bbcac375`): the 5 high findings plus all audit/review residuals, each with a regression test that fails without the fix. 6 phases (179–184), 9 plans, releases `v3.29.3` + `v3.29.4`. **Details:** [milestones/v3.29-ROADMAP.md](milestones/v3.29-ROADMAP.md)
- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)
- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

- [x] **Phase 191: PostgreSQL Transaction Semantics** - live-local-Postgres verdicts for NV1 (db.tx facade-bypass atomicity) and NV6 (doc-PUT revision-guard atomicity) with a reusable disposable-container harness (completed 2026-12-18)
- [x] **Phase 192: Proxy & Client Identity** - NV2 (compose TRUST_PROXY default + docs) and NV5 (X-Forwarded-For throttle evasion under TRUST_PROXY) (completed 2026-12-18)
- [x] **Phase 193: Client & OIDC Surfaces** - NV3 (member-color avatar style injection) and NV8 (OIDC redirect_uri derivation when APP_URL is unset) (completed 2026-12-18)
- [x] **Phase 194: Delivery & Tooling Integrity** - NV4 (qualification gate sealed-candidate tree binding) and NV7 (webhook delivery claim-overlap double-send) (completed 2026-12-19)
- [x] **Phase 195: CI Supply-Chain Pinning** - pin every GitHub Actions reference to a full 40-hex commit SHA, add the pinning guard test, close the 26 semgrep accepted-risk rows (completed 2026-12-19)
- [x] **Phase 196: Campaign Close** - 8-row verdict ledger (NV1–NV8 terminal, none needs-validation), integrated gate, code-review disposition, release sequence (completed 2026-12-19)

<details>
<summary>✅ v3.30 SEC-06+ Medium/Low Campaign (Phases 185–190) — SHIPPED 2026-12-17</summary>

- [x] Phase 185: MCP Residual Gates (2/2 plans) — completed 2026-12-15
- [x] Phase 186: Doc-PUT + Merge Integrity (5/5 plans) — completed 2026-12-15
- [x] Phase 187: Auth Surfaces (4/4 plans) — completed 2026-12-15
- [x] Phase 188: Push + Email Hygiene (3/3 plans) — completed 2026-12-16
- [x] Phase 189: Upload Retention + Timer Gate (2/2 plans) — completed 2026-12-16
- [x] Phase 190: Campaign Close (18/18 plans) — completed 2026-12-17

</details>

## Plans

- Phase 191: PostgreSQL Transaction Semantics
  - [x] 191-01-PLAN.md — Live-PG harness, NV1 ambient transaction client and isolation tests
  - [x] 191-02-PLAN.md — NV6 doc-PUT revision predicate, concurrent tests, static pins and gate
- Phase 192: Proxy & Client Identity
  - [x] 192-01-PLAN.md — Hop-aware clientIp, TRUST_PROXY_HOPS, compose opt-in default, NV5 signup regression
  - [x] 192-02-PLAN.md — Per-account 2FA companion throttle budgets, red-first enable/login regressions
  - [x] 192-03-PLAN.md — .env.example, DEPLOY.md, and EN/FR wiki proxy guidance plus docs pin
- Phase 193: Client & OIDC Surfaces
  - [x] 193-01-PLAN.md — NV3 member colour normalisation at read/write funnels, av() hex validation + escaped initials, red-first tests
  - [x] 193-02-PLAN.md — NV8 OIDC boot refusal without APP_URL, forged-host positive control, OIDC test boots with APP_URL
  - [x] 193-03-PLAN.md — APP_URL mandatory under OIDC_ENABLED in .env.example, DEPLOY.md, EN/FR wiki SSO pages + doc pins
  - [x] 193-04-PLAN.md — Gap closure: NV3 malformed roster tolerance (mem/av guards, write-funnel drop non-objects, read-funnel pass-through, red-first tests)
- Phase 194: Delivery & Tooling Integrity
  - [x] 194-01-PLAN.md — NV4 qualification gate executed-tree binding to the sealed candidate identity
  - [x] 194-02-PLAN.md — NV7 webhook delivery pass serialization (claim-overlap double-send)
  - [x] 194-03-PLAN.md — NV4 fail-closed seal binding gap closure
  - [x] 194-04-PLAN.md — NV7 test-send route serialization gap closure
  - [x] 194-05-PLAN.md — NV4 config/index-flag drift guards, archive-guard scope, trust-boundary docs
  - [x] 194-06-PLAN.md — NV7 test-send route in-unit enqueue/read/clock/delivery
- Phase 195: CI Supply-Chain Pinning
  - [x] 195-01-PLAN.md — Pin 26 workflow actions to 40-hex SHAs, red-first guard test, additive 26-row semgrep closure
- Phase 196: Campaign Close
  - [x] 196-01-PLAN.md — v3.31 close record skeleton: 8-row NV1–NV8 verdict ledger, NV2 red re-observation, residual ledger
  - [x] 196-02-PLAN.md — Fix 195 review findings WR-01..WR-04/IN-01/IN-02 red-first and heal the 3 CHANGELOG archive links
  - [x] 196-03-PLAN.md — Red-first release-identity bump to 3.31.0, chained integrated gate at the candidate, record gate facts
  - [x] 196-04-PLAN.md — One-way checkpoint, annotated v3.31.0 tag by explicit SHA, publish observation, closure bookkeeping
  - [x] 196-05-PLAN.md — Gap closure: fix 196 review findings WR-01..WR-03/IN-01/IN-02 red-first, close disposition ledger to 0 open
  - [x] 196-06-PLAN.md — Gap closure: red-first release-identity bump to 3.31.1, integrated gate at the candidate, record gate facts
  - [x] 196-07-PLAN.md — Gap closure: one-way checkpoint, annotated v3.31.1 tag by explicit SHA, publish observation, closure bookkeeping
  - [x] 196-08-PLAN.md — Gap closure: fix 196 review finding WR-04 red-first (YAML `uses` key spellings), close disposition ledger to 0 open
  - [x] 196-09-PLAN.md — Gap closure: red-first release-identity bump to 3.31.2, integrated gate at the candidate, record gate facts
  - [x] 196-10-PLAN.md — Gap closure: one-way checkpoint, annotated v3.31.2 tag by explicit SHA, publish observation, closure bookkeeping

## Phase Details

### Phase 191: PostgreSQL Transaction Semantics

**Goal**: On the PostgreSQL backend, first-party `db.tx` bodies are genuinely atomic — module-level `db.get`/`db.run`/`db.all` calls inside a `db.tx` callback join the checked-out transaction client (or every affected body uses the tx scope), a mid-transaction throw rolls back every write, and concurrent same-revision doc PUTs commit exactly one winner with no lost update and no stale-snapshot wholesale deletion — validated against a live local PostgreSQL container.
**Depends on**: Nothing (first phase; continues numbering from v3.30 Phase 190)
**Requirements**: NV1, NV6
**Success Criteria** (what must be TRUE):
  1. A reusable live-PostgreSQL test harness boots a disposable local `postgres:17-alpine` container on loopback via Docker, connects through `connectDb({ dbUrl })`, and tears down cleanly — the default `npm test` suite keeps zero live-PostgreSQL dependency.
  2. NV1 reaches a terminal verdict — fixed with a named red-first regression test, or accepted-risk with observed rationale: the live-Postgres observation shows a mid-`db.tx` throw rolls back every module-level-facade write (row absent after rejection, matching the SQLite control) and concurrent tx bodies do not interleave.
  3. NV6 reaches a terminal verdict — fixed with a revision predicate or row lock plus a named red-first regression test, or accepted-risk with observed rationale: the live-Postgres concurrent same-revision doc-PUT test shows exactly one winner, no lost update, no stale-snapshot deletion of a concurrent creation, and search index/doc consistency on rollback.
  4. Every fixed lead ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary.
  5. `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` exit 0 on the settled tree; no lead remains `needs-validation`.

**Plans**: 2/2 plans complete (191-01, 191-02)

### Phase 192: Proxy & Client Identity

**Goal**: The bundled compose file no longer enables `TRUST_PROXY` by default on the shared external `traefik` network (default false or explicit opt-in, with deployment docs updated), and under `TRUST_PROXY` address-keyed throttles cannot be evaded by rotating a client-supplied `X-Forwarded-For` value (hop-aware trusted identity or a per-account bound), with deployment guidance for the supported proxies.
**Depends on**: Nothing (independent surface)
**Requirements**: NV2, NV5
**Success Criteria** (what must be TRUE):
  1. NV2 reaches a terminal verdict — fixed with a pinned test/doc check, or accepted-risk with observed rationale: `docker-compose.yml` no longer turns `TRUST_PROXY` on by default for peers of the shared external `traefik` network (default false or explicit opt-in), and `.env.example` + `docs/DEPLOY.md` (with the EN/FR wiki proxy page pair) state the new default and opt-in.
  2. NV5 reaches a terminal verdict — fixed with a named red-first regression test, or accepted-risk with observed rationale: with `TRUST_PROXY=true`, one client rotating `X-Forwarded-For` cannot bypass the login throttle (nor sign-up, invite accept, unsubscribe, OIDC start, second-factor throttles) — hop-aware trusted identity or a per-account bound makes 11 wrong-password attempts from one peer trip a 429.
  3. Deployment guidance names the supported proxy posture (which hop is trusted, header-overwrite requirement, supported proxy configurations) and matches the implemented trust rule.
  4. Named tests fail without each fix (or the accepted-risk rationale cites the observed evidence); no lead remains `needs-validation`.
  5. `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` exit 0; existing proxy tests pinning superseded behavior are re-pinned to the new contract in the same commit as the fix.

**Plans**: 3/3 plans complete (192-01, 192-02, 192-03)

### Phase 193: Client & OIDC Surfaces

**Goal**: A stored workspace member color cannot break out of the avatar `style` attribute or inject markup (server-side validation/normalisation plus safe client attribute handling), and OIDC `redirect_uri` is not derived from request-controlled `Host`/`x-forwarded-host` when `APP_URL` is unset (pinned base or refuse the start).
**Depends on**: Nothing (independent surface)
**Requirements**: NV3, NV8
**Success Criteria** (what must be TRUE):
  1. NV3 reaches a terminal verdict — fixed with a named red-first regression test, or accepted-risk with observed rationale: a member color payload such as `red"><img src=x onerror=…>` is rejected or normalised server-side (member `c` constrained) and the client avatar renderer escapes/validates attribute values so no attribute breakout or injected markup is emitted.
  2. NV8 reaches a terminal verdict — fixed with a named red-first regression test, or accepted-risk with observed rationale: with `APP_URL` unset, `GET /api/auth/oidc/start` carrying a forged `Host` (or `x-forwarded-host`) header does not emit an authorize URL whose `redirect_uri` uses the forged base — a pinned base is used or the start is refused.
  3. Every fixed lead ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary (or the accepted-risk rationale cites the observed evidence).
  4. `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` exit 0; no lead remains `needs-validation`.

**Plans**: 4/4 plans complete (193-01, 193-02, 193-03, 193-04 gap closure)

### Phase 194: Delivery & Tooling Integrity

**Goal**: The qualification gate refuses to record a green row when the executed tree drifts from the sealed candidate identity (`treeSha` / files-map binding), and concurrent webhook delivery passes cannot re-claim and double-send an in-flight delivery (serialisation or lease/attempt guard).
**Depends on**: Nothing (independent surface)
**Requirements**: NV4, NV7
**Success Criteria** (what must be TRUE):
  1. NV4 reaches a terminal verdict — fixed with a named red-first regression test, or accepted-risk with observed rationale: a gate invocation on a working tree that differs from the sealed candidate's `treeSha` / files map refuses to record a green row for the sealed candidate SHA (binding enforced on the executed tree, not the asserted string).
  2. NV7 reaches a terminal verdict — fixed via serialisation or a lease/attempt guard with a named delayed-stub red-first regression test, or accepted-risk with observed rationale: with a delayed fetch stub holding pass A in flight, a second pass cannot re-claim or double-send the same delivery, and the first claimant's delivered/failed write is not silently dropped.
  3. Every fixed lead ships with a named regression test that fails without the fix, demonstrated red-then-green and recorded in the phase summary (or the accepted-risk rationale cites the observed evidence).
  4. `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` exit 0; no lead remains `needs-validation`.

**Plans:** 6/6 plans complete (194-05, 194-06 gap closure)
- [x] 194-03-PLAN.md
- [x] 194-04-PLAN.md
- [x] 194-05-PLAN.md — NV4 config/index-flag drift guards, archive-guard scope, trust-boundary docs
- [x] 194-06-PLAN.md — NV7 test-send route in-unit enqueue/read/clock/delivery

**Wave 1**
- [x] 194-01-PLAN.md — NV4 qualification gate executed-tree binding to the sealed candidate identity
- [x] 194-02-PLAN.md — NV7 webhook delivery pass serialization (claim-overlap double-send)

### Phase 195: CI Supply-Chain Pinning

**Goal**: Every GitHub Actions reference in `.github/workflows/*.yml` is pinned to an immutable 40-hex commit SHA with the human-readable version in a trailing comment (no mutable major tag remains), a repository check/test guards the pinning invariant, and the semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows as closed.
**Depends on**: Nothing (independent surface; can run before or alongside the lead phases)
**Requirements**: CI-01, CI-02
**Success Criteria** (what must be TRUE):
  1. Every `actions/*` and `docker/*` reference in `.github/workflows/ci.yml`, `d89-proof.yml`, and `pages.yml` (`actions/checkout`, `setup-node`, `upload-artifact`, `upload-pages-artifact`, `deploy-pages`, `docker/login-action`, `docker/metadata-action`, `docker/build-push-action`) is pinned to a full 40-hex commit SHA with the version in a trailing comment — no mutable `@vN` reference remains.
  2. A repository test/check fails when any workflow reintroduces a mutable `uses: owner/action@vN` reference and passes on the pinned tree (red-first against the pre-fix tree, green after).
  3. The semgrep accepted-risk triage records the 26 GitHub Actions mutable-tag rows (rows 1–26 of the v3.30 sweep triage) as closed with the pinned-SHA evidence cited; the archived v3.30 triage artifact is annotated, not rewritten.
  4. `npm test`, `npm run lint`, and `npm run format:check` exit 0; workflows remain valid YAML and the `v*` tag trigger for `docker-publish` is unchanged.

**Plans**: 1/1 plans complete (195-01)
- [x] 195-01-PLAN.md

### Phase 196: Campaign Close

**Goal**: The milestone closes on an 8-row verdict ledger — every lead NV1–NV8 has a terminal verdict (fixed with a named red-first regression test, or accepted-risk with observed evidence and rationale), no lead remains `needs-validation` — with CI pinning verified, the integrated gate green, review findings dispositioned, and the release sequence completed.
**Depends on**: Phases 191–195
**Requirements**: CLOSE-01
**Success Criteria** (what must be TRUE):
  1. An 8-row verdict ledger (NV1–NV8) records for each lead its terminal verdict (`fixed` or `accepted-risk`), cites its named regression test or observed-evidence check, and shows zero leads in `needs-validation`.
  2. Every `fixed` lead ships with a named regression test that fails without its fix (red-then-green evidence recorded); every `accepted-risk` row carries observed rationale — no fixed row lacks a named test.
  3. CI pinning is verified at close: no mutable action tag remains in `.github/workflows/`, the pinning guard test is in the suite, and the 26 semgrep accepted-risk rows are recorded closed.
  4. Integrated gate at the release candidate: `npm test` (0 fail), `npm run lint`, `npm run format:check`, and `npm run build` all exit 0; code-review findings on the milestone diff are dispositioned (0 open) or documented with rationale.
  5. Release sequence executed per the repo tagging rule: `package.json` version synced (minor bump from v3.30.2), CHANGELOG updated, annotated tag created by explicit commit SHA and pushed, `docker-publish` confirmed success, and REQUIREMENTS/STATE/PROJECT/MILESTONES closed.

**Plans**: 10/10 plans complete (196-01..196-10)
**Release**: v3.31.0 — annotated tag by explicit candidate SHA `07c4569c6596b75fdc9ec1b68ec74a49bd4b5611` (object `48a70f945a5b5218bc7986a7755af1a41e9088bf`), pushed 2026-12-19; tag-triggered run `50509049721` observed with `docker-publish` = `success` (overall `failure` via the unrelated e2e job) — `.planning/v3.31-MILESTONE-AUDIT.md` Release & Tag Facts + Publish Record
**Release (patch)**: v3.31.1 — annotated tag by explicit candidate SHA `c2f78eebb11e575fceea274e814614f39656b541` (object `7af86b380a9e26fde5064913262e20f21eef8a3c`), pushed 2026-12-19; run `50536312944` docker-publish = `success` — `.planning/v3.31-MILESTONE-AUDIT.md` Gap Closure v3.31.1
**Release (patch)**: v3.31.2 — annotated tag by explicit candidate SHA `62378ea664ce3f610258ab11857826cabf0abbd4` (object `f08052529011304e222fa6cd84f7319bbd82b2c8`), pushed 2026-12-19; run `50546483169` docker-publish = `success` — `.planning/v3.31-MILESTONE-AUDIT.md` Gap Closure v3.31.2
**Wave 1**
- [x] 196-01-PLAN.md — v3.31 close record skeleton: 8-row NV1–NV8 verdict ledger, NV2 red re-observation, residual ledger

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 196-02-PLAN.md — Fix 195 review findings WR-01..WR-04/IN-01/IN-02 red-first and heal the 3 CHANGELOG archive links

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 196-03-PLAN.md — Red-first release-identity bump to 3.31.0, chained integrated gate at the candidate, record gate facts

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 196-04-PLAN.md — One-way checkpoint, annotated v3.31.0 tag by explicit SHA, publish observation, closure bookkeeping

**Wave 5** *(blocked on Wave 4 completion — gap closure)*
- [x] 196-05-PLAN.md — Fix 196 review findings WR-01..WR-03/IN-01/IN-02 red-first and close the disposition ledger to 0 open

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 196-06-PLAN.md — Red-first release-identity bump to 3.31.1, chained integrated gate at the candidate, record gate facts

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 196-07-PLAN.md — One-way checkpoint, annotated v3.31.1 tag by explicit SHA, publish observation, closure bookkeeping

**Wave 8** *(blocked on Wave 7 completion — gap closure)*
- [x] 196-08-PLAN.md — Fix 196 review finding WR-04 red-first (YAML uses-key spellings), close disposition ledger to 0 open

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 196-09-PLAN.md — Red-first release-identity bump to 3.31.2, chained integrated gate at the candidate, record gate facts

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 196-10-PLAN.md — One-way checkpoint, annotated v3.31.2 tag by explicit SHA, publish observation, closure bookkeeping

## Progress

**Execution Order:**
Phases execute in numeric order: 191 → 192 → 193 → 194 → 195 → 196 (sequential on `main`; `use_worktrees=false`). Phase 196 depends on all five lead/CI phases.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 191. PostgreSQL Transaction Semantics | 2/2 | Complete    | 2026-12-18 |
| 192. Proxy & Client Identity | 3/3 | Complete    | 2026-12-18 |
| 193. Client & OIDC Surfaces | 4/4 | Complete    | 2026-12-18 |
| 194. Delivery & Tooling Integrity | 6/6 | Complete    | 2026-12-19 |
| 195. CI Supply-Chain Pinning | 1/1 | Complete    | 2026-12-19 |
| 196. Campaign Close | 10/10 | Complete    | 2026-12-19 |

## Backlog

- **Needs-validation leads**: the 8 deployment-sensitive leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) — parked pending owner deployment observations.
