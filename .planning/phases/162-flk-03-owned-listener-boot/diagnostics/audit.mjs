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
 *     proof | gate | closure. Only `calibration` is populated in Plan 162-01.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const AUDIT_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(AUDIT_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const CALIBRATION = path.join(EVIDENCE_DIR, 'calibration.jsonl');
const FROZEN = path.join(EVIDENCE_DIR, 'frozen-digests.json');
const MANIFEST = path.join(EVIDENCE_DIR, '162-EVIDENCE-MANIFEST.jsonl');
const DRIVER_PATH = path.join(DIAG_DIR, 'driver.mjs');
const CAPTURE_PATH = path.join(DIAG_DIR, 'capture.mjs');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = (p) => { try { return sha256(fs.readFileSync(p)); } catch { return null; } };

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
  if (stage === 'route' && args.includes('--require-proceed')) return auditRouteRequireProceed();
  /* scaffolded stages — later waves add their writing slices and tighten these audits */
  const ledger = {
    hunt: path.join(EVIDENCE_DIR, 'hunt.jsonl'),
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
  for (const [k, v] of Object.entries(live)) {
    if (frozen[k] !== v) problems.push(`frozen digest mismatch for ${k}: frozen=${frozen[k]} live=${v}`);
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
  console.log(`  digests: driver=${live.driverSha256.slice(0, 12)} capture=${live.captureSha256.slice(0, 12)} audit=${live.auditSha256.slice(0, 12)} (match frozen)`);
  console.log(`  source pin: ${frozen.sourcePin} (ancestor-of-head, seam-clean, tree-clean at freeze)`);
  for (const [control, v] of controls) {
    console.log(`  ${control}: verdict=${v.outcome.verdict} runId=${v.outcome.runId} rawRefs=${v.outcome.rawRefs.length} (hashes re-verified) unknowns=${(v.outcome.unknowns ?? []).length}`);
  }
  process.exit(0);
}

/* ----------------------- route --require-proceed ----------------------- */

function auditRouteRequireProceed() {
  const routeLedger = path.join(EVIDENCE_DIR, 'route.jsonl');
  const data = readJsonl(routeLedger);
  if (data.missing || data.rows.length === 0) {
    console.log(`AUDIT_ROUTE_NOT_RUN — no route ledger exists yet (${routeLedger})`);
    process.exit(0);
  }
  const proceed = data.rows.find((r) => r.kind === 'route' && r.decision === 'proceed' && r.decidedBy && r.sha);
  if (!proceed) {
    console.log('AUDIT_ROUTE_BLOCKED — route ledger exists but carries no owner-signed proceed decision');
    process.exit(1);
  }
  console.log(`AUDIT_ROUTE_PROCEED_OK — proceed recorded by ${proceed.decidedBy} at ${proceed.wall ?? 'unknown time'}`);
  process.exit(0);
}
