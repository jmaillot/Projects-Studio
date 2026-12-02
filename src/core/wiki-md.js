/* =====================================================================
   WIKI-MD (135-01) — the wiki corpus renderer. Pure, dependency-free:
   markdown text in, HTML string out. A sibling of template-md.js, NOT
   an extension of it — parseTemplateMarkdown's behavior is test-pinned
   and stays byte-untouched; only the flat front-matter approach is
   ported here (template-md.js:44-58 → parseWikiDoc below, schema
   mirrored from test/wiki-structure.test.mjs:19-39).

   Rendered construct set = exactly what Phase 134 wrote into the
   corpus (verified: 26 table files, 30 fenced files across 9 languages,
   0 images, 0 real inline HTML, 6 provenance comments, unicode FR
   anchors). Anything outside this set falls back to plain paragraphs.

   Discipline: ESCAPE-THEN-TAG. Every text run is HTML-escaped first
   (including literal `<your-host>` / `<instance>` placeholders, which
   are text, never tags), then allowed tags are injected around
   tokenized spans. Nothing in the corpus is ever interpreted as HTML.

   Anchors follow GitHub's slug algorithm because the corpus was
   authored against it: lowercase, strip punctuation keeping unicode
   letters/digits/hyphens, spaces → `-` ("Labels — Writing" →
   `labels--writing`, "Équipes" → `équipes`), deduplicated with -1/-2
   suffixes.
   ===================================================================== */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/* GitHub-compatible heading slug. Inline markup (code/bold/italic) is
   stripped before slugifying so `whoami` → whoami. */
export function slugifyHeading(text) {
  const plain = String(text || '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/\*([^*]*)\*/g, '$1')
    .replace(/(^|\W)_([^_]*)_(?=\W|$)/g, '$1$2');
  return plain
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{Pc}\s-]/gu, '')
    .replace(/\s/g, '-');
}

/* Front matter: the corpus's locked flat schema. Same naive-parser
   contract as test/wiki-structure.test.mjs — anything a naive parser
   could not read must fail (returns null, never throws). */
const REQUIRED_KEYS = ['title', 'section', 'order', 'lang', 'slug'];

export function parseWikiDoc(raw) {
  const text = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!text.startsWith('---\n')) return null;
  const end = text.indexOf('\n---', 4);
  if (end === -1) return null;
  const meta = {};
  for (const line of text.slice(4, end).split('\n')) {
    if (line.trim() === '') continue;
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!m || m[1] in meta) return null;
    meta[m[1]] = m[2].trim();
  }
  for (const key of REQUIRED_KEYS) {
    if (meta[key] === undefined || meta[key] === '') return null;
  }
  if (!/^\d+$/.test(meta.order)) return null;
  if (!/^[a-z0-9-]+$/.test(meta.slug)) return null;
  return { ...meta, order: Number(meta.order), body: text.slice(end + 4) };
}

/* --- inline pass ---------------------------------------------------- */

/* The keep() sentinel: \u0000<index>\u0000. ONE definition and one lint
   exemption — the control characters are the mechanism, not an accident. A
   shared /g literal is safe here because it is only ever used with
   String.replace, which resets lastIndex. */
// eslint-disable-next-line no-control-regex
const TOKEN_RE = /\u0000(\d+)\u0000/g;

function inlinePass(raw, lang) {
  let s = escapeHtml(raw);
  const tokens = [];
  const keep = (html) => {
    tokens.push(html);
    return '\u0000' + (tokens.length - 1) + '\u0000';
  };
  /* code spans first — their content is verbatim escaped text */
  s = s.replace(/`([^`]+)`/g, (_, c) => keep('<code>' + c + '</code>'));
  /* bold, then italic — both on already-escaped text */
  s = s.replace(/\*\*([^*]+)\*\*/g, (_, t) => keep('<strong>' + t + '</strong>'));
  s = s.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=$|[\s).,;:!?])/g, (m, pre, t) => pre + keep('<em>' + t + '</em>'));
  s = s.replace(/(^|[^\w\\])_([^_\s][^_]*?)_(?![\w])/g, (m, pre, t) => pre + keep('<em>' + t + '</em>'));
  /* Alt text is plain text, not markup: `![**Board** view](…)` must render
     `alt="Board view"`. The alt capture runs AFTER the code/bold/italic
     passes, so it can still hold a keep() sentinel; resolve each one to its
     tag-stripped text content, then drop any surviving marker. */
  const plainAlt = (value) =>
    value
      .replace(TOKEN_RE, (_, n) => String(tokens[Number(n)] ?? '').replace(/<[^>]*>/g, ''))
      .replace(/[`*_]/g, '')
      .trim();
  /* images: ![alt](src) — the block rule owns standalone image lines, so
     this only fires mid-sentence. Runs on already-escaped text, so the alt
     is injected as-is (no second escaping). The alt group accepts one level
     of nested brackets so `![a [b] c](…)` renders instead of publishing raw
     markdown (IN-04). */
  s = s.replace(/!\[((?:[^[\]]|\[[^\]]*\])*)\]\(([^)\s]+)\)/g, (m, alt, href) => {
    const src = imageSrc(href);
    const text = plainAlt(alt);
    if (!src) return keep('<span class="wiki-bad-link">' + text + '</span>');
    return keep('<img src="' + src + '" alt="' + text + '">');
  });
  /* links: [text](url) — anchors stay, sibling .md links rewrite into the
     wiki namespace, repo-relative links pass through untouched (D-01: no
     GitHub URLs are ever invented here), externals open in a new tab. */
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, href) => {
    let url = href;
    if (/^[a-z0-9-]+\.md$/i.test(url)) url = '/wiki/' + lang + '/' + url.slice(0, -3).toLowerCase();
    /* scheme whitelist: the URL field is untrusted even in a repo corpus —
       javascript:/data: and other non-http schemes render as dead text. */
    if (!/^(https?:\/\/|\/|#|mailto:)/i.test(url)) {
      return keep('<span class="wiki-bad-link">' + text + '</span>');
    }
    const external = /^https?:\/\//.test(url);
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return keep('<a href="' + url + '"' + attrs + '>' + text + '</a>');
  });
  /* Restore until stable: a token's own content can contain a token when the
     alt/link-text capture reused an earlier tokenised string. Bounded, so a
     literal sentinel in the source can never spin here. */
  for (let pass = 0; pass < 10 && s.includes('\u0000'); pass++) {
    s = s.replace(TOKEN_RE, (_, n) => tokens[Number(n)]);
  }
  return s;
}

/* --- block parsing --------------------------------------------------- */

/* HTML comments (the corpus's 6 provenance notes) are stripped from
   prose only — never inside fenced code (```markdown fences legitimately
   contain `<!-- … -->`). */
function stripComments(lines) {
  const out = [];
  let inComment = false;
  let fence = false;
  for (const line of lines) {
    /* fenced code is verbatim — comments inside ```markdown fences stay */
    if (FENCE_RE.test(line)) fence = !fence;
    if (fence) {
      out.push(line);
      continue;
    }
    if (inComment) {
      const close = line.indexOf('-->');
      if (close !== -1) {
        inComment = false;
        out.push(line.slice(close + 3));
      }
      continue;
    }
    let l = line;
    for (let guard = 0; guard < 10; guard++) {
      const open = l.indexOf('<!--');
      if (open === -1) break;
      const close = l.indexOf('-->', open + 4);
      if (close === -1) {
        l = l.slice(0, open);
        inComment = true;
        break;
      }
      l = l.slice(0, open) + l.slice(close + 3);
    }
    out.push(l);
  }
  return out;
}

const FENCE_RE = /^```(\S*)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const HR_RE = /^\s*(?:-{3,}|\*{3,})\s*$/;
const LIST_RE = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;
const IMG_RE = /^!\[((?:[^[\]]|\[[^\]]*\])*)\]\(([^)\s]+)\)$/;
const IMG_NAME_RE = /^[a-z0-9][a-z0-9-]*\.(png|webp|jpe?g|gif)$/;

/* Image href → served path, or null. Exactly two local forms are accepted
   (D-11): `assets/<name>` and `/wiki/assets/<name>`, where <name> is a flat
   kebab-case basename with a raster extension. `/`, `\`, `..`, `%`, query and
   fragment are all rejected, as are foreign schemes (`https:`, `data:`, `//`)
   and `.svg` (a same-origin script-capable surface under `img-src 'self'`).
   The flat-only rule mirrors the server's own /wiki/assets route. The name is
   lower-case only, matching the kebab-case contract: the server route is
   case-sensitive, so `Board.PNG` would 404 where a dead link is at least
   visible text. */
function imageSrc(href) {
  const m = /^(?:assets\/|\/wiki\/assets\/)(.+)$/.exec(href);
  if (!m || !IMG_NAME_RE.test(m[1])) return null;
  return '/wiki/assets/' + m[1];
}

/* Alt text for the block path, matching the inline path's plainAlt(): the same
   source line must render the same alt wherever it sits (IN-02). Markdown
   markers are dropped and the result is escaped exactly once. */
function altText(raw) {
  return escapeHtml(
    String(raw ?? '')
      .replace(/[`*_]/g, '')
      .trim(),
  );
}

const isTableRow = (l) => /^\s*\|.*\|?\s*$/.test(l) && l.includes('|');
function isSepRow(l) {
  const parts = l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');
  return parts.length > 0 && parts.every((p) => /^:?-+:?$/.test(p.trim()));
}
const rowCells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

function renderList(items, lang) {
  let idx = 0;
  const build = (level) => {
    const ordered = items[idx].ordered;
    let out = ordered ? '<ol>\n' : '<ul>\n';
    while (idx < items.length && items[idx].level === level) {
      const it = items[idx++];
      out += '<li>' + it.text;
      if (idx < items.length && items[idx].level > level) out += '\n' + build(items[idx].level);
      out += '</li>\n';
    }
    return out + (ordered ? '</ol>\n' : '</ul>\n');
  };
  return build(items[0].level);
}

/* Collect a contiguous list block starting at `start`. Returns the raw items
   (text not yet inlined) and the index of the first unconsumed line. Level
   jumps from indentation slop are normalised so nested lists cannot open deep
   holes. Shared by the list branch and the image-legend caption. */
function collectListItems(lines, start) {
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = LIST_RE.exec(lines[i]);
    if (m) {
      items.push({
        indent: m[1].length,
        level: Math.floor(m[1].length / 2),
        ordered: /\d/.test(m[2]),
        text: m[3].trim(),
      });
      i++;
      continue;
    }
    /* continuation: indented prose extends the innermost open item */
    if (/\S/.test(lines[i]) && /^\s/.test(lines[i]) && items.length) {
      items[items.length - 1].text += ' ' + lines[i].trim();
      i++;
      continue;
    }
    break;
  }
  /* normalize level jumps (indentation slop) to avoid deep holes */
  let prev = 0;
  for (const it of items) {
    it.level = Math.min(it.level, prev + 1);
    prev = it.level;
  }
  return { items, end: i };
}

function blocks(src, lang, usedIds) {
  const lines = stripComments(String(src ?? '').replace(/\r\n?/g, '\n').split('\n'));
  const html = [];
  let para = [];
  const flushPara = () => {
    if (para.length) {
      html.push('<p>' + inlinePass(para.join(' '), lang) + '</p>');
      para = [];
    }
  };
  let fence = null; /* { lang, buf } */

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (fence) {
      if (FENCE_RE.test(line)) {
        html.push(
          '<pre><code' + (fence.lang ? ' class="lang-' + fence.lang + '"' : '') + '>' +
          escapeHtml(fence.buf.join('\n')) +
          '</code></pre>',
        );
        fence = null;
      } else {
        fence.buf.push(line);
      }
      continue;
    }

    const fm = FENCE_RE.exec(line);
    if (fm) {
      flushPara();
      /* The info string is interpolated into a class attribute, so it is
         reduced to the vocabulary the corpus actually uses. A hostile fence
         (```x><img onerror=…>) must never break out of the attribute: the
         escape-then-tag invariant covers every other construct, and this is
         the one place a raw token reaches markup. */
      const lang = (fm[1] || '').replace(/[^A-Za-z0-9_+-]/g, '');
      fence = { lang: lang || null, buf: [] };
      continue;
    }

    if (line.trim() === '') {
      flushPara();
      continue;
    }

    const h = HEADING_RE.exec(line);
    if (h) {
      flushPara();
      const level = h[1].length;
      const text = h[2].trim();
      let id = slugifyHeading(text);
      if (!id) id = 's' + level + '-heading';
      if (usedIds.has(id)) {
        let n = 1;
        while (usedIds.has(id + '-' + n)) n++;
        id = id + '-' + n;
      }
      usedIds.add(id);
      html.push('<h' + level + ' id="' + id + '">' + inlinePass(text, lang) + '</h' + level + '>');
      continue;
    }

    if (HR_RE.test(line)) {
      flushPara();
      html.push('<hr>');
      continue;
    }

    if (/^\s*>/.test(line)) {
      flushPara();
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      i--;
      html.push('<blockquote>' + blocks(buf.join('\n'), lang, usedIds) + '</blockquote>');
      continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && isSepRow(lines[i + 1])) {
      flushPara();
      const aligns = rowCells(lines[i + 1]).map((p) =>
        p.startsWith(':') && p.endsWith(':') ? 'center' : p.endsWith(':') ? 'right' : p.startsWith(':') ? 'left' : null,
      );
      const cell = (c, tag, ci) => {
        const a = aligns[ci];
        const style = a ? ' style="text-align:' + a + '"' : '';
        return '<' + tag + style + '>' + inlinePass(c, lang) + '</' + tag + '>';
      };
      const head = rowCells(line);
      let t = '<div class="wiki-table-wrap"><table>\n<thead>\n<tr>' + head.map((c, ci) => cell(c, 'th', ci)).join('') + '</tr>\n</thead>\n';
      if (head.length && aligns.length && head.length !== aligns.length) {
        /* misaligned separator — pad so body columns still map sanely */
      }
      const bodyRows = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) {
        bodyRows.push(rowCells(lines[i]));
        i++;
      }
      i--;
      t += '<tbody>\n' + bodyRows.map((r) => '<tr>' + head.map((_, ci) => cell(r[ci] || '', 'td', ci)).join('') + '</tr>\n').join('') + '</tbody>\n</table></div>';
      html.push(t);
      continue;
    }

    /* image line → <figure>; an ordered list on the next line (one blank line
       allowed) is the numbered legend. Flow content, so it must be a block
       rule — emitting a <figure> from inlinePass would nest it inside <p>. */
    const img = IMG_RE.exec(line);
    if (img) {
      flushPara();
      const [, alt, href] = img;
      const src = imageSrc(href);
      if (!src) {
        /* same dead-text failure mode as a bad link — visible, not silent */
        html.push('<span class="wiki-bad-link">' + altText(alt) + '</span>');
        continue;
      }
      let caption = '';
      let j = i + 1;
      if (j < lines.length && lines[j].trim() === '') j++;
      const lm = j < lines.length ? LIST_RE.exec(lines[j]) : null;
      /* only an ORDERED list is a legend — the legend is numbered by definition */
      if (lm && /\d/.test(lm[2])) {
        const { items, end } = collectListItems(lines, j);
        if (items.length) {
          for (const it of items) it.text = inlinePass(it.text, lang);
          caption = '<figcaption>' + renderList(items, lang) + '</figcaption>';
          i = end - 1;
        }
      }
      html.push('<figure><a href="' + src + '"><img src="' + src + '" alt="' + altText(alt) + '" loading="lazy"></a>' + caption + '</figure>');
      continue;
    }

    const li = LIST_RE.exec(line);
    if (li) {
      flushPara();
      const { items, end } = collectListItems(lines, i);
      i = end - 1;
      if (items.length) {
        for (const it of items) it.text = inlinePass(it.text, lang);
        html.push(renderList(items, lang));
      }
      continue;
    }

    para.push(line.trim());
  }
  if (fence) {
    /* unclosed fence at EOF — close it rather than dropping content */
    html.push('<pre><code' + (fence.lang ? ' class="lang-' + fence.lang + '"' : '') + '>' + escapeHtml(fence.buf.join('\n')) + '</code></pre>');
  }
  flushPara();
  return html.join('\n');
}

/* Markdown body → HTML fragment. `lang` rewrites sibling `.md` links into
   `/wiki/{lang}/{slug}`. Heading ids are unique within the call. */
export function renderMarkdown(body, { lang = 'en' } = {}) {
  return blocks(String(body ?? ''), lang, new Set());
}

/* Full document: front matter + body → { meta, html } (meta = the locked
   schema with integer order; null when the document fails the schema). */
export function renderDocument(raw, opts) {
  const doc = parseWikiDoc(raw);
  if (!doc) return null;
  const { body, ...meta } = doc;
  return { meta, html: renderMarkdown(body, opts) };
}
