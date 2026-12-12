/* =====================================================================
   PHASE 176 (DEBT-03, 172-02-02 CLOSURE): the running-timer bar's live
   flows, pinned end-to-end in the real built app under the standard
   API-backed config (e2e/playwright.config.mjs — no config change, no
   new fixture helper; fixtures through withAcmeDoc, the throwaway
   member through acceptInvite, per e2e/helpers/setup.mjs).

   Cases:
   1. Deep-link F5: start from the row, deep-link to the task, F5 — the
      running bar is mounted after a full page load on the task URL
      (the executable form of the IN-06 boot ordering: main.js:437
      postHydrate({ timer: false }) then :448 hydrateTimerNow() AFTER
      applyDeepLink), and the row shows STOP.
   2. Tab switch / teardown / re-mount: a same-project tab switch keeps
      the bar (render.js:97-100 sameProject gate); SPA navigation to
      another project tears it down (stopTimerBar in go()); an
      intra-workspace return does NOT re-mount it (hydrateTimerState
      runs only through a workspace-entry hydrate — postHydrate /
      boot — never through go()); a reload re-mounts it (a real
      workspace-entry hydrate).
   3. Resume path only: a dispatched visibilitychange re-derives the
      readout from the server epoch.
   4. Tick discipline: a MutationObserver window shows the only
      bar-interior churn is the .tb-elapsed text node and the bar node
      is never re-created, with the readout equal to the value derived
      from the server-issued startedAt.

   A2 note (mirrors e2e/await-access.spec.mjs:24-27): the hidden-tab
   pause is pinned at unit level (test/time-timer-client.test.mjs —
   the guard-first tick); Playwright cannot flip document.hidden, so a
   dispatched visibilitychange here can only prove the resume path
   (!document.hidden branch), never the pause. The limitation is
   documented, never hacked: no document.hidden assignment, and no
   long wait manufactures a readout.

   The readout is minute-granular (fmtMinutes, src/core/i18n.js:553-560
   renders "1m" for any value in 1..59), so tick discipline is proven
   by mutation scope plus server-derived readout equality — never by a
   90-second monotonicity wait (barTick's fmtMinutes(
   Math.max(1, Math.round((Date.now() - barStartedAt) / 60000)))
   produces identical strings seconds apart; strict increase is false
   on the product's own rounding, owner-approved amendment D-17).

   Conventions follow e2e/deep-link.spec.mjs / flows.spec.mjs: every
   account presents its own run-unique X-Forwarded-For, every asserted
   label reads from src/locales/en.json (the suite is pinned to en-US),
   no sleeps beyond the tick-window promise, no networkidle.
   ===================================================================== */
import { test, expect } from '@playwright/test';
import { BASE_URL, OWNER, PASSWORD, apiClient, clientIp, newRunId, withAcmeDoc, acceptInvite } from './helpers/setup.mjs';
import en from '../src/locales/en.json' with { type: 'json' };

function fmt(key, vars) {
  let s = en[key];
  if (s === undefined) throw new Error(`catalogue key missing in en: ${key}`);
  if (typeof s === 'object') {
    const category = new Intl.PluralRules('en').select(vars?.n ?? 1);
    s = s[category] ?? s.other;
  }
  for (const [k, v] of Object.entries(vars || {})) s = s.replaceAll(`{${k}}`, v);
  return s;
}

/* Status-checked fixture call, the setup.mjs convention. */
function must(step, res, allowed) {
  if (!allowed.includes(res.status)) {
    throw new Error(`${step} failed with HTTP ${res.status}: ${JSON.stringify(res.data)?.slice(0, 200)}`);
  }
  return res.data;
}

const run = newRunId();
const PROJ_A_KEY = `tt-a-${run}`;
const PROJ_B_KEY = `tt-b-${run}`;
const TASK_KEY = `tt-${run}`;
const TASK_ID = `t_tt_${run}`;
const PROJ_A_ID = `p_tt_a_${run}`;
const PROJ_B_ID = `p_tt_b_${run}`;
const TASK_TITLE = `Timer Flow Target ${run}`;
const MEMBER = { email: `tt-${run}@e2e.local`, password: PASSWORD, name: `Timer Flow Member ${run}`, ip: clientIp(run, 'tt-joiner') };

test.use({ extraHTTPHeaders: { 'x-forwarded-for': MEMBER.ip } });

test.beforeAll(async () => {
  const client = apiClient(BASE_URL, { name: 'tt-owner', ip: clientIp(run, 'tt-owner') });
  must('owner login', await client.post('/api/auth/login', { email: OWNER.email, password: OWNER.password }), [200]);
  await withAcmeDoc(client, 'tt flows fixture', doc => {
    const project = (id, key, name) => ({
      id,
      key,
      name,
      icon: 'map',
      color: 'indigo',
      status: 'active',
      team: null,
      lead: doc.memberId,
      due: null,
      start: null,
      fav: false,
      members: [doc.memberId],
      desc: '',
      milestones: [],
      last: 0,
      private: false,
      perms: {},
      seq: 210,
    });
    /* Idempotent across runs on a persistent e2e server: drop this run's
       stale fixture ids/keys before appending, so duplicate-key lookups
       (find by key/id) always resolve to THIS run's fixture. */
    doc.doc.data.projects = [
      ...(doc.doc.data.projects || []).filter(p => !String(p.id).startsWith('p_tt_') && p.key !== PROJ_A_KEY && p.key !== PROJ_B_KEY),
      project(PROJ_A_ID, PROJ_A_KEY, `Timer Flow A ${run}`),
      project(PROJ_B_ID, PROJ_B_KEY, `Timer Flow B ${run}`),
    ];
    doc.doc.data.projOrder = [
      ...(doc.doc.data.projOrder || []).filter(id => id !== PROJ_A_ID && id !== PROJ_B_ID),
      PROJ_A_ID,
      PROJ_B_ID,
    ];
    doc.doc.data.tasks = [
      ...(doc.doc.data.tasks || []).filter(t => t.key !== TASK_KEY),
      {
        id: TASK_ID,
        key: TASK_KEY,
        title: TASK_TITLE,
        project: PROJ_A_ID,
        status: 'todo',
        assignee: null,
        priority: 'medium',
        due: null,
        start: null,
        labels: [],
        subtasks: [],
        attachments: [],
        deps: [],
        desc: '',
        estimate: null,
        created: Date.now(),
        updated: Date.now(),
        order: 905,
        fav: false,
        recur: null,
        creator: doc.memberId,
      },
    ];
  });
  /* T-176-07: a real membership — timers attribute entries to a real
     member_id, so the browser session must be a real acme member
     (through the repo's real signup + invite-accept path; no
     synthetic or super-access identity; SUPER_ACCESS=false). */
  await acceptInvite(BASE_URL, {
    email: MEMBER.email,
    role: 'member',
    inviterIp: clientIp(run, 'tt-inviter'),
    joinerIp: MEMBER.ip,
    name: MEMBER.name,
  });
});

/* Sign in through the UI as the throwaway member (labels from the en
   catalogue — the login form renders in the browser's negotiated
   locale and the suite is pinned to en-US). */
async function signIn(page) {
  await page.goto('/');
  await page.getByLabel(fmt('common.email'), { exact: true }).fill(MEMBER.email);
  await page.getByLabel(fmt('common.password'), { exact: true }).fill(MEMBER.password);
  await page.getByRole('button', { name: fmt('page.auth.signIn') }).click();
  await expect(page).toHaveURL(/\/w\/acme$/);
}

/* A fresh cookie-bearing member client that logs in through the real
   API on every call — server truth for the timer state, never a
   browser-observed proxy. */
async function memberClient() {
  const client = apiClient(BASE_URL, { name: 'tt-member-api', ip: MEMBER.ip });
  must('member login', await client.post('/api/auth/login', { email: MEMBER.email, password: MEMBER.password }), [200]);
  return client;
}

/* Known clean state: stop whatever may be running (409 = nothing was
   running), then assert nothing is running by server truth. */
async function resetTimer(client) {
  const stop = await client.post('/api/workspaces/acme/timer', { action: 'stop' });
  if (stop.status !== 200 && stop.status !== 409) {
    throw new Error(`resetTimer stop failed with HTTP ${stop.status}: ${JSON.stringify(stop.data)?.slice(0, 200)}`);
  }
  const state = must('resetTimer state', await client.get('/api/workspaces/acme/timer'), [200]);
  if (state.running) throw new Error('resetTimer: a timer is still running after stop');
}

/* Flow 1 (172-02-02, IN-06): the bar mounts after a full page load on
   a task deep link and again after an F5 on that same URL — the boot
   hydrate runs AFTER applyDeepLink (main.js:437,448), so go()'s
   teardown cannot eat the freshly hydrated bar. */
test('deep-link F5 keeps the running bar and the row shows STOP (172-02-02)', async ({ page }) => {
  const client = await memberClient();
  await resetTimer(client);

  await signIn(page);
  await page.goto(`/w/acme/project/${PROJ_A_KEY}`);
  await page.locator(`button[data-a='timerStart'][data-id='${TASK_ID}']`).click();
  const bar = page.locator('.timerbar');
  await expect(bar).toBeVisible();
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(page.getByRole('timer')).toContainText(TASK_TITLE);
  await expect(page.getByRole('timer')).toHaveAccessibleName(fmt('a11y.timerBar', { name: TASK_TITLE }));

  /* Deep link to the task: a full page load (boot hydrate mounts the
     running bar), then F5 on the same URL. */
  await page.goto(`/w/acme/task/${TASK_KEY}`);
  await expect(bar).toBeVisible();
  await page.reload();
  await expect(bar).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/w/acme/task/${TASK_KEY}$`));

  /* The row control flipped: the project view shows STOP on the task.
     The selector also matches the bar's own stop button (timer-bar.js
     renders data-a='timerStop' too), so scope to the FIRST match — the
     task row in the board — which is the row-flip observable. */
  await page.goto(`/w/acme/project/${PROJ_A_KEY}`);
  await expect(page.locator(`button[data-a='timerStop'][data-id='${TASK_ID}']`).first()).toBeVisible();
});
