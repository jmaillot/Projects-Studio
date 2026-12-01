/* Wiki screenshot manifest contract (136-02).
 *
 * Static suite only: it imports the manifest and reads package.json — no
 * browser, no server, no Playwright (D-08). The manifest is pure data, so this
 * file can police every capture declaration inside `npm test`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SHOTS, VIEWPORT } from '../scripts/wiki-screenshots.manifest.mjs';

test('TRACER: projects-and-views is declared end to end', () => {
  assert.deepEqual({ ...VIEWPORT }, { width: 1440, height: 900, deviceScaleFactor: 2 }, 'viewport is 1440×900 at DPR 2 (D-09)');
  assert.equal(SHOTS.length, 1, 'the tracer declares exactly one capture');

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
