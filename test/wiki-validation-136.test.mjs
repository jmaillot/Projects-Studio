/* Phase 136 Nyquist validation (WIKI-10 / WIKI-11 / WIKI-12).
 *
 * The phase's own suites pin the manifest, the overlay geometry, the renderer
 * and the corpus↔manifest↔assets triangle. What they leave unasserted is the
 * part the summaries only claimed:
 *
 *   - WIKI-10: that `npm test` cannot reach the capture pipeline, and that the
 *     "throwaway" instance really is throwaway (temp DATA_DIR, loopback host,
 *     DB_URL neutralised, allowlisted child env) with no private datum baked
 *     into the script.
 *   - WIKI-11: that no annotation coordinate is typed by hand, and that the
 *     committed PNGs actually contain the annotation red — the one thing a
 *     file-size fence cannot tell you.
 *   - WIKI-12: that the committed per-image record exists, covers every
 *     manifest capture, and agrees with the manifest badge counts.
 *   - The owner-approved arrow deferral (D-05): recorded, and claimed nowhere.
 *
 * No browser, no server: the PNGs are decoded in-process with node:zlib.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import { SHOTS, VIEWPORT } from '../scripts/wiki-screenshots.manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const ASSETS = path.join(ROOT, 'docs', 'wiki', 'assets');
const WIKI = path.join(ROOT, 'docs', 'wiki');
/* A phase artifact lives under `.planning/phases/` while the milestone is open and
   moves to `.planning/milestones/<version>-phases/` when it is archived. Resolve
   either, so this fence survives its own milestone's close. */
const PHASE = [
  path.join(ROOT, '.planning', 'phases', '136-screenshot-pipeline'),
  path.join(ROOT, '.planning', 'milestones', 'v3.17-phases', '136-screenshot-pipeline'),
].find(p => fs.existsSync(p));

const ORCHESTRATOR = path.join(SCRIPTS, 'wiki-screenshots.mjs');
const MANIFEST = path.join(SCRIPTS, 'wiki-screenshots.manifest.mjs');
const OVERLAY = path.join(SCRIPTS, 'wiki-screenshot-overlay.mjs');

const read = file => fs.readFileSync(file, 'utf8');

/* Strip comments so a comment describing a rule cannot satisfy a test for the
   rule itself (the orchestrator's comments explain what the code must NOT do). */
const codeOnly = source =>
  source
    .split('\n')
    .filter(line => {
      const trimmed = line.trim();
      return !(trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//'));
    })
    .join('\n');

/* Minimal PNG reader for the exact shape Chromium writes here: 8-bit RGB,
   non-interlaced (IHDR bit depth 8, colour type 2). Returns raw RGB bytes with
   the per-scanline filters already reversed, so a colour assertion is a real
   pixel assertion and not a search through compressed bytes. */
function decodePng(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG signature');

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }

  assert.equal(bitDepth, 8, 'expected an 8-bit PNG');
  assert.equal(colorType, 2, 'expected an RGB (no alpha) PNG');
  assert.equal(interlace, 0, 'expected a non-interlaced PNG');

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = 3;
  const stride = width * bpp;
  const pixels = Buffer.alloc(stride * height);
  let cursor = 0;

  for (let y = 0; y < height; y += 1) {
    const filter = raw[cursor];
    cursor += 1;
    const line = raw.subarray(cursor, cursor + stride);
    cursor += stride;
    const previous = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    const current = pixels.subarray(y * stride, (y + 1) * stride);

    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? current[i - bpp] : 0;
      const up = previous ? previous[i] : 0;
      const upLeft = previous && i >= bpp ? previous[i - bpp] : 0;
      let value = line[i];

      if (filter === 1) value = (value + left) & 255;
      else if (filter === 2) value = (value + up) & 255;
      else if (filter === 3) value = (value + ((left + up) >> 1)) & 255;
      else if (filter === 4) {
        const pa = Math.abs(up - upLeft);
        const pb = Math.abs(left - upLeft);
        const pc = Math.abs(left + up - 2 * upLeft);
        const predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        value = (value + predictor) & 255;
      } else {
        assert.equal(filter, 0, `unknown scanline filter ${filter}`);
      }
      current[i] = value;
    }
  }

  return { width, height, bpp, pixels };
}

test('WIKI-10: the unit-test path cannot reach the capture pipeline or a browser', () => {
  const pkg = JSON.parse(read(path.join(ROOT, 'package.json')));
  assert.ok(!/screenshot/i.test(pkg.scripts.test), 'npm test must not reference screenshots (D-08)');
  assert.ok(pkg.scripts.test.startsWith('node --test'), 'the harness itself is the Node test runner');

  const testFiles = fs.readdirSync(path.join(ROOT, 'test')).filter(name => name.endsWith('.test.mjs'));
  assert.ok(testFiles.length > 100, 'sanity: the suite directory was read');

  for (const name of testFiles) {
    const source = codeOnly(read(path.join(ROOT, 'test', name)));
    assert.ok(
      !/from\s+['"][^'"]*\/scripts\/wiki-screenshots\.mjs['"]/.test(source),
      `${name} must not import the orchestrator — a Chromium boot in npm test is what D-08 forbids`,
    );
    assert.ok(!/from\s+['"]@playwright/.test(source), `${name} must not import Playwright`);
    assert.ok(!/\bchromium\.launch\b/.test(source), `${name} must not launch a browser`);
  }
});

test('WIKI-10: the capture script boots a throwaway loopback instance that cannot reach real data', () => {
  const code = codeOnly(read(ORCHESTRATOR));

  assert.match(code, /fs\.mkdtempSync\(path\.join\(os\.tmpdir\(\),\s*'wiki-shots-'\)\)/, 'a fresh temp DATA_DIR per run (T-136-09)');
  assert.match(code, /const HOST = '127\.0\.0\.1'/, 'the instance binds loopback only (T-136-07)');
  assert.match(code, /DB_URL: ''/, 'DB_URL is neutralised — it outranks DB_PATH (CR-01)');
  assert.match(code, /DB_PATH: path\.join\(dataDir, 'projects\.db'\)/, 'the database is forced inside the temp dir (T-136-09)');
  assert.ok(!/\.\.\.process\.env/.test(code), 'the child env is an allowlist, never a spread of the operator shell');
  assert.match(code, /const CHILD_ENV_PASSTHROUGH = \[[^\]]*'PATH'/, 'only PATH/HOME/TMPDIR are passed through');
  assert.ok(!/fullPage\s*:/.test(code), 'one full-viewport shot, never a fullPage capture (D-03/D-09)');
  assert.match(code, /fs\.rmSync\(runtime\.dataDir/, 'the temp dir is removed on the normal path');
  assert.match(code, /process\.on\('exit'/, 'an exit backstop removes the temp dir whatever ends the process');
});

test('WIKI-10: no private datum is baked into the capture script or the manifest', () => {
  for (const file of [ORCHESTRATOR, MANIFEST]) {
    const code = codeOnly(read(file));
    assert.ok(!/(ADMIN_PASSWORD|MASTER_KEY)\s*=\s*['"]/.test(code), `${path.basename(file)}: no literal credential`);
    assert.ok(!/psk_live_[A-Za-z0-9]/.test(code), `${path.basename(file)}: no API key`);
    assert.ok(!/\/home\/|\/Users\//.test(code), `${path.basename(file)}: no absolute home path`);

    const emails = code.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    for (const email of emails) {
      assert.ok(email.endsWith('@projectsstudio.com'), `${path.basename(file)}: "${email}" is outside the fictional seed domain`);
    }
  }

  const orchestrator = read(ORCHESTRATOR);
  assert.match(orchestrator, /const ADMIN_PASSWORD = randomBytes\(18\)/, 'the admin password is generated per run');
  assert.match(orchestrator, /const MASTER_KEY = randomBytes\(32\)/, 'the master key is generated per run');
});

test('WIKI-11: no annotation coordinate is typed by hand', () => {
  const manifest = read(MANIFEST);
  const viewportBlock = manifest.slice(manifest.indexOf('export const VIEWPORT'), manifest.indexOf('export const SHOTS'));
  const declarations = manifest.replace(viewportBlock, '');
  assert.ok(!/\b(x|y|cx|cy|left|top)\s*:\s*-?\d/.test(declarations), 'the manifest declares selectors, never coordinates');

  const orchestrator = codeOnly(read(ORCHESTRATOR));
  assert.ok(!/\b(x|y|cx|cy)\s*:\s*-?\d/.test(orchestrator), 'the orchestrator derives every coordinate from a measured box');
  assert.match(orchestrator, /\.boundingBox\(\)/, 'boxes come from locator.boundingBox() (D-04)');

  const overlay = read(OVERLAY);
  assert.match(overlay, /export const OVERLAY_PAD = \d+;/, 'the only geometry constant is padding');
  assert.match(overlay, /export const BADGE_RADIUS = \d+;/, 'and the badge radius');
  assert.ok(!/\b(?:const|let)\s+(?:x|y|cx|cy)\s*=\s*-?\d/.test(overlay), 'no hardcoded position in the overlay');
});

test('WIKI-11: every committed PNG carries the annotation red in its pixels', () => {
  /* The fence proves a PNG exists at 2880×1800 and is not blank. It cannot
     tell an annotated capture from a clean one, which is exactly the claim
     WIKI-11 makes. Decode the committed pixels and look for the overlay's
     stroke/fill colour (#e11d2a) — thousands of exact pixels per frame. */
  const RED = { r: 0xe1, g: 0x1d, b: 0x2a };
  const MIN_RED_PIXELS = 1000; // measured floor is 8 919; a clean capture has 0

  for (const shot of SHOTS) {
    const png = decodePng(fs.readFileSync(path.join(ASSETS, `${shot.slug}.png`)));
    assert.equal(png.width, VIEWPORT.width * VIEWPORT.deviceScaleFactor, `${shot.slug}: width`);
    assert.equal(png.height, VIEWPORT.height * VIEWPORT.deviceScaleFactor, `${shot.slug}: height`);

    let exact = 0;
    for (let i = 0; i < png.pixels.length; i += png.bpp) {
      if (png.pixels[i] === RED.r && png.pixels[i + 1] === RED.g && png.pixels[i + 2] === RED.b) exact += 1;
    }

    assert.ok(exact >= MIN_RED_PIXELS, `${shot.slug}.png carries ${exact} annotation-red pixel(s) — the overlay did not land in the committed file`);
  }
});

test('WIKI-12: the committed visual record covers every manifest capture', () => {
  /* Two records, one contract. `136-VISUAL-REVIEW.md` covers the twelve
     captures the milestone shipped; `…-ROUND2.md` covers the seven added after
     the documentation read-through. They are kept apart because each is a
     faithful account of the round that produced it, and joined here because
     the manifest is one inventory: a capture recorded in NEITHER file is an
     unverified image, and this assertion is what makes that true. */
  const RECORDS = ['136-VISUAL-REVIEW.md', '136-VISUAL-REVIEW-ROUND2.md'].map(name => ({
    name,
    text: read(path.join(PHASE, name)),
  }));

  /* The summary table is the machine-readable half of D-12: one row per slug,
     expected vs observed badge counts, a verdict. */
  const rowOf = text =>
    text
      .split('\n')
      .filter(line => /^\|\s*[a-z0-9-]+\s*\|\s*\d+\s*\|\s*\d+\s*\|/.test(line))
      .map(line => line.split('|').map(cell => cell.trim()));

  const rows = RECORDS.flatMap(record => rowOf(record.text));

  assert.deepEqual(
    rows.map(columns => columns[1]).sort(),
    SHOTS.map(shot => shot.slug).sort(),
    'exactly one record row per manifest capture — an unrecorded image is an unverified one',
  );
  assert.equal(new Set(rows.map(columns => columns[1])).size, rows.length, 'no slug is recorded twice');

  for (const columns of rows) {
    const slug = columns[1];
    const shot = SHOTS.find(entry => entry.slug === slug);
    assert.ok(shot, `${slug}: record row names a declared capture`);
    assert.equal(Number(columns[2]), shot.targets.length, `${slug}: badges expected matches the manifest targets`);
    assert.equal(Number(columns[3]), shot.targets.length, `${slug}: badges observed matches what was expected`);
    assert.ok(['OK', 'CORRECTED'].includes(columns[6]), `${slug}: verdict "${columns[6]}" is OK or CORRECTED (a FAIL means the page was not shipped)`);
  }

  for (const record of RECORDS) {
    const count = key => Number((record.text.match(new RegExp(`^${key}:\\s*(\\d+)`, 'm')) || [])[1]);
    const own = rowOf(record.text);
    assert.equal(count('inspected'), own.length, `${record.name}: the record claims to have inspected every capture it lists`);
    assert.equal(count('total'), own.length, `${record.name}: total and the summary table agree`);
    assert.equal(count('fail'), 0, `${record.name}: no capture failed its vision pass`);
    const correctedRows = own.filter(columns => columns[6] === 'CORRECTED').length;
    assert.equal(correctedRows, count('corrected'), `${record.name}: the summary table and the frontmatter agree on how many rows were corrected`);
    assert.ok(record.text.includes('## Privacy sweep'), `${record.name}: the record carries the per-slug privacy sweep`);
  }

  assert.equal(rows.length, SHOTS.length, 'the two records together are exactly the manifest');

  /* The verdict lines are the human-readable half: each one states its own
     count, so a capture added without a review cannot hide behind a stale
     sentence. */
  const [round1, round2] = RECORDS.map(record => record.text);
  assert.ok(
    round1.includes('WIKI-12: satisfied — twelve images inspected, 4 corrected, 8 clean'),
    'the round-1 verdict line agrees with its frontmatter counts',
  );
  assert.ok(
    round2.includes('WIKI-12: satisfied — seven images inspected, 3 corrected, 4 clean'),
    'the round-2 verdict line agrees with its frontmatter counts',
  );
  assert.ok(round1.includes('## Known non-determinism'), 'the round-1 record states what does and does not vary between runs');
  assert.ok(round2.includes('## Known non-determinism'), 'the round-2 record states what does and does not vary between runs');
});

test('WIKI-11: the arrow deferral is recorded, and nothing claims arrows exist', () => {
  /* WIKI-11's literal text names arrows; D-05 (owner-approved, before
     planning) shipped red boxes plus numbered badges and deferred them. The
     deferral must be on the record — and no shipped artefact may promise an
     annotation the PNGs do not contain. */
  const context = read(path.join(PHASE, '136-CONTEXT.md'));
  assert.match(context, /Directional arrows/, 'the deferral is named in the phase context');
  assert.match(context, /deferred rather than silently dropped/, 'and stated as a deferral, not a silent omission');

  const overlay = codeOnly(read(OVERLAY));
  for (const construct of ['marker-end', '<polygon', '<line', '<path', 'arrowhead']) {
    assert.ok(!overlay.includes(construct), `the overlay draws no ${construct}`);
  }
  assert.ok(!/\barrows?\b/i.test(overlay), 'the overlay code never mentions an arrow');

  for (const lang of ['en', 'fr']) {
    for (const name of fs.readdirSync(path.join(WIKI, lang)).filter(file => file.endsWith('.md'))) {
      const text = read(path.join(WIKI, lang, name));
      assert.ok(!/\barrows?\b|flèches?/i.test(text), `${lang}/${name} must not promise arrows the committed PNGs do not contain`);
    }
  }
});
