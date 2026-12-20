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
   3. Resume path only: a same-task sentinel probe — the .tb-elapsed
      text node is overwritten in place with a value the minute-granular
      formatter can never emit, visibilitychange is dispatched, and the
      value must be restored WITHIN that one synchronous task, so only
      the barVisibleHandler -> barTick resume path can pass.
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
  /* T-176-07: a real membership — timers attribute entries to a real
     member_id, so the browser session must be a real acme member
     (through the repo's real signup + invite-accept path; no
     synthetic or super-access identity; SUPER_ACCESS=false). Invite
     first so the fixture project's access list can include the
     accepted member id. */
  await acceptInvite(BASE_URL, {
    email: MEMBER.email,
    role: 'member',
    inviterIp: clientIp(run, 'tt-inviter'),
    joinerIp: MEMBER.ip,
    name: MEMBER.name,
  });
  const roster = must('acme members', await client.get('/api/workspaces/acme/members'), [200]);
  const memberMid = roster.members.find(m => m.email === MEMBER.email)?.memberId;
  if (!memberMid) throw new Error('time-timer fixture: accepted member missing from the acme roster');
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
      /* Phase 189 LOW-09: starting a timer is a project write. Project A
         grants the plain member the edit access the gate requires —
         public visibility alone is 'Can view'. */
      members: id === PROJ_A_ID ? [doc.memberId, memberMid] : [doc.memberId],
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
    doc.doc.data.projOrder = [...(doc.doc.data.projOrder || []).filter(id => id !== PROJ_A_ID && id !== PROJ_B_ID), PROJ_A_ID, PROJ_B_ID];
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

/* The row START/STOP locator pair. The stop selector also matches the
   bar's own stop button, so the stop side always reads the FIRST match
   (the task row in the board). */
const rowStop = TASK_ID => `button[data-a='timerStop'][data-id='${TASK_ID}']`;
const rowStart = TASK_ID => `button[data-a='timerStart'][data-id='${TASK_ID}']`;

/* Flows 2-4 start from a known state: the server timer is reset, then
   started through the API, and the browser signs in FRESH (cookies
   cleared, so signIn always drives the real form) and lands on project
   A with a full page load — a load always hydrates (boot ordering
   main.js:437,448), so the bar is mounted before every flow begins. */
async function startTimerViaApi(client) {
  must('api timer start', await client.post('/api/workspaces/acme/timer', { action: 'start', taskId: TASK_ID }), [200]);
}

async function freshSignInAtProjectA(page, client) {
  await resetTimer(client);
  await startTimerViaApi(client);
  await page.context().clearCookies();
  await signIn(page);
  await page.goto(`/w/acme/project/${PROJ_A_KEY}`);
  await expect(page.locator('.timerbar')).toBeVisible();
}

/* Server truth: the epoch the readout must derive from. */
async function runningStartedAt(client) {
  const state = must('timer state', await client.get('/api/workspaces/acme/timer'), [200]);
  if (!state.running) throw new Error('expected a running timer');
  return Number(state.running.startedAt);
}

/* The expected readout derived from the SERVER epoch, evaluated in the
   page: an inline replica of fmtMinutes (src/core/i18n.js:553-560) over
   barTick's own expression (timer-bar.js:111). */
const serverDerivedReadout = (page, startedAt) =>
  page.evaluate(
    ({ startedAt }) => {
      const fmtMinutes = min => {
        const m = typeof min === 'number' && Number.isFinite(min) ? min : NaN;
        if (!Number.isInteger(m) || m <= 0) return '0m';
        const h = Math.floor(m / 60);
        const r = Math.round(m % 60);
        return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
      };
      return fmtMinutes(Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
    },
    { startedAt },
  );

/* Flow 2 (172-02-02, WR-01/D-01): the render.js:97-100 sameProject gate
   keeps the bar on a same-project tab switch; go() tears it down on any
   other route change. The re-mount leg is proven by the reload path —
   a real workspace-entry hydrate — because hydrateTimerState runs ONLY
   through postHydrate/boot, never through go() on an intra-workspace
   route change (actions.js:4127-4140). Owner-approved D-15 refinement:
   the honest observable for an intra-workspace return is the bar still
   ABSENT and the row showing START; no product byte moves to change it. */
test('a same-project tab switch keeps the bar; another project tears it down and a reload re-mounts it (172-02-02)', async ({ page }) => {
  const client = await memberClient();
  await freshSignInAtProjectA(page, client);
  const bar = page.locator('.timerbar');

  /* Same-project tab switch (board → table): navigation WITHIN the
     project — the bar must keep running. */
  await page.locator("button.tab[data-tab='table']").click();
  await expect(bar).toBeVisible();

  /* SPA navigation away — through the sidebar crumb to the projects
     list, then the project B card (both are delegated go() handlers,
     never page.goto, which would reload the app and re-hydrate). */
  await page.locator("[data-a='go'][data-r='projects']").first().click();
  await page.locator(`div.pcard[data-id='${PROJ_B_ID}']`).click();
  await expect(bar).toHaveCount(0);

  /* Honest intra-workspace return (no reload): the bar stays ABSENT —
     no hydrate runs on a route change — and the row shows START. */
  await page.locator("[data-a='go'][data-r='projects']").first().click();
  await page.locator(`div.pcard[data-id='${PROJ_A_ID}']`).click();
  await expect(bar).toHaveCount(0);
  await expect(page.locator(rowStart(TASK_ID))).toBeVisible();

  /* The re-mount leg: a reload IS a workspace-entry hydrate. */
  await page.reload();
  await expect(bar).toBeVisible();
  await expect(page.locator(rowStop(TASK_ID)).first()).toBeVisible();
});

/* Flow 3 (172-02-02, WR-01 gap closure): the resume path of the
   visibilitychange handler (timer-bar.js:150-153) is proven, not just
   exercised. The sentinel makes the handler's synchronous barTick the
   only possible writer: the one-second setInterval(barTick, 1000)
   cannot run inside the probe's single synchronous task, so nothing but
   the dispatched handler can restore the value between the sentinel
   write and the read-back. A2 note (mirrors
   e2e/await-access.spec.mjs:24-27): the dispatch can only reach the
   !document.hidden branch — Playwright cannot flip document.hidden — so
   the hidden-tab PAUSE stays pinned at unit level
   (test/time-timer-client.test.mjs, the guard-first tick); this case
   proves only the resume path. */
test('a visibilitychange dispatch re-derives the readout from the server epoch (resume path only) (172-02-02)', async ({ page }) => {
  const client = await memberClient();
  await freshSignInAtProjectA(page, client);
  const startedAt = await runningStartedAt(client);

  /* The two legitimate readouts: minute-granular fmtMinutes over the
     server epoch, evaluated on either side of the probe (a minute
     boundary crossing between them is legitimate — src/core/i18n.js:553-560). */
  const expected = [await serverDerivedReadout(page, startedAt)];

  /* ONE page.evaluate whose body runs in a single synchronous task:
     read the .tb-elapsed text node, overwrite its nodeValue IN PLACE
     with a sentinel the minute-granular formatter can never produce
     (fmtMinutes emits only "0m", "Nm" or "Hh Mm" shapes, D-17 —
     letters-only cannot collide), record document.hidden, dispatch
     visibilitychange, then read back within the same task. Mutation
     goes through firstChild.nodeValue, never textContent: textContent
     would replace the child text node and detach barTextNode
     (timer-bar.js:146-147), after which barTick would write to an
     orphaned node and the sentinel would survive a present handler. */
  const probe = await page.evaluate(() => {
    const node = document.querySelector('.tb-elapsed').firstChild;
    const pre = node.nodeValue;
    node.nodeValue = 'RESUME-PROBE';
    const hidden = document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return { hidden, pre, post: node.nodeValue, sameNode: document.querySelector('.tb-elapsed').firstChild === node };
  });
  expected.push(await serverDerivedReadout(page, startedAt));

  /* Assertions in this order so a failure is legible: the environment
     first (a hidden tab legitimately early-returns — an environment
     bug, not a pin bug), then same-node identity (the write really hit
     the live barTextNode), then non-sentinel (the handler ran), then
     server-derived containment (it re-derived from the server epoch). */
  expect(probe.hidden).toBe(false);
  expect(probe.sameNode).toBe(true);
  expect(probe.post).not.toBe('RESUME-PROBE');
  expect(expected).toContain(probe.post);
});

/* Flow 4 (172-02-02, D-01): tick discipline without a 90-second wait —
   a 3.5 s in-page MutationObserver window. The claim is deliberately
   SCOPED TO THE BAR: global page quiescence is neither observed nor
   asserted (other surfaces may legitimately churn). The bar-interior
   churn must be characterData mutations on the .tb-elapsed text node
   only — no childList, no attributes, no re-created bar node — and the
   readout must equal the server-derived value. Readout equality is
   checked against the two candidates computed at window start and end
   (a minute-boundary crossing is the only legitimate difference); the
   one-per-second cadence is counted in a 2..6 band over the window —
   never a ≥60 s wait. Owner-approved D-17 amendment: fmtMinutes renders
   "1m" for any value in 1..59, so a monotonicity assertion is false on
   the product's own rounding; mutation scope + server-derived equality
   is the frozen substitute. */
test('the one-second tick churns only .tb-elapsed and the readout equals the server-derived value (172-02-02)', async ({ page }) => {
  const client = await memberClient();
  await freshSignInAtProjectA(page, client);
  const startedAt = await runningStartedAt(client);

  const result = await page.evaluate(
    ({ startedAt }) =>
      new Promise(resolve => {
        /* Inline replica of fmtMinutes (src/core/i18n.js:553-560) over
           barTick's own expression. */
        const fmtMinutes = min => {
          const m = typeof min === 'number' && Number.isFinite(min) ? min : NaN;
          if (!Number.isInteger(m) || m <= 0) return '0m';
          const h = Math.floor(m / 60);
          const r = Math.round(m % 60);
          return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
        };
        const expectedAt = now => fmtMinutes(Math.max(1, Math.round((now - startedAt) / 60000)));
        const bar = document.querySelector('.timerbar');
        bar.dataset.ttProbe = '1';
        const elapsed = bar.querySelector('.tb-elapsed');
        const records = [];
        const observer = new MutationObserver(rs =>
          rs.forEach(r =>
            records.push({
              type: r.type,
              inBar: bar.contains(r.target),
              onElapsedChar: r.type === 'characterData' && r.target.nodeType === Node.TEXT_NODE && r.target.parentElement === elapsed,
            }),
          ),
        );
        observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: false });
        const startCandidates = expectedAt(Date.now());
        setTimeout(() => {
          observer.disconnect();
          const barNow = document.querySelector('.timerbar');
          resolve({
            probe: bar.dataset.ttProbe,
            barSame: barNow === bar,
            text: barNow ? barNow.querySelector('.tb-elapsed').textContent : null,
            endCandidates: expectedAt(Date.now()),
            records,
            startCandidates,
          });
        }, 3500);
      }),
    { startedAt },
  );

  const candidates = [result.startCandidates, result.endCandidates];
  /* The bar node is never re-created across the window. */
  expect(result.barSame).toBe(true);
  expect(result.probe).toBe('1');
  /* Every in-bar mutation is a characterData write on the .tb-elapsed
     text node — the tick never re-renders the bar (no childList, no
     attribute, no other target inside the bar). */
  const inBar = result.records.filter(r => r.inBar);
  expect(inBar.length).toBeGreaterThan(0);
  for (const r of inBar) {
    expect(r.type).toBe('characterData');
    expect(r.onElapsedChar).toBe(true);
  }
  /* One-per-second cadence with jitter tolerance: 2..6 records over the
     3.5 s window — never a 90-second wait. */
  expect(inBar.length).toBeGreaterThanOrEqual(2);
  expect(inBar.length).toBeLessThanOrEqual(6);
  /* The readout equals a server-derived candidate. */
  expect(candidates).toContain(result.text);
});
