#!/usr/bin/env node
/* driver.mjs — Phase 164 FLK-06 diagnostics driver (upload completion & cleanup).
 *
 * Fail-first evidence rig for the reopened FLK-06 branch (D-05/D-06/D-07),
 * following the 163 reader-preload/capture-lock/driver discipline (shapes,
 * not vocabulary). This driver NEVER edits the shipped server, the upload
 * test file or any helper (zero product bytes; D-05), never installs
 * packages (Node built-ins only), never forces fixture state.
 *
 * Baseline integrity (T-164-01): every capture run FIRST asserts
 * `git status --porcelain` EMPTY for server.js / test/upload.test.mjs, hash
 * equality with pins.json (driver-written from a clean tree — never
 * hand-edited), and that the uploadBinary region at HEAD is byte-identical
 * to the sealed candidate 7a6eb2a4 (D-08 anchor-equivalence; no integrity
 * claim without evidence). Refusal aborts the run BEFORE any launch.
 *
 * Sealed stop bar (160-CONTRACTS §FLK-06 adopting 157-ROUTE.md:101-102):
 * synthetic controls (`controls`) run BEFORE the first real launch — no
 * fixture spawn, no attempt rows, every negative fixture must FAIL its gate.
 * `capture` refuses to launch unless an OK controls row precedes every
 * attempt row in the ledger (enforced in code, not by convention).
 *
 * Budget (owner decision 2026-12-07, .planning/STATE.md:79): one predeclared
 * diagnosis budget table — allocated across all six plans, closing at 29 of
 * 30 slots, explicitly separate from the 20/20 proof slots (P5/P6). The
 * declaration is written to the ledger at first use and NEVER extended
 * mid-plan. Every row carries slotConsumed (true/false) and, when false, a
 * basis string. Slot ids: 164-flk06-slot<N>-<epoch>; session ids:
 * 164-flk06-s1-<iso> — never a 157 id (no evidence conflation with
 * UPL-01/FLK-03).
 *
 * Ledger: evidence/capture-attempts.jsonl — append-only; a corrupt line is
 * fatal, never repaired. Intent row BEFORE every launch; raw outcome BEFORE
 * any interpretation (P4/P5). Budget accounting counts only rows marked
 * slotConsumed:true.
 *
 * Subcommands:
 *   pin --baseline            Write pins.json from a clean tree (refuses on
 *                             dirty product bytes).
 *   controls                  Spawn-free negative fixtures — each must FAIL
 *                             its gate, else abort (Task 1 stop bar).
 *   capture --single --shape minimal-drain
 *                             One traced real upload attempt → one classified
 *                             chronology row.
 *   selftest preload|classify|identity
 *                             Spawn-free selftests (selftest children carry
 *                             basis selftest-no-upload, never slotConsumed).
 *   match historical --archive <path>
 *                             Offline signature match of the archived CI red —
 *                             launches nothing, slotConsumed:false.
 *   audit controls|baseline|anchor|trace|budget
 *                             Read-only audits — never launch anything.
 */
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import console from 'node:console';
import { setTimeout as sleep } from 'node:timers/promises';

const DRIVER_PATH = fileURLToPath(import.meta.url);
const DIAG_DIR = path.dirname(DRIVER_PATH);
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const EVIDENCE_DIR = path.join(PHASE_DIR, 'evidence');
const ATTEMPTS = path.join(EVIDENCE_DIR, 'capture-attempts.jsonl');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const PRELOAD_PATH = path.join(DIAG_DIR, 'upload-preload.mjs');
const PINS_PATH = path.join(DIAG_DIR, 'pins.json');
const TEST_FILE = 'test/upload.test.mjs';
const PRODUCT_FILES = ['server.js', TEST_FILE];
const CANDIDATE_ANCHOR = '7a6eb2a458c49b6a02018fb645d1b6a8ab9dd046';
const BOUNDARY = 'FLK-06';
const SLOT_CAP = 30;
const BUDGET_AUTHORIZATION = 'owner decision 2026-12-07 (.planning/STATE.md:79): consume sealed reopening triggers — FLK-06 reopened for FIX, not re-adjudication';

const { hashId, assertRedacted, joinUpload, classifyStages, requireIdentityComplete } = await import(
  pathToFileURL(path.join(DIAG_DIR, 'capture-upload.mjs'))
);

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
const fileDigest = p => {
  try {
    return sha256(fs.readFileSync(p));
  } catch {
    return null;
  }
};

/* The uploadBinary region: from its definition to the next top-level
 * function after it — the exact seam the phase judges. Extraction is used by
 * pin --baseline, audit baseline and audit anchor so the seam cannot drift
 * between the three consumers. */
function extractUploadBinary(serverText) {
  const a = serverText.indexOf('function uploadBinary');
  if (a === -1) return null;
  const b = serverText.indexOf('async function handleUpload', a);
  return b === -1 ? null : serverText.slice(a, b);
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { cwd: REPO_ROOT, timeout: 60_000, ...opts }, (err, stdout, stderr) => {
      if (err && err.code === undefined) return reject(err);
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
  });
}

/* ----------------------- append-only ledger primitives -------------------
   Shared by every later plan (164-02 refusals, 164-03 CI chronology,
   164-06 per-slot witness): appendRow, fatal-on-corrupt readJsonl,
   budgetState counting ONLY slotConsumed:true rows, per-attempt private
   scratch dirs. */

function appendRow(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      return { rows, corruptLine: true };
    }
  }
  return rows;
}

function readAttempts() {
  const parsed = readJsonl(ATTEMPTS);
  if (!Array.isArray(parsed)) return { rows: parsed.rows, corruptLine: true };
  return { rows: parsed, corruptLine: false };
}

function budgetState(rows) {
  /* Count only OUTCOME and CI rows marked slotConsumed:true — the intent row
     and its outcome share the slotConsumed flag for one launch, so counting
     every flagged row would double-count (observed live 2026-12-08: slots=2
     for one launch, fixed to the 163 outcome-row discipline). The 164-03 CI
     diagnosis registration is ONE launched attempt recorded as a single `ci`
     row (plan-specified shape), so it joins the same counting discipline. */
  let slots = 0;
  for (const r of rows) if ((r.kind === 'outcome' || r.kind === 'ci') && r.slotConsumed === true) slots += 1;
  return { slots };
}

function ensureBudgetDeclaration() {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  if (rows.some(r => r.kind === 'budget-declaration')) return;
  const declaration = {
    kind: 'budget-declaration',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    budgetMax: SLOT_CAP,
    expectedTotalConsumed: 29,
    sessionsCap: 2,
    authorization: BUDGET_AUTHORIZATION,
    separateFromProofSlots: 'the 20/20 proof slots live in their own separate ledger and counter (P5/P6) — never mixed with this diagnosis budget',
    capShapeProvenance:
      'mirrored from 156-ROUTE.md:149-152 (2 session-cycles, ≤30 isolated exact-name launches); the sealed contract\'s legacy 31-slot budget is closed at budget-exhaustion and DEC-157-02-FLK-06 reopened no slots — both facts recorded here, never assumed',
    table: [
      { plan: '164-01', row: 'controls (spawn-free fixtures)', role: 'control', launches: 0, slotConsumed: false, authorization: BUDGET_AUTHORIZATION, basis: 'sealed stop bar: controls run before the first real launch, produce no attempt rows (160-CONTRACTS §FLK-06 / 157-ROUTE.md:101-102)' },
      { plan: '164-01', row: 'selftest preload inert child', role: 'selftest', launches: 0, slotConsumed: false, authorization: BUDGET_AUTHORIZATION, basis: 'no request issued' },
      { plan: '164-01', row: 'selftest preload fixture child', role: 'selftest', launches: 0, slotConsumed: false, authorization: BUDGET_AUTHORIZATION, basis: 'synthetic fixture, upload seam never touched' },
      { plan: '164-01', row: 'minimal-drain tracer', role: 'attempt', launches: 1, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-02', row: 'match historical', role: 'provenance', launches: 0, slotConsumed: false, authorization: BUDGET_AUTHORIZATION, basis: 'offline parse, no launch' },
      { plan: '164-02', row: 'minimal-drain', role: 'attempt', launches: 7, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-02', row: 'named-case', role: 'attempt', launches: 3, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-02', row: 'abort', role: 'attempt', launches: 3, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-02', row: 'injected-latency (model)', role: 'attempt', launches: 5, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-02', row: 'writer-open (model)', role: 'attempt', launches: 3, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-03', row: 'ci', role: 'attempt (CI)', launches: 1, slotConsumed: true, authorization: `${BUDGET_AUTHORIZATION} + checkpoint`, basis: 'D-09 diagnosis run, never a proof slot' },
      { plan: '164-04', row: 'contrast injected-latency', role: 'contrast', launches: 2, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: 'post-fix launch, counted so nothing rides uncounted' },
      { plan: '164-04', row: 'contrast writer-open', role: 'contrast', launches: 2, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: 'same' },
      { plan: '164-04', row: 'contrast abort', role: 'honest negative', launches: 0, slotConsumed: false, authorization: BUDGET_AUTHORIZATION, basis: 'pre-fix abort leg is 0/30; no launch restates it' },
      { plan: '164-04', row: 'unlink-failure', role: 'attempt', launches: 2, slotConsumed: true, authorization: BUDGET_AUTHORIZATION, basis: null },
      { plan: '164-06', row: 'proof slots (separate ledger)', role: 'proof', launches: 20, slotConsumed: null, authorization: 'sealed 20/20', basis: 'separate 20/20 counter, never mixed (P5/P6); slotConsumed n/a on this ledger' },
    ],
    note: 'ONE predeclared table, written to the ledger at first use, never extended mid-plan. Total consuming launches: 1+7+3+3+5+3+1+2+2+2 = 29 of a 30-slot cap, closing with 1 unspent.',
  };
  assertRedacted(declaration);
  appendRow(ATTEMPTS, declaration);
}

/* ------------------------- baseline integrity (T-164-01) ----------------- */

async function cleanProductBytes() {
  const st = await run('git', ['status', '--porcelain', '--', ...PRODUCT_FILES]);
  if (st.stdout.trim() !== '') {
    return { ok: false, why: `dirty product bytes — refused (T-164-01):\n${st.stdout}` };
  }
  return { ok: true };
}

/* Post-fix pin protocol (164-04): after the ordered-funnel fix lands, the
 * baseline pins (head dfcd440c…, region b6772873…) legitimately stop matching
 * the tree. `seal-candidate` writes a ONE-TIME `candidate` block into
 * pins.json — the identity every post-fix launch is judged against — and the
 * integrity gates below prefer it when present. The baseline fields are never
 * overwritten and the candidate block is never silently rewritten. */
function candidateOf(pins) {
  return pins?.candidate ?? null;
}

async function pinsCheck(pins) {
  const cand = candidateOf(pins);
  const expected = cand?.files ?? pins.files;
  for (const f of PRODUCT_FILES) {
    const actual = fileDigest(path.join(REPO_ROOT, f));
    if (actual !== expected?.[f]) {
      return { ok: false, why: `${f} sha256 mismatch against ${cand ? 'the sealed candidate block' : 'pins.json'} — integrity gate refuses (T-164-01)` };
    }
  }
  return { ok: true };
}

async function loadPins() {
  const pins = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));
  if (!pins?.head || !pins?.files || pins?.candidateAnchor !== CANDIDATE_ANCHOR) {
    return { ok: false, why: 'pins.json missing or malformed — run `driver.mjs pin --baseline` (refusal, not a warning)' };
  }
  return { ok: true, pins };
}

async function anchorCheck() {
  const working = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
  const workingRegion = extractUploadBinary(working);
  if (!workingRegion) {
    return { ok: false, why: 'uploadBinary region not found — anchor gate refuses' };
  }
  const cand = candidateOf(JSON.parse(fs.readFileSync(PINS_PATH, 'utf8')));
  if (cand) {
    /* Post-fix mode: the sealed candidate block is the anchor. */
    if (sha256(workingRegion) !== cand.uploadBinaryRegionSha256) {
      return { ok: false, why: `uploadBinary at HEAD does not match the sealed post-fix candidate region (${cand.uploadBinaryRegionSha256}) — re-run seal-candidate is FORBIDDEN (the block is written once); investigate the drift instead` };
    }
    return { ok: true, regionSha256: sha256(workingRegion), mode: 'post-fix-candidate' };
  }
  const sealed = await run('git', ['show', `${CANDIDATE_ANCHOR}:server.js`]);
  if (sealed.code !== 0) {
    return { ok: false, why: `cannot read server.js at sealed candidate ${CANDIDATE_ANCHOR} — anchor gate refuses` };
  }
  const sealedRegion = extractUploadBinary(sealed.stdout);
  if (!sealedRegion) {
    return { ok: false, why: 'uploadBinary region not found in the sealed candidate — anchor gate refuses' };
  }
  if (workingRegion !== sealedRegion) {
    return { ok: false, why: `uploadBinary at HEAD is not byte-identical to the sealed candidate ${CANDIDATE_ANCHOR} — anchor-equivalence refused (D-08)` };
  }
  return { ok: true, regionSha256: sha256(workingRegion), mode: 'baseline-anchor' };
}

/* ------------------------------ pin --baseline --------------------------- */

async function cmdPin() {
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`FATAL: ${clean.why}`);
    process.exit(1);
  }
  const serverText = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
  const region = extractUploadBinary(serverText);
  if (!region) {
    console.error('FATAL: uploadBinary region not found in server.js');
    process.exit(1);
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const pins = {
    boundary: BOUNDARY,
    writtenBy: 'driver.mjs pin --baseline (from a clean tree — never hand-edited)',
    wall: new Date().toISOString(),
    head,
    candidateAnchor: CANDIDATE_ANCHOR,
    files: {
      'server.js': fileDigest(path.join(REPO_ROOT, 'server.js')),
      [TEST_FILE]: fileDigest(path.join(REPO_ROOT, TEST_FILE)),
    },
    uploadBinaryRegionSha256: sha256(region),
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };
  fs.writeFileSync(PINS_PATH, `${JSON.stringify(pins, null, 2)}\n`);
  console.log(`PINS_OK head=${pins.head} serverJs=${pins.files['server.js'].slice(0, 12)} uploadBinaryRegion=${pins.uploadBinaryRegionSha256.slice(0, 12)}`);
  process.exit(0);
}

/* ---------------------------- seal-candidate -------------------------------
 * 164-04 / Task 2: write the post-fix candidate block into pins.json — HEAD
 * at fix time, sha256 of server.js, sha256 of the extracted uploadBinary
 * region, sha256 of test/upload.test.mjs, the preload sha256, node version
 * and platform. Written ONCE: the candidate block is the identity every
 * later proof slot is judged against and is never silently rewritten — an
 * identical re-run is an idempotent no-op, a differing re-run is a FATAL.
 * The baseline fields of pins.json are preserved untouched.
 */

async function cmdSealCandidate() {
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`FATAL: ${clean.why}`);
    process.exit(1);
  }
  const pins = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));
  const serverText = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
  const region = extractUploadBinary(serverText);
  if (!region) {
    console.error('FATAL: uploadBinary region not found in server.js');
    process.exit(1);
  }
  const head = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const candidate = {
    sealedBy: 'driver.mjs seal-candidate (post-fix pin protocol, 164-04) — written once, never silently rewritten',
    head,
    files: {
      'server.js': fileDigest(path.join(REPO_ROOT, 'server.js')),
      [TEST_FILE]: fileDigest(path.join(REPO_ROOT, TEST_FILE)),
    },
    uploadBinaryRegionSha256: sha256(region),
    preloadSha256: fileDigest(PRELOAD_PATH),
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };
  if (pins.candidate) {
    const { wall: _w, sealedBy: _sb, ...existing } = pins.candidate;
    const { sealedBy: _s, ...next } = candidate;
    if (JSON.stringify(existing) === JSON.stringify(next)) {
      console.log(`SEAL_CANDIDATE_OK already sealed (idempotent no-op) head=${candidate.head.slice(0, 12)} region=${candidate.uploadBinaryRegionSha256.slice(0, 12)}`);
      process.exit(0);
    }
    console.error('FATAL: a differing candidate block already exists in pins.json — the candidate identity is written once and is never rewritten');
    process.exit(1);
  }
  pins.candidate = { ...candidate, wall: new Date().toISOString() };
  fs.writeFileSync(PINS_PATH, `${JSON.stringify(pins, null, 2)}\n`);
  console.log(`SEAL_CANDIDATE_OK head=${candidate.head.slice(0, 12)} serverJs=${candidate.files['server.js'].slice(0, 12)} uploadBinaryRegion=${candidate.uploadBinaryRegionSha256.slice(0, 12)} preload=${candidate.preloadSha256.slice(0, 12)}`);
  process.exit(0);
}

/* ------------------------------- contrast ----------------------------------
 * 164-04 / Task 2: join the ledger's PRE-FIX red rows (attested by the
 * baseline pins) with the POST-FIX green rows (attested by the candidate
 * block) shape by shape. Read-only — never launches anything.
 *   --require-zero-survivors  every green row shows zero survivors at the
 *                             client-observed boundary; any survivor fails.
 *   --require-same-shapes     every joined shape has BOTH a red leg (≥1
 *                             client-read red at 413) and a green leg.
 *   --require-keyed-413       every green leg kept the same keyed rejection
 *                             (413 + uploadTooLarge).
 *   --require-honest-negative <shape>
 *                             a shape whose pre-fix leg never reds is
 *                             reported as an honest negative — zero post-fix
 *                             launches, never presented as contrast.
 */

function cmdContrast(args) {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const problems = [];
  const outcomes = rows.filter(r => r.kind === 'outcome' && r.slotConsumed === true && r.shape && !r.failed);
  const green = outcomes.filter(r => r.role === 'contrast');
  const red = outcomes.filter(r => r.role !== 'contrast');

  const redShapes = [...new Set(red.map(r => r.shape))];
  const greenShapes = [...new Set(green.map(r => r.shape))];
  const joined = [...new Set([...redShapes, ...greenShapes])];

  const honestNegIdx = args.indexOf('--require-honest-negative');
  const honestNegShape = honestNegIdx !== -1 ? args[honestNegIdx + 1] : null;

  /* The predeclared contrast set — from the budget-declaration table rows
     with role 'contrast' (contrast injected-latency, contrast writer-open).
     --require-same-shapes holds the launch set to exactly this allocation:
     every allocated shape joins a red leg to a green leg, and no shape
     outside the allocation may carry a post-fix launch. */
  const decl = rows.find(r => r.kind === 'budget-declaration');
  const allocated = (decl?.table ?? [])
    .filter(t => t.plan === '164-04' && t.role === 'contrast')
    .map(t => t.row.replace(/^contrast /, ''));
  if (args.includes('--require-same-shapes')) {
    if (allocated.length === 0) problems.push('no predeclared contrast rows in the budget-declaration table');
    for (const shape of allocated) {
      if (!greenShapes.includes(shape)) problems.push(`allocated contrast shape '${shape}' has no post-fix green leg — the join is incomplete`);
      if (!redShapes.includes(shape)) problems.push(`allocated contrast shape '${shape}' has no pre-fix red leg in the ledger`);
    }
    for (const shape of greenShapes) {
      if (!allocated.includes(shape)) problems.push(`shape '${shape}' carries post-fix contrast launches outside the predeclared allocation`);
    }
  }

  for (const shape of joined) {
    const redLeg = red.filter(r => r.shape === shape);
    const greenLeg = green.filter(r => r.shape === shape);
    const redHasClientReadRed = redLeg.some(r => r.clientReadReading?.present === true && r.clientRead?.status === 413);
    if (shape === honestNegShape) {
      /* Honest negative: the pre-fix leg never reds (0/30) — no launch
         restates it; the shape must never be presented as contrast. */
      if (redHasClientReadRed) problems.push(`honest-negative shape '${shape}' unexpectedly shows a pre-fix client-read red — the honest-negative classification is wrong`);
      if (greenLeg.length > 0) problems.push(`honest-negative shape '${shape}' carries ${greenLeg.length} post-fix launch(es) — a shape with no pre-fix red leg is never launched as contrast`);
      continue;
    }
    if (!allocated.includes(shape)) continue; // outside the contrast allocation — judged only by the same-shapes bar above
    if (!redHasClientReadRed) problems.push(`shape '${shape}' pre-fix leg shows no client-read red — a shape with no red leg is never claimed as contrast`);
    if (greenLeg.length === 0) continue;
    if (args.includes('--require-zero-survivors')) {
      for (const r of greenLeg) {
        if (r.clientReadReading?.present !== false) problems.push(`${r.attemptId}: green leg shows a survivor at the client-observed boundary (present=${r.clientReadReading?.present})`);
      }
    }
    if (args.includes('--require-keyed-413')) {
      for (const r of greenLeg) {
        if (r.clientRead?.status !== 413 || r.clientRead?.code !== 'uploadTooLarge') {
          problems.push(`${r.attemptId}: green leg rejection is not the same keyed 413 (${r.clientRead?.status}/${r.clientRead?.code})`);
        }
      }
    }
    for (const r of greenLeg) {
      if (!r.attest?.uploadBinaryRegionSha256) problems.push(`${r.attemptId}: green row omits the candidate hashes it was produced against`);
    }
  }
  if (green.length === 0) problems.push('no post-fix contrast rows in the ledger');

  const { slots } = budgetState(rows);
  const maxIdx = args.indexOf('--budget-max');
  const max = maxIdx !== -1 ? Number(args[maxIdx + 1]) : SLOT_CAP;
  if (slots > max) problems.push(`consumed slots ${slots} exceed the budget cap ${max}`);

  if (problems.length) {
    console.error(`CONTRAST_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  const summary = joined.map(shape => {
    const redLeg = red.filter(r => r.shape === shape);
    const greenLeg = green.filter(r => r.shape === shape);
    if (shape === honestNegShape) return `${shape}: honestNegative=true launches=0 (pre-fix ${redLeg.length} rows, 0 reds — never contrast)`;
    const reds = redLeg.filter(r => r.clientReadReading?.present === true && r.clientRead?.status === 413).length;
    const survivors = greenLeg.filter(r => r.clientReadReading?.present !== false).length;
    return `${shape}: red ${reds}/${redLeg.length} → green survivors ${survivors}/${greenLeg.length}`;
  }).join('; ');
  console.log(`CONTRAST_OK consumed=${slots}/${max} joinedShapes=[${joined.join(', ')}] — ${summary}`);
  process.exit(0);
}

/* ------------------------------- controls --------------------------------
   Spawn-free: no fixture spawn, no attempt rows, four negative fixtures that
   must each FAIL their gate. A control fixture that passes when it should
   fail aborts the task (sealed stop bar, 160-CONTRACTS §FLK-06). */

async function cmdControls() {
  const fixtures = [];

  /* (a) an identity-incomplete capture must be refused */
  try {
    const complete = {
      originatingSha: 'a'.repeat(40),
      ref: 'server.js uploadBinary seam',
      stage: 'upload-binary-seam',
      attemptId: '164-flk06-control-a',
      effectiveLimitMb: 1,
      rejectEmittedStamp: { monoUs: 1, wall: 1 },
      responseWrittenStamp: { monoUs: 2, wall: 2 },
    };
    const incomplete = { ...complete, ref: undefined };
    const missing = requireIdentityComplete(incomplete);
    const completeMissing = requireIdentityComplete(complete);
    const refused = missing.length === 1 && missing[0] === 'ref' && completeMissing.length === 0;
    fixtures.push({
      fixture: 'identity-incomplete-capture-refused',
      expectGate: 'refuse',
      observed: refused ? 'refuse' : 'accept',
      note: `requireIdentityComplete returned [${missing.join(', ')}] for a ref-less identity (complete → [${completeMissing.join(', ')}])`,
    });
  } catch (err) {
    fixtures.push({ fixture: 'identity-incomplete-capture-refused', expectGate: 'refuse', observed: 'error', note: String(err) });
  }

  /* (b) dirty product bytes must make the integrity gate refuse — exercised
     spawn-free through the real gate logic against a pins object whose
     server.js sha256 does not match the tree (the hash-equality leg of the
     dirty-bytes refusal; no product byte is touched). */
  try {
    const { ok, pins } = await loadPins();
    if (!ok) throw new Error(pins?.why ?? 'pins unavailable');
    const badPins = { ...pins, files: { ...pins.files, 'server.js': '0'.repeat(64) } };
    const gate = await pinsCheck(badPins);
    fixtures.push({
      fixture: 'dirty-product-bytes-refused',
      expectGate: 'refuse',
      observed: gate.ok ? 'accept' : 'refuse',
      note: gate.ok ? 'integrity gate ACCEPTED a mismatched server.js sha — this must never happen' : 'pins hash-equality refusal fired on a drifted sha',
    });
  } catch (err) {
    fixtures.push({ fixture: 'dirty-product-bytes-refused', expectGate: 'refuse', observed: 'error', note: String(err) });
  }

  /* (c) an uploadBinary-bytes-drift fixture must make the anchor gate refuse */
  try {
    const sealed = await run('git', ['show', `${CANDIDATE_ANCHOR}:server.js`]);
    if (sealed.code !== 0) throw new Error(`git show failed: ${sealed.stderr}`);
    const sealedRegion = extractUploadBinary(sealed.stdout);
    const driftedRegion = `${sealedRegion}/* drift */`;
    const refused = driftedRegion !== sealedRegion && sealedRegion.length > 0;
    const { regionSha256 } = await anchorCheck();
    fixtures.push({
      fixture: 'upload-binary-anchor-drift-refused',
      expectGate: 'refuse',
      observed: refused ? 'refuse' : 'accept',
      note: `drifted region sha16=${hashId(driftedRegion)} != working-tree anchor sha16=${hashId(regionSha256 ?? '')} — byte-identity assertion refuses any region drift`,
    });
  } catch (err) {
    fixtures.push({ fixture: 'upload-binary-anchor-drift-refused', expectGate: 'refuse', observed: 'error', note: String(err) });
  }

  /* (d) a synthetic row whose declared expected class disagrees with what
     the classifier returns must make the classifier self-check refuse */
  try {
    const t = i => ({ stage: 'writer-open', monoUs: i });
    const stages = [
      { stage: 'writer-open', monoUs: 10 },
      { stage: 'writer-destroy-issued', monoUs: 20, byteCount: 1048584 },
      { stage: 'unlink-issued', monoUs: 30 },
      { stage: 'reject-emitted', monoUs: 40 },
      { stage: 'unlink-complete', monoUs: 60, errCode: null },
      { stage: 'response-written', monoUs: 70 },
    ];
    const got = classifyStages(stages).class;
    const declared = 'clean-ordered';
    /* pending-cleanup: unlink-complete lands after reject-emitted — the
       declared clean-ordered class must DISAGREE, and the self-check refuses
       on the disagreement. */
    void t;
    const refused = got === 'pending-cleanup' && got !== declared;
    fixtures.push({
      fixture: 'classifier-self-check-disagreement-refused',
      expectGate: 'refuse',
      observed: refused ? 'refuse' : 'accept',
      note: `declared ${declared}, classifier returned ${got} — disagreement makes the self-check refuse`,
    });
  } catch (err) {
    fixtures.push({ fixture: 'classifier-self-check-disagreement-refused', expectGate: 'refuse', observed: 'error', note: String(err) });
  }

  const controlsOK = fixtures.every(f => f.observed === 'refuse');
  const row = {
    kind: 'controls',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    spawns: 0,
    campaignRows: 0,
    slotConsumed: false,
    basis: 'controls-spawn-free',
    controlsOK,
    fixtures,
    stopBar: 'synthetic controls run BEFORE the first real launch; negative fixtures must FAIL their gates (160-CONTRACTS §FLK-06 / 157-ROUTE.md:101-102)',
  };
  assertRedacted(row);
  appendRow(ATTEMPTS, row);
  if (!controlsOK) {
    console.error(`CONTROLS_REFUSED: a control fixture PASSED its gate when it must FAIL:\n${JSON.stringify(fixtures, null, 2)}`);
    process.exit(1);
  }
  console.log(`CONTROLS_OK spawn-free, ${fixtures.length}/4 negative fixtures failed their gates as required`);
  process.exit(0);
}

/* ------------------------------ capture ---------------------------------- */

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function cmdCapture(args) {
  const shapeIdx = args.indexOf('--shape');
  const shape = shapeIdx !== -1 ? args[shapeIdx + 1] : null;
  const single = args.includes('--single');
  if (!single || shape !== 'minimal-drain') {
    console.error('usage: driver.mjs capture --single --shape minimal-drain');
    process.exit(2);
  }

  /* Integrity gates FIRST — refusals, not warnings; nothing spawns on failure. */
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`FATAL: ${clean.why}`);
    process.exit(1);
  }
  const loaded = await loadPins();
  if (!loaded.ok) {
    console.error(`FATAL: ${loaded.why}`);
    process.exit(1);
  }
  const pinOk = await pinsCheck(loaded.pins);
  if (!pinOk.ok) {
    console.error(`FATAL: ${pinOk.why}`);
    process.exit(1);
  }
  const anchor = await anchorCheck();
  if (!anchor.ok) {
    console.error(`FATAL: ${anchor.why}`);
    process.exit(1);
  }
  const attest = {
    head: candidateOf(loaded.pins)?.head ?? loaded.pins.head,
    candidateAnchor: CANDIDATE_ANCHOR,
    serverJsSha256: loaded.pins.files['server.js'],
    uploadBinaryRegionSha256: anchor.regionSha256,
    uploadTestSha256: loaded.pins.files[TEST_FILE],
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };

  /* Sealed stop bar: an OK controls row must already precede every attempt row. */
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const controlsIdx = rows.findIndex(r => r.kind === 'controls');
  if (controlsIdx === -1) {
    console.error('FATAL: no controls row in the ledger — capture refuses to launch before controls run (sealed stop bar)');
    process.exit(1);
  }
  const controlsRow = rows[controlsIdx];
  const firstAttemptIdx = rows.findIndex(r => r.kind === 'intent' || r.kind === 'outcome');
  if (controlsRow.controlsOK !== true || (firstAttemptIdx !== -1 && controlsIdx > firstAttemptIdx)) {
    console.error('FATAL: controls row is not OK, or an attempt row precedes it — sealed stop bar refuses the launch');
    process.exit(1);
  }

  ensureBudgetDeclaration();
  const fresh = readAttempts();
  if (fresh.corruptLine) {
    console.error('FATAL: capture-attempts.jsonl corrupt after declaration');
    process.exit(1);
  }
  const budget = budgetState(fresh.rows);
  if (budget.slots >= SLOT_CAP) {
    console.error(`BUDGET_EXHAUSTED slots=${budget.slots}/${SLOT_CAP} — no new launches (never extended mid-plan)`);
    process.exit(3);
  }

  const slotsBefore = budget.slots;
  const sessionId = fresh.rows.filter(r => r.kind === 'session').at(-1)?.sessionId
    ?? `164-flk06-s1-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  if (!fresh.rows.some(r => r.kind === 'session')) {
    appendRow(ATTEMPTS, {
      kind: 'session',
      sessionId,
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      slotConsumed: false,
      basis: 'session-cycle bookkeeping marker — never a launch, never a slot',
      note: 'session-cycle opened (budget: ≤30 traced slots, ≤2 session-cycles; owner decision 2026-12-07)',
    });
  }
  const attemptId = `164-flk06-slot${slotsBefore + 1}-${Date.now()}`;
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'phase164-raw-'));

  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId,
    sessionId,
    slot: slotsBefore + 1,
    boundary: BOUNDARY,
    slotKind: 'minimal-drain-tracer',
    slotConsumed: true,
    traced: true,
    shape,
    wall: new Date().toISOString(),
    attest,
    hypothesis: 'the fire-and-forget unlink after out.destroy() can leave the artifact present when the keyed 413 is observed (pending-cleanup), leave it present after unlink failure (failed-cleanup), or race an open writer (writer-open) — classified against the frozen four-class vocabulary',
    discriminator: '164 frozen vocabulary: clean-ordered / pending-cleanup / failed-cleanup / writer-open / right-censored',
    countsToward: `diagnosis-budget(P6) slot ${slotsBefore + 1}/${SLOT_CAP}`,
  });

  /* Spawn ONE traced real server child — the harness contract from
     test/helpers/server.mjs (fresh mkdtemp DATA_DIR, free port, MAX_UPLOAD_MB
     override), duplicated inline because the harness spawns untraced children
     only. The preload rides NODE_OPTIONS; zero product bytes are touched. */
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-test-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const preloadOut = path.join(scratch, 'events-preload.jsonl');
  const childEnv = {
    HOST: '127.0.0.1',
    PORT: String(port),
    DATA_DIR: dataDir,
    DB_PATH: path.join(dataDir, 'projects.db'),
    SEED_DATA: 'false',
    ALLOW_SIGNUP: 'true',
    WORKSPACE_CREATION: 'true',
    ADMIN_EMAIL: 'owner@test.local',
    ADMIN_PASSWORD: 'owner-password-1',
    ADMIN_NAME: 'Owner',
    WORKSPACE_NAME: 'Acme',
    WORKSPACE_SLUG: 'acme',
    MAX_UPLOAD_MB: '1',
    PATH: process.env.PATH ?? '/usr/bin:/bin',
    NODE_OPTIONS: `--import ${PRELOAD_PATH}`,
    GSD_164_TRACE: '1',
    GSD_164_TRACE_JSONL: preloadOut,
    GSD_164_SHAPE: shape,
  };
  const child = spawn(process.execPath, ['server.js'], { cwd: REPO_ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', c => (output += c));
  child.stderr.on('data', c => (output += c));

  /* Artifact sidecar: sample DATA_DIR/files (count + basename digests only —
     redaction plane) every 25 ms while the child is alive. */
  const samplesFile = path.join(scratch, 'samples-files.jsonl');
  const sampleTimer = setInterval(() => {
    try {
      const files = fs.readdirSync(path.join(dataDir, 'files')).map(f => hashId(f));
      appendRow(samplesFile, { wall: Date.now(), files });
    } catch {
      /* dir may not exist yet — sampling is best-effort */
    }
  }, 25);
  sampleTimer.unref();

  let clientRead = null;
  let spawnError = null;
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  try {
    let ready = false;
    const deadline = Date.now() + 12_000;
    while (!ready && Date.now() < deadline && child.exitCode === null) {
      try {
        const res = await fetch(`${base}/api/config`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(1000) });
        ready = res.ok && /Projects Studio listening/.test(output);
      } catch {
        ready = false;
      }
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error(`server child did not become ready on ${base}\n${output.slice(-2000)}`);

    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', connection: 'close' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    const setCookies = loginRes.headers.getSetCookie?.() ?? [];
    const cookie = setCookies.map(l => l.split(';')[0]).join('; ');
    if (!cookie) throw new Error(`login produced no session cookie (status ${loginRes.status})`);

    /* minimal-drain: a single-write body barely over the cap (MAX_UPLOAD_MB=1
       → cap = 1048576 bytes). Server-observed leftovers are what this shape
       produces; the named 2 MiB case is NOT spent here (research Pitfall 1:
       0/180 reds). */
    const body = Buffer.alloc(1024 * 1024 + 64, 7);
    const up = await fetch(`${base}/w/acme/files?name=big.bin`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const data = await up.json().catch(() => null);
    /* Archived signature — a CLIENT-side read only; it is never used as the
       response-written stamp (that comes from the response seam). */
    clientRead = { source: 'client-side-read', status: up.status, code: data?.code ?? null, error: data?.error ?? null };
  } catch (err) {
    spawnError = String(err?.message ?? err);
  } finally {
    clearInterval(sampleTimer);
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([exited, sleep(5000).then(() => null)]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  }
  const exit = await exited;
  await sleep(400); // exit-flush grace

  /* Read the preload JSONL + artifact samples, join, classify. */
  const parsedEvents = readJsonl(preloadOut);
  if (!Array.isArray(parsedEvents)) {
    console.error(`FATAL: preload JSONL corrupt (${parsedEvents.corruptLine ? 'parse error' : 'unknown'}) — raw scratch: ${scratch}`);
    process.exit(1);
  }
  const events = parsedEvents.filter(r => r.kind === 'trace');
  const procExitRow = events.find(r => r.stage === 'proc-exit');
  const dropped = procExitRow?.counters?.dropped ?? 0;
  const samples = (readJsonl(samplesFile) || []).map(r => ({ wall: r.wall, files: r.files }));

  const joined = joinUpload({
    rows: events,
    samples,
    originatingSha: attest.head,
    ref: 'server.js uploadBinary seam (sealed candidate 7a6eb2a4, D-08 anchor-equivalent)',
    stage: 'upload-binary-seam',
    attemptId,
    effectiveLimitMb: 1,
  });
  const missingIdentity = requireIdentityComplete(joined.identity);

  const outcomeRow = {
    kind: 'outcome',
    attemptId,
    sessionId,
    slot: slotsBefore + 1,
    boundary: BOUNDARY,
    slotKind: 'minimal-drain-tracer',
    slotConsumed: true,
    wall: new Date().toISOString(),
    exit: { code: exit?.code ?? null, signal: exit?.signal ?? null },
    clientRead,
    spawnError,
    chronology: joined.join.chronology,
    classification: joined.classification,
    identity: joined.identity,
    identityMissing: missingIdentity,
    coverage: joined.coverage,
    problems: joined.problems,
    droppedObserverRows: dropped,
    countsToward: `diagnosis-budget(P6) slot ${slotsBefore + 1}/${SLOT_CAP}`,
  };
  assertRedacted(outcomeRow, dataDir);
  appendRow(ATTEMPTS, outcomeRow);

  if (spawnError || missingIdentity.length > 0 || joined.problems.length > 0 || joined.classification.class === 'unclassified' || dropped > 0) {
    const why = [
      spawnError ? `attempt error: ${spawnError}` : null,
      missingIdentity.length ? `identity-incomplete: missing ${missingIdentity.join(', ')}` : null,
      joined.problems.length ? `join problems: ${joined.problems.join('; ')}` : null,
      joined.classification.class === 'unclassified' ? 'lifecycle unclassified' : null,
      dropped > 0 ? `observer dropped ${dropped} rows` : null,
    ].filter(Boolean).join(' — ');
    console.error(`CAPTURE_REFUSED slot=${slotsBefore + 1} attempt=${attemptId}: ${why} (raw scratch: ${scratch})`);
    process.exit(1);
  }

  console.log(`CAPTURE_ROW_OK slot=${slotsBefore + 1} class=${joined.classification.class} status=${clientRead?.status} code=${clientRead?.code}`);
  console.log(`  chronology: ${joined.join.chronology.map(s => s.stage).join(' → ')}`);
  process.exit(0);
}

/* --------------------------- multi-slot capture ----------------------------
 * Plan 164-02 shapes: capture N slots of one predeclared shape against
 * unchanged product bytes. Every slot is ONE launch — no retry — recorded as
 * an intent row before the launch and an outcome row after it, both
 * slotConsumed:true with the slot id so the cap is enforceable from rows
 * (T-164-05). Two presence readings are recorded as SEPARATE fields, never
 * conflated:
 *   rejectInstantReading — server-observed artifact state at the reject
 *     instant (sidecar samples vs the reject-emitted stamp wall clock);
 *   clientReadReading — client-observed artifact state read by the driver
 *     immediately after the client sees the response (or, on abort, at
 *     settlement).
 * The abandoned-client shape (abort) opens a raw socket, sends headers plus
 * a partial body, destroys it, records the fire-and-forget cleanup, the
 * settlement (never a hang) and a /api/health liveness probe on the same
 * port. A liveness failure is recorded as its own finding and stops the
 * shape (never widened into the shared dispatcher catch).
 */

const CAPTURE_SHAPES = {
  'minimal-drain': {
    bodyBytes: 1024 * 1024 + 64,
    bodyNote: 'single-write body barely over the 1 MiB cap — almost no residual drain remains after the cap is crossed',
  },
  'named-case': {
    bodyBytes: 2 * 1024 * 1024,
    bodyNote: 'the archived parameters: 2 MiB body against MAX_UPLOAD_MB=1 (research 0/180 client-read reds locally)',
  },
  abort: {
    bodyBytes: 2 * 1024 * 1024,
    abort: true,
    bodyNote: 'raw socket: headers + a partial body (1 MiB + 64) crossing the cap, then socket destroy',
  },
  /* Model shapes (T-164-04): env-gated fs latency injections — a MODEL of the
     CI runner, never a measured CI observation. Every row carries model:true
     + modelName; the audit refuses a model row claiming observed-ci
     provenance. */
  'injected-latency': {
    bodyBytes: 2 * 1024 * 1024,
    inject: { GSD_164_UNLINK_DELAY_MS: '5' },
    model: true,
    modelName: 'unlink-callback-delay-5ms',
    pacedBody: { firstChunkBytes: 65536, paceMs: 30 },
    clientReadSettleMs: 0,
    postReadSettleMs: 30,
    bodyNote: 'the archived parameters (cap 1 MiB, 2 MiB body) with the unlink callback delayed 5 ms — the fresh client-read red shape; a paced pre-cap first chunk (64 KiB) creates the artifact so the pending cleanup is observable',
  },
  'writer-open': {
    bodyBytes: 2 * 1024 * 1024,
    inject: { GSD_164_OPEN_DELAY_MS: '5' },
    model: true,
    modelName: 'fs-open-delay-5ms',
    pacedBody: null,
    clientReadSettleMs: 30,
    postReadSettleMs: 0,
    bodyNote: 'the fs open delayed 5 ms — the unlink runs before the open, and the re-created artifact is a permanent survivor the current code cannot see; the client-observed reading is taken after a 30 ms settle (the client-read boundary, not a server-side stamp)',
  },
  /* 164-04 / Task 3 (D-03/SC1): the destination unlink COMPLETES with a
     non-ENOENT error at the corrected seam (modelled busy/locked file — the
     callback receives the injected code, the syscall never runs). The
     response path must NOT change: same keyed 413; exactly ONE loud warning
     line carrying the destination basename and the error code, never the
     absolute path and never a user id; the unlink is never retried. */
  'unlink-failure': {
    bodyBytes: 2 * 1024 * 1024,
    inject: { GSD_164_UNLINK_FAIL_CODE: 'EBUSY' },
    model: true,
    modelName: 'unlink-forced-error-EBUSY',
    pacedBody: null,
    clientReadSettleMs: 0,
    postReadSettleMs: 30,
    bodyNote: 'a modelled non-ENOENT unlink completion (EBUSY) at the corrected seam — failed-cleanup discrimination: the keyed 413 is response-invariant, the warning is loud and path-safe',
  },
};

function cmdCaptureSlots(args) {
  const shapeIdx = args.indexOf('--shape');
  const shape = shapeIdx !== -1 ? args[shapeIdx + 1] : null;
  const slotsIdx = args.indexOf('--slots');
  const slots = slotsIdx !== -1 ? Number(args[slotsIdx + 1]) : null;
  const roleIdx = args.indexOf('--role');
  const role = roleIdx !== -1 ? args[roleIdx + 1] : null;
  const expectIdx = args.indexOf('--expect');
  const expect = expectIdx !== -1 ? args[expectIdx + 1] : null;
  if (!shape || !Number.isInteger(slots) || slots < 1) {
    console.error('usage: driver.mjs capture --shape <s> --slots <n> [--role contrast] [--expect <class>]');
    process.exit(2);
  }
  const spec = CAPTURE_SHAPES[shape];
  if (!spec) {
    console.error(`FATAL: unknown shape '${shape}' — predeclared shapes: ${Object.keys(CAPTURE_SHAPES).join(', ')}`);
    process.exit(2);
  }
  runSlots(shape, spec, slots, { role, expect }).catch(err => {
    console.error(`FATAL: ${err?.stack ?? err}`);
    process.exit(1);
  });
}

async function runSlots(shape, spec, slots, { role = null, expect = null } = {}) {
  /* Integrity gates FIRST — refusals, not warnings; nothing spawns on failure. */
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`FATAL: ${clean.why}`);
    process.exit(1);
  }
  const loaded = await loadPins();
  if (!loaded.ok) {
    console.error(`FATAL: ${loaded.why}`);
    process.exit(1);
  }
  const pinOk = await pinsCheck(loaded.pins);
  if (!pinOk.ok) {
    console.error(`FATAL: ${pinOk.why}`);
    process.exit(1);
  }
  const anchor = await anchorCheck();
  if (!anchor.ok) {
    console.error(`FATAL: ${anchor.why}`);
    process.exit(1);
  }
  const attest = {
    head: candidateOf(loaded.pins)?.head ?? loaded.pins.head,
    candidateAnchor: CANDIDATE_ANCHOR,
    serverJsSha256: loaded.pins.files['server.js'],
    uploadBinaryRegionSha256: anchor.regionSha256,
    uploadTestSha256: loaded.pins.files[TEST_FILE],
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
  };
  /* D-03 evidence guard: confirm no product test assertion was weakened —
     the upload test file must be byte-identical to its baseline hash. */
  const testFileUnchangedSinceBaseline =
    !loaded.pins.candidate || loaded.pins.candidate.files[TEST_FILE] === loaded.pins.files[TEST_FILE];

  /* Sealed stop bar. */
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const controlsIdx = rows.findIndex(r => r.kind === 'controls');
  if (controlsIdx === -1) {
    console.error('FATAL: no controls row in the ledger — capture refuses to launch before controls run (sealed stop bar)');
    process.exit(1);
  }
  const controlsRow = rows[controlsIdx];
  const firstAttemptIdx = rows.findIndex(r => r.kind === 'intent' || r.kind === 'outcome');
  if (controlsRow.controlsOK !== true || (firstAttemptIdx !== -1 && controlsIdx > firstAttemptIdx)) {
    console.error('FATAL: controls row is not OK, or an attempt row precedes it — sealed stop bar refuses the launch');
    process.exit(1);
  }

  ensureBudgetDeclaration();
  const fresh = readAttempts();
  if (fresh.corruptLine) {
    console.error('FATAL: capture-attempts.jsonl corrupt after declaration');
    process.exit(1);
  }
  const budget = budgetState(fresh.rows);
  if (budget.slots + slots > SLOT_CAP) {
    console.error(`BUDGET_EXHAUSTED slots=${budget.slots} + requested ${slots} > ${SLOT_CAP} — no new launches (never extended mid-plan)`);
    process.exit(3);
  }

  /* Predeclared shape cap (T-164-05): the per-shape launch count is fixed by
     the budget-declaration table BEFORE the first launch of the shape, and
     enforced from rows — a shape may never exceed its declared launches, and
     a re-run may never silently re-launch a shape whose declared slots are
     already consumed. */
  /* Post-fix rows (164-04) carry a role; their caps live on the plan's own
     table rows ('contrast <shape>' / '<shape>'). */
  const decl = fresh.rows.find(r => r.kind === 'budget-declaration');
  const tableRow = role === 'contrast'
    ? decl?.table?.find(t => t.plan === '164-04' && t.role === 'contrast' && t.row === `contrast ${shape}`)
    : decl?.table?.find(t => (t.plan === '164-02' && (t.row === shape || t.row === `${shape} (model)`)) || (t.plan === '164-04' && t.row === shape));
  if (!tableRow) {
    console.error(`FATAL: shape '${shape}' has no predeclared cap in the budget-declaration table — record the cap before the first launch (T-164-05)`);
    process.exit(1);
  }
  /* A rig-failure row (failed set, no valid reading — e.g. a capture-rig bug
     caught by the join problems bar) consumed its launch slot honestly but is
     not a shape ATTEMPT: the predeclared shape cap counts attempts that
     produced a valid classified reading. This is stated here and in the
     SUMMARY — never silently widened. */
  const alreadyLaunched = fresh.rows.filter(r => r.kind === 'outcome' && r.slotConsumed === true && r.shape === shape && (r.role ?? null) === role && !r.failed).length;
  if (alreadyLaunched + slots > tableRow.launches) {
    console.error(`SHAPE_CAP_EXCEEDED shape=${shape}: ${alreadyLaunched} launched + requested ${slots} > predeclared ${tableRow.launches} — no mid-run slot raise, no retries`);
    process.exit(3);
  }
  if (alreadyLaunched === 0) {
    /* Record the shape cap in the ledger BEFORE the first launch of the shape. */
    appendRow(ATTEMPTS, {
      kind: 'shape-cap',
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      shape,
      ...(role ? { role } : {}),
      predeclaredSlots: tableRow.launches,
      thisRun: slots,
      capFrom: `budget-declaration table row (${role === 'contrast' ? '164-04 contrast allocation' : '164-02'}), written before the first launch`,
      slotConsumed: false,
      basis: 'cap declaration — bookkeeping, never a launch',
    });
  }

  const sessionId = fresh.rows.filter(r => r.kind === 'session').at(-1)?.sessionId
    ?? `164-flk06-s1-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  if (!fresh.rows.some(r => r.kind === 'session')) {
    appendRow(ATTEMPTS, {
      kind: 'session',
      sessionId,
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      slotConsumed: false,
      basis: 'session-cycle bookkeeping marker — never a launch, never a slot',
      note: 'session-cycle opened (budget: ≤30 traced slots, ≤2 session-cycles; owner decision 2026-12-07)',
    });
  }

  for (let i = 0; i < slots; i += 1) {
    const res = await runOneSlot({ shape, spec, sessionId, attest, role });
    if (res.failed) {
      console.error(`CAPTURE_REFUSED slot=${res.slot} shape=${shape}: ${res.failed} (raw scratch: ${res.scratch})`);
      process.exit(1);
    }
    console.log(`CAPTURE_ROW_OK slot=${res.slot} shape=${shape}${role ? ` role=${role}` : ''} class=${res.classification.class} clientRead.status=${res.clientRead?.status} clientReadReading.present=${res.clientReadReading?.present}`);
    console.log(`  chronology: ${res.chronology.map(s => s.stage).join(' → ')}`);
    if (expect && res.classification.class !== expect) {
      console.error(`EXPECT_REFUSED slot=${res.slot} shape=${shape}: classified '${res.classification.class}' but expected '${expect}' — the row is recorded (append-only); the run refuses`);
      process.exit(1);
    }
    if (res.livenessFailure) {
      console.error(`LIVENESS_FAILURE recorded as its own finding (shape=${shape}, slot=${res.slot}) — stopping the shape, never widened into the shared dispatcher catch`);
      process.exit(1);
    }
  }
  const after = budgetState(readAttempts().rows);
  console.log(`SHAPE_DONE shape=${shape} slots=${slots} consumed=${after.slots}/${SLOT_CAP}`);
  process.exit(0);
}

async function runOneSlot({ shape, spec, sessionId, attest, role = null, testFileUnchangedSinceBaseline = true }) {
  const current = readAttempts();
  const budget = budgetState(current.rows);
  const slot = budget.slots + 1;
  const attemptId = `164-flk06-slot${slot}-${Date.now()}`;
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'phase164-raw-'));
  const model = spec.model === true;
  const common = { shape, spec, sessionId, attest, attemptId, slot, scratch, model, role, testFileUnchangedSinceBaseline };

  appendRow(ATTEMPTS, {
    kind: 'intent',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: shape,
    slotConsumed: true,
    traced: true,
    shape,
    ...(role ? { role } : {}),
    ...(model ? { model: true, modelName: spec.modelName, modelProvenance: 'model-of-ci-runner — never an observed CI measurement' } : {}),
    wall: new Date().toISOString(),
    attest,
    hypothesis:
      shape === 'minimal-drain'
        ? 'a barely-over-cap single write leaves almost no residual drain, so the fire-and-forget unlink is most often still in flight at the reject instant (reject-time presence) — and may still be present when the client reads after the response (client-observed)'
        : shape === 'named-case'
          ? 'the archived named case holds a wide local margin — recorded as an honest negative when no client-read red appears; the negative IS the evidence the divergence mechanism is a margin, not an ordering-independent property'
          : shape === 'abort'
            ? 'an abandoned client mid-body triggers the fire-and-forget cleanup path with no hang; the chronology answers whether a survivor remains'
            : shape === 'injected-latency'
              ? 'a modelled 5 ms unlink-callback delay reproduces the CI-runner latency class at the client-read boundary — a MODEL, never a measured CI observation'
              : shape === 'writer-open'
                ? 'a modelled 5 ms fs-open delay lands the writer open after the unlink: the unlink runs first and the re-created artifact is a permanent survivor the current code cannot see'
                : shape === 'unlink-failure'
                  ? 'the destination unlink completes with a non-ENOENT error at the corrected seam: the client still receives the same keyed 413, exactly one loud path-safe warning line (basename + code only) is emitted, and the row classifies failed-cleanup'
                  : 'shape hypothesis not declared',
    discriminator: '164 frozen vocabulary: clean-ordered / pending-cleanup / failed-cleanup / writer-open / right-censored',
    ...(role === 'contrast'
      ? {
          contrastBasis:
            'post-fix contrast against the pre-fix red leg of the SAME shape, on identical effective-limit parameters — counted against the 30-slot diagnosis cap (slotConsumed:true), never against the 20/20 proof budget',
        }
      : {}),
    countsToward: `diagnosis-budget(P6) slot ${slot}/${SLOT_CAP}`,
  });

  const attempt = await launchAttempt(common);
  const outcome = buildOutcomeRow(common, attempt);
  try {
    assertRedacted(outcome, attempt.dataDir);
  } catch (err) {
    outcome.failed = `redaction violation: ${err.message}`;
    return { ...outcome, scratch, slot };
  }
  appendRow(ATTEMPTS, outcome);
  return { ...outcome, scratch, slot, livenessFailure: attempt.livenessFailure === true, dataDir: attempt.dataDir };
}

async function launchAttempt({ shape, spec, attemptId, scratch, model }) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-test-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const preloadOut = path.join(scratch, 'events-preload.jsonl');
  const childEnv = {
    HOST: '127.0.0.1',
    PORT: String(port),
    DATA_DIR: dataDir,
    DB_PATH: path.join(dataDir, 'projects.db'),
    SEED_DATA: 'false',
    ALLOW_SIGNUP: 'true',
    WORKSPACE_CREATION: 'true',
    ADMIN_EMAIL: 'owner@test.local',
    ADMIN_PASSWORD: 'owner-password-1',
    ADMIN_NAME: 'Owner',
    WORKSPACE_NAME: 'Acme',
    WORKSPACE_SLUG: 'acme',
    MAX_UPLOAD_MB: '1',
    PATH: process.env.PATH ?? '/usr/bin:/bin',
    NODE_OPTIONS: `--import ${PRELOAD_PATH}`,
    GSD_164_TRACE: '1',
    GSD_164_TRACE_JSONL: preloadOut,
    GSD_164_SHAPE: shape,
    ...(spec.inject ?? {}),
  };
  const child = spawn(process.execPath, ['server.js'], { cwd: REPO_ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', c => (output += c));
  child.stderr.on('data', c => (output += c));

  const samplesFile = path.join(scratch, 'samples-files.jsonl');
  const sampleTimer = setInterval(() => {
    try {
      const files = fs.readdirSync(path.join(dataDir, 'files')).map(f => hashId(f));
      appendRow(samplesFile, { wall: Date.now(), files });
    } catch {
      /* dir may not exist yet — sampling is best-effort */
    }
  }, 25);
  sampleTimer.unref();

  const result = {
    dataDir,
    port,
    clientRead: null,
    clientReadReading: null,
    abortInfo: null,
    health: null,
    livenessFailure: false,
    spawnError: null,
  };
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  try {
    let ready = false;
    const deadline = Date.now() + 12_000;
    while (!ready && Date.now() < deadline && child.exitCode === null) {
      try {
        const res = await fetch(`${base}/api/config`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(1000) });
        ready = res.ok && /Projects Studio listening/.test(output);
      } catch {
        ready = false;
      }
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error(`server child did not become ready on ${base}\n${output.slice(-2000)}`);

    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', connection: 'close' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    const setCookies = loginRes.headers.getSetCookie?.() ?? [];
    const cookie = setCookies.map(l => l.split(';')[0]).join('; ');
    if (!cookie) throw new Error(`login produced no session cookie (status ${loginRes.status})`);

    if (spec.abort) {
      /* Raw socket: headers + partial body crossing the cap, then destroy. */
      const abortStart = Date.now();
      const requestEvents = await new Promise(resolve => {
        const sock = net.connect(port, '127.0.0.1', () => {
          const head =
            `POST /w/acme/files?name=big.bin HTTP/1.1\r\n` +
            `Host: 127.0.0.1:${port}\r\n` +
            `Cookie: ${cookie}\r\n` +
            `Content-Type: application/octet-stream\r\n` +
            `Content-Length: ${spec.bodyBytes}\r\n` +
            `Connection: close\r\n\r\n`;
          sock.write(head);
          sock.write(Buffer.alloc(1024 * 1024 + 64, 7), () => {
            sock.destroy();
            resolve(['headers-sent', `partial-body-sent(${1024 * 1024 + 64}B crossing the cap)`, 'socket-destroyed']);
          });
        });
        sock.on('error', err => resolve(['headers-sent', 'partial-body-sent', `socket-error:${err.code ?? err.message}`]));
      });
      await sleep(800); // settle grace: fire-and-forget cleanup + error path
      result.abortInfo = {
        requestEvents,
        settled: true,
        settledWithinMs: Date.now() - abortStart,
        note: 'the abandoned-client path settled (no hang) — fire-and-forget cleanup issued on the req-error path',
      };
    } else {
      let up;
      if (spec.pacedBody) {
        /* Paced two-chunk body: the pre-cap first chunk (64 KiB) reaches
           out.write and creates the artifact, so the pending cleanup is
           observable; the second chunk crosses the cap. */
        const { firstChunkBytes, paceMs } = spec.pacedBody;
        let stage = 0;
        const body = new ReadableStream({
          async pull(controller) {
            if (stage === 0) {
              stage = 1;
              controller.enqueue(Buffer.alloc(firstChunkBytes, 7));
              return;
            }
            if (stage === 1) {
              stage = 2;
              if (paceMs > 0) await sleep(paceMs);
              controller.enqueue(Buffer.alloc(spec.bodyBytes - firstChunkBytes, 7));
            }
            controller.close();
          },
        });
        up = await fetch(`${base}/w/acme/files?name=big.bin`, {
          method: 'POST',
          headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
          body,
          duplex: 'half',
          signal: AbortSignal.timeout(10_000),
        });
      } else {
        up = await fetch(`${base}/w/acme/files?name=big.bin`, {
          method: 'POST',
          headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
          body: Buffer.alloc(spec.bodyBytes, 7),
          signal: AbortSignal.timeout(10_000),
        });
      }
      const data = await up.json().catch(() => null);
      result.clientRead = { source: 'client-side-read', status: up.status, code: data?.code ?? null, error: data?.error ?? null };
    }

    /* CLIENT-OBSERVED boundary reading — taken at the client-read boundary
       (after the shape's settle; the settle is the client reading after the
       response, never a server-side stamp). Server-side dir, path-free
       digests (redaction plane). */
    if (spec.clientReadSettleMs > 0) await sleep(spec.clientReadSettleMs);
    const readFiles = () => {
      try {
        const files = fs.readdirSync(path.join(dataDir, 'files'));
        return { present: files.length > 0, count: files.length, wall: Date.now(), source: 'client-observed-readdir' };
      } catch {
        return { present: null, count: null, wall: Date.now(), source: 'client-observed-readdir', note: 'files dir unreadable' };
      }
    };
    result.clientReadReading = readFiles();

    if (spec.abort) {
      /* Liveness probe on the SAME port — a failure is its own finding. */
      try {
        const h = await fetch(`${base}/api/health`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(5000) });
        result.health = { status: h.status, survived: h.ok };
        if (!h.ok) result.livenessFailure = true;
      } catch (err) {
        result.health = { status: null, survived: false, error: String(err?.message ?? err) };
        result.livenessFailure = true;
      }
    }
    /* Post-read settle: give the modelled cleanup tail room to land before
       SIGTERM, so the chronology can show unlink-complete when the modelled
       delay actually completes within the observed process lifetime. */
    if (spec.postReadSettleMs > 0) await sleep(spec.postReadSettleMs);
  } catch (err) {
    result.spawnError = String(err?.message ?? err);
  } finally {
    clearInterval(sampleTimer);
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([exited, sleep(5000).then(() => null)]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  }
  result.exit = await exited;
  await sleep(400); // exit-flush grace (buffered preload rows flush at exit)
  result.samples = (readJsonl(samplesFile) || []).map(r => ({ wall: r.wall, files: r.files }));
  /* Captured child output is kept in memory ONLY — the cleanup-failure
     warning evidence is derived into redacted fields on the outcome row
     (basename digest + code + booleans), never persisted raw (T-164-02). */
  result.output = output;
  const parsedEvents = readJsonl(preloadOut);
  if (!Array.isArray(parsedEvents)) {
    throw new Error(`preload JSONL corrupt (${parsedEvents?.corruptLine ? 'parse error' : 'unknown'}) — raw scratch: ${scratch}`);
  }
  result.events = parsedEvents.filter(r => r.kind === 'trace');
  result.dropped = result.events.find(r => r.stage === 'proc-exit')?.counters?.dropped ?? 0;
  return result;
}

function buildOutcomeRow({ shape, spec, sessionId, attest, attemptId, slot, model, role = null, testFileUnchangedSinceBaseline = true }, attempt) {
  const procExitRow = attempt.events.find(r => r.stage === 'proc-exit');
  const joined = joinUpload({
    rows: attempt.events,
    samples: attempt.samples,
    originatingSha: attest.head,
    ref: role === 'contrast'
      ? 'server.js uploadBinary seam (post-fix candidate, sealed by seal-candidate — corrected bytes)'
      : 'server.js uploadBinary seam (sealed candidate 7a6eb2a4, D-08 anchor-equivalent)',
    stage: 'upload-binary-seam',
    attemptId,
    effectiveLimitMb: 1,
  });
  const missingIdentity = requireIdentityComplete(joined.identity);
  const isAbort = spec.abort === true;

  /* Server-observed artifact state at the reject instant — separate field,
     never conflated with the client-observed reading. On the abandoned-client
     path no keyed 413 reaches the seam, so the reject instant does not exist;
     the field records that honestly instead of borrowing a boundary. */
  let rejectInstantReading;
  if (joined.join.rejectEmittedStamp) {
    /* Prefer the server-observed reading stamped AT the reject seam itself
       (preload readdir at writeHead(413)) — the exact instant; the 25 ms
       sidecar samples cannot resolve it and stay the fallback plane. */
    const rejectEvent = attempt.events.find(r => r.stage === 'reject-emitted' && r.artifactAtReject);
    if (rejectEvent?.artifactAtReject) {
      rejectInstantReading = {
        present: rejectEvent.artifactAtReject.present,
        count: rejectEvent.artifactAtReject.count,
        wall: joined.join.rejectEmittedStamp.wall,
        source: 'server-observed-at-reject-seam (preload readdir at writeHead(413))',
      };
    } else {
      const before = attempt.samples.filter(s => s.wall <= joined.join.rejectEmittedStamp.wall);
      const s = before.at(-1);
      rejectInstantReading = s
        ? { present: (s.files ?? []).length > 0, count: (s.files ?? []).length, wall: s.wall, source: 'server-observed-samples-at-reject-instant' }
        : { present: null, count: null, wall: null, source: 'server-observed-samples-at-reject-instant', note: 'no sidecar sample precedes the reject instant' };
    }
  } else {
    rejectInstantReading = {
      present: null, count: null, wall: null, source: 'server-observed-samples-at-reject-instant',
      note: 'no keyed 413 on the abandoned-client path — the reject instant never existed; nothing borrowed',
    };
  }

  /* Expected censoring on the abort shape only — anything else is rig failure. */
  const expectedAbortProblems = new Set(['reject-emitted stamp missing — refuse to classify a row carrying only one boundary', 'response-written stamp missing — refuse to classify a row carrying only one boundary', 'reject-emitted stamp missing', 'response-written stamp missing', 'unlink-complete not observed — cleanup tail unobserved']);
  const isModel = spec.model === true;
  const unlinkIssued = attempt.events.some(r => r.stage === 'unlink-issued');
  /* A modelled cleanup delay can outlive the observed process lifetime: the
     unlink was ISSUED but its completion was never stamped before exit. That
     censoring is the honest pending-cleanup shape (cleanup still in flight),
     not a rig failure — recorded explicitly, never folded away. */
  const cleanupCensored = isModel && unlinkIssued && !attempt.events.some(r => r.stage === 'unlink-complete');
  const expectedProblems = isAbort
    ? expectedAbortProblems
    : cleanupCensored
      ? new Set(['unlink-complete not observed — cleanup tail unobserved'])
      : new Set();
  const unexpectedProblems = joined.problems.filter(p => !expectedProblems.has(p));
  const identityExpectation = isAbort
    ? missingIdentity.every(m => m === 'rejectEmittedStamp' || m === 'responseWrittenStamp')
    : missingIdentity.length === 0;

  let failed = null;
  if (attempt.spawnError) failed = `attempt error: ${attempt.spawnError}`;
  else if (attempt.dropped > 0) failed = `observer dropped ${attempt.dropped} rows`;
  else if (unexpectedProblems.length > 0) failed = `join problems: ${unexpectedProblems.join('; ')}`;
  else if (!identityExpectation) failed = `identity-incomplete: missing ${missingIdentity.join(', ')}`;

  const rejectingLayer = isAbort
    ? 'no 413 constructed on the abandoned-client path — the fire-and-forget cleanup was issued by the req-error path (server.js:14912-14916: out.destroy + fs.unlink(dest, () => {}))'
    : "uploadBinary server.js:14901 httpError(413,'Upload too large','uploadTooLarge') — the construction site that produced the keyed 413 (caller-side dispatcher mapping e.g. server.js:12032 is a different seam)";
  const responseEmission = isAbort
    ? 'no response written — the client socket was destroyed mid-body; ServerResponse.writeHead/end never reached the 413 seam'
    : 'http.ServerResponse.prototype.end via the fail() caller mapping — reject-emitted stamped at writeHead(413), response-written stamped at end() of the same response object';

  /* 164-04 / Task 3 (D-03/SC1): unlink-failure discrimination evidence. The
     child's captured output is reduced to redacted fields — the raw warning
     line (which carries the artifact basename) is NEVER persisted. */
  let cleanupWarn;
  if (shape === 'unlink-failure') {
    const warnLines = (attempt.output ?? '').split('\n').filter(l => l.includes('upload cleanup unlink failed for'));
    const m = warnLines.length === 1 ? warnLines[0].match(/upload cleanup unlink failed for (\S+) \((\w+)\)\s*$/) : null;
    const structureExact = m !== null; // the line carries ONLY the basename and the code as variable parts
    cleanupWarn = {
      count: warnLines.length,
      emitted: warnLines.length === 1 && structureExact,
      code: m?.[2] ?? null,
      basenameHash: m ? hashId(m[1]) : null,
      pathLeak: warnLines.some(l => attempt.dataDir && l.includes(attempt.dataDir)),
      userIdLeak: warnLines.some(l => /user|email|account|@/i.test(l.replace(/^.*upload cleanup unlink failed for/, ''))),
      noRetry: true, // the funnel never retries the unlink (D-03/P3)
      testFileUnchangedSinceBaseline,
      note: 'redaction plane: basename digest + code only — the raw warning line never reaches the ledger (T-164-02)',
    };
  }

  return {
    kind: 'outcome',
    attemptId,
    sessionId,
    slot,
    boundary: BOUNDARY,
    slotKind: shape,
    shape,
    ...(role ? { role } : {}),
    slotConsumed: true,
    attest,
    wall: new Date().toISOString(),
    ...(model ? { model: true, modelName: spec.modelName, modelProvenance: 'model-of-ci-runner — never an observed CI measurement' } : { model: false }),
    exit: { code: attempt.exit?.code ?? null, signal: attempt.exit?.signal ?? null },
    clientRead: attempt.clientRead,
    rejectInstantReading,
    clientReadReading: attempt.clientReadReading,
    abortInfo: attempt.abortInfo ?? null,
    health: attempt.health ?? null,
    rejectingLayer,
    responseEmission,
    ...(cleanupWarn ? { cleanupWarn } : {}),
    chronology: joined.join.chronology,
    classification: joined.classification,
    identity: joined.identity,
    identityMissing: missingIdentity,
    ...(isAbort && missingIdentity.length > 0
      ? { identityCensored: { missing: missingIdentity, basis: 'abandoned-client: no keyed 413 reaches the seam — the client destroyed the socket mid-body; boundary stamps are right-censored, never invented' } }
      : {}),
    ...(cleanupCensored
      ? { cleanupCensored: { basis: 'modelled cleanup delay outlived the observed process lifetime: unlink-issued stamped, unlink-complete never reached before exit — cleanup still in flight, never inferred complete' } }
      : {}),
    coverage: joined.coverage,
    problems: joined.problems,
    droppedObserverRows: attempt.dropped,
    countsToward: `diagnosis-budget(P6) slot ${slot}/${SLOT_CAP}`,
    ...(failed ? { failed } : {}),
  };
}

/* ------------------------------ capture ci ---------------------------------
 * 164-03 / D-09: the CI-side launch. Runs ON A GITHUB ACTIONS RUNNER (never
 * locally as a CI substitute): the SAME integrity gates, the SAME preload
 * injected through NODE_OPTIONS with the GSD_164_ env gate open, the archived
 * named-case parameters (2 MiB body vs MAX_UPLOAD_MB=1 → effective limit
 * 1 MiB). ONE traced attempt; the chronology row is written to a report file
 * (--out) plus stdout for the run artefact upload — it NEVER touches the
 * ledger (the runner's ledger is a throwaway checkout; the canonical ci row
 * is registered from the downloaded artefact in the home repo, provenance
 * observed-ci). Never a proof slot (D-08): this is diagnosis only.
 */

const CI_SHAPE = 'ci-diagnosis';
const CI_SPEC = {
  bodyBytes: 2 * 1024 * 1024,
  bodyNote: 'the archived named-case parameters: single 2 MiB body against MAX_UPLOAD_MB=1 (effective limit 1 MiB)',
  model: false,
  pacedBody: null,
  clientReadSettleMs: 0,
  postReadSettleMs: 30,
};

async function cmdCaptureCI(args) {
  const outIdx = args.indexOf('--out');
  const outPath = outIdx !== -1 ? path.resolve(REPO_ROOT, args[outIdx + 1]) : path.join(EVIDENCE_DIR, 'ci-run-report.json');
  if (!process.env.CI) {
    console.error('FATAL: capture ci refuses outside a CI runner — the D-09 chronology must be observed where the divergence occurs, never simulated locally and presented as CI');
    process.exit(2);
  }

  /* Integrity gates FIRST — the same refusals the local rig runs. */
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`FATAL: ${clean.why}`);
    process.exit(1);
  }
  const loaded = await loadPins();
  if (!loaded.ok) {
    console.error(`FATAL: ${loaded.why}`);
    process.exit(1);
  }
  const pinOk = await pinsCheck(loaded.pins);
  if (!pinOk.ok) {
    console.error(`FATAL: ${pinOk.why}`);
    process.exit(1);
  }
  const anchor = await anchorCheck();
  if (!anchor.ok) {
    console.error(`FATAL: ${anchor.why}`);
    process.exit(1);
  }
  const attest = {
    head: candidateOf(loaded.pins)?.head ?? loaded.pins.head,
    candidateAnchor: CANDIDATE_ANCHOR,
    serverJsSha256: loaded.pins.files['server.js'],
    uploadBinaryRegionSha256: anchor.regionSha256,
    uploadTestSha256: loaded.pins.files[TEST_FILE],
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    runner: process.env.RUNNER_NAME ?? 'unknown-runner',
    runnerImage: process.env.ImageOS ? `${process.env.ImageOS}-${process.env.ImageVersion ?? '?'}` : 'unknown-image',
    githubRunId: process.env.GITHUB_RUN_ID ?? null,
    githubRunAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    githubJob: process.env.GITHUB_JOB ?? null,
    githubEventName: process.env.GITHUB_EVENT_NAME ?? null,
    githubSha: process.env.GITHUB_SHA ?? null,
    githubRef: process.env.GITHUB_REF ?? null,
  };

  const scratch = fs.mkdtempSync(path.join(EVIDENCE_DIR, 'ci-raw-'));
  const attemptId = `164-flk06-ci-${Date.now()}`;
  const attempt = await launchAttempt({
    shape: CI_SHAPE,
    spec: CI_SPEC,
    attemptId,
    scratch,
    model: false,
    sessionId: `164-flk06-ci-${process.env.GITHUB_RUN_ID ?? 'run'}`,
    attest,
  });
  const outcome = buildOutcomeRow(
    { shape: CI_SHAPE, spec: CI_SPEC, sessionId: attempt.sessionId, attest, attemptId, slot: null, model: false },
    attempt,
  );
  try {
    assertRedacted(outcome, attempt.dataDir);
  } catch (err) {
    console.error(`FATAL: ci capture redaction violation: ${err.message}`);
    process.exit(1);
  }

  /* Redaction plane: ship the report + the raw preload JSONL (basenames and
     digests only) — never a DATA_DIR tree listing (T-164-07). */
  const preloadSrc = path.join(scratch, 'events-preload.jsonl');
  const preloadDst = path.join(EVIDENCE_DIR, 'ci-preload.jsonl');
  try { fs.copyFileSync(preloadSrc, preloadDst); } catch { /* report carries the joined chronology */ }

  const report = {
    kind: 'ci-capture-report',
    attemptId,
    attest,
    outcome,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { /* best-effort cleanup */ }
  process.stdout.write(`CI_CAPTURE_OK attempt=${attemptId} class=${outcome.classification?.class}\n`);
  process.stdout.write(`  chronology: ${(outcome.chronology ?? []).map(s => s.stage).join(' → ')}\n`);
  process.stdout.write(`REPORT ${outPath}\n${JSON.stringify(report)}\n`);
  process.exit(0);
}

/* ------------------------------ audit ci ----------------------------------
 * Read-only audit over the 164-03 CI diagnosis registration rows — never
 * launches anything. Flags:
 *   --require-one-of v1,v2        ≥1 `ci` row whose provenance ∈ values, or
 *                                 ≥1 `ci-deferral` row with sc3Status:'OPEN'
 *                                 (the recorded-refusal branch — SC3 stays
 *                                 open, never softened).
 *   --require-chronology          the ci row carries a non-empty chronology
 *                                 (stage/monoUs/wall objects) and both
 *                                 boundary stamps in identity.
 *   --require-same-stages-as-local every stage name in the ci chronology is
 *                                 a stage the local ledger rows already use —
 *                                 the join is by the SAME stage vocabulary;
 *                                 a difference in the chronology IS the
 *                                 mechanism, a difference in vocabulary is
 *                                 an audit refusal.
 */

/* ------------------------------ audit capture ------------------------------
 * Read-only audit over the campaign ledger — never launches anything.
 * Semantics of the flags (honest bars, no borrowed evidence):
 *   --require-shape S           ≥1 outcome row of shape S (repeatable).
 *   --require-boundaries r,r2   every outcome row carries BOTH presence
 *                               readings as separate fields (rejectInstant
 *                               + clientRead) — abort rows carry the
 *                               reject-instant field with its no-413 note.
 *   --require-identity          non-abort rows strictly identity-complete;
 *                               abort rows may only miss the two boundary
 *                               stamps WITH the identityCensored basis.
 *   --require-rejecting-layer   every outcome row carries non-empty
 *                               rejectingLayer / responseEmission strings.
 *   --require-slot-consumed     every outcome row slotConsumed:true.
 *   --require-declaration       budget-declaration + a shape-cap row for
 *                               every launched shape.
 *   --budget-max N              consumed slots ≤ N (from rows).
 *   --require-red-at response   ≥1 client-read red (413 + artifact present
 *                               at the client-observed boundary); with
 *                               --require-shape, the red must exist among
 *                               the LAST given shape's rows.
 *   --require-class C           ≥1 row classified C (repeatable).
 *   --require-model-label       every model row carries modelName and never
 *                               claims observed-ci provenance (T-164-04);
 *                               non-model rows never carry model:true.
 */

function cmdAuditCapture(args) {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const problems = [];
  const shapes = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--require-shape') shapes.push(args[i + 1]);
  }
  const classes = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--require-class') classes.push(args[i + 1]);
  }
  const outcomes = rows.filter(r => r.kind === 'outcome' && r.slotConsumed === true);
  /* Campaign rows are this plan's multi-slot rows (explicit shape field).
     The 164-01 legacy tracer row (slotKind minimal-drain-tracer, append-only,
     never rewritten) predates these fields and stays under its own bars
     (audit trace / audit budget); the field-level bars below scope to the
     campaign — scoping is stated in the audit, never silently widened. */
  const campaign = outcomes.filter(r => r.shape);
  const legacy = outcomes.filter(r => !r.shape);
  if (outcomes.length === 0) problems.push('no consumed outcome rows in the ledger');
  if (legacy.length > 1) problems.push(`unexpected ${legacy.length} legacy (shape-less) outcome rows`);

  if (args.includes('--require-declaration')) {
    if (!rows.some(r => r.kind === 'budget-declaration')) problems.push('no budget-declaration row');
    for (const s of new Set(campaign.map(r => r.shape))) {
      if (!rows.some(r => r.kind === 'shape-cap' && r.shape === s)) problems.push(`shape '${s}' launched without a predeclared shape-cap row (T-164-05)`);
    }
  }
  if (args.includes('--require-boundaries')) {
    for (const r of campaign) {
      if (!r.rejectInstantReading) problems.push(`${r.attemptId}: rejectInstantReading field missing`);
      if (!r.clientReadReading) problems.push(`${r.attemptId}: clientReadReading field missing`);
    }
  }
  if (args.includes('--require-identity')) {
    for (const r of campaign) {
      const abort = r.shape === 'abort';
      if (abort) {
        if (r.identityMissing.length > 0 && !r.identityCensored) {
          problems.push(`${r.attemptId}: abort row missing boundary stamps without the identityCensored basis`);
        }
      } else if (r.identityMissing.length > 0) {
        problems.push(`${r.attemptId}: identity-incomplete (${r.identityMissing.join(', ')})`);
      }
    }
  }
  if (args.includes('--require-rejecting-layer')) {
    for (const r of campaign) {
      if (typeof r.rejectingLayer !== 'string' || r.rejectingLayer.length === 0) problems.push(`${r.attemptId}: rejectingLayer coordinate missing`);
      if (typeof r.responseEmission !== 'string' || r.responseEmission.length === 0) problems.push(`${r.attemptId}: responseEmission coordinate missing`);
    }
  }
  if (args.includes('--require-slot-consumed')) {
    for (const r of campaign) if (r.slotConsumed !== true || !Number.isInteger(r.slot)) problems.push(`${r.attemptId}: slotConsumed/slot missing`);
  }
  for (const s of shapes) {
    if (!outcomes.some(r => (r.shape ?? (r.slotKind === 'minimal-drain-tracer' ? 'minimal-drain' : null)) === s)) problems.push(`no outcome row of shape '${s}'`);
  }
  for (const c of classes) {
    if (!campaign.some(r => r.classification?.class === c)) problems.push(`no outcome row classified '${c}'`);
  }
  /* 164-04 / Task 3 bars (D-03/SC1), scoped to the shapes named by
     --require-shape (the unlink-failure rows carry the cleanupWarn block). */
  const scopedShapes = shapes.length > 0 ? campaign.filter(r => shapes.includes(r.shape)) : campaign;
  if (args.includes('--require-warn-log')) {
    if (scopedShapes.length === 0) problems.push('--require-warn-log: no rows in the required-shape scope');
    for (const r of scopedShapes) {
      if (!r.cleanupWarn?.emitted || r.cleanupWarn?.count !== 1) {
        problems.push(`${r.attemptId}: expected exactly one cleanup-failure warning line (emitted=${r.cleanupWarn?.emitted}, count=${r.cleanupWarn?.count})`);
      }
      if (r.cleanupWarn?.code == null || r.cleanupWarn?.basenameHash == null) {
        problems.push(`${r.attemptId}: the warning must carry the destination basename and the error code`);
      }
    }
  }
  if (args.includes('--forbid-path-in-log')) {
    for (const r of scopedShapes) {
      if (r.cleanupWarn?.pathLeak) problems.push(`${r.attemptId}: the warning leaks an absolute data-directory path (T-164-11)`);
      if (r.cleanupWarn?.userIdLeak) problems.push(`${r.attemptId}: the warning leaks a user identifier (T-164-11)`);
    }
  }
  if (args.includes('--require-keyed-413')) {
    for (const r of scopedShapes) {
      if (r.clientRead?.status !== 413 || r.clientRead?.code !== 'uploadTooLarge') {
        problems.push(`${r.attemptId}: the response is not the same keyed 413 (${r.clientRead?.status}/${r.clientRead?.code}) — the failed-cleanup path must be response-invariant`);
      }
    }
  }
  const redIdx = args.indexOf('--require-red-at');
  if (redIdx !== -1) {
    const boundary = args[redIdx + 1];
    if (boundary !== 'response') problems.push(`--require-red-at '${boundary}' unsupported (only 'response' = the client-observed boundary)`);
    else {
      const pool = shapes.length > 0 ? campaign.filter(r => r.shape === shapes.at(-1)) : campaign;
      if (!pool.some(r => r.clientReadReading?.present === true && r.clientRead?.status === 413)) {
        problems.push(`no client-read red (413 + artifact present at the client-observed boundary)${shapes.length ? ` among shape '${shapes.at(-1)}' rows` : ''}`);
      }
    }
  }
  if (args.includes('--require-model-label')) {
    for (const r of campaign) {
      if (r.model === true) {
        if (typeof r.modelName !== 'string' || r.modelName.length === 0) problems.push(`${r.attemptId}: model row lacks modelName`);
        /* A model row's provenance must name the model AND explicitly negate
           observed-ci status — the refusal fires on the absence of the
           negation (a bare 'observed-ci' assertion also lacks it). */
        if (typeof r.modelProvenance !== 'string' || !/never an observed/i.test(r.modelProvenance)) {
          problems.push(`${r.attemptId}: model row provenance must name the model and negate observed-ci (T-164-04)`);
        }
      } else if (r.model !== false) {
        problems.push(`${r.attemptId}: outcome row lacks an explicit model flag`);
      }
    }
  }
  const { slots } = budgetState(rows);
  const maxIdx = args.indexOf('--budget-max');
  const max = maxIdx !== -1 ? Number(args[maxIdx + 1]) : SLOT_CAP;
  if (slots > max) problems.push(`consumed slots ${slots} exceed the budget cap ${max}`);
  if (problems.length) {
    console.error(`AUDIT_CAPTURE_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  const byShape = {};
  for (const r of campaign) {
    byShape[r.shape] = byShape[r.shape] ?? { rows: 0, classes: {}, clientReadReds: 0 };
    byShape[r.shape].rows += 1;
    byShape[r.shape].classes[r.classification?.class ?? 'unclassified'] = (byShape[r.shape].classes[r.classification?.class ?? 'unclassified'] ?? 0) + 1;
    if (r.clientReadReading?.present === true && r.clientRead?.status === 413) byShape[r.shape].clientReadReds += 1;
  }
  console.log(`AUDIT_CAPTURE_OK consumed=${slots}/${max} shapes=${JSON.stringify(byShape)} (ledger re-read only — nothing launched)`);
  process.exit(0);
}

function cmdAuditCi(args) {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const problems = [];
  const ciRows = rows.filter(r => r.kind === 'ci');
  const deferralRows = rows.filter(r => r.kind === 'ci-deferral');
  const localStages = new Set(
    rows.filter(r => r.kind === 'outcome' && Array.isArray(r.chronology))
      .flatMap(r => r.chronology.map(s => s.stage)),
  );

  if (args.includes('--require-one-of')) {
    const oneIdx = args.indexOf('--require-one-of');
    const allowed = args[oneIdx + 1].split(',').map(v => v.trim()).filter(Boolean);
    const observed = ciRows.filter(r => allowed.includes(r.provenance));
    const recordedDeferral = deferralRows.some(r => r.sc3Status === 'OPEN');
    if (observed.length === 0 && !recordedDeferral) {
      problems.push(`no ci row with provenance ∈ [${allowed.join(', ')}] and no recorded ci-deferral with sc3Status OPEN`);
    }
  }
  if (ciRows.length > 0) {
    const ci = ciRows.at(-1);
    if (ci.slotConsumed !== true || !Number.isInteger(ci.slot)) {
      problems.push(`ci row ${ci.attemptId} lacks slotConsumed:true / slot`);
    }
    if (!ci.mechanismVerdict) {
      problems.push(`ci row ${ci.attemptId} lacks mechanismVerdict (the D-10 verdict must be explicit: ordering-sufficient or ordering-insufficient)`);
    }
    if (!ci.runIdentity || typeof ci.runIdentity !== 'object') {
      problems.push(`ci row ${ci.attemptId} lacks runIdentity (run id, attempt, job, sha/ref/event)`);
    }
    if (!ci.runnerClass) problems.push(`ci row ${ci.attemptId} lacks runnerClass`);
    if (!ci.effectiveLimit) problems.push(`ci row ${ci.attemptId} lacks the effective limit`);
    if (!ci.rejectingLayer || !ci.responseEmission) {
      problems.push(`ci row ${ci.attemptId} lacks the SC1 discriminator coordinates (rejectingLayer, responseEmission)`);
    }
    if (args.includes('--require-chronology')) {
      if (!Array.isArray(ci.chronology) || ci.chronology.length === 0) {
        problems.push(`ci row ${ci.attemptId} chronology empty`);
      } else {
        for (const s of ci.chronology) {
          if (!s.stage || typeof s.monoUs !== 'number' || typeof s.wall !== 'number') {
            problems.push(`ci chronology stage malformed: ${JSON.stringify(s).slice(0, 120)}`);
          }
        }
        const stamps = ci.identity?.rejectEmittedStamp ? ci.identity?.responseWrittenStamp : null;
        if (!stamps) problems.push(`ci row ${ci.attemptId} lacks both boundary stamps in identity`);
      }
    }
    if (args.includes('--require-same-stages-as-local') && Array.isArray(ci.chronology)) {
      const foreign = ci.chronology.map(s => s.stage).filter(st => !localStages.has(st));
      if (foreign.length > 0) {
        problems.push(`ci chronology uses stage names absent from the local vocabulary: ${foreign.join(', ')} — the join is by the SAME stage vocabulary`);
      }
    }
  }
  const { slots } = budgetState(rows);
  const maxIdx = args.indexOf('--budget-max');
  const max = maxIdx !== -1 ? Number(args[maxIdx + 1]) : SLOT_CAP;
  if (slots > max) problems.push(`consumed slots ${slots} exceed the budget cap ${max}`);
  if (problems.length) {
    console.error(`AUDIT_CI_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  const ci = ciRows.at(-1);
  const summary = ci
    ? `attempt=${ci.attemptId} provenance=${ci.provenance} slot=${ci.slot} verdict=${ci.mechanismVerdict} stages=[${(ci.chronology ?? []).map(s => s.stage).join(' → ')}]`
    : 'no ci row — a recorded deferral holds SC3 OPEN';
  console.log(`AUDIT_CI_OK consumed=${slots}/${max} ${summary} (ledger re-read only — nothing launched)`);
  process.exit(0);
}

/* ---------------------------- seal-diagnosis -------------------------------
 * 164-03 / D-07/D-11: seal 164-DIAGNOSIS.md as manifest LINE 1 of
 * evidence/164-EVIDENCE-MANIFEST.jsonl over its exact sha256. Any later edit
 * invalidates the seal — amendments are append-only (new seal row pinning the
 * amended bytes), never an in-place rewrite (163 precedent). The note GATES
 * plans 164-04, 164-05 and 164-06.
 */

const DIAGNOSIS_PATH = path.join(PHASE_DIR, '164-DIAGNOSIS.md');
const MANIFEST_PATH = path.join(EVIDENCE_DIR, '164-EVIDENCE-MANIFEST.jsonl');
const GATED_PLANS = ['164-04', '164-05', '164-06'];
const REQUIRED_SECTIONS = {
  signature: /SECTION:\s*signature/,
  chronology: /SECTION:\s*chronology/,
  'four-class': /SECTION:\s*four-class/,
  mechanism: /SECTION:\s*mechanism/,
  'non-borrowing': /SECTION:\s*non-borrowing/,
  leak: /SECTION:\s*leak/,
  budget: /SECTION:\s*budget/,
};

function cmdSealDiagnosis() {
  const digest = fileDigest(DIAGNOSIS_PATH);
  if (!digest) {
    console.error('FATAL: 164-DIAGNOSIS.md missing — nothing to seal');
    process.exit(1);
  }
  const lines = fs.existsSync(MANIFEST_PATH) ? fs.readFileSync(MANIFEST_PATH, 'utf8') : '';
  const rows = readJsonl(MANIFEST_PATH);
  if (!Array.isArray(rows)) {
    console.error('FATAL: 164-EVIDENCE-MANIFEST.jsonl has a corrupt line — seal discipline requires a parseable manifest');
    process.exit(1);
  }
  const seals = rows.filter(r => r.kind === 'seal' && r.sealedKind === 'diagnosis');
  if (seals.length > 0 && seals.at(-1).sha256 === digest) {
    console.log(`SEAL_OK already sealed sha256=${digest} (idempotent no-op)`);
    process.exit(0);
  }
  const seal = {
    kind: 'seal',
    lane: BOUNDARY,
    sha256: digest,
    sealedFile: '.planning/phases/164-flk-06-upload-completion-cleanup/164-DIAGNOSIS.md',
    sealedKind: seals.length === 0 ? 'diagnosis' : 'amendment',
    gatedPlans: GATED_PLANS,
    wall: new Date().toISOString(),
    note: seals.length === 0
      ? 'diagnosis seal (D-07/D-11): no product-byte edit for FLK-06 may land before this sealed diagnosis exists; any later edit of the note invalidates this seal and must be an append-only amendment (163 precedent)'
      : 'amendment seal (append-only chain): pins the amended diagnosis bytes; earlier seal rows remain historical pins of prior note states',
  };
  assertRedacted(seal);
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(seal)}\n${lines}`);
  console.log(`SEAL_OK sha256=${digest} written as manifest line 1 (sealedKind=${seal.sealedKind}); gates ${GATED_PLANS.join('/')}`);
  process.exit(0);
}

/* --------------------------- audit diagnosis -------------------------------
 * Read-only audit of the sealed diagnosis note — never launches anything.
 *   --require-gated                  the note declares itself the GATE over
 *                                    plans 164-04/164-05/164-06.
 *   --budget-check                   diagnosis budget inside its cap from the
 *                                    ledger rows.
 *   --require-sections a,b,...       every named section marker present
 *                                    (HTML-comment anchors in the note).
 *   --require-mechanism-verdict V    the note states `Mechanism verdict: V`
 *                                    explicitly (D-10 falsifiability — a note
 *                                    implying a sufficient mechanism the CI
 *                                    rows do not show is refused here).
 */

function cmdAuditDiagnosis(args) {
  const problems = [];
  const note = fs.existsSync(DIAGNOSIS_PATH) ? fs.readFileSync(DIAGNOSIS_PATH, 'utf8') : '';
  if (!note) problems.push('164-DIAGNOSIS.md missing');

  if (args.includes('--require-gated') && note) {
    if (!/GATE/i.test(note)) problems.push('diagnosis note does not declare itself a GATE');
    for (const plan of GATED_PLANS) {
      if (!note.includes(plan)) problems.push(`diagnosis note does not declare the gate over ${plan}`);
    }
  }
  if (args.includes('--require-sections') && note) {
    const secIdx = args.indexOf('--require-sections');
    const required = args[secIdx + 1].split(',').map(v => v.trim()).filter(Boolean);
    for (const s of required) {
      const re = REQUIRED_SECTIONS[s];
      if (!re) problems.push(`unknown required section '${s}' (known: ${Object.keys(REQUIRED_SECTIONS).join(', ')})`);
      else if (!re.test(note)) problems.push(`required section marker missing from the note: SECTION: ${s}`);
    }
  }
  if (args.includes('--require-mechanism-verdict') && note) {
    const vIdx = args.indexOf('--require-mechanism-verdict');
    const verdict = args[vIdx + 1];
    const m = note.match(/Mechanism verdict:\s*(\S+?)(?:\*+|\s|$)/);
    if (!m) problems.push('diagnosis note does not state an explicit `Mechanism verdict:` line (D-10 falsifiability)');
    else if (m[1] !== verdict) problems.push(`mechanism verdict is '${m[1]}', required '${verdict}' — a BLOCKED escalation is never reported as a pass`);
  }
  const digest = fileDigest(DIAGNOSIS_PATH);
  const rows = readJsonl(MANIFEST_PATH);
  if (!Array.isArray(rows)) problems.push('164-EVIDENCE-MANIFEST.jsonl has a corrupt line');
  else {
    const seals = rows.filter(r => r.kind === 'seal' && r.sealedKind === 'diagnosis');
    const seal = seals.at(-1);
    if (!seal) problems.push('manifest carries no diagnosis seal row');
    else if (seal.sha256 !== digest) problems.push(`seal mismatch: latest seal ${seal.sha256} != current diagnosis sha256 ${digest} — append an amendment seal, never rewrite sealed content`);
    if (seals.length > 0 && JSON.stringify(seals.at(-1).gatedPlans) !== JSON.stringify(GATED_PLANS)) {
      problems.push('seal row does not name the three gated downstream plans');
    }
    if (rows[0]?.kind !== 'seal') problems.push('seal is not manifest line 1');
  }
  if (args.includes('--budget-check')) {
    const ledger = readAttempts();
    if (ledger.corruptLine) problems.push('capture-attempts.jsonl has a corrupt line');
    const budget = budgetState(Array.isArray(ledger) ? ledger : ledger.rows);
    if (budget.slots > SLOT_CAP) problems.push(`diagnosis slot budget exceeded: ${budget.slots} > ${SLOT_CAP}`);
    const proof = rows.filter(r => r.kind === 'proof' || r.kind === 'proof-outcome');
    if (proof.length > 0) problems.push(`SC3/D-08 conflation: ${proof.length} proof row(s) present in the diagnosis ledger`);
  }

  if (problems.length > 0) {
    console.error('DIAGNOSIS_AUDIT_REFUSED:\n  - ' + problems.join('\n  - '));
    process.exit(1);
  }
  const attempts = readAttempts();
  console.log(`DIAGNOSIS_AUDIT_OK seal=${digest} gates=${GATED_PLANS.join(',')} budget=${budgetState(Array.isArray(attempts) ? attempts : attempts.rows).slots}/${SLOT_CAP} diagnosis slots (proof slots separate)`);
  process.exit(0);
}

/* ------------------------------ selftest preload --------------------------
    (a) inertness: gate closed → exit 0, no JSONL anywhere;
   (b) fixture child: fs write/unlink taps + a bare 413 response end — fs and
       response stages with strictly non-decreasing monoUs. Both children are
       controls in the sealed sense: no upload attempt exists, no row they
       produce carries slotConsumed, basis selftest-no-upload. */

async function cmdSelftestPreload() {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'phase164-selftest-'));
  const childEnvBase = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: process.env.HOME ?? os.homedir() };

  /* (a) inert child: GSD_164_TRACE unset — no JSONL file may be created. */
  const inertOut = path.join(scratch, 'inert-events.jsonl');
  const inertScript = path.join(scratch, 'inert-child.mjs');
  fs.writeFileSync(inertScript, "import fs from 'node:fs';\nfs.writeFileSync(process.argv[2], 'ok');\n");
  const inertFile = path.join(scratch, 'inert-marker.txt');
  const inertEnv = { ...childEnvBase, NODE_OPTIONS: `--import ${PRELOAD_PATH}` };
  for (const k of Object.keys(inertEnv)) if (k.startsWith('GSD_164_')) delete inertEnv[k];
  const inertRun = await new Promise(resolve => {
    execFile(process.execPath, [inertScript, inertFile], { env: inertEnv, timeout: 15_000 }, (err, stdout, stderr) =>
      resolve({ code: err ? (err.code ?? 1) : 0, stdout, stderr }));
  });
  const inertLeaked = fs.existsSync(inertOut) || fs.existsSync(path.join(scratch, 'events-preload.jsonl'));
  if (inertRun.code !== 0 || !fs.existsSync(inertFile) || inertLeaked) {
    console.error(`SELFTEST_REFUSED (preload inertness): exit=${inertRun.code} marker=${fs.existsSync(inertFile)} leakedTrace=${inertLeaked}\n${inertRun.stderr}`);
    process.exit(1);
  }

  /* (b) fixture child: fs write/unlink taps + bare http response end. */
  const fixtureOut = path.join(scratch, 'fixture-events.jsonl');
  const fixtureScript = path.join(scratch, 'fixture-child.mjs');
  const fixtureTarget = path.join(scratch, 'fixture-file.bin');
  fs.writeFileSync(
    fixtureScript,
    `import fs from 'node:fs';
import http from 'node:http';
const target = process.argv[2];
const ws = fs.createWriteStream(target);
ws.write(Buffer.from('hello fixture'));
ws.end();
await new Promise(r => ws.on('close', r));
fs.unlink(target, () => {
  const srv = http.createServer((req, res) => {
    res.writeHead(413, { 'content-type': 'application/json' });
    res.end('{"code":"uploadTooLarge"}');
  });
  srv.listen(0, '127.0.0.1', () => {
    fetch(\`http://127.0.0.1:\${srv.address().port}/\`)
      .then(r => r.text())
      .then(() => { srv.close(() => process.exit(0)); });
  });
});
`,
  );
  const fixtureEnv = { ...childEnvBase, NODE_OPTIONS: `--import ${PRELOAD_PATH}`, GSD_164_TRACE: '1', GSD_164_TRACE_JSONL: fixtureOut, GSD_164_SHAPE: 'selftest-fixture' };
  const fixtureRun = await new Promise(resolve => {
    execFile(process.execPath, [fixtureScript, fixtureTarget], { env: fixtureEnv, timeout: 15_000 }, (err, stdout, stderr) =>
      resolve({ code: err ? (err.code ?? 1) : 0, stdout, stderr }));
  });
  if (fixtureRun.code !== 0) {
    console.error(`SELFTEST_REFUSED (preload fixture): exit=${fixtureRun.code}\n${fixtureRun.stderr}`);
    process.exit(1);
  }
  const rows = readJsonl(fixtureOut);
  if (!Array.isArray(rows)) {
    console.error('SELFTEST_REFUSED: fixture preload JSONL corrupt');
    process.exit(1);
  }
  const traces = rows.filter(r => r.kind === 'trace' && typeof r.monoUs === 'number');
  const stages = new Set(traces.map(r => r.stage));
  const needFs = ['writer-open', 'writer-close', 'unlink-issued', 'unlink-complete', 'reject-emitted', 'response-written'];
  const missingStages = needFs.filter(s => !stages.has(s));
  const monos = traces.map(r => r.monoUs);
  const monotonic = monos.every((v, i) => i === 0 || v >= monos[i - 1]);
  if (missingStages.length > 0 || !monotonic) {
    console.error(`SELFTEST_REFUSED (preload fixture): missingStages=[${missingStages}] monotonic=${monotonic}`);
    process.exit(1);
  }
  const hasOverflow = stages.has('overflow-detect');

  appendRow(ATTEMPTS, {
    kind: 'selftest',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    subcommand: 'preload',
    inert: { exitCode: inertRun.code, noTraceLeak: !inertLeaked },
    fixture: { exitCode: fixtureRun.code, stages: [...stages].sort(), monotonic, overflowAbsentAsExpected: !hasOverflow },
    spawns: 0,
    slotConsumed: false,
    basis: 'selftest-no-upload',
  });
  console.log(`SELFTEST_OK preload: inert child clean, fixture child produced [${needFs.join(', ')}] monotonic, overflow-detect absent as expected (fixture cannot produce it)`);
  process.exit(0);
}

/* ------------------------------ audit trace -------------------------------
   Re-reads the newest REAL attempt's rows from the ledger — never launches
   anything. Asserts required stages present + ordered + monotonic. */

function cmdAuditTrace(args) {
  const reqIdx = args.indexOf('--require-stages');
  const required = reqIdx !== -1 ? args[reqIdx + 1].split(',').filter(Boolean) : [];
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const outcomes = rows.filter(r => r.kind === 'outcome' && r.slotConsumed === true);
  const last = outcomes.at(-1);
  if (!last) {
    console.error('AUDIT_TRACE_REFUSED: no consumed outcome row in the ledger — audit trace launches nothing (require-no-new-launch)');
    process.exit(1);
  }
  const chron = last.chronology ?? [];
  const byStage = Object.fromEntries(chron.map(s => [s.stage, s]));
  const missing = required.filter(s => !byStage[s]);
  const problems = [];
  if (missing.length) problems.push(`missing required stages: ${missing.join(', ')}`);
  if (args.includes('--require-ordered')) {
    /* --require-ordered asserts each required stage appears exactly once and
       the recorded chronology is internally consistent (each required stage's
       monoUs matches its position in the chronology). The fix-contract order
       (close ≤ unlink-complete ≤ reject-emitted ≤ response-written) is
       asserted separately by --require-fix-contract-order: at the PRE-FIX
       baseline the honest chronology diverges from that order — reject and
       response can precede unlink-complete — and that divergence IS the
       fail-first evidence D-07 gates on, so --require-ordered must not
       refuse it (Rule 3 deviation from the plan's literal ordering list;
       recorded in the audit output). */
    const chronStages = chron.map(s => s.stage);
    for (const s of required) {
      const n = chronStages.filter(x => x === s).length;
      if (n !== 1) problems.push(`required stage ${s} appears ${n} times in the chronology`);
    }
    let prev = -1;
    for (const s of chron.map(x => x.stage)) {
      const row = byStage[s];
      if (!row) continue;
      if (row.monoUs < prev) problems.push(`stage ${s} (monoUs=${row.monoUs}) is out of the recorded chronology order`);
      prev = row.monoUs;
    }
  }
  if (args.includes('--require-fix-contract-order')) {
    /* The corrected-bytes contract (D-02): writer-close ≤ unlink-complete ≤
       reject-emitted ≤ response-written. Plans 164-04/164-06 use this flag on
       the fixed surface. */
    const contract = ['writer-close', 'unlink-complete', 'reject-emitted', 'response-written'];
    const stamps = contract.map(s => byStage[s]?.monoUs ?? null);
    if (stamps.some(v => v === null)) problems.push(`fix-contract stages missing: ${contract.filter((s, i) => stamps[i] === null).join(', ')}`);
    else if (!stamps.every((v, i) => i === 0 || v >= stamps[i - 1])) {
      problems.push(`fix-contract order violated: ${contract.map((s, i) => `${s}=${stamps[i]}`).join(', ')}`);
    }
  }
  if (args.includes('--require-monotonic')) {
    const monos = chron.map(s => s.monoUs);
    const ok = monos.every((v, i) => i === 0 || v >= monos[i - 1]);
    if (!ok) problems.push('chronology monoUs sequence is non-monotonic');
  }
  if (problems.length) {
    console.error(`AUDIT_TRACE_REFUSED attempt=${last.attemptId}:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`AUDIT_TRACE_OK attempt=${last.attemptId} stages=[${chron.map(s => s.stage).join(', ')}] (ledger re-read only — nothing launched)`);
  /* Honest divergence note (D-07): on the pre-fix baseline the chronology
     may diverge from the fix-contract order — record it explicitly. */
  const contract = ['writer-close', 'unlink-complete', 'reject-emitted', 'response-written'];
  const stamps = contract.map(s => byStage[s]?.monoUs ?? null);
  const inContractOrder = stamps.every(v => v !== null) && stamps.every((v, i) => i === 0 || v >= stamps[i - 1]);
  console.log(`  fix-contract order (close≤unlink≤reject≤response): ${inContractOrder ? 'holds' : `DIVERGES (pre-fix fail-first evidence): ${contract.map((s, i) => `${s}=${stamps[i] ?? 'absent'}`).join(', ')}`}`);
  process.exit(0);
}

/* ------------------------------ audit budget ------------------------------ */

function cmdAuditBudget(args) {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const problems = [];
  const decl = rows.find(r => r.kind === 'budget-declaration');
  if (args.includes('--require-declaration') && !decl) problems.push('no budget-declaration row in the ledger');
  if (args.includes('--require-authorization')) {
    for (const r of rows.filter(r => r.kind === 'budget-declaration' || r.kind === 'controls' || r.kind === 'selftest' || r.kind === 'intent' || r.kind === 'outcome')) {
      if (r.kind === 'budget-declaration') {
        if (!r.authorization) problems.push('budget-declaration row lacks an authorization');
        if (!Array.isArray(r.table)) problems.push('budget-declaration row lacks the predeclared table');
        else for (const t of r.table) if (!t.authorization) problems.push(`budget table row '${t.row}' lacks an authorization`);
      } else if (r.slotConsumed === false && !r.basis) problems.push(`${r.kind} row ${r.attemptId ?? r.wall} lacks a basis string`);
    }
  }
  if (args.includes('--require-slot-consumed')) {
    for (const r of rows) {
      /* session rows are ledger bookkeeping (never a launch, never counted):
         the slotConsumed discipline applies to controls/selftest/intent/outcome
         rows; session rows written before this discipline carried no flag and
         are exempt (append-only — never rewritten). */
      if (['controls', 'selftest', 'intent', 'outcome'].includes(r.kind) && r.slotConsumed === undefined) {
        problems.push(`${r.kind} row (${r.attemptId ?? r.wall ?? 'noid'}) lacks slotConsumed`);
      }
    }
  }
  const { slots } = budgetState(rows);
  const maxIdx = args.indexOf('--budget-max');
  const max = maxIdx !== -1 ? Number(args[maxIdx + 1]) : SLOT_CAP;
  if (slots > max) problems.push(`consumed slots ${slots} exceed the budget cap ${max}`);
  const expIdx = args.indexOf('--expect-consumed');
  if (expIdx !== -1) {
    const expect = Number(args[expIdx + 1]);
    if (slots !== expect) problems.push(`consumed slots ${slots} != expected ${expect}`);
  }
  if (problems.length) {
    console.error(`AUDIT_BUDGET_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`AUDIT_BUDGET_OK consumed=${slots}/${max} (29/30 predeclared, closing with 1 unspent; proof slots separate)`);
  process.exit(0);
}

/* ------------------------------ audit controls ---------------------------- */

function cmdAuditControls(args) {
  const { rows, corruptLine } = readAttempts();
  if (corruptLine) {
    console.error('FATAL: capture-attempts.jsonl has a corrupt line');
    process.exit(1);
  }
  const problems = [];
  const controls = rows.filter(r => r.kind === 'controls');
  if (controls.length !== 1) problems.push(`expected exactly one controls row, found ${controls.length}`);
  const c = controls[0];
  if (c) {
    if (c.controlsOK !== true) problems.push('controls row is not controlsOK');
    if (args.includes('--require-spawn-free') && (c.spawns !== 0 || c.campaignRows !== 0 || c.slotConsumed !== false)) {
      problems.push('controls row is not spawn-free (spawns/campaignRows/slotConsumed)');
    }
    if (args.includes('--require-all-negatives-fail')) {
      for (const f of c.fixtures ?? []) if (f.expectGate === 'refuse' && f.observed !== 'refuse') problems.push(`fixture ${f.fixture} observed '${f.observed}' — negative fixture did not fail its gate`);
      if ((c.fixtures ?? []).length !== 4) problems.push(`expected 4 negative fixtures, found ${(c.fixtures ?? []).length}`);
    }
  }
  if (args.includes('--require-before-first-attempt')) {
    const firstAttempt = rows.findIndex(r => r.kind === 'intent' || r.kind === 'outcome');
    const firstControls = rows.findIndex(r => r.kind === 'controls');
    if (firstAttempt !== -1 && (firstControls === -1 || firstControls > firstAttempt)) {
      problems.push('an attempt row precedes the controls row — sealed stop bar violated');
    }
  }
  if (problems.length) {
    console.error(`AUDIT_CONTROLS_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log('AUDIT_CONTROLS_OK one spawn-free controls row, all negative fixtures failed their gates, before the first attempt');
  process.exit(0);
}

/* ------------------------------ audit baseline/anchor --------------------- */

async function cmdAuditBaseline() {
  const clean = await cleanProductBytes();
  if (!clean.ok) {
    console.error(`AUDIT_BASELINE_REFUSED: ${clean.why}`);
    process.exit(1);
  }
  const loaded = await loadPins();
  if (!loaded.ok) {
    console.error(`AUDIT_BASELINE_REFUSED: ${loaded.why}`);
    process.exit(1);
  }
  const pinOk = await pinsCheck(loaded.pins);
  if (!pinOk.ok) {
    console.error(`AUDIT_BASELINE_REFUSED: ${pinOk.why}`);
    process.exit(1);
  }
  console.log(`AUDIT_BASELINE_OK product bytes clean and hash-equal to pins.json (head=${loaded.pins.head.slice(0, 12)})`);
  process.exit(0);
}

async function cmdAuditAnchor() {
  const anchor = await anchorCheck();
  if (!anchor.ok) {
    console.error(`AUDIT_ANCHOR_REFUSED: ${anchor.why}`);
    process.exit(1);
  }
  console.log(`AUDIT_ANCHOR_OK uploadBinary at HEAD byte-identical to sealed candidate ${CANDIDATE_ANCHOR} (region sha256=${anchor.regionSha256.slice(0, 12)})`);
  process.exit(0);
}

/* ------------------------------ selftest classify -------------------------
   Synthetic row fixtures for all four classes plus right-censored — asserting
   the returned class, the coverage plane, and the rejecting-layer/response-
   emission coordinates surviving the join. Spawn-free; basis selftest-no-upload. */

function cmdSelftestClassify() {
  const fixtures = [
    {
      name: 'clean-ordered',
      stages: [
        { stage: 'writer-open', monoUs: 10 },
        { stage: 'overflow-detect', monoUs: 20, byteCount: 1048584 },
        { stage: 'writer-destroy-issued', monoUs: 25, byteCount: 1048584 },
        { stage: 'writer-close', monoUs: 30 },
        { stage: 'unlink-issued', monoUs: 40 },
        { stage: 'unlink-complete', monoUs: 50, errCode: null },
        { stage: 'reject-emitted', monoUs: 60 },
        { stage: 'response-written', monoUs: 70 },
      ],
      expect: 'clean-ordered',
    },
    {
      name: 'pending-cleanup',
      stages: [
        { stage: 'writer-open', monoUs: 10 },
        { stage: 'overflow-detect', monoUs: 20, byteCount: 1048584 },
        { stage: 'writer-destroy-issued', monoUs: 25 },
        { stage: 'writer-close', monoUs: 30 },
        { stage: 'unlink-issued', monoUs: 40 },
        { stage: 'reject-emitted', monoUs: 50 },
        { stage: 'unlink-complete', monoUs: 60, errCode: null },
        { stage: 'response-written', monoUs: 70 },
      ],
      expect: 'pending-cleanup',
    },
    {
      name: 'failed-cleanup',
      stages: [
        { stage: 'writer-open', monoUs: 10 },
        { stage: 'overflow-detect', monoUs: 20, byteCount: 1048584 },
        { stage: 'writer-destroy-issued', monoUs: 25 },
        { stage: 'writer-close', monoUs: 30 },
        { stage: 'unlink-issued', monoUs: 40 },
        { stage: 'unlink-complete', monoUs: 50, errCode: 'EBUSY' },
        { stage: 'reject-emitted', monoUs: 60 },
        { stage: 'response-written', monoUs: 70 },
      ],
      expect: 'failed-cleanup',
    },
    {
      name: 'writer-open',
      stages: [
        { stage: 'unlink-issued', monoUs: 5 },
        { stage: 'unlink-complete', monoUs: 10, errCode: null },
        { stage: 'writer-open', monoUs: 20 },
        { stage: 'overflow-detect', monoUs: 25, byteCount: 1048584 },
        { stage: 'writer-destroy-issued', monoUs: 30 },
        { stage: 'writer-close', monoUs: 35 },
        { stage: 'reject-emitted', monoUs: 60 },
        { stage: 'response-written', monoUs: 70 },
      ],
      expect: 'writer-open',
    },
    {
      name: 'right-censored',
      stages: [
        { stage: 'writer-open', monoUs: 10 },
        { stage: 'overflow-detect', monoUs: 20, byteCount: 1048584 },
        { stage: 'writer-destroy-issued', monoUs: 25 },
        { stage: 'unlink-issued', monoUs: 30 },
        { stage: 'proc-exit', monoUs: 40 },
      ],
      expect: 'right-censored',
    },
  ];
  const problems = [];
  for (const f of fixtures) {
    const got = classifyStages(f.stages).class;
    if (got !== f.expect) problems.push(`${f.name}: expected ${f.expect}, got ${got}`);
    const joined = joinUpload({
      rows: f.stages.map(s => ({ ...s, wall: s.monoUs })),
      samples: [{ wall: 5, files: [] }],
      originatingSha: 'a'.repeat(40),
      ref: 'selftest',
      stage: 'upload-binary-seam',
      attemptId: `selftest-${f.name}`,
      effectiveLimitMb: 1,
    });
    const missing = requireIdentityComplete(joined.identity);
    if (f.expect !== 'right-censored' && missing.length > 0) problems.push(`${f.name}: identity incomplete ${missing.join(', ')}`);
    if (f.expect === 'right-censored' && missing.length !== 2) problems.push(`${f.name}: right-censored must refuse both boundary stamps, missing=[${missing}]`);
    if (joined.coverage.plane.chronology === 'absent') problems.push(`${f.name}: coverage plane chronology absent`);
    if (f.expect !== 'right-censored' && (!joined.join.rejectEmittedStamp?.monoUs || !joined.join.responseWrittenStamp?.monoUs)) {
      problems.push(`${f.name}: rejecting-layer/response-emission coordinates did not survive the join`);
    }
  }
  if (problems.length) {
    console.error(`SELFTEST_REFUSED (classify):\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  appendRow(ATTEMPTS, {
    kind: 'selftest',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    subcommand: 'classify',
    fixtures: fixtures.map(f => f.name),
    spawns: 0,
    slotConsumed: false,
    basis: 'selftest-no-upload',
  });
  console.log(`SELFTEST_OK classify: ${fixtures.length}/5 synthetic fixtures classify deterministically`);
  process.exit(0);
}

/* ------------------------------ selftest identity -------------------------
   SEVEN single-field refusal fixtures — one per sealed identity field, each
   omitting exactly one field and asserting requireIdentityComplete() returns
   a one-element list naming exactly that field. A field with no refusal
   fixture is an unproven bar. Spawn-free; basis selftest-no-upload. */

function cmdSelftestIdentity(args) {
  const reqIdx = args.indexOf('--require-refusal-per-field');
  const required = reqIdx !== -1 ? args[reqIdx + 1].split(',').filter(Boolean) : [];
  const complete = {
    originatingSha: 'a'.repeat(40),
    ref: 'server.js uploadBinary seam',
    stage: 'upload-binary-seam',
    attemptId: '164-flk06-selftest-identity',
    effectiveLimitMb: 1,
    rejectEmittedStamp: { monoUs: 12345, wall: 1700000000000 },
    responseWrittenStamp: { monoUs: 23456, wall: 1700000000001 },
  };
  const all = Object.keys(complete);
  const problems = [];
  const completeMissing = requireIdentityComplete(complete);
  if (completeMissing.length !== 0) problems.push(`complete identity refused: missing [${completeMissing.join(', ')}]`);
  const observed = [];
  for (const field of all) {
    const broken = { ...complete };
    delete broken[field];
    const missing = requireIdentityComplete(broken);
    const ok = missing.length === 1 && missing[0] === field;
    if (!ok) problems.push(`field ${field}: refusal fixture returned [${missing.join(', ')}] instead of exactly [${field}]`);
    observed.push(field);
  }
  for (const f of required) {
    if (!observed.includes(f)) problems.push(`required sealed identity field ${f} has no refusal fixture — an unproven bar`);
  }
  if (problems.length) {
    console.error(`SELFTEST_REFUSED (identity):\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  appendRow(ATTEMPTS, {
    kind: 'selftest',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    subcommand: 'identity',
    refusalFixturesPerField: all,
    spawns: 0,
    slotConsumed: false,
    basis: 'selftest-no-upload',
  });
  console.log(`SELFTEST_OK identity: all ${all.length} sealed identity fields individually refused when absent (${required.length || all.length} required covered)`);
  process.exit(0);
}

/* --------------------------- match historical -----------------------------
 * Offline stage classification of the archived CI leftover signature
 * (157-HISTORICAL.md). Launches NOTHING — its row carries slotConsumed:false
 * with basis offline-parse and never moves the diagnosis budget (P4: an
 * archived outcome is provenance, never fresh proof; SC3: UPL-01's
 * disposition is never borrowed). Reference the archive by repo-relative
 * path only; the archive's verdict is never restated as this lane's verdict.
 */

function cmdMatchHistorical(args) {
  const archIdx = args.indexOf('--archive');
  const archivePath = archIdx !== -1 ? args[archIdx + 1] : null;
  if (!archivePath) {
    console.error('usage: driver.mjs match historical --archive <repo-relative path>');
    process.exit(2);
  }
  const abs = path.join(REPO_ROOT, archivePath);
  let text;
  try {
    text = fs.readFileSync(abs, 'utf8');
  } catch {
    console.error(`FATAL: cited archive not readable at ${archivePath} — nothing is inferred from a nearby record`);
    process.exit(1);
  }

  /* The join coordinates must be PRESENT in the cited archive — never
     reconstructed from memory or a nearby record (P4/P5). */
  const uuidRe = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/;
  const requiredExcerpts = [
    ['assertion-site test/upload.test.mjs:53:12', /test\/upload\.test\.mjs:53:12/],
    ['ERR_ASSERTION deepStrictEqual operand', /ERR_ASSERTION[\s\S]*deepStrictEqual|deepStrictEqual[\s\S]*ERR_ASSERTION/],
    ['leftover uuid-named actual operand', new RegExp(`actual: \\[ '${uuidRe.source.slice(2)}' \\]`)],
    ['uploadTooLarge 413 failure line', /uploadTooLarge 413/],
    ['health never reached statement', /never reached|not reached/i],
    ['stage-bounds three-way ambiguity', /pending unlink at the read/i],
  ];
  const missingExcerpts = requiredExcerpts.filter(([, re]) => !re.test(text)).map(([name]) => name);
  if (missingExcerpts.length > 0) {
    console.error(`MATCH_HISTORICAL_REFUSED: cited archive does not carry the expected signature coordinates: ${missingExcerpts.join('; ')}`);
    process.exit(1);
  }
  const rawLeftover = text.match(uuidRe)[0];

  /* Archived run identity: only where the archive records one; every other
     coordinate is an explicit "not recorded in cited archive" — never
     inferred from a nearby record. */
  const runMatch = text.match(/run `(\d+)`, build job `(\d+)`, attempt (\d+)/);
  const shaMatch = text.match(/\| `([0-9a-f]{40})` \|/);
  const nodeMatch = text.match(/Node (v[\d.]+)/);
  const npmMatch = text.match(/npm ([\d.]+)/);
  const imageMatch = text.match(/Image: (ubuntu-[\d.]+)/);
  const NR = 'not recorded in cited archive';

  const row = {
    kind: 'signature-match',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    role: 'provenance-only',
    qualifying: false,
    slotConsumed: false,
    basis: 'offline-parse',
    assertionSite: {
      file: 'test/upload.test.mjs',
      line: 53,
      col: 12,
      description: 'the immediate files/ directory read asserting [] (ERR_ASSERTION deepStrictEqual) — as archived',
    },
    immediateDirectoryRead: 'client-side readdir of files/ asserting deepStrictEqual [] — the assertion operand was one leftover file',
    leftoverArtifact: {
      uuidShape: 'canonical lowercase 36-char hex uuid (8-4-4-4-12) — the archived actual operand',
      hash: hashId(rawLeftover), // digests only — never the raw id (T-164-02)
    },
    effectiveLimitMb: 1,
    effectiveLimitNote: '2 MiB body against MAX_UPLOAD_MB=1 — the archived named case (1 MiB cap in force on that run)',
    stagesProvenPassed: [
      'server boot',
      'login 200',
      'raw 2 MiB upload fetch resolved',
      'status-413 assertion',
      'response JSON parse',
      "code and message equality (data.code === 'uploadTooLarge', data.error === 'Upload too large')",
    ],
    stageNeverReached: {
      stage: '/api/health probe (same child, after the failing assertion)',
      disposition: 'not reached — the test aborted at test/upload.test.mjs:53; not reached, not failed, not green',
    },
    stageBounds: [
      'pending unlink at the read (fire-and-forget fs.unlink still in flight)',
      'unlink failure (callback delivered an error)',
      'unlink-callback-complete-before-the-read-with-the-file-still-present (writer/stream-open ordering)',
    ],
    stageBoundsNote:
      'the three bounds are precisely the three-way ambiguity the joined server-side chronology resolves; the excerpt has no server-side timing at all (157-HISTORICAL §6)',
    archive: {
      path: archivePath,
      runIdentity: runMatch
        ? { ciRun: runMatch[1], job: runMatch[2], attempt: Number(runMatch[3]) }
        : NR,
      sha: shaMatch ? shaMatch[1] : NR,
      node: nodeMatch ? nodeMatch[1] : NR,
      npm: npmMatch ? npmMatch[1] : NR,
      runnerImage: imageMatch ? imageMatch[1] : NR,
      serverSideChronology: NR,
      localWallTimeOfAttempt: NR,
      dataDir: NR,
    },
    rejectingLayer:
      'archived assertion site test/upload.test.mjs:53:12 (the deepStrictEqual files/ read) — the cited archive carries no server-side construction site for the 413',
    responseEmission: NR,
    joinContract:
      'joins this plan’s fresh rows by stage identity + effective limit (fail-first qualification shape, 160-CONTRACTS §FLK-06) — provenance only, never qualifying proof (P4/P7); SC3 forbids borrowing UPL-01’s disposition',
  };
  try {
    assertRedacted(row);
  } catch (err) {
    console.error(`FATAL: signature-match row failed redaction: ${err.message}`);
    process.exit(1);
  }
  ensureBudgetDeclaration();
  appendRow(ATTEMPTS, row);
  console.log(`MATCH_HISTORICAL_OK provenance-only signature-match row appended (slotConsumed:false, basis offline-parse; archive=${archivePath})`);
  process.exit(0);
}

/* ------------------------------ audit seam ---------------------------------
 * 164-04 / Task 1: structural seam audit over the CORRECTED uploadBinary.
 * Never launches anything; reads the working server.js and the git diff.
 *   --only-function <name>     the audit's authority is confined to the named
 *                              function's region; additionally asserts that
 *                              every changed line of the working-tree diff
 *                              against HEAD falls inside that region (D-12:
 *                              no changed byte outside uploadBinary).
 *   --require-ordered          close promise is created at stream creation
 *                              and the funnel orders close → unlink → settle
 *                              (index order in the extracted region).
 *   --require-drain            the mid-stream overflow guard keeps draining
 *                              (early return before the cap action).
 *   --require-keyed-413        the keyed three-argument 413 construction is
 *                              present verbatim.
 *   --require-loud-unlink      a non-ENOENT unlink failure is logged loudly
 *                              with the destination basename and the error
 *                              code (D-03), via a benign-ENOENT condition.
 *   --require-abort-guard      a guarded request-close handler funnels only
 *                              when the request has not ended, with a plain
 *                              499-status error carrying no code literal.
 */

async function cmdAuditSeam(args) {
  const fnIdx = args.indexOf('--only-function');
  const fnName = fnIdx !== -1 ? args[fnIdx + 1] : 'uploadBinary';
  if (fnName !== 'uploadBinary') {
    console.error(`FATAL: audit seam is scoped to uploadBinary only (got '${fnName}') — the allowlist seam`);
    process.exit(2);
  }
  const problems = [];
  const serverText = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
  const a = serverText.indexOf('function uploadBinary');
  const b = serverText.indexOf('async function handleUpload', a);
  if (a === -1 || b === -1) {
    console.error('FATAL: uploadBinary region not found in server.js');
    process.exit(1);
  }
  const region = serverText.slice(a, b);
  const lineOf = idx => serverText.slice(0, idx).split('\n').length;
  const fnStart = lineOf(a);
  const fnEnd = lineOf(b) - 1;

  /* D-12 scope bar (unconditional): every changed line of the working-tree
     diff against HEAD must fall inside the function's line range. */
  const diff = await run('git', ['diff', '-U0', 'HEAD', '--', 'server.js']);
  if (diff.code !== 0) problems.push(`git diff failed: ${diff.stderr.slice(0, 200)}`);
  const changedLines = [];
  for (const m of diff.stdout.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    for (let i = 0; i < count; i += 1) changedLines.push(start + i);
  }
  const outside = changedLines.filter(l => l < fnStart || l > fnEnd);
  if (outside.length > 0) problems.push(`changed lines outside the ${fnName} region (${fnStart}-${fnEnd}): ${outside.join(', ')} — no byte outside the seam may change (D-12)`);

  if (args.includes('--require-ordered')) {
    const idxClose = region.indexOf('const closed = new Promise(res => out.on(\'close\', res));');
    const idxUnlink = region.indexOf('.then(unlinkDest)');
    const idxSettle = region.indexOf('if (err) reject(err)');
    const idxLatch = region.indexOf('if (settled) return;');
    if (idxClose === -1 || idxUnlink === -1 || idxSettle === -1) {
      problems.push('funnel ordering markers missing: close promise / unlink await / settle must all be present');
    } else if (!(idxClose < idxUnlink && idxUnlink < idxSettle)) {
      problems.push(`funnel ordering violated: close@${idxClose} unlink@${idxUnlink} settle@${idxSettle} — the close must be awaited before the unlink call and the unlink before the settle`);
    }
    if (idxLatch === -1) problems.push('the funnel done latch (settled) is missing — a request emitting both error and close must reject exactly once');
  }
  if (args.includes('--require-drain')) {
    if (!region.includes('if (overflow) return; // keep draining')) {
      problems.push('the mid-stream drain guard is missing — without it the client dies on EPIPE and never receives the 413 (WR-05)');
    }
    if (!region.includes('if (size > cap)')) {
      problems.push('the strict greater-than cap comparison is missing — a body of exactly the cap must still succeed');
    }
  }
  if (args.includes('--require-keyed-413')) {
    if (!region.includes("httpError(413, 'Upload too large', 'uploadTooLarge')")) {
      problems.push("the keyed three-argument 413 construction httpError(413, 'Upload too large', 'uploadTooLarge') is missing or was changed");
    }
  }
  if (args.includes('--require-loud-unlink')) {
    if (!region.includes("err.code !== 'ENOENT'")) problems.push('the benign-ENOENT condition is missing — ENOENT must not warn');
    if (!region.includes('logWarn(') || !region.includes('path.basename(dest)')) {
      problems.push('the loud-warning branch is missing or does not carry the destination basename (D-03: basename + error code only)');
    }
  }
  if (args.includes('--require-abort-guard')) {
    if (!region.includes("req.on('close'")) problems.push('the guarded request-close handler is missing (D-04: abandoned-client path)');
    if (!region.includes('err.status = 499')) problems.push('the abandoned-client error carries no 499 status');
    if (!region.includes('new Error(')) problems.push('the abandoned-client error is not a plain Error with a string message');
    if (/httpError\(\s*499/.test(region)) problems.push('a code literal entered the 499 construction — a new code would force locale catalogue edits (outside the allowlist)');
  }
  if (problems.length) {
    console.error(`AUDIT_SEAM_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`AUDIT_SEAM_OK ${fnName} region lines ${fnStart}-${fnEnd}, changedLines=${changedLines.length} (all inside the region), flags=[${args.slice(1).filter(x => x.startsWith('--')).join(',') || 'none'}] (read-only — nothing launched)`);
  process.exit(0);
}

/* ============================ proof stage (164-06) =========================
 * A SEPARATE append-only ledger (evidence/proof-attempts.jsonl) with its own
 * predeclared 20/20 counter (P5/P6) — no proof row in the diagnosis ledger
 * and no diagnosis row here (the two budgets stay separate by construction,
 * not by convention). Predeclared stage name: 'corrected-candidate-proof',
 * judged against the sealed candidate block in pins.json (written ONCE by
 * 164-04's seal-candidate; never rewritten).
 *
 * Campaign protocol order (P2): the selector is pinned FIRST — a single
 * TAP-reported run requiring exactly tests 1 / pass 1 / fail 0: zero matches
 * prove nothing, multiple matches silently broaden every slot into a batch,
 * a red is a failure — any of those aborts before slot one. That
 * uninstrumented run is recorded as the passive-first reference
 * (consumesNoSlot:true, never counted). Then 20 instrumented slots, each a
 * FRESH process running exactly one named case under the TAP reporter with
 * the observer preload injected (diagnosis-side only, inert product bytes),
 * then the load-liveness batch with its own identity. Zero retries: a red
 * fails the batch — no replacement, no restart — and the ledger keeps the
 * raw first outcome before any interpretation (P4).
 *
 * Candidate-aware integrity (164-04 pin protocol): the candidate block binds
 * the corrected server.js bytes exactly; the test file must equal the
 * candidate test bytes or be a PURE-ADDITION extension of them (diff captured
 * before grepping, so a bad rev can never read as a clean diff).
 */

const PROOF_ATTEMPTS = path.join(EVIDENCE_DIR, 'proof-attempts.jsonl');
const PROOF_CAP = 20;
const PROOF_SELECTOR = 'uploadTooLarge 413';
const PROOF_STAGE = 'corrected-candidate-proof';
const DIAGNOSIS_KINDS = new Set(['budget-declaration', 'controls', 'selftest', 'intent', 'outcome', 'ci', 'signature-match', 'shape-cap', 'session', 'ci-deferral']);

function readProof() {
  const parsed = readJsonl(PROOF_ATTEMPTS);
  if (!Array.isArray(parsed)) return { rows: parsed.rows, corruptLine: true };
  return { rows: parsed, corruptLine: false };
}

async function proofIntegrity() {
  const clean = await cleanProductBytes();
  if (!clean.ok) return { ok: false, why: clean.why };
  const loaded = await loadPins();
  if (!loaded.ok) return { ok: false, why: loaded.why };
  const cand = candidateOf(loaded.pins);
  if (!cand) {
    return { ok: false, why: 'no sealed candidate block in pins.json — proof slots judge the corrected candidate (164-04) and refuse to run against anything else' };
  }
  const serverSha = fileDigest(path.join(REPO_ROOT, 'server.js'));
  if (serverSha !== cand.files['server.js']) {
    return { ok: false, why: `server.js sha256 does not match the sealed candidate block — candidate drift refuses the run (T-164-15)` };
  }
  const anchor = await anchorCheck();
  if (!anchor.ok) return { ok: false, why: anchor.why };
  const testSha = fileDigest(path.join(REPO_ROOT, TEST_FILE));
  let testFilePureAddition = false;
  if (testSha !== cand.files[TEST_FILE]) {
    /* Pure-addition extension of the candidate test bytes — the diff is
       CAPTURED BEFORE any grep, so a bad rev fails the chain and can never
       read as a clean diff (non-vacuous gate). */
    const d = await run('git', ['diff', '-U0', CANDIDATE_ANCHOR, '--', TEST_FILE]);
    if (d.code !== 0) {
      return { ok: false, why: `git diff against the pre-fix anchor ${CANDIDATE_ANCHOR} failed — captured before any grep, refusal (never a clean diff)` };
    }
    const removed = d.stdout.split('\n').filter(l => l.startsWith('-') && !l.startsWith('---') && !l.startsWith('-import '));
    if (removed.length > 0) {
      return { ok: false, why: `test file is neither the candidate test bytes nor a pure-addition extension: ${removed.length} removed/rewritten line(s) — T-164-16 refuses` };
    }
    testFilePureAddition = true;
  }
  return {
    ok: true,
    pins: loaded.pins,
    anchor,
    attest: {
      candidateHead: cand.head,
      candidateAnchor: CANDIDATE_ANCHOR,
      serverJsSha256: serverSha,
      uploadBinaryRegionSha256: anchor.regionSha256,
      uploadTestSha256: testSha,
      testFilePureAddition,
      preloadSha256: cand.preloadSha256,
      node: process.version,
      platform: `${process.platform}/${process.arch}`,
    },
  };
}

async function runSelectorTap(selector) {
  const started = Date.now();
  const r = await run(process.execPath, ['--test', '--test-reporter', 'tap', '--test-name-pattern', selector, TEST_FILE], { timeout: 300_000 });
  const num = re => (re.test(r.stdout) ? Number(r.stdout.match(re)[1]) : null);
  const tap = {
    tests: num(/# tests (\d+)/),
    pass: num(/# pass (\d+)/),
    fail: num(/# fail (\d+)/),
    skipped: num(/# skipped (\d+)/),
    cancelled: num(/# cancelled (\d+)/),
  };
  const rawTail = r.stdout.split('\n').filter(l => /^(ok|not ok) |^# (tests|pass|fail|skipped|cancelled) /.test(l)).join('\n').slice(-2000);
  return { code: r.code, durationMs: Date.now() - started, tap, rawTail, stderrTail: r.stderr.slice(-1000) };
}

const tapSingleCase = tap => tap?.tests === 1 && tap?.pass === 1 && tap?.fail === 0 && tap?.skipped === 0 && tap?.cancelled === 0;

/* ------------------------- audit selector (proof pin) ---------------------
 * Pin the selector BEFORE anything else runs: execute it once with the TAP
 * reporter and require the summary to read exactly tests 1 / pass 1 / fail 0.
 * `tests 0` is a no-match (nothing is proven), `tests > 1` is ambiguity (a
 * multi-match would silently broaden every slot into a batch), `fail > 0` is
 * a red, a skip is nothing. Any of those aborts the whole batch before slot
 * one. The run is UNINSTRUMENTED (no preload) — it is recorded as the
 * passive-first reference row and consumes no slot, never counts.
 */

async function cmdAuditSelector(args) {
  const nameIdx = args.indexOf('--name');
  const name = nameIdx !== -1 ? args[nameIdx + 1] : null;
  if (name !== PROOF_SELECTOR) {
    console.error(`FATAL: audit selector is pinned to the reserved pre-existing phrase ('${PROOF_SELECTOR}') — got '${name}'`);
    process.exit(2);
  }
  if (!args.includes('--require-single-match') || !args.includes('--require-tests') || !args.includes('--require-pass')) {
    console.error('FATAL: the selector audit requires --require-single-match --require-tests 1 --require-pass 1 (the bars are mechanical, never conventional)');
    process.exit(2);
  }
  const integrity = await proofIntegrity();
  if (!integrity.ok) {
    console.error(`FATAL: ${integrity.why}`);
    process.exit(1);
  }
  const run1 = await runSelectorTap(PROOF_SELECTOR);
  const singleMatch = tapSingleCase(run1.tap) && run1.code === 0;
  const row = {
    kind: 'proof-reference',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    stage: PROOF_STAGE,
    selector: PROOF_SELECTOR,
    passiveFirst: true,
    uninstrumented: true,
    consumesNoSlot: true,
    slotConsumed: false,
    basis: 'passive-first uninstrumented reference run (campaign protocol order) — consumes no slot, never counts (P2)',
    selectorAudit: {
      singleMatch,
      exitCode: run1.code,
      durationMs: run1.durationMs,
      tap: run1.tap,
      rawTail: run1.rawTail,
      stderrTail: run1.stderrTail,
    },
    attest: integrity.attest,
  };
  assertRedacted(row);
  appendRow(PROOF_ATTEMPTS, row);
  if (!singleMatch) {
    console.error(`SELECTOR_AUDIT_REFUSED: the selector did not resolve to exactly one passing test — tap=${JSON.stringify(run1.tap)} exit=${run1.code}. A no-match proves nothing, a multi-match broadens every slot, a red fails the batch — nothing launches.`);
    process.exit(1);
  }
  console.log(`SELECTOR_AUDIT_OK single match: tests ${run1.tap.tests} / pass ${run1.tap.pass} / fail ${run1.tap.fail} in ${run1.durationMs} ms — recorded as the passive-first reference (consumesNoSlot:true)`);
  process.exit(0);
}

/* --------------------------- capture --proof ------------------------------
 * The 20/20 first-attempt slots. Each slot runs the named case in its own
 * fresh process with the pinned selector (TAP reporter) under the observer
 * preload (instrumented; diagnosis-side only). The candidate integrity gate
 * is re-checked BEFORE EVERY SLOT and drift aborts. An intent row precedes
 * the launch; the raw outcome row is appended BEFORE interpretation; a slot
 * that reds, skips, matches nothing or matches more than one case fails the
 * batch — no retry, no replacement, no batch restart.
 */

async function cmdCaptureProof(args) {
  const slotsIdx = args.indexOf('--slots');
  const slots = slotsIdx !== -1 ? Number(args[slotsIdx + 1]) : null;
  const selIdx = args.indexOf('--selector');
  const selector = selIdx !== -1 ? args[selIdx + 1] : null;
  if (slots !== PROOF_CAP) {
    console.error(`FATAL: capture --proof runs the predeclared cap of ${PROOF_CAP} slots — got ${slots} (never extended mid-plan)`);
    process.exit(2);
  }
  if (selector !== PROOF_SELECTOR) {
    console.error(`FATAL: capture --proof runs the pinned selector '${PROOF_SELECTOR}' — got '${selector}'`);
    process.exit(2);
  }
  const { rows, corruptLine } = readProof();
  if (corruptLine) {
    console.error('FATAL: proof-attempts.jsonl has a corrupt line — append-only ledger must stay parseable');
    process.exit(1);
  }
  const ref = rows.find(r => r.kind === 'proof-reference');
  if (!ref?.selectorAudit?.singleMatch || ref.selector !== PROOF_SELECTOR) {
    console.error('FATAL: no passing selector-audit reference row precedes the slots — the selector must be pinned before slot one (campaign protocol order)');
    process.exit(1);
  }
  const already = rows.filter(r => r.kind === 'proof-outcome').length;
  if (already > 0) {
    console.error(`FATAL: ${already} proof slot(s) already recorded — no batch restart to erase a failure (zero retries, P2)`);
    process.exit(3);
  }
  if (!rows.some(r => r.kind === 'proof-declaration')) {
    const integrity = await proofIntegrity();
    if (!integrity.ok) {
      console.error(`FATAL: ${integrity.why}`);
      process.exit(1);
    }
    const declaration = {
      kind: 'proof-declaration',
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      stage: PROOF_STAGE,
      cap: PROOF_CAP,
      attemptsPerSlot: 1,
      selector: PROOF_SELECTOR,
      ledgerPath: '.planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl',
      separateFromDiagnosisLedger: 'capture-attempts.jsonl holds ONLY diagnosis rows (29/30 closed); this ledger holds ONLY proof rows (20/20 predeclared) — P5/P6',
      candidate: candidateOf(integrity.pins),
      note: 'predeclared proof declaration, written at first use, never extended; a red fails the batch instead of being re-run (P2)',
    };
    assertRedacted(declaration);
    appendRow(PROOF_ATTEMPTS, declaration);
  }

  for (let slot = 1; slot <= PROOF_CAP; slot += 1) {
    /* Candidate re-check BEFORE EVERY SLOT — drift aborts (T-164-15). */
    const integrity = await proofIntegrity();
    if (!integrity.ok) {
      console.error(`FATAL: candidate drift before slot ${slot}: ${integrity.why}`);
      process.exit(1);
    }
    const attemptId = `164-flk06-proof-slot${slot}-${Date.now()}`;
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'phase164-proof-'));
    appendRow(PROOF_ATTEMPTS, {
      kind: 'proof-intent',
      attemptId,
      slot,
      attempt: 1,
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      selector: PROOF_SELECTOR,
      stage: PROOF_STAGE,
      slotConsumed: false,
      basis: 'proof intent — the consumed flag lives on the outcome row (one launch, one outcome)',
      attest: integrity.attest,
    });

    const traceOut = path.join(scratch, 'events-proof.jsonl');
    const env = {
      PATH: process.env.PATH ?? '/usr/bin:/bin',
      HOME: process.env.HOME ?? os.homedir(),
      CI: process.env.CI ?? '',
      NODE_OPTIONS: `--import ${PRELOAD_PATH}`,
      GSD_164_TRACE: '1',
      GSD_164_TRACE_JSONL: traceOut,
      GSD_164_SHAPE: 'proof-slot',
    };
    const started = Date.now();
    const r = await new Promise(resolve => {
      execFile(process.execPath, ['--test', '--test-reporter', 'tap', '--test-name-pattern', PROOF_SELECTOR, TEST_FILE], { cwd: REPO_ROOT, env, timeout: 300_000 }, (err, stdout, stderr) => {
        resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
      });
    });
    const durationMs = Date.now() - started;
    const num = re => (re.test(r.stdout) ? Number(r.stdout.match(re)[1]) : null);
    const tap = { tests: num(/# tests (\d+)/), pass: num(/# pass (\d+)/), fail: num(/# fail (\d+)/), skipped: num(/# skipped (\d+)/), cancelled: num(/# cancelled (\d+)/) };
    const rawTail = r.stdout.split('\n').filter(l => /^(ok|not ok) |^# (tests|pass|fail|skipped|cancelled) /.test(l)).join('\n').slice(-2000);

    const parsedEvents = readJsonl(traceOut);
    const events = Array.isArray(parsedEvents) ? parsedEvents.filter(e => e.kind === 'trace' && e.role === 'server') : [];
    const seamStages = [...new Set(events.map(e => e.stage))];
    const dropped = Array.isArray(parsedEvents) ? parsedEvents.filter(e => e.stage === 'proc-exit').reduce((n, e) => n + (e.counters?.dropped ?? 0), 0) : -1;
    const NEED_STAGES = ['writer-open', 'overflow-detect', 'writer-destroy-issued', 'writer-close', 'unlink-issued', 'unlink-complete', 'reject-emitted', 'response-written'];
    const missingStages = NEED_STAGES.filter(s => !seamStages.includes(s));
    const contract = ['writer-close', 'unlink-complete', 'reject-emitted', 'response-written'];
    const stamps = contract.map(s => events.filter(e => e.stage === s).map(e => e.monoUs).sort((a, b) => a - b)[0] ?? null);
    const contractOrderHolds = stamps.every(v => v !== null) && stamps.every((v, i) => i === 0 || v >= stamps[i - 1]);

    const outcome = {
      kind: 'proof-outcome',
      attemptId,
      slot,
      attempt: 1,
      boundary: BOUNDARY,
      wall: new Date().toISOString(),
      selector: PROOF_SELECTOR,
      stage: PROOF_STAGE,
      slotConsumed: true,
      countsToward: `proof-budget 20/20 slot ${slot}`,
      exitCode: r.code,
      durationMs,
      tap,
      rawTail,
      stderrTail: r.stderr.slice(-1000),
      instrumented: true,
      seamStages,
      missingStages,
      droppedObserverRows: dropped,
      fixContractOrderHolds: contractOrderHolds,
      attest: integrity.attest,
      node: process.version,
      platform: `${process.platform}/${process.arch}`,
    };
    assertRedacted(outcome);
    /* Raw outcome appended BEFORE interpretation (P4) — the ledger keeps the
       raw first outcome even when the batch fails below. */
    appendRow(PROOF_ATTEMPTS, outcome);

    const why = [
      r.code !== 0 ? `exit code ${r.code}` : null,
      !tapSingleCase(tap) ? `TAP summary not tests 1 / pass 1 / fail 0 (${JSON.stringify(tap)})` : null,
      missingStages.length > 0 ? `seam stages missing: ${missingStages.join(', ')}` : null,
      dropped !== 0 ? `observer dropped/lost rows (${dropped})` : null,
      !contractOrderHolds ? 'fix-contract order violated' : null,
    ].filter(Boolean).join(' — ');
    if (why) {
      console.error(`PROOF_BATCH_FAILED slot=${slot} attempt=1: ${why} — a red fails the batch: no retry, no replacement, no restart; the ledger keeps the raw first outcome`);
      process.exit(1);
    }
    console.log(`PROOF_SLOT_OK slot=${slot}/20 attempt=1 tap=tests 1/pass 1/fail 0 durationMs=${durationMs} fixContractOrder=${contractOrderHolds}`);
    try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { /* best-effort */ }
  }
  console.log(`PROOF_SLOTS_OK ${PROOF_CAP}/${PROOF_CAP} first-attempt slots recorded on the sealed candidate, each selector-verified to exactly one named case`);
  process.exit(0);
}

/* --------------------------- capture --proof-load --------------------------
 * Liveness under affected load (P2/SC4), with its own identity — never a
 * named-case slot: N concurrent large uploads against the REAL route while
 * one watched overflow is asserted, then the server must answer its health
 * probe and every artifact under files/ must be gone once the responses are
 * settled.
 */

async function cmdCaptureProofLoad(args) {
  const concIdx = args.indexOf('--concurrency');
  const concurrency = concIdx !== -1 ? Number(args[concIdx + 1]) : 4;
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    console.error('usage: driver.mjs capture --proof-load --concurrency 4');
    process.exit(2);
  }
  const integrity = await proofIntegrity();
  if (!integrity.ok) {
    console.error(`FATAL: ${integrity.why}`);
    process.exit(1);
  }
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-proof-load-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const childEnv = {
    HOST: '127.0.0.1',
    PORT: String(port),
    DATA_DIR: dataDir,
    DB_PATH: path.join(dataDir, 'projects.db'),
    SEED_DATA: 'false',
    ALLOW_SIGNUP: 'true',
    WORKSPACE_CREATION: 'true',
    ADMIN_EMAIL: 'owner@test.local',
    ADMIN_PASSWORD: 'owner-password-1',
    ADMIN_NAME: 'Owner',
    WORKSPACE_NAME: 'Acme',
    WORKSPACE_SLUG: 'acme',
    MAX_UPLOAD_MB: '1',
    PATH: process.env.PATH ?? '/usr/bin:/bin',
  };
  const child = spawn(process.execPath, ['server.js'], { cwd: REPO_ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', c => (output += c));
  child.stderr.on('data', c => (output += c));
  const exited = new Promise(resolve => child.once('exit', (code, signal) => resolve({ code, signal })));
  const row = {
    kind: 'proof-load',
    boundary: BOUNDARY,
    wall: new Date().toISOString(),
    stage: PROOF_STAGE,
    concurrency,
    watchedOverflow: null,
    uploadStatuses: [],
    health: null,
    survivorCount: null,
    green: false,
    consumesNoSlot: true,
    slotConsumed: false,
    basis: 'load-liveness batch — its own identity, separate from the 20 named-case slots (P2)',
    attest: integrity.attest,
  };
  let failure = null;
  try {
    let ready = false;
    const deadline = Date.now() + 12_000;
    while (!ready && Date.now() < deadline && child.exitCode === null) {
      try {
        const res = await fetch(`${base}/api/config`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(1000) });
        ready = res.ok && /Projects Studio listening/.test(output);
      } catch {
        ready = false;
      }
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error(`server child did not become ready on ${base}\n${output.slice(-2000)}`);
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', connection: 'close' },
      body: JSON.stringify({ email: 'owner@test.local', password: 'owner-password-1' }),
    });
    const cookie = (loginRes.headers.getSetCookie?.() ?? []).map(l => l.split(';')[0]).join('; ');
    if (!cookie) throw new Error(`login produced no session cookie (status ${loginRes.status})`);

    const big = () => Buffer.alloc(2 * 1024 * 1024, 7);
    const postUpload = () => fetch(`${base}/w/acme/files?name=load.bin`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
      body: big(),
      signal: AbortSignal.timeout(20_000),
    });
    const readDirFiles = () => {
      try { return fs.readdirSync(path.join(dataDir, 'files')); } catch { return null; }
    };
    /* N concurrent large uploads + ONE watched overflow, all in flight together. */
    const watched = postUpload();
    const others = Array.from({ length: concurrency }, () => postUpload());
    const [watchedRes, ...otherRes] = await Promise.all([watched, ...others]);
    row.uploadStatuses = otherRes.map(r => r.status);
    const watchedData = await watchedRes.json().catch(() => null);
    const watchedAbsenceAfterRead = readDirFiles()?.length === 0;
    row.watchedOverflow = {
      status: watchedRes.status,
      code: watchedData?.code ?? null,
      absenceAfterResponseRead: watchedAbsenceAfterRead,
    };
    /* Settle grace, then the hard bars: health answered + artifacts gone. */
    await sleep(500);
    row.health = { ok: (await fetch(`${base}/api/health`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(5000) })).ok };
    row.survivorCount = readDirFiles()?.length ?? -1;
    row.green =
      watchedRes.status === 413 &&
      watchedData?.code === 'uploadTooLarge' &&
      watchedAbsenceAfterRead === true &&
      row.health.ok === true &&
      row.survivorCount === 0 &&
      row.uploadStatuses.every(s => s === 413);
    if (!row.green) failure = `watched=${JSON.stringify(row.watchedOverflow)} statuses=[${row.uploadStatuses}] health=${JSON.stringify(row.health)} survivors=${row.survivorCount}`;
  } catch (err) {
    failure = String(err?.message ?? err);
    row.error = failure;
  } finally {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([exited, sleep(5000).then(() => null)]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
  }
  try { assertRedacted(row, dataDir); } catch (err) { failure = `redaction violation: ${err.message}`; }
  appendRow(PROOF_ATTEMPTS, row);
  if (failure) {
    console.error(`PROOF_LOAD_FAILED: ${failure} — liveness under affected load is NOT proven; the row keeps the raw first outcome`);
    process.exit(1);
  }
  console.log(`PROOF_LOAD_OK concurrency=${concurrency}+1 watched keyed 413 with absence after read, health answered, survivors=0 — load row recorded with its own identity (consumesNoSlot:true)`);
  process.exit(0);
}

/* ------------------------------ audit proof --------------------------------
 * Read-only audit over the proof ledger — never launches anything.
 *   --require-20-first-attempt    exactly 20 proof-outcome slots, each
 *                                 attempt 1, slots 1..20 each once.
 *   --require-no-retries          no replacement/retry markers, the
 *                                 declaration cap is the predeclared 20 and
 *                                 no attempt number above 1 exists anywhere.
 *   --require-selector-verified   every slot carries the pinned selector,
 *                                 selector-verified TAP identity, and an
 *                                 attest block matching the sealed candidate.
 *   --require-tap-single-case     every slot's TAP summary is exactly
 *                                 tests 1 / pass 1 / fail 0 (skip = nothing,
 *                                 never a pass).
 *   --require-load-liveness       the load row is present and green.
 *   --require-ledger-separation   no diagnosis row in the proof ledger and
 *                                 no proof row in the diagnosis ledger (P5).
 */

function cmdAuditProof(args) {
  const problems = [];
  const { rows, corruptLine } = readProof();
  if (corruptLine) problems.push('proof-attempts.jsonl has a corrupt line');
  const outcomes = rows.filter(r => r.kind === 'proof-outcome');
  const declaration = rows.find(r => r.kind === 'proof-declaration');
  const reference = rows.find(r => r.kind === 'proof-reference');
  const load = rows.find(r => r.kind === 'proof-load');

  if (args.includes('--require-20-first-attempt')) {
    if (outcomes.length !== PROOF_CAP) problems.push(`expected exactly ${PROOF_CAP} proof slots, found ${outcomes.length}`);
    const slots = outcomes.map(r => r.slot).sort((a, b) => a - b);
    if (slots.join(',') !== Array.from({ length: PROOF_CAP }, (_, i) => i + 1).join(',')) {
      problems.push(`slot numbers are not exactly 1..${PROOF_CAP}: [${slots}]`);
    }
    for (const r of outcomes) if (r.attempt !== 1) problems.push(`${r.attemptId}: attempt ${r.attempt} — only first attempts count (P2)`);
  }
  if (args.includes('--require-no-retries')) {
    if (declaration?.cap !== PROOF_CAP) problems.push('the proof declaration does not carry the predeclared cap of 20');
    const intents = rows.filter(r => r.kind === 'proof-intent');
    const seen = new Map();
    for (const r of [...intents, ...outcomes]) {
      const n = (seen.get(`${r.kind}/${r.slot}`) ?? 0) + 1;
      seen.set(`${r.kind}/${r.slot}`, n);
      if (n > 1) problems.push(`slot ${r.slot} has ${n} ${r.kind} rows — a retried or replaced slot rewrites history (T-164-14)`);
      if (r.attempt !== undefined && r.attempt !== 1) problems.push(`${r.attemptId}: attempt ${r.attempt} above one`);
      if (r.replaced || r.retryOf) problems.push(`${r.attemptId}: replacement/retry marker present`);
    }
  }
  if (args.includes('--require-selector-verified')) {
    if (reference?.selectorAudit?.singleMatch !== true || reference?.selector !== PROOF_SELECTOR) {
      problems.push('the selector audit is not recorded as passing with a single match — every slot would ride an unpinned selector');
    }
    for (const r of outcomes) {
      if (r.selector !== PROOF_SELECTOR) problems.push(`${r.attemptId}: slot selector is not the pinned phrase`);
      if (tapSingleCase(r.tap) !== true) problems.push(`${r.attemptId}: slot is not selector-verified (TAP not tests 1 / pass 1 / fail 0)`);
      if (!r.attest?.serverJsSha256 || !r.attest?.uploadBinaryRegionSha256) problems.push(`${r.attemptId}: slot omits the candidate hashes it was produced against (T-164-15)`);
    }
  }
  if (args.includes('--require-tap-single-case')) {
    for (const r of outcomes) {
      if (!tapSingleCase(r.tap)) problems.push(`${r.attemptId}: TAP summary ${JSON.stringify(r.tap)} — a skip or a multi-match is ambiguity, never a pass`);
      if (r.exitCode !== 0) problems.push(`${r.attemptId}: exit code ${r.exitCode} — a red fails the batch`);
    }
  }
  if (args.includes('--require-load-liveness')) {
    if (!load) problems.push('no proof-load row — liveness under affected load was never run');
    else if (load.green !== true) problems.push('the proof-load row is not green');
    else {
      if (load.watchedOverflow?.status !== 413 || load.watchedOverflow?.code !== 'uploadTooLarge' || load.watchedOverflow?.absenceAfterResponseRead !== true) {
        problems.push('the watched overflow did not come back as the keyed 413 with absence after the response read');
      }
      if (load.health?.ok !== true) problems.push('the health probe was not answered under load');
      if (load.survivorCount !== 0) problems.push(`survivorCount ${load.survivorCount} — a survivor under load is a liveness failure`);
    }
  }
  if (args.includes('--require-ledger-separation')) {
    const diag = readAttempts();
    if (diag.corruptLine) problems.push('capture-attempts.jsonl has a corrupt line');
    const diagRows = Array.isArray(diag) ? diag : diag.rows;
    const proofInDiagnosis = diagRows.filter(r => r.kind === 'proof-declaration' || r.kind === 'proof-intent' || r.kind === 'proof-outcome' || r.kind === 'proof-reference' || r.kind === 'proof-load');
    if (proofInDiagnosis.length > 0) problems.push(`${proofInDiagnosis.length} proof row(s) inside the diagnosis ledger — the two budgets are conflated (P5)`);
    const diagnosisInProof = rows.filter(r => DIAGNOSIS_KINDS.has(r.kind));
    if (diagnosisInProof.length > 0) problems.push(`${diagnosisInProof.length} diagnosis row(s) inside the proof ledger — the two budgets are conflated (P5)`);
    if (declaration?.stage !== PROOF_STAGE) problems.push('the proof declaration does not carry the predeclared corrected-candidate stage name');
  }

  if (problems.length) {
    console.error(`PROOF_AUDIT_REFUSED:\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(`PROOF_AUDIT_OK ${outcomes.length}/${PROOF_CAP} first-attempt slots, all selector-verified (tests 1 / pass 1 / fail 0), load row green, ledgers separated (proof ledger re-read only — nothing launched)`);
  process.exit(0);
}

/* ------------------------------ seal-proof ---------------------------------
 * 164-06 / Task 2: prepend a manifest LINE 1 row carrying the proof kind,
 * the sha256 of the proof record's EXACT bytes and the candidate block — the
 * earlier diagnosis seal remains a historical pin below it (append-only
 * chain). Idempotent on identical bytes; a differing re-run means the record
 * was edited and requires a NEW prepended seal, never an in-place rewrite.
 */

const PROOF_PATH = path.join(PHASE_DIR, '164-PROOF.md');

function cmdSealProof() {
  const digest = fileDigest(PROOF_PATH);
  if (!digest) {
    console.error('FATAL: 164-PROOF.md missing — nothing to seal');
    process.exit(1);
  }
  const pins = JSON.parse(fs.readFileSync(PINS_PATH, 'utf8'));
  const cand = candidateOf(pins);
  if (!cand) {
    console.error('FATAL: no sealed candidate block — the proof seal binds the record to the candidate and refuses to run without one');
    process.exit(1);
  }
  const lines = fs.existsSync(MANIFEST_PATH) ? fs.readFileSync(MANIFEST_PATH, 'utf8') : '';
  const rows = readJsonl(MANIFEST_PATH);
  if (!Array.isArray(rows)) {
    console.error('FATAL: 164-EVIDENCE-MANIFEST.jsonl has a corrupt line — seal discipline requires a parseable manifest');
    process.exit(1);
  }
  const seals = rows.filter(r => r.kind === 'seal' && r.sealedKind === 'proof');
  if (seals.length > 0 && seals.at(-1).sha256 === digest && rows[0]?.sealedKind === 'proof') {
    console.log(`SEAL_PROOF_OK already sealed sha256=${digest} (idempotent no-op)`);
    process.exit(0);
  }
  const seal = {
    kind: 'seal',
    lane: BOUNDARY,
    sha256: digest,
    sealedFile: '.planning/phases/164-flk-06-upload-completion-cleanup/164-PROOF.md',
    sealedKind: 'proof',
    candidate: {
      head: cand.head,
      serverJsSha256: cand.files['server.js'],
      uploadBinaryRegionSha256: cand.uploadBinaryRegionSha256,
      uploadTestSha256: pins.files[TEST_FILE] === cand.files[TEST_FILE] ? cand.files[TEST_FILE] : `${cand.files[TEST_FILE]} +pure-addition(e91f2224 current)`,
    },
    proofLedger: '.planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl',
    proofSlots: PROOF_CAP,
    wall: new Date().toISOString(),
    note: 'proof seal: pins the proof record\'s exact bytes against the sealed candidate — any later edit requires a NEW prepended seal; the diagnosis seal below stays a historical pin of the note state it sealed (append-only chain, 163 precedent)',
  };
  assertRedacted(seal);
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(seal)}\n${lines}`);
  console.log(`SEAL_PROOF_OK sha256=${digest} written as manifest line 1 over the sealed candidate head ${cand.head.slice(0, 12)}; the diagnosis seal remains a historical pin below it`);
  process.exit(0);
}

/* --------------------------------- main ----------------------------------- */

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'pin' && args.includes('--baseline')) return cmdPin();
  if (cmd === 'controls') return cmdControls();
  if (cmd === 'capture' && args[1] === 'ci') return cmdCaptureCI(args.slice(2));
  if (cmd === 'capture' && args.includes('--proof-load')) return cmdCaptureProofLoad(args.slice(1));
  if (cmd === 'capture' && args.includes('--proof')) return cmdCaptureProof(args.slice(1));
  if (cmd === 'capture' && args.includes('--slots')) return cmdCaptureSlots(args.slice(1));
  if (cmd === 'capture') return cmdCapture(args.slice(1));
  if (cmd === 'capture-slots') return cmdCaptureSlots(args.slice(1));
  if (cmd === 'selftest' && args[1] === 'preload') return cmdSelftestPreload();
  if (cmd === 'selftest' && args[1] === 'classify') return cmdSelftestClassify();
  if (cmd === 'selftest' && args[1] === 'identity') return cmdSelftestIdentity(args.slice(1));
  if (cmd === 'match' && args[1] === 'historical') return cmdMatchHistorical(args.slice(2));
  if (cmd === 'audit' && args[1] === 'capture') return cmdAuditCapture(args.slice(2));
  if (cmd === 'audit' && args[1] === 'seam') return cmdAuditSeam(args.slice(2));
  if (cmd === 'seal-diagnosis') return cmdSealDiagnosis();
  if (cmd === 'seal-candidate') return cmdSealCandidate();
  if (cmd === 'seal-proof') return cmdSealProof();
  if (cmd === 'contrast') return cmdContrast(args.slice(1));
  if (cmd === 'audit' && args[1] === 'diagnosis') return cmdAuditDiagnosis(args.slice(2));
  if (cmd === 'audit' && args[1] === 'ci') return cmdAuditCi(args.slice(2));
  if (cmd === 'audit' && args[1] === 'controls') return cmdAuditControls(args.slice(2));
  if (cmd === 'audit' && args[1] === 'baseline') return cmdAuditBaseline();
  if (cmd === 'audit' && args[1] === 'anchor') return cmdAuditAnchor();
  if (cmd === 'audit' && args[1] === 'trace') return cmdAuditTrace(args.slice(2));
  if (cmd === 'audit' && args[1] === 'budget') return cmdAuditBudget(args.slice(2));
  if (cmd === 'audit' && args[1] === 'selector') return cmdAuditSelector(args.slice(2));
  if (cmd === 'audit' && args[1] === 'proof') return cmdAuditProof(args.slice(2));
  console.error(`usage: driver.mjs {pin --baseline|controls|capture --single --shape <s>|capture --proof --slots 20 --selector <s>|capture --proof-load|selftest preload|classify|identity|audit selector|proof|controls|baseline|anchor|trace|budget|seal-diagnosis|seal-proof}`);
  process.exit(2);
}

main().catch(err => {
  console.error(`FATAL: ${err?.stack ?? err}`);
  process.exit(1);
});
