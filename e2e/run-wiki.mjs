#!/usr/bin/env node
/* =====================================================================
   WIKI E2E RUNNER (146-01, D-02/D-03/D-05) — stage, run, clean up.

   The wiki fence must prove the wiki against a REAL server whose corpus
   can be extended (the unpaired-twin fixture) without ever touching the
   checkout. This runner therefore:

   1. Stages a unique `wiki-e2e-` source root under the OS temp root by
      copying the CURRENT WORKTREE BYTES of a tracked, allowlisted server
      input set (root server modules, package metadata, src, export,
      integrations, public, wiki docs, unchanged e2e/server.mjs wrapper).
      Built `dist/` and installed `node_modules/` are symlinked, never
      copied. `.env`, local data and git metadata are excluded by
      construction: the manifest comes from `git ls-files` (tracked files
      only) filtered to the allowlist.
   2. Executes the installed Playwright CLI directly with Node (no shell)
      against e2e/wiki.playwright.config.mjs, passing a CURATED child
      environment so ambient DB_URL, OIDC credentials, SMTP, proxy and
      deployment config cannot turn a loopback test into an external
      connection (T-146-02). Only system variables Node and headless
      Chromium need survive. TMPDIR is redirected under the invocation-
      owned root so the wrapper's throwaway SQLite data lands inside it.
   3. Cleans up idempotently on completion, spawn failure and
      SIGINT/SIGTERM: forwards a graceful interrupt Playwright understands,
      awaits its exit/webServer teardown BEFORE removing owned temp paths,
      bounds the shutdown, and propagates a nonzero interrupt/failure
      status. Never sweeps shared directories or signals unrelated
      processes.

   Modes (D-05): default = CI gate (`--repeat-each=10 --retries=0
   --workers=1`). `--smoke` = one repeat for local verification. `--list`
   = collection listing. Arbitrary extra flags are REJECTED so the CI
   verdict can never be weakened from the command line.
   ===================================================================== */
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHECKOUT = path.resolve(import.meta.dirname, '..');
const CLI = path.join(CHECKOUT, 'node_modules', '@playwright', 'test', 'cli.js');
const CONFIG = 'e2e/wiki.playwright.config.mjs';

/* Root-level tooling configs are NOT server inputs. */
const ROOT_EXCLUDES = new Set(['eslint.config.js', 'vite.config.js']);

/* Directory/file allowlist copied into the staged root (tracked files only).
   Everything else — docs prose, tests, e2e specs, planning, dotfiles —
   never reaches the stage. */
const ALLOWLIST = ['package.json', 'src', 'export', 'integrations', 'public', 'docs/wiki', 'e2e/server.mjs', 'e2e/helpers/seed-operator.mjs'];

/* D-09: the unpaired-twin fixture. Written EXCLUSIVELY into the staged
   writable English corpus (never the checkout); a collision with either
   locale is refused — the fixture must stay one-sided for the disabled
   switcher to mean "translation missing". */
const FIXTURE_SLUG = 'phase-146-unpaired';
const FIXTURE_MD = `---
title: Unpaired fixture
section: user-guide
order: 99
lang: en
slug: ${FIXTURE_SLUG}
---

# Unpaired fixture

A deliberately English-only document: its French twin does not exist, so the
language switcher on this page must render disabled — never a silent redirect.
This file lives only in the wiki fence's disposable staged corpus.
`;

function writeFixture() {
  for (const lang of ['en', 'fr']) {
    const p = path.join(stageRoot, 'docs', 'wiki', lang, `${FIXTURE_SLUG}.md`);
    if (fs.existsSync(p)) fail(`fixture collision: ${p} already exists in the staged corpus.`);
  }
  fs.writeFileSync(path.join(stageRoot, 'docs', 'wiki', 'en', `${FIXTURE_SLUG}.md`), FIXTURE_MD);
}

function fail(msg) {
  console.error(`wiki e2e: ${msg}`);
  process.exit(2);
}

/* --- mode parsing --------------------------------------------------- */
const argv = process.argv.slice(2);
const KNOWN = new Set(['--smoke', '--list']);
for (const a of argv) {
  if (!KNOWN.has(a)) {
    fail(
      `unknown flag "${a}". Supported modes: (default) 10× stability gate, ` +
        `--smoke (one repeat), --list (collection listing). The gate's flags ` +
        `are fixed and cannot be overridden.`,
    );
  }
}
if (argv.includes('--smoke') && argv.includes('--list')) fail('--smoke and --list are mutually exclusive.');
const MODE = argv.includes('--list') ? 'list' : argv.includes('--smoke') ? 'smoke' : 'gate';
const PLAYWRIGHT_ARGS = {
  gate: ['--repeat-each=10', '--retries=0', '--workers=1'],
  smoke: ['--repeat-each=1', '--retries=0', '--workers=1'],
  list: ['--list'],
}[MODE];

/* --- tracked-input manifest (NUL-delimited, allowlist-filtered) ----- */
function listInputs() {
  return new Promise((resolve, reject) => {
    execFile('git', ['ls-files', '-z'], { cwd: CHECKOUT, maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => {
      if (err) {
        reject(new Error(`git ls-files failed (is this checkout a git workspace?): ${err.message}`));
        return;
      }
      const files = [];
      const dirs = [];
      for (const entry of stdout.split('\0')) {
        if (!entry) continue;
        if (ALLOWLIST.includes(entry)) {
          files.push(entry);
          continue;
        }
        for (const dir of ALLOWLIST) {
          if (entry.startsWith(dir + '/')) {
            files.push(entry);
            break;
          }
        }
        /* Root-level server modules: *.js / *.mjs at the checkout root. */
        if (!entry.includes('/') && /\.(js|mjs)$/.test(entry) && !ROOT_EXCLUDES.has(entry)) files.push(entry);
      }
      resolve({ files, dirs });
    });
  });
}

/* --- staging --------------------------------------------------------- */
function stageInputs(files) {
  for (const rel of files) {
    const src = path.join(CHECKOUT, rel);
    const dest = path.join(stageRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    fs.chmodSync(dest, fs.statSync(src).mode);
  }
  /* Only built assets and installed dependencies are LINKED — the mutable
     corpus is copied (writable, for the fixture), dist/node_modules are
     shared read-only by convention. Symlinks are removed by rmSync without
     following, so cleanup cannot touch the checkout. */
  fs.symlinkSync(path.join(CHECKOUT, 'dist'), path.join(stageRoot, 'dist'), 'dir');
  fs.symlinkSync(path.join(CHECKOUT, 'node_modules'), path.join(stageRoot, 'node_modules'), 'dir');
}

/* --- lifecycle -------------------------------------------------------- */
const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-e2e-'));
const tmpRoot = path.join(stageRoot, 'tmp');
fs.mkdirSync(tmpRoot, { recursive: true });

let child = null;
let interrupted = null;
let cleaning = false;

function cleanup() {
  if (cleaning) return;
  cleaning = true;
  try {
    fs.rmSync(stageRoot, { recursive: true, force: true });
  } catch {
    /* best-effort: a leftover owned tree is reported via exit status below */
  }
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (interrupted) return;
    interrupted = sig;
    /* Forward the graceful interrupt Playwright UNDERSTANDS. Playwright
       1.65 installs a handler for SIGINT only — a forwarded SIGTERM would
       kill it outright and orphan the webServer wrapper (its listener and
       its throwaway data dir would outlive this runner). Either received
       signal is therefore translated into SIGINT; the runner itself still
       propagates the RECEIVED signal's nonzero status below. */
    if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGINT');
  });
}

try {
  const { files } = await listInputs();
  /* In-try checks THROW so the catch path runs the idempotent cleanup —
     fail() would exit without removing the owned staging root. */
  if (
    !files.includes('server.js') ||
    !files.includes('e2e/server.mjs') ||
    !files.includes('src/core/wiki-site.js') ||
    !files.includes('docs/wiki/en/tasks.md')
  ) {
    throw new Error('staging manifest is incomplete — the allowlist did not capture the server inputs.');
  }
  if (!fs.existsSync(path.join(CHECKOUT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html is missing — run `npm run build` before `npm run e2e:wiki`.');
  }
  if (!fs.existsSync(CLI)) {
    throw new Error('installed Playwright CLI not found — run `npm ci` first.');
  }
  stageInputs(files);
  writeFixture();
} catch (err) {
  cleanup();
  fail(err.message);
}

/* Curated child environment (T-146-02): ambient DB_URL, OIDC_*, SMTP_*, proxy
   and deployment vars are DROPPED by construction — only what Node and
   headless Chromium need passes through. */
const childEnv = {};
for (const key of [
  'PATH',
  'HOME',
  'LANG',
  'CI',
  'NODE_ENV',
  'PLAYWRIGHT_BROWSERS_PATH',
  'XDG_CONFIG_HOME',
  'XDG_CACHE_HOME',
  'TERM',
  'FORCE_COLOR',
  'WIKI_E2E_PORT',
]) {
  if (process.env[key] !== undefined) childEnv[key] = process.env[key];
}
childEnv.TMPDIR = tmpRoot;
childEnv.WIKI_E2E_ROOT = stageRoot;

console.log(`wiki e2e: mode=${MODE} ${PLAYWRIGHT_ARGS.join(' ')} (staged root: ${stageRoot})`);

child = spawn(process.execPath, [CLI, 'test', '--config', CONFIG, ...PLAYWRIGHT_ARGS], {
  cwd: CHECKOUT,
  env: childEnv,
  stdio: 'inherit',
});

/* Bounded shutdown: an interrupt must not wedge the runner forever. */
const SHUTDOWN_BUDGET_MS = 30_000;
const exited = new Promise(resolve => {
  child.once('close', (code, signal) => resolve({ code, signal }));
});
const errored = new Promise(resolve => {
  child.once('error', err => resolve({ error: err }));
});

let verdict = await Promise.race([exited, errored]);
if (verdict.error) {
  cleanup();
  fail(`could not launch Playwright: ${verdict.error.message}`);
}
if (interrupted && verdict.code === null && verdict.signal === null) {
  /* Defensive: close always reports one of the two — treat a null/null as an interrupt. */
  verdict = { code: null, signal: interrupted };
}
if ((interrupted || verdict.signal) && verdict.code === null) {
  /* Give Playwright its bounded grace, then stop a wedged child. */
  const deadline = Date.now() + SHUTDOWN_BUDGET_MS;
  while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 100));
  }
  if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  await exited;
}

cleanup();

const SIGNAL_STATUS = { SIGINT: 130, SIGTERM: 143 };
/* An interrupted run is NEVER a pass: exit with the RECEIVED signal's status. */
if (interrupted) process.exit(SIGNAL_STATUS[interrupted] ?? 128 + 15);
if (verdict.signal) process.exit(SIGNAL_STATUS[verdict.signal] ?? 128 + 15);
process.exit(verdict.code ?? 1);
