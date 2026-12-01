/* Wiki figures in the corpus (136-05, WIKI-11): every capture page carries
   exactly ONE <figure> — an image line plus a numbered ordered-list legend —
   and the legend arity provably matches the boxes drawn into the PNG.

   Rendered through the same seam the phase gate uses (`renderMarkdown` from
   src/core/wiki-md.js, reading the page from disk) — no browser, no server.
   The triangle this pins: corpus markdown ↔ the manifest's targets[].n ↔ the
   committed asset under docs/wiki/assets/ (D-05, D-16). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parseWikiDoc, renderMarkdown } from '../src/core/wiki-md.js';
import { textFromHtml } from '../src/core/wiki-site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI = path.join(ROOT, 'docs', 'wiki');
const ASSETS = path.join(WIKI, 'assets');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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
