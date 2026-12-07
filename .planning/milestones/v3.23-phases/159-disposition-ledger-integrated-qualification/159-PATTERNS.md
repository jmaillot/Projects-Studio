# Phase 159: Disposition Ledger & Integrated Qualification — Gap-Closure Pattern Map

**Mapped:** 2026-12-07 · **Files classified:** 12 execution targets · **Analogs found:** 12/12 (10 same-role/data-flow, 2 partial)

The original ledger and receipts already exist. `159-VERIFICATION.md:16–31,132–134` scopes the replan to hygiene, a fresh unchanged gate, and honest tracking. The old ordinary suite was green but lint and format were red; the owner's `flag-items` receipt holds milestone close. Do not reopen the eight dispositions or treat Phase 158's D89-01 SC1 as repairable in this replan.

## File Classification

Paths prefixed `155/`–`159/` below are relative to the corresponding phase directory under `.planning/phases/`; the full slugs are `155-port-ownership-chase-groups-config-api-eaddrinuse`, `156-restore-lock-outbox-chase-two-independent-proofs`, `157-upload-413-chase-isolation-verdict`, `158-d-89-wal-dispositions`, and `159-disposition-ledger-integrated-qualification`. `153-EVIDENCE.md` is tracked under `.planning/milestones/v3.22-phases/153-close-out-gate-release-publication/`.

| File to modify | Role | Data flow | Closest tracked analog | Match |
|---|---|---|---|---|
| `155/diagnostics/capture.mjs` | observer utility | event-driven → redacted file I/O | `156/diagnostics/reader-preload.mjs` | exact |
| `155/diagnostics/driver.mjs` | diagnostic CLI utility | subprocess → batch classification → JSONL | `156/diagnostics/driver.mjs` | exact |
| `156/diagnostics/capture-lock.mjs` | evidence transform utility | captured rows → correlated observations | `156/diagnostics/capture-outbox.mjs` | exact |
| `156/diagnostics/capture-outbox.mjs` | evidence transform utility | captured rows → correlated observations | `156/diagnostics/capture-lock.mjs` | exact |
| `156/diagnostics/driver.mjs` | diagnostic CLI utility | subprocess/sidecar → proof and audit artifacts | `155/diagnostics/driver.mjs` | exact |
| `156/diagnostics/reader-preload.mjs` | opt-in observer utility | event-driven → buffered file I/O | `155/diagnostics/capture.mjs` | exact |
| `157/diagnostics/driver.mjs` | diagnostic CLI utility | subprocess/marks → bounded verdict + JSONL | `158/diagnostics/driver.mjs` | exact |
| `158/diagnostics/driver.mjs` | diagnostic CLI utility | lane-specific subprocess/receipts → JSONL and read-only audit | `157/diagnostics/driver.mjs` | exact |
| `server.js` | restore/outbox service | terminal event → transactional CRUD → post-commit delivery | `server.js:4038–4052` (outbox drain) | partial: same service/error flow, not a transaction template |
| `.planning/REQUIREMENTS.md` | requirements registry | evidence verdict → checkbox + traceability row | Same file, lines 12–14 and 47–49; QLG-02 in commit `2a755699^` | exact |
| `.planning/ROADMAP.md` | phase progress registry | plan/verification results → phase status | Same file, lines 113–127 | exact |
| `159/159-LEDGER.md` | evidence/decision store | gate logs + sealed links → SHA-bound verdict → owner receipt | Archived `153-EVIDENCE.md` and the existing 159 ledger | partial: Phase 153 used a different historical budget |

**New durable execution artifacts:** none required by CONTEXT/RESEARCH. The planner/executor may create normal gap `PLAN.md` / `SUMMARY.md` metadata using `159-02-PLAN.md:1–31` (dependencies, files, requirements and explicit must-haves) and `159-02-SUMMARY.md:40–52` (receipt-only discipline, `requirements-completed: []` when unsupported, process `status: complete` independent of gate outcome). `.planning/STATE.md:100–103` is existing orchestration bookkeeping: if refreshed, add the new result without replacing the historical SHA/hold; not a repair surface. Raw evidence goes to fresh private out-of-tree paths, with safe excerpts/hashes in the ledger. D-11 is link-only here: `159-01-SUMMARY.md:52` confirms the existing 149/150/151 `deferred-items.md` links; no new routes or writes to those files. Phase 154–158 sealed evidence, manifests, raw files, overlays, route records and digests are not edit targets. Diagnostic source is the narrow exception for lint repair.

## Pattern Assignments

### Diagnostic census and shared Node ESM pattern

A read-only targeted ESLint JSON probe reproduced all **624** diagnostic errors: **600** `no-undef`, **19** `no-unused-vars`, **5** `no-useless-assignment`. Together with the single server finding this accounts for the recorded 625. Below, counts are `no-undef / no-unused-vars / no-useless-assignment`.

`eslint.config.js:16–32` already applies Node globals to `scripts/**/*.mjs` and `test/**/*.mjs`, but not the phase-local paths; its first ignore entry is for `dist/` and `playwright-report/`, not `.planning`. Prettier has a different scope (`.prettierignore:4–5` excludes `.planning`). The closest working Node harness import/opt-in pattern is `test/wal-visibility-trace.test.mjs:72–88`:

```js
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// ...
const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
```

The harness gets its globals from config. For the explicitly scoped **source-only** repair, use explicit `node:` bindings for only the free identifiers reported in each module (process, console, timers, Buffer, URL, performance as applicable), following the existing ESM import convention. Do not change lint config, add ignores/disables, move the drivers, or import one driver into another. Child script strings are separate execution contexts: leave their text/hash, environment guards and globals alone. Keep all existing diagnostics opt-in and preserve CLI behavior, order of side effects, timer handles, exit statuses, validation and output schemas.

### `155/diagnostics/capture.mjs` — 33 / 3 / 0

Analog: `156/diagnostics/reader-preload.mjs:23–34`, opt-in gate and fail-absent observer setup:

```js
if (TRACE && OUT && BOUNDARY) {
  try {
    setup();
  } catch {
    /* a broken observer must never break the observed attempt */
  }
}
```

Target `capture.mjs:127–145` returns `null` unless `process.env[TRACE_ENV] === '1'` and an output directory is supplied; fields like `pid`, `seq` and `monoNs` feed a strict allowlist. Bind `process` and `performance`; review unused `bootCounter`, `trackedChildren` and trailing `opts` (52, 55, 539) without changing the event guard, allowed fields, instrumentation ordering or trace output.

### `155/diagnostics/driver.mjs` — 124 / 2 / 1

Analog: `156/diagnostics/driver.mjs:144–156`, separate append mechanism from kind validation:

```js
function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}
// appendLedgerRow checks CALIBRATION_KINDS before calling appendRow.
```

Target free bindings: process, timers, Buffer, console. `driver.mjs:750–755` binds `c1Ok` to an `assert(...) && …` expression. Drop only the unused binding, not the expression: `assert` records results and `&&` determines which are evaluated. At 721/768 inspect unused `label` and dead `siblingPort` initializer; retain subprocess lifetime, cleanup and actual port parsing/validation.

### `156/diagnostics/capture-lock.mjs` — 0 / 1 / 0

Analog: `156/diagnostics/capture-outbox.mjs:33–45`: each join keeps independent `problems`, `unknown`, `rightCensored` and `observed` collections and selects known event signatures from writer/reader streams:

```js
const pick = (rows, sig) => rows.filter(r => r.sig === sig);
const done = pick(writer, 'restore-run-terminal').find(r => r.params?.outcome === 'done') ?? null;
```

At `capture-lock.mjs:75–83` the unused `failed` lookup is the sole finding; keep the `done`, release and `doneRead` joins, classifications and exported interface intact.

### `156/diagnostics/capture-outbox.mjs` — 0 / 1 / 0

Analog: `156/diagnostics/capture-lock.mjs:85–89`, keep normalization local to the transform rather than developing a new helper:

```js
const lockSeries = samples
  .filter(s => s.lock !== undefined)
  .map(s => ({ wall: s.wall, claimedBy: s.lock ? s.lock.claimedBy : null, claimedAt: s.lock ? s.lock.claimedAt : null }));
```

Remove the unused `parseDedupShape` import at 26 (the sibling exports it; do not remove the sibling export). Preserve `matchRun`, `CASE_OUTBOX` (the exact named-case string), correlated events and redaction.

### `156/diagnostics/driver.mjs` — 259 / 3 / 3

Analog: `155/diagnostics/driver.mjs:97–104`, preserve launch infrastructure and distinguish execution failures from a child exit:

```js
execFile(cmd, args, { cwd: REPO_ROOT, timeout: 15_000, ...opts }, (err, stdout, stderr) => {
  if (err && err.code === undefined) return reject(err);
  resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
});
```

Do not copy the timeout. Bind process, timers, Buffer, console. At `311–316` remove the dead initial `[]`, retaining the catch fallback; at `339–346` preserve `samplingErrors += 1; continue` while removing the initial `null`; at `1992–2001` make `detail` a `const` at its actual calculation. Inspect the unused scratch template (`105`) and unused live digests (`1409–1410`) without removing `gitAnchorDiff()` or the real fixture/test/helper checks, receipt/hash joins, or proof conditions. `audit-contrast` and `audit-proof` are no-launch checks (`3048–3050`), not permission for new attempts.

### `156/diagnostics/reader-preload.mjs` — 10 / 0 / 0

Analog: `155/diagnostics/capture.mjs:127–129`, early opt-in and input validation:

```js
if (process.env[TRACE_ENV] !== '1' || !process.env[TRACE_DIR_ENV]) return null;
if (!event || typeof event !== 'string') return null;
```

Bind only `process`. Preserve the three-way boot gate at `23–34` and the timing-sensitive batching and exit-flush behavior described at `63–68`; no refactor to shared observer code.

### `157/diagnostics/driver.mjs` — 123 / 6 / 0

Analog: `158/diagnostics/driver.mjs:257–274` separates tracked child launches from JSONL appends and keeps control-mode counters:

```js
function spawnTracked(cmd, args, opts) {
  SPAWNS_THIS_RUN += 1;
  return _spawn(cmd, args, opts);
}
```

Target equivalent at `148–155`; bind process, console, timers and URL. At `1482–1488`, skip the unused first destructured slot in `coords.filter(([k, v]) => !hist.includes(v))`; keep `.map(([k]) => k)` and all historic red/green coordinates. Review the other five unused bindings/imports (`40,57,75,860,1975`), retaining actual budget checks, stage classifier, immutable `capture.patch`, embedded child source and attestation.

### `158/diagnostics/driver.mjs` — 51 / 3 / 1

Analog: `157/diagnostics/driver.mjs:139–151` preserves stdout/stderr and writes one JSON record per line. For the target use its own higher timeout, allowlist and counter (`248–279`), not the analog's numeric values:

```js
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
```

Bind process, console, timers. At `1360–1362` keep `null` only on JSON parse failure. At `1560–1561` discard the unused result binding but preserve the awaited worktree removal and following cleanup in the same order. Inspect unused path constants (84,91); do not change lane behavior, hash checks, watchdogs, or exact terminal triggers (`1810–1846`). A historical audit expecting original live source bytes is not a reason to rewrite its expectations.

### `server.js` — one initializer and two formatting hunks

Closest local style analog: `server.js:4038–4048` declares a result without an initializer, assigns inside `try`, and handles the exceptional branch before use:

```js
let due;
try {
  due = await db.all(/* existing query and params */);
} catch (err) {
  logWarn(`email outbox drain select: ${err.message}`);
  return tally;
}
tally.due = due.length;
```

At `4354–4368`, change only `let claimsEligible = false;` to `let claimsEligible;`: the happy path assigns the awaited `db.tx` result and the catch explicitly assigns `false`. Preserve the `scope.run` guarded terminal update, `!res.changes` early return, `handleRestoreRunOutcome(scope, …)` inside the **same transaction**, fallback warning and awaited best-effort re-land, and the unawaited `runEmailDeliveryPass()` kick **after** commit and only when eligible. Applying the configured formatter to `server.js` alone should reflow the failed-run `terminalParams` array (`4317`) and `handleRestoreRunOutcome` options (`4360`); the read-only formatter diff showed only those two hunks. Inspect for unrelated changes. No auth, API, schema, adapter or test changes. The named test remains `test/restore-overwrite.test.mjs:960,1002–1005`, including `assert.equal(claims.length, 2, …)` and the exact recipient set.

### `.planning/REQUIREMENTS.md` and `.planning/ROADMAP.md`

Copy the two-surface tracking pattern, not the status of unrelated requirements. Existing `REQUIREMENTS.md:14,49` mirrors an unchecked requirement with a truthful evidence-qualified traceability entry. More directly, `git show 2a755699^:.planning/REQUIREMENTS.md` has:

```markdown
- [ ] **QLG-02**: integrated qualification on the unchanged ordinary gate …
| QLG-02 | Phase 159 | Pending |
```

Restore the unchecked/pending-or-blocked state while `not qualified`; add the reason if useful without changing contract text. Keep QLG-01 checked. Only fresh supported qualification can justify QLG-02 `Complete` again; no material approval is implied by that status alone. `ROADMAP.md:113–127` separately tracks plans executed and phase status. Keep both original plan receipts complete, record the gap-plan progress and qualification hold separately, and do not rewrite SC2 (`110`) or mark Phase 159 closed before the applicable owner decision.

### `159/159-LEDGER.md`

`153-EVIDENCE.md:38–52,68–76,474–481` ties the exact tested SHA to the native command/exit, footer, skip multiset and separate hygiene results. The existing `159-LEDGER.md:189–209` is the closest receipt schema for the re-run:

```markdown
| Attempt | Cycle/slot | Command (exact) | UTC window | Duration | Exit | Tests/Pass/Fail/Skipped | Cancelled/Todo | Raw log sha256 |
| Command | UTC window | Exit | Result |
```

Append a distinct SHA-bound requalification receipt (unique attempt IDs and scratch paths, no overwrite or reuse of A1 or its hashes). Preserve the old `not qualified` record and flag receipt as historical; distinguish a single current verdict from prior ones for downstream readers. Reconcile the exact frozen 33-name multiset (Phase 153 history, ledger `139–173`), not just the footer; retain all reds and any new exception under D-06. The phase 155 `155-ROUTE.md:139–152` distinguishes a real owner decision from silence; mirror the existing `159-LEDGER.md:257–278` fields (owner, UTC, decision, measured SHA, reviewed revision and consequence). Record a fresh attributable decision on the revised packet before lifting the prior hold, not inferred assent or a deadline. Retain the P9 no-write outcome and verify the safe no-phase-moves route before any later completion. No D-89 SC1 or WAL-watch status changes (`158-ROUTE-D89.md:111–117`, `158-04-SUMMARY.md:66–92`).

## Shared Patterns and Non-Transferable Evidence

- **Protected source correspondence:** the old `server.js` digest in `158-04-SUMMARY.md:74` and `156-QUALIFICATION.md:35–37` is historical. The approved hygiene patch changes that digest and makes the former byte-equality assertion against `67670df1` false. Record the reviewed, minimal server diff and before/after SHA/digests alongside unchanged protected sibling/adapter/test digests. Cite FLK-05 proof/contrast and the live 116/116 PG matrix **only** at `67670df1`; explain correspondence through the reviewed nonbehavioral diff, never claim a fresh live matrix, equal bytes or proof transfer. If an audit truly requires old bytes, validate in the correct historical coordinate or classify it as historical-only; never rewrite a seal or baseline.
- **Unchanged ordinary gate:** `package.json:8–25` defines `npm test`, `npm run lint`, `npm run format:check`, `npm run build` (including `prebuild`). Lint/format are not substitutes for full qualification. Commit the measured repairs and predeclare the requalification budget before launch, record pre/post SHA and full status (leave the known sentinel untouched and document it), run serially with service/WAL opt-ins off, cycle 1 max 3 → pause/recheck → cycle 2 max 2, stop at the first clean full suite or exhaustion, and record all exits honestly. Exact historical comparison: `3384/3351/0/33`, zero cancelled/todo, 33 frozen skip identities; SQLite adapter receipt separate; CI provenance cannot qualify the tree. No changes to dependencies, test assertions, retries, coverage selection or gate scripts.
- **Operational authorization:** diagnostic allowlists and explicit opt-in guards remain as-is; no new app-facing authorization surface. Keep logs out of the checkout and do not dump environments or credentials. Prior owner hold and sealed triggers constrain only the decisions they cover; neither a passing rerun nor the P9 dry-run is publication approval.
- **Release scope (`AGENTS.md:3–39`):** no version edits, pushes or tags in planning. If this hygiene/docs repair is later authorized to push to `main`, one fresh **patch** tag per pushing session, determined from the then-current tags, annotated on the actual pushed SHA, with synchronized version metadata and `docker-publish` confirmation via `gh run list --repo jmaillot/Projects-Studio --limit 1`. Never reuse/move tags; report publish failure without retagging. This is distinct from the original D-22 separately authorized milestone minor release (`v3.24` intent); do not conflate scopes or ship a manifest-only bump against the pinned release test.

## No Analog Found

None among the 12 mapped execution targets. Historical evidence and publication tooling are references, not new implementations.

## Metadata

Tracked analog locations checked with `git ls-files`; compared the eight diagnostics, server/outbox and WAL test excerpts, current phase artifacts and Phase 153 evidence. Read-only ESLint JSON probe reproduced 625 findings; read-only `prettier server.js` output compared with `diff -u` showed the two specified hunks. No test suite, diagnostic campaign, archive operation, push or tag was executed during mapping.
