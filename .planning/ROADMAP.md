# Roadmap: Projects-Studio

## Milestones

- 🚧 **(next milestone not yet defined)** — run `/gsd-new-milestone` to define the next milestone.
- ✅ **v3.30 SEC-06+ Medium/Low Campaign** (shipped 2026-12-17; releases `v3.30.0` + `v3.30.1` + `v3.30.2`) — close the remaining 20 confirmed findings of security audit `projects-studio-run-1` (10 medium + 10 low, audit-severity corrected; 6 phases 185–190, 34 plans). **Details:** [milestones/v3.30-ROADMAP.md](milestones/v3.30-ROADMAP.md) · **Ledger:** [milestones/v3.30-MILESTONE-AUDIT.md](milestones/v3.30-MILESTONE-AUDIT.md)
- ✅ **v3.29 Security High Fixes** (shipped 2026-12-15) — fix every confirmed high finding of security audit `projects-studio-run-1` (source `bbcac375`): the 5 high findings plus all audit/review residuals, each with a regression test that fails without the fix. 6 phases (179–184), 9 plans, releases `v3.29.3` + `v3.29.4`. **Details:** [milestones/v3.29-ROADMAP.md](milestones/v3.29-ROADMAP.md)
- ✅ **v3.28 Zero Open** (shipped 2026-12-13) — close without exception every remaining open or poorly-sealed point; `audit-open` structurally empty at close. 3 phases, 14 plans, release `v3.28.0`. **Details:** [milestones/v3.28-ROADMAP.md](milestones/v3.28-ROADMAP.md)
- ✅ **v3.27 Everything Carried** (shipped 2026-12-12) — carried workstreams discharged, timer shipped, FLK-03/D89-01 dispositions, gate re-freeze. Release `v3.27.0`. **Details:** [milestones/v3.27-ROADMAP.md](milestones/v3.27-ROADMAP.md)

## Phases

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

- **Needs-validation leads**: the 8 deployment-sensitive leads (XFF throttle key, oidcStart redirect_uri, pgTx semantics, revision-guard atomicity, buildGateRow, trust-proxy compose, member-color style, webhook claim overlap) — parked pending owner deployment observations.
