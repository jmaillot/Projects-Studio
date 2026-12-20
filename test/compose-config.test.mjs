/* DEPLOY-01: docker-compose.yml forwards MASTER_KEY_PREVIOUS to the container in
   the optional `${MASTER_KEY_PREVIOUS:-}` form (D-07) — never `:?`, so fresh
   installs without the variable keep booting (T-35-03).

   Two layers per D-09:
   1. Parse (no docker needed): the MASTER_KEY_PREVIOUS line sits directly after
      the MASTER_KEY line and uses the `:-` optional form only.
   2. Config (docker required): `docker compose config` exits 0 with the variable
      unset (fresh-install boot) and set (the rendered environment carries the
      value — interpolation proven end-to-end, T-35-05). The three `:?` required
      vars (ADMIN_EMAIL, ADMIN_PASSWORD, MASTER_KEY) are set in BOTH runs —
      `compose config` exits 1 without them — only MASTER_KEY_PREVIOUS varies.
   If the docker binary is absent, only the config cases skip, with an explicit
   named reason — never a silent pass (D-09). */

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const COMPOSE = fileURLToPath(new URL('../docker-compose.yml', import.meta.url));

test('compose forwards MASTER_KEY_PREVIOUS via optional :- form, directly after MASTER_KEY', () => {
  const lines = readFileSync(COMPOSE, 'utf8').split('\n');
  const masterIdx = lines.findIndex(l => l.trim().startsWith('MASTER_KEY:'));
  assert.ok(masterIdx !== -1, 'MASTER_KEY line exists in docker-compose.yml');
  const prevIdx = lines.findIndex(l => l.trim().startsWith('MASTER_KEY_PREVIOUS:'));
  assert.ok(prevIdx !== -1, 'MASTER_KEY_PREVIOUS line exists in docker-compose.yml');
  assert.equal(prevIdx, masterIdx + 1, 'MASTER_KEY_PREVIOUS is the line immediately after MASTER_KEY (D-07)');
  const line = lines[prevIdx];
  assert.ok(line.includes('${MASTER_KEY_PREVIOUS:-'), 'uses the optional ${MASTER_KEY_PREVIOUS:-} form (fresh installs keep booting)');
  assert.ok(!line.includes(':?'), 'never uses the required :? form (T-35-03)');
});

// The three required `:?` vars are ALWAYS provided in both config runs (Pitfall 2:
// `docker compose config` exits 1 without them). Only MASTER_KEY_PREVIOUS varies.
const BASE_ENV = {
  ...process.env,
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'x'.repeat(12),
  MASTER_KEY: 'k'.repeat(64),
};

test('docker compose config exits 0 with MASTER_KEY_PREVIOUS unset (fresh install boots)', async t => {
  const env = { ...BASE_ENV };
  delete env.MASTER_KEY_PREVIOUS;
  try {
    await execFileAsync('docker', ['compose', 'config', '--quiet'], { env, cwd: fileURLToPath(new URL('../', import.meta.url)) });
  } catch (err) {
    if (err.code === 'ENOENT') {
      t.skip('docker compose unavailable');
      return;
    }
    throw err;
  }
});

test('docker compose config exits 0 with MASTER_KEY_PREVIOUS set and forwards the value', async t => {
  const env = { ...BASE_ENV, MASTER_KEY_PREVIOUS: 'old-key-sentinel-value' };
  let stdout;
  try {
    ({ stdout } = await execFileAsync('docker', ['compose', 'config'], { env, cwd: fileURLToPath(new URL('../', import.meta.url)) }));
  } catch (err) {
    if (err.code === 'ENOENT') {
      t.skip('docker compose unavailable');
      return;
    }
    throw err;
  }
  assert.ok(stdout.includes('MASTER_KEY_PREVIOUS: old-key-sentinel-value'), 'rendered config carries the forwarded value in the service environment (T-35-05)');
});

/* Phase 192 (NV2): the bundled compose file must NOT enable forwarded-header
   trust by default — any co-attached workload on the shared external traefik
   network can dial projects-studio:8080 directly, so the interpolation default
   is an explicit opt-in through .env (the code default is already false). */
test('compose defaults TRUST_PROXY to false (explicit opt-in, NV2)', () => {
  const lines = readFileSync(COMPOSE, 'utf8').split('\n');
  const line = lines.find(l => l.trim().startsWith('TRUST_PROXY:'));
  assert.ok(line, 'TRUST_PROXY line exists in docker-compose.yml');
  assert.ok(line.includes('${TRUST_PROXY:-false}'), 'compose default is false — the shared traefik network must not enable forwarded-header trust by default');
  assert.ok(!line.includes(':-true'), 'never defaults to true');
  assert.ok(!line.includes(':?'), 'never uses the required :? form (a fresh install without the variable must still compose)');
  assert.ok(!/\$\{TRUST_PROXY\}/.test(line), 'never interpolates TRUST_PROXY without a default (an empty value would render as empty, not false)');
  assert.ok(
    !lines.some(l => l.trim().startsWith('TRUST_PROXY_HOPS:')),
    'no TRUST_PROXY_HOPS entry shadows the .env passthrough (env_file carries it; the code default is 1)',
  );
});

test('compose forwards TRUST_PROXY_IPS with an empty (loopback-only) default (NV2)', () => {
  const lines = readFileSync(COMPOSE, 'utf8').split('\n');
  const line = lines.find(l => l.trim().startsWith('TRUST_PROXY_IPS:'));
  assert.ok(line, 'TRUST_PROXY_IPS line exists in docker-compose.yml');
  assert.ok(line.includes('${TRUST_PROXY_IPS:-}'), 'compose forwards TRUST_PROXY_IPS with an empty default (loopback only)');
});

test('docker compose config renders TRUST_PROXY as "false" with the variable unset (NV2)', async t => {
  const env = { ...BASE_ENV };
  delete env.TRUST_PROXY;
  let stdout;
  try {
    ({ stdout } = await execFileAsync('docker', ['compose', 'config'], { env, cwd: fileURLToPath(new URL('../', import.meta.url)) }));
  } catch (err) {
    if (err.code === 'ENOENT') {
      t.skip('docker compose unavailable');
      return;
    }
    throw err;
  }
  assert.ok(stdout.includes('TRUST_PROXY: "false"'), 'the rendered service environment carries the explicit-opt-in default');
});

/* Phase 166 → 167 (MN-01, D-07/D-10): the compose app image MUST carry an
   explicit `:tag` or an `@sha256:` digest — a tagless image line and the
   stale `:3.18` pin (which CI's v-strip makes a tag that never publishes)
   are both refused. The guard lives in `assertImageLine` so the
   discrimination itself is unit-proven in both directions below: a guard
   that cannot fail is not a guard. */
function assertImageLine(line) {
  const trimmed = line.trim();
  assert.match(
    trimmed,
    /^image: ghcr\.io\/jmaillot\/projects-studio(:[A-Za-z0-9._-]+|@sha256:[0-9a-f]{64})$/,
    'image carries an explicit :tag or @sha256: digest — a tagless image line resolves to whatever the registry last pushed',
  );
  assert.ok(
    !/^image: ghcr\.io\/jmaillot\/projects-studio:3\.18$/.test(trimmed),
    'the stale :3.18 pin is gone (D-07: two-component tags like v3.24 publish only :latest — :3.18 never updates)',
  );
}

test('compose app image carries an explicit tag or digest, never the stale :3.18 pin', () => {
  const text = readFileSync(COMPOSE, 'utf8');
  const line = text.split('\n').find(l => l.trim().startsWith('image: ghcr.io/jmaillot/projects-studio'));
  assert.ok(line, 'the app service image references ghcr.io/jmaillot/projects-studio');
  assertImageLine(line);
});

test('the tag-or-digest guard discriminates: it throws on the stale :3.18 pin and on a tagless image, accepts :latest and an @sha256 digest (MN-01)', () => {
  assert.doesNotThrow(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio:latest'));
  assert.doesNotThrow(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'));
  assert.throws(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio:3.18'), /explicit :tag or @sha256: digest|stale :3\.18 pin/);
  assert.throws(() => assertImageLine('image: ghcr.io/jmaillot/projects-studio'), /explicit :tag or @sha256: digest/);
});
