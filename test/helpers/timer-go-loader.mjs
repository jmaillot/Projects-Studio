/* Node module hooks for the 172-07 WR-01 executable go() pin.
   `src/shell/render.js` is the REAL module under test — `go()` lives in it,
   so unlike dashboard-client-loader.mjs this loader must NOT redirect
   /shell/render.js. Everything else it imports at :4-18 is redirected
   BY RESOLVED-PATH SUFFIX to data-URL stubs; the inventory below is
   enumerated from render.js's own import list (a single unstubbed
   specifier drags in a real module graph that aborts the load before
   go() is ever reached — e.g. overlays/drawer.js and overlays/popovers.js
   reach core/icons.js → virtual:icons).

   The stopTimerBar stub is the RECORDER: the test reads the count of
   teardown calls through globalThis.__timerStops to pin the WR-01 gate —
   a same-project tab switch records STRICTLY ZERO stops, a different
   project records exactly one. */

const stub = code => `data:text/javascript,${encodeURIComponent(code)}`;

/* NOTE: the DOM shims for render() do NOT live here — a register() hook
   module runs in a worker thread, so its globalThis side effects never
   reach the main thread the test imports render.js into. The shims are
   installed by the consuming test file (time-timer-client.test.mjs) at
   module load; this loader only supplies the module stubs. */

const STUBS = [
  [
    '/core/utils.js',
    stub(`const el = () => ({ innerHTML: '', textContent: '', style: {}, dataset: {}, classList: { add() {}, remove() {} }, setAttribute() {}, getAttribute: () => null, appendChild() {}, remove() {}, focus() {}, scrollTop: 0, scrollLeft: 0 });
export const $ = () => el(); // render() sets $('#app').innerHTML / $('#layer').innerHTML — a null $ throws
export const $$ = () => [];
export const jsonEqual = () => false; // the test drives same-route navigation explicitly; jsonEqual false keeps the gate branch reachable
export const foldForSearch = s => String(s ?? '').toLowerCase();
export const TODAY = 0;
export const diffD = () => 0;
export const esc = s => String(s ?? '');`),
  ],
  ['/core/i18n.js', stub(`export const t = k => k;`)],
  [
    '/core/store.js',
    stub(`export const S = { ui: {}, prefs: { motion: 'full' } }; // the test drives S.ui
export const D = () => ({ ws: { url: 'p1' } });
export const canSee = () => true;
export const mem = () => null;
export const proj = () => null;
export const task = () => null;
export const team = () => null;`),
  ],
  ['/core/api.js', stub(`export const api = { enabled: false };`)],
  [
    '/components/timer-bar.js',
    stub(`export function stopTimerBar() { globalThis.__timerStops = (globalThis.__timerStops || 0) + 1; } // THE RECORDER
export function startTimerBar() {}
export const runningTimerTaskId = () => null;`),
  ],
  [
    '/core/theme.js',
    stub(`export const applyPrefs = () => {};
export const effectiveDark = () => false;`),
  ],
  [
    '/ui/select.js',
    stub(`export const enhanceSelects = () => {};
export const selectMenu = { close: () => {} };`),
  ],
  [
    '/shell/layout.js',
    stub(`export const fillPage = () => {};
export const renderShell = () => '';`),
  ],
  ['/pages/project.js', stub(`export const ptabs = () => [];`)],
  ['/views/timeline.js', stub(`export const tlAfter = () => {};`)],
  ['/overlays/drawer.js', stub(`export const renderLayer = () => '';`)],
  ['/overlays/popovers.js', stub(`export const placePop = () => {};`)],
  ['/pages/auth.js', stub(`export const renderAuth = () => '';`)],
  // belt-and-braces: no surviving real module may re-introduce the virtual:icons import that aborts the load
  [
    '/core/icons.js',
    stub(`export const ic = () => '';
export const wsLogo = () => '';
export const LOGO = '';`),
  ],
];

export async function resolve(specifier, context, nextResolve) {
  // short-circuit the virtual: SCHEME itself (icons.js's virtual:icons)
  if (specifier.startsWith('virtual:')) return { url: 'data:text/javascript,export const ICONS = {};', shortCircuit: true };
  const resolved = await nextResolve(specifier, context);
  const hit = STUBS.find(([suffix]) => resolved.url.endsWith(suffix));
  if (hit) return { url: hit[1], shortCircuit: true };
  return resolved;
}
