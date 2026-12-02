/* Wiki image rendering (136-01): a markdown image line becomes a <figure>
   with a linked full-resolution image and an ordered-list legend inside
   <figcaption> (D-05/D-11). Pure renderer suite — no server, no corpus.

   The image rule is the first place owner-editable markdown can produce a
   resource load, so the matrix below pins the whitelist, the escaping and the
   traversal rejections rather than trusting the happy path alone. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderMarkdown } from '../src/core/wiki-md.js';

const render = body => renderMarkdown(body, { lang: 'en' });

test('image line plus ordered list renders one figure with a figcaption legend', () => {
  const body = ['![Board view](assets/board.png)', '', '1. Open the board', '2. Filter the tasks', '3. Save the view'].join('\n');
  const html = render(body);

  assert.ok(html.includes('<figure>'), 'a figure is emitted');
  assert.ok(html.includes('<a href="/wiki/assets/board.png">'), 'the image links to the full-resolution asset');
  assert.ok(html.includes('<img src="/wiki/assets/board.png" alt="Board view"'), 'the img src is rewritten into the wiki namespace');
  assert.ok(html.includes('<figcaption>'), 'the legend lives in a figcaption');
  assert.equal((html.match(/<li>/g) || []).length, 3, 'all three legend items render');
  assert.ok(!html.includes('<p>!'), 'the literal ! never leaks as text');
});

test('absolute /wiki/assets form is accepted unchanged', () => {
  const html = render('![Board view](/wiki/assets/board.png)');
  assert.ok(html.includes('<img src="/wiki/assets/board.png" alt="Board view"'), 'absolute src passes through');
  assert.ok(!html.includes('/wiki/wiki/'), 'the prefix is never doubled');
});

test('foreign schemes never reach an img src and the alt survives as text', () => {
  const hostile = ['![x](javascript:alert(1))', '![x](data:image/svg+xml;base64,PHN2Zz4=)', '![x](https://evil.example/t.png)', '![x](//evil.example/t.png)'];
  for (const line of hostile) {
    const html = render(line);
    assert.ok(!html.includes('<img'), `no img for ${line}`);
    assert.ok(html.includes('x'), `alt text stays visible for ${line}`);
    assert.ok(!/javascript:|data:|https?:|\/\/evil/.test(html), `no scheme leaks for ${line}`);
  }
});

test('traversal, nesting and non-raster extensions never reach an img src', () => {
  const rejected = ['![x](assets/../../server.js)', '![x](assets/a/b.png)', '![x](assets/..%2Fserver.js)', '![x](assets/x.svg)'];
  for (const line of rejected) {
    const html = render(line);
    assert.ok(!html.includes('<img'), `no img for ${line}`);
    assert.ok(html.includes('wiki-bad-link'), `rejection is visible for ${line}`);
  }
});

test('alt text is HTML-escaped exactly once on the block path', () => {
  const html = render('![<img src=x onerror=alert(1)>](assets/x.png)');
  assert.ok(html.includes('alt="&lt;img src=x onerror=alert(1)&gt;"'), 'hostile alt is escaped into the attribute');
  assert.ok(!html.includes('<img src=x'), 'the hostile tag never reaches the DOM');

  const amped = render('![A & B](assets/x.png)');
  assert.ok(amped.includes('alt="A &amp; B"'), 'an ampersand is escaped once');
  assert.ok(!amped.includes('&amp;amp;'), 'never double-escaped');
});

test('inline image mid-sentence renders an img and drops the literal !', () => {
  const html = render('See ![inline](assets/i.png) mid-sentence.');
  assert.equal(html, '<p>See <img src="/wiki/assets/i.png" alt="inline"> mid-sentence.</p>');
});

test('inline alt never leaks a keep() sentinel — markup in alt degrades to plain text', () => {
  /* The inline image rule runs AFTER the code/bold/italic passes, so its alt
     capture can hold a \u0000N\u0000 token. Published verbatim the browser
     renders `alt="\uFFFD0\uFFFD alt"` (WR-01). Both paths must produce the
     same plain alt text for the same source. */
  const bold = render('See ![**bold** alt](assets/a.png) here.');
  assert.equal(bold, '<p>See <img src="/wiki/assets/a.png" alt="bold alt"> here.</p>');
  assert.ok(!bold.includes('\u0000'), 'no sentinel survives into the html');

  const code = render('See ![`x` y](assets/a.png) here.');
  assert.equal(code, '<p>See <img src="/wiki/assets/a.png" alt="x y"> here.</p>');

  /* IN-02: the block path must agree with the inline path. */
  assert.ok(render('![**bold** alt](assets/a.png)').includes('alt="bold alt"'), 'block and inline alt agree');
});

test('alt text containing brackets still renders a figure (IN-04)', () => {
  const inline = render('See ![a [b] c](assets/a.png) here.');
  assert.equal(inline, '<p>See <img src="/wiki/assets/a.png" alt="a [b] c"> here.</p>');

  const block = render('![The [Beta] board](assets/beta.png)');
  assert.ok(block.includes('<img src="/wiki/assets/beta.png" alt="The [Beta] board"'), 'one level of nested brackets is accepted');
});

test('image names are lower-case only, matching the kebab-case contract (IN-01)', () => {
  /* The /wiki/assets route is case-sensitive, so `Board.PNG` would 404 where
     the dead-link fallback is at least visible text. */
  assert.ok(render('![x](assets/Board.PNG)').includes('wiki-bad-link'), 'uppercase extension is rejected');
  assert.ok(render('![x](assets/board.PNG)').includes('wiki-bad-link'), 'uppercase extension is rejected');
});

test('a single blank line still joins the legend to the figure', () => {
  const html = render(['![Board view](assets/board.png)', '', '1. One', '2. Two'].join('\n'));
  assert.ok(html.includes('<figcaption>'), 'one blank line is tolerated');
});

test('a two-paragraph gap leaves a bare figure with no figcaption', () => {
  const html = render(['![Board view](assets/board.png)', '', '', '1. One', '2. Two'].join('\n'));
  assert.ok(html.includes('<figure>'), 'the figure still renders');
  assert.ok(!html.includes('<figcaption>'), 'a detached list is not a legend');
  assert.ok(html.includes('<ol>'), 'the list renders on its own');
});

test('an unordered list after an image is not a legend', () => {
  const html = render(['![Board view](assets/board.png)', '', '- One', '- Two'].join('\n'));
  assert.ok(html.includes('<figure>'), 'the figure renders');
  assert.ok(!html.includes('<figcaption>'), 'only an ordered list is a legend');
  assert.ok(html.includes('<ul>'), 'the unordered list renders on its own');
});

test('the image rule does not widen the link rule for assets/ hrefs', () => {
  const html = render('[Board](assets/x.png)');
  assert.ok(html.includes('<span class="wiki-bad-link">Board</span>'), 'an ordinary link to assets/ is still dead text');
  assert.ok(!html.includes('<img'), 'no image is invented from a link');
});
