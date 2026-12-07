# Phase 156: Restore Lock & Outbox Chase (two independent proofs) — Pattern Map

**Mapped:** 2026-12-06 · **Files/artifact families classified:** 17 · **Tracked analogs:** 17/17 (13 direct, 4 partial)

## File Classification

Paths below are relative to the Phase 156 directory unless marked repo-root. **155** means `.planning/phases/155-port-ownership-chase-groups-config-api-eaddrinuse/`; **154 evidence** means `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/`. Only `156-HISTORICAL.md` and the diagnostic directory are explicitly named new paths in the decisions; other Phase 156 filenames below follow precedent and can be finalized by the planner. Entries marked conditional do not authorize edits or execution.

| New / modified file | Role | Data flow | Closest tracked analog | Match |
|---|---|---|---|---|
| `diagnostics/driver.mjs` (new) | CLI utility | argv → fresh test subprocess → evidence; audit: evidence → verdict | 155 `diagnostics/driver.mjs` | Direct |
| `diagnostics/capture-lock.mjs` (new) | capture utility | read-only snapshots + lifecycle events → lock timeline/classifier | 155 `diagnostics/capture.mjs`; `test/restore-overwrite.test.mjs:740–748,870–882` | Partial |
| `diagnostics/capture-outbox.mjs` (new) | capture utility | snapshots + gate/enqueue/pass events → outbox timeline/classifier | 155 `diagnostics/capture.mjs`; `server.js:3953–4059,4321–4391` | Partial |
| `diagnostics/reader-preload.mjs` (conditional) | diagnostic hook | original worker read/return/throw → private events | 155 `diagnostics/capture.mjs:513–527,586–588` | Partial |
| `diagnostics/capture.patch` (conditional) | diagnostic patch | attested disposable server overlay → private server markers | 155 `diagnostics/capture.patch:1–20,140–173` | Partial |
| `156-HISTORICAL.md` (new) | provenance document | archives → two independently indeterminate histories | 155 `155-HISTORICAL.md:8–34,46–61` | Direct |
| `evidence/calibration.jsonl` (new) | evidence store | real joins + labelled controls → joint calibration audit | 155 `evidence/calibration.jsonl`; `diagnostics/driver.mjs:554–597,960–978` | Direct |
| `evidence/attempts.jsonl` + optional immutable attempt files (new) | evidence store | diagnosis intent → raw outcome → interpreted outcome; shared loaded invocation, separately attributed rows | 155 `evidence/attempts.jsonl`, `evidence/diagnosis-diag-c1-iso-01.jsonl`; `diagnostics/driver.mjs:655–683,1040–1084` | Direct |
| `156-ROUTE.md` (new, suggested) | routing document | boundary ledgers + history → independently auditable routes/checkpoint decisions | 155 `155-ROUTE.md:8–34,50–66,109–158` | Direct |
| `evidence/contrast.jsonl` (conditional) | evidence store | fail-first and comparable green → matched contrast audit | 155 `diagnostics/driver.mjs:1176–1226` (reader contract) | Direct |
| `evidence/proof.jsonl` + immutable proof slot files (conditional) | evidence store | reserved boundary batch → first outcomes/no-run records → audit | 155 `diagnostics/driver.mjs:1231–1391` (writer/auditor, not completed proof evidence) | Direct |
| `evidence/156-QUALIFICATION.md` (conditional) | gate report | integrated tested SHA + unfiltered eight-suite result → closure | 155 `diagnostics/driver.mjs:1375–1383` (contract); Phase 153 `153-EVIDENCE.md:36–58` (format, not its full-suite procedure) | Direct |
| `156-*-SUMMARY.md` (new as appropriate) | handoff document | disposition, trace custody, batch IDs, semantic delta → Phase 159 | 155 `155-02-SUMMARY.md:11–24,88–125` | Direct |
| Repo-root 154 evidence `FLK-04.md` (append-only when recording disposition) | evidence record | independent lock evidence → durable append | Existing record `:33–48`; 155 `diagnostics/driver.mjs:1396–1407` (prefix audit) | Direct |
| Repo-root 154 evidence `FLK-05.md` (append-only when recording disposition) | evidence record | independent outbox evidence → durable append | Existing record `:33–48`; same 155 prefix audit | Direct |
| Repo-root 154 evidence `FLK-03.md` (append-only iff exact spillover observed) | evidence record | loaded observation → signature note only | Existing record `:38–46`; same 155 prefix audit | Direct |
| Repo-root `server.js` (conditional; only shipped source edit) | route / service | authenticated overwrite request → background lifecycle → guarded DB state/effects | In-place restore lock and outcome writer; same-file POL-02 post-commit notification pattern | Direct |

**Read-only inputs, not edit lanes:** `test/restore-overwrite.test.mjs` (entire file, D-15), `test/helpers/server.mjs`, `export/restore.js`, `db-adapter.mjs`, Phase 155 diagnostics/evidence, canonical `.planning/milestones/v3.23-phases/154-evidence-intake-proof-protocol/evidence/PROTOCOL.md`, and historical archives. The eight D-16 consumer files (including the red file) are requalification inputs, not new tests. No package, schema, helper, or runner-default changes.

## Pattern Assignments

### `diagnostics/driver.mjs` — Phase 155 CLI, not a live import

**Imports/launcher:** 155 `diagnostics/driver.mjs:28–33,47–51,193–225` uses Node built-ins (`node:child_process`, `node:crypto`, `node:fs`, `node:os`, `node:path`, `node:url`) and direct argv. The 155 `CASE_NAME` is not reusable; parameterize it from exact case declarations at `test/restore-overwrite.test.mjs:867,960`.

```js
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// …
const NAME_PATTERN = `^${CASE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
```

`parseNamedTap` (`:158–186`) verifies an exact executed TAP case and rejects skip/zero-tests/nonzero exit/signal. Use that contract, not 155's hard-coded `ok 1` assumption for loaded runs; a suite footer cannot identify which boundary failed. Match the historical assertion and fixture, not simply a failing test with the same name. Controls `:911–949` cover genuine pass, skip, no-match, failing case, exit/signal, traversal, disallowed row kinds, and reused PID.

**Dispatch/error handling:** `:1438–1468` maps verbs to handlers and passes `handler(process.argv.slice(3))` as **one array**. Usage exits 2, audit/runtime failures exit nonzero, and successful audit sentinels are only emitted after checks. `155-02-SUMMARY.md:91–99` records why spreading argv and requiring trace links only on interpreted rows both broke first use. The reference CLI dispatches at module top level; copy patterns, never import it. Freeze the Phase 156 verb/arg/sentinel matrix before Wave 2 (calibrate + controls/audit; diagnose + boundary route audit; contrast; batch reservation/proof + audit; qualify + closure audit). An audit never launches cases; `ROUTE_BLOCKED` is scoped to that boundary.

### `diagnostics/capture-lock.mjs` and `diagnostics/capture-outbox.mjs` — independent detectors, shared event envelope

**Capture and classifier analog:** 155 `diagnostics/capture.mjs:89–98,127–165,307–329,365–400`. Reuse process birth identity, per-process time/sequence and allowlisted emission, not the port/socket algorithm. 155 `diagnostics/driver.mjs:343–369` brackets an independent sample and records latency and sampling errors.

```js
// 155 capture.mjs:134–139, excerpt of record fields
pid: process.pid,
ppid: process.ppid,
seq: ++seq,
wall: new Date().toISOString(),
wallMs: Date.now(),
monoNs: process.hrtime.bigint().toString(),
```

**Lock module:** source joins `server.js:12261–12275,12299–12303,6885–6893` and original reader `test/restore-overwrite.test.mjs:870–882`. The response return ID joins the `restore_runs` row, not the input backup ID. `created_by` joins the actor in `restore_lock.claimed_by`; use `claimed_at` and fixture/process identity to disambiguate generations. The immutable reader cut is the successful exact-run poll followed by this assertion (with workspace replacement checks in between):

```js
assert.equal(w.ro.get('select claimed_by from restore_lock where id = 1').claimed_by, null, 'the lock released');
```

Attribute *late* only when the same generation is later cleared by its own committed CAS; attribute *leak* only after documented in-process completion/settle with the generation still held and absent/failed/zero-change release explained. Different actor/generation/fixture is distinct; a stale reader after proved release is a visibility question. Fixture teardown and boot-time stale sweep are not release proof.

**Outbox module:** `test/restore-overwrite.test.mjs:999–1010` is the reader cut; `server.js:4351–4391` supplies the producer and `:3953–4059` supplies the consumer.

```js
await pollRoute(ro, db => db.get("select id from restore_runs where id = ? and status = 'done'", res.data.runId) ?? null);
const claims = ro.all('select * from email_outbox where dedup_key like ? order by recipient', `restore-alert:${res.data.runId}:%`);
```

Track effective `MAILER.enabled` at producer decision, trigger eligibility, expected distinct recipients, matching insert/commit/rollback, and the actual reader result. Capture pass request vs real start and finish, selected row IDs and any CAS/status/purge effect on the exact rows. The test query has **no status predicate**, so SMTP failure, attempt increment or an overlapping pass is not evidence for zero rows. Consumer attribution requires exact committed rows subsequently disappearing/changing match identity before the read; disabled, lag, failed enqueue and wrong identity are distinct. Compare output to the unchanged recipient/kind/ctx assertions, not delivery success.

### Optional `diagnostics/reader-preload.mjs` and `diagnostics/capture.patch` — fallback only on a recorded passive gap

Phase 155's wrapper preserves the original return and refuses to let marker failure affect the run (`diagnostics/capture.mjs:513–527`, excerpt):

```js
const origEmit = cp.ChildProcess.prototype.emit;
cp.ChildProcess.prototype.emit = function (eventName, ...args) {
  const result = origEmit.apply(this, arguments);
  // ... observation stays in its own try/catch ...
  return result;
};
```

For 156, the pattern is a narrow, opt-in observer around selected original reads, not a replacement fixture/poller. Preserve receiver/args/return/throw; allowlist results only, no sleeps/writes/checkpoints. The 155 overlay header (`diagnostics/capture.patch:1–20`) and server marker block (`:155–174`) map to a separately hashed **disposable-checkout server-only** patch if passive evidence cannot reveal gate/CAS/pass markers. Never edit the original red file or helper, even in this fallback. Disable overlay/preload for ×20 and scoped gate; quantify observer overhead and drops and require coverage on both real cases before diagnosis. A sidecar snapshot is not the assertion read; TAP finishes after fixture cleanup and does not timestamp the poll hit. There is no demonstrated in-tree analog for capturing these specific reader/producer markers; follow the Wave 1 calibration requirement, not an assumption that interception works.

### `server.js` — only after a boundary earns a fix route

**Route guard analog is the route itself** (`:12154–12161,12241–12275`): `sameOrigin → requireUser → rate limit → CAP.BACKUP_MANAGE`, project membership/Super Admin bypass where applicable, export/restore mutual exclusion, claim CAS, start row, early `{runId}`. Keep archive/source config plumbing and response timing; do not introduce a public trace seam or a force-unlock path.

```js
if (!sameOrigin(req)) return fail(res, 403, 'crossOriginRejected', 'Cross-origin request rejected');
const user = await requireUser(req, res);
if (!user) return;
if (tooMany(`restoreoverwrite|${user.id}`, 5, 15 * 60 * 1000)) return fail(res, 429, 'tooManyAttempts', 'Too many attempts. Try again later.');
if (!(await hasInstanceRole(user.id, CAP.BACKUP_MANAGE))) {
  await auditBackupTask(user, 'restore_refused:overwriteRoleRequired');
  return fail(res, 403, 'backupManageRequired', 'Only a Backup Operator can trigger an overwrite restore');
}
```

**FLK-04 — holder CAS and complete-unit pattern** (`server.js:6885–6893`; engine caller `export/restore.js:2460–2463`):

```js
async function releaseRestoreLock(userId) {
  const res = await db.run('update restore_lock set claimed_by = null, claimed_at = null where id = 1 and claimed_by = ?', [userId]);
  return res.changes === 1;
}
```

The engine awaits `emitRestoreEvent({ kind: 'finish', ... })`, then calls `cleanup()`, then awaits `release()`. If evidence warrants server-side terminal deferral, do not wait for unit settlement *inside* the callback the unit awaits. Do not move release ahead of cleanup or issue a second blind release at settlement: the same actor can re-claim, and baseline CAS matches only actor. Check project overwrite, failed terminal events and import/DR non-interference if touching shared writer behavior.

**FLK-05 — existing terminal CAS and post-commit semantics** (`server.js:4321–4331,4351–4390`). Retain `where id = ? and status = ?` with `'running'`; only a real transition calls the outcome hook. Preserve disabled behavior, DR skip, recipient union, dedup key/ctx semantics, and failure behavior. The closest producer precedent is same-file POL-02 reminder enqueue (`:3284–3303`): gated claim inside transaction, deferred delivery kick after transaction. Current restore delivery kick (`:4390`):

```js
runEmailDeliveryPass().catch(err => logWarn(`restore alert post-commit pass: ${err.message}`));
```

If evidence warrants transaction changes, use `db.tx`'s scoped `tx.run/get/all`, not global `db.run` inside its callback (checked-out Postgres client in `db-adapter.mjs:667–685,717–720`). Do not cargo-cult the reminder catch: explicitly resolve the outcome if claim insertion fails, so neither partial visibility nor a permanently `running` applied restore is an accidental contract. Preserve best-effort restore history (`server.js:4278–4285`), serialized passes (`:4017–4025`) and no awaited SMTP on the response path. Neither static hazard proves its historical cause.

### Evidence artifacts, route, and handoff

- **`evidence/calibration.jsonl`, `evidence/attempts.jsonl`, immutable attempt artifacts:** 155 `diagnostics/driver.mjs:131–134,605–628,655–683` uses ``fs.appendFileSync(file, `${JSON.stringify(row)}\n`)``, allowlists row kinds and appends intent before spawn, then raw metadata before interpretation. Carry boundary + attempt ID, executable and diagnostic digests, fixture/selector/load/stage, exit and trace link. Audit joins trace custody from paired rows (`:1101–1119`); do not rewrite old rows. Record one shared loaded launch with distinct boundary findings; unknown/censored/not-run and matched red are separate outcomes. Freeze cap and earlier-of stop per boundary before invoking; count launches and per-boundary attempts. Calibration/control data never enters diagnosis/proof slots.
- **`156-HISTORICAL.md`:** use 155 `155-HISTORICAL.md:8–34,46–61`: role/coordinate/notes and field/value/source tables; use literal `not recorded in cited archive` and no raw logs copied into git. Separate Phase 150 FLK-04 full-suite red from Phase 151 FLK-05 full-suite **and** isolated reds. Both historical SHAs unknown; isolated historical selector unknown. Keep milestone anchor and Phase 153 comparison SHA separate from historical coordinates; exclude D-89 and the DR release case label as provenance.
- **`156-ROUTE.md`:** adapt 155 `155-ROUTE.md:50–66,109–158` with two auditable boundary sections: exclusions, coverage/leakage/unknown counts, provenance, matched mechanism/contrast recipe or immediate owner checkpoint, decision, reopening trigger. If both need review, ask once and record decisions separately. A signed assertion of missing evidence is not evidence; audited `provide-historical-trace` is a validation path, not closure.
- **`evidence/contrast.jsonl`:** 155 `diagnostics/driver.mjs:1203–1218` compares argv, fixture class, stage, both SHAs, assertion diff, outcomes and load match. Require respective historical assertion/evidence-backed mechanism; never use a synthetic calibration control as fail-first. For each fix, use its own attested correction-only candidate before composition.
- **`evidence/proof.jsonl` and slots:** 155 `diagnostics/driver.mjs:1269–1293,1314–1327,1359–1373` reserves slot names, calls `runAttempt` with `traced: false`, emits `proof-slot-not-run` after a failed slot, and checks counts/uniqueness/SHA. Bind proof to boundary + batch + candidate SHA + reviewed assertion diff. Do **not** transplant 155's single completed-batch assumption across boundaries; no borrowed slots, no retries or replacements, no fix credit for exceptions/keep-open.
- **`evidence/156-QUALIFICATION.md`:** record the integrated SHA (distinct from either correction-only proof SHA), exact unfiltered command, suites, skips and named outcomes, exit/log digest and environment. Format precedent: `.planning/milestones/v3.22-phases/153-close-out-gate-release-publication/153-EVIDENCE.md:36–58`, not its full-suite command. Use eight suites from **D-16** (D-08's D-13 cross-reference does not name suites): restore-overwrite, restore-instance, restore-routes, email-outbox, backup-scheduler, pg-matrix, backup-ftp-restore-gates, backup-smb-restore-gates. Use a live disposable Postgres for the matrix; default skip is not matrix coverage. Gate shipped fixes only, with no hidden exclusion/rerun if the open boundary fails. No fix means no combined qualification credit; Phase 159 owns the ordinary full gate.
- **`156-*-SUMMARY.md`:** 155 `155-02-SUMMARY.md:11–24,88–125` maps `provides`, `affects`, evidence links and deliberate blocked status. Add per-boundary disposition, semantic change even if signature-compatible, trace paths/digests, batch IDs and integrated gate SHA/result for Phase 159.
- **154 evidence `FLK-04.md`, `FLK-05.md`, conditional `FLK-03.md`:** preserve intake bytes. 155 `diagnostics/driver.mjs:1399–1407` compares `sha256(flkBuf.subarray(0, FLK03_PRE_CHASE_BYTES))` to the frozen intake digest; use separate byte count/digest for each record. Append boundary result, protocol citation, evidence coordinates and disposition; one supported cause class before closure. For a matching `:35055` spillover, append the observation only; no Phase 155 discriminator, reclassification, or Phase 156 budget spend on FLK-03. Keep `PROTOCOL.md` unchanged.

## Shared Patterns

- **Identity and time:** attempt + worker/server PID and birth identity + canonical DB path/device/inode + exact case + returned run ID/actor/key. Sample read-only in a separate short-lived observation context without holding a transaction; reuse existing fixture shape, not its writable setup reader for the sidecar. Bound observations with last-absent/first-present and call/return intervals; overlapping intervals remain unknown. Logical timestamps and SQL return/changes are not independent commit witnesses.
- **Noninterference and custody:** use owned test fixtures and private scratch; only redacted allowlisted rows go into durable evidence. Do not persist DSNs, credentials, headers, raw rows/ctx or full logs. Capture only for authorized runs; missing trace tails, observer errors and process deaths must be counted, not papered over by teardown. Preserve original failure outcomes, executable byte equivalence, and reviewed red-file/helper diffs. Keep SQLite diagnosis separate from cross-engine qualification.
- **One writer, independent proof:** sequence conditional `server.js` corrections; a lock publication change can hide an outbox gap and vice versa. Require independently attested evidence on each correction-only tree, then qualify the integrated shipped set. If independent contrasts cannot be established, escalate rather than claiming two proofs from one result.

## No Exact Analog Found

No tracked capture directly observes SQLite committed row visibility *and* actual assertion reads, nor the restore mailer decision/pass start/finish pairing. Phase 155 supplies the envelope, identity/uncertainty model, private overlay hygiene and CLI/audits; Phase 156 must validate the boundary-specific probes/classifiers in its own calibration. Phase 155's unspent Wave 3 supplies contracts, not successful proof artifacts.

## Metadata

**Analog search scope:** tracked Phase 155 diagnostics/evidence/docs, Phase 154 canonical evidence, Phase 153 gate report, and restore/outbox runtime, SQLite fixture/helper and DB facade. **Extraction date:** 2026-12-06. Static mapping only; no chase, fixture, test or proof runs performed.
