/* =====================================================================
   WEBHOOK SSRF GUARD — Phase 67 (WHK-05, T-67-01) — server-only module.
   =====================================================================
   Per-delivery outbound-URL guard: https-only plus a resolved-IP
   deny-list (re-resolved EVERY attempt to defeat DNS rebinding between
   registration and delivery). Fail-closed contract (oidc.js discipline):
   every refusal or lookup error returns { ok: false, reason } — never a
   throw the caller could turn into a 500. On ok, the VERIFIED address
   set rides the verdict so the delivery fetch can pin the connection to
   it (pinnedFetch below — the WR-01 within-attempt rebinding fix).

   Server-side only: NOT under src/ so Vite never bundles node:dns.
   Zero npm imports (stdlib-only phase); `lookup` is injectable so tests
   run with zero network access.
   ===================================================================== */
import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';

/* IPv4: this-network 0/8, private 10/8 + 172.16/12 + 192.168/16, loopback
   127/8, link-local 169.254/16, CGNAT 100.64/10 (Phase 188 gap closure,
   WR-07), multicast/reserved/broadcast 224/4 + 240/4 + 255.255.255.255
   (Phase 190, WR-03). IPv6: validated numerically (Phase 190, WR-03) —
   net.isIP fail-closed, a small numeric parser expands `::` and rewrites a
   trailing dotted IPv4 quad into two hextets, and range checks cover the
   unspecified/IPv4-compatible ::/96 prefix, IPv4-mapped ::ffff:0:0/96,
   NAT64 64:ff9b::/96 (each extracting the embedded IPv4 and applying the
   IPv4 check), unique-local fc00::/7, link-local fe80::/10, site-local
   fec0::/10, 6to4 2002::/16 and multicast ff00::/8. Alternate spellings of
   denied space (expanded loopback 0:0:0:0:0:0:0:1, hex-mapped tails) can
   no longer slip a textual prefix regex, malformed strings fail closed,
   and public addresses — including mapped/NAT64-wrapped public IPv4 —
   still pass. Anything the parser cannot expand is denied fail-closed. */
const deniedV4Octets = ([a, b]) =>
  a === 0 ||
  a === 10 ||
  a === 127 ||
  (a === 100 && b >= 64 && b <= 127) ||
  (a === 169 && b === 254) ||
  (a === 172 && b >= 16 && b <= 31) ||
  (a === 192 && b === 168) ||
  a >= 224;

/* Expand an IPv6 string into eight numeric 16-bit hextets; null when the
   shape cannot be expanded (caller fails closed). */
function v6Hextets(ip) {
  const v4tail = /(.+):(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip);
  let s = ip;
  if (v4tail) {
    const [a, b, c, d] = [Number(v4tail[2]), Number(v4tail[3]), Number(v4tail[4]), Number(v4tail[5])];
    if (a > 255 || b > 255 || c > 255 || d > 255) return null;
    s = `${v4tail[1]}:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const parts =
    halves.length === 2
      ? head.length + tail.length < 8
        ? [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail]
        : null
      : head.length + tail.length === 8
        ? [...head, ...tail]
        : null;
  if (!parts || parts.length !== 8) return null;
  const h = parts.map(p => (/^[0-9a-f]{1,4}$/i.test(p) ? parseInt(p, 16) : NaN));
  return h.some(Number.isNaN) ? null : h;
}

function deniedIp(ip) {
  const family = net.isIP(ip);
  if (family === 0) return true; // malformed string — fail closed (WR-03)
  if (family === 4) return deniedV4Octets(ip.split('.').map(Number));
  const h = v6Hextets(ip);
  if (!h) return true; // unparsable IPv6 — fail closed (WR-03)
  /* Embedded IPv4: IPv4-compatible ::/96, IPv4-mapped ::ffff:0:0/96,
     IPv4-translated ::ffff:0:0:0/96 (hextets 0:0:0:0:ffff:0, WR-03) and
     NAT64 64:ff9b::/96 all follow the IPv4 allow/deny verdict of their
     tail — a public tail passes, a private/loopback tail denies. Teredo
     2001::/32 and local-use NAT64 64:ff9b:1::/48 are denied by prefix
     below (fail-closed over the whole prefix, no tail carve-out). */
  const embeddedV4 =
    (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && (h[5] === 0 || h[5] === 0xffff)) ||
    (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0xffff && h[5] === 0) ||
    (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0);
  if (embeddedV4) {
    return deniedV4Octets([(h[6] >> 8) & 0xff, h[6] & 0xff, (h[7] >> 8) & 0xff, h[7] & 0xff]);
  }
  return (
    (h[0] & 0xfe00) === 0xfc00 || // unique-local fc00::/7
    (h[0] & 0xffc0) === 0xfe80 || // link-local fe80::/10
    (h[0] & 0xffc0) === 0xfec0 || // site-local fec0::/10
    h[0] === 0x2002 || // 6to4 2002::/16
    (h[0] & 0xff00) === 0xff00 || // multicast ff00::/8
    (h[0] === 0x2001 && h[1] === 0) || // Teredo 2001::/32 (WR-03)
    (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 1) // local-use NAT64 64:ff9b:1::/48 (WR-03)
  );
}

export async function ssrfOk(urlStr, { lookup } = {}) {
  const resolve = lookup || dns.lookup;
  let url;
  try {
    url = new URL(urlStr);
  } catch {
    return { ok: false, reason: 'unparseable-url' };
  }
  if (url.protocol !== 'https:') return { ok: false, reason: 'https-only' };
  let resolved;
  try {
    resolved = await resolve(url.hostname, { all: true, verbatim: true });
  } catch (err) {
    return { ok: false, reason: `lookup-failed: ${err?.code || err?.message || 'error'}` };
  }
  /* dns.lookup({all:true}) yields [{ address, family }]; a bare-string
     array (injected fake) is accepted too. Empty resolution is fail-closed. */
  const addresses = (Array.isArray(resolved) ? resolved : []).map(entry => (typeof entry === 'string' ? entry : entry?.address)).filter(Boolean);
  if (!addresses.length) return { ok: false, reason: 'no-addresses' };
  /* WHK-05 adjacency edge: ONE denied IP blocks the whole URL. */
  const bad = addresses.find(ip => deniedIp(ip));
  if (bad) return { ok: false, reason: `denied-ip: ${bad}` };
  /* WR-01 fix (v2.4 audit): the validated set rides the verdict so the
     delivery fetch can PIN the connection to these exact addresses —
     closing the within-attempt rebinding window (ssrfOk validates the
     resolution, then fetch resolved the hostname AGAIN; a rebinding
     attacker flips DNS in between). */
  return { ok: true, addresses };
}

/* WR-01 fix (v2.4 audit) — pinned transport. A fetch-like POST built on
   node:https whose TLS connect resolves the hostname THROUGH the
   guard-validated address set (fail-closed: no address set → no connect;
   the lookup only ever yields validated IPs, so a DNS flip between
   guard and connect can no longer redirect the request). redirect is a
   no-op (node:https never follows), signal aborts the request — the
   caller passes the same AbortSignal.timeout(10_000) as before. Returns
   the fetch-shaped slice the delivery engine consumes: { ok, status,
   headers: { get } } (the body is drained, never surfaced). `request`
   is injectable so tests run with zero network. */
function pinnedLookup(addresses) {
  let i = 0;
  return (hostname, options, callback) => {
    const address = addresses[i++ % addresses.length];
    process.nextTick(() => callback(null, address, net.isIPv4(address) ? 4 : 6));
  };
}

export function pinnedFetch(urlStr, { addresses, signal, request, ...rest } = {}) {
  return new Promise((resolve, reject) => {
    const fail = reason => reject(Object.assign(new Error(`ssrf: ${reason}`), { code: 'ssrf-refused' }));
    if (!Array.isArray(addresses) || !addresses.length) return fail('no pinned addresses');
    let url;
    try {
      url = new URL(urlStr);
    } catch {
      return fail('unparseable-url');
    }
    if (url.protocol !== 'https:') return fail('https-only');
    const req = (request || https.request)(urlStr, { ...rest, lookup: pinnedLookup(addresses), servername: url.hostname }, r => {
      r.on('data', () => {});
      r.on('error', reject);
      r.on('end', () =>
        resolve({
          ok: r.statusCode >= 200 && r.statusCode < 300,
          status: r.statusCode,
          headers: {
            get: k => {
              const v = r.headers[String(k).toLowerCase()];
              return v == null ? null : Array.isArray(v) ? v[0] : v;
            },
          },
        }),
      );
    });
    req.on('error', reject);
    if (signal) {
      if (signal.aborted) return fail('aborted');
      signal.addEventListener('abort', () => req.destroy(new Error('The operation was aborted')), { once: true });
    }
    if (rest.body) req.write(rest.body);
    req.end();
  });
}
