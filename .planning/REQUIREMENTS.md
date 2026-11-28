# Requirements — v3.12 Test Stability & Polish

*Research: `.planning/research/TEST-STABILITY.md` (committed 065043c5, HIGH — 6 transient families censused, 2 fixable with deterministic seams, parks confirmed with evidence).*

## Standing constraints

- Zero new npm dependencies. Zero server.js/api diff. D-12 same-commit pin doctrine (data-a 635, data-v 94, data-r 64, verbs 86). Baseline: 2836 tests / 0 documented failures (must hold; transients handled per-gate convention: ≤1 transient with isolated-green re-run).

## Owner rulings

- **R-24 One phase** — the 2 test-stability fixes + 4 polish items in a single phase (TS-01..06); the scope is small and homogeneous.
- **R-25 Fixes must not weaken assertions** — the deadline-poll (backup-scheduler) and log-poll (push-server) changes keep what's tested identical; they only make the WAIT deterministic. If a post-fix sighting shows the scheduler stage `failed` (EPIPE-class), park into F3's record with evidence — the supersedes-R-20 instruction resolves either way, honestly.

## Requirements

### Phase 118: Test Stability & Polish (one phase — test/docs-only)

- [ ] **TS-01**: backup-scheduler.test.mjs:160 — iteration-bound poll (200×25ms) → time-based deadline poll (the deadline idiom already exists in the same file); log observed stage in the error so any post-fix sighting is diagnosable.
- [ ] **TS-02**: push-server.test.mjs:380 (PUSH-04) — async stdout log capture vs sync assert → bounded poll on the captured log before asserting.
- [ ] **TS-03**: parks re-confirmed in the research record (restore-overwrite EPIPE, R-16 CPU-contention family) — no code change; the R-16 comments stay as-is.
- [ ] **TS-04**: 117 plan `pt.json` typo — bracketed correction (annotate-not-rewrite).
- [ ] **TS-05**: 117 SUMMARY spurious `requires: [PH-116]` — bracketed correction.
- [ ] **TS-06**: STATE.md header drift fixed in place (title/milestone lines → v3.11-complete truth); PROJECT.md:7 double-annotation deduped (one bracketed note survives).

## Requirement → phase map

| Req | Phase |
|---|---|
| TS-01..06 | 118 |
