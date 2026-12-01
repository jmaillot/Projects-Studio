/* =====================================================================
   NAV (mobile menu) — served at /wiki/nav.js through the chrome route
   (src/wiki/, containment-guarded, .js/.css only). Loaded as an EXTERNAL
   module: CSP `script-src 'self'` forbids inline scripts.

   On phones the wiki's sidebar (search box + full section nav) collapses
   behind a burger in the header, so a reader lands on the article instead
   of scrolling past ~1000px of navigation. Desktop is untouched: the
   panel stays permanently open and the burger stays hidden.

   Progressive enhancement, by design:
   - This module adds `wiki-nav-js` to <html>; the stylesheet only
     collapses the panel under that class, so a phone where the script
     never runs keeps the always-expanded nav (degraded, but usable)
     rather than an inert button.
   - The panel's open state is the `data-open` attribute + aria-expanded;
     no state is persisted, so every page load starts collapsed — "reduced
     while browsing" is the default, not something to remember.
   - Escape closes and returns focus to the burger; picking a page closes
     it too (and a bfcache restore re-syncs against the breakpoint).
   ===================================================================== */

const BREAKPOINT = '(max-width: 900px)';

/* The stylesheet collapses the panel only under this class, so a browser
   where this module never runs (CSP block, ancient engine, JS off) keeps
   the always-expanded nav instead of getting a burger that does nothing.
   Set at module top level — before init(), before first paint. */
document.documentElement.classList.add('wiki-nav-js');

function init() {
  const toggle = document.querySelector('.wiki-menu-toggle');
  const panel = document.getElementById('wiki-sidebar-panel');
  const sidebar = document.querySelector('.wiki-sidebar');
  if (!toggle || !panel || !sidebar) return;

  const mq = window.matchMedia(BREAKPOINT);

  const setOpen = open => {
    if (open) panel.setAttribute('data-open', '');
    else panel.removeAttribute('data-open');
    sidebar.classList.toggle('wiki-sidebar--open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  /* Desktop: panel open, burger hidden. Mobile: burger shown, panel closed
     (fresh navigation always starts collapsed). */
  const sync = () => {
    toggle.hidden = !mq.matches;
    setOpen(!mq.matches);
  };

  sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
  else mq.addListener(sync);

  toggle.addEventListener('click', () => {
    setOpen(!panel.hasAttribute('data-open'));
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !mq.matches || !panel.hasAttribute('data-open')) return;
    setOpen(false);
    toggle.focus();
  });

  /* A chosen page navigates away; collapsing first keeps the back/forward
     bfcache restore showing the article, not the open menu. */
  panel.addEventListener('click', e => {
    if (mq.matches && e.target.closest('a')) setOpen(false);
  });

  window.addEventListener('pageshow', e => {
    if (e.persisted) sync();
  });
}

/* Auto-start when loaded as the page module. `type="module"` is deferred by
   definition, so the document is already parsed here — no readiness event
   needed. Guarded so importing the file for tests stays inert. */
if (typeof document !== 'undefined') init();
