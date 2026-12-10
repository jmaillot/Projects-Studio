#!/usr/bin/env node
/* =====================================================================
   scripts/qualify/audit-sc1.mjs — the read-only four-lane SC1 auditor.

   Phase 167 Plan 09 (D-12, T-167-23, T-167-24, T-167-SC). Committed in
   Wave 1 so that the plan which produces the SC1 report (167-13) runs
   sealed bytes instead of authoring an auditor after the gate.

   Contract (167-09, PINNED — 167-10 seals this file and 167-13 calls it
   afterwards without adding a flag):

     node scripts/qualify/audit-sc1.mjs --all --candidate <sha> --out <dir>
                                          [--evidence <dir>]

     - --all audits every registered lane: wal-02 (161 manifest proof
       rows, 80 slots in four 20-row batches), flk-04 (163 outcome rows,
       20 + the 167 batch), flk-06 (164 sealed 20 + the 167 batch), and
       d89-01 (165 retained rows — audit-only, slots:0 by construction).
     - --candidate is REQUIRED: the 40-hex git SHA (or 64-hex SHA) every requalified cohort
       is keyed to. A requalification cohort row whose recorded candidate
       differs from it is a refusal (T-167-24), never a warning.
     - --out is REQUIRED and receives exactly two files:
         sc1-audit.jsonl — one kind:'sc1-audit' row per audited slot
           {lane, cohort, slot, candidateSha, selectorVerified,
           firstExitIntegrity, rawPresent, rawSha256, verdict, reasons}
           plus one kind:'sc1-audit-lane' row per lane {lane, slots,
           auditOnly, bars, causality{cause, redRecord, fixSha, holds}}.
         sc1-audit.md — per-lane verdict in words plus a §D89-01 section
           carrying the literal `audit-only` mark that states no slot
           exists and no causality is claimed.
     - --evidence overrides the repository root for evidence resolution;
       the default root is this repository, where the 167 batch rows live
       under .planning/phases/167-integrated-qualification-ledger-closure/
       evidence/ (proof-flk04.jsonl, proof-flk06.jsonl, proof/<lane>/).
     - A missing --candidate or --out prints the usage line to stderr and
       exits 2; --help prints it and exits 0. Any refused slot or lane
       sets ok:false and exits non-zero — the two output files are still
       written, because an honest refusal must be inspectable.

   Q13 AMENDMENT (owner-ratified Combo ruling, 2026-12-09, supersession
   #8 — the only changes ever made to this sealed auditor):
     (a) rawPath base resolution — a relative rawPath resolves against
         the evidence root FIRST, then against the directory of the rows
         file it came from (the 167 batch rows record rawPath evidence-
         dir-relative; the bytes exist and sha-re-match under the
         evidence dir — the prior refusal was a resolver defect).
     (b) spec-reporter vocabulary — ✔/✖/skip lines and `ℹ tests N`
         footers parse as evidence points equivalent to TAP lines.
     (c) owner waiver registry — exactly ONE ratified waiver
         (flk-04 / 163-proof-corrected-candidate / rawPresent: the 20
         unrecoverable Phase-163 raw logs, 167-09 ledger entry 19): the
         bar's value stays honest (rawPresent:false), the row is marked
         waived, the lane carries waiver accounting, and the gap is named
         in the report — never silently dropped. No other waiver exists
         or may be added without a fresh owner decision.

   The four per-slot decisions (a failure on any of them is a refusal):
     - selectorVerified: the named test appears as a single ok/not ok
       line exactly once in the retained TAP, is not a SKIP directive,
       and the retained log shows a non-zero assertion count — a wrapper
       with zero assertions is not execution (T-167-23).
     - firstExitIntegrity: exactly one launch per slot — attempt is 1
       where the vocabulary records it, no replaced/retryOf/retry/relaunch
       marker, exit code 0, and the (cohort, slot) pair is recorded once.
     - rawPresent: the raw artifact resolves in the lane's own retention
       vocabulary and its recorded sha256 re-matches. Each lane retains
       raw evidence differently (Finding F): 161 records file paths plus
       digests (run.jsonl and the sibling stdout.tap); the 167 batch rows
       record a raw path and sha256; 164 embeds the retained raw tail in
       the row (no digest is recorded, so the tail itself is hashed into
       rawSha256); 163 records a digest without a path, so the auditor
       looks the slot up in the retained raw root and re-matches the
       digest — if nothing matches, rawPresent is honestly false.
     - cohortKey: (lane, cohort, candidateSha) is well-formed — cohort is
       non-empty, registry-pinned requalification cohorts carry the
       --candidate SHA, and undeclared 167-requal-style labels refuse.

   Red→green causality is checked per lane against that lane's OWN
   carried red record, never asserted globally: 161 witnesses
   operands.held.afterTxEnd===1 with fresh===1; 163 witnesses the
   clean-release classification with token binding; 164/167 witness
   fixContractOrderHolds with full seam instrumentation. D89-01 gets no
   causality claim because nothing was fixed.

   Read-only by construction: this module imports nothing that can launch
   a process, and its test asserts that (the auditor cannot manufacture a
   green by re-running anything). Zero installs: node: built-ins only
   (T-167-SC).

   Import-safe: importing this module never executes the audit (the
   invokedDirectly guard below). Exported main(argv) drops a leading
   `audit-sc1` token per the dispatch contract pinned in 167-05 (the
   qualify.mjs router keeps the verb in the argv it forwards; a direct
   call starts with a flag, so there is nothing to drop). auditLane and
   LANES are exported so the test can drive the decisions without the
   CLI and without touching the real evidence tree.
   ===================================================================== */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AUDIT_JSONL = 'sc1-audit.jsonl';
const AUDIT_MD = 'sc1-audit.md';
const AUDIT_ONLY_MARK = 'audit-only';

/* ------------------------------------------------------------------ *
 * Lane registry (167-09 context block, verbatim lanes). Sources are
 * repository-relative and resolved against the evidence root, so the
 * test can mirror the whole tree under a temp dir. defaultCohort fills
 * rows whose vocabulary has no cohort field; batchCohorts are the
 * registry-pinned requalification labels whose rows must carry the
 * --candidate SHA (T-167-24).
 * ------------------------------------------------------------------ */
export const LANES = Object.freeze({
  'wal-02': Object.freeze({
    lane: 'wal-02',
    auditOnly: false,
    minSlots: 80,
    selector: 'WAL trace verdict parity (Plan 04 Task 2, D-13)',
    rowVocab: '161-manifest',
    /* The 161 manifest's `attempt` field is the SLOT index (1..20 within a
       batch), not a launch counter — this vocabulary records no launch
       number, so first-exit integrity rests on uniqueness + markers + exit 0. */
    launchAttemptKey: null,
    sources: Object.freeze([
      Object.freeze({
        path: '.planning/phases/161-wal-02-commit-fresh-reader-contract/evidence/161-EVIDENCE-MANIFEST.jsonl',
        defaultCohort: null,
      }),
    ]),
    rawRoot: null,
    batchCohorts: Object.freeze([]),
    causality: Object.freeze({
      cause: 'WAL visibility split — a fresh reader missed the committed row until the writer tx ended (stale snapshot)',
      redRecord: '161 historical signature: fresh reader count 0 with held baseline 0 before the tx end (D-13 sealed bar)',
      fixSha: '826488bc',
      witness: 'operands.held.afterTxEnd===1 with operands.fresh===1 on every proof row',
    }),
  }),
  'flk-04': Object.freeze({
    lane: 'flk-04',
    auditOnly: false,
    minSlots: 40,
    selector:
      '89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)',
    rowVocab: '163-outcome',
    /* 163 outcome rows record no numeric launch counter. */
    launchAttemptKey: null,
    sources: Object.freeze([
      Object.freeze({
        path: '.planning/phases/163-flk-04-restore-lock-lifecycle/evidence/proof-attempts.jsonl',
        defaultCohort: '163-proof-corrected-candidate',
      }),
      Object.freeze({
        path: '.planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk04.jsonl',
        defaultCohort: '167-requal-flk04',
      }),
    ]),
    rawRoot: '.planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/flk-04',
    batchCohorts: Object.freeze(['167-requal-flk04']),
    causality: Object.freeze({
      cause: 'the :882 restore-lock read returned claimed_by non-null before the holder CAS release was visible to an independent committed reader',
      redRecord: '163 carried :882 red (lock held past in-process completion); repaired by the Amendment 4 corrected candidate',
      fixSha: '79d67c6a, f3649fc5',
      witness: 'classification clean-release with tokenBinding and no missing identity on every slot that records the witness',
    }),
  }),
  'flk-06': Object.freeze({
    lane: 'flk-06',
    auditOnly: false,
    minSlots: 40,
    selector: 'uploadTooLarge 413',
    rowVocab: '164-outcome',
    /* 164/167 rows record the launch counter explicitly (`attempt:1`). */
    launchAttemptKey: 'attempt',
    sources: Object.freeze([
      Object.freeze({
        path: '.planning/phases/164-flk-06-upload-completion-cleanup/evidence/proof-attempts.jsonl',
        defaultCohort: '164-corrected-candidate-proof',
      }),
      Object.freeze({
        path: '.planning/phases/167-integrated-qualification-ledger-closure/evidence/proof-flk06.jsonl',
        defaultCohort: '167-requal-flk06',
      }),
    ]),
    rawRoot: '.planning/phases/167-integrated-qualification-ledger-closure/evidence/proof/flk-06',
    batchCohorts: Object.freeze(['167-requal-flk06']),
    causality: Object.freeze({
      cause: 'the upload-413 cleanup ran out of contract order — the writer was destroyed and the partial file unlinked before the reject response was written',
      redRecord: 'carried CI red run 47573795758 at candidate 55e62896 (anchor 7a6eb2a4)',
      fixSha: '07b7797b',
      witness: 'fixContractOrderHolds true with instrumented true and no missing seam stages on every slot that records the witness',
    }),
  }),
  'd89-01': Object.freeze({
    lane: 'd89-01',
    auditOnly: true,
    minSlots: 0,
    selector: null,
    rowVocab: '165-audit-only',
    sources: Object.freeze([
      Object.freeze({
        path: '.planning/phases/165-d89-01-ci-restore-readiness/evidence/d89-attempts.jsonl',
        defaultCohort: null,
      }),
    ]),
    rawRoot: null,
    batchCohorts: Object.freeze([]),
    causality: null,
  }),
});

/* ------------------------------------------------------------------ *
 * Small pure helpers (no process launching anywhere in this module).
 * ------------------------------------------------------------------ */
function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

/* WR-03 (hardening): corrupt JSONL is an honest, inspectable refusal — the
 * corrupt line number is surfaced to the lane assembly, which pushes it into
 * the lane's refusals and still writes both output files (proof-gate
 * discipline: an honest refusal must be inspectable, never a stack trace).
 * Returns { rows, corruptLine } where corruptLine is the 1-based line number
 * of the first line that does not parse (or null). */
function readJsonl(file) {
  const text = fs.readFileSync(file, 'utf8');
  const rows = [];
  let corruptLine = null;
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      if (corruptLine === null) corruptLine = i + 1;
    }
  }
  return { rows, corruptLine };
}

/* Parse the TAP vocabulary the lanes retain: ok/not ok points (any
 * indent), SKIP directives, and the # tests footer.
 *
 * Q13 auditor fix (b) — spec-reporter vocabulary: 59 of 161's retained
 * wal-02 stdouts are `node --test` spec-reporter console output, which
 * carries the SAME evidence points in a different surface form:
 *   `✔ name (123.45ms)`  ≡ ok N - name
 *   `✖ name (123.45ms)`  ≡ not ok N - name
 *   `﹣ name (123.45ms)`  ≡ ok N - name # SKIP (spec uses U+FE63/U+FF0D)
 *   `ℹ tests 36`         ≡ # tests 36
 * These lines are evidence points equivalent to TAP lines (owner Q13
 * Combo ruling, 2026-12-09 — resolved by the auditor fix, NEVER waived).
 * The trailing `(duration)` is stripped; a name is never invented. */
export function parseTap(text) {
  const points = [];
  let tests = null;
  for (const line of text.split('\n')) {
    const point = /^\s*(ok|not ok)\s+\d+\s+-\s+(.*)$/.exec(line);
    if (point) {
      const name = point[2].trim();
      points.push({ status: point[1], name, skip: /#\s*(SKIP|skip)\b/.test(name) });
      continue;
    }
    const spec = /^\s*(✔|✖|[﹣－])\s+(.+?)(?:\s+\(\d+(?:\.\d+)?(?:ms|s)\))?$/.exec(line);
    if (spec) {
      const name = spec[2].trim();
      const status = spec[1] === '✔' ? 'ok' : spec[1] === '✖' ? 'not ok' : 'skip';
      points.push({ status, name, skip: status === 'skip' });
      continue;
    }
    const footer = /^(?:#\s*|ℹ\s*)tests\s+(\d+)/.exec(line);
    if (footer) tests = Number(footer[1]);
  }
  if (tests === null) tests = points.filter(p => p.status !== 'skip').length;
  return { points, tests };
}

/* The named selector executed exactly once as an ok/not ok line, was not
   skipped, and the log shows a non-zero assertion count. */
function selectorExecutedInTap(tapText, selector) {
  const { points, tests } = parseTap(tapText);
  const reasons = [];
  if (!selector) return { ok: false, reasons: ['no named selector declared for this lane'] };
  const matches = points.filter(p => p.name.includes(selector));
  if (matches.length !== 1) {
    reasons.push(`selector matches ${matches.length} ok/not ok lines (exactly 1 required)`);
  }
  if (matches.length === 1 && matches[0].skip) {
    reasons.push('the named case is a SKIP directive');
  }
  const skipLine = tapText.split('\n').some(l => /^\s*#\s*SKIP\b/.test(l) && l.includes(selector));
  if (skipLine) reasons.push('a # SKIP line names the selector');
  if (!(tests > 0)) reasons.push(`assertion count is ${tests} — a zero-assertion log is not execution`);
  return { ok: reasons.length === 0, reasons };
}

/* Row-level witness for vocabularies that embed the parsed TAP summary
   (163/164): a single-case run that matched, passed, and was not
   skipped. */
function selectorExecutedInRow(row) {
  const tap = row.tap;
  if (!tap || typeof tap !== 'object') return { ok: false, reasons: ['no tap block recorded'] };
  const summary = tap.summary ?? tap;
  const reasons = [];
  if (tap.matched === false) reasons.push('tap.matched is false — the named case did not run');
  if (summary.tests !== 1) reasons.push(`tap summary tests is ${summary.tests} (single case required)`);
  if (summary.pass !== 1) reasons.push(`tap summary pass is ${summary.pass}`);
  if ((summary.fail ?? 0) !== 0) reasons.push(`tap summary fail is ${summary.fail}`);
  if ((summary.skipped ?? 0) !== 0) reasons.push(`tap summary skipped is ${summary.skipped}`);
  if ((summary.cancelled ?? 0) !== 0) reasons.push(`tap summary cancelled is ${summary.cancelled}`);
  if ((summary.todo ?? 0) !== 0) reasons.push(`tap summary todo is ${summary.todo}`);
  return { ok: reasons.length === 0, reasons };
}

function resolveAgainstRoot(p, evidenceRoot) {
  return path.isAbsolute(p) ? p : path.resolve(evidenceRoot, p);
}

/* Q13 auditor fix (a) — rawPath base resolution. The 167 batch rows
 * (proof-flk04/flk06.jsonl, proof-wal02.jsonl) record `rawPath`
 * EVIDENCE-DIR-relative (lane-runner's `relToRows(rowsAbs, …)` seam:
 * the path is relative to the rows file, which lives in the phase
 * evidence dir), while this auditor resolved every row path against the
 * EVIDENCE ROOT (repo root by default) — the bytes exist and their
 * sha256 re-match under the evidence dir, so the refusal was a
 * resolver defect, not missing evidence (owner Q13 Combo ruling).
 * Resolution order for a relative path: the evidence root first (the
 * 161 vocabulary records repository-relative artifact paths — that
 * behavior is unchanged), then the directory of the rows file the row
 * came from. Absolute paths are never re-based. */
function resolveRawCandidates(p, evidenceRoot, srcDir) {
  if (path.isAbsolute(p)) return [p];
  const candidates = [path.resolve(evidenceRoot, p)];
  if (srcDir && path.resolve(srcDir) !== path.resolve(evidenceRoot)) candidates.push(path.resolve(srcDir, p));
  return candidates;
}

function resolveExistingRawPath(p, evidenceRoot, srcDir) {
  const candidates = resolveRawCandidates(p, evidenceRoot, srcDir);
  const found = candidates.find(c => fs.existsSync(c));
  return { abs: found ?? candidates[candidates.length - 1], found: Boolean(found), candidates };
}

function recordedRawDigest(row) {
  for (const key of ['stdoutSha256', 'rawSha256', 'sha256']) {
    if (typeof row[key] === 'string' && /^[0-9a-f]{64}$/.test(row[key])) return { key, sha: row[key] };
  }
  return null;
}

/* The lane's own retention vocabulary decides how the raw log resolves.
   Priority: row-referenced files (digest re-match is mandatory) →
   raw-root slot lookup (digest re-match) → embedded raw tail (the
   vocabulary's retention form; the tail itself is hashed). */
function resolveRaw(row, entry, evidenceRoot, slotNo) {
  const reasons = [];

  // 1. Row-referenced files.
  const fileRefs = [];
  if (entry.rowVocab === '161-manifest') {
    if (typeof row.artifact === 'string') {
      fileRefs.push({ label: 'run.jsonl', path: row.artifact, expected: row.sha256 });
      const tapSibling = path.join(path.posix.dirname(row.artifact), 'stdout.tap');
      fileRefs.push({ label: 'stdout.tap', path: tapSibling, expected: row.stdoutSha256 });
    }
  } else {
    if (typeof row.rawPath === 'string') {
      fileRefs.push({ label: 'rawPath', path: row.rawPath, expected: row.rawSha256 ?? row.stdoutSha256 ?? row.sha256 });
    }
    if (typeof row.stdoutPath === 'string') {
      fileRefs.push({ label: 'stdoutPath', path: row.stdoutPath, expected: row.stdoutSha256 ?? row.rawSha256 });
    }
    if (row.raw && typeof row.raw.path === 'string') {
      fileRefs.push({ label: 'raw.path', path: row.raw.path, expected: row.raw.sha256 ?? row.rawSha256 });
    }
  }
  if (fileRefs.length > 0) {
    let primarySha = null;
    for (const ref of fileRefs) {
      const resolved = resolveExistingRawPath(ref.path, evidenceRoot, row.__srcDir);
      const abs = resolved.abs;
      if (typeof ref.expected !== 'string' || !/^[0-9a-f]{64}$/.test(ref.expected)) {
        reasons.push(`${ref.label}: no 64-hex digest recorded for the referenced raw file`);
        continue;
      }
      if (!resolved.found) {
        reasons.push(`${ref.label}: referenced raw file is missing (${ref.path} — tried ${resolved.candidates.join(', ')})`);
        continue;
      }
      const actual = sha256Hex(fs.readFileSync(abs));
      if (actual !== ref.expected) {
        reasons.push(`${ref.label}: sha256 does not re-match the recorded digest`);
        continue;
      }
      if (ref.label === 'stdout.tap' || ref.label === 'rawPath' || ref.label === 'stdoutPath') primarySha = actual;
      if (primarySha === null) primarySha = actual;
    }
    return { present: reasons.length === 0, rawSha256: primarySha, reasons, tapPath: tapPathOf(fileRefs, evidenceRoot, row.__srcDir) };
  }

  // 2. Digest recorded without a path → retained raw-root lookup.
  const digest = recordedRawDigest(row);
  if (digest && entry.rawRoot) {
    const rawRoot = resolveAgainstRoot(entry.rawRoot, evidenceRoot);
    const candidates = [];
    if (typeof slotNo === 'number') {
      candidates.push(path.join(rawRoot, `slot${slotNo}-stdout.tap`));
      candidates.push(path.join(rawRoot, `slot-${slotNo}`, 'stdout.tap'));
    }
    if (typeof row.attemptId === 'string') candidates.push(path.join(rawRoot, `${row.attemptId}-stdout.tap`));
    if (typeof slotNo === 'number') {
      const slotDir = path.join(rawRoot, `slot-${slotNo}`);
      if (fs.existsSync(slotDir)) {
        for (const name of fs.readdirSync(slotDir).sort()) {
          if (name.endsWith('.tap')) candidates.push(path.join(slotDir, name));
        }
      }
    }
    const found = candidates.find(c => fs.existsSync(c));
    if (!found) {
      reasons.push(`no retained raw log matches the recorded digest under the lane raw root`);
      return { present: false, rawSha256: null, reasons, tapPath: null };
    }
    const actual = sha256Hex(fs.readFileSync(found));
    if (actual !== digest.sha) {
      reasons.push('retained raw log sha256 does not re-match the recorded digest');
      return { present: false, rawSha256: actual, reasons, tapPath: null };
    }
    return { present: true, rawSha256: actual, reasons: [], tapPath: found };
  }

  // 3. Embedded retention form (164 vocabulary): the raw tail lives in
  //    the append-only row; no digest was recorded, so the tail itself
  //    is hashed into rawSha256.
  if (typeof row.rawTail === 'string' && row.rawTail.length > 0 && row.tap) {
    return { present: true, rawSha256: sha256Hex(row.rawTail), reasons: [], tapPath: null, tapText: row.rawTail };
  }

  reasons.push('no raw artifact reference, no recorded digest, and no embedded raw tail');
  return { present: false, rawSha256: null, reasons, tapPath: null };
}

function tapPathOf(fileRefs, evidenceRoot, srcDir = null) {
  const tap = fileRefs.find(r => r.label === 'stdout.tap' || r.label === 'rawPath' || r.label === 'stdoutPath');
  return tap ? resolveExistingRawPath(tap.path, evidenceRoot, srcDir).abs : null;
}

/* ------------------------------------------------------------------ *
 * Per-lane slot extraction — each vocabulary yields (row, slot,
 * slotNo) only for rows that count toward the proof budget.
 * ------------------------------------------------------------------ */
function slotFromCountsToward(row) {
  if (typeof row.countsToward !== 'string') return null;
  const m = /slot (\d+)\//.exec(row.countsToward);
  return m ? Number(m[1]) : null;
}

function extractSlots(entry, rows) {
  const out = [];
  for (const row of rows) {
    if (entry.rowVocab === '161-manifest') {
      if (row.kind !== 'proof') continue;
      if (typeof row.attempt !== 'number') continue;
      out.push({ row, slotNo: row.attempt, slot: `${row.batch}#${String(row.attempt).padStart(2, '0')}` });
    } else if (entry.rowVocab === '163-outcome') {
      if (row.kind !== 'outcome' || row.slotConsumed !== true) continue;
      const slotNo = typeof row.slot === 'number' ? row.slot : slotFromCountsToward(row);
      if (typeof slotNo !== 'number') continue;
      out.push({ row, slotNo, slot: `slot${slotNo}` });
    } else if (entry.rowVocab === '164-outcome') {
      if ((row.kind !== 'proof-outcome' && row.kind !== 'outcome') || row.slotConsumed !== true) continue;
      const slotNo = typeof row.slot === 'number' ? row.slot : slotFromCountsToward(row);
      if (typeof slotNo !== 'number') continue;
      out.push({ row, slotNo, slot: `slot${slotNo}` });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * The four per-slot decisions.
 * ------------------------------------------------------------------ */
function decideSelectorVerified(row, entry, raw) {
  // Digest-verified TAP file first; embedded tail second; recorded
  // summary last. An untrusted (digest-mismatched) TAP never verifies.
  if (raw.tapPath) {
    if (!raw.present) {
      return {
        ok: false,
        reasons: ['retained TAP digest did not re-match — the log content is untrusted'],
        source: 'retained-tap-file',
      };
    }
    const text = fs.readFileSync(raw.tapPath, 'utf8');
    return { ...selectorExecutedInTap(text, entry.selector), source: 'retained-tap-file' };
  }
  if (raw.tapText) {
    return { ...selectorExecutedInTap(raw.tapText, entry.selector), source: 'embedded-raw-tail' };
  }
  const rowLevel = selectorExecutedInRow(row);
  return { ...rowLevel, source: 'recorded-tap-summary' };
}

const RETRY_MARKERS = ['replaced', 'retryOf', 'retry', 'relaunch'];

/* ------------------------------------------------------------------ *
 * Owner-ratified waivers (Q13 Combo, Route 2 — the 163 raw logs ONLY).
 * A waiver is a NAMED, BOUNDED gap: it is recorded in the SC1 report
 * and the manifest, never silently dropped, and it can never be
 * extended without a fresh owner decision. NO waiver exists for the
 * spec-reporter class (resolved by auditor fix (b)) or the
 * dual-candidate class (resolved by the Route-1 re-key).
 * ------------------------------------------------------------------ */
const OWNER_WAIVERS = Object.freeze([
  Object.freeze({
    lane: 'flk-04',
    cohort: '163-proof-corrected-candidate',
    bar: 'rawPresent',
    reason:
      'the 20 Phase-163 proof slots record digest-only stdoutSha256 with no recoverable raw log (167-09 ledger entry 19) — a named, bounded retention gap; the recorded digests themselves are intact',
    ratifiedBy: 'owner decision Q13 Combo (2026-12-09), Route 2 — the 163 raw logs ONLY',
  }),
]);

function waiverFor(lane, cohort, bar) {
  return OWNER_WAIVERS.find(w => w.lane === lane && w.cohort === cohort && w.bar === bar) ?? null;
}

function decideFirstExitIntegrity(row, entry, duplicate) {
  const reasons = [];
  if (entry.launchAttemptKey && typeof row[entry.launchAttemptKey] === 'number' && row[entry.launchAttemptKey] !== 1) {
    reasons.push(`attempt is ${row[entry.launchAttemptKey]} — only first attempts count`);
  }
  for (const marker of RETRY_MARKERS) {
    if (row[marker] === true || (row[marker] != null && row[marker] !== false)) {
      reasons.push(`${marker} marker present — a replaced or retried slot is not first-exit`);
    }
  }
  const exitCode = row.exitCode ?? (row.exit ? row.exit.code : undefined);
  if (exitCode !== 0) reasons.push(`exit code is ${exitCode} (0 required)`);
  if (duplicate) reasons.push('the (cohort, slot) pair is recorded more than once — two launches for one slot');
  return { ok: reasons.length === 0, reasons };
}

function decideCohortKey(row, cohort, entry, candidateSha) {
  const reasons = [];
  if (typeof cohort !== 'string' || cohort.length === 0) {
    reasons.push('no cohort recorded — the (lane, cohort, candidateSha) key is incomplete');
  }
  if (/^167-requal/.test(cohort ?? '') && !entry.batchCohorts.includes(cohort)) {
    reasons.push(`cohort "${cohort}" is an undeclared requalification label — cohort labels are registry-pinned`);
  }
  if (entry.batchCohorts.includes(cohort)) {
    const recorded = row.candidateSha ?? row.candidateHead ?? (row.attest && row.attest.candidateHead);
    if (typeof recorded !== 'string' || recorded.length === 0) {
      reasons.push('requalified cohort row does not record its candidate SHA');
    } else if (candidateSha && recorded !== candidateSha) {
      reasons.push(`requalified cohort keyed to ${recorded.slice(0, 8)}…, not the audited candidate`);
    } else if (!candidateSha) {
      reasons.push('requalified cohort audited without a --candidate SHA');
    }
  }
  return { ok: reasons.length === 0, reasons };
}

/* ------------------------------------------------------------------ *
 * Per-lane causality — the lane's own carried red record, evaluated
 * over the witnesses its vocabulary records.
 * ------------------------------------------------------------------ */
function evaluateCausality(entry, extracted) {
  const c = entry.causality;
  if (!c) {
    return {
      cause: 'audit-only lane — no causality is claimed because nothing was fixed',
      /* REVIEW-05 (D-05): the witness field exists on EVERY return path so
         consumers never fall back implicitly — an audit-only lane has no
         witness to claim (null), and the render must never borrow another
         lane's vocabulary (T-168-14). */
      witness: null,
      redRecord: null,
      fixSha: null,
      holds: false,
      claimed: false,
    };
  }
  const problems = [];
  let witnessed = 0;
  for (const { row } of extracted) {
    if (entry.rowVocab === '161-manifest') {
      const ops = row.operands;
      if (!ops) continue;
      witnessed++;
      if (!((ops.held && ops.held.afterTxEnd === 1) || ops.afterTxEnd === 1)) {
        problems.push(`slot witness: held.afterTxEnd is not 1`);
      }
      if (ops.fresh !== 1) problems.push(`slot witness: fresh is ${ops.fresh}`);
    } else if (entry.rowVocab === '163-outcome') {
      if (row.classification) {
        witnessed++;
        if (row.classification.class !== 'clean-release') {
          problems.push(`slot witness: classification is ${row.classification.class}`);
        }
      }
      if (row.tokenBinding === false) problems.push('slot witness: tokenBinding is false');
      if (Array.isArray(row.identityMissing) && row.identityMissing.length > 0) {
        problems.push('slot witness: identity is incomplete');
      }
    } else if (entry.rowVocab === '164-outcome') {
      if (row.fixContractOrderHolds !== undefined) {
        witnessed++;
        if (row.fixContractOrderHolds !== true) problems.push('slot witness: fixContractOrderHolds is false');
      }
      if (row.instrumented !== undefined && row.instrumented !== true) {
        problems.push('slot witness: run was not instrumented');
      }
      if (Array.isArray(row.missingStages) && row.missingStages.length > 0) {
        problems.push('slot witness: seam stages are missing');
      }
    }
  }
  if (witnessed === 0) problems.push("no causality witness recorded by this lane's vocabulary");
  /* REVIEW-05 (D-05): the registry's own witness vocabulary rides the
     result — the lane row carries the observable that proves the fix as
     its own field, so the report renders the witness rather than
     repeating the cause narrative (T-168-12). */
  return { cause: c.cause, redRecord: c.redRecord, fixSha: c.fixSha, witness: c.witness ?? null, holds: problems.length === 0 };
}

/* ------------------------------------------------------------------ *
 * auditLane — exported so the test drives the decisions directly.
 * rows: the lane's evidence rows (one vocabulary). opts: {lane, cohort,
 * candidateSha, evidenceRoot}. Returns {slotRows, laneRow, ok}.
 * ------------------------------------------------------------------ */
export function auditLane(rows, { lane, cohort = null, candidateSha = null, evidenceRoot = REPO_ROOT } = {}) {
  const entry = LANES[lane];
  if (!entry) {
    return {
      slotRows: [],
      laneRow: { kind: 'sc1-audit-lane', lane, slots: 0, auditOnly: 0, bars: {}, ok: false },
      ok: false,
      error: `unknown lane "${lane}" — registered lanes are ${Object.keys(LANES).join(', ')}`,
    };
  }

  if (entry.auditOnly) {
    // Hard audit-only separation (T-167-24): d89-01 rows are counted,
    // never converted to slots. The registry pins slots:0.
    const laneRow = {
      kind: 'sc1-audit-lane',
      lane: entry.lane,
      slots: 0,
      auditOnly: rows.length,
      bars: {
        selectorVerified: { pass: 0, total: 0 },
        firstExitIntegrity: { pass: 0, total: 0 },
        rawPresent: { pass: 0, total: 0 },
        cohortKey: { pass: 0, total: 0 },
      },
      causality: evaluateCausality(entry, []),
      ok: true,
    };
    return { slotRows: [], laneRow, ok: true };
  }

  const extracted = extractSlots(entry, rows);
  const seen = new Set();
  const slotRows = [];
  const bars = {
    selectorVerified: { pass: 0, total: 0 },
    firstExitIntegrity: { pass: 0, total: 0 },
    rawPresent: { pass: 0, total: 0 },
    cohortKey: { pass: 0, total: 0 },
  };

  for (const { row, slot, slotNo } of extracted) {
    const rowCohort = typeof row.cohort === 'string' && row.cohort.length > 0 ? row.cohort : (cohort ?? entry.sources[0].defaultCohort);
    const key = `${rowCohort}#${slot}`;
    const duplicate = seen.has(key);
    seen.add(key);

    const raw = resolveRaw(row, entry, evidenceRoot, slotNo);
    const selector = decideSelectorVerified(row, entry, raw);
    const exit = decideFirstExitIntegrity(row, entry, duplicate);
    const cohortKey = decideCohortKey(row, rowCohort, entry, candidateSha);

    const barResults = { selectorVerified: selector.ok, firstExitIntegrity: exit.ok, rawPresent: raw.present, cohortKey: cohortKey.ok };
    /* Owner-ratified waiver application (Q13 Route 2): a failed bar with
     * an active waiver for (lane, cohort, bar) is recorded as waived —
     * the bar's value stays HONEST (rawPresent stays false), the row and
     * the lane carry the waiver explicitly, and the waiver is named in
     * the reasons. A bar without a waiver refuses exactly as before. */
    const appliedWaivers = [];
    for (const [bar, ok] of Object.entries(barResults)) {
      if (!ok) {
        const w = waiverFor(entry.lane, rowCohort, bar);
        if (w) appliedWaivers.push(w);
      }
    }
    const waivedBars = new Set(appliedWaivers.map(w => w.bar));
    const unwaivedFailures = Object.entries(barResults).some(([bar, ok]) => !ok && !waivedBars.has(bar));

    const reasons = [];
    if (!selector.ok) reasons.push(`selectorVerified: ${selector.reasons.join('; ')}`);
    if (!exit.ok) reasons.push(`firstExitIntegrity: ${exit.reasons.join('; ')}`);
    if (!raw.present) reasons.push(`rawPresent: ${raw.reasons.join('; ')}`);
    if (!cohortKey.ok) reasons.push(`cohortKey: ${cohortKey.reasons.join('; ')}`);
    for (const w of appliedWaivers) {
      reasons.push(`OWNER WAIVER applied — ${w.bar} (${w.ratifiedBy}): ${w.reason}`);
    }

    bars.selectorVerified.total++;
    if (selector.ok) bars.selectorVerified.pass++;
    bars.firstExitIntegrity.total++;
    if (exit.ok) bars.firstExitIntegrity.pass++;
    bars.rawPresent.total++;
    if (raw.present) bars.rawPresent.pass++;
    bars.rawPresent.waived = (bars.rawPresent.waived ?? 0) + (waivedBars.has('rawPresent') ? 1 : 0);
    bars.cohortKey.total++;
    if (cohortKey.ok) bars.cohortKey.pass++;

    const slotRow = {
      kind: 'sc1-audit',
      lane: entry.lane,
      cohort: rowCohort,
      slot,
      candidateSha: candidateSha ?? null,
      selectorVerified: selector.ok,
      firstExitIntegrity: exit.ok,
      rawPresent: raw.present,
      rawSha256: raw.rawSha256,
      verdict: unwaivedFailures ? 'refused' : 'pass',
      reasons,
    };
    if (appliedWaivers.length > 0) {
      slotRow.waived = appliedWaivers.map(w => w.bar);
      slotRow.waiver = { bars: appliedWaivers.map(w => w.bar), ratifiedBy: appliedWaivers[0].ratifiedBy };
    }
    slotRows.push(slotRow);
  }

  const causality = evaluateCausality(entry, extracted);
  /* Waiver accounting at lane level: every applied waiver is named with
   * its slot count — the gap is carried, never silently dropped (Q13). */
  const waivedSlotRows = slotRows.filter(s => Array.isArray(s.waived) && s.waived.length > 0);
  const laneWaivers =
    waivedSlotRows.length > 0
      ? Object.values(
          waivedSlotRows.reduce((acc, s) => {
            for (const bar of s.waived) {
              const w = waiverFor(entry.lane, s.cohort, bar);
              const key = `${s.cohort}#${bar}`;
              acc[key] = acc[key] ?? { lane: entry.lane, cohort: s.cohort, bar, slots: 0, reason: w?.reason, ratifiedBy: w?.ratifiedBy };
              acc[key].slots++;
            }
            return acc;
          }, {}),
        )
      : [];
  const laneRow = {
    kind: 'sc1-audit-lane',
    lane: entry.lane,
    slots: slotRows.length,
    auditOnly: 0,
    bars,
    causality,
    ...(laneWaivers.length > 0 ? { waivers: laneWaivers } : {}),
    ok: slotRows.every(s => s.verdict === 'pass') && causality.holds,
  };
  return { slotRows, laneRow, ok: laneRow.ok };
}

/* ------------------------------------------------------------------ *
 * Report rendering.
 * ------------------------------------------------------------------ */
/* REVIEW-05 (D-05): exported so the D-07 suite can assert the rendered
   causality line directly. Signature and behaviour otherwise identical —
   the witness slot renders the registry's witness text when declared and
   falls back to `cause` only when it is not (the cause is never printed
   a second time in the witness slot); the audit-only early return below
   precedes the causality line, so an audit-only lane never renders a
   witness slot at all (T-168-14). */
export function laneMdSection(laneRow, slotRows, entry, sourceMissing = []) {
  const missing = sourceMissing ?? [];
  const lines = [];
  lines.push(`## Lane ${laneRow.lane} — ${laneRow.ok ? 'holds' : 'does not hold'}`);
  if (entry.auditOnly) {
    lines.push('');
    lines.push(
      `The ${entry.lane} lane is ${AUDIT_ONLY_MARK}: no slot exists and no causality is claimed. ` +
        `Its ${laneRow.auditOnly} retained evidence rows were read and counted under auditOnly:${laneRow.auditOnly} ` +
        `but never enter a slot denominator — the 120-slot proof aggregate across wal-02, flk-04 and flk-06 ` +
        `cannot be reached by counting them (T-167-24).`,
    );
    if (missing.length > 0) {
      lines.push(`Source file(s) not found under the evidence root: ${missing.join(', ')} — counted zero rows.`);
    }
    return lines.join('\n');
  }
  lines.push('');
  lines.push(`- slots audited: ${laneRow.slots} (registry minimum ${entry.minSlots})`);
  lines.push(`- selector executed exactly once: ${laneRow.bars.selectorVerified.pass}/${laneRow.bars.selectorVerified.total} — "${entry.selector}"`);
  lines.push(`- first-exit integrity: ${laneRow.bars.firstExitIntegrity.pass}/${laneRow.bars.firstExitIntegrity.total}`);
  lines.push(`- raw log present (sha256 re-matches): ${laneRow.bars.rawPresent.pass}/${laneRow.bars.rawPresent.total}`);
  lines.push(`- cohort key (lane, cohort, candidateSha): ${laneRow.bars.cohortKey.pass}/${laneRow.bars.cohortKey.total}`);
  for (const w of laneRow.waivers ?? []) {
    lines.push(`- OWNER WAIVER (${w.ratifiedBy}): ${w.bar} ×${w.slots} slots in cohort "${w.cohort}" — ${w.reason}`);
  }
  const c = laneRow.causality;
  lines.push(`- red→green causality: ${c.holds ? 'holds' : 'does not hold'} — carried red: ${c.redRecord}; fix: ${c.fixSha}; witness: ${c.witness ?? c.cause}`);
  const refused = slotRows.filter(s => s.verdict !== 'pass');
  if (refused.length > 0) {
    lines.push(`- refused slots: ${refused.length}`);
    for (const r of refused.slice(0, 10)) {
      lines.push(`  - ${r.slot} [${r.cohort}]: ${r.reasons.join('; ')}`);
    }
  }
  if (missing.length > 0) {
    lines.push(`- source file(s) not found under the evidence root: ${missing.join(', ')}`);
  }
  lines.push(`- verdict: ${laneRow.ok ? 'holds' : 'does not hold'}`);
  return lines.join('\n');
}

function renderMd(laneResults, candidateSha, evidenceRoot) {
  const lines = [];
  lines.push(`# SC1 audit — four-lane slot assurance (D-12)`);
  lines.push('');
  lines.push(`Candidate: ${candidateSha}`);
  lines.push(`Evidence root: ${evidenceRoot}`);
  lines.push(`The auditor is read-only: it launches nothing and writes only ${AUDIT_JSONL} and ${AUDIT_MD}.`);
  lines.push('');
  for (const { laneRow, slotRows, sourceMissing } of laneResults) {
    lines.push(laneMdSection(laneRow, slotRows, LANES[laneRow.lane], sourceMissing));
    lines.push('');
  }
  const totalSlots = laneResults.reduce((acc, r) => acc + r.laneRow.slots, 0);
  const proofLanes = laneResults.filter(r => !LANES[r.laneRow.lane].auditOnly);
  lines.push(
    `Aggregate: ${totalSlots} audited slot rows across ${laneResults.length} lanes; ` +
      `proof lanes: ${proofLanes.map(r => `${r.laneRow.lane}=${r.laneRow.slots}`).join(', ')}; ` +
      `the audit-only lane contributes slots:0.`,
  );
  return lines.join('\n') + '\n';
}

/* ------------------------------------------------------------------ *
 * Pinned CLI.
 * ------------------------------------------------------------------ */
function usageText() {
  return [
    'usage: node scripts/qualify/audit-sc1.mjs --all --candidate <sha> --out <dir> [--evidence <dir>]',
    '',
    '  --all              audit every registered lane (wal-02, flk-04, flk-06, d89-01)',
    '  --candidate <sha>  REQUIRED — the 40-hex git SHA (or 64-hex SHA) every requalified cohort is keyed to',
    '  --out <dir>        REQUIRED — receives sc1-audit.jsonl and sc1-audit.md',
    '  --evidence <dir>   repository-root override for evidence resolution; the default root',
    '                     is this repository, where the 167 batch rows live under',
    '                     .planning/phases/167-integrated-qualification-ledger-closure/evidence/',
    '',
    'Read-only: imports nothing that can launch a process; writes only the two --out files.',
    'd89-01 is audit-only (slots:0, rows counted under auditOnly, no causality claimed) and',
    'the sc1-audit.md report carries the literal audit-only section stating that.',
  ].join('\n');
}

function parseArgs(args) {
  const value = { all: false, candidate: null, out: null, evidence: null, help: false };
  const error = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--all') value.all = true;
    else if (arg === '--candidate') {
      const v = args[++i];
      /* REVIEW-06 (D-06): a flag is never data — an undefined or
       * `--`-prefixed token is refused here (byte-exact startsWith('--')
       * on the raw argv token, no trimming or normalization), naming the
       * flag, mirroring proof-gate.mjs's `${arg} requires a value`.
       * A mis-consumed neighbour used to surface late as a confusing hex
       * refusal that hid the operator error (T-168-13). */
      if (v === undefined || v.startsWith('--')) return { value: null, error: `${arg} requires a value` };
      value.candidate = v;
    } else if (arg === '--out') {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) return { value: null, error: `${arg} requires a value` };
      value.out = v;
    } else if (arg === '--evidence') {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) return { value: null, error: `${arg} requires a value` };
      value.evidence = v;
    } else if (arg === '--help' || arg === '-h') value.help = true;
    else return { value: null, error: `unknown argument "${arg}"` };
  }
  return { value, error };
}

function runAudit({ candidateSha, outDir, evidenceRoot }) {
  const laneResults = [];
  for (const entry of Object.values(LANES)) {
    const rows = [];
    const sourceMissing = [];
    const srcCorrupt = [];
    for (const src of entry.sources) {
      const abs = resolveAgainstRoot(src.path, evidenceRoot);
      if (!fs.existsSync(abs)) {
        sourceMissing.push(src.path);
        continue;
      }
      const { rows: srcRows, corruptLine } = readJsonl(abs);
      if (corruptLine !== null) srcCorrupt.push(`${src.path} line ${corruptLine}`);
      for (const row of srcRows) {
        if (row.cohort == null && src.defaultCohort) row.cohort = src.defaultCohort;
        /* Q13 fix (a): the rows file's directory is the second raw-path
         * base — non-enumerable so it never leaks into serialized rows. */
        Object.defineProperty(row, '__srcDir', { value: path.dirname(abs), enumerable: false, configurable: true });
        rows.push(row);
      }
    }
    const result = auditLane(rows, { lane: entry.lane, candidateSha, evidenceRoot });
    if (srcCorrupt.length > 0) {
      /* WR-03: a corrupt source line is a lane refusal — the audit still
       * writes BOTH output files (the honest refusal must be inspectable),
       * marks the lane row not-ok, and the corrupt line is named. */
      result.laneRow.ok = false;
      result.laneRow.refusals = [...(result.laneRow.refusals ?? []), `corrupt JSONL line(s) in the lane sources: ${srcCorrupt.join(', ')}`];
    }
    if (sourceMissing.length > 0) {
      result.sourceMissing = sourceMissing;
      if (!entry.auditOnly) {
        result.laneRow.ok = false;
        result.laneRow.refusals = [...(result.laneRow.refusals ?? []), `source file(s) missing under the evidence root: ${sourceMissing.join(', ')}`];
      }
    }
    // Completeness bar — enforced at lane assembly, where all of the
    // lane's sources have been pooled (auditLane audits the rows it is
    // given; a single-source unit batch must still be able to pass).
    if (!entry.auditOnly && result.slotRows.length < entry.minSlots) {
      result.laneRow.ok = false;
      result.laneRow.refusals = [
        ...(result.laneRow.refusals ?? []),
        `lane audited ${result.slotRows.length} slots, fewer than the registry minimum ${entry.minSlots}`,
      ];
    }
    laneResults.push(result);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const jsonlLines = [];
  for (const result of laneResults) {
    for (const slotRow of result.slotRows) jsonlLines.push(JSON.stringify(slotRow));
    jsonlLines.push(JSON.stringify(result.laneRow));
  }
  fs.writeFileSync(path.join(outDir, AUDIT_JSONL), jsonlLines.join('\n') + '\n');
  fs.writeFileSync(path.join(outDir, AUDIT_MD), renderMd(laneResults, candidateSha, evidenceRoot));

  const allOk = laneResults.every(r => r.laneRow.ok) && laneResults.every(r => r.slotRows.every(s => s.verdict === 'pass'));
  return allOk ? 0 : 1;
}

/* Dispatch contract (167-05): the qualify.mjs router keeps the verb token
   in the argv it forwards, so a leading `audit-sc1` is dropped here; a
   direct call starts with a flag and keeps everything. */
export async function main(argv) {
  const args = argv[0] === 'audit-sc1' ? argv.slice(1) : argv.slice();
  const parsed = parseArgs(args);
  if (parsed.error || args.length === 0) {
    if (parsed.error) console.error(`audit-sc1: ${parsed.error}`);
    console.error(usageText());
    return 2;
  }
  if (parsed.value.help) {
    console.log(usageText());
    return 0;
  }
  const missing = [];
  if (!parsed.value.all) missing.push('--all');
  if (!parsed.value.candidate) missing.push('--candidate <sha>');
  if (!parsed.value.out) missing.push('--out <dir>');
  if (missing.length > 0) {
    console.error(`audit-sc1: missing required flag(s): ${missing.join(', ')}`);
    console.error(usageText());
    return 2;
  }
  if (!isCandidateSha(parsed.value.candidate)) {
    console.error(`audit-sc1: --candidate must be a 40-hex git SHA or a 64-hex SHA, got "${parsed.value.candidate}"`);
    console.error(usageText());
    return 2;
  }
  return runAudit({
    candidateSha: parsed.value.candidate,
    outDir: path.resolve(parsed.value.out),
    evidenceRoot: parsed.value.evidence ? path.resolve(parsed.value.evidence) : REPO_ROOT,
  });
}

/* Q7 Route A: the candidate slot accepts BOTH the seal's 40-hex git SHA
 * (seal-candidate.mjs records `git rev-parse HEAD`) and a 64-hex SHA-256. */
const isCandidateSha = v => typeof v === 'string' && /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(v);
const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2))
    .then(code => {
      process.exitCode = Number(code) || 0;
    })
    .catch(err => {
      console.error(`audit-sc1: unhandled failure — ${err && err.stack ? err.stack : err}`);
      process.exitCode = 1;
    });
}
