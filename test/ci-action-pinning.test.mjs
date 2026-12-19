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
      (run: | / run: >), strips quotes, and exempts ./ and docker://
      references — a `uses:` line inside a shell script is not a pin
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

/* Pure scanner: collect `{ file, lineNo, raw }` for every `uses:` mapping
   line. Tracks YAML block-scalar indentation for `run: |` / `run: >`
   headers (state is local per call); skips full-line comments and lines
   inside a block scalar — shell text cannot smuggle a pin past the guard. */
function scanUsesLines(text, file = '<fixture>') {
  const hits = [];
  let blockIndent = -1; // indentation of a `run: |` / `run: >` header, if inside one
  text.split('\n').forEach((line, i) => {
    const lineNo = i + 1;
    const indent = line.match(/^\s*/)[0].length;
    if (/^\s*#/.test(line)) return; // full-line comment
    if (blockIndent >= 0) {
      if (line.trim() !== '' && indent <= blockIndent) blockIndent = -1;
      else return; // inside a block scalar — not a YAML mapping
    }
    if (/\b(run|script):\s*[|>][-+]?\s*$/.test(line)) {
      blockIndent = indent;
      return;
    }
    const m = line.match(/^\s*(?:-\s+)?uses:\s*(.+?)\s*$/);
    if (m) hits.push({ file, lineNo, raw: m[1] });
  });
  return hits;
}

/* Pure classifier over fixture or real workflow text: return one violation
   string per `uses:` reference that is mutable (@vN / branch / short SHA),
   missing its trailing version comment, or outside the EXPECTED_SHAS
   allow-list. `./` composites and `docker://` images are exempt. */
function pinViolations(text, file = '<fixture>') {
  const violations = [];
  for (const { file: f, lineNo, raw } of scanUsesLines(text, file)) {
    const value = raw.replace(/^(['"])(.*)\1$/s, '$2'); // strip surrounding quotes
    const hash = value.indexOf('#');
    const ref = (hash >= 0 ? value.slice(0, hash) : value).trim();
    const comment = hash >= 0 ? value.slice(hash + 1).trim() : '';
    if (ref.startsWith('./') || ref.startsWith('docker://')) continue;
    const at = ref.lastIndexOf('@');
    const action = at > 0 ? ref.slice(0, at) : ref;
    const sha = at > 0 ? ref.slice(at + 1) : '';
    if (!/^[0-9a-f]{40}$/.test(sha)) {
      violations.push(`${f}:${lineNo}: ${action} must use a 40-hex commit SHA (found @${sha || '(none)'})`);
    } else if (!/^v\d+(?:\.\d+){0,2}$/.test(comment)) {
      violations.push(`${f}:${lineNo}: ${action}@${sha} missing trailing version comment (# vX.Y.Z)`);
    } else if (!EXPECTED_SHAS.has(action) || !EXPECTED_SHAS.get(action).has(sha)) {
      violations.push(`${f}:${lineNo}: ${action}@${sha} is not in the EXPECTED_SHAS allow-list`);
    }
  }
  return violations;
}

test('CI-01: every workflow uses reference is pinned to a 40-hex commit SHA with a version comment', () => {
  const present = readdirSync(WORKFLOW_DIR)
    .filter(f => /\.ya?ml$/.test(f))
    .sort();
  for (const name of WORKFLOW_FILES) assert.ok(present.includes(name), `expected workflow file ${name} is present`);
  const violations = [];
  let totalHits = 0;
  for (const name of present) {
    const text = readFileSync(join(WORKFLOW_DIR, name), 'utf8');
    const hits = scanUsesLines(text, name);
    assert.ok(hits.length > 0, `${name}: the scan found at least one uses reference (an empty scan cannot pass)`);
    totalHits += hits.length;
    violations.push(...pinViolations(text, name));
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
      const value = raw.replace(/^(['"])(.*)\1$/s, '$2');
      const ref = value.slice(0, value.indexOf('#') >= 0 ? value.indexOf('#') : undefined).trim();
      if (ref.startsWith('./') || ref.startsWith('docker://')) continue;
      const at = ref.lastIndexOf('@');
      const action = ref.slice(0, at);
      const sha = ref.slice(at + 1);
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
