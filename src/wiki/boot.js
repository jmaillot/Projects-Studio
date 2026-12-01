/* Wiki theme boot (135-02) — EXTERNAL script, served at /wiki/boot.js.
   CSP `script-src 'self'` forbids inline scripts, so this lives in its own
   file (135-CONTEXT §Caching & CSP; plan 135-02 objective). It mirrors
   applyPrefs in src/core/theme.js for the wiki's standalone pages: read the
   app's persisted prefs from localStorage ('projects.v2' — src/core/store.js
   STORE_KEY) and apply the theme/accent/density choices to data-* attributes
   on <html> before first paint. Same-origin localStorage read only — no
   cookie, no fetch. When prefs.theme is unset or 'system',
   tokens.css's `:root:not([data-theme='light'])` rule falls back to
   prefers-color-scheme (locked "not OS-only" decision: an explicit stored
   choice is applied here; the media query is only the fallback). */
(function () {
  var prefs = null;
  try {
    var raw = localStorage.getItem('projects.v2');
    prefs = raw ? (JSON.parse(raw) || {}).prefs || null : null;
  } catch (e) {
    prefs = null;
  }
  if (!prefs) return;
  var root = document.documentElement;
  if (prefs.theme && prefs.theme !== 'system') root.setAttribute('data-theme', prefs.theme);
  else root.removeAttribute('data-theme');
  if (prefs.accent && prefs.accent !== 'indigo') root.setAttribute('data-accent', prefs.accent);
  if (prefs.density) root.setAttribute('data-density', prefs.density);
  if (prefs.motion === 'reduce') root.setAttribute('data-motion', 'reduce');
})();
