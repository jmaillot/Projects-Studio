#!/usr/bin/env node
/* =====================================================================
   WIKI SCREENSHOTS — the phase-136 capture orchestrator (D-08).

   One command owns its own throwaway instance: preflight, boot, health,
   login, identity, navigate, settle, shoot, write, shut down. It never
   touches a developer database, a running dev server or port 8080, and it
   is never part of `npm test` (a browser download and a full app boot do
   not belong in the unit-test path).

   The inventory lives in ./wiki-screenshots.manifest.mjs (pure data). This
   file owns every Playwright call.

   Hard-won constraints (136-RESEARCH):
   - `waitUntil: 'domcontentloaded'`, never `'load'` — index.html links
     Google Fonts and the `load` event never fires offline (Pitfall 2).
   - The font hosts are aborted at the context level BEFORE the first
     navigation: deterministic, offline-safe, and it fixes the hang (D-14).
   - Manifest routes use the project KEY (WEB); API fixture URLs use the
     project id (p1). Swapping them fails silently (Pitfall 12).
   - A single cold boot resolves the operator to `m_<uid8>`, not the seed's
     `m1`, so the seeded notifications (all `to: 'm1'`) are invisible. The
     instance is booted TWICE on the same DATA_DIR: boot 1 creates the
     workspace, seed and membership row; boot 2's backfillMemberships()
     matches the admin by email and rewrites the membership id to `m1`.
   ===================================================================== */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { SHOTS, VIEWPORT } from './wiki-screenshots.manifest.mjs';
import { mountOverlay, overlayShapes, removeOverlay, assertOverlayDrew, assertPng } from './wiki-screenshot-overlay.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const HOST = '127.0.0.1';
const PORT = Number(process.env.WIKI_SHOTS_PORT || 4319);
const BASE = `http://${HOST}:${PORT}`;
const OUT = process.env.WIKI_SHOTS_OUT || path.join(ROOT, 'docs', 'wiki', 'assets');

/* The operator IS the seeded owner (Pitfall 1 / A4): the corpus was written
   around this persona, every project roster references `m1`, and the Members
   page renders one clean row marked "(you)". A stranger would appear as a
   ninth member and make the screenshots look like an unseeded instance. */
const ADMIN_EMAIL = 'hello@projectsstudio.com';
const ADMIN_NAME = 'Tanjim Islam';
/* Per-run secrets, generated in-process: passed only through the child env,
   never logged, never written outside the temp dir (T-136-08). */
const ADMIN_PASSWORD = randomBytes(18).toString('base64url');
const MASTER_KEY = randomBytes(32).toString('hex');

const STARTED_AT = Date.now();
const READY_TIMEOUT_MS = 60_000;
const READY_INTERVAL_MS = 100;
const SHOT_TIMEOUT_MS = 20_000;

const runtime = { child: null, browser: null, dataDir: null, logs: [] };
let cleanupPromise = null;
let interrupted = false;

function die(message) {
  console.error(`wiki-screenshots: ${message}`);
  process.exit(1);
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

/* ---------------------------------------------------------------------------
   1. Preflight — every check fails closed and names the exact fix.
   ------------------------------------------------------------------------- */

/* A missing or stale build is a setup error, not a capture failure. The shape
   mirrors e2e/server.mjs:21-55, including the rule that mtime is never read
   and the stamp is the only evidence. Never rebuild from here: `prebuild`
   runs scripts/i18n-scan.mjs, which touches locale sources and dirties the
   tree. */
function assertFreshBuild() {
  const indexPath = path.join(ROOT, 'dist', 'index.html');
  const manifestPath = path.join(ROOT, 'dist', '.vite', 'manifest.json');
  const stampPath = path.join(ROOT, 'dist', '.vite', 'build-stamp.json');
  if (!fs.existsSync(indexPath) || !fs.existsSync(manifestPath)) die('dist/ stale — run `npm run build`.');
  const recompute = createHash('sha256').update(fs.readFileSync(manifestPath)).digest('hex');
  let stamp = null;
  try {
    stamp = JSON.parse(fs.readFileSync(stampPath, 'utf8'));
  } catch {
    /* a missing or corrupt stamp is stale evidence, not a crash */
  }
  if (!stamp || stamp.hash !== recompute) die('dist/ stale — run `npm run build`.');
}

/* Anything already listening on the port would receive the admin login POST
   (T-136-07). Probe by BINDING, not by asking: an HTTP probe with a 300 ms
   budget classifies a slow squatter as free, and the run then logs in to a
   server it did not start (WR-03). Binding is the only test that answers the
   question actually being asked. The window between close and spawn is now
   microseconds rather than a network round trip. */
async function assertPortFree() {
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', err => reject(new Error(`port ${PORT} already in use (${err.code}) — set WIKI_SHOTS_PORT`)));
    probe.listen({ host: HOST, port: PORT, exclusive: true }, () => probe.close(resolve));
  });
}

/* `SEED_DATA` makes the server read `seed.json` from the REPO ROOT, not
   src/data/seed.js. That file is gitignored and generated by `npm run
   seed:json`, so a fresh clone has none — and a cold instance without it
   boots an EMPTY workspace, which would screenshot twelve empty screens
   (T-136-09b). Never generate it from here: the command writes into the repo
   root. */
function assertSeedFile() {
  if (!fs.existsSync(path.join(ROOT, 'seed.json'))) die('seed.json missing — run `npm run seed:json`');
}

/* ---------------------------------------------------------------------------
   2. The throwaway instance.
   ------------------------------------------------------------------------- */

/* The child env is an ALLOWLIST, never `{ ...process.env }`. A spread made the
   "throwaway" instance inherit whatever the operator's shell exported — and
   `DB_URL` is the dangerous one: db-adapter.mjs gives it priority over
   DB_PATH, so an exported `postgres://` URL routes the capture at a REAL
   database, `createFixtures()` writes an API key and a webhook into it, and
   the committed PNGs show production data (CR-01). Every app-level variable
   (STATIC_DIR, OIDC_ENABLED, SUPER_ACCESS, WORKSPACE_CREATION, MAILER …) is
   excluded for the same reason: a capture must not depend on the caller's
   environment. Only what the process needs to run is passed through. */
const CHILD_ENV_PASSTHROUGH = ['PATH', 'HOME', 'TMPDIR'];

/* Feature gates a screen may declare. A manifest entry names a capability
   (`features: ['s3']`), never an env var: the manifest stays pure data, the
   values stay here, and a secret never lands in a file that `npm test` loads.
   Each shot group boots its own instance, so a default screen is never
   captured on a maximally-configured one. */
const FEATURE_ENV = Object.freeze({
  /* A backup task's S3 destination toggle only renders when S3.enabled, which
     is bucket + key id + secret present (server.js:419). No boot probe: the
     const is pure derivation, so a fictional endpoint never dials out. */
  s3: () => ({
    S3_ENDPOINT: 'https://s3.eu-west-1.amazonaws.com',
    S3_BUCKET: 'projects-studio-backups',
    S3_REGION: 'eu-west-1',
    S3_ACCESS_KEY_ID: 'AKIAEXAMPLEKEYID',
    S3_SECRET_KEY: 'example-secret-not-a-real-key',
    S3_PATH_STYLE: 'true',
  }),
  /* OIDC in pkce mode: enabled needs a tenant + client id and NO credential,
     so readConfig returns a config instead of throwing (oidc.js:191-220).
     Nothing dials out at boot — discovery is lazy, at first use. */
  oidc: () => ({
    OIDC_ENABLED: 'true',
    OIDC_TENANT_ID: '00000000-0000-0000-0000-000000000000',
    OIDC_CLIENT_ID: '11111111-1111-1111-1111-111111111111',
  }),
});

/* The merged env for a group of shots. Unknown feature names fail closed: a
   typo would otherwise boot a default instance and screenshot a screen that
   is not there. */
function envForShots(shots) {
  const env = {};
  for (const shot of shots) {
    for (const feature of shot.features ?? []) {
      const build = FEATURE_ENV[feature];
      if (!build) throw new Error(`${shot.slug}: unknown feature "${feature}" — known: ${Object.keys(FEATURE_ENV).join(', ')}`);
      Object.assign(env, build());
    }
  }
  return env;
}

/* One group per distinct feature signature, in first-seen order. Shots that
   need nothing share a single instance, which is the common case. */
function groupByFeatures(shots) {
  const groups = new Map();
  for (const shot of shots) {
    const key = [...(shot.features ?? [])].sort().join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(shot);
  }
  return [...groups.values()];
}

function spawnServer(dataDir, extraEnv = {}) {
  const logs = [];
  const push = chunk => {
    for (const line of String(chunk).split('\n')) {
      if (!line.trim()) continue;
      logs.push(line);
      if (logs.length > 200) logs.shift();
    }
  };
  /* A feature group adds its gate FIRST, so the isolation keys below always
     win — a feature can never redirect the throwaway instance at a real
     database or a real data directory. */
  const env = { ...extraEnv };
  for (const key of CHILD_ENV_PASSTHROUGH) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  Object.assign(env, {
    PORT: String(PORT),
    HOST,
    DATA_DIR: dataDir,
    /* DB_PATH wins over DATA_DIR in server.js; force it so an exported
       DB_PATH in the operator's shell cannot pull in a real database
       (T-136-09, e2e/server.mjs:62-63). */
    DB_PATH: path.join(dataDir, 'projects.db'),
    /* DB_URL takes priority over DB_PATH in db-adapter.mjs:974 — an exported
       postgres:// URL would route the "throwaway" instance at a real database
       and createFixtures() would write two permanent rows into it. Empty
       string is falsy at server.js:188, so the SQLite path wins (CR-01). */
    DB_URL: '',
    /* SEED_DATA is deliberately NOT set: the server treats anything but
       'false' as on, and the seed only fires on a cold database — which the
       fresh DATA_DIR guarantees. */
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
    ADMIN_NAME,
    MASTER_KEY,
    TZ: 'UTC',
  });
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', push);
  child.stderr.on('data', push);
  child.on('error', err => {
    logs.push(`spawn error: ${err.message}`);
  });
  return { child, logs };
}

async function waitForHealth(logs) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    /* A dead child must fail fast and must NEVER be answered by whatever else
       holds the port: without this check a crashed spawn is masked by a
       foreign server's /api/health 200 and login() posts the admin credentials
       to it (WR-03). */
    if (runtime.child && runtime.child.exitCode !== null) {
      throw new Error(`the instance exited with code ${runtime.child.exitCode} before answering /api/health`);
    }
    try {
      const res = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await delay(READY_INTERVAL_MS);
  }
  console.error('wiki-screenshots: the instance did not answer /api/health within 60 s. Last log lines:');
  for (const line of logs.slice(-20)) console.error(`  | ${line}`);
  throw new Error('instance did not become ready');
}

async function stopServer(child) {
  if (!child) return;
  if (child.exitCode !== null || child.signalCode !== null) return;
  /* Attach the listener before killing, and bound the wait: a promise that
     never settles would let the event loop drain and the process exit with
     the temp directory still on disk. The timer is deliberately NOT unref'd —
     it must keep the process alive until the child is gone. */
  await new Promise(resolve => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    child.once('exit', done);
    child.once('error', done);
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        /* already gone */
      }
      resolve();
    }, 5000);
    child.kill('SIGTERM');
  });
}

/* Boot 1 (bootstrap) creates the workspace, the demo seed and the admin's
   membership row — at this point the membership id is `m_<uid8>`, so the
   notifications addressed to `m1` are invisible. Boot 2 on the SAME dataDir
   runs backfillMemberships() with the workspace doc present, matches the
   admin by email and rewrites the membership id to `m1`. Both phases share
   this helper, the readiness poll and the cleanup path. */
async function bootPhase(dataDir, extraEnv) {
  const boot = spawnServer(dataDir, extraEnv);
  runtime.child = boot.child;
  runtime.logs = boot.logs;
  await waitForHealth(boot.logs);
  return boot;
}

async function stopPhase() {
  await stopServer(runtime.child);
  runtime.child = null;
}

/* ---------------------------------------------------------------------------
   3. Auth, identity and the seeded-state assertion.
   ------------------------------------------------------------------------- */

async function login() {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!res.ok) throw new Error(`login failed: ${res.status} ${await res.text()}`);
  /* getSetCookie() returns the array form — never split a set-cookie header
     on commas: `Expires=` contains one. Split the pair on the FIRST `=` only. */
  const cookie = res.headers.getSetCookie().find(entry => entry.startsWith('projects_session='));
  if (!cookie) throw new Error('login succeeded but no projects_session cookie was set');
  const eq = cookie.indexOf('=');
  const semi = cookie.indexOf(';');
  return cookie.slice(eq + 1, semi === -1 ? cookie.length : semi);
}

async function apiGet(pathname, session) {
  const res = await fetch(BASE + pathname, { headers: { cookie: `projects_session=${session}` } });
  if (!res.ok) throw new Error(`GET ${pathname} → ${res.status} ${await res.text()}`);
  return res.json();
}

async function identity(session) {
  const me = await apiGet('/api/auth/me', session);
  const ws = me?.user?.workspaces?.[0];
  if (!ws?.slug) throw new Error('the operator has no workspace — the bootstrap did not complete');
  return { slug: ws.slug, wsId: ws.id, memberId: ws.memberId };
}

/* Node-side POST: no `Origin` header is sent, so the server's same-origin
   check passes without a proxy. The body is read only to put it in the
   failure message — never returned, never logged on success (T-136-08). */
async function apiPost(pathname, session, body) {
  const res = await fetch(BASE + pathname, {
    method: 'POST',
    headers: { cookie: `projects_session=${session}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${pathname} → ${res.status} ${await res.text()}`);
  await res.arrayBuffer();
}

/* Fail closed BEFORE the browser opens. On a cold boot without seed.json the
   workspace is empty; on a single boot the visible-notification count is zero
   — the exact failure the two-phase boot exists to prevent, so it is
   asserted, not assumed. This is also what keeps the demo data fictional:
   every seeded member is @projectsstudio.com. */
async function assertSeededWorkspace(session, slug) {
  const payload = await apiGet(`/api/workspaces/${encodeURIComponent(slug)}`, session);
  const data = payload?.doc?.data ?? {};
  const projects = Array.isArray(data.projects) ? data.projects.length : 0;
  const members = Array.isArray(data.members) ? data.members.length : 0;
  const notifs = Array.isArray(data.notifs) ? data.notifs : [];
  const memberId = payload?.memberId ?? null;
  const visible = notifs.filter(n => n.to === memberId || (Array.isArray(n.to) && n.to.includes(memberId))).length;
  if (projects < 5 || members < 8) {
    throw new Error(`workspace "${slug}" is not seeded (projects ${projects}, members ${members}) — run \`npm run seed:json\``);
  }
  if (visible === 0) {
    throw new Error(`operator resolved to ${memberId} with 0 visible notifications — the bootstrap backfill did not run (expected m1)`);
  }
  return { projects, members, visible };
}

/* ---------------------------------------------------------------------------
   3b. Fixtures — only where the seed lacks state (D-10).
   ------------------------------------------------------------------------- */

/* Two screens need state the demo seed does not carry, and both are
   mandatory: two shots depend on them. The API-key response carries the
   plaintext key ONCE and the webhook response carries a signing secret —
   neither is read, logged or written anywhere (T-136-08). The API-keys screen
   lists only the prefix, which is exactly what the shot needs. */
async function createFixtures(session, { slug, wsId }) {
  await apiPost('/api/keys', session, { label: 'OpenCode — laptop', scope: 'write', days: 90, workspaceId: wsId });
  /* The project segment is the project ID `p1`, not the key `WEB`: the route
     regex accepts both, but the lookup is by id and `WEB` answers 404
     (Pitfall 6). `events` must be a non-empty subset of WEBHOOK_EVENTS. */
  await apiPost(`/api/workspaces/${encodeURIComponent(slug)}/projects/p1/webhooks`, session, {
    url: 'https://hooks.example.com/projects-studio',
    format: 'teams-adaptive',
    events: ['task.created', 'task.completed'],
  });
}

/* ---------------------------------------------------------------------------
   4. Capture.
   ------------------------------------------------------------------------- */

/* A selector that never appears is a failure, never a skip — and the message
   names the selector, so a drifted manifest entry is obvious at a glance. */
async function waitForSelector(page, selector, timeout) {
  try {
    await page.waitForSelector(selector, { timeout });
  } catch (err) {
    throw new Error(`selector "${selector}" did not appear within ${timeout / 1000} s`, { cause: err });
  }
}

/* Declarative steps run after the `goto` and before the shot-level `waitFor`.
   Wait on selectors, never on timers: `?tab=` in the URL is ignored by the
   app, so tabs must be clicked (Pitfall 11). */
async function runSteps(page, shot) {
  for (const step of shot.steps ?? []) {
    if (step.click) await page.locator(step.click).first().click();
    if (step.fill) await page.locator(step.fill).first().fill(step.value);
    if (step.waitFor) await waitForSelector(page, step.waitFor, 15_000);
  }
}

async function capture(page, shot, slug) {
  const route = shot.route.replace('{slug}', slug);
  /* Never `waitUntil: 'load'` — index.html links Google Fonts and the event
     does not fire offline (Pitfall 2). */
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: SHOT_TIMEOUT_MS });
  await runSteps(page, shot);
  await waitForSelector(page, shot.waitFor, SHOT_TIMEOUT_MS);
  /* `globalThis.document` rather than the bare identifier: scripts/** is linted
     as Node, and this callback runs in the page (the e2e specs get browser
     globals; scripts do not). */
  await page.evaluate(() => globalThis.document.fonts.ready.then(() => true));
  /* The app scrolls `.content`, never the window, so this holds on every
     route — and the fixed overlay depends on it (Pitfall 3). */
  const scrollY = await page.evaluate(() => globalThis.scrollY);
  if (scrollY !== 0) throw new Error(`window.scrollY is ${scrollY}, expected 0`);
  if (!shot.targets?.length) throw new Error('the manifest entry declares no annotation targets — an unannotated shot is not a capture');
  /* Measure EVERY target before mounting anything: `boundingBox()` scrolls the
     element into view, which would invalidate an overlay built earlier. A
     null box is a failure, never a skip (T-136-14). */
  const boxes = [];
  for (const target of shot.targets) {
    const box = await page.locator(target.selector).first().boundingBox();
    if (!box) throw new Error(`target ${target.selector} is not visible`);
    boxes.push({ x: box.x, y: box.y, width: box.width, height: box.height, n: target.n });
  }
  const shapes = overlayShapes(boxes, VIEWPORT);
  /* Clip to the PADDED rect, not the measured box. The box strokes are drawn
     entirely OUTSIDE the unpadded box, so an unpadded clip only ever overlaps
     one badge corner by 8 px — a guard whose sensitivity rests on a single
     corner disappears the moment badge placement changes (WR-04). With the
     padded rect the red line and its halo fill the clip's whole perimeter. */
  const rect0 = shapes.rects[0];
  const clipX = Math.max(0, rect0.x);
  const clipY = Math.max(0, rect0.y);
  const clip = {
    x: clipX,
    y: clipY,
    width: Math.min(VIEWPORT.width, rect0.x + rect0.w) - clipX,
    height: Math.min(VIEWPORT.height, rect0.y + rect0.h) - clipY,
  };
  const before = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  const clipBefore = await page.screenshot({ animations: 'disabled', caret: 'hide', clip });
  await mountOverlay(page, shapes);
  let png;
  let clipAfter;
  try {
    clipAfter = await page.screenshot({ animations: 'disabled', caret: 'hide', clip });
    png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  } finally {
    await removeOverlay(page);
  }
  assertOverlayDrew({ before, after: png, clipBefore, clipAfter });
  const { width, height } = assertPng(png, VIEWPORT);
  fs.writeFileSync(path.join(OUT, `${shot.slug}.png`), png);
  console.log(`${shot.slug}.png  ${width}×${height}  ${(png.length / 1024).toFixed(0)} KB`);
}

/* Every selected capture, exactly once, and nothing in the output directory
   that the manifest does not declare. `.gitkeep` is not a stray: the default
   OUT keeps it so a fresh clone still satisfies test/wiki-structure.test.mjs.
   A `--only` run checks the selection for completeness and the whole manifest
   for strays, so re-shooting one page into the committed directory is clean. */
function assertCompleteOutput(shots) {
  const expected = new Set(shots.map(shot => `${shot.slug}.png`));
  const declared = new Set(SHOTS.map(shot => `${shot.slug}.png`));
  const present = fs.readdirSync(OUT).filter(name => name.endsWith('.png'));
  const missing = [...expected].filter(name => !present.includes(name));
  const strays = present.filter(name => !declared.has(name));
  if (missing.length || strays.length) {
    throw new Error(`output does not match the manifest (missing: ${missing.join(', ') || 'none'}; strays: ${strays.join(', ') || 'none'})`);
  }
}

/* ---------------------------------------------------------------------------
   5. Cleanup — on success, on throw and on SIGINT.
   ------------------------------------------------------------------------- */

/* One cleanup for every exit path. The promise is memoised, not a boolean
   guard: the signal handler starts the work and the `finally` in the main
   path must AWAIT that same work — a boolean let the process exit while the
   temp data directory was still on disk (#136-03 SIGINT probe). */
async function cleanup() {
  if (!cleanupPromise) cleanupPromise = runCleanup();
  return cleanupPromise;
}

async function runCleanup() {
  if (runtime.browser) {
    /* Bounded: closing a browser mid-screenshot can hang, and a hung await
       with no handles left lets Node exit before the temp dir is removed.
       The race's losing timer is CLEARED — left live it keeps the event loop
       open and every successful run lingers five seconds (WR-02). */
    const browser = runtime.browser;
    let timer;
    try {
      await Promise.race([
        browser.close().catch(() => {}),
        new Promise(resolve => {
          timer = setTimeout(resolve, 5000);
        }),
      ]);
    } catch {
      /* nothing to close */
    } finally {
      clearTimeout(timer);
    }
    runtime.browser = null;
  }
  try {
    await stopPhase();
  } catch {
    /* the child is gone either way; the directory removal must still run */
  }
  if (runtime.dataDir) {
    try {
      fs.rmSync(runtime.dataDir, { recursive: true, force: true });
    } catch {
      /* best effort: the OS temp dir owns it if this fails */
    }
    runtime.dataDir = null;
  }
}

/* Last-resort backstop: whatever path ends the process normally (including a
   third-party process.exit), the temp data directory does not survive. */
process.on('exit', () => {
  if (!runtime.dataDir) return;
  try {
    fs.rmSync(runtime.dataDir, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
  runtime.dataDir = null;
});

for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
]) {
  process.once(signal, () => {
    /* An interrupted run is an expected abort: suppress the Playwright noise
       that closing the browser provokes in the in-flight shot. */
    interrupted = true;
    cleanup().finally(() => process.exit(code));
  });
}

/* ---------------------------------------------------------------------------
   6. Command line.
   ------------------------------------------------------------------------- */

const USAGE = 'usage: node scripts/wiki-screenshots.mjs [--only=<slug>]... [--list]';

/* `--only=<slug>` (repeatable) re-shoots a subset while iterating — 136-06
   depends on it. `--list` prints the inventory and exits without touching a
   server, a build or a browser. */
function parseArgs(argv) {
  const only = [];
  let list = false;
  for (const arg of argv) {
    if (arg === '--list') {
      list = true;
      continue;
    }
    if (arg.startsWith('--only=')) {
      const slug = arg.slice('--only='.length).trim();
      if (!slug) die(`--only needs a slug — ${USAGE}`);
      only.push(slug);
      continue;
    }
    die(`unknown argument "${arg}" — ${USAGE}`);
  }
  return { only, list };
}

function selectShots(only) {
  if (!only.length) return SHOTS;
  const known = new Set(SHOTS.map(shot => shot.slug));
  const unknown = only.filter(slug => !known.has(slug));
  if (unknown.length) die(`unknown slug(s): ${unknown.join(', ')} — valid slugs: ${[...known].join(', ')}`);
  const selected = new Set(only);
  return SHOTS.filter(shot => selected.has(shot.slug));
}

/* ---------------------------------------------------------------------------
   7. The run.
   ------------------------------------------------------------------------- */

/* The browser context every capture shares. `reducedMotion` keeps the app's
   own entrance animations out of the frame, and `serviceWorkers: 'block'`
   stops a stale worker from serving an older bundle. */
function contextOptions() {
  return {
    viewport: { width: VIEWPORT.width, height: VIEWPORT.height },
    deviceScaleFactor: VIEWPORT.deviceScaleFactor,
    colorScheme: 'light',
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  };
}

/* A fresh capture context, with the two normalisations every shot depends on.

   The font abort is registered BEFORE the first navigation (D-14).

   The notification override is the same class of harness normalisation as
   `colorScheme` and `reducedMotion`: headless Chromium hard-reports
   `Notification.permission === 'denied'` (measured on this machine, headed and
   headless, with and without `grantPermissions`), so Settings › Notifications ›
   Push painted a red "Browser blocked" badge on three rows — a fact about the
   capture browser, not about the deployment the picture documents. Reporting
   the browser default instead makes the PNG identical on every machine, which
   is also what a legend can honestly describe. The app's own enable path is
   untouched: it still calls `requestPermission` from the user gesture. */
async function newCaptureContext(browser) {
  const ctx = await browser.newContext(contextOptions());
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await ctx.addInitScript(() => {
    try {
      Object.defineProperty(globalThis.Notification, 'permission', { configurable: true, get: () => 'default' });
    } catch {
      /* a browser without the Notification interface needs no override */
    }
  });
  return ctx;
}

/* Boot one throwaway instance for a group of shots and return what the
   captures need. Every group gets its own data directory: a screen that only
   exists when a feature is configured must not leak that configuration into
   the screenshots of a default install. */
async function prepareInstance(extraEnv) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-shots-'));
  runtime.dataDir = dataDir;

  /* Phase A — bootstrap: creates the workspace, the demo seed and the
     membership row. */
  await bootPhase(dataDir, extraEnv);
  await stopPhase();
  /* Phase B — capture: backfillMemberships() rewrites the membership id to
     the seeded profile `m1`, so the seeded notifications become visible. */
  await bootPhase(dataDir, extraEnv);

  const session = await login();
  const { slug, wsId } = await identity(session);
  const seeded = await assertSeededWorkspace(session, slug);
  console.log(`instance ready — workspace ${slug}, ${seeded.projects} projects, ${seeded.members} members, ${seeded.visible} notifications`);
  await createFixtures(session, { slug, wsId });
  return { slug, session, seeded };
}

/* Drop the instance and its data directory. Called after every group, so at
   most one throwaway database exists at a time. */
async function releaseInstance() {
  try {
    await stopPhase();
  } catch {
    /* the child is gone either way; the directory removal must still run */
  }
  if (!runtime.dataDir) return;
  try {
    fs.rmSync(runtime.dataDir, { recursive: true, force: true });
  } catch {
    /* best effort: the OS temp dir owns it if this fails */
  }
  runtime.dataDir = null;
}

async function main(shots) {
  assertFreshBuild();
  await assertPortFree();
  assertSeedFile();
  fs.mkdirSync(OUT, { recursive: true });

  /* Playwright's own SIGINT handler calls process.exit(130) the moment ours
     returns, which abandons an async cleanup mid-flight and leaves the temp
     data directory behind. The handlers below own every exit path instead. */
  const browser = await chromium.launch({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
  runtime.browser = browser;

  for (const group of groupByFeatures(shots)) {
    const { slug, session } = await prepareInstance(envForShots(group));

    /* One authed context for the group, one page reused across its shots:
       removing/adding pages per shot costs ~1.4 s of re-hydration each
       (136-RESEARCH Pattern 2). The annotation overlay is removed after every
       shot, so a reused page carries no state forward. */
    const ctx = await newCaptureContext(browser);
    await ctx.addCookies([{ name: 'projects_session', value: session, domain: HOST, path: '/' }]);
    const page = await ctx.newPage();

    try {
      for (const shot of group) {
        try {
          if (!shot.anonymous) {
            await capture(page, shot, slug);
            continue;
          }
          /* A screen that only exists signed out (the sign-in card) gets its
             own cookie-less context. Reusing the authed page would redirect
             to the workspace and photograph the wrong screen. */
          const anon = await newCaptureContext(browser);
          try {
            await capture(await anon.newPage(), shot, slug);
          } finally {
            await anon.close();
          }
        } catch (err) {
          throw new Error(`${shot.slug}: ${err?.message ?? err}`, { cause: err });
        }
      }
    } finally {
      await ctx.close();
      await releaseInstance();
    }
  }

  assertCompleteOutput(shots);
  const elapsed = ((Date.now() - STARTED_AT) / 1000).toFixed(1);
  console.log(`captured ${shots.length}/${SHOTS.length} in ${elapsed}s → ${OUT}`);
  /* Re-runs are NOT byte-identical and must not be asserted as such: the seed
     builds relative timestamps at seed time and the header renders today's
     date (Pitfall 9). Compare filenames and dimensions, never bytes. */
  console.log("note: captures are not byte-stable across runs (seeded relative timestamps + today's date); compare filenames and dimensions.");
}

const { only, list } = parseArgs(process.argv.slice(2));

if (list) {
  for (const shot of SHOTS) console.log(`${shot.slug}  ${shot.route}`);
  process.exit(0);
}

try {
  await main(selectShots(only));
} catch (err) {
  if (!interrupted) {
    console.error(`wiki-screenshots: ${err?.message ?? err}`);
    if (runtime.logs.length) {
      console.error('  instance log (last 20 lines):');
      for (const line of runtime.logs.slice(-20)) console.error(`  | ${line}`);
    }
  }
  process.exitCode = 1;
} finally {
  await cleanup();
}
