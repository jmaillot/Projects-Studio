# Phase 175 — Gate Prediction: full-suite quadruple, predicted BEFORE the gate invocation

```
Status: PREDICTED — before the gate invocation (D-12 / SC1)
authoredAt: 2026-12-12T11:58:32Z
baseline: v3.26 close (d7421c67) — 3576 / 3542 / 0 / 34, skip digest 7b68e6aaba297a218d50f7e9e25c7c5eec3c3b728d6a085eb53027b36e5be00e
anchor: d6d572cbc8203b17148da180749ae012af94de54 (candidate SHA captured at pre-state, D-02 — the tree this prediction describes)
```

## QUAL-01 Gate-Row Inputs (per-file case deltas)

| File | Before (cases) | After (cases) | Δ | What landed |
|---|---|---|---|---|
| `test/admission-policy.test.mjs` | 0 (new file) | 9 | +9 | Phase 172: instance-admin effective admission policy GET — authz scoping (403/404) + minimized payload shape pins (`ℹ tests 9` from `node --test test/admission-policy.test.mjs` at the anchor) |
| `test/time-timer.test.mjs` | 0 (new file) | 23 | +23 | Phase 172: server-authoritative timer — dual-engine DDL, one open row per (workspace, user) via unique-violation catch, stop → one ordinary entry through the scoped tx + ack contract, boot-sweep abandonment (`ℹ tests 23` from `node --test test/time-timer.test.mjs`) |
| `test/time-timer-client.test.mjs` | 0 (new file) | 24 | +24 | Phase 172: SPA timer — row start/stop buttons, running-timer bar (one text-node update per second, hidden-tab pause, teardown), hydrate/reconcile + ack-merge pins (`ℹ tests 24` from `node --test test/time-timer-client.test.mjs`) |
| `test/token-gate-pins.test.mjs` | 0 (new file) | 7 | +7 | Phase 173: per-route `passTokenOk` pins — all-unset byte-identity 404 sweep over the five routes + restore-probe armed missing/wrong/prefix-wrong (`ℹ tests 7` from `node --test test/token-gate-pins.test.mjs`) |
| `test/pass-token.test.mjs` | 10 | 19 | +9 | Phase 173: per-route named regression cases against the settled `server.js` bytes (`node --test test/pass-token.test.mjs` → `ℹ tests 19`; the 10-case before-count is the v3.26-close figure asserted by 170-01-PLAN.md:93) |
| `test/i18n-core-features.test.mjs` | — | — | 0 | Phase 172: assertion edits only (×5 locale keys), zero case delta |
| `test/notif-hydration.test.mjs` | — | — | 0 | Phase 172: assertion edits only, zero case delta |
| `test/release-identity.test.mjs` | — | — | 0 | 175-01: version literal 3.26.3 → 3.27.0 + append-only reason-string clause, zero case delta |

The After counts are the ACTUAL `ℹ tests` values from per-file `node --test` runs at the anchor —
not arithmetic. Each matched its recorded input exactly (9 / 23 / 24 / 7 / 19); no per-file count
disagreed, so no attribution halt (D-12's stop condition) fired.

**Predicted full-suite quadruple** (arithmetic inputs verbatim: baseline v3.26 close = 3576 tests /
3542 pass / 0 fail / 34 skipped; Δtests = Δpass = 9 + 23 + 24 + 7 + 9 = 72 — the four new files
carry zero skips and pass-token gained no skip), stated BEFORE the full-suite run:
`3576 + 9 + 23 + 24 + 7 + 9 = 3648 tests / 3614 pass / 0 fail / 34 skipped`

**Observed full-suite quadruple** (`node --test` at the gate row — run 2, candidate `da66fe9e7a4c1985524d3421f2e633cc03c1f6d5`): **3648 tests / 3614 pass / 0 fail / 34 skipped**

- `predicted == observed`: yes (every axis — run 2's row footer `tests 3648 / pass 3614 / fail 0 / skipped 34`; the skip multiset reconciles at 34 names, digest `7b68e6aa…`, allowance +2/−1 `ok: true`, zero problems; D-06 EMPTY. Run 1's red lint/format verdict is recorded in the addendum — its test leg already matched this prediction exactly.)

## Addendum — candidate re-pin after the D-14 halt (run 1 red, owner-authorized fix)

The first gate invocation (2026-12-12, candidate `86c7b57dc71e867db1a2a11257d784b3d5c8a109` —
recorded once at pre-run, D-02) ended exit 1: the lint and `format:check` legs failed
(hygiene `lint=exit 1, formatCheck=exit 1`) while the test leg observed **exactly this
prediction** — 3648 / 3614 / 0 / 34, skip digest `7b68e6aa…`, D-06 EMPTY, allowance +2/−1
`ok`. The row is in the manifest untouched (append-only); the seal halted per D-14.

The owner authorized one fix batch (checkpoint reply: "verified — authorize re-run"):
the two Phase 173 fixtures gain the eslint exclusion mirroring their in-file
prettier-ignore status; `no-regex-spaces` ×2 in `test/time-timer-client.test.mjs` become
` {2}` (identical match semantics); the never-read `memberMid` declaration + assignment
in `test/time-timer.test.mjs` are removed (no assertion cites it); five Phase 172/173
files are `prettier --write`-ed. All edits are assertion-neutral — per-file re-runs after
the fix reproduce the recorded inputs exactly (`time-timer` ℹ tests 23, `time-timer-client`
ℹ tests 24, `notif-hydration` ℹ tests 9 pass 9), so the predicted full-suite quadruple is
**unchanged: 3648 / 3614 / 0 / 34**.

**Candidate for run 2:** the `fix(175-02)` commit that carries this addendum — captured once
as `CAND` at the second gate invocation, never re-derived. The predicted column above is
not rewritten; only the observed lines are filled from run 2's row.
