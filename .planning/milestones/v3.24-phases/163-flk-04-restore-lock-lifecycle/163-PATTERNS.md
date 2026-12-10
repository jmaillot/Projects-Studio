# Phase 163: FLK-04 Restore Lock Lifecycle - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 5
**Analogs found:** 5 / 5

All analogs verified git-TRACKED (`git ls-files` non-empty for every named path).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `server.js` — CAS trio region (~6940) | service (in-file module) | CRUD (single-row CAS) | self — `server.js:6940-6955` is the pattern to extend | exact (extend-in-place) |
| `server.js` — `sweepStaleRestoreRuns` (~4708) | service | batch (boot one-shot) | self — `server.js:4702-4718` | exact (extend-in-place) |
| `server.js` — route funnels (~12011/12052, 12142/12172, 12312/12354) | route/controller | request-response | self — `server.js:12310-12359` (overwrite funnel) | exact |
| `server.js` — internal restore-probe shim (~7203-7214) | route (test-only API) | request-response | self — `server.js:7203-7210` | exact |
| `export/restore.js` — unit release gates (~1879-1931, 2474-2486) | service (pipeline unit) | event-driven + transform | self — `export/restore.js:1903-1933`, `:2474-2486` | exact |
| `test/restore-overwrite.test.mjs` — new cells | test (node:test) | request-response + DB assert | self — `:867-886` (the :882 assert), `:1062-1075` (foreign-claim shape) | exact |
| Diagnostics harness extension (Phase 156 files, diagnosis-side) | utility (attribution) | batch/analysis | `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-lock.mjs` (251 lines, tracked) | exact (D-07 reuse as-is) |

Note: this phase EXTENDS existing files at known seams — the analog IS the target file. All excerpts below are verbatim from tracked source read this session.

## Pattern Assignments

### `server.js` — CAS trio (claim/release/probe)

**Analog:** `server.js:6940-6955` (verbatim — the pattern to preserve; only the predicate VALUE changes per D-01/D-02)

**Contract comment pattern** (lines 6930-6939 — keep, do not rewrite semantics):
```javascript
/* -------------- global restore lock (Phase 89, 89-02, D-89-31) --------------
   ... A single-row CAS on restore_lock: the WHERE clause IS the compare-and-set
   — atomic on BOTH engines, no per-engine advisory locks (D-89-31). The
   release is holder-checked; stale claims are released at boot
   (sweepStaleRestoreRuns). No DDL ever runs near the lock ... */
```

**Core CAS pattern** (lines 6940-6948):
```javascript
async function claimRestoreLock(userId) {
  const res = await db.run('update restore_lock set claimed_by = ?, claimed_at = ? where id = 1 and claimed_by is null', [userId, now()]);
  return res.changes === 1;
}

async function releaseRestoreLock(userId) {
  const res = await db.run('update restore_lock set claimed_by = null, claimed_at = null where id = 1 and claimed_by = ?', [userId]);
  return res.changes === 1;
}
```
→ Tokenize: rename param to `token`/`claimant`; D-02 keeps the release predicate shape (`claimed_by = ?`) but the value becomes the run-id-backed token. **Loud CAS loss (D-06)**: `releaseRestoreLock` must log when `res.changes === 0` — ride the existing `logWarn` idiom used at `server.js:12355`.

**Probe pattern** (lines 6950-6955 — race-free refusal gate, DO NOT change to claim-to-test):
```javascript
/* The lock-held probe both refusal sites (manual trigger + scheduler, D-89-1)
   read — a single row read, never a claim attempt (claiming to test would
   race). Unknown claimant → not held. */
async function restoreLockHeld() {
  return !!(await db.get('select claimed_by from restore_lock where id = 1 and claimed_by is not null'));
}
```

**Schema — no DDL** (`server.js:1029-1034` per RESEARCH): `claimed_by text` — the run-id token slots in without migration.

---

### `server.js` — boot sweep

**Analog:** `server.js:4702-4718` (verbatim)

```javascript
/* Boot-time restore sweeps (Phase 89, 89-02, D-89-31): a crash mid-restore
   leaves status='running' restore_runs rows AND a held restore_lock behind;
   boot marks the rows interrupted (stage 'failed', honest error text — the
   87 stale-sweep idiom) and releases the claim, BEFORE the first restore
   trigger or scheduler tick can observe either. Both writes are plain
   UPDATEs (no DDL — D-89-31: schema comes from boot runSchema only). */
async function sweepStaleRestoreRuns() {
  const marked =
    (
      await db.run(
        "update restore_runs set status = 'interrupted', stage = 'failed', error = 'interrupted at boot', finished_at = ? where status = 'running'",
        [now()],
      )
    )?.changes || 0;
  const released = (await db.run('update restore_lock set claimed_by = null, claimed_at = null where claimed_by is not null'))?.changes || 0;
  return { marked, released };
}
```
→ **D-05 correction:** line 4716's blanket release (`where claimed_by is not null`) is the anti-pattern. Replace with the dead-run-only token join (RESEARCH sketch): release only where the token does NOT join a live `restore_runs` row (`not exists (select 1 from restore_runs r where r.id = restore_lock.claimed_by and r.status = 'running')`). Preserve the `{ marked, released }` return shape and the comment discipline (plain UPDATEs, no DDL).

---

### `server.js` — route funnels (three claim sites)

**Analog:** `server.js:12310-12359` (overwrite route; identical shape at import_new 12011-12052 and DR 12142-12172)

**Refusal gate pattern** (lines 12310-12320 — keep verbatim, extend 409 payload per D-03):
```javascript
const active = getRunState();
const exportActive = !!active && ['collecting', 'archiving', 'verifying', 'uploading'].includes(active.stage);
if (exportActive || (await restoreLockHeld())) {
  await auditBackupTask(user, 'restore_refused:restoreInProgress');
  return fail(res, 409, 'backupRestoreInProgress', 'A restore is in progress');
}
const claimed = await claimRestoreLock(user.id);
if (!claimed) {
  await auditBackupTask(user, 'restore_refused:restoreInProgress');
  return fail(res, 409, 'backupRestoreInProgress', 'A restore is in progress');
}
```
→ D-03: both 409 sites add claim identity read from the same single-row read (the shim's `lockRow` query at `server.js:7210` — `select id, claimed_by, claimed_at from restore_lock where id = 1`). Identity is display/evidence-only; the gate itself is untouched.

**Claim-before-token ordering (Pitfall 1)** (lines 12316-12330):
```javascript
const claimed = await claimRestoreLock(user.id);   // ← claim FIRST (line 12316)
...
const restoreRunId = uid();                        // ← id generated AFTER (line 12321)
await emitRestoreRunEvent({ kind: 'start', runId: restoreRunId, ... });
```
→ **Reorder:** generate the token (`uid()`) BEFORE the claim; `claimRestoreLock(token)`; emit start with the same id. Keeps D-01 exact ("backed by the attempt's restore_runs.id").

**releaseLock closure** (line 12354):
```javascript
releaseLock: () => releaseRestoreLock(user.id),
```
→ becomes `releaseLock: () => releaseRestoreLock(token)` at all three sites (12354, 12052, 12172). The fire-and-forget `.catch(err => logWarn(...))` idiom on line 12355 is the loud-logging pattern to copy for D-06.

**Guard chain rule (SC2/security):** sameOrigin → requireUser → capability gates stay byte-identical; do not reorder anything above line 12310.

---

### `server.js` — internal restore-probe shim

**Analog:** `server.js:7203-7214` (verbatim; test-only, RESTORE_TEST_TOKEN-gated)

```javascript
if (body?.action === 'claim') return json(res, 200, { claimed: await claimRestoreLock(String(body.userId ?? '')) });
if (body?.action === 'release') return json(res, 200, { released: await releaseRestoreLock(String(body.userId ?? '')) });
if (body?.action === 'lockRow') return json(res, 200, { lock: await db.get('select id, claimed_by, claimed_at from restore_lock where id = 1') });
```
→ **Pitfall 2:** the shim must ride the token seam (`body.token` or a run-id param) — leaving it userId-keyed creates a second release path that can free a token claim. The `lockRow` action already returns exactly the identity fields D-03 needs.

---

### `export/restore.js` — unit release gates (D-04 correction site)

**Analog:** `export/restore.js:1903-1933` (verbatim) and `:2474-2486`

**Unit header + release funnel** (lines 1913-1933):
```javascript
/* D-89-32: the route ALWAYS claims the restore_lock before firing this
   unit — the unit owns releasing it on EVERY exit (the finally
   discipline via the failWith funnel + the success path). */
const releaseLock = typeof opts.releaseLock === 'function' ? opts.releaseLock : null;
const release = async () => {
  if (releaseLock) {
    try {
      await releaseLock();
    } catch {
      /* best-effort */
    }
  }
};

const failWith = async err => {
  const code = typeof err?.code === 'string' ? err.code : null;
  const persisted = code ? `${code}: ${err.message}` : err.message;
  await emitRestoreEvent({ kind: 'fail', runId, error: persisted, finishedAt: Date.now() });
  await release();
  return { ok: false, runId, code: code ?? 'restoreFailed', error: persisted };
};
```
→ **D-06 anti-pattern at lines 1921-1923:** `catch { /* best-effort */ }` swallows CAS loss — replace with loud logging (`logRestoreWarn` idiom, see line 2482) and honor the boolean from `releaseRestoreLock` (`changes === 0` → log + surface where in-request).
→ **D-04:** success path currently sequences `emitRestoreEvent({kind:'finish'})` (lines 1879-1889) THEN releases; the correction joins release to one exit gate covering success/fail/throw so no reader observes a terminal run row while the token is still held (the exact `:882` "late" shape).

**Throw-path pattern** (lines 2474-2486 — copy the belt-and-braces + honest-error-text discipline):
```javascript
} catch (err) {
  try {
    if (swappedDests.length > 0) await repairFromSnapshot(path.join(backupsRoot(), snapshot.filename), snapshot.sha256, swappedDests);
  } catch (repairErr) {
    logRestoreWarn(`overwrite ${runId}: snapshot repair after unexpected failure ALSO failed: ${repairErr?.message ?? repairErr}`);
  }
  cleanup();
  return failWith(err);
}
```

---

### `test/restore-overwrite.test.mjs` — new test cells

**Analog A:** the flake assert itself, lines 867-886 (`:882` is line 882 — assert stays byte-equivalent in strength per SC4, NO poll-before-assert):
```javascript
assert.match(res.data.runId, UUID_RE, 'the run id leaves before the pipeline (D-89-2)');
const done = await pollRoute(w.ro, db => db.get("select * from restore_runs where id = ? and status = 'done'", res.data.runId) ?? null);
...
assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released');
```

**Analog B:** foreign-claim test shape, lines 1062-1075 — the template for the new same-user cross-release cell (SC2):
```javascript
/* The D-04 plant: a restore claimed by ANOTHER operator. */
ro.run('update restore_lock set claimed_by = ?, claimed_at = ? where id = 1', ...['someone-else', Date.now()]);
const refused = await op.post('/api/backup/restore/overwrite', { ... });
assert.equal(refused.status, 409, ...);
assert.equal(refused.data.code, 'backupRestoreInProgress', ...);
...
assert.equal(ro.get('select claimed_by from restore_lock where id = 1').claimed_by, 'someone-else', 'the foreign claim is untouched');
```
→ New cells follow this pattern: direct `ro.run` plant of the claim, HTTP trigger, exact-keyed 409 assert, direct `ro.get` lock-row assert. For same-user cross-release: claim attempt 1, complete it (or plant), then attempt 2 by the SAME user — assert attempt 2's release cannot free attempt 1's token claim.

---

### Diagnostics harness extension (D-07 — reuse as-is)

**Analog:** `.planning/milestones/v3.23-phases/156-restore-lock-outbox-chase-two-independent-proofs/diagnostics/capture-lock.mjs` (251 lines, git-TRACKED, verified)

**Frozen classification vocabulary** (lines 1-19 of the file header — keep terms aligned with SC1 discrimination):
```
clean-release — release CAS committed by its own holder before the actual :882 read
late          — same generation still held AT the actual :882 read, then cleared by its own committed CAS
leak          — same generation still held through observed in-process completion
distinct      — mismatched identity or a different claim at the read
visibility-indeterminate — stale view AFTER a committed release
```
**Redaction guard pattern** (lines 50-65 — `assertRedacted` with FORBIDDEN regex list, thrown on every persisted row). Token-identity fields (run id/token, claim CAS result, committed release — D-09) are added to the capture schema; they are run-id format (`[A-Za-z0-9_-]`), non-sensitive, pass redaction.
**Companion files:** `driver.mjs`, `reader-preload.mjs` in the same directory — both tracked, both reused per D-07. The new harness code lives diagnosis-side (phase diagnostics dir), never in product bytes.

## Shared Patterns

### Single-row CAS — the WHERE clause IS the compare-and-set
**Source:** `server.js:6940-6948`
**Apply to:** every claim/release/sweep edit. No mutex, no advisory lock, no second table (D-89-31; "no DDL near the lock"). Only identity VALUES change; exclusion mechanics untouched (SC2).

### Loud failure logging idiom
**Source:** `server.js:12355` (`logWarn`), `export/restore.js:2482` (`logRestoreWarn` with honest error text)
**Apply to:** CAS-loss surfacing (D-06), sweep release counts, release-gate failures. Never silent `catch {}` on release paths.

### Probe-based refusal (never claim-to-test)
**Source:** `server.js:6950-6955`
**Apply to:** both D-89-1 409 sites — identity payload is read from the same single-row read; gate behavior unchanged.

### Test shape: plant-via-ro.run → trigger → keyed assert → lock-row assert
**Source:** `test/restore-overwrite.test.mjs:1062-1075`
**Apply to:** all new SC2/SC4 test cells (same-user cross-release, 409 identity payload, dead-run sweep, loud CAS loss).

### Classification vocabulary alignment
**Source:** `capture-lock.mjs` header (lines 1-19)
**Apply to:** harness schema extension and any evidence notes — keep late/leak/distinct/visibility-indeterminate terms identical to 156 so SC1 evidence reads against both contracts.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none) | — | — | Every target file extends an existing tracked seam; the 156 harness supplies the diagnosis-side analog |

## Metadata

**Analog search scope:** `server.js` (targeted reads: 6930-6964, 4700-4724, 7200-7214, 12310-12359), `export/restore.js` (1865-1934, 2465-2494), `test/restore-overwrite.test.mjs` (865-894, 1055-1079), 156 diagnostics dir
**Files scanned:** 8 (5 primary + 3 harness companions)
**Tracked-source gate:** verified via `git ls-files` — all analog paths tracked
**Pattern extraction date:** 2026-12-07
