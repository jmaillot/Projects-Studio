/* =====================================================================
   PHASE 137 NYQUIST FILL (WIKI-13, WIKI-15) — the gaps the shipped
   suites left open.

   Why this file exists, and what it adds over the phase's own tests:

   1. WIKI-13 "the Wiki link opens /wiki/". test/wiki-phase-gate.test.mjs
      proves popHtml({type:'help'}) RETURNS a string containing the anchor,
      and that layout.js contains the trigger. Neither is reachability: no
      test drives the trigger's own data-* through the click dispatcher into
      the popover state and then through the drawer, and no test resolves the
      rendered href against a live server. Both are asserted here.

   2. WIKI-15 "CHANGELOG.md and project docs updated". release-identity only
      pins the CHANGELOG's FIRST heading to package.json. The section's
      content (phase bullets, plan count, WIKI line, Full-detail targets),
      the emptiness of [Unreleased], the DEVELOPMENT section's placement and
      its cross-references, and the DEPLOY.md / boot-log disclosure carriers
      were verified by human judgment in 137-VERIFICATION.md. They are
      mechanical here.

   The client modules import `virtual:icons` (a Vite virtual module) and read
   browser globals at load time, so this file registers the resolver hook and
   stubs the globals exactly like test/wiki-phase-gate.test.mjs does.
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ADMIN, login, startServer } from './helpers/server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* A phase artifact lives under `.planning/phases/` while the milestone is open
   and moves to `.planning/milestones/<version>-phases/` when it is archived.
   Resolve either, so this fence survives its own milestone's close. */
const readPhase = (dir, file) => {
  const found = [path.join(ROOT, '.planning', 'phases', dir, file), path.join(ROOT, '.planning', 'milestones', 'v3.17-phases', dir, file)].find(p =>
    fs.existsSync(p),
  );
  assert.ok(found, `phase artifact present in either location: ${dir}/${file}`);
  return fs.readFileSync(found, 'utf8');
};

register(new URL('./helpers/virtual-icons-loader.mjs', import.meta.url));

globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  addEventListener: () => {},
  body: {},
  title: '',
};
Object.defineProperty(globalThis, 'navigator', {
  value: { platform: 'Linux', userAgent: 'node' },
  configurable: true,
  writable: true,
});
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.addEventListener = () => {};
/* focusKey() (src/shell/render.js:169) builds its selector with CSS.escape;
   without this stub it throws before openPop() records the popover state. */
globalThis.CSS = { escape: s => String(s) };

/* Import order is load-bearing: src/overlays/modals.js reads RECUR from
   popovers at module scope, so entering the graph at popovers.js throws
   "Cannot access 'RECUR' before initialization". render.js imports popovers
   as part of its natural graph, which resolves the cycle. */
await import('../src/shell/render.js');
const { renderSidebar } = await import('../src/shell/layout.js');
const { A } = await import('../src/actions/actions.js');
const { S } = await import('../src/core/store.js');
const { renderLayer } = await import('../src/overlays/drawer.js');

let server;
let cookie;

before(async () => {
  server = await startServer({});
  const admin = await login(server.base, ADMIN.email, ADMIN.password);
  assert.equal(admin.status, 200, 'the admin signs in');
  cookie = admin.client.cookie();
});

after(async () => {
  await server?.stop();
});

/* The trigger the user actually clicks, taken from the real sidebar render
   (not from a source grep) and reduced to the dataset the dispatcher reads. */
function helpTrigger() {
  const sidebar = renderSidebar();
  const tag = /<button[^>]*data-a="pop"[^>]*data-pop="help"[^>]*>/.exec(sidebar);
  assert.ok(tag, 'the sidebar renders the Help & Resources trigger');
  const dataset = {};
  for (const m of tag[0].matchAll(/data-([a-z-]+)="([^"]*)"/g)) {
    dataset[m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = m[2];
  }
  return { dataset, tag: tag[0] };
}

/* ---------------------------------------------------------------------
   WIKI-13 — reachability: trigger → dispatcher → popover state → drawer
   --------------------------------------------------------------------- */

test('WIKI-13: the sidebar Help trigger opens the help popover and the drawer renders the wiki anchor', () => {
  const { dataset } = helpTrigger();
  assert.equal(dataset.a, 'pop', 'the trigger declares the pop action');
  assert.equal(dataset.pop, 'help', 'the trigger names the help popover');

  /* Mirrors src/actions/events.js:35-38 — `const fn = A[el.dataset.a]; fn(el, e)`. */
  const fn = A[dataset.a];
  assert.equal(typeof fn, 'function', `the click dispatcher resolves A.${dataset.a}`);

  const el = {
    dataset,
    tagName: 'BUTTON',
    id: '',
    getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 10, width: 100 }),
  };
  try {
    fn(el);
  } catch (err) {
    /* openPop() ends with render(), which needs a browser DOM. The state
       assignment it performs before that call is what this test asserts —
       if it had not happened, the assertion below fails. */
    assert.ok(!/Cannot access 'RECUR'/.test(String(err)), 'the module graph primed cleanly');
  }

  assert.equal(S.ui.pop?.type, 'help', 'the trigger action puts the popover in the help state');

  /* The drawer is what the user sees (src/overlays/drawer.js:40). Asserting the
     anchor here closes the chain: trigger → action → state → rendered layer. */
  const layer = renderLayer();
  assert.ok(layer.includes('<a class="mi" href="/wiki/"'), 'the drawer renders the wiki anchor for the help popover');
  assert.ok(layer.indexOf('href="/wiki/"') < layer.indexOf('data-a="shortcuts"'), 'the wiki entry is the first item under the heading');

  S.ui.pop = null; // do not leak state into the following tests
});

test('WIKI-13: the anchor the drawer renders resolves to the wiki over HTTP for a signed-in user', async () => {
  /* Render the popover exactly as the drawer does, take ITS href, and ask the
     real server for it. A string assertion plus a route test that happen to
     use the same path are not the same thing as resolving the rendered href. */
  const html = (await import('../src/overlays/popovers.js')).popHtml({ type: 'help' });
  const anchor = /<a class="mi" href="([^"]+)"[^>]*>/.exec(html);
  assert.ok(anchor, 'the help popover renders the wiki anchor');
  const href = anchor[1];

  const first = await fetch(server.base + href, { redirect: 'manual', headers: { cookie } });
  assert.equal(first.status, 302, `${href} redirects to a language home`);
  assert.equal(first.headers.get('location'), '/wiki/en/', `${href} lands on the rendered wiki`);

  const page = await fetch(server.base + first.headers.get('location'), { redirect: 'manual', headers: { cookie } });
  assert.equal(page.status, 200, 'the destination renders');
  assert.ok((await page.text()).includes('<article class="wiki-content">'), 'the destination is a wiki article, not the SPA fallback');
});

test('WIKI-13: the README bullet links a directory that exists', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const start = readme.indexOf('\n## Documentation');
  assert.ok(start !== -1, 'README has a Documentation section');
  const end = readme.indexOf('\n## ', start + 1);
  const section = readme.slice(start, end === -1 ? readme.length : end);
  const link = /\]\((docs\/wiki\/?)\)/.exec(section);
  assert.ok(link, 'the Documentation section links the corpus directory');
  const dir = path.join(ROOT, link[1]);
  assert.ok(fs.statSync(dir).isDirectory(), `${link[1]} is a real directory`);
  for (const lang of ['en', 'fr']) {
    const pages = fs.readdirSync(path.join(dir, lang)).filter(f => f.endsWith('.md'));
    assert.ok(pages.length > 0, `docs/wiki/${lang}/ holds pages`);
  }
});

/* ---------------------------------------------------------------------
   WIKI-15 — the milestone record, mechanically
   --------------------------------------------------------------------- */

const flat = s => s.replace(/\s+/g, ' ');

test('WIKI-15: the CHANGELOG 3.17.0 section records the milestone and every link it carries resolves', () => {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');

  const unreleasedAt = changelog.indexOf('\n## [Unreleased]');
  const headAt = changelog.indexOf('\n## [3.17.0]');
  assert.ok(unreleasedAt !== -1, '[Unreleased] is still present for the next change');
  assert.ok(headAt !== -1, 'CHANGELOG has a [3.17.0] section');
  assert.ok(unreleasedAt < headAt, '[3.17.0] sits below [Unreleased]');

  /* [Unreleased] must be empty: nothing but whitespace between it and the
     next release heading (whichever release now leads the record). */
  const nextReleaseAt = changelog.indexOf('\n## [', unreleasedAt + 1);
  assert.ok(nextReleaseAt !== -1, 'a released section follows [Unreleased]');
  const unreleasedBody = changelog.slice(unreleasedAt, nextReleaseAt).replace(/^\s*## \[Unreleased\]/, '');
  assert.equal(unreleasedBody.trim(), '', '[Unreleased] carries no leftover entries');

  const end = changelog.indexOf('\n## [', headAt + 1);
  const section = flat(changelog.slice(headAt, end === -1 ? changelog.length : end));

  assert.ok(section.includes('## [3.17.0] — 2026-12-02 — Documentation Wiki'), 'the section names the milestone');
  assert.ok(section.includes('4 phases (134–137)'), 'the section states the phase span');
  assert.ok(section.includes('27 plans'), 'the section states the plan count');
  for (const phase of ['Phase 134', 'Phase 135', 'Phase 136', 'Phase 137']) {
    assert.ok(section.includes(phase), `the section records ${phase}`);
  }
  assert.ok(section.includes('WIKI-01..16'), 'the section records the requirement range');
  assert.ok(section.includes('Full detail:'), 'the section points at its detail artifacts');

  /* Every relative markdown link in the section must resolve from the repo root. */
  const targets = [...section.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1]).filter(t => !/^(?:https?:|#|mailto:)/.test(t));
  assert.ok(targets.length >= 3, `the section links its artifacts (found ${targets.length})`);
  for (const target of targets) {
    const resolved = path.resolve(ROOT, target.split('#')[0]);
    assert.ok(fs.existsSync(resolved), `CHANGELOG link target exists: ${target}`);
  }
});

test('WIKI-15: DEVELOPMENT.md documents the wiki between Tests and Continuous integration, and names real commands', () => {
  const doc = fs.readFileSync(path.join(ROOT, 'docs', 'DEVELOPMENT.md'), 'utf8');
  const testsAt = doc.indexOf('\n## Tests');
  const wikiAt = doc.indexOf('\n## Documentation wiki');
  const ciAt = doc.indexOf('\n## Continuous integration');
  assert.ok(testsAt !== -1 && wikiAt !== -1 && ciAt !== -1, 'the three sections exist');
  assert.ok(testsAt < wikiAt && wikiAt < ciAt, 'the wiki section sits between Tests and Continuous integration');

  const section = flat(doc.slice(wikiAt, ciAt));
  assert.ok(section.includes('docs/wiki/en/*.md') && section.includes('docs/wiki/fr/*.md'), 'where pages live');
  for (const key of ['`title`', '`slug`', '`order`', '`section`']) {
    assert.ok(section.includes(key), `front-matter key documented: ${key}`);
  }
  assert.ok(section.includes('npm run wiki:screenshots'), 'the screenshot command is documented');
  assert.ok(section.includes('test/wiki-structure.test.mjs'), 'the corpus contract test is named');
  assert.ok(section.includes('test/wiki-route.test.mjs'), 'the HTTP route test is named');
  assert.ok(section.includes('handleWiki'), 'the route implementation is located');

  /* The documented command must actually exist — a doc naming a missing
     script is the drift this test is for. */
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['wiki:screenshots'], 'node scripts/wiki-screenshots.mjs', 'npm run wiki:screenshots exists');
});

test('WIKI-15: the disclosure carriers exist — DEPLOY.md documents the modes, oidc.js logs the mode, audit and fence share the probes', () => {
  const deploy = flat(fs.readFileSync(path.join(ROOT, 'docs', 'DEPLOY.md'), 'utf8'));
  assert.ok(deploy.includes('exactly one of three mutually exclusive modes'), 'DEPLOY.md documents the three-mode operator surface');
  for (const mode of ['pkce', 'secret', 'cert']) {
    assert.ok(deploy.includes('`' + mode + '`'), `DEPLOY.md names the ${mode} mode`);
  }

  const oidc = fs.readFileSync(path.join(ROOT, 'oidc.js'), 'utf8');
  assert.ok(oidc.includes('oidc: mode=${config.mode}'), 'the boot log emits the resolved mode');

  /* D-08: the audit artifact and the fence must name the same probe families,
     otherwise the durable half drifts from the recorded evidence. */
  const audit = readPhase('137-integration-quality', '137-SSO-AUDIT.md');
  const fence = fs.readFileSync(path.join(ROOT, 'test', 'wiki-phase-gate.test.mjs'), 'utf8');
  for (const probe of ['ui-display-mode', 'mode-badge', 'mode-visible-in-ui']) {
    assert.ok(audit.includes(probe), `the audit names the ${probe} probe family`);
    assert.ok(fence.includes(probe), `the fence implements the ${probe} probe family`);
  }
});

test('WIKI-13: the sign-in screen links the wiki, so the hosting guide is readable before having an account', async () => {
  /* The Help popover link only exists after sign-in, which is the wrong place
     for the docs a developer needs in order to get an account. The login card
     is rendered client-side, so the served document cannot carry it — this
     asserts the render contract (the anchor, its href, its label key) and that
     the key resolves in both shipped languages. Public reachability of the
     destination is asserted over HTTP below, anonymously. */
  const src = fs.readFileSync(path.join(ROOT, 'src', 'pages', 'auth.js'), 'utf8');
  const login = src.slice(src.indexOf("if (s === 'login')"), src.indexOf("if (s === 'join')"));
  const anchor = /<a class="link" href="(\/wiki\/)"[^>]*>\$\{t\('([^']+)'\)\}<\/a>/.exec(login);
  assert.ok(anchor, 'the login card renders a wiki anchor');
  assert.equal(anchor[1], '/wiki/', 'it points at the wiki root, which negotiates language');

  const key = anchor[2];
  for (const lang of ['en', 'fr', 'de', 'es', 'nl']) {
    const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'locales', `${lang}.json`), 'utf8'));
    assert.ok(catalogue[key] && catalogue[key].trim(), `${lang} carries a non-empty label for ${key}`);
  }

  /* And the destination is genuinely reachable with no session — the whole
     point of putting the link there. */
  const page = await fetch(server.base + '/wiki/en/');
  assert.equal(page.status, 200, 'the wiki article renders with no session');
  assert.ok((await page.text()).includes('<article class="wiki-content">'), 'a real article, not the SPA fallback');
});
