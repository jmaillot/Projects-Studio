#!/usr/bin/env node
/* qualify.mjs — Phase 167 Integrated Qualification & Ledger Closure.
 *
 * The single qualification entry point (167-05): a FIXED verb map that every
 * later wave runs THROUGH. `npm run qualify -- <verb> [args…]` dispatches to
 * the module mapped for <verb>; any other argv prints the usage list to
 * stderr and exits 2 — there is no default verb and no fall-through.
 *
 * Dispatch contract (pinned here, 167-06/07/08/09 build the target modules,
 * 167-13/14/15 call them through this entry):
 *   - The verb is taken from argv[0]; the mapped module is `await import()`ed
 *     LAZILY (only when invoked), so declaring a verb never imports a module
 *     a sibling Wave-1 plan has not written yet, and 167-10 can assert every
 *     declared verb resolves before it seals.
 *   - The module's exported `main(argv)` receives the argv VERBATIM — the
 *     verb token is KEPT in the argv the target receives. Every target
 *     module therefore drops a leading positional that equals the verb it is
 *     registered under (so `verify-ledger --file f --out o` reaches a plain
 *     flag parser), with ONE exception: proof-gate.mjs uses a leading `proof`
 *     token to select its aggregate mode instead of dropping it.
 *   - Direct CLI use of a target module keeps working because each module's
 *     own `invokedDirectly` guard calls the same `main(argv)` with the same
 *     shape — a direct call starts with a flag, so there is no verb token.
 *   - qualify.mjs is itself a target of the contract it declares: its own
 *     `invokedDirectly` guard calls `main(process.argv.slice(2))`, whose
 *     leading token IS the verb.
 *
 * Import-safe: importing this module never executes a verb (the
 * `invokedDirectly` guard below). Exports `VERBS` (frozen), `dispatch` and
 * `main` so the router is testable without importing a sibling module a
 * parallel Wave-2 plan may not have written yet.
 *
 * Zero installs: node: built-ins only (T-167-SC). No dependency edits, no
 * lockfile churn.
 * ===================================================================== */
import path from 'node:path';
import process from 'node:process';
import console from 'node:console';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

/* Fixed verb map — frozen. Module specifiers are relative to this file and
 * resolved lazily inside dispatch(); declaring a verb NEVER imports its
 * module. Later plans may not edit this file (two plans must never write
 * one file), so `lane`, `contrast` and `audit-sc1` are declared here even
 * though their modules arrive in 167-07/08/09. */
export const VERBS = Object.freeze({
  'seal-candidate': './qualify/seal-candidate.mjs',
  proof: './qualify/proof-gate.mjs',
  gate: './qualify/gate.mjs',
  'verify-ledger': './qualify/verify-ledger.mjs',
  lane: './qualify/lane-runner.mjs',
  contrast: './qualify/pg-contrast.mjs',
  'audit-sc1': './qualify/audit-sc1.mjs',
});

export function usageText() {
  const lines = ['usage: npm run qualify -- <verb> [args...]', '', 'verbs:'];
  for (const [verb, spec] of Object.entries(VERBS)) {
    lines.push(`  ${verb.padEnd(16)} ${spec}`);
  }
  lines.push(
    '',
    'Any other verb is refused with exit 2. The verb token is kept in the',
    'argv each target module receives; each module drops (or, for proof,',
    'selects on) its own leading token.',
  );
  return lines.join('\n');
}

function resolveModuleUrl(spec) {
  if (spec.startsWith('.')) {
    return pathToFileURL(path.resolve(MODULE_DIR, spec)).href;
  }
  return spec;
}

/* dispatch(argv, map) — the testable router. Reads the verb from argv[0],
 * lazily imports the mapped module and hands it the argv VERBATIM (the verb
 * token is KEPT). Unknown or missing verb: usage list to stderr, exit 2.
 * A mapped module that cannot be loaded (declared but not yet written) is
 * refused honestly with exit 1 — never silently swallowed. */
export async function dispatch(argv, map = VERBS) {
  const verb = argv[0];
  if (!verb || !Object.hasOwn(map, verb)) {
    console.error(`qualify: unknown verb ${verb === undefined ? '<none>' : JSON.stringify(verb)}`);
    console.error(usageText());
    return 2;
  }
  let mod;
  try {
    mod = await import(resolveModuleUrl(map[verb]));
  } catch (err) {
    console.error(`qualify: cannot load module for verb ${JSON.stringify(verb)} (${map[verb]}): ${err && err.message ? err.message : err}`);
    return 1;
  }
  if (typeof mod.main !== 'function') {
    console.error(`qualify: module for verb ${JSON.stringify(verb)} (${map[verb]}) does not export main(argv)`);
    return 1;
  }
  return mod.main(argv);
}

/* main(argv) — the entry this module's own invokedDirectly guard calls.
 * Accepts the same optional map as dispatch so the entry is testable without
 * importing sibling modules. */
export function main(argv, map = VERBS) {
  return dispatch(argv, map);
}

const invokedDirectly = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invokedDirectly) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = Number(code) || 0;
  });
}
