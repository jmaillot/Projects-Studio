# Requirements — Milestone v3.21: Stabilization & Debt Clearing

*Milestone goal: Clear the standing carried debt — wiki loose ends, the inert OIDC getter, a CI flake family, and lint-gate record hygiene — returning the project to a fully green, documented baseline.*

**Constraints (milestone-wide):** zero new runtime dependencies, zero DDL, zero pin moves (pin counts NET-ZERO); suite baseline 3371 tests / 0 fail / 32 skipped must hold or improve. Deferred from the candidate list by owner decision: wiki search empty state, 404 breadcrumb fix, tfa-multi-factor T2, backup-scheduler overlap, start/stop timer (SEED-261203-7kp — trigger not met).

2026-12-05: baseline synced to the Phase 147 close-out run (3371/0/32 observed, exit 0 — evidence in [147-EVIDENCE.md](phases/147-ci-stabilization-green-baseline-close-out/147-EVIDENCE.md)). Note on the backup-scheduler deferral below: its overlap flake WAS fixed in Phase 147 per D-08 — see the dated note under Future Requirements; `TMPDIR=/dev/shm` and tfa-multi-factor T2 remain deferred.

## v3.21 Requirements

### Wiki Debt

- [x] **WIKI-01**: The "missing slug → disabled switcher" rule is implemented in exactly one place — the tested `wiki-site.js` helper — with server.js calling it (dedupe; behavior byte-identical, corpus-wide test fence stays green)
- [x] **WIKI-02**: A Playwright E2E spec fences the wiki at the HTTP level: public reachability, EN/FR switcher behavior (incl. missing-slug case), and search rendering — closing the WIKI-09 audit gap, following the existing `e2e/` harness pattern with no flakes (no sleeps/networkidle)

### OIDC

- [x] **OIDC-01**: The inert `api.oidcMode` client getter (getter/state/ingest in `src/core/api.js`) is removed with no UI or behavioral change; the server `/api/config` field stays untouched (test/doc-pinned)

### CI Stability

- [x] **CI-01**: The group-mappings PATCH ladder test is root-caused and stabilized via the v3.12/v3.13 protocol (bounded waits, deterministic sequencing, ×20 isolated proof) without masking the race

### Hygiene

- [x] **HYG-01**: Lint/format gates are verified green on current main, with evidence captured and stale "accepted eslint errors" records in PROJECT.md/MILESTONES.md annotated as discharged

## Future Requirements (deferred)

- Wiki search empty state (deferred this milestone by owner decision)
- Wiki 404 breadcrumb empty-anchor fix (deferred this milestone by owner decision)
- tfa-multi-factor T2 flake stabilization — likely TOTP 30s step-boundary race (deferred by owner decision)
- backup-scheduler overlap — check v3.13 fix regression first; TMPDIR=/dev/shm env decision (deferred by owner decision)

2026-12-05: Phase 147 stabilized `test/backup-scheduler.test.mjs:171` per D-08 — root cause (cross-connection SQLite WAL-visibility lag) proven and the case made deterministic, ×20 isolated green (see [147-BACKUP-EVIDENCE.md](phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md)). `TMPDIR=/dev/shm` and its CI wiring remain deferred. The original bullet above is retained unchanged.
- Start/stop timer (SEED-261203-7kp) — trigger NOT met; do not surface early

## Out of Scope

- **Wiring `api.oidcMode` to a UI consumer** — re-litigates the v3.16 owner ruling that removed the mode-aware UI hint post-UAT
- **Any change to the server `/api/config` oidc field or boot-derived auth contract** — byte-pinned, fail-closed, test/doc-pinned
- **Deleting `switcherTarget` outright** — it is the tested canonical form of a locked security rule; only dedupe is allowed
- **New runtime dependencies** — Playwright fence must use the existing `@playwright/test` devDep
- **TMPDIR=/dev/shm wiring in ci.yml** — the backup-scheduler family it targets is deferred

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| WIKI-01 | Phase 145 | Complete |
| WIKI-02 | Phase 146 | Complete |
| OIDC-01 | Phase 146 | Complete |
| CI-01 | Phase 147 | Done (147-03: ×20 isolated proof, 40/40 green; joint 43/43) |
| HYG-01 | Phase 147 | Done (147-03: gates green at 8d077858, records annotated) |

Coverage: 5/5 v1 requirements mapped ✓ (no orphans, no duplicates)
