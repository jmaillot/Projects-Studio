/* =====================================================================
   test: dependencies — the runtime-dependency contract (D-12, as
   amended by Phase 45 D-02).

   The runtime is one bare Node process: package.json historically
   carried no "dependencies" key, and the Dockerfile's runtime stage
   stays bare node + su-exec. Phase 45 (2026-11-07, D-02) amends the
   dependency pin: `pg` is the first runtime dependency — required and
   pinned (plain dependencies, never optionalDependencies: a silently
   skipped install would defeat D-04 fail-closed boot) but loaded via
   dynamic import ONLY when DB_URL is a postgres:// URL. Without
   DB_URL the instance remains 100% Node built-ins. A new runtime
   dependency or a heavier runtime image must still fail npm test
   before it ships.

   Phase 54 (2026-11-10, T-54-SC): @office-kit/xlsx joins the runtime
   dependencies as an EXACT pin (0.26.1, no caret) after the blocking
   human package-legitimacy checkpoint — server-only workbook writer,
   imported only from the repository-root export/ directory, never from
   src/. The runtime image ships export/ beside src/.

   Post-milestone-v2.7 maintenance (2026-11-19, owner-approved): the
   @office-kit/xlsx pin advances 0.26.1 → 0.27.0 (same publisher, minor
   release, legitimacy inherited from T-54-SC with the owner's explicit
   sign-off on the bump).

   Phase 59 (2026-11-13, D-12 amended ×2): web-push joins the runtime
   dependencies as an EXACT pin (4.0.0, no caret) — the second runtime
   dependency — for RFC 8292 VAPID signing and RFC 8291 payload
   encryption of browser push. Legitimacy verified pre-lock on record
   (STATE.md D-12 amendment, 2026-11-12): canonical web-push-libs repo,
   13.7M weekly downloads, no postinstall scripts. Imported only from
   server.js VAPID custody and the push fan-out; never from src/.
   ===================================================================== */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import pkg from '../package.json' with { type: 'json' };

const REPO_ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');

test('package.json runtime dependencies are exactly { @office-kit/xlsx, pg, web-push } (D-12 as amended by Phase 45 D-02 + Phase 54 + Phase 59)', () => {
  assert.ok(
    pkg.dependencies,
    'package.json lost the "dependencies" key — pg must be a REQUIRED runtime dependency (Phase 45 D-02): optionalDependencies would let a broken install silently vanish, defeating D-04 fail-closed boot',
  );
  assert.deepEqual(
    Object.keys(pkg.dependencies).sort(),
    ['@office-kit/xlsx', 'pg', 'web-push'],
    `package.json runtime dependencies must be exactly { @office-kit/xlsx, pg, web-push } (Phase 45 D-02, Phase 54 T-54-SC, Phase 59 D-12 ×2) — found: ${Object.keys(pkg.dependencies).join(' | ')}`,
  );
  assert.match(pkg.dependencies.pg, /^\^8\./, 'pg must stay on the 8.x line (D-01 pin)');
  assert.equal(
    pkg.dependencies['@office-kit/xlsx'],
    '0.27.0',
    '@office-kit/xlsx must be pinned EXACTLY at 0.27.0 (Phase 54 T-54-SC, re-approved 2026-11-19): no caret range — the approved version was human-verified; a floating range would silently pull an unvetted release',
  );
  assert.equal(
    pkg.dependencies['web-push'],
    '4.0.0',
    'web-push must be pinned EXACTLY at 4.0.0 (Phase 59 D-12 amendment): no caret range — the approved version was owner-verified pre-lock; a floating range would silently pull an unvetted release',
  );
});

test('the Dockerfile runtime stage stays bare node + su-exec with exactly the pinned app COPY targets (D-12)', () => {
  const dockerfile = fs.readFileSync(path.join(REPO_ROOT, 'Dockerfile'), 'utf8');

  // Scope every assertion to the runtime stage, never the build stage
  // (the build stage legitimately runs npm ci).
  const start = dockerfile.search(/^FROM\s+.*\s+AS\s+runtime\s*$/m);
  assert.ok(start !== -1, 'the Dockerfile lost its runtime stage');
  const runtime = dockerfile.slice(start);

  assert.ok(/^FROM\s+node:24-alpine\s+AS\s+runtime\s*$/m.test(runtime), 'the runtime stage must be bare node:24-alpine (D-12)');

  const apkInvocations = [...runtime.matchAll(/apk\s+add[^\n]*/g)].map(m => m[0].replace(/\s*\\$/, '').trim());
  assert.deepEqual(
    apkInvocations,
    ['apk add --no-cache su-exec'],
    `the runtime stage must install nothing but su-exec — found: ${apkInvocations.join(' | ')} (D-12)`,
  );

  const copyTargets = [...runtime.matchAll(/^COPY(?:\s+--from=\S+)?\s+(.+)$/gm)]
    .map(m => m[1].trim().split(/\s+/).pop().replace(/^\.\//, ''))
    // the entrypoint script is infrastructure, not app payload — D-12 constrains
    // the app surface: one Node process served by server.js/mailer.js/seed.json/dist
    .filter(t => t !== '/usr/local/bin/docker-entrypoint.sh');
  // 7668ece: server.js imports totp.js at runtime, so the image ships it too.
  // Phase 30: server.js imports oidc.js at runtime (Entra SSO / OIDC), so the image ships it too.
  // Phase 34: server.js imports src/lib/redaction.js at runtime, so the image ships src/ too.
  // Phase 44: server.js imports tz.js at runtime (resolveTz funnel), so the image ships it too.
  // Phase 45 (D-03) + Phase 46: single pg-enabled image ships node_modules + db-adapter.mjs, and mcp.js (MCP server) joins the runtime stage.
  // Phase 54: server.js imports export/ at runtime (server-only xlsx + MSPDI writers), so the image ships it too.
  // Phase 58 (D-13): db-adapter.mjs and server.js import search-terms.mjs at runtime, so the image ships it too (boot crash without it).
  // Phase 67 (G-67-1): server.js imports webhook-ssrf.js / webhook-retry.js / webhook-formats.js at runtime — ship them too (boot crash without them).
  // Phase 75 (UAT G-75-3): server.js and mcp.js import domains.js at runtime — ship it too (boot crash without it).
  // Phase 80 (GM-01): server.js imports groups.js at runtime (group-mapping save route) — ship it too (boot crash without it).
  // Phase 85 (85c2f06e): server.js imports roles.js at runtime (role guard chain) — ship it too (boot crash without it).
  // Phase 135 (a9267e10): the wiki reads docs/wiki/{en,fr}/*.md from disk per request — the corpus is
  // runtime data, and .dockerignore excludes docs/ wholesale, so the subtree is re-included from the
  // build stage. Without it every /wiki/* route 500s with ENOENT in a container.
  assert.deepEqual(
    copyTargets.sort(),
    [
      'db-adapter.mjs',
      'dist',
      'docs/wiki',
      'domains.js',
      'export',
      'file-retention.mjs',
      'groups.js',
      'mailer.js',
      'mcp.js',
      'node_modules',
      'oidc.js',
      'pass-token.mjs',
      'roles.js',
      'search-terms.mjs',
      'seed.json',
      'server.js',
      'src',
      'totp.js',
      'tz.js',
      'webhook-formats.js',
      'webhook-retry.js',
      'webhook-ssrf.js',
    ],
    `the runtime stage must copy exactly server.js, totp.js, oidc.js, pass-token.mjs, file-retention.mjs, mailer.js, tz.js, mcp.js, domains.js, groups.js, db-adapter.mjs, search-terms.mjs, webhook-ssrf.js, webhook-retry.js, webhook-formats.js, node_modules, seed.json, src, export, docs/wiki and dist — found: ${copyTargets.join(' | ')} (D-12 as amended by Phase 45 D-03 + Phase 46 + Phase 54 + Phase 58 D-13 + Phase 67 G-67-1 + Phase 75 G-75-3 + Phase 80 GM-01 + Phase 135 wiki corpus + Phase 189 MED-09 file-retention.mjs)`,
  );
});

// CR-01 regression guard (Phase 166 review): the pinned array above only
// detects ADDED entries — a missing COPY for a new server.js import passes
// silently (exactly how pass-token.mjs almost shipped absent). Walk the
// static ESM import graph from server.js and require every local file it
// reaches to be covered by a runtime-stage COPY target (a bare filename or
// a directory prefix like src/, export/, docs/wiki).
test('every local file in the server.js import graph resolves inside the runtime stage (D-12 boot-crash guard)', () => {
  const dockerfile = fs.readFileSync(path.join(REPO_ROOT, 'Dockerfile'), 'utf8');
  const start = dockerfile.search(/^FROM\s+.*\s+AS\s+runtime\s*$/m);
  assert.ok(start !== -1, 'the Dockerfile lost its runtime stage');
  const runtime = dockerfile.slice(start);
  const copied = [...runtime.matchAll(/^COPY(?:\s+--from=\S+)?\s+\S+\s+\.\/(\S+)$/gm)].map(m => m[1].replace(/\/$/, ''));
  assert.ok(copied.includes('server.js'), 'the runtime stage must copy server.js');

  // Walk relative static imports (static `from '...'`, side-effect `import '...'`,
  // dynamic `import('...')` with a relative specifier only). Bare specifiers are
  // node_modules dependencies (shipped wholesale via node_modules) or node
  // builtins — outside this guard's scope.
  const seen = new Set();
  const queue = [path.posix.join('server.js')];
  while (queue.length > 0) {
    const rel = queue.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const abs = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(abs)) continue; // not a local file (comment match, builtin, dep)
    const src = fs.readFileSync(abs, 'utf8');
    const specs = [...src.matchAll(/from\s+'(\.[^']+)'/g), ...src.matchAll(/^import\s+'(\.[^']+)'/gm), ...src.matchAll(/import\(\s*'(\.[^']+)'\s*\)/g)].map(
      m => m[1],
    );
    for (const spec of specs) {
      queue.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)));
    }
  }

  const graph = [...seen].filter(f => f !== 'server.js');
  assert.ok(graph.length > 10, `the server.js import graph walk found only ${graph.length} local files — the import-scanning regexes are broken`);
  for (const file of graph) {
    const ok = copied.some(c => file === c || file.startsWith(`${c}/`));
    assert.ok(ok, `server.js's import graph reaches ${file} but the runtime stage never copies it (boot crash: ERR_MODULE_NOT_FOUND)`);
  }
});
