import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

/* =====================================================================
   WIKI PLAYWRIGHT CONFIG (146-01, D-01/D-02) — the public wiki fence.

   Exclusive collection: this config runs ONLY wiki.spec.mjs; the shared
   config ignores it (same carve-out mechanism as demo-locale.spec.mjs).

   Real server, staged source: the webServer boots the unchanged
   e2e/server.mjs wrapper with its cwd inside the disposable source root
   the e2e/run-wiki.mjs runner stages from the current worktree
   (WIKI_E2E_ROOT). The staged root must exist BEFORE Playwright starts
   (globalSetup runs too late to satisfy webServer.cwd), so collection
   without the runner is refused outright — never fall back to the
   checkout or an existing server (T-146-02).

   Stability gate shape (D-03): retries 0, one worker, one loopback port
   (4320 — not a default of the existing harness); the 10× repeat loop is
   owned by e2e/run-wiki.mjs so CI and local runs execute the identical
   command.
   ===================================================================== */

/* Fail-closed: the runner owns staging and always sets this variable. */
const STAGE = process.env.WIKI_E2E_ROOT;
if (!STAGE || !path.isAbsolute(STAGE)) {
  throw new Error(
    'wiki e2e: WIKI_E2E_ROOT is not set to an absolute staged source root — ' +
      'run `npm run e2e:wiki` (e2e/run-wiki.mjs). Direct collection is refused: ' +
      'the fence must prove the wiki against the staged copy, never the checkout.',
  );
}

const PORT = Number(process.env.WIKI_E2E_PORT || 4320);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: '**/wiki.spec.mjs',
  /* Traces/screenshots live under e2e/test-results (gitignored at any depth).
     Never the main suite's root test-results: Playwright CLEARS the output
     directory at run start, so a wiki run must not be able to wipe main-suite
     artifacts of a concurrent local session. */
  outputDir: path.join(import.meta.dirname, 'test-results'),
  fullyParallel: false,
  workers: 1,
  /* T-146-03: the gate's verdict must not be masked by retries — zero, always. */
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    /* The unchanged wrapper copied into the staged root; its ROOT (and therefore
       the wiki corpus it serves) resolves from its own location inside the stage. */
    command: 'node e2e/server.mjs',
    cwd: STAGE,
    url: `${BASE_URL}/api/health`,
    /* The wrapper reads E2E_PORT; map the wiki port onto it as a string so
       baseURL, the health URL and the actual listener always agree. */
    env: { E2E_PORT: String(PORT) },
    /* T-146-01: refuse server reuse — the verdict must come from a fresh
       staged boot, never from whatever happens to be listening. */
    reuseExistingServer: false,
    timeout: 120_000,
    /* Without this Playwright SIGKILLs the group, skipping the wrapper's temp-dir cleanup. */
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
