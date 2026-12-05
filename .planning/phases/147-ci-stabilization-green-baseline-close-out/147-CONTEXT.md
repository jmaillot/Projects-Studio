# Phase 147: CI Stabilization & Green-Baseline Close-out - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Close v3.21 on a trustworthy fully-green baseline: the group-mappings PATCH ladder flake is root-caused with trace evidence and stabilized (not masked), the backup-scheduler overlap flake (re-confirmed by the Phase 146 verifier) is fixed with the same protocol, lint/format gates are verified green with evidence and the stale "accepted eslint errors" records are annotated as discharged, the suite baseline record is synced to the observed close-out numbers, and one undisturbed full-suite run at `--test-concurrency=2` doubles as the milestone close-out proof. tfa-multi-factor T2 remains owner-deferred (not in scope).

</domain>

<decisions>
## Implementation Decisions

### PATCH ladder root-cause protocol
- **D-01:** Evidence form is a throwaway trace with kept evidence: temporary instrumentation (log throttle keys/clocks during a failing ×N loop) is added to reproduce the flake, captured into the phase artifact as the root-cause evidence, then removed once the fix lands. No permanent diagnostic hook, no code residue. — **Reversibility:** reversible — instrumentation is temporary and removed; only the artifact evidence persists.
- **D-02:** Fix surface: test-only fix preferred (bounded waits, deterministic sequencing, per-test throttle-key isolation). A minimal `server.js` throttle fix is permitted ONLY if the trace proves a genuine throttle defect (e.g. state leaking across test-server boots) — and then with the throttle byte-pins checked and the evidence recorded in the artifact. — **Reversibility:** reversible — a test-only fix touches one file; a proven server fix is minimal and pin-checked.

### Lint gate discharge
- **D-03 (scout finding, verified in this session):** Both gates are ALREADY green on current HEAD — `npm run lint` exits 0 and `npx prettier --check .` is clean. The 4 accepted eslint errors (`oidc.js:175/:177`, `test/oidc-docs.test.mjs:219/:225`) are stale records; the phase shrinks to evidence capture + annotation. No code fix is expected.
- **D-04:** Evidence depth: current-state only — record the green lint+prettier output (with eslint/prettier versions and HEAD sha) in the phase artifact; no git archaeology on when the errors vanished.
- **D-05:** Annotation form: annotate-not-rewrite — the original records in PROJECT.md and MILESTONES.md stay in place; append a dated note: "discharged — gates verified green on HEAD `<sha>`, lint+prettier exit 0, evidence in 147 phase artifact". Same convention as Phases 145/146.

### Close-out run shape
- **D-06:** The final undisturbed full-suite run happens locally on the final code state, with the evidence output captured in the phase artifact; CI green (including docker smoke) on the final commit is the independent proof. Matches how Phases 145/146 verified. — **Reversibility:** reversible — the run is repeatable; only evidence persists.
- **D-07:** Baseline handling: sync to observed — if the close-out run's actual triple differs from 3368/0/32 (Phase 146 verifier flagged drift), update the ROADMAP §Constraints triple and the PROJECT.md baseline record to the observed numbers with the run as evidence. Counts may only improve (more tests, fewer fails/skips), never regress.

### Other documented flakes — backup-scheduler
- **D-08:** Scope decision (owner ruling in discussion): backup-scheduler.test.mjs:171 IS fixed in this phase, despite the earlier owner deferral — the Phase 146 verifier re-confirmed it flaky under concurrency 2, and criterion 2 demands an undisturbed close-out run. Same v3.12/v3.13 protocol as the PATCH ladder: throwaway trace root-cause, then bounded waits / deterministic sequencing. The prime suspect to check first is the v3.13 overlap-fix regression.
- **D-09:** Isolated proof bar: ×20 isolated proof for BOTH stabilized tests (PATCH ladder AND backup-scheduler) — the full protocol bar for both, per the owner's "same rigor" ruling. Criterion text names only the ladder; this decision raises the bar for the scheduler to match.
- **D-10 (scope note):** tfa-multi-factor T2 stays owner-deferred and out of scope. If it fires during any phase run it is NOT silently fixed — note it in the artifact as carried debt.

### the agent's Discretion
- Exact instrumentation mechanics of the throwaway traces (what to log, where, how the ×N loop is driven) for both flakes.
- The concrete stabilization mechanics per test (bounded waits vs deterministic sequencing vs key isolation) — the trace decides.
- Where exactly in the phase artifact each evidence block lives (root-cause trace, ×20 runs, lint/prettier output, close-out run output, CI run link).
- Exact wording of the discharge annotations and the synced baseline record.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase definition
- `.planning/ROADMAP.md` §Phase 147 — goal, 4 success criteria, research flags (throttle-clock question, /dev/shm capacity + tmp-path assumptions if an env lever is considered)
- `.planning/ROADMAP.md` §Constraints — baseline triple, zero new deps / zero DDL / zero pin moves, owner-deferred list (tfa-multi-factor T2, start/stop timer SEED-261203-7kp)

### Flake surfaces
- `test/group-mappings-api.test.mjs:416` — the PATCH ladder test ("PATCH ladder: 401 without a user; 403 crossOriginRejected…; 403 operatorOnly…") and its sibling throttle test (~line 435, "PATCH throttle-before-gate … 6th attempt is 429")
- `server.js:10101` — `tooMany('group-mapping-edit|' + operator.id, 5, 15*60*1000)` — the throttle the trace instruments
- `test/backup-scheduler.test.mjs:171` — the overlap test the Phase 146 verifier re-confirmed flaky; v3.13 overlap fix is the regression suspect

### Protocol precedents (v3.12/v3.13)
- `.planning/MILESTONES.md` — the v3.12/v3.13 root-cause records (digest dedup precedent at line ~175: red test pinned first, trace evidence, per-workspace root cause) and the v3.21 known-debt line naming both flakes
- `.planning/phases/146-playwright-wiki-fence-oidc-getter-cleanup/146-VERIFICATION.md` — the verifier findings that fed this phase: backup-scheduler flake re-confirmation, stale 3368 baseline flag

### Records to annotate (D-05/D-07 targets)
- `.planning/PROJECT.md` — line ~23 "resolve v3.18's accepted eslint errors" debt line; suite baseline record
- `.planning/MILESTONES.md` line ~46 — "4 accepted eslint errors … untouched by design" known-gap line

### Requirements
- `.planning/REQUIREMENTS.md` — CI-01 (root-cause + stabilize without masking, ×20 isolated) and HYG-01 (gates green with evidence, stale records annotated as discharged)

No external specs/ADRs — requirements fully captured in decisions above and the roadmap success criteria.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `tooMany(key, max, windowMs)` throttle in `server.js` (~line 10101 usage) — the trace target; keys are per-operator-id, tests boot fresh servers with fresh signups (ids should be unique — the collision mechanism is exactly what the trace must prove or refute)
- v3.12/v3.13 protocol pattern (red evidence → bounded waits/deterministic sequencing → ×20 isolated proof) — applied verbatim to both flakes
- Annotate-not-rewrite convention (Phases 145/146) — governs D-05 and D-07 record updates

### Established Patterns
- Test suite boots isolated servers per test (`startServer({})` + `server.stop()` in finally) — stabilization must stay within this isolation model, never share state across tests
- Evidence-in-artifact convention: verification commands + outputs recorded in phase artifacts (145/146 pattern), reused for traces, ×20 runs, gate outputs, close-out run

### Integration Points
- `npm run lint`, `npx prettier --check .`, `npm test -- --test-concurrency=2` — the three gates the phase evidences
- GitHub Actions CI (incl. docker smoke) — the independent green proof on the final commit
- ROADMAP §Constraints triple and PROJECT.md baseline record — updated by D-07 with the close-out run as evidence

</code_context>

<specifics>
## Specific Ideas

- The owner chose "Throwaway trace, keep evidence" for root-causing: instrument → reproduce → capture → remove instrumentation → fix. Evidence survives in the artifact, instrumentation does not.
- The owner explicitly raised the rigor bar for backup-scheduler to full protocol + ×20 (matching the ladder), overriding the earlier milestone deferral.
- Lint work is expected to be annotation-only: gates verified green in this session before the discussion (eslint 10.15.0, prettier clean on HEAD).

</specifics>

<deferred>
## Deferred Ideas

- Full config-drift audit of eslint rule history since v3.18 (proving no rule was weakened) — offered and declined as over-engineering for a discharge annotation; revisit only if a future lint regression appears.
- Git archaeology to find the commit that discharged the 4 eslint errors — declined; current-state evidence suffices.
- tfa-multi-factor T2 flake — owner-deferred in ROADMAP §Constraints; remains carried debt (D-10).

</deferred>

---

*Phase: 147-ci-stabilization-green-baseline-close-out*
*Context gathered: 2026-12-05*
