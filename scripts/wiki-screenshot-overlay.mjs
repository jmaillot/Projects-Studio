/* =====================================================================
   WIKI SCREENSHOT OVERLAY — the annotation layer for the capture pipeline
   (136-04, D-04/D-05).

   ZERO import statements on purpose: `npm test` loads this module to check
   the geometry without dragging Playwright (or a browser) into the unit-test
   path. Everything here is either pure arithmetic or a Playwright call made
   against an already-open page.

   The layer is a `position: fixed` SVG sized to the viewport, because
   `locator.boundingBox()` returns MAIN-FRAME VIEWPORT coordinates. A fixed
   layer shares that origin exactly while the window scroll offset is
   unchanged; an absolute layer would drift by `scrollY` (136-RESEARCH
   Pattern 2, measured). The orchestrator asserts `window.scrollY === 0`
   before measuring, and the app scrolls `.content`, never the window.

   The overlay is mounted with `page.evaluate`, never `page.addScriptTag`:
   the wiki CSP is `script-src 'self'` and `addScriptTag` throws outright
   (136-RESEARCH Pattern 2, verified; T-136-11).

   Shapes carry final attribute values only — no CSS transition and no Web
   Animation, so `animations: 'disabled'` has nothing to fast-forward and the
   boxes can never be caught mid-fade (136-RESEARCH Pitfall 10).

   The hex literals below are deliberate: this is a throwaway capture
   overlay, not a stylesheet. It must NOT inherit app theme variables (a
   dark-mode token would make the red box disappear on the dark theme the
   capture does not use), and the tokens-only gate reads `src/wiki/wiki.css`,
   which this file never touches.
   ===================================================================== */

/* The halo stroke is 5 px wide and is centred on the path, so 3 px of padding
   keeps the halo off the control's own border while the box still reads as a
   box AROUND the control rather than a ring on top of it. */
export const OVERLAY_PAD = 3;

/* A 22 px circle: big enough for a two-digit number at 13 px. */
export const BADGE_RADIUS = 11;

export const OVERLAY_COLORS = Object.freeze({
  box: '#e11d2a',
  halo: '#ffffff',
  badge: '#e11d2a',
  badgeText: '#ffffff',
});

function assertFinite(value, what) {
  if (!Number.isFinite(value)) throw new RangeError(`${what} must be a finite number, got ${String(value)}`);
}

/* Pure geometry: measured boxes in, JSON-serialisable shapes out.

   Throws instead of degrading, on purpose (T-136-14):
   - a non-finite coordinate would serialise to `null` through page.evaluate
     and draw nothing;
   - a zero-size box means the manifest names something invisible, and
     skipping it silently is how a bad PNG ships;
   - a box that is not fully inside the viewport means the control is scrolled
     out of frame: the rect would be drawn off-screen while the clamped badge
     still appeared in frame — a picture that looks annotated and teaches
     nothing. */
export function overlayShapes(boxes, viewport) {
  if (!Array.isArray(boxes)) throw new TypeError('overlayShapes needs an array of boxes');
  assertFinite(viewport?.width, 'viewport.width');
  assertFinite(viewport?.height, 'viewport.height');
  if (viewport.width <= 0 || viewport.height <= 0) throw new RangeError('viewport must have a positive size');

  const rects = [];
  const badges = [];
  for (const [index, box] of boxes.entries()) {
    assertFinite(box?.x, `boxes[${index}].x`);
    assertFinite(box?.y, `boxes[${index}].y`);
    assertFinite(box?.width, `boxes[${index}].width`);
    assertFinite(box?.height, `boxes[${index}].height`);
    assertFinite(box?.n, `boxes[${index}].n`);
    if (box.width <= 0 || box.height <= 0) {
      throw new RangeError(`boxes[${index}] is ${box.width}×${box.height} — a target with no area cannot be annotated`);
    }
    if (box.x < 0 || box.y < 0 || box.x + box.width > viewport.width || box.y + box.height > viewport.height) {
      throw new RangeError(
        `boxes[${index}] (${box.x},${box.y} ${box.width}×${box.height}) is outside the ${viewport.width}×${viewport.height} frame — scroll the target into view or drop it from the manifest`,
      );
    }
    const rect = { x: box.x - OVERLAY_PAD, y: box.y - OVERLAY_PAD, w: box.width + 2 * OVERLAY_PAD, h: box.height + 2 * OVERLAY_PAD, n: box.n };
    rects.push(rect);
    badges.push({
      cx: Math.min(Math.max(rect.x, BADGE_RADIUS), viewport.width - BADGE_RADIUS),
      cy: Math.min(Math.max(rect.y, BADGE_RADIUS), viewport.height - BADGE_RADIUS),
      n: box.n,
    });
  }
  return { rects, badges };
}

/* One page.evaluate: the SVG is created through the automation channel, so no
   `<script>` ever reaches the page and the CSP is untouched. The viewBox is
   computed INSIDE the page from `innerWidth`/`innerHeight` — a hardcoded one
   would silently break the moment the viewport constant changes. */
export async function mountOverlay(page, shapes) {
  await page.evaluate(
    payload => {
      const doc = globalThis.document;
      const NS = 'http://www.w3.org/2000/svg';
      const width = globalThis.innerWidth;
      const height = globalThis.innerHeight;
      const svg = doc.createElementNS(NS, 'svg');
      svg.setAttribute('data-shot-overlay', '');
      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:2147483647';

      const make = (name, attrs) => {
        const node = doc.createElementNS(NS, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
        return node;
      };

      for (const rect of payload.rects) {
        /* Halo first, red line on top: the white stroke is what keeps the box
         legible on a white card. */
        svg.appendChild(
          make('rect', {
            x: rect.x,
            y: rect.y,
            width: rect.w,
            height: rect.h,
            rx: 4,
            fill: 'none',
            stroke: payload.colors.halo,
            'stroke-width': 5,
          }),
        );
        svg.appendChild(
          make('rect', {
            x: rect.x,
            y: rect.y,
            width: rect.w,
            height: rect.h,
            rx: 4,
            fill: 'none',
            stroke: payload.colors.box,
            'stroke-width': 2.5,
          }),
        );
      }

      for (const badge of payload.badges) {
        svg.appendChild(
          make('circle', {
            cx: badge.cx,
            cy: badge.cy,
            r: payload.radius,
            fill: payload.colors.badge,
            stroke: payload.colors.halo,
            'stroke-width': 2,
          }),
        );
        const text = make('text', {
          x: badge.cx,
          y: badge.cy,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: payload.colors.badgeText,
          style: 'font:600 13px ui-sans-serif, system-ui, sans-serif',
        });
        text.textContent = String(badge.n);
        svg.appendChild(text);
      }

      doc.body.appendChild(svg);
    },
    { ...shapes, radius: BADGE_RADIUS, colors: OVERLAY_COLORS },
  );
}

/* Remove every overlay node — idempotent, so a failed shot cannot leak a
   half-drawn layer into the next capture on the same page. */
export async function removeOverlay(page) {
  await page.evaluate(() => {
    for (const node of globalThis.document.querySelectorAll('[data-shot-overlay]')) node.remove();
  });
}

/* The proof that something was actually drawn (136-RESEARCH Example 4).

   Two comparisons, both required:
   - the full frame must differ, otherwise nothing reached the encoder at all;
   - the crop over the FIRST target must differ too, because a whole-buffer
     inequality also passes on an unrelated repaint (a clock, a hover state).
     Ink that landed somewhere else leaves the clipped region byte-identical
     and fails the run.

   Buffers only — no page — so `npm test` can prove both failures are real. */
export function assertOverlayDrew({ before, after, clipBefore, clipAfter }) {
  for (const [name, buffer] of Object.entries({ before, after, clipBefore, clipAfter })) {
    if (!Buffer.isBuffer(buffer)) throw new TypeError(`${name} must be a Buffer`);
  }
  if (after.equals(before)) throw new Error('overlay did not change a single pixel — nothing was drawn');
  if (clipAfter.equals(clipBefore)) throw new Error('overlay did not change a single pixel over the first target — nothing was drawn there');
}

/* A screenshot must be a PNG of exactly the manifest viewport at the
   configured device-pixel ratio. IHDR width/height are bytes 16..24,
   big-endian (D-03/D-09: one full viewport shot, never fullPage, never a
   locator crop). Lives here, not in the orchestrator, because this module is
   import-free and therefore testable — a wrong constant in an untested helper
   is how a mis-sized capture ships (WR-08). */
export function assertPng(buffer, viewport) {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('screenshot must be a Buffer');
  if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('screenshot is not a PNG');
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  const expectedWidth = viewport.width * viewport.deviceScaleFactor;
  const expectedHeight = viewport.height * viewport.deviceScaleFactor;
  if (width !== expectedWidth || height !== expectedHeight) throw new Error(`expected ${expectedWidth}×${expectedHeight}, got ${width}×${height}`);
  return { width, height };
}
