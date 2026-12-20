#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/proof-gate.mjs — the four-vocabulary 20/20 proof gate.

   Phase 167 Plan 06 (T-167-09, T-167-SC). Committed BEFORE the seal, so
   the suite total the gate measures already includes its own tests.

   Contract (167-06, PINNED — this module is sealed by 167-10 and every
   post-seal consumer (167-11, 167-12, 167-13, 167-15) must use exactly
   these spellings; no flag may be invented later):

     Lane mode:
       node scripts/qualify/proof-gate.mjs --lane <wal-02|flk-04|flk-06|d89-01>
                                           --file <jsonl>
                                           --candidate <sha> [--cohort <label>]
                                           [--require-20-first-attempt]
                                           [--require-selector-verified]
                                           [--require-tap-single-case]
                                           [--require-load-liveness]
                                           [--require-ledger-separation]
                                           [--require-raw-logs]

     Aggregate mode (the verb the `proof` entry in qualify.mjs delegates to,
     declared in 167-05 and consumed by 167-13):
       node scripts/qualify/proof-gate.mjs proof --audit <sc1-audit.jsonl>
                                                 [--manifest <167-EVIDENCE-MANIFEST.jsonl>]
                                                 [--manifest-dir <evidence/>]
                                                 --candidate <sha>

   Lane mode reads the four heterogeneous lane vocabularies and normalizes
   each to one tuple (lane, cohort, candidateSha, slot, attempt, exitCode,
   tap, selectorVerified, rawSha256):

     wal-02  161 manifest proof rows: kind "proof"/"proof-slot", batch is the
             cohort, attempt is the SLOT index (1..20 within a batch — it is
             not a launch counter), exitCode, stdoutSha256, artifact,
             operands{identityComplete,fresh,writer,held.afterTxEnd}.
     flk-04  163 outcome rows: kind "outcome", slotKind, slotConsumed,
             exit.code, tap.summary, tap.matched, countsToward.
     flk-06  164/167 proof-outcome rows: kind "proof-outcome", slot, attempt
             (launch counter — only first attempts count), selector, exitCode,
             tap, instrumented, fixContractOrderHolds, attest{candidateHead…}.
     d89-01  165 audit-only rows — counted, NEVER converted to slots; the
             lane's slot denominator is 0 by construction, so any 20/20 bar
             refuses.

   Structural refusals (always applied, flag or no flag): an unparseable
   line, a row kind outside the lane's allowlist, a slot outside 1..20, a
   duplicate (cohort, slot) pair, a launch attempt above one, a
   replaced/retryOf/retry/relaunch marker, a multi-case TAP on a slot row,
   and a referenced raw artifact that is missing or whose sha256 does not
   re-match the recorded digest. Flag-gated refusals: --require-raw-logs
   additionally refuses a slot row with NO raw reference at all (referenced
   rows are already held to the re-match bar); --require-ledger-separation
   refuses diagnosis/capture-family rows in the proof ledger (P5);
   --require-20-first-attempt requires each cohort to hold exactly 20 slots
   numbered 1..20 once each; --require-selector-verified applies each lane's
   own selector semantics (wal-02: identity-complete operands; flk-04:
   tap.matched with a single-case summary; flk-06: a recorded selector, a
   single-case TAP and an attest block carrying the candidate head);
   --require-tap-single-case also requires exit code 0 on every slot row
   with a TAP; --require-load-liveness requires a green proof-load row with
   the keyed 413, an answered health probe and zero survivors.

   Aggregates are keyed by (lane, cohort, candidateSha) — a 167 cohort is
   never summed into a 164 cohort (D-18). In aggregate mode every cohort
   label must match /^167-requal/ so the verdict row's
   cohortSeparation:"167-requal-*" claim is proven, not asserted.

   Copy the problems[] → exit 1 shape and the
   tap.summary.tests===1 && pass===1 && fail===0 && skipped===0 check from
   164's cmdAuditProof rather than writing a new TAP parser.

   Import-safe: importing this module never runs the gate (the
   invokedDirectly guard below). Exported main(argv) honours the dispatch
   contract pinned in 167-05: a leading `proof` token selects aggregate
   mode; without it the same argv is lane mode. A direct CLI call starts
   with a flag and lands in lane mode either way.
   ===================================================================== */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PHASE_DIR = path.join(REPO_ROOT, '.planning/phases/167-integrated-qualification-ledger-closure');
const DEFAULT_MANIFEST_DIR = path.join(PHASE_DIR, 'evidence');
const PROOF_CAP = 20;

const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');
const isSha256 = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
/* Q7 Route A: the candidate slot accepts BOTH the seal's 40-hex git SHA
 * (seal-candidate.mjs records `git rev-parse HEAD`) and a 64-hex SHA-256. */
const isCandidateSha = v => typeof v === 'string' && /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(v);

/* The TAP identity check copied from 164's driver (tapSingleCase): a skip
 * or a multi-match is ambiguity, never a pass. Accepts either the tap
 * block itself or a 163-style row tap whose summary lives under .summary. */
export function tapSingleCase(tap) {
  const t = tap && typeof tap === 'object' ? (tap.summary ?? tap) : null;
  return Boolean(t && t.tests === 1 && t.pass === 1 && t.fail === 0 && (t.skipped ?? 0) === 0 && (t.cancelled ?? 0) === 0);
}

/* ------------------------------------------------------------------ *
 * Lane registry — one field map per heterogeneous vocabulary.
 * ------------------------------------------------------------------ */
const RETRY_MARKERS = ['replaced', 'retryOf', 'retry', 'relaunch'];

/* Kinds that belong to a diagnosis/capture ledger — their presence inside
 * a proof ledger is the P5 conflation fault. */
const DIAGNOSIS_KINDS = new Set(['diagnosis', 'diagnosis-intent', 'diagnosis-outcome', 'capture', 'capture-intent', 'capture-outcome', 'attribution']);

const LANES = {
  'wal-02': {
    lane: 'wal-02',
    rowKinds: new Set(['proof', 'proof-slot']),
    knownKinds: new Set(['proof', 'proof-slot', 'seal', 'decision', 'hunt', 'deviation', 'diagnosis', 'contrast', 'attestation', 'harness', 'gate', 'receipt']),
    /* attempt IS the slot index in this vocabulary. */
    launchAttemptKey: null,
    slotOf(row) {
      return Number.isInteger(row.attempt) ? row.attempt : null;
    },
    cohortOf(row) {
      return typeof row.batch === 'string' && row.batch.length > 0 ? row.batch : null;
    },
    exitCodeOf(row) {
      return row.exitCode;
    },
    tapOf() {
      return null; // the 161 vocabulary records no TAP summary
    },
    selectorVerified(row) {
      const ops = row.operands;
      if (!ops || typeof ops !== 'object') return 'no operands block — identity is unproven';
      if (ops.identityComplete !== true) return 'operands.identityComplete is not true';
      return null;
    },
  },
  'flk-04': {
    lane: 'flk-04',
    rowKinds: new Set(['outcome']),
    knownKinds: new Set(['outcome', 'intent', 'session', 'proof-load']),
    launchAttemptKey: 'attempt',
    slotOf(row) {
      if (row.slotConsumed !== true) return null;
      if (Number.isInteger(row.slot)) return row.slot;
      const m = /slot (\d+)\//.exec(row.countsToward ?? '');
      return m ? Number(m[1]) : null;
    },
    cohortOf(row) {
      return typeof row.cohort === 'string' && row.cohort.length > 0 ? row.cohort : null;
    },
    exitCodeOf(row) {
      return row.exit && typeof row.exit === 'object' ? row.exit.code : undefined;
    },
    tapOf(row) {
      return row.tap ?? null;
    },
    selectorVerified(row) {
      const tap = row.tap;
      if (!tap || typeof tap !== 'object') return 'no tap block — the named case is unproven';
      if (tap.matched === false) return 'tap.matched is false — the named case did not run';
      if (!tapSingleCase(tap)) return 'tap summary is not a single passing case';
      return null;
    },
  },
  'flk-06': {
    lane: 'flk-06',
    rowKinds: new Set(['proof-outcome']),
    knownKinds: new Set(['proof-outcome', 'proof-intent', 'proof-reference', 'proof-declaration', 'proof-load', 'outcome']),
    launchAttemptKey: 'attempt',
    slotOf(row) {
      if (row.slotConsumed === false) return null;
      return Number.isInteger(row.slot) ? row.slot : null;
    },
    cohortOf(row) {
      return typeof row.cohort === 'string' && row.cohort.length > 0 ? row.cohort : null;
    },
    exitCodeOf(row) {
      return row.exitCode;
    },
    tapOf(row) {
      return row.tap ?? null;
    },
    selectorVerified(row) {
      if (typeof row.selector !== 'string' || row.selector.length === 0) {
        return 'no selector recorded — the slot would ride an unpinned phrase';
      }
      if (!tapSingleCase(row.tap)) return 'tap summary is not a single passing case';
      const attest = row.attest;
      if (!attest || typeof attest !== 'object' || !attest.candidateHead) {
        return 'no attest block carrying the candidate head the slot was produced against';
      }
      return null;
    },
  },
  'd89-01': {
    lane: 'd89-01',
    rowKinds: new Set(['fix-green', 'qualify-verdict']),
    knownKinds: new Set([
      'fix-green',
      'qualify-verdict',
      'proof-slot',
      'seal',
      'decision',
      'record',
      'preflight',
      'ci-run',
      'budget-exhausted',
      'launch-refused',
    ]),
    launchAttemptKey: null,
    auditOnly: true,
    slotOf() {
      return null; // audit-only rows are counted, never converted to slots
    },
    cohortOf() {
      return null;
    },
    exitCodeOf() {
      return undefined;
    },
    tapOf() {
      return null;
    },
    selectorVerified() {
      return null; // no slots exist, so no selector claim is evaluated
    },
  },
};

/* ------------------------------------------------------------------ *
 * Raw-evidence resolution (per retention vocabulary, mirroring the
 * 167-09 auditor's precedence: referenced file + digest re-match →
 * embedded raw tail hashed into rawSha256).
 * ------------------------------------------------------------------ */
function rawRefOf(row) {
  for (const key of ['rawPath', 'stdoutPath', 'artifact']) {
    if (typeof row[key] === 'string' && row[key].length > 0) {
      const digest = [row.rawSha256, row.stdoutSha256, row.sha256].find(isSha256);
      return { kind: 'file', path: row[key], digest: digest ?? null };
    }
  }
  if (typeof row.rawTail === 'string' && row.rawTail.length > 0 && row.tap) {
    return { kind: 'embedded', sha: sha256Hex(row.rawTail) };
  }
  return null;
}

function resolveRaw(row, evidenceRoot) {
  const ref = rawRefOf(row);
  if (!ref) return { present: false, rawSha256: null, referenced: false, reasons: [] };
  if (ref.kind === 'embedded') {
    return { present: true, rawSha256: ref.sha, referenced: true, reasons: [] };
  }
  if (!ref.digest) {
    return {
      present: false,
      rawSha256: null,
      referenced: true,
      reasons: [`raw artifact ${ref.path} records no 64-hex digest — the reference is unverifiable`],
    };
  }
  const abs = path.isAbsolute(ref.path) ? ref.path : path.resolve(evidenceRoot, ref.path);
  if (!fs.existsSync(abs)) {
    return {
      present: false,
      rawSha256: null,
      referenced: true,
      reasons: [`raw artifact is missing (${ref.path})`],
    };
  }
  const actual = sha256Hex(fs.readFileSync(abs));
  if (actual !== ref.digest) {
    return {
      present: false,
      rawSha256: actual,
      referenced: true,
      reasons: [`raw artifact sha256 does not re-match the recorded digest (${ref.path})`],
    };
  }
  return { present: true, rawSha256: actual, referenced: true, reasons: [] };
}

/* ------------------------------------------------------------------ *
 * readJsonl — a corrupt line is fatal, never repaired (house rule).
 * ------------------------------------------------------------------ */
function readJsonl(file) {
  const text = fs.readFileSync(file, 'utf8');
  const rows = [];
  let corruptLine = false;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {
      corruptLine = true;
    }
  }
  return { rows, corruptLine };
}

/* ------------------------------------------------------------------ *
 * gateLane — the library entry: rows of ONE lane vocabulary + options.
 * Returns { ok, slots, cohorts, problems, slotsByKey }.
 * ------------------------------------------------------------------ */
export function gateLane(rows, { lane, candidateSha = null, cohort = null, defaultCohort = null, evidenceRoot = REPO_ROOT, bars = {} } = {}) {
  const entry = LANES[lane];
  if (!entry) {
    return { ok: false, slots: [], cohorts: {}, problems: [`unknown lane "${lane}" — registered lanes are ${Object.keys(LANES).join(', ')}`] };
  }
  const problems = [];
  const slots = [];
  const cohorts = {}; // cohort label → sorted slot numbers
  const seen = new Set();

  for (const row of rows) {
    if (row == null || typeof row !== 'object') {
      problems.push('a row is not an object');
      continue;
    }
    if (DIAGNOSIS_KINDS.has(row.kind) && bars.ledgerSeparation) {
      problems.push(`${row.kind} row inside the proof ledger — the diagnosis and proof budgets are conflated (P5)`);
      continue;
    }
    if (typeof row.kind !== 'string' || !entry.knownKinds.has(row.kind)) {
      problems.push(`row kind ${JSON.stringify(row.kind ?? null)} is outside the ${lane} lane's allowlist`);
      continue;
    }
    for (const marker of RETRY_MARKERS) {
      if (row[marker] === true || (row[marker] != null && row[marker] !== false)) {
        problems.push(`${row.attemptId ?? row.kind}: ${marker} marker present — a replaced or retried slot rewrites history`);
      }
    }
    if (entry.launchAttemptKey === 'attempt' && Number.isInteger(row.attempt) && row.attempt !== 1) {
      problems.push(`${row.attemptId ?? row.kind}: attempt ${row.attempt} — only first attempts count (P2)`);
    }

    /* Only the lane's own slot-counting vocabulary yields slots; intents,
     * references, declarations, load rows and the audit-only lane's rows
     * are checked for markers but never enter a slot denominator. */
    if (!entry.rowKinds.has(row.kind)) continue;

    const slotNo = entry.slotOf(row);
    if (slotNo === null) continue; // load/reference/declaration rows are not slots
    const key = `${entry.cohortOf(row) ?? cohort ?? defaultCohort ?? '(default)'}#${slotNo}`;
    if (slotNo < 1 || slotNo > PROOF_CAP) {
      problems.push(`${row.attemptId ?? row.kind}: slot ${slotNo} is outside 1..${PROOF_CAP}`);
      continue;
    }
    if (seen.has(key)) {
      problems.push(`slot ${slotNo} in cohort ${key.split('#')[0]} is recorded more than once — a retried or replaced slot rewrites history`);
      continue;
    }
    seen.add(key);

    const cohortLabel = entry.cohortOf(row) ?? cohort ?? defaultCohort ?? '(default)';
    cohorts[cohortLabel] = [...(cohorts[cohortLabel] ?? []), slotNo];

    const exitCode = entry.exitCodeOf(row);
    const tap = entry.tapOf(row);
    const selectorProblem = entry.selectorVerified(row);
    const raw = resolveRaw(row, evidenceRoot);
    for (const reason of raw.reasons) problems.push(`${row.attemptId ?? `slot ${slotNo}`}: ${reason}`);
    if (!raw.referenced && !raw.present && bars.rawLogs) {
      problems.push(`${row.attemptId ?? `slot ${slotNo}`}: --require-raw-logs: no raw artifact reference and no embedded raw tail`);
    }
    if (tap && !tapSingleCase(tap)) {
      problems.push(
        `${row.attemptId ?? `slot ${slotNo}`}: TAP summary ${JSON.stringify(tap.summary ?? tap)} — a skip or a multi-match is ambiguity, never a pass`,
      );
    }
    if (selectorProblem && bars.selectorVerified) {
      problems.push(`${row.attemptId ?? `slot ${slotNo}`}: --require-selector-verified: ${selectorProblem}`);
    }
    if (tap && bars.tapSingleCase && exitCode !== 0) {
      problems.push(`${row.attemptId ?? `slot ${slotNo}`}: exit code ${exitCode} — a red fails the batch`);
    }
    if (bars.twentyFirstAttempt && Number.isInteger(row.attempt) && entry.launchAttemptKey === 'attempt' && row.attempt !== 1) {
      problems.push(`${row.attemptId ?? `slot ${slotNo}`}: attempt ${row.attempt} — only first attempts count (P2)`);
    }
    const recorded = row.candidateSha ?? row.candidateHead ?? (row.attest && row.attest.candidateHead);
    /* Sibling asserted-string site fix (194 review, closed in the v3.31 debt
       pass): holding a --candidate means every counted slot MUST record the
       same candidate identity. A missing or malformed recorded identity used
       to skip the mismatch check and inherit the gated string silently; now
       it refuses, so a slot can never borrow the gate's asserted identity. */
    if (candidateSha && isCandidateSha(candidateSha)) {
      if (!isCandidateSha(recorded)) {
        problems.push(`${row.attemptId ?? `slot ${slotNo}`}: no valid candidate identity recorded — cannot be bound to the gated candidate`);
      } else if (recorded !== candidateSha) {
        problems.push(`${row.attemptId ?? `slot ${slotNo}`}: keyed to candidate ${recorded.slice(0, 8)}…, not the gated candidate`);
      }
    }
    slots.push({
      lane,
      cohort: cohortLabel,
      candidateSha: recorded ?? null,
      slot: slotNo,
      attempt: row.attempt ?? null,
      exitCode,
      tap: tap ?? null,
      selectorVerified: selectorProblem === null,
      rawSha256: raw.rawSha256,
    });
  }

  if (bars.twentyFirstAttempt) {
    const labels = Object.keys(cohorts);
    if (labels.length === 0) {
      problems.push(`expected exactly ${PROOF_CAP} proof slots, found 0`);
    }
    for (const label of labels) {
      const got = cohorts[label];
      if (got.length !== PROOF_CAP) {
        problems.push(`cohort ${label}: expected exactly ${PROOF_CAP} proof slots, found ${got.length}`);
      }
      const sorted = [...got].sort((a, b) => a - b);
      if (sorted.join(',') !== Array.from({ length: PROOF_CAP }, (_, i) => i + 1).join(',')) {
        problems.push(`cohort ${label}: slot numbers are not exactly 1..${PROOF_CAP}: [${sorted}]`);
      }
    }
  }

  if (entry.auditOnly && slots.length > 0) {
    problems.push(`the ${lane} lane is audit-only — its rows are counted, never converted to slots`);
  }

  if (bars.loadLiveness) {
    const load = rows.find(r => r && r.kind === 'proof-load');
    if (!load) {
      problems.push('--require-load-liveness: no proof-load row — liveness under affected load was never run');
    } else if (load.green !== true) {
      problems.push('--require-load-liveness: the proof-load row is not green');
    } else {
      const wo = load.watchedOverflow ?? {};
      if (wo.status !== 413 || wo.code !== 'uploadTooLarge' || wo.absenceAfterResponseRead !== true) {
        problems.push('--require-load-liveness: the watched overflow did not come back as the keyed 413 with absence after the response read');
      }
      if ((load.health ?? {}).ok !== true) problems.push('--require-load-liveness: the health probe was not answered under load');
      if (load.survivorCount !== 0) problems.push(`--require-load-liveness: survivorCount ${load.survivorCount} — a survivor under load is a liveness failure`);
    }
  }

  for (const label of Object.keys(cohorts)) cohorts[label] = cohorts[label].sort((a, b) => a - b);
  return { ok: problems.length === 0, slots, cohorts, problems };
}

/* ------------------------------------------------------------------ *
 * Pinned CLI.
 * ------------------------------------------------------------------ */
function usageText() {
  return [
    'usage: node scripts/qualify/proof-gate.mjs --lane <wal-02|flk-04|flk-06|d89-01> --file <jsonl>',
    '                                           --candidate <sha> [--cohort <label>]',
    '                                           [--require-20-first-attempt]',
    '                                           [--require-selector-verified] [--require-tap-single-case]',
    '                                           [--require-load-liveness] [--require-ledger-separation]',
    '                                           [--require-raw-logs]',
    '',
    '       node scripts/qualify/proof-gate.mjs proof --audit <sc1-audit.jsonl>',
    '                                                 [--manifest <167-EVIDENCE-MANIFEST.jsonl>]',
    '                                                 [--manifest-dir <evidence/>]',
    '                                                 --candidate <sha>',
    '',
    'Lane mode gates ONE lane vocabulary against the 164 acceptance bars; a leading',
    '`proof` token selects the aggregate mode: three lane files (proof-wal02.jsonl,',
    'proof-flk04.jsonl, proof-flk06.jsonl) are gated, every audit lane verdict must',
    'be holds, and ONE kind:proof-verdict row is appended to the phase manifest.',
    'Refusals exit 1; usage problems exit 2.',
  ].join('\n');
}

function parseArgs(args) {
  const BOOL_FLAGS = [
    '--require-20-first-attempt',
    '--require-selector-verified',
    '--require-tap-single-case',
    '--require-load-liveness',
    '--require-ledger-separation',
    '--require-raw-logs',
    '--help',
    '-h',
  ];
  const VALUE_FLAGS = ['--lane', '--file', '--candidate', '--cohort', '--audit', '--manifest', '--manifest-dir'];
  const out = { flags: {}, values: {} };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (BOOL_FLAGS.includes(arg)) {
      out.flags[arg.slice(2)] = true;
    } else if (VALUE_FLAGS.includes(arg)) {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) return { error: `${arg} requires a value` };
      out.values[arg.slice(2)] = v;
    } else {
      return { error: `unknown argument "${arg}"` };
    }
  }
  return { value: out };
}

/* laneMain — the lane-mode CLI. Returns an exit code. */
function laneMain(args) {
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`proof-gate: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  const { flags, values } = parsed.value;
  if (flags.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!values.lane) missing.push('--lane <wal-02|flk-04|flk-06|d89-01>');
  if (!values.file) missing.push('--file <jsonl>');
  /* NV3: lane mode MUST hold the candidate identity — omitted, gateLane
   * skipped the binding check entirely and printed PROOF_GATE_OK over rows
   * keyed to any candidate. Required, exactly like aggregate mode. */
  if (!values.candidate) missing.push('--candidate <sha>');
  if (missing.length > 0) {
    console.error(`proof-gate: missing required flag(s): ${missing.join(', ')}`);
    console.error(usageText());
    return 2;
  }
  if (!Object.hasOwn(LANES, values.lane)) {
    console.error(`proof-gate: unknown lane "${values.lane}" — registered lanes are ${Object.keys(LANES).join(', ')}`);
    return 2;
  }
  /* WR-01 (hardening): lane mode validates --candidate exactly like the
   * aggregate mode — a malformed SHA must never reach gateLane, where the
   * mismatch check is guarded by isCandidateSha and would silently skip
   * the keyed-candidate bar. Refusal beats a green verdict with the bar
   * unevaluated. */
  if (!isCandidateSha(values.candidate)) {
    console.error(`proof-gate: --candidate must be a 40-hex git SHA or a 64-hex SHA, got "${values.candidate}"`);
    return 2;
  }
  const filePath = path.resolve(values.file);
  if (!fs.existsSync(filePath)) {
    console.error(`proof-gate: --file does not exist: ${values.file}`);
    return 2;
  }
  const { rows, corruptLine } = readJsonl(filePath);
  const bars = {
    twentyFirstAttempt: flags['require-20-first-attempt'] === true,
    selectorVerified: flags['require-selector-verified'] === true,
    tapSingleCase: flags['require-tap-single-case'] === true,
    loadLiveness: flags['require-load-liveness'] === true,
    ledgerSeparation: flags['require-ledger-separation'] === true,
    rawLogs: flags['require-raw-logs'] === true,
  };
  const result = gateLane(rows, {
    lane: values.lane,
    candidateSha: values.candidate,
    cohort: values.cohort ?? null,
    evidenceRoot: path.dirname(filePath),
    bars,
  });
  const problems = [...result.problems];
  if (corruptLine) problems.unshift(`${values.file} has a corrupt line`);
  if (problems.length > 0) {
    console.error(`PROOF_GATE_REFUSED (${values.lane}):\n  - ${problems.join('\n  - ')}`);
    return 1;
  }
  const cohortSummary = Object.entries(result.cohorts)
    .map(([label, s]) => `${label}=${s.length}`)
    .join(', ');
  console.log(
    `PROOF_GATE_OK lane=${values.lane} slots=${result.slots.length}${cohortSummary ? ` cohorts: ${cohortSummary}` : ''} bars=${
      Object.keys(bars)
        .filter(k => bars[k])
        .join(',') || 'none'
    }`,
  );
  return 0;
}

/* aggregateMain — the `proof` verb: three lane files + the SC1 audit,
 * one verdict row appended into the phase manifest. */
function aggregateMain(args) {
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`proof-gate: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  const { values } = parsed.value;
  if (parsed.value.flags.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!values.audit) missing.push('--audit <sc1-audit.jsonl>');
  if (!values.candidate) missing.push('--candidate <sha>');
  if (missing.length > 0) {
    console.error(`proof-gate: missing required flag(s): ${missing.join(', ')}`);
    console.error(usageText());
    return 2;
  }
  const manifestDir = path.resolve(values['manifest-dir'] ?? DEFAULT_MANIFEST_DIR);
  const manifestPath = path.resolve(values.manifest ?? path.join(manifestDir, '167-EVIDENCE-MANIFEST.jsonl'));
  const auditPath = path.resolve(values.audit);
  const candidateSha = values.candidate;
  if (!isCandidateSha(candidateSha)) {
    console.error(`proof-gate: --candidate must be a 40-hex git SHA or a 64-hex SHA, got "${candidateSha}"`);
    return 2;
  }

  const LANE_FILES = { 'wal-02': 'proof-wal02.jsonl', 'flk-04': 'proof-flk04.jsonl', 'flk-06': 'proof-flk06.jsonl' };
  /* The aggregate re-applies exactly the bar set each lane wave pins for its
   * own lane (167-11: flk-04 + flk-06; 167-12: wal-02). All bars shared; the
   * TAP bar applies only to vocabularies that record TAP (flk-04/flk-06 —
   * gateLane skips rows without a tap anyway), and load liveness only where
   * the lane's wave requires it (flk-06). */
  const LANE_BARS = {
    'wal-02': { twentyFirstAttempt: true, selectorVerified: true, rawLogs: true, ledgerSeparation: true },
    'flk-04': { twentyFirstAttempt: true, selectorVerified: true, tapSingleCase: true, rawLogs: true, ledgerSeparation: true },
    'flk-06': {
      twentyFirstAttempt: true,
      selectorVerified: true,
      tapSingleCase: true,
      loadLiveness: true,
      ledgerSeparation: true,
      rawLogs: true,
    },
  };
  const LANE_DEFAULT_COHORT = { 'wal-02': null, 'flk-04': '167-requal-flk04', 'flk-06': '167-requal-flk06' };
  const problems = [];
  const lanes = {};

  for (const [lane, file] of Object.entries(LANE_FILES)) {
    const filePath = path.join(manifestDir, file);
    if (!fs.existsSync(filePath)) {
      problems.push(`${lane}: lane file is missing (${file} under ${manifestDir})`);
      continue;
    }
    const { rows, corruptLine } = readJsonl(filePath);
    if (corruptLine) problems.push(`${lane}: ${file} has a corrupt line`);
    const result = gateLane(rows, { lane, candidateSha, evidenceRoot: manifestDir, bars: LANE_BARS[lane], defaultCohort: LANE_DEFAULT_COHORT[lane] });
    problems.push(...result.problems.map(p => `${lane}: ${p}`));
    const cohortLabels = Object.keys(result.cohorts);
    for (const label of cohortLabels) {
      if (!/^167-requal/.test(label)) {
        problems.push(`${lane}: cohort "${label}" does not match the 167-requal-* separation convention`);
      }
      if (result.cohorts[label].length !== PROOF_CAP) {
        problems.push(`${lane}: cohort "${label}" holds ${result.cohorts[label].length} slots, expected ${PROOF_CAP}`);
      }
    }
    if (cohortLabels.length === 0) {
      problems.push(`${lane}: no cohort labels — the aggregate cannot prove cohort separation`);
    }
    lanes[lane] = { slots: result.slots.length, cohorts: cohortLabels.length, cohortLabels };
  }

  if (!fs.existsSync(auditPath)) {
    problems.push(`audit file is missing (${values.audit})`);
  } else {
    const { rows: auditRows, corruptLine: auditCorrupt } = readJsonl(auditPath);
    if (auditCorrupt) problems.push(`${values.audit} has a corrupt line`);
    for (const lane of ['wal-02', 'flk-04', 'flk-06', 'd89-01']) {
      const laneRow = auditRows.find(r => r && r.kind === 'sc1-audit-lane' && r.lane === lane);
      if (!laneRow) {
        problems.push(`audit carries no sc1-audit-lane verdict for ${lane}`);
        continue;
      }
      const holds = laneRow.verdict === 'holds' || laneRow.ok === true;
      if (!holds) problems.push(`audit lane verdict for ${lane} is not holds`);
    }
  }

  if (problems.length > 0) {
    console.error(`PROOF_AGGREGATE_REFUSED:\n  - ${problems.join('\n  - ')}`);
    return 1;
  }

  const totalSlots = Object.values(lanes).reduce((acc, l) => acc + l.slots, 0);
  const verdict = {
    kind: 'proof-verdict',
    candidateSha,
    lanes,
    aggregate: { lanes: 3, slots: totalSlots },
    audit: 'holds',
    d89: { slots: 0, auditOnly: true },
    cohortSeparation: '167-requal-*',
    wall: new Date().toISOString(),
  };
  try {
    assertRedactedRow(verdict, 'proof-verdict');
  } catch (err) {
    console.error(`proof-gate: ${err.message}`);
    return 1;
  }

  fs.appendFileSync(manifestPath, `${JSON.stringify(verdict)}\n`);
  console.log(
    `PROOF_AGGREGATE_OK ${totalSlots} slots across 3 lanes (${Object.entries(lanes)
      .map(([l, v]) => `${l}=${v.slots}`)
      .join(', ')}), audit holds — verdict row appended to ${path.relative(REPO_ROOT, manifestPath)}`,
  );
  return 0;
}

/* Local redaction assert (the 165 driver idiom — that module cannot be
 * imported, it executes main() at load). Applied to the durable verdict
 * row before it is appended: a raw 36-char id or a credentialed DSN is a
 * hard error. */
function assertRedactedRow(row, label) {
  const s = JSON.stringify(row);
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s)) {
    throw new Error(`${label}: redaction violation — raw 36-char id present in a durable row`);
  }
  if (/postgres(?:ql)?:\/\/\S+:\S+@/.test(s)) {
    throw new Error(`${label}: redaction violation — DSN present in a durable row`);
  }
}

/* Dispatch contract (167-05): the qualify.mjs router hands the argv over
 * VERBATIM with the verb kept; a leading `proof` selects aggregate mode,
 * anything else is lane mode (a direct CLI call starts with a flag). */
export async function main(argv) {
  const args = Array.isArray(argv) ? argv : [];
  if (args[0] === 'proof') return aggregateMain(args.slice(1));
  return laneMain(args);
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
