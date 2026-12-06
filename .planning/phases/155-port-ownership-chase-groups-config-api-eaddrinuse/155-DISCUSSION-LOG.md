---
phase: "155-port-ownership-chase-groups-config-api-eaddrinuse"
date: "2026-12-06"
mode: discuss (default)
---

# Phase 155 Discussion Log

| Area | Question | Options presented | Decision |
|------|----------|-------------------|----------|
| Selection | Which areas to discuss | Bind-ownership mechanism / Helper API compat / Exception-path bar / Requalification scope | All four selected |
| Bind-ownership mechanism | How should the mechanism be chosen? | D evidence-first / A parent-held lease / C or B minimal change | **D — evidence first**; retry-masking presumptively excluded |
| Helper API compatibility | How far can the fix reach into the helper's public shape? | Backward-compatible seam / free to change all call sites | **Backward-compatible seam** — 107 call sites untouched |
| Exception-path bar | Evidence bar for owner-reviewed exception closure? | Protocol cap + identity evidence / fix attempted first / evidence-light | **Protocol cap + identity evidence** (~30 cap, immediate @jmaillot checkpoint) |
| Requalification scope | What requalifies in this phase? | Scoped consumer subset / full suite now / minimal | **Scoped consumer subset**; full gate deferred to Phase 159 |

Notes:
- Scout findings fed the analysis: freePort probe-close TOCTOU window; concurrency-2 red vs 8/8 isolated keeps cross-test port stealing a live hypothesis next to stale-child leakage; double-boot case is in the red file itself.
- No todos matched this phase; no spikes/sketches; no scope creep proposed.
