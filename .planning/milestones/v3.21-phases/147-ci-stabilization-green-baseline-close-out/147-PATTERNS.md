# Phase 147: CI Stabilization & Green-Baseline Close-out — Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 8 (2 test surfaces to fix, 1 shared harness, 1 throttle target, 1 script config, 3 evidence artifacts)
**Analogs found:** 8 / 8 (all are existing tracked files — verified `git ls-files` non-empty)

This is a **test-stabilization + evidence phase**, not a new-feature phase. Every
"analog" below is the surface being modified or the convention being replicated.

## File Classification

| Target File/Artifact | Role | Data Flow | Closest Analog / Precedent | Match Quality |
|---|---|---|---|---|
| `test/group-mappings-api.test.mjs` (PATCH ladder ~416, sibling ~440) | test | request-response | itself + sibling throttle tests at 206–222 (DELETE variant) | exact |
| `test/backup-scheduler.test.mjs` (overlap ~171, restore ~459) | test | event-driven (scheduler pass) | `waitRunFinished` bounded-wait helper at 64–74, deterministic pass at 459–501 | exact |
| `test/helpers/server.mjs` (conditional readiness fix) | harness/utility | request-response (boot) | its own bounded-wait boot loop at 72–86 | exact |
| `server.js` throttle (trace target, D-02 conditional edit) | middleware | request-response | `tooMany` definition at 6952–6964, usage at 10101 | exact |
| Throwaway trace instrumentation (×N loop, both suites) | test (temporary) | event-driven | `waitRunFinished` deadline idiom + 145 tracer-capture pattern | role-match |
| `147-EVIDENCE.md` (planner will name it; name is discretionary) | doc/evidence | — | `145-01-SUMMARY.md` "What Was Done" evidence block; `146-VERIFICATION.md` behavioral spot-check table | role-match |
| `.planning/PROJECT.md` / `MILESTONES.md` annotations (D-05) | doc | — | Phases 145/146 annotate-not-rewrite convention | role-match |
| `.planning/ROADMAP.md` triple sync (D-07) | doc | — | Phase 146 verifier baseline-flag record (`146-VERIFICATION.md`) | role-match |

## Pattern Assignments

### `test/group-mappings-api.test.mjs` — PATCH ladder (lines 416–438) and sibling throttle (440–456)

**Analog:** the file itself; DELETE throttle-before-gate sibling at 206–222 is the
structural twin (5×403 → 6th 429 loop).

**The red signature is at line 430–431** — signup `409 !== 201`, upstream of the
limiter (RESEARCH.md, GitHub run 47284043410):

```javascript
430:    const joined = await signup(server.base, { name: 'Plain User', email: 'plain@test.local' });
431:    assert.equal(joined.status, 201);
```

Note the sibling test at 443 uses a **different email** (`'plain2@test.local'`),
so per-test key isolation by email already exists in-file; the trace must prove
whether requests hit the owned child (wrong-child readiness hypothesis) before
touching anything else.

**Structure to preserve byte-for-byte** (assertion strength — D-02 forbids
softening): the ladder keeps 401 → 403 crossOriginRejected → 403 operatorOnly;
the sibling keeps the 5-attempt loop asserting `operatorOnly` on each, then
`429` + `tooManyAttempts` on the 6th. Copy the loop shape from 206–222:

```javascript
211:    for (let i = 1; i <= 5; i++) {
212:      const res = await joined.client.del('/api/governance/group-mappings/gm-whatever');
213:      assert.equal(res.status, 403, `attempt ${i} must be the operator-gate 403, got ${res.status}`);
214:      assert.equal(res.data.code, 'operatorOnly');
215:    }
```

**Isolation model that must NOT be broken** (every test in the file):

```javascript
const server = await startServer({});
try {
  ...
} finally {
  await server.stop();
}
```

### Throwaway trace instrumentation (D-01) — pattern source

**Analog:** `test/backup-scheduler.test.mjs:34,62–74` — the bounded-wait/deadline
idiom is the house pattern for any loop instrumentation, and Phase 145
(`145-01-SUMMARY.md` Task 1) is the precedent for throwaway captures kept off
repo (`/tmp/opencode/...`, cleaned after results recorded, evidence survives in
the artifact).

**Bounded-wait idiom to copy** (wall-clock deadline, not iteration cap —
explicitly cited in the test comment at 182–186):

```javascript
34: const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
...
64: async function waitRunFinished(srv, op, timeoutMs = 30_000) {
65:   const deadline = Date.now() + timeoutMs;
66:   for (;;) {
67:     const cur = await op.get('/api/backup/runs/current');
...
71:     if (Date.now() > deadline) throw new Error(`run never finished (stage=${stage})`);
72:     await sleep(100);
73:   }
74: }
```

### `test/backup-scheduler.test.mjs` — overlap case (lines 171–227) and restore case (459–501)

**Analog:** the restore case at 459–501 is the **deterministic** half of the
pair — it plants the lock row directly, fires one injected pass, and asserts
exact history. The flaky overlap case at 171 is the **racy** half (manual run +
sweep race). The v3.13 regression suspect lives in 209–214:

```javascript
203:    withDb(server.dbPath, db => db.prepare('update backup_tasks set next_run_at = ? where id = ?').run(nowMs - 60_000, id));
205:    await schedulerPass(server, nowMs);
207:    const rows = runRows(server, id);
208:    assert.equal(rows.length, 1, 'exactly one row for the refused fire');
...
213:    assert.ok(['skipped_overlap', 'failed'].includes(rows[0].status), `refusal or honest failure recorded — never silent (D-06); got ${rows[0].status}`);
```

**Known red signature:** `rows.length === 0 !== 1` at line 208 (2/3 full runs in
Phase 146; passes in isolation). The researcher's fix-shape precedent: create
the task **before** starting the manual export and use the injected pass clock
(`schedulerPass(server, nowMs)` with a `next_run_at` between wall time and the
injected `now`) so the boot-time real 60s interval cannot steal the window;
assert explicit `fired === 1` from the pass response (see 91–92), not just
HTTP 200.

**Deterministic injection seam** to reuse (50–60):

```javascript
52: const schedulerPass = (srv, nowMs) =>
53:   fetch(`${srv.base}/api/internal/backup-scheduler-pass`, {
...
56:     body: JSON.stringify({ now: new Date(nowMs).toISOString() }),
```

Do NOT copy the v3.13 verification's ×20 command — RESEARCH.md warns it matched
the **restore** test at 459, a different test.

### `test/helpers/server.mjs` — conditional boot-readiness fix surface

**Analog:** its own readiness loop, 72–86. RESEARCH.md hypothesis: the readiness
fetch can be answered by the wrong child (probe-then-release port race at
32–41, where the probe port is released before the server binds):

```javascript
72:   const deadline = Date.now() + 12_000;
73:   let ready = false;
74:   while (!ready && Date.now() < deadline && child.exitCode === null) {
75:     try {
76:       ready = (await fetch(`${base}/api/config`, { headers: { connection: 'close' } })).ok;
77:     } catch {
78:       ready = false;
79:     }
80:     if (!ready) await new Promise(resolve => setTimeout(resolve, 100));
81:   }
```

If the trace proves wrong-child readiness, the fix belongs here (require
readiness from the actual spawned child / kernel-held port reported by the
child) — a **shared harness change**, which D-02's single-file preference
explicitly permits when proven; sibling consumers (every suite) must be
verified. Note the existing caveat: the child's listen log interpolates the
configured `PORT`, not the actually-bound socket port.

### `server.js` throttle — trace target (D-02 conditional edit surface)

**Definition** (6952–6964) — in-memory, per-process, epoch wall clock:

```javascript
6953: const attempts = new Map();
6954: function tooMany(key, max = 10, windowMs = 15 * 60 * 1000) {
6955:   const t = now();
6956:   const row = attempts.get(key);
6957:   if (!row || t > row.reset) {
6958:     attempts.set(key, { n: 1, reset: t + windowMs });
6959:     if (attempts.size > 5000) for (const [k, v] of attempts) if (t > v.reset) attempts.delete(k);
6960:     return false;
6961:   }
6962:   row.n += 1;
6963:   return row.n > max;
6964: }
```

- Clock: `const now = () => Date.now()` (server.js:1264) — wall clock, no
  injected test clock. Cross-process state sharing is impossible (Map is
  module-scoped per spawned child); the trace must prove or refute
  wrong-child ownership instead.
- Usage + guard order to byte-pin (10097–10102): sameOrigin → requireUser →
  `tooMany('group-mapping-edit|' + operator.id, 5, 15*60*1000)` → operatorOnly.
  First authenticated non-admin attempt consumes a try BEFORE the operator gate.
- D-02: any production edit here is permitted ONLY on trace-proven throttle
  defect, with these guard bytes/order re-checked after.

### Gate commands (package.json + research-verified selectors)

`package.json:20`:

```json
"test": "node --test --test-concurrency=2 --test-timeout=120000 test/*.test.mjs",
```

Targeted proof commands (flags BEFORE the file path; `npm test -- name-filter`
appends AFTER `test/*.test.mjs` and silently does not filter — Pitfall):

```bash
node --test --test-name-pattern='^PATCH ladder:' test/group-mappings-api.test.mjs
node --test --test-name-pattern='^PATCH throttle-before-gate:' test/group-mappings-api.test.mjs
node --test --test-name-pattern='^a sweep fire during an active run records skipped_overlap' test/backup-scheduler.test.mjs
npm test                    # full suite, concurrency=2, the close-out gate
npm run lint ; npx prettier --check .   # HYG-01 gates (already green per D-03)
```

### Evidence artifact conventions (`147-EVIDENCE.md`, D-04/D-06)

**Analog:** `145-01-SUMMARY.md` "What Was Done" block (per-task, each claim
carrying its exact command + verbatim output: SHA, TAP footer, exit code) and
`146-VERIFICATION.md` "Behavioral Spot-Checks" table (Behavior | Command |
Result | Status). Replicate:

- Every evidence block states: exact command, date, tested code SHA, verbatim
  output footer, exit code.
- ×20 proof: each iteration must show `tests 1 / pass 1 / fail 0 / skipped 0`
  for the named selector; keep all 40 outputs; any red fails the series
  (no rerun-into-pass).
- Capture hygiene (145 precedent): disposable traces in `/tmp/opencode/...`,
  cleaned after results recorded; never committed.
- Close-out footer format from 145: `tests 3368 · pass 3336 · fail 0 ·
  cancelled 0 · skipped 32 · todo 0` — D-07 syncs the recorded triple to the
  observed one (improve-only).

### Record annotation convention (D-05/D-07)

**Analog:** Phases 145/146 annotate-not-rewrite: original ledger text in
`.planning/PROJECT.md:~23` and `.planning/MILESTONES.md:~46` stays in place;
append a dated note of the form "discharged — gates verified green on HEAD
`<sha>`, lint+prettier exit 0, evidence in 147 phase artifact". Baseline
records at `.planning/ROADMAP.md:69` and `.planning/PROJECT.md:~25` are updated
in place (they are live state, not historical), retaining dated old context.

## Shared Patterns

### Bounded waits, never sleeps-as-logic
**Source:** `test/backup-scheduler.test.mjs:64–74,182–198`
**Apply to:** all trace loops and any new wait in either fix.
Wall-clock `Date.now() + deadline`, poll with `sleep(25–100)`, explicit
`throw` naming the last observed stage on expiry. The in-file comment at
182–186 documents why: iteration caps exhaust under full-suite load.

### Per-test server isolation (never share state)
**Source:** `test/helpers/server.mjs:48–103`; used by every test in both files
**Apply to:** all fixes. `startServer({})` → fresh mkdtemp dir, fresh child
process, fresh in-memory throttle Map; `stop()` in `finally`. Stabilization may
not introduce cross-test shared state.

### Assertion-strength preservation (anti-masking)
**Source:** D-02, REQUIREMENTS CI-01; guard bytes at `server.js:10097–10102`
**Apply to:** both fixes. Signup, login/cookie, all rung statuses/codes, the
5×403/6th-429 budgets, `rows.length === 1`, and the
`skipped_overlap`/`failed` never-silent contract stay unchanged in strength.

### Evidence-in-artifact
**Source:** `145-01-SUMMARY.md` Task 3 block; `146-VERIFICATION.md` spot-check table
**Apply to:** all evidence blocks (traces, ×20 runs, gates, close-out, CI links).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| none — every surface has a direct in-repo precedent | | | |

## Metadata

**Analog search scope:** `test/`, `server.js`, `package.json`, `.planning/phases/145-*`, `.planning/phases/146-*`
**Files scanned:** ~10
**Pattern extraction date:** 2026-12-05
