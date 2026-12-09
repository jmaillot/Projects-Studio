# Phase 166 — Review Disposition

Source review: [166-REVIEW.md](166-REVIEW.md) — `critical: 1, major: 2, minor: 7, total: 10`
Fixer run: 3 commits (`9277d2a5` CR-01, `04f02aee` MJ-01, `873ad014` MJ-02), full suite 3392 pass / 0 fail.

| ID | Severity | Finding | Disposition | Evidence |
|----|----------|---------|-------------|----------|
| CR-01 | critical | Dockerfile runtime stage missing `pass-token.mjs` → published image crash-loops on boot | **fixed** | `9277d2a5` — COPY added; ESM import-graph guard test added to `test/dependencies.test.mjs`; boot verified in /tmp sandbox both ways |
| MJ-01 | major | `passTokenOk` fails open on empty/unset env token | **fixed** | `04f02aee` — `equal && Boolean(envValue)`; regression tests for both-empty/undefined/mixed; static guard pins every call site keeps the `!process.env.X \|\|` precheck |
| MJ-02 | major | DEPLOY.md/compose advertise nonexistent `:v3.24` pin tag (CI strips `v`; two-component tags emit only `latest`) | **fixed** (docs corrected; CI change deferred) | `873ad014` — §10 rewritten to real publish rules + digest-pin escape hatch; observation recorded for a future `type=raw` CI change |
| MN-01 | minor | compose-config test passes vacuously for `:latest`/`:3.18`/tagless candidates | open | deferred to Phase 167 gate (deferred-items.md) |
| MN-02 | minor | pass-token tests would pass against old `===` compare (no regression protection) | open | deferred — precheck-guard test partially covers call-site shape |
| MN-03 | minor | `server.js:9512` still compares `WEBHOOK_TEST_TOKEN` with `===` | open | pre-existing, already in deferred-items.md |
| MN-04 | minor | `fakeSmtp` copy-pasted a 9th time | open | deferred to Phase 167 gate |
| MN-05 | minor | mid-file `import` in email-outbox test | open | cosmetic; deferred |
| MN-06 | minor | DEPLOY.md overstates "send refused" (notifications silently skipped) | open | deferred to Phase 167 gate |
| MN-07 | minor | new §10 paragraph contradicts update recipe below it | open | deferred to Phase 167 gate |

## Notes

- MJ-01 is a logic change on a security primitive — flagged for UAT human verification per fixer convention.
- CI tag-rule change (deterministic two-component pins) recorded as an observation, out of phase scope.
- Post-fix full suite: 3426 tests, 3392 pass, 0 fail, 34 skipped (pre-existing environmental skips).
