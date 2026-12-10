#!/usr/bin/env node
/* audit.mjs — Phase 162 FLK-03 READ-ONLY evidence auditor (dispatched by driver.mjs).
 *
 * `driver.mjs audit <stage>` lands HERE and only here; audit.mjs is the module that
 * expands as stages are added in later waves (the driver/capture/launcher modules are
 * immutable after calibration).
 *
 * Principles:
 *   - strictly read-only: audits durable raw hash links, schema, correlation and
 *     completeness — it NEVER trusts summary labels and NEVER writes.
 *   - verdicts: OK (verified), FAILED (broken link/schema/evidence), NOT_RUN (stage
 *     has no sealed data yet — honest absence, never silently OK).
 *   - stages: calibration | hunt | route (--require-proceed) | ownership | contrast |
 *     proof | gate | closure. `calibration` populated in Plan 162-01; `hunt` and
 *     `route` expanded in Plan 162-02 (Wave 2).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const AUDIT_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(AUDIT_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const HUNT = path.join(EVIDENCE_DIR, 'hunt.jsonl');
const FROZEN = path.join(EVIDENCE_DIR, 'frozen-digests.json');
const MANIFEST = path.join(EVIDENCE_DIR, '162-EVIDENCE-MANIFEST.jsonl');
const DIAGNOSIS = path.join(PHASE_DIR, '162-DIAGNOSIS.md');
const DRIVER_PATH = path.join(DIAG_DIR, 'driver.mjs');
const CAPTURE_PATH = path.join(DIAG_DIR, 'capture.mjs');

const SOURCE_PIN = '878c85cdcb0b7e81ea4e4638b55ba46afbae9f88';
const SEAM_FILES = ['server.js', 'test/helpers/server.mjs', 'test/groups-config-api.test.mjs', 'test/group-mappings-api.test.mjs'];
const LOADED_CAP = 2;
const ISOLATE_CAP = 15;
const _CASE_NAME =
  'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)';
const ROUTE_DECISIONS = ['proceed-measured', 'proceed-branch-a', 'stop-branch-b', 'blocked'];

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = (p) => { try { return sha256(fs.readFileSync(p)); } catch { return null; } };

/* driver.mjs is NEVER imported (its top-level CLI dispatch would kill/recurse on
 * import): its sealed recipes are parsed from the digest-verified immutable bytes. */
function parseSealedRecipes() {
  const src = fs.readFileSync(DRIVER_PATH, 'utf8');
  const marker = 'export const SEALED_RECIPES = {';
  const start = src.indexOf(marker);
  const end = src.indexOf('\n};', start);
  if (start < 0 || end < 0) return null;
  const body = src.slice(start + marker.length - 1, end + 2); /* '{ … }' — closing '};' excluded */
  const CASE = 'dead-mapping survival: the mapping row SURVIVES workspace deletion and the reboot WARNS naming the pair (D-82-6)';
  const PAT = `^${CASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
  try {
    return new Function('CASE_NAME', 'NAME_PATTERN', `return (${body});`)(CASE, PAT);
  } catch {
    return null;
  }
}

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: PHASE_DIR, timeout: 30_000 }, (err, stdout, stderr) => {
      resolve({ code: err && typeof err.code === 'number' ? err.code : (err ? 1 : 0), stdout, stderr });
    });
  });
}

async function pinnedSourceState() {
  const anc = await run('git', ['merge-base', '--is-ancestor', SOURCE_PIN, 'HEAD']);
  const seam = await run('git', ['diff', '--exit-code', SOURCE_PIN, '--', ...SEAM_FILES]);
  const status = await run('git', ['status', '--porcelain']);
  const dirtyNonPlanning = status.stdout.split('\n')
    .filter((l) => l.trim() && !l.includes('.planning/'))
    .map((l) => l.trim());
  const head = await run('git', ['rev-parse', 'HEAD']);
  return {
    pinIsAncestor: anc.code === 0,
    seamCleanVsPin: seam.code === 0,
    dirtyNonPlanning,
    treeHead: head.stdout.trim() || null,
    ok: anc.code === 0 && seam.code === 0 && dirtyNonPlanning.length === 0,
  };
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return { rows: [], missing: true };
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch { return { rows, corrupt: true }; }
  }
  return { rows, missing: false, corrupt: false };
}

function verifyRawRefs(rawRefs) {
  const problems = [];
  if (!Array.isArray(rawRefs) || rawRefs.length === 0) problems.push('outcome row has no raw artifact refs');
  for (const ref of rawRefs ?? []) {
    if (!ref.path || !ref.sha256) { problems.push(`malformed raw ref: ${JSON.stringify(ref)}`); continue; }
    const live = fileDigest(ref.path);
    if (live === null) problems.push(`raw artifact missing: ${ref.path}`);
    else if (live !== ref.sha256) problems.push(`raw artifact hash mismatch: ${ref.path}`);
  }
  return problems;
}

const STAGES = ['calibration', 'hunt', 'route', 'ownership', 'contrast', 'proof', 'gate', 'closure'];

export async function runAudit(args = []) {
  const stage = args[0];
  if (!stage || !STAGES.includes(stage)) {
    console.error(`usage: driver.mjs audit <${STAGES.join('|')}> [--require-proceed]`);
    process.exit(2);
  }
  if (stage === 'calibration') return auditCalibration();
  if (stage === 'hunt') return auditHunt(args.includes('--cell') ? args[args.indexOf('--cell') + 1] : null);
  if (stage === 'route' && args.includes('--require-proceed')) return auditRouteRequireProceed();
  if (stage === 'route') return auditRoute();
  if (stage === 'hunt') return auditHunt(args.includes('--cell') ? args[args.indexOf('--cell') + 1] : null);
  /* remaining scaffolded stages — later waves add their writing slices and tighten these audits */
  const ledger = {
    ownership: path.join(EVIDENCE_DIR, 'ownership.jsonl'),
    contrast: path.join(EVIDENCE_DIR, 'contrast.jsonl'),
    proof: path.join(EVIDENCE_DIR, 'proof.jsonl'),
    gate: path.join(EVIDENCE_DIR, 'gate.jsonl'),
    closure: path.join(EVIDENCE_DIR, 'closure.jsonl'),
  }[stage];
  const data = readJsonl(ledger);
  if (data.missing || data.rows.length === 0) {
    console.log(`AUDIT_${stage.toUpperCase()}_NOT_RUN — no sealed ${stage} ledger data exists yet (${ledger})`);
    console.log('  honest absence: no cell, slot or route has been launched; nothing is counted or credited');
    process.exit(0);
  }
  console.log(`AUDIT_${stage.toUpperCase()}_Scaffold-present — ${data.rows.length} rows exist; stage audit expands in its own wave`);
  process.exit(0);
}

/* ------------------------- calibration stage ------------------------- */

function auditCalibration() {
  const problems = [];

  /* 1. frozen digests + pinned source (Wave 2 prerequisites) */
  if (!fs.existsSync(FROZEN)) {
    console.log('AUDIT_CALIBRATION_FAILED');
    console.log(`  FAIL frozen digests file missing: ${FROZEN}`);
    process.exit(1);
  }
  let frozen;
  try {
    frozen = JSON.parse(fs.readFileSync(FROZEN, 'utf8'));
  } catch (e) {
    console.log('AUDIT_CALIBRATION_FAILED');
    console.log(`  FAIL frozen digests file unparseable: ${e.message}`);
    process.exit(1);
  }
  const live = {
    driverSha256: fileDigest(DRIVER_PATH),
    captureSha256: fileDigest(CAPTURE_PATH),
    auditSha256: fileDigest(AUDIT_PATH),
  };
  /* driver/capture are sealed immutable modules: HARD frozen-digest match.
   * audit.mjs is the DECLARED expansion module ("expands as stages are added in
   * later waves" — module header); its frozen value records what ran at
   * calibration time. Equality is asserted only while unexpanded; an expanded
   * auditor is reported, never silently accepted as a driver/capture change. */
  for (const k of ['driverSha256', 'captureSha256']) {
    if (frozen[k] !== live[k]) problems.push(`frozen digest mismatch for ${k}: frozen=${frozen[k]} live=${live[k]}`);
  }
  if (frozen.auditSha256 !== live.auditSha256) {
    console.log(`  note: audit.mjs expanded since calibration (calibration-time digest ${frozen.auditSha256.slice(0, 12)} → live ${live.auditSha256.slice(0, 12)}) — expected: audit.mjs is the declared expansion module; sealed driver/capture digests still hard-match`);
  }
  if (frozen.pinIsAncestorOfHead !== true) problems.push('frozen state: source pin was not an ancestor of HEAD at freeze');
  if (frozen.seamCleanVsPin !== true) problems.push('frozen state: seam was not clean vs source pin at freeze');
  if (frozen.nonPlanningTreeClean !== true) problems.push('frozen state: non-planning tree was dirty at freeze');
  if (!/^[a-f0-9]{40}$/.test(frozen.sourcePin ?? '')) problems.push('frozen state: source pin is not a 40-hex SHA');

  /* 2. calibration ledger: intent → outcome correlation by runId */
  const cal = readJsonl(CALIBRATION);
  if (cal.missing) problems.push(`calibration ledger missing: ${CALIBRATION}`);
  if (cal.corrupt) problems.push('calibration ledger has a corrupt (non-JSON) line');
  const intents = cal.rows.filter((r) => r.kind === 'calibration-intent');
  const outcomes = cal.rows.filter((r) => r.kind === 'calibration-outcome');
  if (!cal.missing && cal.rows.some((r) => r.kind !== 'calibration-intent' && r.kind !== 'calibration-outcome')) {
    problems.push('calibration ledger contains unknown row kinds');
  }
  const byRun = new Map();
  for (const o of outcomes) {
    const i = intents.find((x) => x.runId === o.runId);
    if (!i) { problems.push(`outcome without prior intent (P5/ordering): runId=${o.runId}`); continue; }
    byRun.set(o.runId, { intent: i, outcome: o });
  }
  for (const i of intents) {
    if (!outcomes.some((o) => o.runId === i.runId)) problems.push(`intent without outcome: runId=${i.runId}`);
  }

  const controls = new Map(byRun ? [...byRun.values()].map((v) => [v.intent.control, v]) : []);

  /* 3. positive control: hash-linked raw + ownership/release join */
  const pos = controls.get('positive-owned-bind-release');
  if (!pos) problems.push('positive owned bind/release control missing');
  else {
    problems.push(...verifyRawRefs(pos.outcome.rawRefs).map((p) => `positive: ${p}`));
    if (pos.outcome.verdict !== 'ok') problems.push(`positive control verdict is ${pos.outcome.verdict}`);
    const names = (pos.outcome.checks ?? []).filter((c) => c.pass).map((c) => c.name);
    const needs = [
      'positive: kernel LISTEN row with full identity join (pid+start+inode+fd+netns)',
      'positive: listener release observed after stop()',
    ];
    for (const n of needs) if (!names.includes(n)) problems.push(`positive control lacks passing check: ${n}`);
  }

  /* 4. refusal control: errno/exit preserved, incumbent joined, unknowns reported */
  const ref = controls.get('expected-local-refusal');
  if (!ref) problems.push('expected local refusal control missing');
  else {
    problems.push(...verifyRawRefs(ref.outcome.rawRefs).map((p) => `refusal: ${p}`));
    if (ref.outcome.verdict !== 'ok') problems.push(`refusal control verdict is ${ref.outcome.verdict}`);
    const checks = ref.outcome.checks ?? [];
    const errnoCheck = checks.find((c) => c.name.includes('errno preserved as EADDRINUSE'));
    if (!errnoCheck?.pass) problems.push('refused child errno (EADDRINUSE) not preserved/verified');
    const exitCheck = checks.find((c) => c.name.includes('exit status preserved'));
    if (!exitCheck?.pass) problems.push('refused child exit status not preserved/verified');
    const incCheck = checks.find((c) => c.name.includes('incumbent (holder) joined'));
    if (!incCheck?.pass) problems.push('incumbent identity join not verified');
    const noAdopt = checks.find((c) => c.name.includes('refused child never owned it'));
    if (!noAdopt?.pass) problems.push('refused-child non-ownership not verified');
  }

  /* 5. unknown coverage explicitly reported on every outcome row */
  for (const o of outcomes) {
    if (!Array.isArray(o.unknowns)) problems.push(`outcome runId=${o.runId} does not report unknowns (field missing)`);
  }

  if (problems.length > 0) {
    console.log('AUDIT_CALIBRATION_FAILED');
    for (const p of problems) console.log(`  FAIL ${p}`);
    process.exit(1);
  }
  console.log('AUDIT_CALIBRATION_OK');
  console.log(`  digests: driver=${live.driverSha256.slice(0, 12)} capture=${live.captureSha256.slice(0, 12)} (match frozen); audit=${live.auditSha256.slice(0, 12)} (${frozen.auditSha256 === live.auditSha256 ? 'matches frozen' : `expanded since calibration; calibration-time digest ${frozen.auditSha256.slice(0, 12)}`})`);
  console.log(`  source pin: ${frozen.sourcePin} (ancestor-of-head, seam-clean, tree-clean at freeze)`);
  for (const [control, v] of controls) {
    console.log(`  ${control}: verdict=${v.outcome.verdict} runId=${v.outcome.runId} rawRefs=${v.outcome.rawRefs.length} (hashes re-verified) unknowns=${(v.outcome.unknowns ?? []).length}`);
  }
  process.exit(0);
}

/* --------------------------- hunt stage --------------------------- */

function huntLedger() {
  return readJsonl(HUNT);
}

/* Parse a test-runner summary from stdout text (spec `ℹ tests N` or TAP `# tests N`). */
function parseSuiteSummary(text) {
  const out = {};
  const re = /(?:^|\n)\s*(?:ℹ|»|#)\s*(tests|suites|pass|fail|cancelled|skipped|todo)\s+(\d+)(?=\s*(?:\n|$))/g;
  let m;
  while ((m = re.exec(text)) !== null) out[m[1]] = Number(m[2]); /* last wins */
  return out;
}

/* Reconstruct trace events from the hashed raw refs of a drained run. */
function traceEventsFromRawRefs(rawRefs) {
  const events = [];
  for (const ref of rawRefs ?? []) {
    if (!ref.path || !/events-(child|worker)-\d+\.jsonl$/.test(ref.path)) continue;
    const text = fs.existsSync(ref.path) ? fs.readFileSync(ref.path, 'utf8') : '';
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      try { events.push(JSON.parse(line)); } catch { /* truncated tail — skip */ }
    }
  }
  return events.sort((a, b) => (a.monoNs ?? 0) - (b.monoNs ?? 0));
}

/* Classify one child bind-error event against the reconstructed event stream.
 * Designed occupied control (T-147-01 shape): a worker-role listener on the same
 * actual port is open across the refused child's bind moment (its own decoy),
 * closing only afterwards in `finally`. Anything else is a candidate. */
function classifyBindError(ev, events) {
  const port = ev.attemptedPort;
  const openBefore = events.find((e) =>
    e.role === 'worker' && e.event === 'listen' && e.actualPort === port && e.monoNs <= ev.monoNs
    && !events.some((c) => c.role === 'worker' && c.event === 'listener-close' && c.port === port
      && c.monoNs > e.monoNs && c.monoNs <= ev.monoNs));
  return { designedOccupiedControl: !!openBefore, incumbentWorkerListen: openBefore ?? null };
}

/* For a candidate red: collect the per-field identity completeness honestly —
 * unknown is recorded as unknown (T-162-03), never zeroed. */
function candidateRedIdentity(ev, events) {
  const port = ev.attemptedPort;
  const refusedPre = events.filter((e) => e.role === 'child' && e.event === 'pre-bind' && e.attemptedPort === port && Math.abs((e.monoNs ?? 0) - (ev.monoNs ?? 0)) < 5e9);
  const refusedChild = refusedPre[refusedPre.length - 1] ?? null;
  const selfExit = refusedChild
    ? events.filter((e) => e.role === 'child' && e.event === 'child-self-exit' && e.pid === refusedChild.pid).pop() ?? null
    : null;
  /* incumbent reconstruction from the stream (same-port listen/close chronology) */
  const incListen = [...events].filter((e) => (e.role === 'worker' || e.role === 'child') && e.event === 'listen' && e.actualPort === port && e.monoNs < ev.monoNs).pop() ?? null;
  const incPre = incListen ? [...events].filter((e) => e.event === 'pre-bind' && e.pid === incListen.pid && e.role === incListen.role && e.monoNs <= incListen.monoNs).pop() : null;
  const incClose = incListen
    ? events.some((e) => e.event === 'listener-close' && e.port === port && e.monoNs > incListen.monoNs && e.monoNs <= ev.monoNs + 30e9)
    : null;
  const identity = {
    refusedChild: refusedChild
      ? { pid: refusedChild.pid, startTime: refusedChild.bindStart ?? null, netns: refusedChild.selfNetns ?? null, attemptedTuple: { host: refusedChild.host ?? null, port }, errno: ev.errno ?? null, exit: selfExit ? { code: selfExit.code, signal: selfExit.signalCode ?? null } : null }
      : null,
    incumbent: incListen
      ? { pid: incListen.pid, role: incListen.role, startTime: incPre ? (incPre.bindStart ?? null) : null, netns: incPre ? (incPre.selfNetns ?? null) : null, localTuple: { host: incListen.actualHost ?? null, port }, closedBeforeRefusal: incClose === true ? true : (incClose === false ? false : 'unknown') }
      : null,
    socketInodeIncumbent: 'unknown — never captured in-stream; live only if the holder survived to audit time',
    fdJoinIncumbent: 'unknown — same condition as socketInodeIncumbent',
    ordering: { incumbentListenMonoNs: incListen?.monoNs ?? null, refusedBindErrorMonoNs: ev.monoNs ?? null },
    lagBoundMs: incListen && ev.monoNs ? Number(((ev.monoNs - incListen.monoNs) / 1e6).toFixed(3)) : null,
  };
  identity.completeness = {
    refusedChildComplete: !!(identity.refusedChild && identity.refusedChild.startTime !== null && identity.refusedChild.errno && identity.refusedChild.exit && identity.refusedChild.netns !== null),
    /* sealed active-identity bar (160-CONTRACTS FLK-03): pid+starttime+inode+fdJoin+netns
     * for the incumbent — stream reconstruction can never supply inode+fdJoin. */
    incumbentComplete: false,
    unknowns: ['socketInodeIncumbent', 'fdJoinIncumbent'],
  };
  return identity;
}

async function classifyLoadedRun(runId, cell, intent, outcome, problems, cellLines) {
  const stdoutRef = (outcome.rawRefs ?? []).find((r) => r.path.endsWith('stdout.log'));
  const stderrRef = (outcome.rawRefs ?? []).find((r) => r.path.endsWith('stderr.log'));
  const stdoutText = stdoutRef && fs.existsSync(stdoutRef.path) ? fs.readFileSync(stdoutRef.path, 'utf8') : '';
  const stderrText = stderrRef && fs.existsSync(stderrRef.path) ? fs.readFileSync(stderrRef.path, 'utf8') : '';
  const summary = parseSuiteSummary(stdoutText);
  const surfacedEaddr = /EADDRINUSE/.test(stdoutText) || /EADDRINUSE/.test(stderrText);
  const events = traceEventsFromRawRefs(outcome.rawRefs);
  const bindErrors = events.filter((e) => e.event === 'bind-error' && e.errno === 'EADDRINUSE');
  const classified = bindErrors.map((ev) => ({ ev, ...classifyBindError(ev, events) }));
  const candidates = classified.filter((c) => !c.designedOccupiedControl);
  const designed = classified.filter((c) => c.designedOccupiedControl);

  let classification = 'green-negative-normal';
  if (candidates.length > 0 || (surfacedEaddr && (outcome.exitCode ?? 0) !== 0)) {
    classification = 'candidate-red';
  } else if (designed.length > 0) {
    classification = 'designed-control-only';
  }

  /* C2-L: concurrency probe is valid ONLY with measured boot-window intersection
   * of the two DISTINCT target workers (155 cycle-2 method). */
  if (cell === 'C2-L') {
    const workerBoots = new Map();
    for (const e of events) {
      if (e.role === 'worker' && e.event === 'preload-boot'
        && (e.argv1Basename === 'groups-config-api.test.mjs' || e.argv1Basename === 'group-mappings-api.test.mjs')) {
        workerBoots.set(e.pid, { file: e.argv1Basename, start: null, end: null });
      }
    }
    for (const e of events) {
      const w = workerBoots.get(e.ppid);
      if (!w) continue;
      if (e.role === 'child' && e.event === 'pre-bind') { if (w.start === null || e.monoNs < w.start) w.start = e.monoNs; }
      if (w.end === null || e.monoNs > w.end) w.end = e.monoNs;
    }
    const groups = [...workerBoots.entries()].filter(([, v]) => v.file === 'groups-config-api.test.mjs');
    const mappings = [...workerBoots.entries()].filter(([, v]) => v.file === 'group-mappings-api.test.mjs');
    const distinct = groups.length === 1 && mappings.length === 1 && groups[0][0] !== mappings[0][0];
    let overlap = null;
    if (distinct) {
      const a = groups[0][1]; const b = mappings[0][1];
      const lo = Math.max(a.start, b.start); const hi = Math.min(a.end, b.end);
      overlap = { intersects: hi > lo, windowMonoNs: { lo, hi }, workers: { groupsConfig: { pid: groups[0][0], ...a }, groupMappings: { pid: mappings[0][0], ...b } } };
    }
    if (!distinct || !overlap || !overlap.intersects) {
      problems.push(`C2-L concurrency validity: distinct target workers joined by pid/parent+source with INTERSECTING measured boot intervals not proven (distinct=${distinct}, overlap=${JSON.stringify(overlap)}) — cell is invalid, not a negative`);
    } else {
      cellLines.push(`    C2-L overlap: groups-config worker ${overlap.workers.groupsConfig.pid} vs group-mappings worker ${overlap.workers.groupMappings.pid} — boot windows INTERSECT on the same monotonic clock (${JSON.stringify(overlap.windowMonoNs)})`);
    }
  }

  if (classification === 'candidate-red') {
    for (const c of candidates) {
      const identity = candidateRedIdentity(c.ev, events);
      cellLines.push(`    CANDIDATE RED port=${c.ev.attemptedPort} — identity completeness recorded with explicit unknowns: ${JSON.stringify(identity.completeness.unknowns)}`);
      if (identity.completeness.incumbentComplete !== true) {
        cellLines.push('    STOP BAR (predeclared): candidate red WITHOUT the complete active-identity join (socket inode + fd join unknown post-mortem) — NOT a qualifying red; requires immediate owner review');
      }
    }
  }

  /* unknowns are recorded, never silently zeroed */
  const unknowns = [];
  if (!stdoutRef) unknowns.push('stdout raw ref missing');
  if (outcome.watchdogFired) unknowns.push('watchdog fired — run terminated at the sealed cap');
  if (summary.tests === undefined) unknowns.push('runner summary counts not parseable from stdout');

  cellLines.push(`  ${cell} runId=${runId}: exit=${outcome.exitCode} signal=${outcome.signal ?? 'none'} elapsedMs=${outcome.elapsedMs} classification=${classification}`);
  if (Object.keys(summary).length) cellLines.push(`    summary: ${JSON.stringify(summary)}`);
  cellLines.push(`    bind-errors: ${bindErrors.length} (designed occupied controls: ${designed.length}, candidates: ${candidates.length}); surfaced EADDRINUSE in output: ${surfacedEaddr}`);
  if (unknowns.length) cellLines.push(`    unknowns (recorded, not zeroed): ${JSON.stringify(unknowns)}`);
  return classification;
}

function classifyIsolateRun(runId, cell, outcome, problems, cellLines) {
  const stdoutRef = (outcome.rawRefs ?? []).find((r) => r.path.endsWith('stdout.log'));
  const tap = stdoutRef && fs.existsSync(stdoutRef.path) ? fs.readFileSync(stdoutRef.path, 'utf8') : '';
  const NAME_SUB = 'dead-mapping survival: the mapping row SURVIVES workspace deletion';
  const okRe = /^ok\s+\d+\s+-?\s*(.*)$/gm;
  let okMatches = 0; let m; let okLine = null;
  while ((m = okRe.exec(tap)) !== null) {
    if (m[1] && m[1].replace(/\s*#.*$/, '').includes(NAME_SUB)) { okMatches += 1; okLine = m[0].trim(); }
  }
  const notOkNamed = (tap.match(/^not ok\s+\d+.*dead-mapping survival/gm) ?? []).length;
  const skippedNamed = okLine !== null && /#\s*SKIP/i.test(okLine);
  const summary = parseSuiteSummary(tap);
  const problemsHere = [];
  if (okMatches !== 1) problemsHere.push(`named case has ${okMatches} ok TAP lines — must be exactly once (no wrapper-only, no zero-match green)`);
  if (notOkNamed !== 0) problemsHere.push('named case has a not-ok (failing) TAP result');
  if (skippedNamed) problemsHere.push('named case result carries # SKIP — not an execution');
  if (summary.fail !== undefined && summary.fail !== 0) problemsHere.push(`TAP fail count ${summary.fail}`);
  let classification;
  if (problemsHere.length > 0) {
    classification = 'invalid-isolate';
    problems.push(`${cell}: isolate selection validation FAILED — ${problemsHere.join('; ')}`);
  } else {
    classification = 'isolate-green-exact';
  }
  cellLines.push(`  ${cell} runId=${runId}: exit=${outcome.exitCode} signal=${outcome.signal ?? 'none'} elapsedMs=${outcome.elapsedMs} classification=${classification} namedOkLines=${okMatches} notOkNamed=${notOkNamed} summary=${JSON.stringify(summary)}`);
  return classification;
}

async function auditHunt(cellFilter) {
  const problems = [];
  const cellLines = [];
  const pre = await pinnedSourceState();
  if (!pre.ok) problems.push(`pinned-source gate fails at audit time: ${JSON.stringify({ pinIsAncestor: pre.pinIsAncestor, seamCleanVsPin: pre.seamCleanVsPin, dirtyNonPlanning: pre.dirtyNonPlanning })}`);

  const data = huntLedger();
  if (data.missing || data.rows.length === 0) {
    console.log(`AUDIT_HUNT_NOT_RUN — no sealed hunt ledger data exists yet (${HUNT})`);
    console.log('  honest absence: no hunt cell has been launched; nothing is counted or credited');
    process.exit(0);
  }
  if (data.corrupt) problems.push('hunt ledger has a corrupt (non-JSON) line');

  const intents = data.rows.filter((r) => r.kind === 'hunt-intent');
  const outcomes = data.rows.filter((r) => r.kind === 'hunt-outcome');
  if (data.rows.some((r) => r.kind !== 'hunt-intent' && r.kind !== 'hunt-outcome')) problems.push('hunt ledger contains unknown row kinds');
  if (intents.length !== new Set(intents.map((r) => r.runId)).size) problems.push('duplicate runId in hunt intents');
  if (intents.length !== new Set(intents.map((r) => r.cell)).size) problems.push('a cell was launched more than once — never repeat a cell');

  const loadedUsed = intents.filter((r) => r.slotClass === 'loaded').length;
  const isolatesUsed = intents.filter((r) => r.slotClass === 'isolate').length;
  if (loadedUsed > LOADED_CAP) problems.push(`budget breach: ${loadedUsed} loaded slots > cap ${LOADED_CAP}`);
  if (isolatesUsed > ISOLATE_CAP) problems.push(`budget breach: ${isolatesUsed} isolates > cap ${ISOLATE_CAP}`);

  /* ordering: each outcome must have a prior intent (P5), every intent an outcome */
  const pairs = [];
  for (const o of outcomes) {
    const i = intents.find((x) => x.runId === o.runId);
    if (!i) { problems.push(`hunt outcome without prior intent: runId=${o.runId}`); continue; }
    pairs.push({ intent: i, outcome: o });
  }
  for (const i of intents) {
    if (!outcomes.some((o) => o.runId === i.runId)) {
      if (!cellFilter || i.cell === cellFilter) {
        problems.push(`hunt intent without post-drain outcome (unaccounted slot): runId=${i.runId} cell=${i.cell}`);
      }
    }
  }

  const sealedRecipes = parseSealedRecipes();
  if (!sealedRecipes) problems.push('could not parse SEALED_RECIPES from immutable driver.mjs');
  const classifications = {};
  for (const { intent, outcome } of pairs) {
    if (cellFilter && intent.cell !== cellFilter) continue;
    if (outcome.exitCode === undefined && outcome.signal === undefined) problems.push(`${intent.cell}: outcome lacks both exitCode and signal — true exit not retained`);
    if (!Array.isArray(outcome.rawRefs) || outcome.rawRefs.length === 0) problems.push(`${intent.cell}: outcome has no raw artifact refs`);
    else {
      for (const ref of outcome.rawRefs) {
        if (!ref.path || !ref.sha256) { problems.push(`${intent.cell}: malformed raw ref ${JSON.stringify(ref).slice(0, 80)}`); continue; }
        const live = fileDigest(ref.path);
        if (live === null) problems.push(`${intent.cell}: raw artifact missing: ${ref.path}`);
        else if (live !== ref.sha256) problems.push(`${intent.cell}: raw artifact hash mismatch: ${ref.path}`);
      }
    }
    const sealed = sealedRecipes[intent.recipe];
    if (!sealed) problems.push(`${intent.cell}: recipe ${intent.recipe} not found in sealed SEALED_RECIPES`);
    else {
      if (JSON.stringify(intent.argv) !== JSON.stringify(sealed.argv)) problems.push(`${intent.cell}: launched argv deviates from the sealed recipe — ${JSON.stringify(intent.argv)}`);
      if (intent.watchdogMs !== sealed.watchdogMs) problems.push(`${intent.cell}: watchdog deviates from the sealed cap`);
    }

    if (intent.slotClass === 'loaded') {
      classifications[intent.cell] = await classifyLoadedRun(intent.runId, intent.cell, intent, outcome, problems, cellLines);
    } else {
      classifications[intent.cell] = classifyIsolateRun(intent.runId, intent.cell, outcome, problems, cellLines);
    }
  }

  if (problems.length > 0) {
    console.log('AUDIT_HUNT_FAILED');
    for (const p of problems) console.log(`  FAIL ${p}`);
    for (const l of cellLines) console.log(l);
    process.exit(1);
  }
  if (cellFilter) {
    console.log(`AUDIT_HUNT_OK (cell ${cellFilter}) — intent/outcome linked, raw hashes re-verified, pinned source ${pre.treeHead?.slice(0, 12)}, argv+watchdog match the sealed recipe`);
  } else {
    console.log('AUDIT_HUNT_OK — every launched slot fully accounted (intent+outcome, raw hashes re-verified, sealed argv/watchdog, budget caps, no repeats)');
  }
  for (const l of cellLines) console.log(l);
  console.log(`  slots: loaded ${loadedUsed}/${LOADED_CAP}, isolates ${isolatesUsed}/${ISOLATE_CAP}; unrun sealed cells remain explicit in 162-DIAGNOSIS.md`);
  process.exit(0);
}

/* ----------------------- route stages ----------------------- */

function routeReceipts() {
  const data = readJsonl(MANIFEST);
  if (data.missing || data.corrupt) return [];
  return data.rows.filter((r) => r.kind === 'route-receipt');
}

function validateRouteReceipt(r, requireProceed, problems) {
  if (!ROUTE_DECISIONS.includes(r.decision)) problems.push(`route decision outside the sealed set: ${r.decision}`);
  if (!r.decidedBy || typeof r.decidedBy !== 'string') problems.push('route receipt lacks an attributable owner (decidedBy)');
  if (!r.decidedAt || Number.isNaN(Date.parse(r.decidedAt))) problems.push('route receipt lacks a valid decidedAt timestamp');
  if (!r.verbatimResponse || typeof r.verbatimResponse !== 'string' || r.verbatimResponse.length < 1) problems.push('route receipt lacks the verbatim owner response');
  const liveDiag = fileDigest(DIAGNOSIS);
  if (!liveDiag) problems.push('162-DIAGNOSIS.md missing — route cannot join a diagnosis hash');
  else if (r.diagnosisSha256 !== liveDiag) problems.push(`route diagnosis hash does not match the live diagnosis (row=${r.diagnosisSha256} live=${liveDiag})`);
  if (r.decision === 'proceed-measured') {
    const huntData = huntLedger();
    if (huntData.missing || huntData.rows.length === 0) problems.push('proceed-measured route lacks hunt ledger evidence');
    if (r.requiredEvidence !== 'qualifying-red') problems.push('proceed-measured route must cite requiredEvidence=qualifying-red');
  }
  if (r.decision === 'proceed-branch-a' && !r.branchARecord) problems.push('proceed-branch-a route lacks the branch-A record (undetermined fields, P7 unresolved, SC1 unmet)');
  if (r.decision === 'stop-branch-b' && !r.jointReceipt) problems.push('stop-branch-b route lacks the joint owner receipt (D-10) for the no-fix disposition');
  if (requireProceed && !['proceed-measured', 'proceed-branch-a'].includes(r.decision)) {
    problems.push(`--require-proceed: recorded route is ${r.decision} — later waves stay locked`);
  }
}

function auditRoute() {
  const receipts = routeReceipts();
  if (receipts.length === 0) {
    console.log(`AUDIT_ROUTE_NOT_RUN — no route receipt exists yet (owner decision pending; manifest ${MANIFEST})`);
    process.exit(0);
  }
  const problems = [];
  const latest = receipts[receipts.length - 1];
  validateRouteReceipt(latest, false, problems);
  if (problems.length > 0) {
    console.log('AUDIT_ROUTE_FAILED');
    for (const p of problems) console.log(`  FAIL ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_ROUTE_OK — route=${latest.decision} decidedBy=${latest.decidedBy} at=${latest.decidedAt} diagnosisSha256=${(latest.diagnosisSha256 ?? '').slice(0, 12)}`);
  process.exit(0);
}

function auditRouteRequireProceed() {
  const receipts = routeReceipts();
  if (receipts.length === 0) {
    console.log(`AUDIT_ROUTE_BLOCKED — no route receipt exists (${MANIFEST}); Waves 3–5 stay locked`);
    process.exit(1);
  }
  const problems = [];
  const latest = receipts[receipts.length - 1];
  validateRouteReceipt(latest, true, problems);
  if (problems.length > 0) {
    console.log('AUDIT_ROUTE_BLOCKED');
    for (const p of problems) console.log(`  FAIL ${p}`);
    process.exit(1);
  }
  console.log(`AUDIT_ROUTE_PROCEED_OK — proceed route (${latest.decision}) recorded by ${latest.decidedBy} at ${latest.decidedAt}; Waves 3–5 unlocked against diagnosis ${(latest.diagnosisSha256 ?? '').slice(0, 12)}`);
  process.exit(0);
}
