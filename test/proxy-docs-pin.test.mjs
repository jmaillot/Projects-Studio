/* =====================================================================
   Proxy deployment-guidance pins (Phase 192, plan 192-03, NV2/NV5) —
   the docs-pinning discipline: fs-reads the REAL operator guidance and
   pins every claim to the NV2 compose opt-in default and the NV5
   hop-aware client identity shipped in 192-01, so the docs cannot
   silently drift back to the pre-192 posture:

   - .env.example: TRUST_PROXY stays false with the compose-default-false
     (explicit .env opt-in) comment, and the TRUST_PROXY_HOPS=1 block
     documents the 1-10 range and boot refusal
   - docs/DEPLOY.md: sample env carries TRUST_PROXY_HOPS=1, the note
     documents hop-aware identity (net.isIP, socket fallback), and the
     historic default-true compose interpolation is gone
   - wiki deploy-proxy-dns (EN + FR): the Nginx snippet appends
     X-Forwarded-For ($proxy_add_x_forwarded_for), the four-directive
     wording, and the opt-in default posture replace the stale
     compose-passes-true claim
   - wiki deploy-quickstart / deploy-troubleshooting-limits (EN + FR):
     TRUST_PROXY_HOPS present, stale compose-sets-it claims gone
   ===================================================================== */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('.env.example pins TRUST_PROXY=false and TRUST_PROXY_HOPS=1', () => {
  const env = read('.env.example');
  assert.match(env, /^TRUST_PROXY=false$/m, 'TRUST_PROXY must stay false in .env.example');
  assert.match(env, /^TRUST_PROXY_HOPS=1$/m, 'the TRUST_PROXY_HOPS=1 line must be present');
  assert.ok(env.includes('TRUST_PROXY_HOPS'), 'the hops variable is documented');
  const envText = env.replace(/^# ?/gm, '');
  assert.match(envText, /integer from\s+1 to 10/, 'the accepted integer range 1 to 10 is documented');
  assert.match(envText, /higher than the (?:real )?number of (?:actually )?appending proxies/i, 'the over-count spoofing hazard is documented');
  assert.match(env, /TRUST_PROXY_HOPS[^]*refuses? to boot/, 'the hops comment must state the boot refusal on values outside the range');
  assert.match(env, /^TRUST_PROXY_IPS=$/m, 'the TRUST_PROXY_IPS line (empty = loopback only) must be present');
  assert.match(env, /Socket-peer allowlist[^]*loopback only/, 'the peer allowlist comment must state the loopback-only default');
  assert.match(env, /Socket-peer allowlist[^]*refuses? to boot/, 'the peer allowlist comment must state the boot refusal');
});

test('docs/DEPLOY.md documents the compose opt-in default and hop-aware identity', () => {
  const deploy = read('docs/DEPLOY.md');
  assert.match(deploy, /^TRUST_PROXY_HOPS=1$/m, 'the sample env block must carry TRUST_PROXY_HOPS=1');
  assert.ok(deploy.includes('net.isIP'), 'the IP-literal validation is documented');
  assert.ok(deploy.includes('TRUST_PROXY_HOPS'), 'the hops variable is documented');
  assert.ok(!deploy.includes('${TRUST_PROXY:-true}'), 'the historic default-true compose interpolation literal must be gone');
  assert.match(deploy, /^TRUST_PROXY_IPS=$/m, 'the sample env block must carry TRUST_PROXY_IPS=');
  assert.ok(deploy.includes('TRUST_PROXY_IPS'), 'the socket-peer allowlist is documented in DEPLOY.md');
});

test('wiki proxy pages pin the Nginx X-Forwarded-For directive and opt-in default (EN + FR)', () => {
  for (const lang of ['en', 'fr']) {
    const page = read(`docs/wiki/${lang}/deploy-proxy-dns.md`);
    assert.ok(page.includes('proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;'), `${lang}: the Nginx snippet must append X-Forwarded-For`);
    assert.ok(page.includes('TRUST_PROXY_HOPS'), `${lang}: the hops variable is documented`);
    assert.ok(page.includes('TRUST_PROXY_IPS'), `${lang}: the socket-peer allowlist variable is documented`);
  }
  const en = read('docs/wiki/en/deploy-proxy-dns.md');
  const fr = read('docs/wiki/fr/deploy-proxy-dns.md');
  assert.match(en, /never exceeds the number of proxies\s+that actually append/i, 'EN: the over-count warning must be present');
  assert.match(fr, /ne dépasse\s+jamais le nombre de proxies qui ajoutent/i, 'FR: l’avertissement de sur-comptage doit être présent');
  assert.ok(!en.includes('passes `TRUST_PROXY=true` explicitly'), 'EN: the stale compose-passes-true claim must be gone');
  assert.ok(!fr.includes('passe `TRUST_PROXY=true` explicitement'), 'FR: the stale compose-passes-true claim must be gone');
  assert.match(en, /all four directives/i, 'EN: the Nginx snippet needs four directives');
  assert.match(fr, /quatre directives/i, 'FR: le snippet Nginx a besoin de quatre directives');
});

test('wiki quickstart and troubleshooting pages pin TRUST_PROXY_HOPS and the opt-in default (EN + FR)', () => {
  for (const lang of ['en', 'fr']) {
    const quickstart = read(`docs/wiki/${lang}/deploy-quickstart.md`);
    assert.ok(quickstart.includes('TRUST_PROXY_HOPS'), `${lang} quickstart: the hops variable is documented`);
    assert.match(quickstart, /^TRUST_PROXY_HOPS=1$/m, `${lang} quickstart: the TRUST_PROXY_HOPS=1 line must be present`);
    assert.match(quickstart, /^TRUST_PROXY_IPS=$/m, `${lang} quickstart: the TRUST_PROXY_IPS= line must be present`);

    const limits = read(`docs/wiki/${lang}/deploy-troubleshooting-limits.md`);
    assert.ok(limits.includes('TRUST_PROXY_HOPS'), `${lang} troubleshooting: the hops variable is documented`);
    assert.ok(limits.includes('TRUST_PROXY_IPS'), `${lang} troubleshooting: the peer allowlist variable is documented`);
  }
  const enLimits = read('docs/wiki/en/deploy-troubleshooting-limits.md');
  const frLimits = read('docs/wiki/fr/deploy-troubleshooting-limits.md');
  assert.ok(!enLimits.includes('the bundled compose file sets it'), 'EN: the stale compose-sets-it parenthetical must be gone');
  assert.ok(!(frLimits.includes('le fichier compose') && frLimits.includes('le définit')), 'FR: the stale compose-sets-it parenthetical must be gone');
  assert.ok(!frLimits.includes('le fichier compose fourni le définit'), 'FR: the exact old parenthetical must be gone');
});
