#!/usr/bin/env node
/* flk03-audit.mjs — Phase 177 read-only hunt-ledger validator.
 *
 * Byte copy of the Phase 174 validator (same proof-gate checks, same budget
 * caps, same retry-marker scan) with the LEDGER path re-pointed to the Phase
 * 177 ledger: 177-evidence/hunt.jsonl.
 * Mirrors the sealed proof-gate checks (scripts/qualify/proof-gate.mjs:109
 * RETRY_MARKERS and the dup-(cohort,slot) refusal at :354) plus the Phase 162
 * audit.mjs hunt-stage logic (:436-519) over evidence/hunt.jsonl. It imports
 * ONLY node: built-ins, lives under diagnostics/ (never test/ — it does not
 * join the suite count), and WRITES NOTHING.
 *
 * Verdicts: AUDIT_HUNT_OK (exit 0) / AUDIT_HUNT_FAILED (exit 1) /
 * AUDIT_HUNT_NOT_RUN (exit 0 — honest absence, never silently OK).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const HERE = dirname(fileURLToPath(import.meta.url));
const PHASE = resolve(HERE, '..');
const LEDGER = resolve(PHASE, 'hunt.jsonl');

/* Source of truth: scripts/qualify/proof-gate.mjs:109 */
const RETRY_MARKERS = ['replaced', 'retryOf', 'retry', 'relaunch'];

/* Budget from 174-PREDECLARATION.md §1: loadedCap 2 + isolatesCap 11 = 13 cells. */
const LOADED_CAP = 2;
const ISOLATE_CAP = 11;

/* Allowed kinds. `hunt-ledger-correction` is an append-only amendment row:
 * it reclassifies rows WRONGLY written as hunt-intent/hunt-outcome into
 * `hunt-diagnostic` (mirroring proof-gate's lane vocabulary, where
 * diagnosis rows are marker-scanned but never enter a slot denominator).
 * It can never DELETE a row — originals stay on disk, hashed in the row. */
const KINDS = new Set(['hunt-intent', 'hunt-outcome', 'hunt-ledger-correction']);
const RECLASS_TARGETS = new Set(['hunt-diagnostic']);

const INTENT_KEYS = ['kind', 'runId', 'cell', 'recipe', 'slotClass', 'argv', 'watchdogMs',
  'attempt', 'sourcePin', 'seamCleanVsPin', 'budget', 'rawDir', 'wall'];
const OUTCOME_KEYS = ['kind', 'runId', 'cell', 'exitCode', 'signal', 'watchdogFired',
  'watchdogMs', 'elapsedMs', 'stdoutBytes', 'stderrBytes', 'rawRefs', 'drainedWall'];

const problems = [];
const lines = [];

function readJsonl(file) {
  if (!existsSync(file)) return { missing: true, corrupt: false, rows: [], texts: [] };
  const text = readFileSync(file, 'utf8');
  const rawLines = text.split('\n').filter((l) => l.trim().length > 0);
  const rows = [];
  const texts = [];
  let corrupt = false;
  for (const l of rawLines) {
    try {
      rows.push(JSON.parse(l));
      texts.push(l);
    } catch {
      corrupt = true;
      texts.push(l);
    }
  }
  return { missing: false, corrupt, rows, texts };
}

function fileDigest(p) {
  try {
    const buf = readFileSync(p);
    return { sha256: createHash('sha256').update(buf).digest('hex'), bytes: statSync(p).size };
  } catch {
    return null;
  }
}

function fail(msg) {
  problems.push(msg);
}

const data = readJsonl(LEDGER);
if (data.missing || data.rows.length === 0) {
  console.log('AUDIT_HUNT_NOT_RUN — no hunt ledger data exists yet (evidence/hunt.jsonl absent/empty)');
  console.log('  honest absence: no hunt cell has been launched; nothing is counted or credited');
  process.exit(0);
}
if (data.corrupt) fail('hunt ledger has a corrupt (non-JSON) line');

const rows = data.rows;
const corrections = rows.filter((r) => r.kind === 'hunt-ledger-correction');
const reclassified = new Set();
for (const c of corrections) {
  for (const k of ['kind', 'targetRunId', 'reclassifyTo', 'reason', 'originalLineSha256', 'at']) {
    if (!(k in c)) fail(`correction row dropped column: ${k}`);
  }
  if (!RECLASS_TARGETS.has(c.reclassifyTo)) fail(`correction row targets an unknown kind: ${String(c.reclassifyTo)}`);
  const conflicting = corrections.some((c2) => c2 !== c && c2.targetRunId === c.targetRunId && c2.reclassifyTo !== c.reclassifyTo);
  if (conflicting) fail(`conflicting reclassify targets for runId=${c.targetRunId}`);
  reclassified.add(c.targetRunId);
}
const intents = rows.filter((r) => r.kind === 'hunt-intent' && !reclassified.has(r.runId));
const outcomes = rows.filter((r) => r.kind === 'hunt-outcome' && !reclassified.has(r.runId));

/* kinds */
for (const r of rows) {
  if (!KINDS.has(r.kind)) fail(`unknown row kind: ${String(r.kind)}`);
}
/* correction rows must name rows that actually exist in the ledger */
for (const c of corrections) {
  const named = rows.some((r) => (r.kind === 'hunt-intent' || r.kind === 'hunt-outcome') && r.runId === c.targetRunId);
  if (!named) fail(`correction names an unknown runId: ${c.targetRunId}`);
}

/* column completeness (dropped column = FAILED) */
for (const i of intents) {
  for (const k of INTENT_KEYS) if (!(k in i)) fail(`intent ${i.runId ?? '?'} dropped column: ${k}`);
}
for (const o of outcomes) {
  for (const k of OUTCOME_KEYS) if (!(k in o)) fail(`outcome ${o.runId ?? '?'} dropped column: ${k}`);
}

/* unique runId; no duplicate (slotClass, cell) across intents */
if (intents.length !== new Set(intents.map((r) => r.runId)).size) fail('duplicate runId in hunt intents');
const slotSeen = new Set();
for (const i of intents) {
  const key = `${i.slotClass}#${i.cell}`;
  if (slotSeen.has(key)) fail(`a (${i.slotClass}, ${i.cell}) slot is recorded more than once — a retried or replaced slot rewrites history`);
  slotSeen.add(key);
}

/* retry markers: mirror proof-gate.mjs:109 — scan raw JSON text AND attempt field */
for (let n = 0; n < data.texts.length; n += 1) {
  const text = data.texts[n];
  for (const marker of RETRY_MARKERS) {
    if (text.includes(`"${marker}"`)) fail(`retry marker "${marker}" in ledger line ${n + 1}`);
  }
}
for (const r of rows) {
  if (r.attempt !== undefined && r.attempt !== 1) fail(`${r.kind} ${r.runId}: attempt=${r.attempt} — attempt must always be 1 (a retry rewrites history)`);
}

/* budget: 174-PREDECLARATION.md §1 (loadedCap 2, isolatesCap 11) */
const loadedUsed = intents.filter((r) => r.slotClass === 'loaded').length;
const isolatesUsed = intents.filter((r) => r.slotClass === 'isolate').length;
if (loadedUsed > LOADED_CAP) fail(`budget breach: ${loadedUsed} loaded slots > cap ${LOADED_CAP}`);
if (isolatesUsed > ISOLATE_CAP) fail(`budget breach: ${isolatesUsed} isolates > cap ${ISOLATE_CAP}`);
if (intents.length > LOADED_CAP + ISOLATE_CAP) fail(`budget breach: ${intents.length} total intents > 13 cells`);

/* pairing: every outcome has a prior intent; every intent a later outcome */
const outcomeByRun = new Map();
for (const o of outcomes) {
  const i = intents.find((x) => x.runId === o.runId);
  if (!i) fail(`hunt outcome without prior intent: runId=${o.runId}`);
  else outcomeByRun.set(o.runId, { intent: i, outcome: o });
}
for (const i of intents) {
  if (!outcomes.some((o) => o.runId === i.runId)) {
    /* honest partial only if the ledger ends exactly at budget */
    if (intents.length === LOADED_CAP + ISOLATE_CAP) {
      lines.push(`  HONEST_PARTIAL ${i.cell}: intent without outcome; ledger is at budget (${intents.length}/13) — recorded, not hidden`);
    } else {
      fail(`hunt intent without post-drain outcome (unaccounted slot): runId=${i.runId} cell=${i.cell}`);
    }
  }
}

/* raw refs: re-hash every on-disk artifact */
for (const { intent, outcome } of outcomeByRun.values()) {
  if (outcome.exitCode === undefined && outcome.signal === undefined) {
    fail(`${intent.cell}: outcome lacks both exitCode and signal — true exit not retained`);
  }
  if (!Array.isArray(outcome.rawRefs) || outcome.rawRefs.length === 0) {
    fail(`${intent.cell}: outcome has no raw artifact refs`);
  } else {
    for (const ref of outcome.rawRefs) {
      if (!ref.path || !ref.sha256) { fail(`${intent.cell}: malformed raw ref ${JSON.stringify(ref).slice(0, 80)}`); continue; }
      const live = fileDigest(ref.path);
      if (live === null) fail(`${intent.cell}: raw artifact missing: ${ref.path}`);
      else if (live.sha256 !== ref.sha256) fail(`${intent.cell}: raw artifact hash mismatch: ${ref.path}`);
      else if (typeof ref.bytes === 'number' && live.bytes !== ref.bytes) fail(`${intent.cell}: raw artifact byte-count mismatch: ${ref.path}`);
    }
  }
  lines.push(`  ${intent.cell} [${intent.slotClass}] exit=${outcome.exitCode} signal=${outcome.signal} watchdogFired=${outcome.watchdogFired} elapsedMs=${outcome.elapsedMs} rawRefs=${outcome.rawRefs?.length ?? 0}`);
}

/* reclassified (hunt-diagnostic) rows: excluded from budgets/pairing, but still
 * marker-scanned (the global scan above) and their raw hashes still verified. */
for (const r of rows) {
  if (!reclassified.has(r.runId)) continue;
  if (Array.isArray(r.rawRefs)) {
    for (const ref of r.rawRefs) {
      if (!ref.path || !ref.sha256) { fail(`diagnostic ${r.runId}: malformed raw ref`); continue; }
      const live = fileDigest(ref.path);
      if (live === null) fail(`diagnostic ${r.runId}: raw artifact missing: ${ref.path}`);
      else if (live.sha256 !== ref.sha256) fail(`diagnostic ${r.runId}: raw artifact hash mismatch: ${ref.path}`);
    }
  }
}
/* correction rows: each originalLineSha256 must match an actual ledger line
 * (proof the corrected originals are still on disk, untouched). */
for (const c of corrections) {
  const hashes = Array.isArray(c.originalLineSha256) ? c.originalLineSha256 : [];
  for (const h of hashes) {
    if (!data.texts.some((t) => createHash('sha256').update(t).digest('hex') === h)) {
      fail(`correction originalLineSha256 does not match any ledger line: ${h}`);
    }
  }
  lines.push(`  DIAGNOSTIC ${c.targetRunId}: reclassified to ${c.reclassifyTo} — ${c.reason}`);
}

if (problems.length > 0) {
  console.log('AUDIT_HUNT_FAILED');
  for (const p of problems) console.log(`  FAIL ${p}`);
  for (const l of lines) console.log(l);
  process.exit(1);
}
console.log('AUDIT_HUNT_OK — every launched slot fully accounted (intent+outcome, raw hashes re-verified, budget caps, no repeats, no retry markers, no dropped columns)');
for (const l of lines) console.log(l);
console.log(`  slots: loaded ${loadedUsed}/${LOADED_CAP}, isolates ${isolatesUsed}/${ISOLATE_CAP}`);
process.exit(0);
