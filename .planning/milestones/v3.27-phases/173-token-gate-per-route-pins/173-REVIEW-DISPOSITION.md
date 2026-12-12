---
phase: 173-token-gate-per-route-pins
source: 173-REVIEW.md
generated: 2026-12-11T23:05:14.981Z
---

> Advisory disposition ledger — one row per review finding. Triage by hand by editing
> the Disposition column (open | fixed | skipped | deferred) with a reason; do not
> renumber findings. `open` rows are expected: this run was a gate pass, not a fix run.
> Fix path: /gsd-code-review 173 --fix
| CR-01 | email-pass "non-vacuous" proof is degenerate — the pass body never runs | critical | open | | |
| CR-02 | both new fixtures are hard ESLint parse errors — `npm run lint` (a CI gate) fails | critical | open | | |
| WR-01 | webhook-pass "pass runs" proof is 100 % route-local — the pass body is unpinned | warning | open | | |
| WR-02 | `routeWindow()` counts braces lexically — a brace inside any string silently rewrites every later window | warning | open | | |
| WR-03 | falsification witnesses duplicate the pin's regexes instead of exercising them | warning | open | | |
| WR-04 | SC-3 gap — unset-env byte-identity exists for 1 of 5 gates; restore-probe has no wrong-header sweep | warning | open | | |
| WR-05 | the SUMMARY certifies live coverage the code does not contain | warning | open | | |
| WR-06 | off-diagonal cell count is stated as 25 in two places; the loop executes 24 | warning | open | | |
| IN-01 | `scanned >= 1` is vacuous when a `taskId` is supplied | info | open | | |
| IN-02 | header docstring claims "~5.5 s per-spawn"; measured 0.41-0.49 s | info | open | | |
| IN-03 | reminder-pass's armed-gate bad-header sweep asserts status only, not byte-identity | info | open | | |
| IN-04 | the webhook-pass entry guard has no window-shaped source pin | info | open | | |
| IN-05 | `call()` has no abort signal; a wedged server is only bounded by `--test-timeout` | info | open | | |
| IN-06 | seal bookkeeping contradicts itself | info | open | | |
| WR-07 | CALL falsification case never asserts the `passTokenOk` call is present — passes vacuously on a call-removed fixture (incremental, 173-04) | warning | open | | |
| IN-07 | all-unset live case cannot catch a dropped precheck — passTokenOk fails closed on unset env (incremental, 173-04) | info | open | | |
| IN-08 | SUMMARY self-check line self-matches the typo grep, prints 1 not 0 (incremental, 173-04) | info | open | | |
| IN-09 | SUMMARY frontmatter `duration: PENDING` contradicts body "Duration: 14 min" (incremental, 173-04) | info | open | | |
