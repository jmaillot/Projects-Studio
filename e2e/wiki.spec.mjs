import { test, expect } from '@playwright/test';

/* =====================================================================
   WIKI FENCE SPEC (146-01, WIKI-02) — the public wiki, over real HTTP.

   Accountless by construction: fresh Playwright page/request fixtures,
   no stored state, no signup, no cookies, no auth headers (T-146-01).
   Expected labels, URLs and paths are LITERAL — never derived from app
   functions — so a server regression cannot grade its own homework.

   The shell loads two external Google Fonts hosts (src/core/wiki-site.js
   head links). Only those hosts are aborted, before navigation; every
   app request stays real. No sleeps, no networkidle, no fallback
   selectors, no app mocks.
   ===================================================================== */

const BASE = `http://127.0.0.1:${process.env.WIKI_E2E_PORT || 4320}`;

test.beforeEach(async ({ context }) => {
  await context.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
});

test('anonymous reader switches between Tasks and Tâches', async ({ page, request }) => {
  /* 1. No-follow HTTP GET: the actual English Tasks page, not a login
        redirect or a false-positive SPA response. */
  const res = await request.get('/wiki/en/tasks', { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('<h1 id="tasks">Tasks</h1>');
  expect(body).toContain('Tasks are the unit of work in Projects Studio');

  /* 2. Browser navigation to the same document. */
  const nav = await page.goto('/wiki/en/tasks', { waitUntil: 'domcontentloaded' });
  expect(nav?.status()).toBe(200);
  await expect(page).toHaveURL(`${BASE}/wiki/en/tasks`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tasks');

  /* 3. EN → FR through the page's own switcher. */
  const toFrench = page.getByRole('link', { name: 'Français', exact: true });
  await expect(toFrench).toHaveAttribute('href', '/wiki/fr/tasks');
  await toFrench.click();
  await expect(page).toHaveURL(`${BASE}/wiki/fr/tasks`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tâches');

  /* 4. And back. */
  const toEnglish = page.getByRole('link', { name: 'English', exact: true });
  await expect(toEnglish).toHaveAttribute('href', '/wiki/en/tasks');
  await toEnglish.click();
  await expect(page).toHaveURL(`${BASE}/wiki/en/tasks`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tasks');
});
