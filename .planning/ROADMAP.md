# Roadmap: Projects-Studio

## Milestones

- 🚧 **(next milestone not yet defined)** — run `/gsd-new-milestone` to define the next milestone.
- ✅ **v3.31 Needs-Validation Verdicts** (started 2026-12-17, shipped 2026-12-19 as `v3.31.0` + patches `v3.31.1` + `v3.31.2`; archived 2026-12-20) — give each of the 8 needs-validation leads NV1–NV8 a terminal verdict (all 8 fixed with named red-first regression tests; NV1/NV6 validated against a live local PostgreSQL container) and pin every GitHub Actions reference in `.github/workflows/` to a full commit SHA (closing the 26 accepted-risk semgrep rows). 6 phases (191–196), 26 plans, 11 requirements. **Details:** [milestones/v3.31-ROADMAP.md](milestones/v3.31-ROADMAP.md) · **Ledger:** [milestones/v3.31-MILESTONE-AUDIT.md](milestones/v3.31-MILESTONE-AUDIT.md) · **Requirements:** [milestones/v3.31-REQUIREMENTS.md](milestones/v3.31-REQUIREMENTS.md) · **Residual dispositions:** [milestones/v3.31-RESIDUAL-DISPOSITIONS.md](milestones/v3.31-RESIDUAL-DISPOSITIONS.md)
- ✅ **v3.30 SEC-06+ Medium/Low Campaign** (shipped 2026-12-17; releases `v3.30.0` + `v3.30.1` + `v3.30.2`) — close the remaining 20 confirmed findings of security audit `projects-studio-run-1` (10 medium + 10 low, audit-severity corrected; 6 phases 185–190, 34 plans). **Details:** [milestones/v3.30-ROADMAP.md](milestones/v3.30-ROADMAP.md) · **Ledger:** [milestones/v3.30-MILESTONE-AUDIT.md](milestones/v3.30-MILESTONE-AUDIT.md)
- ✅ **v3.29 Security High Fixes** (shipped 2026-12-15) — fix every confirmed high finding of security audit `projects-studio-run-1` (source `bbcac375`): the 5 high findings plus all audit/review residuals, each with a regression test that fails without the fix. 6 phases (179–184), 9 plans, releases `v3.29.3` + `v3.29.4`. **Details:** [milestones/v3.29-ROADMAP.md](milestones/v3.29-ROADMAP.md)
- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)
- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

<details>
<summary>✅ v3.31 Needs-Validation Verdicts (Phases 191–196) — SHIPPED 2026-12-19, archived 2026-12-20</summary>

- [x] Phase 191: PostgreSQL Transaction Semantics (2/2 plans) — completed 2026-12-18
- [x] Phase 192: Proxy & Client Identity (3/3 plans) — completed 2026-12-18
- [x] Phase 193: Client & OIDC Surfaces (4/4 plans) — completed 2026-12-18
- [x] Phase 194: Delivery & Tooling Integrity (6/6 plans) — completed 2026-12-19
- [x] Phase 195: CI Supply-Chain Pinning (1/1 plan) — completed 2026-12-19
- [x] Phase 196: Campaign Close (10/10 plans) — completed 2026-12-19

</details>

<details>
<summary>✅ v3.30 SEC-06+ Medium/Low Campaign (Phases 185–190) — SHIPPED 2026-12-17</summary>

- [x] Phase 185: MCP Residual Gates (2/2 plans) — completed 2026-12-15
- [x] Phase 186: Doc-PUT + Merge Integrity (5/5 plans) — completed 2026-12-15
- [x] Phase 187: Auth Surfaces (4/4 plans) — completed 2026-12-15
- [x] Phase 188: Push + Email Hygiene (3/3 plans) — completed 2026-12-16
- [x] Phase 189: Upload Retention + Timer Gate (2/2 plans) — completed 2026-12-16
- [x] Phase 190: Campaign Close (18/18 plans) — completed 2026-12-17

</details>

## Backlog

- *(none open)* — all 8 v3.31 needs-validation leads reached terminal `fixed` verdicts with named regression tests (see [milestones/v3.31-MILESTONE-AUDIT.md](milestones/v3.31-MILESTONE-AUDIT.md)); next scope goes through `/gsd-new-milestone`.
