/* =====================================================================
    CI action supply-chain pinning guard (Phase 195, plan 195-01,
    CI-01/CI-02, SC4) — the red-first discipline: this suite was written
    and observed RED against the pre-fix workflow tree (26 mutable
    `uses:` references), THEN the workflows were pinned in place, so the
    suite cannot silently drift back to the mutable-tag posture:

    - every `uses:` reference across .github/workflows/*.yml must be
      pinned to a 40-hex lowercase commit SHA with a trailing
      `# vX.Y.Z` version comment — no mutable `@vN` remains
    - every pinned action@SHA pair must be in the EXPECTED_SHAS
      allow-list (10 resolved SHAs over 8 actions), so a wrong or
      attacker-chosen pin fails the suite
    - SC4: the `v*` tag trigger (ci.yml:6), the docker-publish tag gate
      (ci.yml:136), and the workflow permissions blocks are unchanged
    - the scanner skips full-line comments and YAML block scalars
      (run: | / run: >, whose headers may carry the full indicator set
      `|2-` / `|-2` / `|+2` and a trailing `# comment`) and fails CLOSED
      on a split/multi-line `uses:` scalar (a `uses:` line with no
      same-line value produces a hit with an empty raw ref, so
      pinViolations reports it) — a mutable multi-line value or shell
      text cannot bypass the guard
    - the `# vX.Y.Z` version comment is a THREE-PART FORM CHECK ONLY: it is
      not cross-checked against the pinned SHA (195-REVIEW IN-02) — a
      cross-major SHA swap within one action's EXPECTED_SHAS set would pass
      the comment check; that limitation is documented, not enforced
    - the scanner recognizes BOTH block-style and single-line flow-style
      `uses` mappings — including the WR-04 whitespace-before-colon
      (`uses : ...`) and quoted-key (`"uses": ...`) spellings in block style,
      and `{ uses: actions/... }` flow mappings (with optional quoted or
      spaced keys and multiple flow entries). Multi-line YAML flow mappings
      remain a documented not-enforced limitation (the scanner is line-based;
      a flow mapping split across lines is not parsed).
   ===================================================================== */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORKFLOW_DIR = join(ROOT, '.github', 'workflows');
const WORKFLOW_FILES = ['ci.yml', 'd89-proof.yml', 'pages.yml'];

/* 195-RESEARCH Pinned SHA Map — resolved 2026-12-19 via git ls-remote +
   GitHub REST API; all tags lightweight (commit SHA directly). Keyed by
   action so a SHA allowed for one action cannot be reused by another. */
const EXPECTED_SHAS = new Map([
  ['actions/checkout', new Set(['3d3c42e5aac5ba805825da76410c181273ba90b1', '11d5960a326750d5838078e36cf38b85af677262'])],
  ['actions/setup-node', new Set(['8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce', '49933ea5288caeca8642d1e84afbd3f7d6820020'])],
  ['actions/upload-artifact', new Set(['cf430e030ddbb5b0abf93d22962f4752f3646cd9'])],
  ['actions/upload-pages-artifact', new Set(['56afc609e74202658d3ffba0e8f6dda462b719fa'])],
  ['actions/deploy-pages', new Set(['d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e'])],
  ['docker/login-action', new Set(['c94ce9fb468520275223c153574b00df6fe4bcc9'])],
  ['docker/metadata-action', new Set(['c299e40c65443455700f0fdfc63efafe5b349051'])],
  ['docker/build-push-action', new Set(['10e90e3645eae34f1e60eeb005ba3a3d33f178e8'])],
]);

/* 196 WR-04: valid YAML spellings of the `uses` key — optional whitespace
   before the mapping-value indicator and optional single/double-quoted keys.
   BLOCK_HEADER anchors on `(?:^|\s)` rather than `\b`: `\b` before a quoted
   key preceded by whitespace fails to match `  - "run": |` (the boundary
   sits before `"` but the key itself never starts the match), while the
   `(?:^|\s)` form covers bare, spaced and quoted headers alike. Flow-style
   `{ uses: ... }` mappings on a single line are scanned by scanFlowUses;
   multi-line flow mappings remain a documented not-enforced limitation (see
   the suite header). */
const USES_LINE = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*(.+?)\s*$/;
const USES_SPLIT = /^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s*$/;
const BLOCK_HEADER = /(?:^|\s)(?:"run"|'run'|run|"script"|'script'|script)\s*:\s*[|>](?:[1-9][-+]?|[-+][1-9]?)?\s*(?:#.*)?$/;

/* Flow-style `uses` extraction (196 WR-04 follow-up, closed in the v3.31
   debt pass): walk a line outside quotes, tracking flow-mapping `{ ... }`
   contexts and sequence/comment boundaries, and return the raw value of
   every `uses` key inside a flow mapping. Handles bare/quoted/spaced keys,
   multiple flow entries (`{ name: x, uses: ... }`), nested flow mappings,
   quoted values, and ignores braces inside quoted scalars or trailing
   comments. Single-line only (line-based scanner); block scalars/comments
   are filtered by scanUsesLines before this is called. */
function scanFlowUses(line) {
  const hits = [];
  const n = line.length;
  const stack = []; // one entry per open flow `{`, with expectKey state
  let bracketDepth = 0;
  let quote = null;
  const skipSpaces = j => {
    while (j < n && /\s/.test(line[j])) j++;
    return j;
  };
  let i = 0;
  while (i < n) {
    const ch = line[i];
    if (quote) {
      if (quote === "'" && ch === "'" && line[i + 1] === "'") {
        i += 2;
        continue;
      }
      if (quote === '"' && ch === '\\' && i + 1 < n) {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    const expectFlowKey = stack.length > 0 && stack[stack.length - 1].expectKey && bracketDepth === 0;
    if ((ch === "'" || ch === '"') && !expectFlowKey) {
      quote = ch;
      i++;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) break; // comment to end of line
    if (ch === '{') {
      const before = line.slice(0, i).trimEnd();
      const prev = before[before.length - 1];
      const flowStart = before === '' || prev === '-' || prev === ':' || prev === '[' || prev === '{' || prev === ',';
      if (flowStart) stack.push({ expectKey: true });
      i++;
      continue;
    }
    if (ch === '}') {
      if (stack.length > 0) stack.pop();
      i++;
      continue;
    }
    if (ch === '[') {
      bracketDepth++;
      i++;
      continue;
    }
    if (ch === ']') {
      if (bracketDepth > 0) bracketDepth--;
      i++;
      continue;
    }
    if (ch === ',' && stack.length > 0 && bracketDepth === 0) {
      stack[stack.length - 1].expectKey = true;
      i++;
      continue;
    }
    if (stack.length > 0 && stack[stack.length - 1].expectKey) {
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      let key = '';
      const keyStart = i;
      if (ch === "'" || ch === '"') {
        const q = ch;
        i++;
        while (i < n) {
          if (q === "'" && line[i] === "'" && line[i + 1] === "'") {
            key += "'";
            i += 2;
            continue;
          }
          if (q === '"' && line[i] === '\\' && i + 1 < n) {
            key += line[i + 1];
            i += 2;
            continue;
          }
          if (line[i] === q) {
            i++;
            break;
          }
          key += line[i++];
        }
      } else {
        while (i < n && !/[\s:,{}\[\]]/.test(line[i])) key += line[i++];
      }
      const afterKey = skipSpaces(i);
      if (line[afterKey] === ':') {
        if (key === 'uses') {
          i = skipSpaces(afterKey + 1);
          let raw = '';
          let vq = null;
          let depthBrace = 0;
          let depthBracket = 0;
          while (i < n) {
            const c = line[i];
            if (vq) {
              raw += c;
              if (vq === "'" && c === "'" && line[i + 1] === "'") {
                raw += line[i + 1];
                i += 2;
                continue;
              }
              if (vq === '"' && c === '\\' && i + 1 < n) {
                raw += line[i + 1];
                i += 2;
                continue;
              }
              if (c === vq) vq = null;
              i++;
              continue;
            }
            if (c === "'" || c === '"') {
              vq = c;
              raw += c;
              i++;
              continue;
            }
            if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) break;
            if (c === '{') depthBrace++;
            if (c === '}') {
              if (depthBrace === 0) break;
              depthBrace--;
            }
            if (c === '[') depthBracket++;
            if (c === ']' && depthBracket > 0) depthBracket--;
            if (c === ',' && depthBrace === 0 && depthBracket === 0) break;
            raw += c;
            i++;
          }
          hits.push(raw.trim());
          stack[stack.length - 1].expectKey = false;
          continue;
        }
        stack[stack.length - 1].expectKey = false;
        i = afterKey + 1;
        continue;
      }
      if (i === keyStart) i++;
      continue;
    }
    i++;
  }
  return hits;
}

/* Pure scanner: collect `{ file, lineNo, raw }` for every `uses:` mapping
   line (block-style and single-line flow-style). Tracks YAML block-scalar
   indentation for `run: |` / `run: >` headers (state is local per call);
   skips full-line comments and lines inside a block scalar — shell text
   cannot smuggle a pin past the guard. */
function scanUsesLines(text, file = '<fixture>') {
  const hits = [];
  let blockIndent = -1; // indentation of a `run: |` / `run: >` header, if inside one
  text.split('\n').forEach((line, i) => {
    const lineNo = i + 1;
    const indent = line.match(/^\s*/)[0].length;
    // WR-01: the YAML key column for an inline sequence-item mapping
    // (`- run: |`) sits past the dash; block-scalar content and sibling keys
    // of the same step indent to that key column, not to the dash column.
    const seqMatch = line.match(/^(\s*)(-\s+)?/);
    const keyIndent = seqMatch[1].length + (seqMatch[2] ? seqMatch[2].length : 0);
    // WR-01: block-scalar termination runs BEFORE the comment early-return,
    // so a dedented comment closes the block and then normal comment
    // skipping applies to it.
    if (blockIndent >= 0) {
      if (line.trim() !== '' && indent <= blockIndent) blockIndent = -1;
      else return; // inside a block scalar — not a YAML mapping
    }
    if (/^\s*#/.test(line)) return; // full-line comment
    // 196 WR-03: block-scalar headers accept the full indicator set and an
    // optional trailing comment (`|`, `>`, `|-`, `|+`, `|2-`, `|-2`, `|+2`,
    // `| # shell`, `|2- # indented`, ...). An unrecognized header would leave
    // blockIndent at -1 and misclassify shell `uses:` text as a mapping.
    if (BLOCK_HEADER.test(line)) {
      blockIndent = keyIndent;
      return;
    }
    const m = line.match(USES_LINE);
    if (m) {
      hits.push({ file, lineNo, raw: m[1] });
      return;
    }
    // 196 WR-02: fail closed on the split shape — YAML allows the value on
    // the following indented line. An empty raw ref makes pinViolations
    // report `found @(none)`; the following-line scalar is never read.
    if (USES_SPLIT.test(line)) {
      hits.push({ file, lineNo, raw: '' });
      return;
    }
    if (line.includes('{')) {
      for (const raw of scanFlowUses(line)) hits.push({ file, lineNo, raw });
    }
  });
  return hits;
}

/* IN-01: the single shared parser for `uses:` values — used by
   `pinViolations()` and the allow-list counting loop, so the two can never
   disagree about what a valid pin looks like. WR-02: the comment marker is
   split (at the LAST `#`) before any quote stripping, and quotes are
   stripped from the ref only; the whole value is unwrapped ONLY when it is
   a single quoted scalar (the first same-quote after position 0 is the
   final character), so a quoted ref followed by a quoted comment is never
   unwrapped across the comment. A missing `@` does not slice at -1 — the
   whole ref becomes the action with an empty sha. */
function parseUsesRef(raw) {
  let value = raw.trim();
  const isSingleQuotedScalar = v => {
    const q = v[0];
    return (q === `'` || q === `"`) && v.endsWith(q) && v.indexOf(q, 1) === v.length - 1;
  };
  if (isSingleQuotedScalar(value)) value = value.slice(1, -1).trim();
  const hash = value.lastIndexOf('#');
  const rawRef = (hash >= 0 ? value.slice(0, hash) : value).trim();
  const comment = hash >= 0 ? value.slice(hash + 1).trim() : '';
  const ref = isSingleQuotedScalar(rawRef) ? rawRef.slice(1, -1).trim() : rawRef;
  const exempt = ref.startsWith('./') || ref.startsWith('docker://');
  const at = ref.lastIndexOf('@');
  const action = at > 0 ? ref.slice(0, at) : ref;
  const sha = at > 0 ? ref.slice(at + 1) : '';
  return { ref, action, sha, comment, exempt };
}

/* Pure classifier over fixture or real workflow text: return one violation
   string per `uses:` reference that is mutable (@vN / branch / short SHA),
   missing its trailing version comment, or outside the EXPECTED_SHAS
   allow-list. `./` composites and `docker://` images are exempt. */
function pinViolations(text, file = '<fixture>') {
  const violations = [];
  for (const { file: f, lineNo, raw } of scanUsesLines(text, file)) {
    const { action, sha, comment, exempt } = parseUsesRef(raw);
    if (exempt) continue;
    if (!/^[0-9a-f]{40}$/.test(sha)) {
      violations.push(`${f}:${lineNo}: ${action} must use a 40-hex commit SHA (found @${sha || '(none)'})`);
    } else if (!/^v\d+\.\d+\.\d+$/.test(comment)) {
      violations.push(`${f}:${lineNo}: ${action}@${sha} missing trailing version comment (# vX.Y.Z)`);
    } else if (!EXPECTED_SHAS.has(action) || !EXPECTED_SHAS.get(action).has(sha)) {
      violations.push(`${f}:${lineNo}: ${action}@${sha} is not in the EXPECTED_SHAS allow-list`);
    }
  }
  return violations;
}

/* WR-03: per-file processing extracted so the non-empty assertion can be
   scoped — a legitimate uses-less workflow (e.g. a scheduled notify.yml that
   only runs shell steps) must not fail the guard; drift on the three known
   workflow files is still caught by the per-file non-empty assertion and the
   aggregate count. */
function scanWorkflow(name, text) {
  const hits = scanUsesLines(text, name);
  if (WORKFLOW_FILES.includes(name)) {
    assert.ok(hits.length > 0, `${name}: the scan found at least one uses reference (an empty scan cannot pass)`);
  }
  return { hits, violations: pinViolations(text, name) };
}

test('CI-01: every workflow uses reference is pinned to a 40-hex commit SHA with a version comment', () => {
  const present = readdirSync(WORKFLOW_DIR)
    .filter(f => /\.ya?ml$/.test(f))
    .sort();
  for (const name of WORKFLOW_FILES) assert.ok(present.includes(name), `expected workflow file ${name} is present`);
  const violations = [];
  let totalHits = 0;
  for (const name of present) {
    const { hits, violations: fileViolations } = scanWorkflow(name, readFileSync(join(WORKFLOW_DIR, name), 'utf8'));
    totalHits += hits.length;
    violations.push(...fileViolations);
  }
  assert.ok(totalHits > 0, 'the real-tree scan is not empty');
  assert.deepEqual(violations, [], `mutable or uncommented workflow uses references:\n${violations.join('\n')}`);
});

test('CI-01: every pinned workflow reference matches the expected-SHA allow-list', () => {
  const counts = new Map(WORKFLOW_FILES.map(f => [f, 0]));
  let total = 0;
  for (const name of readdirSync(WORKFLOW_DIR)
    .filter(f => /\.ya?ml$/.test(f))
    .sort()) {
    for (const { file, lineNo, raw } of scanUsesLines(readFileSync(join(WORKFLOW_DIR, name), 'utf8'), name)) {
      const { action, sha, exempt } = parseUsesRef(raw);
      if (exempt) continue;
      assert.ok(EXPECTED_SHAS.has(action), `${file}:${lineNo}: action ${action} is in the allow-list`);
      assert.ok(EXPECTED_SHAS.get(action).has(sha), `${file}:${lineNo}: ${action}@${sha} is an expected pin`);
      counts.set(file, (counts.get(file) || 0) + 1);
      total++;
    }
  }
  assert.equal(total, 26, 'exactly 26 pinned uses references across the three workflows');
  assert.equal(counts.get('ci.yml'), 19, 'ci.yml contributes 19 pinned references');
  assert.equal(counts.get('d89-proof.yml'), 3, 'd89-proof.yml contributes 3 pinned references');
  assert.equal(counts.get('pages.yml'), 4, 'pages.yml contributes 4 pinned references');
});

test('CI-02 red-first: the pin guard rejects mutable, short, and uncommented refs and accepts pinned refs', () => {
  const sha = '3d3c42e5aac5ba805825da76410c181273ba90b1';
  const one = v => pinViolations(`steps:\n  - uses: ${v}`, '<fixture>');

  // rejected
  assert.match(one('actions/checkout@v7').join(' '), /must use a 40-hex commit SHA/, 'a mutable @vN tag is rejected');
  assert.match(one('actions/checkout@3d3c42e').join(' '), /must use a 40-hex commit SHA/, 'a short SHA is rejected');
  assert.match(one(`actions/checkout@${sha}`).join(' '), /missing trailing version comment/, 'a pin without a version comment is rejected');
  assert.match(
    one(`actions/checkout@0000000000000000000000000000000000000000 # v7.0.1`).join(' '),
    /not in the EXPECTED_SHAS allow-list/,
    'a valid 40-hex SHA outside the allow-list is rejected',
  );
  assert.match(
    one('unlisted/action@abcdef0123456789abcdef0123456789abcdef01 # v1.0.0').join(' '),
    /not in the EXPECTED_SHAS allow-list/,
    'an unknown action is rejected',
  );

  // accepted
  assert.deepEqual(one(`actions/checkout@${sha} # v7.0.1`), [], 'a pinned ref with a version comment is accepted');
  assert.deepEqual(one(`'actions/checkout@${sha} # v7.0.1'`), [], 'a quoted pinned value is accepted');

  // exemptions + scanner discrimination
  assert.deepEqual(one('./local-action'), [], 'a ./ composite action reference is exempt');
  assert.deepEqual(one('docker://alpine:3'), [], 'a docker:// image reference is exempt');
  const hidden = `job:\n  steps:\n    - run: |\n        echo "uses: actions/checkout@v7"\n        uses: actions/checkout@v7\n  - uses: actions/checkout@v7 # comment\n# uses: actions/checkout@v7`;
  assert.match(pinViolations(hidden, '<fixture>').join(' '), /<fixture>:6/, 'a uses line inside a run: | block scalar or a comment is ignored');
  assert.equal(scanUsesLines(hidden, '<fixture>').length, 1, 'the scanner reports only the real mapping line');

  // 195 review hardening fixtures (WR-01a, WR-01b, WR-02, WR-03, IN-02)
  // WR-01a: inline sequence-item `- run: |` header — the YAML key column sits
  // past the dash, so a sibling-key `uses:` line at the step's key column must
  // still be reported (the pre-fix scanner swallowed it inside the block).
  const inlineBlock = `job:\n  steps:\n      - run: |\n          echo hi\n        uses: actions/checkout@v7`;
  assert.equal(
    scanUsesLines(inlineBlock, '<fixture>').length,
    1,
    'WR-01a: a sibling-key uses line after an inline - run: | block scalar is reported (exactly one mapping line)',
  );
  assert.equal(scanUsesLines(inlineBlock, '<fixture>')[0].lineNo, 5, 'WR-01a: the reported line is the sibling-key mapping line');
  assert.match(
    pinViolations(inlineBlock, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    'WR-01a: the sibling-key uses line is classified (mutable @v7 flagged)',
  );

  // WR-01b: a dedented comment must terminate the block scalar BEFORE the
  // comment early-return, so the following sibling-key uses line is reported.
  const dedentedComment = `job:\n  steps:\n      - run: |\n          echo hi\n# comment\n        uses: actions/checkout@v7`;
  assert.equal(
    scanUsesLines(dedentedComment, '<fixture>').length,
    1,
    'WR-01b: a dedented comment terminates the block scalar and the following uses line is reported',
  );
  assert.equal(scanUsesLines(dedentedComment, '<fixture>')[0].lineNo, 6, 'WR-01b: the reported line is the mapping line after the comment');

  // WR-02: quoted ref with a trailing version comment OUTSIDE the quotes —
  // the comment marker must be split before stripping quotes.
  const quotedComment = `steps:\n  - uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1' # v7.0.1`;
  assert.deepEqual(pinViolations(quotedComment, '<fixture>'), [], 'WR-02: a quoted ref with a trailing version comment is accepted');

  // WR-03: a uses-less workflow must not fail the per-file non-empty
  // assertion (scoped to WORKFLOW_FILES), while a known workflow file with
  // zero hits still asserts non-empty.
  const notify = `name: notify\non:\n  schedule:\n    - cron: '0 6 * * *'\njobs:\n  ping:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n`;
  assert.doesNotThrow(() => scanWorkflow('notify.yml', notify), 'WR-03: a uses-less workflow does not fail the per-file assertion');
  assert.deepEqual(scanWorkflow('notify.yml', notify).violations, [], 'WR-03: a uses-less workflow yields no violations');
  assert.throws(
    () => scanWorkflow('ci.yml', notify),
    /at least one uses reference/,
    'WR-03: a known WORKFLOW_FILES entry with zero hits still asserts non-empty',
  );

  // 196 WR-02: a multi-line `uses:` scalar — YAML allows the value on the
  // following indented line; the scanner must fail closed (one hit with an
  // empty raw ref) so pinViolations classifies the mutable ref.
  const splitUses = `jobs:\n  steps:\n    - uses:\n        actions/checkout@v7`;
  assert.equal(scanUsesLines(splitUses, '<fixture>').length, 1, '196 WR-02: a split multi-line uses scalar is reported (fail closed, exactly one hit)');
  assert.match(
    pinViolations(splitUses, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 WR-02: the split uses scalar is classified as a pin violation',
  );

  // 196 WR-03: block-scalar headers may carry a trailing comment or the full
  // indicator set (`|2-`, `|+2`) — the header must be recognized so shell
  // text that merely looks like `uses:` is not reported. Content lines are
  // kept deeper than the inline sequence item's key column.
  const commentedHeader = `steps:\n  - run: | # shell\n      uses: actions/checkout@v7`;
  assert.deepEqual(
    pinViolations(commentedHeader, '<fixture>'),
    [],
    '196 WR-03: a run: | header with a trailing comment is recognized (shell uses text is not a violation)',
  );
  assert.equal(scanUsesLines(commentedHeader, '<fixture>').length, 0, '196 WR-03: shell text inside a commented-header block scalar is not reported');
  const indentedHeader = `steps:\n  - run: |2- # indented\n        uses: actions/checkout@v7`;
  assert.deepEqual(pinViolations(indentedHeader, '<fixture>'), [], '196 WR-03: a run: |2- header is recognized as a block scalar');
  const plusHeader = `steps:\n  - run: |+2\n        uses: actions/checkout@v7`;
  assert.deepEqual(pinViolations(plusHeader, '<fixture>'), [], '196 WR-03: a run: |+2 header is recognized as a block scalar');

  // 196 IN-01: a quoted ref followed by a QUOTED trailing comment — the
  // whole-value unwrap must not run across the comment.
  const quotedBoth = `steps:\n  - uses: 'actions/checkout@${sha}' # 'v7.0.1'`;
  const parsedBoth = parseUsesRef(`'actions/checkout@${sha}' # 'v7.0.1'`);
  assert.equal(parsedBoth.action, 'actions/checkout', '196 IN-01: the action is parsed without crossing the quoted comment');
  assert.equal(parsedBoth.sha, sha, '196 IN-01: the sha is the 40-hex pin, not a quote-carrying fragment');
  assert.doesNotMatch(
    pinViolations(quotedBoth, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 IN-01: no bogus 40-hex violation is reported for a quoted ref + quoted comment',
  );

  // 196 WR-04: valid YAML spellings of the `uses` key — whitespace before
  // the mapping-value indicator and quoted keys must still be reported, and
  // spaced/quoted `run` block-scalar headers must still be recognized (shell
  // `uses:` text inside them is not a mapping).
  const spacedUses = `steps:\n  - uses : actions/checkout@v7`;
  assert.equal(scanUsesLines(spacedUses, '<fixture>').length, 1, '196 WR-04: a uses key with whitespace before the colon is reported');
  assert.match(
    pinViolations(spacedUses, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 WR-04: a mutable ref behind a spaced uses key is flagged',
  );
  const doubleQuotedUses = `steps:\n  - "uses": actions/checkout@v7`;
  assert.equal(scanUsesLines(doubleQuotedUses, '<fixture>').length, 1, '196 WR-04: a double-quoted uses key is reported');
  assert.match(
    pinViolations(doubleQuotedUses, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 WR-04: a mutable ref behind a double-quoted uses key is flagged',
  );
  const singleQuotedUses = `steps:\n  - 'uses': actions/checkout@v7`;
  assert.equal(scanUsesLines(singleQuotedUses, '<fixture>').length, 1, '196 WR-04: a single-quoted uses key is reported');
  assert.match(
    pinViolations(singleQuotedUses, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 WR-04: a mutable ref behind a single-quoted uses key is flagged',
  );
  // 196 WR-04 (plan-checker advisory): the fail-closed split shape also uses
  // the hardened key spellings — a quoted or spaced `uses:` with its value on
  // the following line is reported with an empty raw ref (never read from the
  // next line), so the widened USES_SPLIT is falsifiable through the fixtures.
  const doubleQuotedSplitUses = `steps:\n  - "uses":\n      actions/checkout@v7`;
  assert.equal(
    scanUsesLines(doubleQuotedSplitUses, '<fixture>').length,
    1,
    '196 WR-04: a split double-quoted uses key fails closed (one hit with an empty raw ref)',
  );
  assert.match(
    pinViolations(doubleQuotedSplitUses, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    '196 WR-04: a mutable multi-line value behind a double-quoted uses key is flagged',
  );
  const singleQuotedSplitUses = `steps:\n  - 'uses':\n      actions/checkout@v7`;
  assert.equal(
    scanUsesLines(singleQuotedSplitUses, '<fixture>').length,
    1,
    '196 WR-04: a split single-quoted uses key fails closed (one hit with an empty raw ref)',
  );
  const spacedSplitUses = `steps:\n  - uses :\n      actions/checkout@v7`;
  assert.equal(
    scanUsesLines(spacedSplitUses, '<fixture>').length,
    1,
    '196 WR-04: a split uses key with whitespace before the colon fails closed (one hit with an empty raw ref)',
  );
  const spacedHeader = `steps:\n  - run : |\n      uses: actions/checkout@v7`;
  assert.deepEqual(pinViolations(spacedHeader, '<fixture>'), [], '196 WR-04: a spaced run: | header is recognized (shell uses text is not a violation)');
  assert.equal(scanUsesLines(spacedHeader, '<fixture>').length, 0, '196 WR-04: shell text inside a spaced-header block scalar is not reported');
  const quotedHeader = `steps:\n  - "run": |\n      uses: actions/checkout@v7`;
  assert.deepEqual(pinViolations(quotedHeader, '<fixture>'), [], '196 WR-04: a quoted run: | header is recognized as a block scalar');
  assert.equal(scanUsesLines(quotedHeader, '<fixture>').length, 0, '196 WR-04: shell text inside a quoted-header block scalar is not reported');

  // 196 WR-04 follow-up (closed in the v3.31 debt pass): single-line
  // flow-style `{ uses: ... }` mappings are scanned too — mutable refs are
  // flagged, pinned refs with a version comment are accepted, and braces in
  // block scalars/comments/quoted scalars are not mistaken for mappings.
  const flowMutable = `steps:\n  - { uses: actions/checkout@v7 }`;
  assert.equal(scanUsesLines(flowMutable, '<fixture>').length, 1, 'flow mapping: a uses key is reported');
  assert.match(pinViolations(flowMutable, '<fixture>').join(' '), /must use a 40-hex commit SHA/, 'flow mapping: a mutable ref is flagged');
  const flowPinned = `steps:\n  - { name: checkout, uses: 'actions/checkout@${sha} # v7.0.1' }`;
  assert.deepEqual(pinViolations(flowPinned, '<fixture>'), [], 'flow mapping: a pinned quoted ref with version comment is accepted');
  assert.equal(scanUsesLines(flowPinned, '<fixture>').length, 1, 'flow mapping: multiple flow entries report only the uses key');
  const flowQuotedKey = `steps:\n  - { "uses" : actions/checkout@v7 }`;
  assert.match(pinViolations(flowQuotedKey, '<fixture>').join(' '), /must use a 40-hex commit SHA/, 'flow mapping: a quoted/spaced uses key is reported');
  const flowNested = `steps:\n  - { config: { uses: actions/checkout@v7 }, name: x }`;
  assert.match(
    pinViolations(flowNested, '<fixture>').join(' '),
    /must use a 40-hex commit SHA/,
    'flow mapping: a uses key inside a nested flow mapping is reported',
  );
  const flowInBlock = `steps:\n  - run: |\n      echo '{ uses: actions/checkout@v7 }'`;
  assert.equal(scanUsesLines(flowInBlock, '<fixture>').length, 0, 'flow mapping text inside a block scalar is not reported');
  const flowInComment = `steps:\n  # { uses: actions/checkout@v7 }\n  - run: echo ok # { uses: actions/checkout@v7 }`;
  assert.equal(scanUsesLines(flowInComment, '<fixture>').length, 0, 'flow mapping text in full-line or trailing comments is not reported');
  const flowInQuotedScalar = `steps:\n  - run: "echo { uses: actions/checkout@v7 }"`;
  assert.equal(scanUsesLines(flowInQuotedScalar, '<fixture>').length, 0, 'flow mapping text inside a quoted scalar is not reported');

  // IN-02: the comment regex is three-part — a bare `# vN` comment is rejected.
  assert.match(
    one(`actions/checkout@${sha} # v7`).join(' '),
    /missing trailing version comment/,
    'IN-02: a bare # vN comment is rejected (the version comment regex is three-part)',
  );
});

test('SC4: ci.yml keeps the v* tag trigger, docker-publish tag gate, and workflow permissions', () => {
  const read = name => readFileSync(join(WORKFLOW_DIR, name), 'utf8');
  const ci = read('ci.yml');
  assert.match(ci, /^\s{4}tags: \['v\*'\]$/m, 'ci.yml keeps the v* tag trigger');
  assert.match(ci, /^\s{4}if: startsWith\(github\.ref, 'refs\/tags\/v'\)$/m, 'ci.yml keeps the docker-publish tag gate');
  assert.match(ci, /^permissions:\n {2}contents: read$/m, 'ci.yml keeps the workflow-level contents: read permission');
  assert.match(ci, / {2}docker-publish:[^]*?\n {4}permissions:\n {6}contents: read\n {6}packages: write/m, 'ci.yml keeps the docker-publish permissions');
  const pages = read('pages.yml');
  assert.match(pages, /^permissions:\n {2}contents: read\n {2}pages: write\n {2}id-token: write$/m, 'pages.yml keeps its permissions block');
  const d89 = read('d89-proof.yml');
  assert.match(d89, /^permissions:\n {2}contents: read$/m, 'd89-proof.yml keeps its permissions block');
});
