/* =====================================================================
   WIKI SCREENSHOT OVERLAY — geometry matrix (136-04, WIKI-11).

   Imports ONLY scripts/wiki-screenshot-overlay.mjs, which has zero imports,
   so this suite runs with no browser and no Playwright (D-08). Everything
   asserted here is the arithmetic that decides where a red box and a
   numbered badge land on a committed, permanent PNG: a coordinate is never
   typed by hand, and a box the frame cannot contain fails the run instead of
   shipping a picture that teaches nothing (T-136-14).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { assertOverlayDrew, assertPng, BADGE_RADIUS, overlayShapes, OVERLAY_PAD } from '../scripts/wiki-screenshot-overlay.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VIEWPORT = { width: 1440, height: 900 };

const box = (x, y, width, height, n = 1) => ({ x, y, width, height, n });

test('overlay geometry: a box is padded by 3 px on every side', () => {
  const { rects } = overlayShapes([box(100, 200, 240, 48)], VIEWPORT);
  assert.equal(OVERLAY_PAD, 3);
  assert.deepEqual(rects, [{ x: 97, y: 197, w: 246, h: 54, n: 1 }]);
});

test('overlay geometry: a badge on the viewport corner is clamped inside the frame', () => {
  const { badges } = overlayShapes([box(0, 0, 100, 40, 7)], VIEWPORT);
  assert.equal(BADGE_RADIUS, 11);
  assert.deepEqual(badges, [{ cx: 11, cy: 11, n: 7 }], 'a corner badge must sit at 11,11 — never at a negative coordinate');
});

test('overlay geometry: a badge past the right/bottom edge clamps to width-11 / height-11', () => {
  /* A 40×40 target in the bottom-right corner: the rect's top-left is at
     (1400, 860), inside the frame, so the badge is used as-is — no clamp
     engages on either axis. */
  const inside = overlayShapes([box(1400, 860, 40, 40)], VIEWPORT);
  assert.deepEqual(inside.badges, [{ cx: 1397, cy: 857, n: 1 }], 'no clamp while the corner is in frame');

  /* Force BOTH clamps: a rect top-left past width-11 / height-11. Reaching the
     cy clamp needs box.y > 892, which the "inside" case above does not — so
     without this assertion deleting the cy half of the clamp keeps the suite
     green (WR-05). */
  const forced = overlayShapes([box(1437, 893, 2, 2)], VIEWPORT);
  assert.deepEqual(forced.badges, [{ cx: VIEWPORT.width - BADGE_RADIUS, cy: VIEWPORT.height - BADGE_RADIUS, n: 1 }], 'pushed back to width-11 / height-11');

  /* A rect corner still in frame is used as-is rather than clamped. */
  const edge = overlayShapes([box(1430, 10, 5, 5)], VIEWPORT);
  assert.equal(edge.badges[0].cx, 1427, 'the badge sits on the rect corner while that is still in frame');
  assert.ok(edge.badges[0].cx <= VIEWPORT.width - BADGE_RADIUS);
});

test('overlay geometry: a zero-size box throws RangeError', () => {
  assert.throws(() => overlayShapes([box(100, 100, 0, 40)], VIEWPORT), RangeError, 'width 0');
  assert.throws(() => overlayShapes([box(100, 100, 40, 0)], VIEWPORT), RangeError, 'height 0');
});

test('overlay geometry: non-finite input throws', () => {
  assert.throws(() => overlayShapes([box(Number.NaN, 100, 40, 40)], VIEWPORT), RangeError, 'NaN x');
  assert.throws(() => overlayShapes([box(100, 100, Number.POSITIVE_INFINITY, 40)], VIEWPORT), RangeError, 'Infinity width');
  const missing = { y: 100, width: 40, height: 40, n: 1 };
  assert.throws(() => overlayShapes([missing], VIEWPORT), RangeError, 'a missing coordinate is undefined, not a number');
});

test('overlay geometry: a box the 1440×900 frame cannot contain throws', () => {
  /* 890 + 40 = 930 > 900 — the control is scrolled below the fold. The rect
     would be drawn off-screen while the clamped badge still appeared. */
  assert.throws(() => overlayShapes([box(0, 890, 100, 40)], VIEWPORT), RangeError, 'below the fold');
  /* 1430 + 40 = 1470 > 1440 — past the right edge. */
  assert.throws(() => overlayShapes([box(1430, 10, 40, 40)], VIEWPORT), RangeError, 'past the right edge');
  /* A box that ends exactly on the edge is inside. */
  assert.doesNotThrow(() => overlayShapes([box(1340, 860, 100, 40)], VIEWPORT), 'a box flush with the edge is in frame');
});

test('overlay geometry: input order is kept and every shape carries its own number', () => {
  const shapes = overlayShapes([box(100, 100, 40, 40, 3), box(300, 200, 80, 30, 1), box(600, 400, 60, 60, 2)], VIEWPORT);
  assert.deepEqual(
    shapes.rects.map(r => r.n),
    [3, 1, 2],
    'rect order follows input order',
  );
  assert.deepEqual(
    shapes.badges.map(b => b.n),
    [3, 1, 2],
    'badge order follows input order',
  );
  assert.deepEqual(
    shapes.rects.map(r => [r.x, r.y]),
    [
      [97, 97],
      [297, 197],
      [597, 397],
    ],
    'each rect sits on its own box',
  );
});

test('overlay geometry: the result survives a JSON round trip with no NaN or Infinity', () => {
  const shapes = overlayShapes([box(100, 100, 40, 40, 1), box(1340, 860, 100, 40, 2)], VIEWPORT);
  const round = JSON.parse(JSON.stringify(shapes));
  assert.deepEqual(round, shapes, 'page.evaluate serialises this payload — it must be plain JSON');
  for (const value of [...Object.values(round.rects[0]), ...Object.values(round.badges[0])]) {
    assert.ok(Number.isFinite(value), `${value} must be finite`);
  }
});

test('overlay module is import-free, so npm test never loads Playwright', () => {
  const source = fs.readFileSync(path.join(ROOT, 'scripts', 'wiki-screenshot-overlay.mjs'), 'utf8');
  assert.equal((source.match(/^\s*import\s/gm) || []).length, 0, 'no import statement');
  assert.equal((source.match(/\brequire\s*\(/g) || []).length, 0, 'no require()');
  assert.equal((source.match(/\bfrom\s+['"]@playwright/g) || []).length, 0, 'no Playwright reference');
});

test('pixel-delta guard: an overlay that changed nothing fails the run', () => {
  const frame = Buffer.from('frame-before-and-after');
  assert.throws(
    () => assertOverlayDrew({ before: frame, after: Buffer.from(frame), clipBefore: Buffer.from('crop'), clipAfter: Buffer.from('other-crop') }),
    /did not change a single pixel — nothing was drawn$/,
    'an identical frame is a hard failure, never a clean PNG',
  );
});

test('pixel-delta guard: ink that landed outside the first target fails the run', () => {
  /* The frame changed (some unrelated repaint, or a box drawn elsewhere) but
     the crop over the first target did not — the annotation is not where the
     legend says it is. */
  assert.throws(
    () => assertOverlayDrew({ before: Buffer.from('frame'), after: Buffer.from('frame+ink'), clipBefore: Buffer.from('crop'), clipAfter: Buffer.from('crop') }),
    /did not change a single pixel over the first target/,
    'locality is asserted, not assumed',
  );
});

test('pixel-delta guard: both regions changing passes', () => {
  assert.doesNotThrow(() =>
    assertOverlayDrew({ before: Buffer.from('frame'), after: Buffer.from('frame+ink'), clipBefore: Buffer.from('crop'), clipAfter: Buffer.from('crop+ink') }),
  );
});

/* --- the capture's own guards (WR-08) ---------------------------------- */

const DPR_VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

const pngHeader = (width, height) => {
  const buffer = Buffer.alloc(24);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
};

test('assertPng: a 2880×1800 capture of the manifest viewport passes', () => {
  assert.deepEqual(assertPng(pngHeader(2880, 1800), DPR_VIEWPORT), { width: 2880, height: 1800 });
});

test('assertPng: a wrong-size, non-PNG or non-buffer input fails the run', () => {
  assert.throws(() => assertPng(pngHeader(1440, 900), DPR_VIEWPORT), /expected 2880×1800, got 1440×900/);
  assert.throws(() => assertPng(Buffer.from('definitely not a png file'), DPR_VIEWPORT), /not a PNG/);
  assert.throws(() => assertPng('a string', DPR_VIEWPORT), TypeError);
});

test('the capture loop still calls every guard', () => {
  /* The pure halves are covered above; these are the CALL SITES. Deleting one
     disables the guard with the whole suite still green, so pin their
     presence at the source level (WR-08). */
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'wiki-screenshots.mjs'), 'utf8');
  for (const call of ['overlayShapes(', 'mountOverlay(', 'removeOverlay(', 'assertOverlayDrew(', 'assertPng(']) {
    assert.ok(src.includes(call), `capture() must still call ${call}`);
  }
  assert.ok(src.includes('globalThis.scrollY'), 'the fixed overlay depends on the window scroll offset');
  assert.ok(src.includes('boundingBox()'), 'every box must come from locator.boundingBox(), never a typed coordinate');
});
