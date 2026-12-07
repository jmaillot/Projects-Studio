# Phase 162: FLK-03 Owned Listener & Boot - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 4 code files (2 modified, 2 driving/unchanged) + 3 phase-local diagnostic/evidence deliverables
**Analogs found:** 6 / 7 (the code seam files are self-analogs — the lane allowlist permits only the seam; patterns extracted from the exact regions to be touched)

**Allowlist note (D-01–D-10 / 160-CONTRACTS FLK-03):** product/test bytes are confined to `server.js` (boot/bind path), `test/helpers/server.mjs`, and the driving test files. All are git-tracked (`git ls-files` verified: `server.js`, `test/helpers/server.mjs`, `test/groups-config-api.test.mjs`, `test/group-mappings-api.test.mjs`, `test/e2e-server-guard.test.mjs`). Everything else is phase-local evidence/diagnostic tooling following the Phase 155/161 artifact patterns. The 155 diagnostics (`driver.mjs`, `capture.mjs`) live under `.planning/milestones/...` (tracked planning artifacts, not runtime mirrors) — they are copy-and-adapt sources, never edited in place.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/helpers/server.mjs` (modify — `startServer` boot path, freePort removal from default path, readiness gate re-parse, D-04/D-05/D-06) | test helper (process spawner + readiness gate) | event-driven / request-response (child lifecycle + HTTP polling) | itself: `freePort` 32–41, `startServer` 48–138; plus `e2e/server.mjs` consumer pattern | exact (self-analog) |
| `server.js` (modify — harness-mode child-binds-:0 + machine-readable listen marker, D-04; bind error path preserved) | service (boot/listen path) | request-response (TCP listen lifecycle) | itself: env constants 197–198, logLine 279–291, listen callback 15536–15622, shutdown 15596–15622, `main().catch` tail | exact (self-analog) |
| `test/groups-config-api.test.mjs` (unchanged bytes; named-case proof target at :195) | test (driving suite) | request-response | itself unchanged — no modification planned | exact (read-only reference) |
| `test/group-mappings-api.test.mjs` (unchanged bytes; T-147-01 decoy test at 417–453 must pass verbatim) | test (boot-ownership regression) | event-driven (child lifecycle) | itself unchanged — no modification planned | exact (read-only reference) |
| Phase-local hunt/diagnostic tooling (`diagnostics/driver.mjs`, `diagnostics/capture.mjs` — new, phase-local copies adapted from 155) | diagnostic utility (CLI driver + observational preload) | event-driven / batch (JSONL capture, kernel sampling) | `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/{driver,capture}.mjs` | role-match (adapt; archived CLI hardcodes old anchor/paths — do not run in place) |
| `evidence/162-EVIDENCE-MANIFEST.jsonl` + per-run raw dirs (new) | evidence artifacts | append-only JSONL | `161-EVIDENCE-MANIFEST.jsonl` + `evidence/{ci,pg,sqlite}/` sibling-dir pattern; 155 `evidence/calibration.jsonl` | doc-pattern |
| Hunt matrix / diagnosis / receipt docs (`162-ROUTE-*.md` seal, diagnosis note, disposition, D-22-style owner receipt) | planning/evidence docs | append-only | `161-CONTRACT-ADDENDUM.md`, `161-DIAGNOSIS.md` honesty regime, `155-ROUTE.md` matrix, `158-ROUTE-WAL.md:124–144` terminal wording | doc-pattern |

## Pattern Assignments

### `test/helpers/server.mjs` (test helper, child lifecycle + HTTP polling)

**Analog:** itself — the exact regions the D-04/D-05/D-06 correction touches.

**The probe→close→bind window being closed — `freePort()` (lines 32–41):**
```js
export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}
```
> D-04: this probe disappears from `startServer`'s DEFAULT path (parent assigns a numeral, releases it, child races to re-bind — the collision window). `freePort()` itself stays EXPORTED: `test/e2e-server-guard.test.mjs:25` imports `{ freePort, ROOT }` and is independent of `startServer` — do not remove the export ("don't pull the rug out from under e2e-server-guard").

**Env composition — the shape D-04 must modify at exactly one point (lines 56–67):**
```js
const boundPort = port || (await freePort());
const base = `http://127.0.0.1:${boundPort}`;
let output = '';
const finalEnv = { ...process.env, ...BASE_ENV, PORT: String(boundPort), DATA_DIR: dir, ...env, DB_PATH: path.join(dir, 'projects.db') };
if ('DB_URL' in env) finalEnv.DB_PATH = undefined;
for (const key of Object.keys(finalEnv)) if (finalEnv[key] === undefined) delete finalEnv[key];
```
> Correction site: default path (no `port`) must spawn with NO `PORT` at all — explicitly omit the key, never let a caller's `process.env.PORT` or `env.PORT` leak through after the merge — plus the harness-mode marker env (proposed `GSD_TEST_OWNED_LISTENER=1`, helper-controlled). Explicit path (`{ port }`) keeps `PORT: String(port)` verbatim (D-05). Preserve the undefined-stripping pass, `DB_URL`/`DB_PATH` precedence, and `dataDir` semantics untouched.

**Owned readiness gate — the T-147-01 invariant to PRESERVE (lines 76–106):**
```js
/* T-147-01 (Phase 147): readiness is OWNED, not "any 200 on the port". ... */
let spawnError = null;
child.once('error', err => { spawnError = err; });
const deadline = Date.now() + 12_000;
let ready = false;
while (!ready && Date.now() < deadline && child.exitCode === null) {
  try {
    const res = await fetch(`${base}/api/config`, {
      headers: { connection: 'close' },
      signal: AbortSignal.timeout(1000), // one poll must never eat the whole budget
    });
    ready = res.ok && /Projects Studio listening/.test(output);
  } catch { ready = false; }
  if (!ready) await new Promise(resolve => setTimeout(resolve, 100));
}
```
> D-04/D-06 re-parse: the listen-output test (line 101, currently a substring match on the human log line) becomes a parse of the child's own machine-readable record (`bound-port=<port> pid=<pid>`, parsed ONLY from this child's stdout, validated against `child.pid` and the explicit port when given). Keep: the 12_000 ms shared deadline, the 1000 ms bounded fetch, the 100 ms poll, liveness via `child.exitCode === null`, "THIS child's listen output + /api/config answer on THAT endpoint" as the readiness triple. Reject malformed/conflicting records — no fallback to log substring, stderr, or guessed port.

**Failure path — preserve the why-classification and cleanup order (lines 107–117):**
```js
if (!ready) {
  child.kill('SIGKILL');
  if (owned) fs.rmSync(dir, { recursive: true, force: true });
  const why =
    child.exitCode !== null
      ? `child exited with code ${child.exitCode} (bind failure or boot error)`
      : spawnError ? `spawn error: ${spawnError.message}`
      : `readiness timeout after ${12_000 - (deadline - Date.now())}ms — no owned listen output`;
  throw new Error(`server did not start on ${base} — ${why}\n${output}`);
}
```
> The `server did not start` message text is load-bearing: `test/group-mappings-api.test.mjs:440` asserts `/did not start/` — keep it verbatim (D-05). Under the new parse, an explicit-port bind refusal still terminates here with exitCode path (no marker emitted).

**Bounded teardown — SIGTERM→SIGKILL discipline preserved (lines 125–136):**
```js
async stop() {
  if (child.exitCode === null) {
    const exited = new Promise(resolve => child.once('exit', resolve));
    child.kill('SIGTERM');
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5_000))]);
    if (child.exitCode === null) child.kill('SIGKILL');
    await exited;
  }
  if (owned) fs.rmSync(dir, { recursive: true, force: true });
},
```
> D-06: keep exactly — wait on the exit EVENT, never `.killed`, always await `exited` after the backstop kill; harness-owned dirs only are removed.

**Handle contract unchanged:** `{ base, port, dataDir, dbPath, output(), stop }` (lines 119–124). 99 suites import `startServer`; `output()` and async `bootLog` checks downstream must keep working — a listen marker is NOT the end of boot logs (see groups-config bootLog below).

---

### `server.js` (service, boot/listen path)

**Analog:** itself — regions: env constants (197–198), logLine (279–291), listen callback (15536–15622), shutdown (15596–15622), bind-failure semantics.

**Env constants — do NOT change global defaults (lines 197–198):**
```js
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
```
> D-04 constraint from RESEARCH: do not replace `8080` with `0` globally and do not infer test mode from `NODE_ENV`/`DATA_DIR`/`HOST`. Introduce one narrowly scoped harness mode (proposed `GSD_TEST_OWNED_LISTENER=1`) under which a genuinely ABSENT `PORT` means bind `127.0.0.1:0`. Note: the string `'0'` is truthy and already a valid explicit ephemeral request — absence checks must use `process.env.PORT === undefined`, not truthiness. `npm start` (`node server.js`), Docker (`PORT=8080`), and direct startups keep current semantics.

**The listen callback — marker emission site (lines 15536–15542):**
```js
server.listen(PORT, HOST, async () => {
  logInfo(`Projects Studio listening on http://${HOST}:${PORT}`);
  logInfo(backendKind === 'pg' ? 'database: Postgres (DB_URL set — path log shows the SQLite rollback file only)' : `database: ${DB_PATH}`);
  ...
```
> D-04/D-06: inside THIS callback, BEFORE any DB awaits, emit (harness mode only) a dedicated newline-terminated stdout record built from `server.address().port` — e.g. `bound-port=<decimal> pid=<process.pid>` via raw `process.stdout.write` (NOT `logInfo`: the LOG_LEVEL filter at line 289 would let `LOG_LEVEL=warn/error` suppress an operator-facing line; the marker must be suppression-independent). Keep the existing human `Projects Studio listening on http://${HOST}:${PORT}` line and all subsequent boot logs unchanged. The record ends the assign→bind window: the child reports what the OS actually assigned.

**Bind error path — PRESERVE the absence of a recovery handler (~15481 area, RESEARCH-corrected):**
- The current listen path has NO consuming `server.on('error', ...)` handler; `server.js:15477–15487` is the SMTP boot guard (`MAILER.enabled && !APP_URL → logError + process.exit(1)`), NOT a bind handler. A refused explicit bind surfaces as an async `error` event on the server → unhandled → process exits non-zero with `EADDRINUSE`, no listen marker emitted. This expected shape is what `test/group-mappings-api.test.mjs:417–444` proves. Do NOT add an `error` handler, retry, fallback port, or early "ready" output — preserve unhandled-bind-error behavior exactly (D-05, SC2).

**Graceful shutdown pattern (lines 15596–15622)** — SIGTERM/SIGINT → `server.close(async () => { await db.close(); process.exit(0); })` with a 5 s unref'd exit backstop. Context for the harness's stop() expectations; unchanged.

**Boot-log flush caveat the new parse must respect — `test/groups-config-api.test.mjs:183–193`:**
```js
/* Boot logs flush asynchronously after listen() (the group-mapping block
   awaits its DB reads); poll the captured output instead of racing it. */
async function bootLog(srv, regex, ms = 3000) { ... }
```
> D-06: the group-mapping logWarn block (server.js ~15600–15618) runs AFTER the listen marker; harness `output()` accumulation must not assume marker = all logs delivered. The named case at `groups-config-api.test.mjs:195–233` (`bootLog(reboot, /group mappings: 1/)` etc.) must keep passing unchanged.

---

### `test/group-mappings-api.test.mjs` — T-147-01 regression (read-only; must pass unchanged, D-05)

**Lines 417–453 — the decoy refusal test (excerpt of the assertions):**
```js
test('startServer boot ownership: a foreign responder cannot satisfy readiness; owned boot succeeds (T-147-01)', async () => {
  const decoy = http.createServer((req, res) => { res.writeHead(200, {...}); res.end('{"decoy":true}'); });
  await new Promise(resolve => decoy.listen(0, '127.0.0.1', resolve));
  const decoyPort = decoy.address().port;
  const boot = startServer({ port: decoyPort });
  ...
  await assert.rejects(boot, /did not start/, 'a foreign 200 on the probed port must NOT satisfy readiness (wrong-child guard, T-147-01)');
  ...
  const server = await startServer({});
  const cfg = await fetch(`${server.base}/api/config`);
  assert.ok(cfg.ok, 'owned boot serves /api/config from its own child');
```
> Hard constraints the correction must satisfy: (1) `startServer({ port: occupiedPort })` still refuses with `/did not start/` (explicit-port seam D-05); (2) `startServer({})` default path still boots and serves; (3) the test's whole body — decoy setup, boot-promise tracking, adopt-detection — passes UNCHANGED bytes.

---

### Phase-local diagnostic tooling (new — copy/adapt, never edit archived bytes)

**Analog:** `.planning/milestones/v3.23-phases/155-port-ownership-chase-groups-config-api-eaddrinuse/diagnostics/driver.mjs` + `capture.mjs` (git-tracked planning artifacts; verified). Also `test/wal-visibility-trace.test.mjs` env-gate pattern (161) for the preload mode.

**Driver discipline (155 driver.mjs:1–60):**
- Evidence-first; NEVER edits runtime/helper bytes; Node built-ins + preinstalled `ss`/proc only; never forces port 35055; never touches the default gate.
- Every run: append intent BEFORE invocation, raw outcome metadata BEFORE interpretation (append-only JSONL, private scratch for raw logs, allowlisted rows only into evidence).
- Exact-recipe constants: `ANCHOR`, `CASE_NAME`, regex-escaped `NAME_PATTERN`, `EXACT_ARGV` (`node --test --test-concurrency=2 --test-timeout=120000 --test-reporter=tap --test-name-pattern=... test/groups-config-api.test.mjs`), scoped gate file lists. Phase 162 copies re-pin the anchor to the Phase 162 sealed SHA — the archived driver hardcodes `91f0fc8f…` and old output paths.
- Identity rule verbatim: "identity = pid + /proc starttime + socket inode + /proc/<pid>/fd join + netns — never a bare PID or port"; "observation never blocks lifecycle bind/stop edges".

**Capture preload discipline (155 capture.mjs:1–45):**
- REPLAY-ONLY: hooks installed only under a mode env (`GSD_FLK03_TRACE=1`), injected via `NODE_OPTIONS="--import <file>"`; zero shipped bytes change.
- Hooks: `net.Server.prototype.listen` (pre-bind / probe-assigned port 0 / actual endpoint; bind errno via NON-CONSUMING `errorMonitor` — never add a consuming `error` listener), `close`, `child_process.spawn` (boot ordinal, sanitized fixture token, call site, /proc starttime field 22, exit code AND signal), child-role stdout readiness line.
- `sampleOwner(port)` via scoped `ss -Hltnpe "sport = :<port>"` + read-only /proc join; endpoint validated 1..65535 before any ss query; allowlisted event fields only (no env dumps, bodies, cookies, raw tmpdir paths — fixtures reduced to SHA-256 token prefix); sampler asks about the exact attempted port only, never scans.
- **RESEARCH adaptation warning:** the archived capture labels every `port === 0` as `probe-assigned` and derives `owned-readiness` from `process.env.PORT` — the Phase 162 copy must distinguish child binds from worker probes and read the actual bound port/marker, otherwise post-fix evidence is misleading. Keep old/new observer differences explicit in the contrast.
- For a fleeting incumbent at a failed bind, 155's sidecar alone is insufficient — add a dedicated near-red observation / pre-armed per-port capture on pre-bind; mark inaccessible/ambiguous samples `unknown`, not `no-owner`.

**Worker-overlap proof method (155-ROUTE):** map child `ppid` to distinct target test workers, group boot events, compare intervals on one monotonic clock; preserve worker IDs and intersecting timestamps per invocation. For SC2: intersecting live-listener intervals, distinct child-owned ports, health for both, no original PID/socket fd after teardown.

---

### Evidence manifest + phase docs (doc-pattern, D-10)

**Analog:** `161-EVIDENCE-MANIFEST.jsonl` (rows: kind-tagged, hash-linked, append-only; sibling raw dirs `evidence/<cohort>/<run-id>/`), 155 `evidence/calibration.jsonl`, `161-DIAGNOSIS.md` honesty regime, `155-ROUTE.md` predeclared matrix, `158-ROUTE-WAL.md:124–144` terminal-record wording, `161-05-SUMMARY.md` D-22 receipt shape.

Row kinds per RESEARCH table: `seal`/`decision`/`deviation`, `hunt` (cycle/cell/run ID, intent-before/outcome-after, charged slot, exact command, both provenance refs, boot stage + trace joins), `diagnosis`/`contrast` (link baseline hunt ID + fix ID; Branch-A comparisons labeled as such, never "matched fail-first"), `attestation` (SHA, seam digests, assertion-preservation digest; no per-suite rows), `proof` (unique `(batch, slot)` assigned before launch, first-attempt exit/signal, overlap/selector proof — never derive denominator from trace rows), `gate` (exact SHA, quadruple + exit + skip-multiset digest), `receipt` (timestamped owner signoff, manifest hash prefix, open gap/trigger verbatim).

## Shared Patterns

### Append-only evidence discipline
**Source:** 155 driver.mjs:1–60; 161 manifest; PROTOCOL.md P1–P9
**Apply to:** all diagnostic tooling and evidence writes
```text
intent row BEFORE invocation → raw outcome BEFORE interpretation → reviewed allowlisted rows only;
unique run IDs; SHA-256 digests; no overwrites; red without durable original evidence earns no credit.
```

### Identity-complete observation
**Source:** 155 capture.mjs header + driver.mjs identity comment
**Apply to:** every hunt/proof row — pid + /proc starttime (field 22, read while live) + socket inode + fd join + netns; missing identity = invalid, not "no-owner".

### Env-gated diagnostic mode (value-checked, default-off)
**Source:** `test/wal-visibility-trace.test.mjs:83–93` (`const walMaybe = process.env.GSD_WAL_TRACE === '1' ? test : test.skip;`) and 155 capture `GSD_FLK03_TRACE=1`
**Apply to:** any new phase-local test/harness registration and the proposed `GSD_TEST_OWNED_LISTENER` mode — exact equality check, no default suite registration, helper-controlled.

### Bounded-wait discipline (never unbounded sleeps)
**Source:** `test/helpers/server.mjs:88–106` (12 s deadline + 1 s fetch timeout + 100 ms poll), `stop()` (5 s grace), `groups-config-api.test.mjs:185–193` (`bootLog` 3 s poll)
**Apply to:** readiness parse, config fetch, capture sampling — every wait has a deadline; a marker is not proof of later-log delivery.

### Secret/fixture hygiene in evidence
**Source:** 155 capture.mjs threat model T-155-01 (allowlisted fields, SHA-256 fixture tokens, no env dumps); `db-adapter.mjs` DSN-hygiene precedent (161-PATTERNS)
**Apply to:** all Phase 162 observer events and published evidence views.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Child-binds-:0 harness mode in `server.js` | service (new mode branch) | request-response | No existing machine-readable listen record exists; the marker protocol (`bound-port=… pid=…`) is a proposed Phase 162 protocol (RESEARCH), modeled on Node `server.address()` semantics. Build inside the existing one-listener callback; do not create a second listener. |
| Named-case ×20 isolate proof harness slots | diagnostic driver | batch | The 155 driver's `tracer` subcommand covers one traced attempt; the ×20-slot loop with per-slot unique `(batch, slot)` assignment is new per D-09, reusing the driver discipline (intent-before/outcome-after, exact-recipe constants). |

## Metadata

**Analog search scope:** repo root (`server.js`), `test/` (helpers, groups-config, group-mappings, e2e-server-guard), `.planning/milestones/v3.23-phases/155-*/diagnostics/`, `.planning/phases/161-*/`
**Files scanned:** 9 (5 source/test — all git-tracked, verified via `git ls-files`; 2 archived diagnostics; 161 manifest + evidence dirs)
**Pattern extraction date:** 2026-12-07

**Hard constraints carried into planning (from the analogs themselves):**
1. No predetermined fix claim — credit only against same-signature identity (D-07); excerpts describe the CURRENT seam, the baseline any diff is measured against.
2. T-147-01 test bytes unchanged; `/did not start/` message and readiness-triple shape preserved (D-05).
3. `freePort()` export survives (e2e-server-guard consumer); only its use inside `startServer` default path is removed (D-04).
4. No `error` handler added to the listen path; explicit-bind refusal stays unhandled→exit-1 (D-05, SC2).
5. Global `PORT`/`HOST` defaults untouched; harness mode is narrowly scoped and absence-checked (`=== undefined`, `'0'` is truthy) (RESEARCH pattern 1).
6. Marker via raw stdout write, not `logInfo` (LOG_LEVEL filter independence); existing human listen line byte-identical (D-04/RESEARCH pattern 2).
7. Archived 155 diagnostics are copy-adapt sources with known staleness (anchor, `probe-assigned` labeling) — phase-local only, differences disclosed in contrast (D-03/RESEARCH).
