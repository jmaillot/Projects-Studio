/* Wiki screenshot manifest contract (136-02).
 *
 * Static suite only: it imports the manifest and reads its source — no
 * browser, no server, no Playwright (D-08). The manifest is pure data, so this
 * file can police every capture declaration inside `npm test`. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { SHOTS, VIEWPORT } from '../scripts/wiki-screenshots.manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'scripts', 'wiki-screenshots.manifest.mjs');

/* The twelve captures, sorted. An explicit literal so a dropped or renamed
   capture fails loudly instead of shrinking the suite's scope silently. */
const SLUGS = [
  'deploy-backups-restore',
  'deploy-key-custody-totp',
  'deploy-webhooks',
  'mcp-connect-agent',
  'members-roles',
  'notifications-inbox',
  'projects-and-views',
  'search-command-palette',
  'settings',
  'tasks',
  'teams',
  'templates',
];

/* The attribute vocabulary this app actually emits (Pitfall 8). A positive
   whitelist, not a single negative substring check: `data-testid` does not
   exist here, and an invented hook would silently match nothing. */
const ALLOWED_ATTRS = new Set(['data-a', 'data-in', 'data-r', 'data-sec', 'data-tab', 'data-v', 'data-k', 'data-id']);

const assertSelector = (selector, where) => {
  assert.ok(typeof selector === 'string' && selector.length > 0, `${where}: selector is non-empty`);
  assert.match(selector, /^(\[data-|#|\.)/, `${where}: "${selector}" starts with [data-, # or .`);
  assert.ok(!/test-?id/i.test(selector), `${where}: "${selector}" carries no test-id attribute`);

  const attrs = [...selector.matchAll(/\[(data-[a-z-]+)/g)].map(m => m[1]);
  for (const attr of attrs) {
    assert.ok(ALLOWED_ATTRS.has(attr), `${where}: "${selector}" uses [${attr}], outside the emitted vocabulary`);
  }
};

test('TRACER: projects-and-views is declared end to end', () => {
  assert.deepEqual({ ...VIEWPORT }, { width: 1440, height: 900, deviceScaleFactor: 2 }, 'viewport is 1440×900 at DPR 2 (D-09)');

  const shot = SHOTS[0];
  assert.equal(shot.slug, 'projects-and-views');
  assert.match(shot.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'the slug is the kebab-case asset basename (D-16)');
  assert.ok(shot.route.includes('{slug}'), 'the route carries the {slug} placeholder resolved at run time');
  assert.ok(typeof shot.waitFor === 'string' && shot.waitFor.length > 0, 'a non-empty waitFor proves the screen settled');

  assert.deepEqual(
    shot.targets.map(t => t.n),
    [1, 2, 3],
    'badge numbers are exactly 1..targets.length, in order',
  );
  for (const target of shot.targets) {
    assert.ok(target.selector.length > 0, `target ${target.n} has a selector`);
    assert.ok(target.label.length > 0, `target ${target.n} has a legend label`);
  }
});

test('completeness: exactly the twelve declared captures, each in English', () => {
  assert.equal(SHOTS.length, 12, 'the manifest declares twelve captures (D-15)');
  assert.deepEqual(SHOTS.map(s => s.slug).sort(), SLUGS, 'the slug list is exactly the twelve wiki pages — a dropped capture fails here');
  assert.equal(new Set(SHOTS.map(s => s.slug)).size, 12, 'slugs are unique');
  for (const shot of SHOTS) assert.equal(shot.lang, 'en', `${shot.slug}: captures are English-only this phase (D-07)`);
});

test('route discipline: workspace placeholder and project KEY, never an id', () => {
  for (const shot of SHOTS) {
    assert.match(shot.route, /^\/w\/\{slug\}\//, `${shot.slug}: route starts with /w/{slug}/`);
    assert.ok(!/\/p\d+([/?#]|$)/.test(shot.route), `${shot.slug}: route carries no project id segment — use the key (Pitfall 12)`);
  }
});

test('targets: 2–4 numbered, labelled boxes with real selectors', () => {
  for (const shot of SHOTS) {
    assert.ok(shot.targets.length >= 2 && shot.targets.length <= 4, `${shot.slug}: declares 2–4 targets`);
    assert.deepEqual(
      shot.targets.map(t => t.n),
      shot.targets.map((_, i) => i + 1),
      `${shot.slug}: badge numbers are 1..n in order`,
    );
    for (const target of shot.targets) {
      assert.ok(target.label.trim().length > 0, `${shot.slug} #${target.n}: legend label is non-empty`);
      assertSelector(target.selector, `${shot.slug} #${target.n}`);
    }
  }
});

test('selector vocabulary: only the attributes the app emits', () => {
  for (const shot of SHOTS) {
    assertSelector(shot.waitFor, `${shot.slug} waitFor`);
    for (const step of shot.steps) {
      for (const key of ['click', 'fill', 'waitFor']) {
        if (key in step) assertSelector(step[key], `${shot.slug} step.${key}`);
      }
    }
  }
});

test('steps: declarative, one action each, fills carry a value', () => {
  for (const shot of SHOTS) {
    for (const [i, step] of shot.steps.entries()) {
      const actions = ['click', 'fill'].filter(key => key in step);
      assert.equal(actions.length, 1, `${shot.slug} step ${i}: exactly one of click or fill`);
      if ('fill' in step) {
        assert.ok(typeof step.value === 'string' && step.value.length > 0, `${shot.slug} step ${i}: fill carries a non-empty value`);
      }
      if ('waitFor' in step) assert.equal(typeof step.waitFor, 'string', `${shot.slug} step ${i}: waitFor is a selector string`);
    }
  }
});

test('purity: the manifest has no imports, so npm test never loads a browser', () => {
  const source = fs.readFileSync(MANIFEST, 'utf8');
  assert.ok(!/^\s*import\s/m.test(source), 'no static import statement');
  assert.ok(!/\bimport\s*\(/.test(source), 'no dynamic import()');
  assert.ok(!/\brequire\s*\(/.test(source), 'no require() call');
});

test('npm run wiki:screenshots is wired, and npm test never runs it', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  assert.equal(pkg.scripts['wiki:screenshots'], 'node scripts/wiki-screenshots.mjs', 'the capture script has its own entry point (D-08)');
  assert.ok(!/screenshot/.test(pkg.scripts.test), 'the unit-test path must not reference screenshots (D-08)');
  assert.ok(!/wiki-screenshots/.test(pkg.scripts.test), 'the unit-test path must not reference the capture script');
  assert.ok(pkg.scripts.test.startsWith('node --test'), 'the harness itself was not swapped');
});
