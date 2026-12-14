# Phase 176 — Gate Prediction: full-suite quadruple, predicted BEFORE the full-suite invocation

```
Status: PREDICTED — before the full-suite invocation (Phase 176 roadmap success criterion 4)
authoredAt: 2026-12-12T18:42:20Z
baseline: v3.27 close (candidate da66fe9e7a4c1985524d3421f2e633cc03c1f6d5) — 3648 / 3614 / 0 / 34, skip digest 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e
source: 175-GATE.md:14 (run 2 footer "tests 3648 / pass 3614 / fail 0 / skipped 34") and STATE.md § Entering Baseline (v3.27 close)
```

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/pass-token.test.mjs` | 19 | 21 | +2 | 176-03: two named routeWindow contract cases — 'routeWindow rejects a pathname.match-shaped gate with a clear throw' (W-3) and 'the oidc-clock route window covers the full inline sha256+timingSafeEqual gate' (W-4), per D-09..D-12 (`ℹ tests 21` from `node --test test/pass-token.test.mjs` at this tree) |
| `test/eslint-config.test.mjs` | 0 (new file) | 4 | +4 | 176-01: the four-case fixture-exemption pin suite per D-05..D-07 — WR-03 ignores membership, genuine unparseability premise, per-file in-file prettier-ignore status (WR-04), and comment-claim execution (`ℹ tests 4` from `node --test test/eslint-config.test.mjs` at this tree) |

The After counts are the ACTUAL `ℹ tests` values from per-file `node --test` runs at this tree —
not arithmetic. Each matched its recorded input exactly (21 / 4); no per-file count
disagreed, so no attribution halt fired. Both new files carry zero skips
(`ℹ skipped 0` in both footers) and zero failures, so Δtests = Δpass = 6.

**Predicted full-suite quadruple** (arithmetic inputs verbatim: baseline v3.27 close = 3648 tests /
3614 pass / 0 fail / 34 skipped, skip digest `7b68e6aa…`; Δtests = Δpass = 2 + 4 = 6 — pass-token
gained two passing cases, eslint-config adds four passing cases, neither adds a skip), stated
BEFORE the full-suite run:

`3648 + 2 + 4 = 3654 tests / 3620 pass / 0 fail / 34 skipped`

**Observed full-suite quadruple**: to be filled by 176-SUITE-RECORD.md after the single
full-suite run at the finished tree — never edited here. If any axis disagrees with the
prediction, this file stays untouched and the mismatch is recorded in the suite record
with its cause.
