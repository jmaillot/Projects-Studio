/* Wiki figures in the corpus (136-05, WIKI-11): every capture page carries
   exactly ONE <figure> — an image line plus a numbered ordered-list legend —
   and the legend arity provably matches the boxes drawn into the PNG.

   Rendered through the same seam the phase gate uses (`renderMarkdown` from
   src/core/wiki-md.js, reading the page from disk) — no browser, no server.
   The triangle this pins: corpus markdown ↔ the manifest's targets[].n ↔ the
   committed asset under docs/wiki/assets/ (D-05, D-16).

   A mismatch here means the PNG shows box 3 labelled "Save" while the caption
   says "History" — the failure T-136-15 exists to prevent. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parseWikiDoc, renderMarkdown } from '../src/core/wiki-md.js';
import { textFromHtml } from '../src/core/wiki-site.js';
import { SHOTS } from '../scripts/wiki-screenshots.manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const ASSETS = path.join(WIKI, 'assets');
const LANGS = ['en', 'fr'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/* The three external scripts the wiki shell loads (src/core/wiki-site.js:248-250).
   Anything else reaching a rendered page is client machinery nobody reviewed. */
const WIKI_SCRIPTS = ['/wiki/boot.js', '/wiki/search.js', '/wiki/nav.js'];

const SLUGS = SHOTS.map(s => s.slug).sort();

/* Page body → rendered HTML fragment, through the real renderer. */
function renderPageBody(lang, slug) {
  const raw = fs.readFileSync(path.join(WIKI, lang, `${slug}.md`), 'utf8');
  const doc = parseWikiDoc(raw);
  assert.ok(doc, `${lang}/${slug}.md must parse under the locked front-matter schema`);
  return renderMarkdown(doc.body, { lang });
}

/* The single <figure> a page carries. Throws rather than returning '' so a
   missing figure can never be mistaken for a figure with no caption. */
function onlyFigure(html, label) {
  const figures = html.match(/<figure>[\s\S]*?<\/figure>/g) || [];
  assert.equal(figures.length, 1, `${label}: exactly one <figure> (D-03 — a second image fails this test)`);
  return figures[0];
}

function figcaptionOf(figure, label) {
  const caps = figure.match(/<figcaption>[\s\S]*?<\/figcaption>/g) || [];
  assert.equal(caps.length, 1, `${label}: the figure carries exactly one <figcaption>`);
  return caps[0];
}

function legendItems(caption) {
  return caption.match(/<li>[\s\S]*?<\/li>/g) || [];
}

test('projects-and-views: one figure, one linked image, a three-item legend that is real text', () => {
  const html = renderPageBody('en', 'projects-and-views');
  const figure = onlyFigure(html, 'en/projects-and-views');

  assert.equal((html.match(/<img src="\/wiki\/assets\/projects-and-views\.png"/g) || []).length, 1, 'one img, served from the wiki assets namespace');
  assert.equal((html.match(/<a href="\/wiki\/assets\/projects-and-views\.png"/g) || []).length, 1, 'the image links to the full-resolution asset (D-11)');

  const caption = figcaptionOf(figure, 'en/projects-and-views');
  assert.ok(caption.includes('<ol>'), 'the legend is an ordered list inside the figcaption');
  assert.equal(legendItems(caption).length, 3, 'the manifest declares three targets for this shot');

  const text = textFromHtml(figure);
  assert.ok(text.includes('View tabs'), 'the legend is searchable text, not pixels');
  assert.ok(text.includes('A task card'), 'the legend is searchable text, not pixels');

  const asset = path.join(ASSETS, 'projects-and-views.png');
  assert.ok(fs.existsSync(asset), 'docs/wiki/assets/projects-and-views.png exists (136-04 wrote it)');
  assert.deepEqual(fs.readFileSync(asset).subarray(0, 8), PNG_SIGNATURE, 'the asset starts with the PNG signature');
});

test('coverage: exactly the nineteen capture pages carry a figure, in both languages', () => {
  for (const lang of LANGS) {
    const withFigures = fs
      .readdirSync(path.join(WIKI, lang))
      .filter(f => f.endsWith('.md'))
      .map(f => f.slice(0, -3))
      .filter(slug => renderPageBody(lang, slug).includes('<figure>'))
      .sort();
    assert.deepEqual(withFigures, SLUGS, `${lang}: the figure-bearing page set must be EXACTLY the manifest slugs`);
  }
});

test('one figure per page: the linked image, the caption and its ordered list', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const label = `${lang}/${slug}`;
      const html = renderPageBody(lang, slug);
      const figure = onlyFigure(html, label);

      assert.equal((html.match(new RegExp(`<img src="/wiki/assets/${slug}\\.png"`, 'g')) || []).length, 1, `${label}: one <img> for assets/${slug}.png`);
      assert.equal(
        (html.match(new RegExp(`<a href="/wiki/assets/${slug}\\.png"`, 'g')) || []).length,
        1,
        `${label}: the image links to the full-resolution asset`,
      );
      assert.equal((html.match(/<img /g) || []).length, 1, `${label}: no second image anywhere on the page (D-03)`);

      const caption = figcaptionOf(figure, label);
      assert.ok(caption.includes('<ol>'), `${label}: the legend is an ordered list inside the figcaption`);
    }
  }
});

test('legend arity: item count equals the manifest target count, and FR equals EN', () => {
  for (const shot of SHOTS) {
    const expected = shot.targets.length;
    const counts = {};
    for (const lang of LANGS) {
      const label = `${lang}/${shot.slug}`;
      const caption = figcaptionOf(onlyFigure(renderPageBody(lang, shot.slug), label), label);
      counts[lang] = legendItems(caption).length;
      assert.equal(counts[lang], expected, `${label}: ${counts[lang]} legend item(s) but the PNG draws ${expected} box(es)`);
    }
    assert.equal(counts.fr, counts.en, `${shot.slug}: the French legend must have the same item count as the English one`);
  }
});

test('legend text tracks the manifest label, item by item (EN)', () => {
  /* The label IS the legend's leading phrase. Without this assertion the
     manifest's labels are dead data: swap two legend sentences in the corpus
     and every other test here stays green, while the PNG shows box 3 on the
     save button and the caption calls it history (WR-07). French legends are
     translations, so this compares English only. */
  for (const shot of SHOTS) {
    const label = `en/${shot.slug}`;
    const items = legendItems(figcaptionOf(onlyFigure(renderPageBody('en', shot.slug), label), label));
    shot.targets.forEach((target, i) => {
      const text = textFromHtml(items[i]).replace(/\s+/g, ' ').trim().toLowerCase();
      const anchor = target.label.replace(/\s+/g, ' ').trim().toLowerCase();
      assert.ok(text.startsWith(anchor), `${label} #${target.n}: legend says "${text.slice(0, 70)}" but the manifest label is "${anchor}"`);
    });
  }
});

test('assets both ways: every figure resolves to a file, and no PNG is an orphan', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const file = path.join(ASSETS, `${slug}.png`);
      assert.ok(fs.existsSync(file), `${lang}/${slug}: the figure src must resolve to docs/wiki/assets/${slug}.png`);
      assert.deepEqual(fs.readFileSync(file).subarray(0, 8), PNG_SIGNATURE, `${lang}/${slug}: the asset starts with the PNG signature`);
    }
  }

  const referenced = new Set();
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      for (const m of renderPageBody(lang, slug).matchAll(/<img src="\/wiki\/assets\/([a-z0-9-]+\.png)"/g)) referenced.add(m[1]);
    }
  }
  const onDisk = fs
    .readdirSync(ASSETS)
    .filter(f => f.endsWith('.png'))
    .sort();
  assert.deepEqual([...referenced].sort(), onDisk, 'every committed PNG must be referenced by a page — no orphan can survive a rename');
});

test('no client-side machinery: the figure is inert markup and the page loads only the three wiki scripts', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const label = `${lang}/${slug}`;
      const html = renderPageBody(lang, slug);
      const figure = onlyFigure(html, label);

      for (const src of html.matchAll(/<script([^>]*)>/g)) {
        const tag = src[0];
        assert.ok(
          WIKI_SCRIPTS.some(s => tag.includes(`src="${s}"`)),
          `${label}: unexpected script ${tag} — only the three external wiki scripts may load (CSP script-src 'self')`,
        );
      }
      assert.ok(!/<script/i.test(figure), `${label}: the figure carries no script`);
      assert.ok(!/onclick|data-lightbox/i.test(figure), `${label}: no lightbox, no inline handler (D-11)`);
      assert.ok(!/style="/i.test(figure), `${label}: no inline style on the figure`);
    }
  }
});

test('text-searchability: the first legend item is real page text, not rasterised', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const label = `${lang}/${slug}`;
      const figure = onlyFigure(renderPageBody(lang, slug), label);
      const first = textFromHtml(legendItems(figcaptionOf(figure, label))[0]);
      assert.ok(first.length > 3, `${label}: the first legend item is non-empty`);
      assert.ok(textFromHtml(figure).includes(first), `${label}: "${first}" must survive tag-stripping (a caption baked into the PNG would vanish)`);
    }
  }
});
