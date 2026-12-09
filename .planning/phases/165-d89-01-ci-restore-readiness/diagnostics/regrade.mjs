#!/usr/bin/env node
/* regrade.mjs — 165-05 Task 1: mechanical re-grade of the six retained D89H
 * hunt bundles through the FIXED classifier (the 2026-12-08 journal_mode
 * falsification). READ-ONLY over evidence: writes ONLY under
 * evidence/regrade/. No ledger row of any kind is appended (appendLedger /
 * appendRow are never imported or called), nothing is spawned, no network,
 * no process.argv, no process.exit — failure signals by throwing so the run
 * exits non-zero without ever leaving a partial artefact set behind.
 *
 * Lint environment: a .planning module path matches neither eslint block, so it
 * receives NO ambient globals — every global is imported explicitly
 * (console from 'node:console', the driver's own escape at driver.mjs:32). */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import console from 'node:console';
import { classifyD89Capture } from './driver.mjs';

/* Byte-identical to BUNDLE_MARKER in driver.mjs. */
const MARKER = 'pollDb timeout \u2014 ';

const DIAG_DIR = path.dirname(fileURLToPath(import.meta.url));
const PHASE_DIR = path.resolve(DIAG_DIR, '..');
const REPO_ROOT = path.resolve(PHASE_DIR, '..', '..', '..');
const RAW_DIR = path.join(PHASE_DIR, 'evidence', 'raw');
const OUT_DIR = path.join(PHASE_DIR, 'evidence', 'regrade');

const SLOTS = ['D89H-01', 'D89H-02', 'D89H-03', 'D89H-04', 'D89H-05', 'D89H-06'];

function sha256File(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function extractPayload(tapPath, slot) {
  if (!fs.existsSync(tapPath)) {
    throw new Error(`regrade abort: raw TAP missing for slot ${slot} (${path.relative(REPO_ROOT, tapPath)})`);
  }
  const text = fs.readFileSync(tapPath, 'utf8');
  const line = text.split('\n').find(l => l.includes(MARKER));
  if (line === undefined) {
    throw new Error(`regrade abort: bundle marker absent for slot ${slot}`);
  }
  const payload = line.slice(line.indexOf(MARKER) + MARKER.length).trim();
  let bundle;
  try {
    bundle = JSON.parse(payload);
  } catch (err) {
    throw new Error(`regrade abort: payload does not parse for slot ${slot}: ${err.message}`, { cause: err });
  }
  return { payload, bundle };
}

/* Artefact field allowlist — never a row.id, a dbPath or a DATA_DIR listing. */
function artefact(slot, tapRel, tapSha, payloadSha, c, bundle, driverSha) {
  return {
    slot,
    venue: 'local',
    tapPath: tapRel,
    tapSha256: tapSha,
    payloadSha256: payloadSha,
    grade: c.grade,
    repairedSeamPass: c.repairedSeamPass,
    topology: c.topology,
    seamSite: c.seamSite,
    legs: c.legs,
    ticks: bundle.ticks,
    deadlineMs: bundle.deadlineMs,
    errors: bundle.errors,
    classifierDriverSha256: driverSha,
    generatedAtUtc: new Date().toISOString(),
  };
}

function main() {
  /* Compute ALL artefacts in memory before writing anything: any abort above
   * leaves the previous (or empty) artefact set intact — never a partial set. */
  const driverSha = sha256File(path.join(DIAG_DIR, 'driver.mjs'));
  const artefacts = SLOTS.map(slot => {
    const tapAbs = path.join(RAW_DIR, slot, 'stdout.tap');
    const { payload, bundle } = extractPayload(tapAbs, slot);
    const c = classifyD89Capture({ bundle, provenance: 'natural' });
    const tapSha = sha256File(tapAbs);
    const payloadSha = createHash('sha256').update(payload).digest('hex');
    const tapRel = path.relative(REPO_ROOT, tapAbs);
    return { artefact: artefact(slot, tapRel, tapSha, payloadSha, c, bundle, driverSha) };
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const { artefact: a } of artefacts) {
    fs.writeFileSync(
      path.join(OUT_DIR, `REG-${a.slot}.json`),
      `${JSON.stringify(a, null, 2)}\n`,
    );
    console.log(`REGRADE ${a.slot} grade=${a.grade} repairedSeamPass=${a.repairedSeamPass} venue=${a.venue}`);
  }
  fs.writeFileSync(
    path.join(OUT_DIR, 'summary.jsonl'),
    `${artefacts.map(({ artefact: a }) => JSON.stringify(a)).join('\n')}\n`,
  );
  console.log(`REGRADE_OK slots=${artefacts.length}`);
}

main();
