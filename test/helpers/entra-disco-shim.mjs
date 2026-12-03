/* Phase 142 (D-09) test-only entra discovery shim.
   The OIDC server under test runs as a CHILD process (test/helpers/server.mjs
   spawns `node server.js`), so the suite's in-process fetch patch cannot reach
   its discovery call. This module is loaded INTO the child via
   `NODE_OPTIONS=--import <this file>` (passed through startServer's env by the
   entra variant of test/groups-sso.test.mjs's oidcEnv('entra')) and is INERT
   unless GR8R_ENTRA_DISCO_SHIM=1 — generic-mode servers are untouched.

   When active it rewrites EXACTLY one request — the entra discovery fetch to
   `https://login.microsoftonline.com/<tenant>/.well-known/openid-configuration`
   — returning a discovery document whose `issuer` equals the entra issuer
   (oidc.js's D-141-14 exact compare passes) and whose jwks_uri /
   token_endpoint / authorization_endpoint point at the in-test mock IdP base
   (GR8R_MOCK_IDP_BASE). Everything else delegates to the original fetch, so
   JWKS / token POST / authorize flow to the mock over real localhost HTTP with
   zero interception. No source change, no dependency, and no re-introduction
   of the D-140-9-deleted test-only issuer override. */
const tenant = process.env.OIDC_TENANT_ID || '';
const mockBase = process.env.GR8R_MOCK_IDP_BASE || '';
if (process.env.GR8R_ENTRA_DISCO_SHIM === '1' && tenant && mockBase) {
  const entraIssuer = `https://login.microsoftonline.com/${tenant}/v2.0`;
  /* ensureDisco (oidc.js) appends /.well-known/openid-configuration to the
     issuer verbatim — the real Microsoft discovery shape (tenant/v2.0/...). */
  const discoUrl = `${entraIssuer}/.well-known/openid-configuration`;
  const origFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
    if (url === discoUrl) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            issuer: entraIssuer,
            jwks_uri: `${mockBase}/jwks`,
            token_endpoint: `${mockBase}/token`,
            authorization_endpoint: `${mockBase}/oauth2/v2.0/authorize`,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      );
    }
    return origFetch(input, init);
  };
}
