# Phase 150: D-89 Diagnosis on the Unchanged Storage Baseline - Research

**Researched:** 2026-12-05
**Domain:** node:sqlite poll diagnostics (test-side instrumentation only) — error-ring capture, structured timeout bundles, dual-connection WAL fork probe
**Confidence:** HIGH (all claims grounded in files read this session; no external packages, no web research needed)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** pollDb's error ring — on timeout, the rejection carries the last N distinct read errors (sanitized: message + code only, no SQL payloads) with their poll-tick timestamps. Observer failure becomes visible in the failure output itself instead of being silently swallowed by the `catch → keep polling` path. — Reversibility: reversible
- **D-02:** Structured on-timeout bundle attached to the assertion failure: writer side (run row, snapshot stage the schema exposes, status), reader side (error ring, connection state), both timestamped, plus the exact query that timed out. One object, one place to read; zero log noise on green runs (strictly failure-path). — Reversibility: reversible
- **D-03:** Dual-connection fork on timeout — writer connection: run row + `pragma wal_checkpoint(PASSIVE)` result (log-frame counts); reader connection: same row + its own pragma log counts. Writer-sees-row + reader-doesn't + diverging log counts ⇒ WAL invisibility proven; neither sees it ⇒ producer failure. This packages the 147-BACKUP-EVIDENCE reader/writer fork as a reusable timeout-only diagnostic. — Reversibility: reversible
- **D-04:** Both copies instrumented, shapes untouched — the error ring + timeout bundle go into both `restore-instance.test.mjs:445` (connection-based) and `restore-routes.test.mjs:373` (dbPath-based) so any future flake in either family self-diagnoses. No signature unification (refactor churn in a diagnosis phase). — Reversibility: reversible
- **D-05:** Named deferred item in the phase's deferred-items.md referencing the captured evidence bundle, with an explicit hypothesis disposition table (producer failed/delayed, observer error, wrong run/DB identity, WAL invisibility — each ruled in/out/unresolved), owner ping in the phase summary. No fix claims anywhere. — Reversibility: reversible
- **D-06:** Diagnostics stay permanently — all three additions are failure-path-only (timeout branch), zero green-run cost or noise, making any future poll-family flake self-diagnosing. Not the v3.21 throwaway-trace pattern (that applied to trace-only logging; this is failure-path code). — Reversibility: reversible
- **D-07:** Instrument → stress, in that order — diagnostics land first; only if no natural occurrence surfaces do we add a bounded ×N stress loop (the D-89 route-matrix selector repeated under representative suite concurrency) as the second step. Evidence-first; no blind hammering; matches the v3.12/v3.13 trace-then-stabilize order. — Reversibility: reversible

### the agent's Discretion
- Error-ring size (N), exact bundle field names, stress-loop iteration count and trigger condition (only if natural occurrence doesn't surface), which named test carries the bundle assertion wiring.

### Deferred Ideas (OUT OF SCOPE)
- pollDb helper unification into test/helpers/ — rejected for this phase (D-04); revisit as hygiene if a third copy ever appears.
- Adapter-level WAL remedy — Phase 152's job, gated on this phase's evidence (and Phase 151's).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FLK-02 (diagnostic half) | D-89 pollDb timeout red diagnosed with captured failure evidence on unchanged storage; poll waits on the specific run's persisted snapshot milestone with bounded deadline + actionable diagnostics; restore-stage failure vs observer failure vs stale read distinguished; inconclusive ⇒ retained + escalated | pollDb mechanics verified verbatim in both copies (Q1); restore_runs schema columns verified (Q3); D-89 site predicates verified (Q4); fork probe shapes live-probed (Q2); stress-loop design sketched (Q5) |
</phase_requirements>

## Summary

Phase 150 instruments the two `pollDb` copies in the restore test family so that the D-89 timeout red (CI run 47521563470, `pollDb timeout` thrown at test/restore-instance.test.mjs:456 from the route-matrix test, 60s ceiling) becomes self-diagnosing: a bounded error ring replaces the swallowing `catch`, a structured evidence bundle rides the timeout rejection, and a dual-connection WAL fork probe runs only on the timeout path. Zero product change (`server.js`, `db-adapter.mjs` untouched); zero timeout/retry/observer changes.

All five research questions resolved with verbatim in-repo evidence. The critical structural facts: (1) both `pollDb` copies share the identical tick-chain shape with a bare `catch` and a bare `reject(new Error('pollDb timeout'))` — the two instrumentation points per copy; (2) the fork probe's pragma shapes were live-probed this session on Node v24.21.0 `node:sqlite` — `pragma wal_checkpoint(PASSIVE)` via `prepare().get()` returns `{busy, log, checkpointed}` and `pragma journal_mode` returns `{journal_mode: 'wal'}`; (3) `restore_runs` exposes exactly the columns D-02 needs (`status`, `stage`, `snapshot_run_id`, `snapshot_tag`, `summary`, `error`, `finished_at`); (4) the D-89 route-matrix test at :540 is the Boot B phrase-matrix test polling for `snapshot_tag === 'pre_restore'` — "the specific run's persisted snapshot milestone" is that tag; (5) the T-45 locked-handle hazard is real and documented in-repo — every raw handle (probe legs included) must set `busy_timeout = 5000` and close in `finally`.

**Primary recommendation:** Instrument both pollDb copies in place with three failure-path-only additions (error ring → evidence-in-rejection bundle → timeout-branch fork probe), copying the `pollRestoreCurrent` seen-accumulator rejection shape; add the stress loop only if the instrumented natural occurrence doesn't surface.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Error ring + timeout bundle | Test harness (pollDb helpers) | — | The observer side of the poll; failure-path-only, lives in the test file's timeout branch |
| Dual-connection WAL fork probe | Test harness (timeout branch) | Database/Storage (pragma reads, read-only) | Probe opens two diagnostic connections inside the test's own process; reads pragmas, never writes product tables |
| Writer-side run row capture | Test harness (probe writer leg) | — | Reads `restore_runs` via an independent `DatabaseSync`; server.js writer seam is read-only reference (server.js:4292-4333) |
| Stress loop (D-07 step 2) | Test harness (runner invocation, not committed code) | — | A repetition of the existing route-matrix selector under suite concurrency; conditional on natural absence |

## Standard Stack

No new packages. Everything needed is already in-repo and verified:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:sqlite` DatabaseSync | Node v24.21.0 [VERIFIED: `node --version`] | Both probe legs, reader handles | Built-in; used by `openReader` (restore-instance.test.mjs:428) and `withDb` (helpers/server.mjs:211) |
| Node test runner (`node --test`) | v24.21.0 [VERIFIED: package.json:20] | Stress-loop runner | Suite standard: `node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs` [VERIFIED: package.json:20] |

### Supporting (in-repo helpers)
| Helper | Location | Purpose |
|--------|----------|---------|
| `withDb(dbPath, fn)` | test/helpers/server.mjs:211-219 | Open→fn→always-close DB access with mandatory `pragma busy_timeout = 5000` (T-45) |
| `openReader(srv)` | test/restore-instance.test.mjs:429-437 | Persistent reader handle (the `ro` leg) |

**Installation:** none (zero new dependencies).

## Package Legitimacy Audit

No external packages installed by this phase — audit not applicable. No new dependencies to gate.

## Architecture Patterns

### System Architecture Diagram

```text
test process                                          server process (child, srv)
─────────────                                         ────────────────────────────
POST /api/backup/restore/instance ───────────────────► trigger accepted (200, runId)
                                                        │ writeRestoreRunRow (server.js:4292)
                                                        │   start → insert (status 'running', stage 'fetching')
                                                        │   update → stage/snapshot_run_id/snapshot_tag/summary
                                                        │   fail/finish → terminal status (server.js:4316/:4323)
                                                        ▼
ro reader (persistent DatabaseSync) ◄── 40ms ticks ── restore_runs (WAL-mode db file)
  pollDb(ro, read, {timeoutMs: 60000})
    │ try read(ro) ── throw ──► [D-01] error ring.push({t, message, code})
    │ v truthy ──► resolve
    │ deadline exceeded ──► [D-03] fork probe (timeout branch ONLY):
    │     writer leg: fresh DatabaseSync(srv.dbPath) + busy_timeout
    │       · select run row by runId          ─┐
    │       · pragma wal_checkpoint(FULL)       ├→ [D-02] bundle
    │     reader leg: ro (the existing handle)  │
    │       · select run row by runId          ─┤
    │       · pragma wal_checkpoint(PASSIVE)   ─┘
    │     journal_mode confirm (either leg)
    │   ──► [D-02] reject(Error(JSON.stringify(bundle)))  (evidence-in-rejection,
    │        pollRestoreCurrent shape, restore-routes.test.mjs:424-437)
    ▼
assertion failure message carries the one-object bundle
```

Decision table encoded in the probe (D-03):
- writer-sees-row + reader-doesn't + diverging log counts ⇒ WAL invisibility
- neither sees the row ⇒ producer failure (restore never published / delayed)
- both see it but predicate unsatisfied (e.g. status never 'done') ⇒ restore-stage failure, read `stage`/`error`/`status` from the row

### Pattern 1: Evidence-in-rejection (the only timeout shape to copy)
**What:** accumulate structured state for the whole poll; embed it, JSON.stringify'd, into the timeout rejection message.
**When to use:** both pollDb copies' `reject` branch.
**Verified analog** [VERIFIED: test/restore-routes.test.mjs:424-437] — the only in-suite poll whose rejection already carries structured state:
```javascript
const pollRestoreCurrent = (op, { until = null, timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const seen = [];
    const tick = async () => {
      const res = await op.get('/api/backup/restore/current');
      assert.equal(res.status, 200, `restore/current poll: ${JSON.stringify(res.data)}`);
      seen.push(res.data);
      if (until ? until(res.data) : true) return resolve({ last: res.data, seen });
      if (Date.now() > deadline) return reject(new Error(`restore/current poll timeout — seen: ${JSON.stringify(seen)}`));
      setTimeout(tick, 40);
    };
    tick();
  });
```

### Pattern 2: Instrumented pollDb (connection-based copy) — proposed shape
**What:** identical signature/tick-chain, two touched lines (catch + reject) plus the timeout-branch probe.
```javascript
const pollDb = (ro, read, { timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const errors = [];                       // D-01 ring (dedupe on message+code; N at agent discretion)
    const tick = () => {
      let v = null;
      try {
        v = read(ro);
      } catch (e) {
        const k = `${e?.code}|${e?.message}`;                 // D-01: message+code only, no SQL payloads
        if (!errors.some(x => `${x.code}|${x.message}` === k)) errors.push({ t: Date.now(), message: e?.message, code: e?.code });
      }
      if (v) return resolve(v);
      if (Date.now() > deadline) return reject(buildTimeoutEvidence(...));  // async probe AWAITED here, then D-02 rejection
      setTimeout(tick, 40);
    };
    tick();
  });
```
The probe helper runs strictly between `deadline exceeded` and `reject(...)`, awaited inside the single final tick — no async work added to the tick chain on the green path (unhandled-rejection discipline preserved; see PITFALLS).

### Anti-Patterns to Avoid
- **Throwaway tracing:** D-06 explicitly locks these diagnostics as permanent failure-path code — do not strip them after capture, and do not add any always-on logging.
- **Timeout ceiling change:** 60000 stays; the read predicate stays; no retries; no observer switch (ROADMAP Phase 150 criterion 3).
- **pollDb signature unification:** D-04 forbids it; instrument both copies in place.
- **Probe handle leak:** any `new DatabaseSync` opened by the probe must set `busy_timeout = 5000` and close in a `finally` before the rejection propagates.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Independent DB access in the probe | Custom open/close with bespoke pragmas | `withDb(dbPath, fn)` (helpers/server.mjs:211-219) or mirror `openReader` | The busy_timeout pragma is mandatory (T-45) and the close-in-finally discipline is already encoded |
| Structured timeout evidence | Custom log/trace plumbing | `pollRestoreCurrent`'s evidence-in-rejection shape | In-suite precedent; zero green-run noise; one object in one place |
| WAL fork evidence format | New schema | The 147-BACKUP-EVIDENCE.md "Task 2 addendum" chain steps 3-5 | Already proven in-repo; the deferred item cites exactly these fields |

**Key insight:** this phase *packages* an existing proven diagnostic (the 147 fork) as reusable code — every piece has an in-repo precedent; nothing is novel.

## Runtime State Inventory

Not a rename/refactor/migration phase — omitted. (Zero product change; the only runtime state touched is the test's own temp `dataDir`, already cleaned in each test's `finally`.)

## Common Pitfalls

### Pitfall 1: The T-45 locked-handle / busy hazard in the fork probe
**What goes wrong:** a raw `new DatabaseSync(dbPath)` without `pragma busy_timeout = 5000` intermittently throws "database is locked" while the server holds a write tx; an open probe handle closing mid-test can checkpoint + REMOVE the WAL (the closer misreads itself as the last connection), making the server's subsequent writes invisible — the exact class of failure this phase diagnoses, self-inflicted by the diagnostic.
**Why it happens:** node:sqlite close semantics on the last connection; documented in-repo at test/restore-instance.test.mjs:421-427 ("An external read connection that closes while the server holds the db checkpoints + REMOVES the WAL … invisible to every later reader, bisected 2026-11-22, probes 11-15") and helpers/server.mjs:207-210 (T-45, observed at `--test-concurrency=2`).
**How to avoid:** both probe legs set `busy_timeout = 5000` [VERIFIED: helpers/server.mjs:214, restore-instance.test.mjs:431]; both legs close in a `finally` inside the timeout branch before the rejection propagates; the probe runs only in the terminal timeout branch so no handle can outlive the tick chain.
**Warning signs:** "database is locked" appearing in the new error ring with no server-side stall evidence.

### Pitfall 2: Async probe inside a self-scheduling tick chain → unhandled rejection
**What goes wrong:** an async (un-awaited) probe step inside the tick chain leaves later ticks' rejections unhandled; an `unhandledRejection` fails the whole test even when the poll would have recovered.
**Why it happens:** pollDb uses the tick-chain form, unlike the plain awaited `pollBackupCurrent` loop whose comment documents exactly this hazard [VERIFIED: test/restore-instance.test.mjs:478-492 quote: "Plain awaited loop — a self-scheduling tick chain leaves later ticks' rejections unhandled"].
**How to avoid:** await the probe between deadline-detection and reject, inside the single final tick (as PATTERNS.md prescribes); no other async work on the tick path.
**Warning signs:** spurious whole-suite failures attributed to the newly instrumented helper.

### Pitfall 3: Mistaking probe checkpoint results for a fix — or for causality
**What goes wrong:** reading `wal_checkpoint` result rows as if a checkpoint were a visibility barrier, or invoking one to *make* the poll pass (that is Phase 152/151 territory and would mask D-89).
**Why it happens:** 147-BACKUP-EVIDENCE.md showed checkpoint → visibility recovery in that fixture, but PITFALLS.md #3 warns: "a fresh SQLite read transaction should see committed WAL data; an already-open read transaction is *supposed* to retain its snapshot… the checkpoint recovery does not establish a cause" [CITED: .planning/research/PITFALLS.md §3]. Live probe this session confirmed normal semantics: fresh reader saw committed data AND its PASSIVE checkpoint reported `log:3, checkpointed:3` — checkpoint counts alone don't prove divergence.
**How to avoid:** the probe is observation-only; never issue a checkpoint as a remedy inside the poll; interpret the fork evidence against the D-03 decision table (diverging log counts *plus* the row asymmetry, both timestamped).
**Warning signs:** any code path where the probe's return value influences polling or resolution.

### Pitfall 4: Green reruns read as "fixed"
**What goes wrong:** a stress loop going green gets reported as resolution.
**Why it happens:** D-05 + ROADMAP criterion 4: "If evidence stays inconclusive, the red is retained as a named item and escalated — never declared fixed from green reruns" [VERIFIED: .planning/ROADMAP.md Phase 150 criterion 4].
**How to avoid:** the stress loop's purpose is evidence capture, not proof-of-fix; write the disposition table (D-05) regardless of outcome.
**Warning signs:** summary language containing "fixed"/"resolved" without a proven mechanism.

## Code Examples

### Verified in-repo surfaces (all read this session)

**pollDb copy 1 — connection-based** [VERIFIED: test/restore-instance.test.mjs:445-460]:
```javascript
const pollDb = (ro, read, { timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      let v = null;
      try {
        v = read(ro);
      } catch {
        /* transient read trouble — keep polling */
      }
      if (v) return resolve(v);
      if (Date.now() > deadline) return reject(new Error('pollDb timeout'));
      setTimeout(tick, 40);
    };
    tick();
  });
```
Instrumentation points: `catch` at :452-454 → D-01 ring; `reject` at :456 → D-02 bundle (preceded by D-03 probe).

**pollDb copy 2 — dbPath-based** [VERIFIED: test/restore-routes.test.mjs:373-388]:
```javascript
const pollDb = (dbPath, read, { timeoutMs = 20000 } = {}) =>
  new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      let v = null;
      try {
        v = withDb(dbPath, read);
      } catch {
        /* transient read trouble — keep polling */
      }
      if (v) return resolve(v);
      if (Date.now() > deadline) return reject(new Error('pollDb timeout'));
      setTimeout(tick, 40);
    };
    tick();
  });
```
Deltas: reader "connection state" = `withDb` open-per-tick topology (no persistent handle); fork probe opens BOTH legs explicitly in the timeout branch; distinct-error dedupe matters more (transient "database is locked" vs persistence). Call sites: 11 pollDb uses [VERIFIED: grep, restore-routes.test.mjs lines 458, 477, 499, 538, 580, 602, 686, 762, 863, 973, 1088]; all get coverage via the shared helper.

**Reader handle (`ro`) — the fork's reader leg** [VERIFIED: test/restore-instance.test.mjs:428-437]:
```javascript
import { DatabaseSync } from 'node:sqlite';
const openReader = srv => {
  const ro = new DatabaseSync(srv.dbPath);
  ro.exec('pragma busy_timeout = 5000');
  return {
    get: (sql, ...params) => ro.prepare(sql).get(...params),
    all: (sql, ...params) => ro.prepare(sql).all(...params),
    close: () => ro.close(),
  };
};
```

**withDb** [VERIFIED: test/helpers/server.mjs:211-219]:
```javascript
export function withDb(dbPath, fn) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('pragma busy_timeout = 5000');
    return fn(db);
  } finally {
    db.close();
  }
}
```

**Writer seam (read-only reference; server.js untouched)** [VERIFIED: server.js:4292-4333] — `writeRestoreRunRow`: 'start' inserts the running row (`status 'running'`, `stage 'fetching'` at :4294-4299); 'update' coalesce-advances `stage`/`snapshot_run_id`/`snapshot_tag`/`summary`/`final_name` (:4307-4308); 'fail' forces `status 'failed'`, `stage 'failed'`, error slice(0,300) with the `and status = 'running'` transition gate (:4315-4318); 'finish' lands `status 'done'`, `stage 'done'` (:4322-4324).

**restore_runs schema** [VERIFIED: server.js:1005-1019]:
```sql
create table if not exists restore_runs (
  id               text primary key,
  scope            text not null default '{}',
  trigger          text not null check (trigger in ('import_new','overwrite','instance')),
  status           text not null check (status in ('running','done','failed','interrupted')),
  stage            text not null default 'fetching' check (stage in ('fetching','validating','restoring','verifying','done','failed')),
  final_name       text,
  summary          text,
  snapshot_run_id  text,
  snapshot_tag     text,
  error            text,
  started_at       integer not null,
  finished_at      integer,
  created_at       integer not null
);
```
These are the exact values the D-02 bundle reads verbatim: `status` ∈ ('running','done','failed','interrupted'), `stage` ∈ ('fetching','validating','restoring','verifying','done','failed'), milestone tag `snapshot_tag` = 'pre_restore'. Boot sweep also writes `status 'interrupted'` at server.js:4657.

**Fork probe pragma shapes — live-probed this session on Node v24.21.0** [VERIFIED: node -e probe, two DatabaseSync handles on a temp WAL db]:
```
pragma journal_mode (prepare().get())        → { journal_mode: 'wal' }
pragma wal_checkpoint(PASSIVE) reader leg    → { busy: 0, log: 3, checkpointed: 3 }
pragma wal_checkpoint(FULL) writer leg       → { busy: 0, log: 3, checkpointed: 3 }
fresh reader select count(*)                 → saw committed row (normal semantics)
```
Shape confirmed: `db.prepare('pragma wal_checkpoint(PASSIVE)').get()` returns `{busy, log, checkpointed}`. Note the probe observation nuance from Pitfall 3: a *fresh* reader saw committed data and its PASSIVE checkpoint reported frames — divergence (reader `log:0` vs writer `log:4`) was only observed in 147's held-window fixture. The probe must capture both legs' row reads AND pragma results; the row asymmetry is the primary discriminator, log counts corroborate.

## Answers to the Five Critical Questions (research brief)

1. **pollDb mechanics in both copies** — see Code Examples above. Read callables: copy 1's `read(ro)` is passed `ro.get(...)`/`ro.all(...)` closures from `openReader`; copy 2's `read` receives a fresh `withDb` DatabaseSync per tick (callers use `db.prepare(...).get(...)`). The timeout rejection currently carries only the literal string `'pollDb timeout'` [VERIFIED: restore-instance.test.mjs:456, restore-routes.test.mjs:384]. Error ring slots in at the `catch` (:452-454 / :380-382); bundle slots in at the `reject` (:456 / :384).

2. **Dual-connection fork probe (D-03)** — readable through the existing ro connection: any `pragma` via `ro.prepare('pragma X').get()`; through a fresh `withDb`/`DatabaseSync` writer-side handle: run row, `wal_checkpoint(FULL)`, `journal_mode`. Result shapes live-probed (above). T-45 hazard: busy_timeout 5000 mandatory on both legs, close in `finally` (helpers/server.mjs:214, restore-instance.test.mjs:431); the WAL-removal-on-close hazard (:421-427) is neutralized because the probe legs live only inside the terminal timeout branch.

3. **Writer-side state at timeout (D-02)** — `restore_runs` row columns and value domains quoted verbatim above (schema at server.js:1005-1019; writer at :4292-4333). Bundle can report: status, stage, snapshot_run_id, snapshot_tag, summary (text JSON), error, started_at, finished_at, created_at — from the writer leg; plus the reader leg's view of the same row (or its absence).

4. **D-89 site specifics** — The deferred-item "route-matrix test :540" is `'89-05 DR route phrase matrix …'` [VERIFIED: test/restore-instance.test.mjs:540]. Its Boot B section polls for the snapshot milestone [VERIFIED: :573-580]:
```javascript
const row = await pollDb(
  ro2,
  db => {
    const r = db.get("select * from restore_runs where id = ? and trigger = 'instance'", ok.data.runId) ?? null;
    return r?.snapshot_tag === 'pre_restore' ? r : null;
  },
  { timeoutMs: 60000 },
);
```
"the specific run's persisted snapshot milestone" = the `snapshot_tag === 'pre_restore'` predicate on the returned runId's row (the start row lands first; the snapshot event updates the tag — per the :570-572 comment and the writer's 'update' coalesce seam). The other 60s sites sharing the helper: E2E done-poll [VERIFIED: :620, predicate `status = ?` 'done'] and failed-poll [VERIFIED: :657-659, predicate `status = 'failed'`]. Pre_restore assertions at :581-583 check `snapshot_tag` and `snapshot_run_id`. CI red thrown from the helper itself (:456), triply corroborated as pre-existing flake [VERIFIED: 147 deferred-items.md line 4].

5. **Stress-loop design (D-07 step 2)** — recommended shape: repeat the phrase-matrix test's Boot B selector via `node --test --test-name-pattern='<exact test name>' test/restore-instance.test.mjs` ×N (N=10, agent discretion) as the natural-occurrence watch, escalating to concurrent load matching the suite's own pressure class: `node --test --test-concurrency=2 test/restore-instance.test.mjs test/restore-routes.test.mjs` (the T-45 hazard is documented specifically at `--test-concurrency=2` [VERIFIED: helpers/server.mjs:207-210]). Budget: bounded rounds (e.g. 3 × concurrency-2 rounds, mirroring the 147 protocol [CITED: 147-BACKUP-EVIDENCE.md]); stop on first capture. Trigger condition: only if no natural red surfaces in ordinary suite runs while the diagnostics are live. Note the suite's own CI timeout is 120s per test [VERIFIED: package.json:20] — stress rounds must not create new timeout classes.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Error-ring dedupe key on message+code and ring size N≈10 are adequate (discretion areas; no in-repo precedent for ring sizing) | Pattern 2 | Ring too small/large → evidence noisy or truncated; low risk, tunable |
| A2 | Stress-loop shape (×10 isolated + 3 × concurrency-2 rounds) suffices to reproduce a once-per-many-runs timing flake | Q5 | Reproduction may not occur; acceptable per D-05 (retain + escalate) |
| A3 | `srv.dbPath` is the correct handle field for the fork probe's writer leg in both test families (restore-instance uses `srv.dbPath` at :430 and restore-routes passes `srv.dbPath` to pollDb — consistent with helpers/server.mjs startServer returning `dbPath`) | Pattern 2 / Q5 | Wrong path → probe reads a different db; guarded by asserting the file exists / journal_mode readable in the bundle |

No other assumed claims: all code surfaces, schema values, helper shapes, and pragma result shapes were read or probed this session.

## Open Questions

1. **Will the natural red recur during the phase window?**
   - What we know: triply-corroborated as rare (occurred on a docs-only commit; subsequent identical-code runs green).
   - What's unclear: per-run occurrence probability under local conditions.
   - Recommendation: instrument first (D-07), run the stress loop only as step 2, retain + escalate per D-05 if nothing surfaces.

2. **Does the fork probe need the `-shm`/`-wal` file identities in the bundle?**
   - What we know: D-02 specifies run row + pragma counts; PITFALLS.md #3 mentions file identity as Phase 151's trace territory (DB/WAL/SHM identities).
   - What's unclear: whether including sidecar file sizes in the bundle helps or bloats.
   - Recommendation: include only cheap, sanitized metadata (existence + byte sizes) at agent discretion; deep identity tracing stays Phase 151.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node:sqlite (DatabaseSync) | probe legs, readers | ✓ | Node v24.21.0 | — |
| node --test | stress loop | ✓ | v24.21.0 | — |
| /tmp space | test fixtures (mkdtemp dataDirs) | ✓ (147 preflight recorded 4.0G free; watch STATE.md /tmp item) | — | clean stale `projects-test-*` dirs before stress rounds |

No missing dependencies.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node built-in test runner (node --test) |
| Config file | none (CLI flags: `--test-concurrency=2 --test-timeout=120000` per package.json:20) |
| Quick run command | `node --test --test-name-pattern='89-05 DR route phrase matrix' test/restore-instance.test.mjs` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FLK-02-diag | Instrumented pollDb compiles + green path unchanged | integration (existing suites stay green) | `node --test test/restore-instance.test.mjs test/restore-routes.test.mjs` | ✅ |
| FLK-02-diag | Timeout bundle carries error ring + writer/reader fork evidence | smoke — induced timeout via a throwaway local probe run (temporarily pointing a poll at a nonexistent predicate) or code-review verification; not a committed assertion | manual/local during phase | ❌ Wave 0 (see gap) |
| FLK-02-diag | Stress rounds captured or honestly reported inconclusive | manual + evidence artifact (deferred-items.md disposition table) | — | manual-only (justification: reproduction is probabilistic; D-05 forbids fix-claim assertions) |

### Sampling Rate
- **Per task commit:** targeted restore suites (`node --test test/restore-instance.test.mjs test/restore-routes.test.mjs`)
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green + evidence bundle present (or disposition table written)

### Wave 0 Gaps
- [ ] No new test files — D-04 forbids helper extraction; the "bundle shape" check rides the existing named tests plus a local induced-timeout exercise during execution
- [ ] Optional: a tiny smoke test asserting the instrumented rejection message parses as JSON when a probe is forced — only if the executor wants it; not required by any locked decision

## Security Domain

security_enforcement: not explicitly disabled in .planning/config.json (no workflow.security key) — included for completeness.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | marginal | Sanitization discipline (D-01): error messages truncated to message+code, no SQL payloads, no fixture data in bundles — already the 147 "sanitized (no tokens, no raw fixture data)" norm |
| V2/V3/V4/V6 | no | No auth/session/crypto surface touched (test-only diagnostics) |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Evidence bundle leaking secrets (emails, tokens) into failure output | Information Disclosure | Sanitize: message+code only, no SQL payloads, no raw user data (D-01/D-02 locked) |

## Sources

### Primary (HIGH confidence)
- Files read this session: test/restore-instance.test.mjs (:421-492, :498-677), test/restore-routes.test.mjs (:350-439 + grep of 11 call sites), test/helpers/server.mjs (:195-234), server.js (:995-1024, :4285-4334), db-adapter.mjs (:1005-1024), .planning/config.json, .planning/ROADMAP.md (Phase 150 §), .planning/REQUIREMENTS.md (FLK-02), .planning/milestones/v3.21-phases/147-*/147-BACKUP-EVIDENCE.md, 147 deferred-items.md, .planning/research/SUMMARY.md + PITFALLS.md (grep), .planning/STATE.md
- Live probe: node -e two-connection wal_checkpoint/journal_mode shape on Node v24.21.0

### Secondary (MEDIUM confidence)
- .planning/phases/150-*/150-PATTERNS.md (pattern map, verified against source files above — line refs matched)

### Tertiary (LOW confidence)
- none

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new deps; all helpers/schema verified in-repo
- Architecture: HIGH — both pollDb copies, call sites, and instrumentation points read verbatim
- Pitfalls: HIGH — T-45, unhandled-rejection, and checkpoint-causality pitfalls all documented in-repo

**Research date:** 2026-12-05
**Valid until:** 2027-01-04 (stable domain; code surfaces pinned to current HEAD)
