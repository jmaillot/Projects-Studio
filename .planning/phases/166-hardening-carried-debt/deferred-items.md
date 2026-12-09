# Phase 166 — Deferred Items

## From 166-01 execution (2026-12-09)

- **Pre-existing lint failures (118 errors), out of scope:** all under `.planning/phases/16{2,3,4,5}*/diagnostics/*.mjs`. `npm run lint` fails repo-wide because of these; every file touched by 166-01 lints clean. Owner decision needed on whether diagnostics scripts should be eslint-ignored or fixed (Phase 167 gate expects "lint green" — this will trip it).
- **Full-suite skip-count delta (+1, 34 vs frozen 33):** environmental (optional-backend availability), no skips added by 166-01. Recorded for the Phase 167 "exact skip-name multiset" gate.
- **Carried inline compare at server.js:9512** (`tokenOk = process.env.WEBHOOK_TEST_TOKEN && header === env` — webhook test route outside the 5 named routes): not in HARD-03 scope per plan; flagged for potential future hardening.
