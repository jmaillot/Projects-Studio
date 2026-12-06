# Stack Research

**Domain:** Projects Studio v3.23 — transient CI flake diagnosis and retained evidence closure

**Researched:** 2026-12-06

**Confidence:** MEDIUM — tool compatibility checked against current docs and repository configuration; the failure mechanisms remain hypotheses until a matching capture or controlled reproduction.

## Recommended Stack

**No new packages, devDependencies, DDL, or pin moves.** Add targeted test/CI capture only where the existing failure output cannot distinguish causes. Reuse the existing x20 and capture-then-replay patterns, the repaired `asReaderApi` seam, and the default-off WAL harness. Keep the normal suite's isolation, concurrency, deadlines, and assertions unchanged during diagnosis.

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `node:test` CLI | Node 24 (`.nvmrc`); local `v24.21.0` | File-level isolation, filtered contrasts, existing concurrency-2 replay | Same runner as CI; process isolation preserves separate child PID/DB ownership. Use `--test-name-pattern` for a narrow contrast (include ancestor names for nested tests), not as a substitute for reproducing a whole-file or suite interaction. |
| `node:net`, `node:child_process`, `node:fs` | Bundled with Node 24 | Capture bind/readiness/exit and flush bounded per-attempt evidence | The shared test helper already owns child spawn and output. Record actual bind attempts and errors there; if a probe-to-bind race is demonstrated, bind `0` in the **real** listener and report `server.address().port` after `listening` via a child-specific handshake, preserving explicit-port tests and ownership checks. |
| `node:perf_hooks` | Bundled with Node 24 | Timestamp transitions; optionally measure event-loop delay | `performance.now()` gives process-local elapsed ms. Use `monitorEventLoopDelay()` only when scheduling delay is a live alternative: enable per relevant process, disable on cleanup, and convert histogram ns to ms. Delay corroborates load, not causation. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `node:diagnostics_channel` | Bundled with Node 24; stable base API | Optional routing of named lifecycle events to a local subscriber | Prefer direct test-side capture first. If several verified producer seams need a common gated subscriber, use custom channels, check `hasSubscribers` before constructing payloads, and subscribe in the emitting process. Subscribers run synchronously; keep them small, non-throwing, and free of I/O or awaits. A parent subscription does not capture its child. |
| `@playwright/test` | Existing lockfile `1.65.1` | Browser-only evidence | The named 413 case uses Node `fetch`, not a browser. Use existing `retain-on-failure` only if a browser symptom also needs investigating; explicitly set `--retries=0` for that diagnostic run, since the main config otherwise retries once in CI. No global e2e config change needed. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Existing test helper + bounded JSONL | Capture the failing attempt before cleanup, without per-tick I/O | Capture `schemaVersion`, attempt ID, scenario, actor/PID, sequence number, elapsed ms, key state transitions and scoped errors. Attach UTC anchors and explicit handshake events for cross-process comparison rather than comparing raw `performance.now()` values. Cap records and mark truncation; have an explicit terminal reason. |
| GitHub Actions logs + `actions/upload-artifact@v7` | Preserve the red run and its evidence | Build job currently runs `npm test` without artifact collection. Start with the terminal log and add a step using the **same existing action ref** if logs are insufficient. Give the test step an ID, attach on `failure()` scoped to that step; explicitly selected WAL/evaluation runs also need pass-side bundles. Use distinct names with run ID/attempt/job, short retention (existing precedent: 7 days), and only an allowlisted, non-hidden artifact directory. Never turn the test step green just to upload. If piping through `tee`, preserve test exit via `pipefail`. Flush before the job timeout; cancellation may prevent upload. |
| Linux `ss` (if present) | Optional listener-owner evidence on EADDRINUSE | Sample for the reported local endpoint immediately on failure and capture own child PID/stderr. An empty/permission-limited snapshot is inconclusive. No OS package install needed. |

Capture process and runner provenance with each attempt: SHA, workflow/ref/event, run ID/attempt, runner image/OS, exact Node version, relevant bundled SQLite/HTTP client versions if available, DB engine, scope, concurrency, and trace toggles. Capture only contributed stage facts, safe error codes and synthetic fixture identities; omit credentials, cookies, environment dumps, request bodies, and raw DB files. Distinguish natural, induced, and replay evidence. An induced positive control checks that capture can discriminate; it is not a natural recurrence.

## Installation

None. Run existing tooling from the lockfile as CI already does (`npm ci`); no edits to `.nvmrc`, manifests, lockfiles, browser revisions, existing workflow refs, schema, or contract pins.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Explicit app/test events around a suspected boundary | Node diagnostic report, raw `async_hooks`, or process-wide tracing | A one-off local escalation only if the bounded evidence cannot explain an actual hang or native/resource issue. Broader tracing adds overhead and lacks app state; never upload unreviewed output. |
| Unchanged Node `fetch` request first | Separate `node:http` client with controlled writes and response/close ordering | Only as a labeled second experiment if the captured evidence implicates transport/drain order; changing the client or framing in the baseline could remove the failure. |
| Focused run + same-shape contention + captured-order replay | Global serialization or broad stress | Concurrency 1 is useful as a diagnostic control, never as the new suite configuration. A load experiment without a captured matching signature does not establish a cause. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Retry packages, sleep padding, expanded deadlines, relaxed assertions, Playwright `on-first-retry` | Hides the first failure, or captures nothing at zero retries | Preserve the verdict; replay the evidenced sequence and prove an evidence-backed change with existing x20 and unchanged-suite gates. |
| Port-finder packages, bind retries, or parent `listen(0)` followed by close/rebind | None closes the known handoff window when the real server binds later | Prove bind ownership first; use listener-owned allocation if warranted. |
| New DB driver, DDL, checkpoint-as-fix, fixed busy timeout changes | Alters the storage baseline and can destroy the distinguishing evidence | Existing fork and gated trace; actual commit visibility, read context, and post-observation checkpoint data. |
| Added telemetry SDKs/APM, HTTP proxy/mock libraries, CI plugins | Unnecessary dependencies, altered scheduling or transport, wider artifact exposure | Built-ins, stable existing action ref, local test fixtures, bounded scrubbed outputs. |

## Stack Patterns by Variant

| Target | Capture and decision |
|--------|----------------------|
| **groups-config-api `:195`, EADDRINUSE `:35055`** | `test/helpers/server.mjs` documents that `freePort()` closes the probe before the child binds; readiness already checks for the child's own listening message. Record probe close, spawned PID, requested/bound address, child stderr/exit and independent listener ownership if available. Distinguish unrelated owner, overlapping helper boots, or incomplete teardown. An owned fixed-port contender validates that bind failure cannot become false readiness; it alone does not identify the historical listener. |
| **restore-overwrite `:882`, lock** | At `pollRoute` completion and the existing `restore_lock` assertion, correlate run status with the actual lock owner. If needed, record producer attempt/outcome for terminal-row update and lock release, then compare what fresh readers see. Distinguish `done` before release from no release, wrong identity, or delayed observer. No fixed delay or change to the expected null lock. |
| **restore-overwrite `:1003`, outbox** | Correlate the exact restore run with notify enqueue, claim/commit outcome and reader observation, with counts and synthetic recipient slots rather than addresses. Separate a read-before-claim window from producer error or wrong recipients/dedup key. A zero-count-only trace is not discriminating; preserve exact-two and identity/context assertions. |
| **Upload 413 + isolated result** | Run the exact named case first, then the whole `test/upload.test.mjs` file, and compare to the CI shape using the same bytes, limit and client. Record failure stage: fetch rejection with cause/syscall vs status vs response JSON vs partial-file cleanup vs health. If transport remains live, capture bounded server-side threshold/drain/unlink/response `finish`/`close` markers and client-side outcome. Keep the 2 MiB body, 1 MiB cap and original assertions. Branch/tag same-SHA divergence is provenance, not the causal mechanism. Report `reproduced in isolation` only for the same failure signature, or `not reproduced in N isolated attempts` with coverage and raw evidence; do not erase a separate full-suite red. |
| **D-89** | Let the repaired `asReaderApi` terminal seam fire on its unchanged 60 s deadline. Preserve predicate, read-error ring, ticks, dbPath/runId, timing, and both legs' row, journal mode and checkpoint outcome. Evaluate producer delayed/failed, observer error, wrong identity, or true visibility against the same run/DB. A writer-only row plus reader miss demands verified same identity and a fresh observation; checkpoint counts alone are not proof. Route the real bundle to `@jmaillot`; with no discriminating capture, finalize the existing environment-class disposition, not a fix. |
| **Phase 147 WAL watch** | Run `GSD_WAL_TRACE=1 GSD_WAL_TRACE_RUNS=20 node --test test/wal-visibility-trace.test.mjs`; repeat with `--test-concurrency=2` and `test/group-mappings-api.test.mjs` added for the archived load contrast. Retain the writer API commit evidence, rollback control, fresh and held readers, and post-observation checkpoint results. A held snapshot is normal; the trigger is a fresh cross-process reader missing a writer-API-confirmed committed row. If seen in CI, run the gated harness on that same runner before considering any adapter change. If quiet, close with scoped non-reproduction evidence, not proof of global absence; leave the default-off harness intact. |

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `node:test`, `node:net`, `node:perf_hooks`, `node:diagnostics_channel` | Existing Node `24` line | Local `v24.21.0` is an observation, not the CI patch pin; record `node --version` in a capture rather than assuming both patches match. Use the CI command shape from `package.json`: concurrency 2 and 120 s per-test timeout. |
| Playwright Test `1.65.1` | CI Chromium installation already in use | Verified mode in upstream release type declarations; Context7 returned current docs, not a `1.65.1` snapshot. `retain-on-failure` records the first run; `on-first-retry` does not. |
| `actions/upload-artifact@v7` | Existing GitHub Actions runner and workflow | Context7 returned upstream `v7.0.1` documentation; keep the repository's `@v7` ref. Artifact upload is diagnostic delivery, not the app's upload failure. |

## Sources

- Repository: `.planning/PROJECT.md`; v3.22 archived Phase 149/150/151 `deferred-items.md`, Phase 152 `152-DISPOSITION.md`, and Phase 153 `153-EVIDENCE.md`; `.nvmrc`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, and the named test and helper files.
- Context7 `/websites/nodejs_latest-v24_x_api` (v24 branch of current documentation); official Node 24 [`node:test`](https://nodejs.org/docs/latest-v24.x/api/test.html), [`net`](https://nodejs.org/docs/latest-v24.x/api/net.html), [`perf_hooks`](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html), and [`diagnostics_channel`](https://nodejs.org/docs/latest-v24.x/api/diagnostics_channel.html).
- Context7 `/microsoft/playwright` — trace mode behavior; corroborated by the [v1.65.1 tagged declarations](https://github.com/microsoft/playwright/blob/v1.65.1/packages/playwright/types/test.d.ts) and existing repo config.
- Context7 `/actions/upload-artifact` — [v7.0.1 inputs](https://github.com/actions/upload-artifact/blob/v7.0.1/README.md); [GitHub `failure()` expression](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#failure).
- [SQLite WAL documentation](https://www.sqlite.org/wal.html) — read transaction end marks and checkpoint semantics, corroborating the archived held-reader control.

---
*Stack research for: Projects Studio v3.23 Leftovers Sweep*

*Researched: 2026-12-06*
