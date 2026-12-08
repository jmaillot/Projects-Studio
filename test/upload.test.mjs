/* Real file uploads (Phase 12): the raw-body upload endpoint at
   POST /w/:slug/files stores exact bytes flat under DATA_DIR/files/<id>
   behind sameOrigin + member auth, and rejects oversize uploads mid-stream
   with 413 and the stable uploadTooLarge code. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { test } from 'node:test';
import { ADMIN, client, inviteToken, login, signup, startServer, withDb } from './helpers/server.mjs';

/* PREVIEW-01 static guard: the client's upload transport is real XHR —
   the simulated setInterval timer never returns to the upload path. */
test('handleFiles uploads real bytes via XMLHttpRequest with upload.onprogress, no simulated timer (PREVIEW-01)', () => {
  const src = fs.readFileSync(new URL('../src/actions/actions.js', import.meta.url), 'utf8');
  const at = src.indexOf('export function handleFiles');
  assert.ok(at > -1, 'handleFiles exists in actions.js');
  const region = src.slice(at, src.indexOf('IN.uploadFiles', at));
  assert.ok(region.includes('XMLHttpRequest'), 'the upload transport must be XMLHttpRequest (fetch has no upload progress)');
  assert.ok(region.includes('upload.onprogress'), 'the XHR upload progress event drives the bar contract');
  assert.ok(!region.includes('setInterval'), 'the simulated setInterval timer is gone from the upload path');
  assert.ok(region.includes("getElementById('upbar-'"), 'the upbar-<id> progress contract is preserved');
  assert.ok(region.includes("getElementById('upct-'"), 'the upct-<id> percentage contract is preserved');
  assert.ok(region.includes('if (S.ui.offline)'), 'the demo-mode metadata-only early return is preserved (D-12)');
});

/* The harness client only sends JSON; uploads are raw bodies, so POST them
   with plain fetch carrying the captured projects_session cookie. */
function uploadFetch(server, cookie, body, { slug = 'acme', name = 'hello.txt' } = {}) {
  return fetch(`${server.base}/w/${slug}/files?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream' },
    body,
  });
}

test('uploadTooLarge 413: oversize upload rejected mid-stream with its stable code, partial file unlinked, server alive', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(admin.status, 200);

    /* 2 MB against a 1 MB cap — only MAX_UPLOAD_MB matters here, the default
       8 MB MAX_BODY limit is irrelevant to this path. */
    const big = Buffer.alloc(2 * 1024 * 1024, 7);
    const res = await uploadFetch(server, admin.client.cookie(), big, { name: 'big.bin' });
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.code, 'uploadTooLarge');
    assert.equal(data.error, 'Upload too large');

    /* the half-written file must be gone — no partial entry under files/ */
    const filesDir = path.join(server.dataDir, 'files');
    assert.deepEqual(fs.readdirSync(filesDir), []);

    /* WR-05 drain contract: fetch resolved above with the full response, and
       the server still answers on the same port. */
    const alive = await fetch(`${server.base}/api/health`);
    assert.ok(alive.ok);
  } finally {
    await server.stop();
  }
});

/* G-12-3: /api/config discloses the live MAX_UPLOAD_MB knob so the client can
   render the dropzone cap. A non-default harness value proves the field is a
   pass-through of the env knob, not a hardcoded default leaking through. */
test('/api/config carries maxUploadMb from the MAX_UPLOAD_MB env knob (G-12-3)', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '7' } });
  try {
    const res = await fetch(`${server.base}/api/config`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.maxUploadMb, 7);
  } finally {
    await server.stop();
  }
});

/* Plant a file record through the doc-PUT channel (the same way the client
   persists upload metadata) and its binary flat under DATA_DIR/files. */
async function putDoc(admin, mutate) {
  const cur = await admin.client.get('/api/workspaces/acme');
  assert.equal(cur.status, 200);
  const doc = cur.data.doc;
  mutate(doc);
  return admin.client.put('/api/workspaces/acme', { revision: cur.data.revision, doc });
}

async function plantFile(server, admin, id, name, bytes) {
  fs.writeFileSync(path.join(server.dataDir, 'files', id), bytes);
  const res = await putDoc(admin, doc => {
    doc.data = doc.data || {};
    doc.data.files = Array.isArray(doc.data.files) ? doc.data.files : [];
    doc.data.files.push({ id, name, size: bytes.length, type: 'img' });
  });
  assert.equal(res.status, 200, `doc-PUT planting ${name}: ${JSON.stringify(res.data)}`);
}

/* Plain fetch carrying a captured cookie — the harness client is JSON-only.
   Any extra headers (Sec-Fetch-Dest, …) ride through as-is. */
function fileFetch(server, cookie, pathname, { accept = '*/*', redirect, ...extra } = {}) {
  return fetch(`${server.base}${pathname}`, {
    headers: { cookie, accept, ...extra },
    redirect,
  });
}

test('file GET serves exact bytes to members; outsiders, unknown ids and unknown workspaces all 404 (UPLOAD-03)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    await plantFile(server, admin, 'f_png1', 'shot.png', bytes);

    /* byte-identical content for an authorized member */
    const res = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_png1');
    assert.equal(res.status, 200);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes);

    /* an outsider (valid account, no membership) gets 404 with no oracle */
    const outsider = await signup(server.base, { name: 'Outsider', email: 'outsider@test.local' });
    assert.equal(outsider.status, 201);
    const noMembership = await fileFetch(server, outsider.client.cookie(), '/w/acme/file/f_png1');
    assert.equal(noMembership.status, 404);

    /* unknown id on a real workspace → 404 fileNotFound */
    const unknownId = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_missing');
    assert.equal(unknownId.status, 404);
    assert.equal((await unknownId.json()).code, 'fileNotFound');

    /* unknown workspace slug → 404 (code workspaceNotFound, no record probe) */
    const unknownWs = await fileFetch(server, admin.client.cookie(), '/w/nope-ws/file/f_png1');
    assert.equal(unknownWs.status, 404);
  } finally {
    await server.stop();
  }
});

test('D-06 header policy: svg serves attachment/octet-stream, png serves inline/image/png (UPLOAD-04)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    await plantFile(server, admin, 'f_svg1', 'drawing.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'));
    await plantFile(server, admin, 'f_png2', 'pic.png', Buffer.from('png-bytes'));

    const svg = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_svg1');
    assert.equal(svg.status, 200);
    assert.equal(svg.headers.get('content-type'), 'application/octet-stream');
    assert.ok(svg.headers.get('content-disposition').startsWith('attachment'), 'svg must download, never render');
    assert.equal(svg.headers.get('x-content-type-options'), 'nosniff');

    const png = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_png2');
    assert.equal(png.status, 200);
    assert.equal(png.headers.get('content-type'), 'image/png');
    assert.ok(png.headers.get('content-disposition').startsWith('inline'));
    assert.equal(png.headers.get('x-frame-options'), null, 'inline previews must not carry X-Frame-Options: DENY');

    /* T-12-08: a hostile record name cannot split or inject the header */
    await plantFile(server, admin, 'f_evil', 'bad"\r\ninjected: 1.png', Buffer.from('x'));
    const evil = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_evil');
    assert.equal(evil.status, 200);
    /* T-12-08 strips CR/LF/quotes/control chars from the value (spaces and
       colons are legal inside the quoted filename) — the header stays one
       line with the delimiting quotes only, and no injected header exists. */
    assert.equal(evil.headers.get('content-disposition'), `inline; filename="badinjected: 1.png"; filename*=UTF-8''badinjected%3A%201.png`);
    assert.equal(evil.headers.get('injected'), null);
  } finally {
    await server.stop();
  }
});

/* D-13 (revised, plan 12-05): /w/:slug/file/:id is a byte-only route — text/html
   navigations (the old SPA-branch trigger, and what iframe navigations send)
   receive the D-06-governed bytes, never the SPA shell with its X-Frame-Options
   DENY. That holds for inline types under both navigation markers, and for
   attachment types (Always octet-stream + Content-Disposition: attachment). */
test('byte-only file route: Accept: text/html and Sec-Fetch-Dest: document receive the bytes, never the SPA (G-12-1)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const bytes = Buffer.from('negotiation-png-bytes');
    await plantFile(server, admin, 'f_png4', 'nav.png', bytes);
    await plantFile(server, admin, 'f_bin1', 'archive.bin', Buffer.from('archive-bytes'));

    /* Accept: text/html — exactly what Chromium sends on the preview modal's
       iframe navigation and on a top-level paste: the inline PNG bytes, the
       inline disposition, and NO X-Frame-Options of any value. */
    const html = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_png4', { accept: 'text/html' });
    assert.equal(html.status, 200);
    assert.equal(html.headers.get('content-type'), 'image/png');
    assert.ok(html.headers.get('content-disposition').startsWith('inline'));
    assert.deepEqual(Buffer.from(await html.arrayBuffer()), bytes);
    assert.equal(html.headers.get('x-frame-options'), null, 'inline responses must never carry X-Frame-Options');

    /* Sec-Fetch-Dest: document — a real top-level navigation marker — gets the
       same byte answer (the route does not read fetch-metadata). */
    const doc = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_png4', {
      accept: 'text/html',
      'sec-fetch-dest': 'document',
    });
    assert.equal(doc.status, 200);
    assert.equal(doc.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await doc.arrayBuffer()), bytes);
    assert.equal(doc.headers.get('x-frame-options'), null);

    /* Attachment type under the same navigation Accept: attachment +
       octet-stream per D-06, so a pasted attachment URL downloads. */
    const bin = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_bin1', { accept: 'text/html' });
    assert.equal(bin.status, 200);
    assert.ok(bin.headers.get('content-disposition').startsWith('attachment'));
    assert.equal(bin.headers.get('content-type'), 'application/octet-stream');
  } finally {
    await server.stop();
  }
});

/* G-12-4: /w/:slug/file/:id advertises Accept-Ranges: bytes and answers a
   valid single range with 206 + exact Content-Range math + a sliced stream;
   unsatisfiable ranges get 416 with the bytes-star-slash-size form;
   multi-range, wrong-unit and malformed headers are ignored and keep the
   unchanged 200 full body; HEAD extends the contract (same status/headers,
   body never written). */
test('single-range serving: 206 slices with exact math, 416 unsatisfiable, ignored ranges keep 200 (G-12-4)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const bytes = Buffer.alloc(100);
    for (let i = 0; i < 100; i++) bytes[i] = i;
    await plantFile(server, admin, 'f_rng1', 'range.png', bytes);
    const url = '/w/acme/file/f_rng1';

    /* No Range header: unchanged 200 full body, plus the advertisement. */
    const full = await fileFetch(server, admin.client.cookie(), url);
    assert.equal(full.status, 200);
    assert.equal(full.headers.get('accept-ranges'), 'bytes');
    assert.equal(full.headers.get('content-length'), '100');
    assert.deepEqual(Buffer.from(await full.arrayBuffer()), bytes);

    /* Satisfied single range: 206 with exact Content-Range/Content-Length. */
    const first = await fileFetch(server, admin.client.cookie(), url, { range: 'bytes=0-9' });
    assert.equal(first.status, 206);
    assert.equal(first.headers.get('content-range'), 'bytes 0-9/100');
    assert.equal(first.headers.get('content-length'), '10');
    assert.equal(first.headers.get('accept-ranges'), 'bytes');
    assert.deepEqual(Buffer.from(await first.arrayBuffer()), bytes.subarray(0, 10));

    /* Open-end and suffix forms both give the LAST 10 bytes. */
    for (const spec of ['bytes=90-', 'bytes=-10']) {
      const r = await fileFetch(server, admin.client.cookie(), url, { range: spec });
      assert.equal(r.status, 206, spec);
      assert.equal(r.headers.get('content-range'), 'bytes 90-99/100', spec);
      assert.equal(r.headers.get('content-length'), '10', spec);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()), bytes.subarray(90), spec);
    }

    /* Unsatisfiable: 416 with the bytes-star-slash-100 form, empty body. */
    for (const spec of ['bytes=100-', 'bytes=5-2', 'bytes=-0']) {
      const r = await fileFetch(server, admin.client.cookie(), url, { range: spec });
      assert.equal(r.status, 416, spec);
      assert.equal(r.headers.get('content-range'), 'bytes */100', spec);
      assert.equal((await r.arrayBuffer()).byteLength, 0, spec);
    }

    /* Ignored forms (multi-range, malformed, wrong unit): unchanged 200. */
    for (const spec of ['bytes=0-0,10-20', 'bytes=abc', 'items=0-9']) {
      const r = await fileFetch(server, admin.client.cookie(), url, { range: spec });
      assert.equal(r.status, 200, spec);
      assert.equal(r.headers.get('content-length'), '100', spec);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()), bytes, spec);
    }

    /* Ranged HEAD: same status and headers as the GET would produce, body
       never written. */
    const h = await fetch(`${server.base}${url}`, {
      method: 'HEAD',
      headers: { cookie: admin.client.cookie(), range: 'bytes=0-9' },
    });
    assert.equal(h.status, 206);
    assert.equal(h.headers.get('content-range'), 'bytes 0-9/100');
    assert.equal(h.headers.get('content-length'), '10');
  } finally {
    await server.stop();
  }
});

/* CR-01 (plan 12-08 review disposition): a suffix range on a ZERO-byte file
   used to derive end = -1 and emit a malformed `Content-Range: bytes 0--1/0`
   plus a synchronous ERR_OUT_OF_RANGE after the headers were sent. An empty
   representation now ignores the Range header entirely (RFC 9110 range
   handling is optional) and answers 200 with its empty full body. */
test('zero-byte file: any Range header is ignored, clean 200 with empty body (CR-01)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    await plantFile(server, admin, 'f_rng0', 'empty.png', Buffer.alloc(0));
    const url = '/w/acme/file/f_rng0';
    for (const spec of ['bytes=-5', 'bytes=0-', 'bytes=0-9']) {
      const r = await fileFetch(server, admin.client.cookie(), url, { range: spec });
      assert.equal(r.status, 200, spec);
      assert.equal(r.headers.get('content-range'), null, spec);
      assert.equal(r.headers.get('content-length'), '0', spec);
      assert.equal((await r.arrayBuffer()).byteLength, 0, spec);
    }
  } finally {
    await server.stop();
  }
});

/* G-12-5 (T-12-13 reopened, plan 12-07): an anonymous top-level navigation
   to a file URL (Sec-Fetch-Dest: document, or no Fetch Metadata at all) is
   302-redirected to /login?next=<path> BEFORE any workspace/record lookup —
   identical for real, unknown and foreign slugs (no existence oracle). Every
   embed/fetch destination keeps the JSON 401 signInRequired, the outsider
   keeps the D-05 404, and an authenticated member keeps receiving bytes. */
test('anonymous document navigation to a file URL redirects to login with the path preserved; iframe/empty keep 401 (G-12-5)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    await plantFile(server, admin, 'f_red1', 'roundtrip.png', Buffer.from('redirect-png-bytes'));

    /* Anonymous document navigation → 302, path-only relative Location. */
    const doc = await fileFetch(server, '', '/w/acme/file/f_red1', {
      accept: 'text/html',
      'sec-fetch-dest': 'document',
      redirect: 'manual',
    });
    assert.equal(doc.status, 302);
    assert.equal(doc.headers.get('location'), `/login?next=${encodeURIComponent('/w/acme/file/f_red1')}`);

    /* Metadata-less navigation (old browser) → the same 302. */
    const noMeta = await fileFetch(server, '', '/w/acme/file/f_red1', {
      accept: 'text/html',
      redirect: 'manual',
    });
    assert.equal(noMeta.status, 302);
    assert.equal(noMeta.headers.get('location'), `/login?next=${encodeURIComponent('/w/acme/file/f_red1')}`);

    /* HEAD follows the same dispatch: 302, no body. */
    const head = await fetch(`${server.base}/w/acme/file/f_red1`, {
      method: 'HEAD',
      headers: { 'sec-fetch-dest': 'document' },
      redirect: 'manual',
    });
    assert.equal(head.status, 302);

    /* The modal's iframe and fetch consumers keep today's contract. */
    for (const dest of ['iframe', 'empty']) {
      const r = await fileFetch(server, '', '/w/acme/file/f_red1', {
        accept: '*/*',
        'sec-fetch-dest': dest,
      });
      assert.equal(r.status, 401, dest);
      const body = await r.json();
      assert.equal(body.code, 'signInRequired', dest);
      assert.equal(body.error, 'Sign in to continue', dest);
    }

    /* No existence oracle: an unknown slug gets the byte-identical 302. */
    const unknown = await fileFetch(server, '', '/w/nope-ws/file/f_missing', {
      accept: 'text/html',
      'sec-fetch-dest': 'document',
      redirect: 'manual',
    });
    assert.equal(unknown.status, 302);
    assert.equal(unknown.headers.get('location'), `/login?next=${encodeURIComponent('/w/nope-ws/file/f_missing')}`);

    /* The redirect never fires for an authenticated caller: the outsider
       (valid account, no membership) keeps the D-05 404 no-oracle, and a
       member receives the bytes on a document navigation (byte-only route). */
    const outsider = await signup(server.base, { name: 'Outsider 2', email: 'outsider2@test.local' });
    assert.equal(outsider.status, 201);
    const out = await fileFetch(server, outsider.client.cookie(), '/w/acme/file/f_red1', {
      accept: 'text/html',
      'sec-fetch-dest': 'document',
    });
    assert.equal(out.status, 404);

    const member = await fileFetch(server, admin.client.cookie(), '/w/acme/file/f_red1', {
      accept: 'text/html',
      'sec-fetch-dest': 'document',
    });
    assert.equal(member.status, 200);
    assert.deepEqual(Buffer.from(await member.arrayBuffer()), Buffer.from('redirect-png-bytes'));
  } finally {
    await server.stop();
  }
});

test('doc-PUT removing a file record unlinks its binary in the same mutation, idempotently (UPLOAD-05)', async () => {
  const server = await startServer({});
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    await plantFile(server, admin, 'f_keep', 'kept.png', Buffer.from('keep-me'));
    await plantFile(server, admin, 'f_drop', 'dropped.png', Buffer.from('drop-me'));
    /* a binary on disk with NO record must never be swept (strict same-PUT diff) */
    fs.writeFileSync(path.join(server.dataDir, 'files', 'f_orphan'), Buffer.from('no record'));
    const filesDir = path.join(server.dataDir, 'files');

    const res = await putDoc(admin, doc => {
      doc.data.files = doc.data.files.filter(f => f.id !== 'f_drop');
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    const after = fs.readdirSync(filesDir).sort();
    assert.ok(after.includes('f_keep') && after.includes('f_orphan'), `after: ${after}`);
    assert.ok(!after.includes('f_drop'), 'the removed record binary must be unlinked');

    /* idempotent: a repeat doc-PUT with the same doc does not throw or touch the rest */
    const again = await putDoc(admin, doc => {
      doc.data.files = doc.data.files.filter(f => f.id !== 'f_drop');
    });
    assert.equal(again.status, 200, JSON.stringify(again.data));
    const still = fs.readdirSync(filesDir).sort();
    assert.deepEqual(still, after);
  } finally {
    await server.stop();
  }
});

test('uploads are gated: unauthenticated callers get 401 and viewers get 403 readOnlyAccess', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '25' } });
  try {
    /* an unauthenticated POST is rejected before anything is stored */
    const anon = await uploadFetch(server, '', Buffer.from('no cookies'));
    assert.equal(anon.status, 401);
    assert.equal((await anon.json()).code, 'signInRequired');

    /* a read-only member cannot upload either (D-05 / no-oracle rule intact) */
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    /* [2026-11-09 53-02] The guest invite needs exactly one real project (T-53-05). */
    const wsGet = await admin.client.get('/api/workspaces/acme');
    const wsDoc = wsGet.data.doc;
    wsDoc.data.projects = [
      ...(wsDoc.data.projects || []),
      {
        id: 'p_upload_fixture',
        key: 'upload-fixture',
        name: 'Upload fixture',
        private: false,
        members: [],
        perms: {},
        team: null,
        status: 'active',
        allowInviteGuests: true,
      },
    ];
    wsDoc.data.projOrder = [...(wsDoc.data.projOrder || []), 'p_upload_fixture'];
    assert.equal(
      (await admin.client.put('/api/workspaces/acme', { revision: wsGet.data.revision, doc: wsDoc })).status,
      200,
      'the upload fixture project is created',
    );
    const invite = await admin.client.post('/api/workspaces/acme/invites', { emails: ['viewer@test.local'], role: 'Viewer', project: 'p_upload_fixture' });
    assert.equal(invite.status, 201);
    const accepted = await client(server.base, 'viewer').post(`/api/invites/${encodeURIComponent(inviteToken(invite.data.invites[0].url))}/accept`, {
      name: 'Viewer',
      email: 'viewer@test.local',
      password: 'password-1234',
    });
    assert.equal(accepted.status, 201);
    const viewer = await login(server.base, 'viewer@test.local', 'password-1234');
    const res = await uploadFetch(server, viewer.client.cookie(), Buffer.from('viewer bytes'));
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'readOnlyAccess');
    assert.deepEqual(fs.readdirSync(path.join(server.dataDir, 'files')), []);
  } finally {
    await server.stop();
  }
});

/* =====================================================================
   164-05 (D-13): the ordered-cleanup contract per caller. 164-04 fixed
   uploadBinary's funnel (destroy → await writer close → await unlink →
   settle), but all three call sites inherit the contract through its
   internals alone — so each caller gets its own cells here:

   - overflow → keyed 413 with the artifact PROVABLY absent AFTER the
     response body has been read (the boundary the archived red failed at)
   - the accepted envelope pinned both ways: exactly the cap is accepted,
     cap plus one is refused with absence
   - an abandoned raw socket leaves no survivor (bounded poll, never a
     fixed sleep) with the server still answering health

   Cells ride the env cap knobs only — zero product bytes. Names carry
   the `164-05 <caller>` prefix and deliberately avoid the reserved
   proof-slot selector phrase (code + status literal pair), which stays
   the property of the single pre-existing named case below; plan 164-06
   selects exactly one test by that phrase, so it must keep matching
   exactly one test in this file.
   ===================================================================== */

/* --- file caller (POST /w/:slug/files, MAX_UPLOAD_MB cap) -------------- */

test('164-05 file caller overflow: oversized body answers the stable too-large code with the artifact provably absent after the response is read (D-13)', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    assert.equal(admin.status, 200);

    /* 2 MiB against a 1 MiB cap. Ordered-contract restatement of the
       pre-existing oversize test (left byte-unchanged by the diff gate). */
    const big = Buffer.alloc(2 * 1024 * 1024, 7);
    const res = await uploadFetch(server, admin.client.cookie(), big, { name: 'overflow.bin' });
    assert.equal(res.status, 413);
    const data = await res.json(); // body fully read — the archived red's failure boundary
    assert.equal(data.code, 'uploadTooLarge');
    assert.equal(data.error, 'Upload too large');

    /* ONLY NOW, after the response has been consumed, absence must hold —
       uploadBinary awaits the unlink BEFORE the 413 rejects. */
    assert.deepEqual(fs.readdirSync(path.join(server.dataDir, 'files')), []);

    const alive = await fetch(`${server.base}/api/health`);
    assert.ok(alive.ok);
  } finally {
    await server.stop();
  }
});

test('164-05 file caller boundary: exactly the cap is accepted with exact bytes on disk, cap plus one is refused with the artifact absent', async () => {
  const cap = 1024 * 1024;

  /* Half one — a body of EXACTLY the cap is accepted and stored intact. */
  const ok = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(ok.base, ADMIN.email, ADMIN.password);
    const exact = Buffer.alloc(cap, 0x41);
    const res = await uploadFetch(ok, admin.client.cookie(), exact, { name: 'exact.bin' });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.id, 'the accepted upload carries an id');
    assert.deepEqual(fs.readFileSync(path.join(ok.dataDir, 'files', body.id)), exact, 'the on-disk artifact is exactly the bytes sent');
  } finally {
    await ok.stop();
  }

  /* Half two — cap plus one is refused with the keyed code and nothing left. */
  const over = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(over.base, ADMIN.email, ADMIN.password);
    const tooBig = Buffer.alloc(cap + 1, 0x41);
    const res = await uploadFetch(over, admin.client.cookie(), tooBig, { name: 'over.bin' });
    assert.equal(res.status, 413);
    assert.equal((await res.json()).code, 'uploadTooLarge');
    assert.deepEqual(fs.readdirSync(path.join(over.dataDir, 'files')), []);
  } finally {
    await over.stop();
  }
});

test('164-05 file caller abort: abandoned socket leaves no survivor (bounded poll) and the server answers health', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const filesDir = path.join(server.dataDir, 'files');

    /* Raw socket: declare a 2 MiB body, deliver HALF of it (below the cap —
       no overflow), then destroy the socket without an end-of-body. This
       exercises the guarded close path (plain 499, no code literal) that
       164-04 added. The 100ms fixture delay only guarantees the partial
       body reached the server before the RST — no assertion rides on it. */
    const head = [
      `POST /w/acme/files?name=${encodeURIComponent('aborted.bin')} HTTP/1.1`,
      `Host: 127.0.0.1:${server.port}`,
      `Cookie: ${admin.client.cookie()}`,
      'Content-Type: application/octet-stream',
      'Content-Length: 2097152',
      'Connection: close',
      '',
      '',
    ].join('\r\n');
    await new Promise(resolve => {
      const sock = net.connect(server.port, '127.0.0.1');
      sock.on('error', () => resolve()); // a server-side RST on abandon is expected
      sock.on('connect', () => {
        sock.write(head);
        sock.write(Buffer.alloc(1024 * 1024, 0x42));
        setTimeout(() => {
          sock.destroy();
          resolve();
        }, 100);
      });
    });

    /* Absence by POLLING on the outcome — 5 s bound at 25 ms intervals —
       never a fixed sleep. */
    const deadline = Date.now() + 5000;
    let empty = false;
    while (Date.now() < deadline) {
      if (fs.readdirSync(filesDir).length === 0) {
        empty = true;
        break;
      }
      await new Promise(r => setTimeout(r, 25));
    }
    assert.ok(empty, 'the files directory holds no survivor within the 5 s bound');

    /* The abandoned request must not have wedged the server. */
    const alive = await fetch(`${server.base}/api/health`, { headers: { connection: 'close' } });
    assert.ok(alive.ok);
  } finally {
    await server.stop();
  }
});

/* --- backup caller (POST /api/backup/restore/upload, BACKUP_UPLOAD_MB) -- */

/* Fixture recipe from backup-routes.test.mjs: the restore-upload path writes
   its temporary file into the data dir's backups/ sibling and does NOT create
   the directory itself, so create it before the request. The upload rides
   RESTORE_USE: grant backup_operator, then restore_operator on top. */
function restoreUploadFetch(server, cookie, body) {
  return fetch(`${server.base}/api/backup/restore/upload?name=${encodeURIComponent('big-export.tar.gz')}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/octet-stream', connection: 'close' },
    body,
  }).then(async res => ({ status: res.status, data: await res.json().catch(() => null) }));
}

const tempUploadFiles = srv =>
  fs.readdirSync(path.join(srv.dataDir, 'backups')).filter(name => name.startsWith('.upload-'));

async function makeRestoreOp(server, email) {
  const joined = await signup(server.base, { name: 'Restore Op', email });
  assert.equal(joined.status, 201, `signup ${email}`);
  const userId = withDb(server.dbPath, db => db.prepare('select id from users where email = ?').get(email).id);
  const admin = (await login(server.base, ADMIN.email, ADMIN.password)).client;
  const backupGrant = await admin.post('/api/auth/operator/instance-roles', { userId, role: 'backup_operator' });
  assert.equal(backupGrant.status, 200, `backup grant: ${JSON.stringify(backupGrant.data)}`);
  const restoreGrant = await admin.post('/api/auth/operator/instance-roles', { userId, role: 'restore_operator' });
  assert.equal(restoreGrant.status, 200, `restore grant: ${JSON.stringify(restoreGrant.data)}`);
  const operator = await login(server.base, email, 'password-1234');
  assert.equal(operator.status, 200);
  return operator.client;
}

test('164-05 backup caller overflow: oversized restore upload answers the stable too-large code with no temporary upload file left (D-13)', async () => {
  const server = await startServer({ env: { BACKUP_UPLOAD_MB: '1' } });
  try {
    fs.mkdirSync(path.join(server.dataDir, 'backups'), { recursive: true });
    const op = await makeRestoreOp(server, 'restore-op-overflow@test.local');

    /* One upload per server so the route's attempt throttle can never be
       mistaken for a contract failure (T-164-13). */
    const res = await restoreUploadFetch(server, op.cookie(), Buffer.alloc(2 * 1024 * 1024, 0x5a));
    assert.equal(res.status, 413);
    assert.equal(res.data.code, 'uploadTooLarge');

    /* Seam guarantee by construction: on the overflow path uploadBinary
       completes its awaited unlink BEFORE the 413 rejects. Match the
       temporary prefix only — a published archive would legitimately live
       in this directory. */
    assert.deepEqual(tempUploadFiles(server), []);
  } finally {
    await server.stop();
  }
});

test('164-05 backup caller boundary: cap plus one is refused with no temporary file; exactly the cap is not refused as too large', async () => {
  const cap = 1024 * 1024;

  /* Half one — EXACTLY the cap: assert ONLY what the seam guarantees, that
     the response is NOT the too-large refusal (cap comparison stayed
     strict-greater-than). The garbage body's exact refusal shape (400
     restoreUploadInvalid vs 500) is the route's business, not this seam's,
     and the exact-cap temp file is removed by the route's own
     fire-and-forget unlink — an absence assertion there could only green by
     timing (P3), so none is made. */
  const exact = await startServer({ env: { BACKUP_UPLOAD_MB: '1' } });
  try {
    fs.mkdirSync(path.join(exact.dataDir, 'backups'), { recursive: true });
    const op = await makeRestoreOp(exact, 'restore-op-exact@test.local');
    const res = await restoreUploadFetch(exact, op.cookie(), Buffer.alloc(cap, 0x5a));
    assert.notEqual(res.status, 413, 'an exact-cap body must not be refused as too large');
    assert.notEqual(res.data.code, 'uploadTooLarge', 'the too-large code must not fire at the exact cap');
  } finally {
    await exact.stop();
  }

  /* Half two — cap plus one: refused with the keyed code and no temp file
     left (the same awaited-unlink seam guarantee as the overflow cell). */
  const over = await startServer({ env: { BACKUP_UPLOAD_MB: '1' } });
  try {
    fs.mkdirSync(path.join(over.dataDir, 'backups'), { recursive: true });
    const op = await makeRestoreOp(over, 'restore-op-over@test.local');
    const res = await restoreUploadFetch(over, op.cookie(), Buffer.alloc(cap + 1, 0x5a));
    assert.equal(res.status, 413);
    assert.equal(res.data.code, 'uploadTooLarge');
    assert.deepEqual(tempUploadFiles(over), []);
  } finally {
    await over.stop();
  }
});

/* --- logo caller (POST /w/:slug/logo, MAX_UPLOAD_MB cap) ---------------- */

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function postLogoFetch(base, cookie, bytes) {
  return fetch(`${base}/w/acme/logo`, { method: 'POST', headers: { cookie }, body: bytes });
}

test('164-05 logo caller overflow: oversized body answers the stable too-large code — not the sniff refusal — with the logos directory empty (D-13)', async () => {
  const server = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(server.base, ADMIN.email, ADMIN.password);
    const res = await postLogoFetch(server.base, admin.client.cookie(), Buffer.alloc(2 * 1024 * 1024, 0x33));
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.code, 'uploadTooLarge');
    assert.notEqual(data.code, 'invalidLogo', 'the cap decides BEFORE any sniffing happens');

    /* Absence strictly after the response body has been read. */
    assert.deepEqual(fs.readdirSync(path.join(server.dataDir, 'logos')), []);
  } finally {
    await server.stop();
  }
});

test('164-05 logo caller boundary: exact-cap image accepted and stored, cap plus one refused with the logos directory empty', async () => {
  const cap = 1024 * 1024;

  /* Half one — exactly the cap with a valid PNG signature: accepted, and a
     real complete artifact lands (the logo caller reads the first bytes
     immediately after the await — the boundary-success contract). */
  const ok = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(ok.base, ADMIN.email, ADMIN.password);
    const exact = Buffer.concat([PNG_HEAD, Buffer.alloc(cap - PNG_HEAD.length, 0x33)]);
    const res = await postLogoFetch(ok.base, admin.client.cookie(), exact);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.logo?.url, 'the accepted logo carries its versioned url');
    const logosDir = path.join(ok.dataDir, 'logos');
    const stored = fs.readdirSync(logosDir);
    assert.equal(stored.length, 1, 'exactly one logo file lands');
    assert.deepEqual(fs.readFileSync(path.join(logosDir, stored[0])), exact, 'the stored artifact is complete and byte-identical');
  } finally {
    await ok.stop();
  }

  /* Half two — cap plus one: refused with absence. */
  const over = await startServer({ env: { MAX_UPLOAD_MB: '1' } });
  try {
    const admin = await login(over.base, ADMIN.email, ADMIN.password);
    const tooBig = Buffer.concat([PNG_HEAD, Buffer.alloc(cap + 1 - PNG_HEAD.length, 0x33)]);
    const res = await postLogoFetch(over.base, admin.client.cookie(), tooBig);
    assert.equal(res.status, 413);
    assert.equal((await res.json()).code, 'uploadTooLarge');
    assert.deepEqual(fs.readdirSync(path.join(over.dataDir, 'logos')), []);
  } finally {
    await over.stop();
  }
});
