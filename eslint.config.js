import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    /* dist/ and playwright-report/ are build output. The two Phase 173
       pass-token fixtures are preserved BUG fragments lifted verbatim out
       of server.js — both fixtures carry a return outside any function, so
       neither can be parsed as a module and eslint never lints them.
       test/fixtures/pass-token-gate-wrapped.mjs keeps its multi-line guard
       through an in-file prettier-ignore directive;
       test/fixtures/pass-token-gate-weakened.mjs carries no in-file
       prettier-ignore, because its single-line guard already fits
       printWidth 160, so prettier is clean by shape and not by directive.
       D-09's "declaration + rule configuration" treatment applies to
       lintable code; a fragment that cannot parse is the same exemption
       class as build output, and the fixture exemption and its three
       claims (membership, unparseability, per-file prettier status) are
       executed by test/eslint-config.test.mjs. (Phase 175 D-14 halt: the
       ordinary gate's lint leg caught this exclusion being missing.) */
    ignores: ['dist/', 'playwright-report/', 'test/fixtures/pass-token-gate-weakened.mjs', 'test/fixtures/pass-token-gate-wrapped.mjs'],
  },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    /* e2e specs are Node at the module level (the Playwright import and the
       fixture plumbing) and browser inside the test bodies, so they carry
       both environments' globals. webhook-formats.js and webhook-ssrf.js
       are standalone root-level scripts run directly by node. */
    files: [
      'vite.config.js',
      'eslint.config.js',
      'server.js',
      'domains.js',
      'mailer.js',
      'totp.js',
      'oidc.js',
      'mcp.js',
      'db-adapter.mjs',
      'export/**/*.js',
      'scripts/**/*.mjs',
      'test/**/*.mjs',
      'webhook-formats.js',
      'webhook-ssrf.js',
    ],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    /* Tests exercise client-side code paths (DOM globals in assertions,
       source-scraping regexes over browser modules) on top of Node. */
    files: ['test/**/*.mjs'],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      /* Diagnostic/evidence helpers keep `_`-prefixed parameters for
         signature parity (e.g. classifyTraceOutcome(record, _backend)) —
         deliberately unused, documented in-file. */
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    /* Planning-phase diagnostics instruments (the .planning diagnostics
       tree, .mjs) are standalone Node scripts run directly by node (Phase
       167 Plan 01, owner decision Q1 Route A — D-09: declaration + rule
       configuration, never an ignores entry, never a rule off). Evidence
       helpers keep `_`-prefixed names for signature parity / unused. */
    files: ['.planning/**/*.mjs'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    /* Byte-sealed Phase 162 evidence modules — these three declarations are
       real but the modules are sealed and must not be edited (D-09: excluded
       from the fix batch and recorded honestly in the 167 ledger). Exempted
       BY SYMBOL NAME, per owner decision Q1 Route A (167-DECISION-Q1.md):
       driver.mjs  d23f4eec… (HARD seal, frozen-digests.json.driverSha256)
       capture.mjs fbb1ec75… (HARD seal, frozen-digests.json.captureSha256)
       audit.mjs   b9633d22… frozen / 0894771b… live (soft seal, launch rows) */
    files: ['.planning/phases/162-flk-03-owned-listener-boot/diagnostics/{driver,capture,audit}.mjs'],
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^(CASE_NAME|RAW_ROOT|fileURLToPath)$' }],
    },
  },
  {
    /* Vendored third-party dist source (D-15): linted as Node but its
       packaging quirks (unused vars) are upstream's, not ours. */
    files: ['src/lib/vendor/**/*.js'],
    rules: { 'no-unused-vars': 'off', 'no-useless-assignment': 'off' },
  },
  {
    files: ['e2e/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
