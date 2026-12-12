# Phase 176 — Suite Record: observed full-suite quadruple vs the predeclared prediction

```
observedAt: 2026-12-12T18:52:41Z
command: npm test   (package.json:21 — node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs)
exit code: 0
duration: 575760ms (~576 s, matching the 575 s v3.27-close measurement)
log: /tmp/opencode/176-suite.log (the run's shared evidence; this verify reads its footer, it does not re-run the suite)
```

## Ordering (T-176-10: the prediction predates the run)

`176-PREDICTION.md` carries `authoredAt: 2026-12-12T18:42:20Z` and was committed as
`a4bdd4a8` ("docs(176-05): predeclare the full-suite quadruple — 3654 / 3620 / 0 / 34,
predicted before the run") BEFORE the full-suite invocation started; this record's
`observedAt` (2026-12-12T18:54:00Z) is strictly later. The prediction file was not
edited after the run — predating is auditable from the commit order alone.

## Predicted vs observed

Predicted (quoted from `176-PREDICTION.md`, never restated from memory):
**3654 tests / 3620 pass / 0 fail / 34 skipped**

Observed footer of the single full-suite run (`grep -E '^ℹ (tests|pass|fail|skipped)' /tmp/opencode/176-suite.log`):

```
ℹ tests 3654
ℹ pass 3620
ℹ fail 0
ℹ skipped 34
```

Per-axis comparison:

| Axis | Predicted | Observed | Match |
|---|---|---|---|
| tests | 3654 | 3654 | yes |
| pass | 3620 | 3620 | yes |
| fail | 0 | 0 | yes |
| skipped | 34 | 34 | yes |

**predicted == observed: yes** (every axis, exit 0 — Phase 176 roadmap success
criterion 4 satisfied: the suite still passes, and the quadruple was predicted
before the run).

## Zero-product-byte attestation (the whole v3.28 milestone, anchor 75f5a9da)

```
$ git diff --stat 75f5a9da HEAD -- server.js src export mcp.js package.json
(empty — the command produced no output; diff exit 0)
```

No product byte moved anywhere in the v3.28 milestone from the anchor commit
`75f5a9da` ("docs: start milestone v3.28 Zero Open") through the phase-close tree.
Stated over Phase 176 alone: no product byte moved in Phase 176: the phase's byte movers are tests, the eslint.config.js exemption comment, the CHANGELOG.md correction, and planning records.
That breakdown is the complete union of the phase's byte movers: tests
(`test/eslint-config.test.mjs` new, `test/pass-token.test.mjs` +2 cases,
`e2e/time-timer-flows.spec.mjs` new), the `eslint.config.js` exemption comment
corrected per D-08, the `CHANGELOG.md` WR-01/WR-02 correction per D-01/D-02, and
the planning records (disposition ledger, verification record, phase context,
prediction and this suite record). The movers are NOT collapsed to "tests plus
planning records only" — the config comment and the release-record correction
move bytes in neither class, even though no product byte moved anywhere.

## Release deferral (QUAL-04 — not a gap)

No `v*` release tag was created and no `package.json` version bump was made in
Phase 176: per QUAL-04 the release step is Phase 178's (ROADMAP § Phase 178
success criterion 3; `REQUIREMENTS.md` QUAL-04 maps to Phase 178). v3.27 is the
precedent — the manifest moved only at the milestone close
(`CHANGELOG.md` § `[3.27.0]`, Phase 172 bullet). At this record's writing the
latest tag is `v3.27.0` and `package.json` still reads `"version": "3.27.0"`, so
the zero-product-byte attestation above stays true after this plan commits.
Applying the repo's AGENTS.md tag rule, Phase 176's `.planning`-bearing commits
are exempt; Phase 178 tags the milestone after the gate re-freeze.

## Flagged assumption (spec-less probe fallback)

DEBT-01 and DEBT-02 read `unclassified`/`unresolved` in the edge-coverage probe;
their closure is verified here only through the aggregate suite count plus the
named cases already landed (the two W-3/W-4 routeWindow cases and the four-case
eslint-config pin suite, all visible in the run). That aggregate reading is an
assumption recorded in `176-PREDICTION.md` — the per-requirement edges were
addressed by plans 176-01..176-04, not by this run.
