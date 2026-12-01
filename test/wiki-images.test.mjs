/* Wiki image rendering (136-01): a markdown image line becomes a <figure>
   with a linked full-resolution image and an ordered-list legend inside
   <figcaption> (D-05/D-11). Pure renderer suite — no server, no corpus. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderMarkdown } from '../src/core/wiki-md.js';

test('image line plus ordered list renders one figure with a figcaption legend', () => {
  const body = ['![Board view](assets/board.png)', '', '1. Open the board', '2. Filter the tasks', '3. Save the view'].join('\n');
  const html = renderMarkdown(body, { lang: 'en' });

  assert.ok(html.includes('<figure>'), 'a figure is emitted');
  assert.ok(html.includes('<a href="/wiki/assets/board.png">'), 'the image links to the full-resolution asset');
  assert.ok(html.includes('<img src="/wiki/assets/board.png" alt="Board view"'), 'the img src is rewritten into the wiki namespace');
  assert.ok(html.includes('<figcaption>'), 'the legend lives in a figcaption');
  assert.equal((html.match(/<li>/g) || []).length, 3, 'all three legend items render');
  assert.ok(!html.includes('<p>!'), 'the literal ! never leaks as text');
});
