/* SSRF guard suite (Phase 67, WHK-05 / T-67-01). Zero network: the DNS
   lookup is injected (fake resolver), so every case is a pure deny-list
   assertion. Fail-closed contract: refusals and lookup errors both return
   { ok:false, reason } — never a throw. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ssrfOk, pinnedFetch } from '../webhook-ssrf.js';

/* Fake dns.lookup({all:true}) — returns [{ address, family }] entries. */
const resolve = ips => async () => ips.map(a => ({ address: a, family: a.includes(':') ? 6 : 4 }));

const LOOKUP_OK = resolve(['20.42.0.1']);

test('https URL over a public IP passes — the verdict carries the VERIFIED address set (WR-01 pinned-fetch handoff)', async () => {
  const r = await ssrfOk('https://out.logic.azure.com/workflows/x', { lookup: LOOKUP_OK });
  assert.deepEqual(r, { ok: true, addresses: ['20.42.0.1'] });
});

test('http:// is refused — https-only (WHK-05)', async () => {
  const r = await ssrfOk('http://out.logic.azure.com/workflows/x', { lookup: LOOKUP_OK });
  assert.equal(r.ok, false);
  assert.ok(r.reason);
});

test('IPv4 deny-list: loopback, RFC1918, link-local, 0/8', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.9', '172.31.255.1', '192.168.5.5', '169.254.1.1', '0.0.0.1']) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, false, `IP ${ip} must be denied`);
  }
});

test('172.32.0.1 passes — one step outside the 172.16/12 boundary', async () => {
  const r = await ssrfOk('https://host.example/hook', { lookup: resolve(['172.32.0.1']) });
  assert.equal(r.ok, true);
});

test('172.15.255.255 passes — one step below the 172.16/12 lower edge (block spans 172.16.0.0–172.31.255.255)', async () => {
  const r = await ssrfOk('https://host.example/hook', { lookup: resolve(['172.15.255.255']) });
  assert.equal(r.ok, true);
});

test('IPv6 deny-list: ::1, unspecified, link-local, unique-local', async () => {
  for (const ip of ['::1', '::', 'fe80::1', 'fd00::1']) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, false, `IP ${ip} must be denied`);
  }
});

/* Gap closure (Phase 188, WR-07): IPv4-mapped IPv6 must normalize to plain
   IPv4 BEFORE the IPv4 deny-list (dotted AND hex tails), CGNAT 100.64/10,
   6to4 2002::/16 and site-local fec0::/10 must deny, and public mapped /
   just-outside-CGNAT addresses must keep passing. */
test('IPv4-mapped, CGNAT, 6to4 and site-local deny-list (Phase 188 WR-07)', async () => {
  const denied = [
    '::ffff:127.0.0.1', // mapped loopback, dotted tail
    '::ffff:7f00:1', // mapped loopback, hex tail
    '::ffff:10.0.0.5', // mapped RFC1918, dotted tail
    '::ffff:192.168.1.1', // mapped private, dotted tail
    '100.64.0.1', // CGNAT lower edge
    '100.127.255.254', // CGNAT upper edge
    '2002:7f00:1::1', // 6to4 wrapping loopback
    'fec0::1', // site-local
  ];
  for (const ip of denied) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, false, `IP ${ip} must be denied (pre-fix mapped/CGNAT/6to4/site-local slip through)`);
  }
  const allowed = ['100.128.0.1', '::ffff:8.8.8.8']; // one step above CGNAT; public mapped
  for (const ip of allowed) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, true, `IP ${ip} must still pass`);
  }
});

test('multi-IP host: ANY denied IP blocks the whole URL (WHK-05 adjacency)', async () => {
  const r = await ssrfOk('https://host.example/hook', { lookup: resolve(['20.42.0.1', '10.1.2.3']) });
  assert.equal(r.ok, false);
});

/* Phase 190 (188 WR-03): the pre-fix textual prefix regex missed expanded
   loopback/unspecified spellings, IPv4-compatible (::/96) and NAT64
   (64:ff9b::/96) embedded private IPv4, IPv6 multicast ff00::/8, IPv4
   multicast/reserved/broadcast, and let malformed strings through ssrfOk
   entirely (non-IP strings fell past net.isIPv4 into the textual regex).
   Post-fix deniedIp validates with net.isIP fail-closed and range-checks
   numerically, while public addresses (including mapped/NAT64-wrapped
   public IPv4) keep passing. */
test('188 WR-03: numeric IP deny-list blocks alternate IPv6 spellings, embedded IPv4, multicast, reserved and malformed addresses', async () => {
  const denied = [
    '0:0:0:0:0:0:0:1', // expanded loopback
    '0:0:0:0:0:0:0:0', // expanded unspecified
    '::7f00:1', // IPv4-compatible (::/96) wrapping loopback
    '64:ff9b::7f00:1', // NAT64-wrapped loopback
    '::ffff:0:10.0.0.1', // IPv4-translated (::ffff:0:0:0/96) wrapping RFC1918
    '2001::1', // Teredo 2001::/32 (embeds an IPv4 endpoint)
    '64:ff9b:1::a00:1', // local-use NAT64 64:ff9b:1::/48 (RFC 8215) wrapping 10.0.0.1
    'ff02::1', // IPv6 multicast
    '224.0.0.1', // IPv4 multicast
    '240.0.0.1', // reserved 240/4
    '255.255.255.255', // broadcast
    'not-an-ip', // malformed string
    '::gggg', // malformed IPv6
    '1.2.3', // malformed IPv4
  ];
  for (const ip of denied) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, false, `IP ${ip} must be denied (pre-fix it slipped the textual regex)`);
  }
  const allowed = ['20.42.0.1', '::ffff:8.8.8.8', '2606:4700:4700::1111', '64:ff9b::808:808'];
  for (const ip of allowed) {
    const r = await ssrfOk('https://host.example/hook', { lookup: resolve([ip]) });
    assert.equal(r.ok, true, `IP ${ip} must still pass`);
  }
});

test('fail-closed: lookup errors return ok:false, never throw', async () => {
  const r = await ssrfOk('https://host.example/hook', {
    lookup: async () => {
      throw new Error('ENODATA');
    },
  });
  assert.equal(r.ok, false);
  assert.ok(r.reason);
});

test('unparseable URL is refused', async () => {
  const r = await ssrfOk('not-a-url', { lookup: LOOKUP_OK });
  assert.equal(r.ok, false);
});

/* ---- WR-01 fix (v2.4 audit): pinnedFetch — the connect resolves the
   hostname THROUGH the guard-validated set, closing the within-attempt
   rebinding window. request is injected: zero network. ---- */

test('pinnedFetch fail-closed: no pinned addresses or non-https URL reject without connecting', async () => {
  await assert.rejects(() => pinnedFetch('https://host.example/hook', { addresses: [] }), /no pinned addresses/);
  await assert.rejects(() => pinnedFetch('http://host.example/hook', { addresses: ['20.42.0.1'] }), /https-only/);
});

test('pinnedFetch pins the TLS connect to the validated set: the lookup yields ONLY validated IPs, servername keeps the cert host', async () => {
  const seen = {};
  const fakeRes = {
    statusCode: 200,
    headers: { 'retry-after': '7' },
    on(ev, fn) {
      if (ev === 'end') process.nextTick(fn);
    },
  };
  const requestImpl = (url, opts, cb) => {
    seen.url = url;
    seen.servername = opts.servername;
    /* the pinned lookup is exercised in place — a rebinding flip of the
       real DNS can never reach it: it returns the validated set, always */
    opts.lookup('whatever-dns-says.example', {}, (err, addr) => {
      seen.resolved = err ? null : addr;
    });
    process.nextTick(() => cb(fakeRes));
    return { on() {}, write() {}, end() {}, destroy() {} };
  };
  const r = await pinnedFetch('https://host.example/hook', { addresses: ['20.42.0.1'], method: 'POST', body: '{}', request: requestImpl });
  assert.equal(r.ok, true);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('retry-after'), '7');
  assert.equal(seen.url, 'https://host.example/hook');
  assert.equal(seen.servername, 'host.example', 'SNI/cert validation stays on the real hostname');
  assert.equal(seen.resolved, '20.42.0.1', 'the connect resolves through the validated set, never live DNS');
});

test('pinnedFetch surfaces transport errors and honors an already-aborted signal', async () => {
  const requestImpl = () => ({ on() {}, write() {}, end() {}, destroy() {} });
  await assert.rejects(
    () =>
      pinnedFetch('https://host.example/hook', {
        addresses: ['20.42.0.1'],
        request: () => {
          throw new Error('ECONNREFUSED');
        },
      }),
    /ECONNREFUSED/,
  );
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => pinnedFetch('https://host.example/hook', { addresses: ['20.42.0.1'], signal: controller.signal, request: requestImpl }),
    /aborted/,
  );
});
