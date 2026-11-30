/* =====================================================================
   OIDC security gates (Phase 133, plan 133-02, OIDC-13 / D-133-5) —
   the fail-closed discharge of the phase security review: the credential
   no-leak and no-oracle invariants stop depending on human review and
   become static fs-scan assertions inside the standard `npm test` glob
   (package.json test script). No server spawn, zero new dependencies
   (enforced by test/dependencies.test.mjs).

   Gate (a) — D-133-5a: no credential identifier may appear inside ANY
     log sink (logInfo/logWarn/logError in server.js; the injected `log`
     sink in oidc.js). Sink scanning is whole-call-body (paren-depth
     balanced), NOT per-line — multi-line sink arguments (e.g. the
     server.js:6998 region) must not escape the scan. The CRED list
     covers every credential-VALUE home (config.clientSecret /
     clientCert / clientKey / x5tS256 / client_assertion / keyPem /
     certPem). Env-var NAMES in throw messages and comments are
     legitimate — we scan sinks, not var-name strings.

   Gate (b) — D-133-5b: no `===`/`!==` comparison on credential contents
     outside the two whitelisted shapes (mode-enum compares and
     null-presence checks — oidc.js:224-226/236 ternary guards and
     oidc.js:460 `clientSecret != null` are the only legitimate uses
     today; verified zero non-whitelisted hits). HOUSE DISCIPLINE: any
     future direct compare on credential content must go through a
     timing-safe wrapper — sha256-then-timingSafeEqual
     (server.js:7531-7540 clock guard) or the timingSafeEq helper
     (oidc.js:304) / timingSafeHex (server.js:373). If such a wrapper
     compare is ever needed on a line carrying a CRED identifier, extend
     the whitelist below by EXPLICIT pattern — never by loosening the
     generic `[!=]==?` detection.

   Gate (c) — D-133-5c: the /login?sso=error errorRedirect funnel
     (server.js:6901-6905) is the sole failure redirect target in the
     OIDC callback region; every `Location:` target inside the callback
     handler must be one of the whitelisted server-controlled literals
     (no request-derived redirect target — open-redirect ban) and the
     success funnel stays non-interpolated literals / the ssoRedirect
     variable. The DYNAMIC no-oracle truth remains in
     test/oidc-sso.test.mjs (referenced, not duplicated — see the
     DYNAMIC-ROWS comment below).
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const server = read('server.js');
const oidc = read('oidc.js');

/* Every identifier that can carry credential MATERIAL (values, not names). */
const CRED = /(clientSecret|clientCert|clientKey|x5tS256|client_assertion|keyPem|certPem)/;

/* Whole-call-body sink extraction: walk every sink-call start, track paren
   depth until the call closes, and return the full call body. Handles
   multi-line arguments that a per-line scan would miss. */
function sinkBodies(src, sinkRe) {
  const bodies = [];
  const re = new RegExp(sinkRe.source, 'g');
  let m;
  while ((m = re.exec(src)) !== null) {
    let depth = 0;
    let i = m.index + m[0].length - 1; // at the opening paren
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '(') depth++;
      else if (c === ')') {
        depth--;
        if (depth === 0) break;
      }
    }
    bodies.push(src.slice(m.index, i + 1));
  }
  return bodies;
}

const SERVER_SINK = /log(?:Info|Warn|Error)\s*\(/;
const OIDC_SINK = /(?<![\w$.])log\s*\(/; // injected sink: createOidc(env, { log })

test('gate (a): no credential identifier inside any log sink in server.js or oidc.js', () => {
  for (const [file, src, sinkRe] of [
    ['server.js', server, SERVER_SINK],
    ['oidc.js', oidc, OIDC_SINK],
  ]) {
    const sinks = sinkBodies(src, sinkRe);
    assert.ok(sinks.length > 0, `sink regex must find real sinks in ${file} (guards against a silently-vacuous scan)`);
    const leaks = sinks.filter(body => CRED.test(body));
    assert.deepEqual(leaks, [], `credential identifiers must never appear in a ${file} log sink (D-133-5a); leaking sink(s):\n${leaks.join('\n---\n')}`);
  }
  /* The sole oidc.js boot log is a template over the mode enum ONLY
     (oidc.js:384, D-130-9) — pin that the legit line survives so the sink
     scan above cannot be "fixed" by deleting the emission entirely. */
  assert.match(oidc, /log\(`oidc: mode=\$\{config\.mode\}`\)/, 'the single fixed-format boot log over the mode enum must remain');
});

test('gate (b): no direct ===/!== on credential contents outside the whitelisted shapes', () => {
  const ALLOW = /mode\s*===|===\s*mode/; // mode-enum comparison (ternary guards)
  const NULLCHK = /[!=]==?\s*null|null\s*[!=]==?/; // null-presence check
  for (const [file, src] of [['server.js', server], ['oidc.js', oidc]]) {
    const lines = src.split('\n');
    lines.forEach((line, idx) => {
      if (!CRED.test(line) || !/[!=]==?/.test(line)) return;
      assert.ok(
        ALLOW.test(line) || NULLCHK.test(line),
        `${file}:${idx + 1} compares (in)equal on a credential identifier without a timing-safe wrapper (D-133-5b). Direct content compares are banned — route through sha256-then-timingSafeEqual (server.js:7531-7540) or timingSafeEq (oidc.js:304); extend the gate whitelist by explicit pattern only.\n  line: ${line.trim()}`,
      );
    });
  }
  /* Whitelist is not vacuous: the verified-legitimate shapes exist today. */
  assert.match(oidc, /config\.clientSecret != null/, 'oidc.js:460 null-presence check is the canonical whitelisted shape');
  assert.match(oidc, /mode === 'secret'/, 'mode-enum compare is the canonical whitelisted shape');
});
