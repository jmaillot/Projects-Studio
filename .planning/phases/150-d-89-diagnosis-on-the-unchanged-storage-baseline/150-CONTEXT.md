# Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Diagnose the D-89 restore-instance pollDb timeout red (test/restore-instance.test.mjs:620, 60s poll ceiling; CI run 47521563470) on the UNCHANGED storage baseline. Zero product (server/db-adapter) change. Deliverable = captured failure evidence ruling each hypothesis in/out with file:line refs, plus permanent failure-path diagnostics. If evidence stays inconclusive, the red is retained as a named item and escalated — never declared fixed from green reruns. The poll keeps its existing bounded deadline and waits on the specific run's persisted milestone.

</domain>

<decisions>
## Implementation Decisions

### Reader-error capture
- **D-01:** pollDb's error ring — on timeout, the rejection carries the last N distinct read errors (sanitized: message + code only, no SQL payloads) with their poll-tick timestamps. Observer failure becomes visible in the failure output itself instead of being silently swallowed by the `catch → keep polling` path. — **Reversibility:** reversible

### Trace evidence shape
- **D-02:** Structured on-timeout bundle attached to the assertion failure: writer side (run row, snapshot stage the schema exposes, status), reader side (error ring, connection state), both timestamped, plus the exact query that timed out. One object, one place to read; zero log noise on green runs (strictly failure-path). — **Reversibility:** reversible

### WAL-vs-producer probe
- **D-03:** Dual-connection fork on timeout — writer connection: run row + `pragma wal_checkpoint(PASSIVE)` result (log-frame counts); reader connection: same row + its own pragma log counts. Writer-sees-row + reader-doesn't + diverging log counts ⇒ WAL invisibility proven; neither sees it ⇒ producer failure. This packages the 147-BACKUP-EVIDENCE reader/writer fork as a reusable timeout-only diagnostic. — **Reversibility:** reversible

### pollDb duplication
- **D-04:** Both copies instrumented, shapes untouched — the error ring + timeout bundle go into both `restore-instance.test.mjs:445` (connection-based) and `restore-routes.test.mjs:373` (dbPath-based) so any future flake in either family self-diagnoses. No signature unification (refactor churn in a diagnosis phase). — **Reversibility:** reversible

### Escalation format (inconclusive evidence)
- **D-05:** Named deferred item in the phase's deferred-items.md referencing the captured evidence bundle, with an explicit hypothesis disposition table (producer failed/delayed, observer error, wrong run/DB identity, WAL invisibility — each ruled in/out/unresolved), owner ping in the phase summary. No fix claims anywhere. — **Reversibility:** reversible

### Diagnostics retention
- **D-06:** Diagnostics stay permanently — all three additions are failure-path-only (timeout branch), zero green-run cost or noise, making any future poll-family flake self-diagnosing. Not the v3.21 throwaway-trace pattern (that applied to trace-only logging; this is failure-path code). — **Reversibility:** reversible

### Reproduction strategy
- **D-07:** Instrument → stress, in that order — diagnostics land first; only if no natural occurrence surfaces do we add a bounded ×N stress loop (the D-89 route-matrix selector repeated under representative suite concurrency) as the second step. Evidence-first; no blind hammering; matches the v3.12/v3.13 trace-then-stabilize order. — **Reversibility:** reversible

### the agent's Discretion
- Error-ring size (N), exact bundle field names, stress-loop iteration count and trigger condition (only if natural occurrence doesn't surface), which named test carries the bundle assertion wiring.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase contract
- `.planning/ROADMAP.md` — Phase 150 section (4 success criteria: Boot B trace, hypothesis disposition, poll contract unchanged, retain-and-escalate)
- `.planning/REQUIREMENTS.md` — FLK-02 (diagnostic half) + milestone root-cause-not-mask protocol

### Evidence & research
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/deferred-items.md` — D-89 deferred entry (CI run id, exact test:line, triply-corroborated timeout-class finding)
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` — the reader/writer fork pattern (PASSIVE log:0 vs FULL log:4) this phase packages as a diagnostic
- `.planning/research/SUMMARY.md` — "diagnose D-89 on unchanged storage before any WAL remedy"; swallowed read errors named as a blind spot
- `.planning/research/PITFALLS.md` — capture-D-89-evidence-before-adapter-changes; diagnose at the existing deadline, never extend it

### Code surfaces (primary)
- `test/restore-instance.test.mjs` — pollDb (:445, connection-based, swallowing catch at :451-453), the D-89 timeout site (:620, 60s ceiling), route-matrix test (:540 region per deferred item)
- `test/restore-routes.test.mjs:373` — second pollDb copy (dbPath-based) to instrument (D-04)
- `server.js` restore-run writer path — producer side of the fork (read-only this phase)

### Constraints inherited
- Milestone protocol: no timeout extension, no retries, no observer switch (ROADMAP Phase 150 criterion 3)

</canonical_refs>

<code_context>
## Codebase Notes

- pollDb polls at 40ms ticks against a `ro` (read-only) connection opened separately from the server's writer connection — the two-connection topology is what makes the WAL fork probe natural.
- The 60s timeout at :620 is the only site exceeding the 20s default — it is the D-89 site; do not change its ceiling.
- `withDb(server.dbPath, ...)` is the established pattern for independent DB access in tests (used by the guard-zero seam in the tfa suite) — usable for the writer-side probe.
- SQLite pragmas of interest: `wal_checkpoint(PASSIVE)` returns (busy, log, checkpointed) frames; `pragma journal_mode` confirms WAL — both readable via the existing connections.
- CI occurrence was on a docs-only byte-identical commit — the flake is timing/environment-class, not code-class; reproduction likelihood per run is low, hence D-07's instrument-first order.

</code_context>

<deferred>
## Noted for Later

- pollDb helper unification into test/helpers/ — rejected for this phase (D-04); revisit as hygiene if a third copy ever appears.
- Adapter-level WAL remedy — Phase 152's job, gated on this phase's evidence (and Phase 151's).

</deferred>
