/* ADM-02 suite (phase 172-03): the instance-admin effective admission policy
   GET at /api/admin/admission-policy. Pins: the 404/403 authz scoping (no
   namespace oracle for the anonymous, keyed operatorOnly refusal for
   authenticated non-admins — T-172-10), the exact payload shape (booleans +
   two plain arrays, tri-state mapping + wildcard sentinel verbatim — D-05),
   a negative scan asserting no email-shaped string anywhere in the response
   (T-172-09), and the D-06 custody rule that /api/config carries no admission
   domain data (T-172-11). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emailDomainRefusal } from '../domains.js';
import { ADMIN, client, login, signup, startServer } from './helpers/server.mjs';

/* The admin client for a freshly booted harness server (ADMIN_EMAIL is the
   boot-stamped instance admin — D-112). */
const adminClient = async base => (await login(base, ADMIN.email, ADMIN.password)).client;

/* The email-shaped-string negative scan: nothing anywhere in the response
   JSON may look like an address (payload = booleans + domain arrays only). */
const EMAILISH = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/;
const assertNoEmail = data => assert.ok(!EMAILISH.test(JSON.stringify(data)), 'the admission payload must never contain an email-shaped string');

test('anonymous GET is a keyed 404 — the /api/admin namespace has no oracle (D-06)', async () => {
  const server = await startServer();
  try {
    const res = await client(server.base).get('/api/admin/admission-policy');
    assert.equal(res.status, 404);
    assert.equal(res.data.code, 'notFound');
    assert.deepEqual(Object.keys(res.data).sort(), ['code', 'error'], 'the refusal carries nothing beyond the keyed pair');
  } finally {
    await server.stop();
  }
});

test('an authenticated non-instance-admin gets a keyed 403 — operatorOnly, never the payload', async () => {
  const server = await startServer();
  try {
    const signed = await signup(server.base, { name: 'Plain', email: 'plain@plain.example' });
    assert.equal(signed.status, 201, `fixture signup must succeed, got ${signed.status}: ${JSON.stringify(signed.data)}`);
    const res = await signed.client.get('/api/admin/admission-policy');
    assert.equal(res.status, 403);
    assert.equal(res.data.code, 'operatorOnly');
    assert.deepEqual(Object.keys(res.data).sort(), ['code', 'error']);
    assertNoEmail(res.data);
  } finally {
    await server.stop();
  }
});

test('the instance admin reads the exact shape — both doors unset report allowed:true, domains:[] (CR-03 truthfulness fix)', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: undefined, ALLOW_INVITE_DOMAINS: undefined } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, {
      signup: { allowed: true, domains: [] },
      invite: { allowed: true, domains: [] },
    });
    assert.equal(
      emailDomainRefusal('a@totally-open.example', null),
      null,
      'the reported allowed:true matches the domains.js fail-open contract: a null door admits every domain',
    );
    assert.deepEqual(Object.keys(res.data).sort(), ['invite', 'signup'], 'booleans + two arrays ONLY — nothing else on the wire');
    assertNoEmail(res.data);
  } finally {
    await server.stop();
  }
});

test('a real list is emitted sorted and verbatim; an unset invite door inherits the signup list', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: 'b.com,a.com', ALLOW_INVITE_DOMAINS: undefined } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, {
      signup: { allowed: true, domains: ['a.com', 'b.com'] },
      invite: { allowed: true, domains: ['a.com', 'b.com'] },
    });
  } finally {
    await server.stop();
  }
});

test('the invite door can hold its own list, independent of the signup door', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: 'a.com', ALLOW_INVITE_DOMAINS: 'd.com,c.com' } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, {
      signup: { allowed: true, domains: ['a.com'] },
      invite: { allowed: true, domains: ['c.com', 'd.com'] },
    });
  } finally {
    await server.stop();
  }
});

test("the wildcard sentinel passes through VERBATIM as ['*'] when the door is allow-all (D-05)", async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: '*', ALLOW_INVITE_DOMAINS: undefined } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.signup, { allowed: true, domains: ['*'] }, 'the signup wildcard is the bare sentinel');
    assert.deepEqual(res.data.invite, { allowed: true, domains: ['*'] }, 'the unset invite door inherits the wildcard');
  } finally {
    await server.stop();
  }
});

test('one wildcard door and one exact-list door can coexist', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: '*', ALLOW_INVITE_DOMAINS: 'invite-only.example' } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, {
      signup: { allowed: true, domains: ['*'] },
      invite: { allowed: true, domains: ['invite-only.example'] },
    });
  } finally {
    await server.stop();
  }
});

test('set-but-empty ALLOW_SIGNUP_DOMAINS (deny-all) reports allowed:false with the empty array still emitted', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: '', ALLOW_INVITE_DOMAINS: undefined } });
  try {
    const res = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.signup, { allowed: false, domains: [] });
    assert.deepEqual(res.data.invite, { allowed: false, domains: [] }, 'the unset invite door inherits the deny-all');
  } finally {
    await server.stop();
  }
});

test('D-06 custody: /api/config carries no admission domain data', async () => {
  const server = await startServer({ env: { ALLOW_SIGNUP_DOMAINS: 'a.com,b.com', ALLOW_INVITE_DOMAINS: '*' } });
  try {
    const res = await client(server.base).get('/api/config');
    assert.equal(res.status, 200);
    const body = JSON.stringify(res.data);
    assert.ok(!/a\.com/.test(body), '/api/config must not leak a configured signup domain');
    assert.ok(!/b\.com/.test(body), '/api/config must not leak a configured signup domain');
    assert.ok(!body.includes('*'), '/api/config must not carry the wildcard sentinel');
    assert.equal(res.data.signup, true, 'the pre-existing signup BOOLEAN keeps its meaning — it is not widened (D-06)');
    assert.equal(res.data.domains, undefined);
    assert.equal(res.data.admission, undefined);
    /* the admin door still answers with the real lists on its own route */
    const policy = await (await adminClient(server.base)).get('/api/admin/admission-policy');
    assert.deepEqual(policy.data.signup, { allowed: true, domains: ['a.com', 'b.com'] });
    assert.deepEqual(policy.data.invite, { allowed: true, domains: ['*'] });
  } finally {
    await server.stop();
  }
});
