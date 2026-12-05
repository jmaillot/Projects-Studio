# Pitfalls Research — v3.22 Wiki UX Gaps & Flake Chase

**Domain:** Wiki UX, integration-test determinism, and storage visibility in an existing zero-new-dependency Node app with SQLite and PostgreSQL backends.
**Researched:** 2026-12-05
**Confidence:** HIGH for repository contracts and Phase 147 observations; MEDIUM for the proposed T2 diagnosis pending a controlled red, and for WAL remediation direction until the lifecycle trigger is isolated. D-89's cause is open.

**Release floor:** `f326fde1` recorded 3371 tests / 3339 pass / 0 fail / 32 skipped, exit 0. No new runtime dependencies, DDL, or pin moves (`data-a` 634 / `data-v` 95 / `data-r` 64 / verbs 86). Phase names below are proposed, not assigned numbers.

## Critical Pitfalls

### 1. Making a wiki search feature into an SPA locale or server HTML change

**What goes wrong:** Adding a new server-rendered status node changes every wiki body; using SPA translations, delegated `data-a`/`data-v` actions, or an English-only fallback drifts unrelated contracts.

**Why it happens:** The wiki has its own EN/FR chrome and an external search module, separate from the SPA. `rankResults()` also returns `[]` for blank queries, so checking only the array length mislabels idle input as a miss.

**How to avoid:** Keep the copy in the wiki search asset, via EN/FR labels keyed by the existing page-language mechanism. Render a non-clickable, accessible status with DOM APIs and `textContent` only after a successful index load and zero hits for the **current** nonblank query. Distinguish blank/cleared, loading, fetch failure, and genuine no-match. Invalidate pending input results on clear, dismiss, or destroy so a late index response cannot resurrect the panel. Preserve the existing index contract, matching/ranking, cap, hit links, and single fetch. Add EN/FR browser checks for hit → miss → clear or retype; include a delayed-response case. Keep SPA locale scans and source-scrape pins unchanged.

**Warning signs:** New markup in otherwise unchanged wiki GET responses; miss text on page load or HTTP error; stale results after clear; new SPA registry keys or action/value IDs for a wiki-only status.

**Phase to address:** Wiki UX and doc-contract fences.

### 2. Treating a 404 breadcrumb fix as a shared-renderer cleanup

**What goes wrong:** A fallback for every page with no `section` changes index routes too; a redirect changes the 404 contract. The old 66/66 byte comparison includes **two** real localized styled 404s, so an intentional 404 HTML change cannot honestly stay 66/66 against the old bytes.

**Why it happens:** `renderPage()` emits the first crumb unconditionally, and absent section is not an error-specific signal. The Phase 145 corpus counted 62 explicit slug URLs (including both `/index`), two trailing-slash aliases and two 404s.

**How to avoid:** Use an explicit not-found rendering signal from `wikiNotFoundPage()`; change only the status-page breadcrumb. Compare raw responses against the captured baseline for all 66 URLs: **64 unchanged 200 bodies**, **two genuine 404s with only the intentional breadcrumb delta**. Assert useful accessible crumb text or intentional crumb omission (including its separator), no empty focusable link, unchanged language/escape behavior, and no redirect. If adopting a new 66/66 baseline, audit those two exact deltas first; never regenerate the entire corpus to make it green. Preserve WR-01/WR-02 own-property and escape guards plus missing-slug disabled switcher behavior.

**Warning signs:** `!section` as the only branch discriminator; 200 corpus mismatches; test exclusions or broad HTML normalization; a passing screenshot with an empty tab stop or a response other than 404.

**Phase to address:** Wiki UX and doc-contract fences; keep the independent wiki Playwright job with 10× green at retries=0.

### 3. Confusing the observed WAL symptom with normal SQLite behavior

**What goes wrong:** A blanket checkpoint is called a root-cause fix, or a same-connection read is used as proof of cross-process visibility. A different failure with the same row count is then misdiagnosed as the same issue.

**Why it happens:** Phase 147 Task 1's induced `SQLITE_FULL` matched the assertion but was superseded: the Task 2 held-upload barrier reproduced 5/5 reds after a clean insert. Reader-side PASSIVE saw `log:0`, writer-side FULL saw `log:4` and checkpointed 4, then the row was visible. That proves the observed divergence and a recovery operation in that fixture, not the underlying lifecycle trigger or a general requirement to checkpoint for visibility. A fresh SQLite read transaction should see committed WAL data; an already-open read transaction is *supposed* to retain its snapshot.

**How to avoid:** Reuse the held-upload barrier or reproduce the same connection interleaving on the shipped Node/container runtime. Prove the same database identity (resolved path and file/sidecar identity where available), writer commit and reader transaction boundaries. Trace `-wal`/`-shm` open/close and filesystem/mount conditions; compare persistent-handle/fresh-transaction, raw open/close, and deliberately held-snapshot controls. Record Node/SQLite versions and sanitize logs. Assert pre-commit invisibility, rolled-back writes still absent, and visibility to a fresh transaction on a separate process **before writer shutdown or any checkpoint invoked by the test**. Retain Phase 147's API-facing overlap test for operator-visible behavior; add a separate storage-level regression. The existing restore reader comment about close-induced sidecar removal is a lead, not proof that the D-89 red has the same cause.

**Warning signs:** Green only after close/reopen, sleeps, a manual checkpoint, or querying the writer; a long-lived cursor masquerading as a fresh query; claiming `/tmp` exhaustion from signature matching alone.

**Phase to address:** WAL adapter investigation before choosing a production change; collect D-89 diagnostics against pre-change storage too.

### 4. Adding a checkpoint storm or a long lock wait to the adapter hot path

**What goes wrong:** `wal_autocheckpoint=1`, unconditional FULL/TRUNCATE after each write, or a larger `busy_timeout` trades rare lag for serialized stalls and extra I/O. Hooking generic `run()` can checkpoint inside an explicit transaction, on reads/PRAGMAs, or recursively through the checkpoint itself. A checkpoint error reported as a write error after COMMIT makes a caller retry a mutation that already landed.

**Why it happens:** Checkpointing copies WAL frames; it is not a commit or visibility barrier. PASSIVE can stop short without invoking the busy handler. FULL/RESTART/TRUNCATE can wait on readers and writers; long-lived snapshots can stall WAL recycling. `DatabaseSync` is synchronous even behind async adapter methods, and this adapter already sets `busy_timeout = 5000`. Waiting longer does not refresh a stale snapshot or repair divergent WAL sidecars.

**How to avoid:** Prefer repairing the demonstrated lifecycle/ownership problem over changing checkpoint cadence. If evidence warrants a checkpoint mitigation, make it SQLite-only and out-of-transaction, bounded and coalesced, with explicit success/partial/busy handling. Do not infer completion from a no-throw call: inspect the checkpoint result (`busy`, `log`, `checkpointed`) and preserve mutation results and errors. Compare before/after WAL size, checkpoint count, busy/error count and p95/p99 request latency under a small-write burst, concurrent export/sweep, and a held read snapshot. Preserve durability settings and backup ordering; do not delete live sidecars or switch journal modes to make the test pass.

**Warning signs:** Checkpoint count tracks individual statements; `SQLITE_BUSY` or event-loop stalls rise; repeated partial checkpoints make no progress; archive flow slows or a failed API response hides a successful commit.

**Phase to address:** WAL adapter implementation and backup/restore blast-radius review.

### 5. Porting SQLite mechanics to PostgreSQL instead of testing shared behavior

**What goes wrong:** A generic commit hook sends SQLite SQL to pg, tries a PostgreSQL `CHECKPOINT` as its analogue, or silently changes pg transaction/error behavior. SQLite-only passing tests then get reported as engine parity.

**Why it happens:** PostgreSQL has its **own** WAL, but no SQLite WAL-index/PRAGMA visibility mechanism; its default Read Committed SELECT sees a snapshot at statement start. A checkpoint is not needed to see a committed row. The adapter's D-09 `sqliteOnly` capability gate is already used to keep SQLite maintenance SQL separate; export's snapshot path uses SQLite `wal_checkpoint(TRUNCATE)` + `VACUUM INTO` on that engine only.

**How to avoid:** Leave pg SQL, client/transaction ownership, fail-closed backend selection and migration behavior untouched. Test the common contract (fresh reads after commit, rollback, run status, export/restore outputs), not identical internals. Assert no SQLite maintenance SQL or new per-write pg no-op logs; run actual pg parity/backup-restore coverage, recording environmental skips rather than counting them as proof. On SQLite exercise manual and scheduled overlap, exactly one refused-fire history row, failed-row and lock-release paths, and snapshot/export integrity (including boot or CLI paths if the touched seam serves them).

**Warning signs:** A `PRAGMA` reaches a pg query, log volume scales with pg writes, new SQLite-specific results leak into adapter return shapes, or tests use only the `sqliteOnly` stub.

**Phase to address:** WAL adapter implementation, then integrated release gate.

### 6. Seeding replay state without controlling the verifier's time

**What goes wrong:** T2 says it replays the same code, but currently generates a second `Date.now()`-based code after T1. Crossing the 30-second step can submit a genuinely fresh code and correctly get 200; even reusing cached digits can produce 400 from expiry, not the replay guard. Seeding `last_step` against a runner timestamp or mocking only the test process leaves the child verifier on real time.

**Why it happens:** `startServer` spawns `server.js` in a different process. The verifier compares a matched factor's step, not just the six-digit text. Phase 147 never observed T2; the source shows a credible mechanism, not a confirmed production defect.

**How to avoid:** Use a test-owned verifier clock/step in the child (or an existing scoped test seam), plus the same explicit time for code generation. Prefer a T2 fixture that locally consumes one known-valid code, awaits the replay-state write, and resubmits the identical code through a fresh login challenge at the same known-valid step. Keep 400/`invalidTfaCode` and positive acceptance, and assert the expected factor's matched `last_step` without relying on test name order; use a controlled boundary case to distinguish replay from ordinary next-step success. Restore normal time/isolation in teardown; do not change the production acceptance window, replay rules, or introduce a client-controlled clock. Evidence first, then named ×20 at zero retries and representative suite load.

**Warning signs:** Two unconstrained `Date.now()` calls, selecting T2 alone does not exercise a known consumed code, a 400 can pass with an expired code, or time control also freezes worker timers/deadlines.

**Phase to address:** Flake diagnosis and deterministic sequencing (T2 can proceed independently of storage work).

### 7. Extending `pollDb` or switching readers before locating the D-89 timeout

**What goes wrong:** A longer ceiling, shorter interval, swallowed DB errors, or a switch to API polling makes an intermittent miss look fixed while a stalled restore or stale reader persists. Switching all assertions to an authenticated endpoint can also fail after DR deliberately revokes sessions.

**Why it happens:** `restore-instance.test.mjs` already holds an open `DatabaseSync` reader per test. Its helper catches all errors and returns the same timeout for no row, wrong state, query failure, or stale visibility. The preserved CI red is the route-matrix test at the **existing 60s ceiling**, not evidence that 60s is too short or that WAL caused it.

**How to avoid:** Trace accepted run ID, owned child, restore stage, pre-restore snapshot/link writes and commit, writer-visible state, reader-visible state and error codes on the original baseline. Distinguish not started, in progress, terminal failure, query error and committed-but-invisible before changing the observer. Keep the exact predicate (`snapshot_tag === 'pre_restore'` plus link assertion, not mere row presence); other named cases still need done/failed, revocation and lock-release assertions. Prefer a causal readiness/barrier signal where appropriate, or a monotonic bounded wait at the existing or tighter proven budget, with only classified transient read errors retried. Include polling attempts, elapsed time, last state and sanitized last error; synchronous read time counts against the budget and cannot be interrupted by an async timer. Release test barriers and close owned handles in `finally`. Preserve first-red evidence; if not reproduced, document that explicitly rather than calling more green runs a fix.

**Warning signs:** Only change is `timeoutMs > 60000`, a global timeout or `busy_timeout` bump; poll still catches all errors; first-row or HTTP 200 substitutes for completion; same-connection green is treated as DB parity.

**Phase to address:** Flake diagnosis first; choose D-89 remediation after the trace. If tied to the WAL reproducer, reverify unchanged D-89 assertions with and without the adapter fix.

### 8. Confusing a green rerun or larger test count with holding the baseline

**What goes wrong:** A rerun overwrites the explanatory red, a selector excludes the target, or newly added passing tests conceal removed assertions or new skips. The candidate baseline and retained main-tip failure are conflated.

**Why it happens:** v3.21 recorded a green tagged candidate and a separately retained D-89 red on a docs-only main commit with identical code. Targeted repetition establishes determinism only if the intended test executed and checks the intended condition.

**How to avoid:** Capture anchor/candidate SHA, commands, runtime/backend, concurrency, environment constraints (including `/tmp` block/inode headroom), complete counts and named skipped tests, and preserve first failures. Keep default suite settings (`npm test` uses concurrency 2, test timeout 120s); no retries, extra skips, serial-only gate, or broadened assertions. Require at least 3371 tests and 3339 passes, zero failures/cancellations, at most 32 skips with no silent changes in skip identity, exit 0. Run named ×20 flake proof and wiki Playwright ×10 at retries=0 separately from standard suite, both-engine parity, lint/format/i18n and zero pin/DDLs/deps checks. Update the recorded baseline only with comparable measured evidence.

**Warning signs:** Green after rerun is the sole evidence; PR only shows counts, with no named skipped/failure cases or exact command; exit 0 with a filtered-out target is called a pass.

**Phase to address:** Every phase's verification; integrated closeout owns the final report.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|---|---|---|---|
| Read only via the writer's HTTP surface | Avoids external-reader lag | Does not establish cross-process visibility | For the operator-facing scheduler contract, alongside a separate adapter test |
| Set higher timeouts or retry cases | More green runs | Masks missing signals, lost rows and deadlocks | Never as a stabilization fix |
| Regenerate all wiki expected bodies | Fast parity report | Makes unrelated markup drift invisible | Never wholesale; review exactly the two authorized 404 changes |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|---|---|---|
| Wiki search ↔ index ↔ Playwright | Drive input before arming the wait or assert absence before index completion | Arm the localized index response wait before first input and assert settled positive/negative states; keep tests anonymous and verify CSP-safe external assets |
| SQLite adapter ↔ scheduler/export/restore | Add a new transaction or checkpoint rule and accidentally reorder history writes, lock release, or snapshot capture | Verify selection count separately from persisted history; verify exactly one refusal row, failed recovery row where applicable, and snapshot/restore round-trip |
| Restore poll ↔ D-89 session revocation | Use authenticated history as a universal completion signal | Trace stage completion separately; retain explicit post-DR 401 and lock/readback checks |
| Auth test ↔ spawned child | Freeze Date only in the runner | Scope effective verifier time to the owned child/test, without a production request option |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|---|---|---|---|
| Checkpoint per statement/commit | Increased I/O, busy results, p95/p99 spikes | Retain defaults unless evidence warrants a bounded change; measure checkpoint count and progress | Small writes during sweep/export or a held reader |
| Synchronous busy waits behind async methods | Deadline overshoots; delayed HTTP or stage updates | Budget the actual lock wait and inspect contention; don't fix it by polling faster | First prolonged writer/reader contention, even in CI |

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Interpolating wiki query/index text as HTML, adding inline JS, or reading viewer state | Public DOM injection, CSP regression, or loss of user-independent rendering | Keep DOM text APIs, external module, repo-only data, and existing route/escape guards |
| Widening TOTP tolerance, exposing a clock override, or logging secrets/OTP values | Replay or authentication weakening; secret disclosure | Test-only controlled time; unchanged per-factor replay and keyed error semantics; trace only steps/statuses |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---|---|---|
| Reporting a miss for blank text or a failed index load | Misleads readers about what the wiki contains | Report no matches only after a successful search; clear on blank and dismiss |
| Removing the empty 404 link but keeping a dangling separator or phantom tab stop | Broken breadcrumb navigation for keyboard and assistive technology users | Assert the complete visible/accessibility structure on localized 404s and keep valid-page markup untouched |

## “Looks Done But Isn't” Checklist

- [ ] Search miss announces localized status, clears correctly even after a delayed index response, and uses no SPA pin changes.
- [ ] Raw 66-route comparison shows exactly the two intended 404 breadcrumb deltas; statuses stay 64×200 and 2×404.
- [ ] WAL test uses an independent process and a fresh read transaction, before any test checkpoint or writer close; rollback and held-snapshot controls still behave correctly.
- [ ] Real pg parity and SQLite sweep/export/restore coverage remain green with no new skips or checkpoint hot-path regressions.
- [ ] T2 proves a consumed, still-valid code was refused, not merely an expired one. D-89 shows stage/visibility evidence and preserves the true readiness predicate.
- [ ] Named repeat, wiki browser and full-suite results preserve the first red and report what was actually executed.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---|---|---|
| Unexpected wiki byte delta | Low | Revert shared chrome changes; rerun raw corpus comparison; isolate runtime search rendering and explicit 404 branch |
| New busy stalls, broken snapshots or false failures after commit | High | Revert the adapter change rather than tuning timeouts; preserve live DB sidecars; retain deterministic reproducer and verify baseline with both engines |
| Flake remains unexplained | Medium | Keep named red, SHA, environment and last-stage diagnostics; document remaining hypotheses and revisit under controlled load instead of masking or declaring closure |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---|---|---|
| 1–2: Wiki copy/pin drift and breadcrumb scope | Wiki UX/doc-contract | EN/FR live tests, raw 66 URLs with audited 404-only change, pins unchanged, independent 10× retries=0 |
| 6–7: T2 boundary and D-89 false completion | Flake diagnosis and deterministic sequencing | Controlled boundary red/green for T2; baseline-stage trace and isolated ×20 proof per stabilized case; defer with evidence if still unknown |
| 3–5: Visibility, checkpoint contention and parity | WAL adapter investigation → implementation | Held overlap two-process test before/after, snapshot/rollback controls, latency/busy/WAL comparison, real pg parity and SQLite sweep/export/restore |
| 8: Baseline laundering | Each phase; integrated gate last | Standard `npm test`, identity-aware skip/failure audit, release-floor comparison and preserved CI evidence |

Wiki and T2 can proceed independently. Capture the D-89 pre-adapter trace before touching storage so a green adapter run cannot erase the evidence needed to distinguish the causes. Land the adapter separately and repeat the D-89 and backup/export gates on the combined candidate.

## Sources

- `.planning/PROJECT.md` and `.planning/STATE.md` — v3.22 scope, current pins, baseline, deferrals, no-masking protocol.
- `.planning/milestones/v3.21-phases/147-ci-stabilization-green-baseline-close-out/147-BACKUP-EVIDENCE.md` (especially Task 2 addendum) and `deferred-items.md` — observed WAL symptom, superseded disk-full hypothesis, preserved D-89 CI failure.
- `.planning/milestones/v3.21-phases/145-wiki-render-debt-switchertarget-dedupe/145-01-SUMMARY.md` and `145-VERIFICATION.md` — raw corpus composition and WR-01/WR-02; `src/core/wiki-site.js`, `src/wiki/search.js`, `server.js` (`wikiNotFoundPage`) and `e2e/wiki.spec.mjs` — live seams.
- `test/tfa-multi-factor.test.mjs`, `test/restore-instance.test.mjs`, `test/helpers/server.mjs`, `totp.js`, `db-adapter.mjs`, `export/backup.js`, `package.json` — current code paths and suite command.
- SQLite [isolation](https://www.sqlite.org/isolation.html), [WAL](https://www.sqlite.org/wal.html), [checkpoint modes](https://www.sqlite.org/c3ref/wal_checkpoint_v2.html), and [WAL file lifecycle](https://www.sqlite.org/walformat.html); PostgreSQL [transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html).
- Node v24 [DatabaseSync](https://nodejs.org/docs/latest-v24.x/api/sqlite.html) and [Date mocking](https://nodejs.org/docs/latest-v24.x/api/test.html); [RFC 6238 §§4, 5.2](https://www.rfc-editor.org/rfc/rfc6238) — 30-second step and no reuse after successful validation.

---
*Pitfalls research for: Projects Studio v3.22*

*Researched: 2026-12-05*
