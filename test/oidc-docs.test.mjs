/* =====================================================================
   OIDC docs fidelity (Phase 105, plan 105-02, OIDCDOC-01/02/03) —
   the docs-pinning discipline: fs-reads the REAL docs and pins every
   claim to server.js:6673-6727 semantics so the docs cannot silently
   drift from the code:

   - DEPLOY.md: the linking-policy section LEADS with OIDC_TRUST_TENANT_EMAIL
     for Azure AD work/school tenants, pins the guest carve-out
     (acct=1 / external idp → literal email_verified required), and carries
     the symptom→cause table; the stale "check tenant email verification"
     operator note is GONE
   - DEPLOY.md: the Azure group-claim prerequisites carry the Object-ID
     GUID copy-path that feeds the /governance mappings paste form
   - .env.example: the OIDC_TRUST_TENANT_EMAIL comment carries the why,
     the guest carve-out, the true/1/yes/on token list, and the DEPLOY.md
     pointer
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8');
const deploy = read('docs/DEPLOY.md');
const envExample = read('.env.example');

test('DEPLOY.md linking policy leads with OIDC_TRUST_TENANT_EMAIL for Azure AD work/school tenants', () => {
  assert.match(
    deploy,
    /\*\*Azure AD work\/school tenants:\*\*[^]*OIDC_TRUST_TENANT_EMAIL=true/,
    'the linking-policy section must lead with the flag for work/school tenants whose tokens omit email_verified',
  );
  assert.match(
    deploy,
    /OIDC_TRUST_TENANT_EMAIL=true[^]*pinned-tenant members only/,
    'the substitution must be scoped to pinned-tenant members (tid match, non-guest)',
  );
  assert.match(deploy, /covers both account linking and JIT provisioning/, 'the substitution covers linking AND JIT provisioning (server.js:6724)');
});

test('DEPLOY.md pins the guest carve-out: acct=1 / external idp always need the literal claim', () => {
  assert.match(deploy, /\*\*Guest carve-out:\*\*[^]*acct=1/, 'guest carve-out must name the acct=1 shape');
  assert.match(
    deploy,
    /Guest carve-out:[^]*external-IdP identities[^]*`email_verified: true` claim[^]*the flag never applies to them/,
    'guests and external-IdP identities always require the literal email_verified: true claim',
  );
});

test('DEPLOY.md carries the symptom→cause table; the stale operator note is gone', () => {
  assert.match(deploy, /\| Symptom \| Cause \| Fix \|/, 'symptom→cause markdown table must exist');
  assert.match(
    deploy,
    /"Sign-in with Microsoft failed" \(generic error\)[^]*Azure AD work\/school token omits `email_verified`[^]*OIDC_TRUST_TENANT_EMAIL=true/,
    'row 1: generic error → missing claim → set the flag',
  );
  assert.match(deploy, /Guest sign-in fails[^]*fix at the IdP|Verify the guest's email at the IdP/, 'row 2: guest failure → fix at the IdP');
  assert.doesNotMatch(
    deploy,
    /check that the account's email is verified in the tenant/,
    'the wrong "check tenant email verification" operator note must be gone',
  );
});

test('DEPLOY.md Azure prerequisites carry the Object-ID GUID copy-path for the mappings form', () => {
  assert.match(deploy, /Groups → your group → Overview → copy \*\*Object ID\*\*/, 'the explicit Entra copy-path must be present');
  assert.match(deploy, /copy \*\*Object ID\*\*[^]*pasted into the \/governance mappings form/, 'the GUID feeds the /governance mappings paste form');
  /* OIDCDOC-02 also requires the manifest edit + assignment (pre-existing pins) */
  assert.match(deploy, /groupMembershipClaims`? to\s*\n?\s*`"ApplicationGroup"`/, 'manifest edit present');
  assert.match(deploy, /Enterprise applications → your app → Users and groups/, 'assignment path present');
});

test('.env.example OIDC_TRUST_TENANT_EMAIL comment carries why + guest carve-out + token list + DEPLOY.md pointer', () => {
  const block = envExample.match(/(?:^|\n)(#[^\n]*\n)+OIDC_TRUST_TENANT_EMAIL=/);
  assert.ok(block, 'the comment block directly above OIDC_TRUST_TENANT_EMAIL= must exist');
  const comment = block[0];
  assert.match(comment, /work\/school tokens omit|omit the .*email_verified/, 'the why: work/school tokens omit the claim');
  assert.match(comment, /acct=1|external idp/i, 'the guest carve-out must name the guest shapes');
  assert.match(comment, /the flag never applies to them|never applies to guests/i, 'the flag never applies to guests');
  assert.match(comment, /true\/1\/yes\/on/, 'the accepted token list');
  assert.match(comment, /docs\/DEPLOY\.md/, 'the pointer to DEPLOY.md');
});

/* =====================================================================
   Phase 133 (plan 133-03, OIDC-12) — pins for the reworked three-mode
   OIDC section. Every matrix row / checklist step / AADSTS row /
   rotation step below is load-bearing: deleting any of them from
   DEPLOY.md trips a pin, so the docs cannot drift from the verified
   semantics (oidc.js readConfig ground truth + Microsoft Learn AADSTS
   reference, fetched 2026-11-30). AADSTS9002327 is deliberately NOT
   pinned: verified ABSENT on the official reference page (OQ2 branch
   B) — it must not be introduced into the docs.
   ===================================================================== */

test('DEPLOY.md choosing-a-mode framing: three modes, pkce default, credential only selects', () => {
  assert.match(deploy, /\*\*Choosing a mode\.\*\*/, 'the choosing-a-mode framing must exist');
  assert.match(deploy, /`pkce` — the documented default for self-hosters\./, 'pkce is the documented default (nothing to rotate)');
  assert.match(deploy, /- \*\*`secret`\*\*/, 'secret mode listed');
  assert.match(deploy, /- \*\*`cert`\*\*/, 'cert mode listed');
  assert.match(deploy, /mutually exclusive modes, resolved once at boot/, 'modes are mutually exclusive and boot-resolved');
  assert.match(deploy, /The credential environment variable only \*\*selects\*\* the mode/, 'the credential only SELECTS the mode');
});

test('DEPLOY.md activation rule rewritten: dual selector (Entra tenant OR generic issuer), secret NOT required', () => {
  assert.match(
    deploy,
    /SSO turns on only when `OIDC_ENABLED=true` \*\*and\*\* exactly one\s*\nidentity selector is set/,
    'activation = ENABLED + exactly one identity selector (dual-selector rule)',
  );
  assert.match(
    deploy,
    /`OIDC_TENANT_ID` \(Microsoft Entra\) or\s*\n`OIDC_ISSUER_URL` \(any standard OIDC provider\)/,
    'both selectors named in the activation rule',
  );
  assert.match(
    deploy,
    /Setting both stops the boot with a\s*\nnamed `oidc:` refusal \(fail-closed\); setting neither leaves SSO off/,
    'ambiguity stops the boot; absence leaves SSO off',
  );
  assert.match(
    deploy,
    /`OIDC_CLIENT_SECRET` is NOT part of the activation set: with a valid selector alone\s*\nthe app runs in `pkce` mode/,
    'the secret is explicitly excluded from the activation set',
  );
  assert.match(deploy, /`OIDC_CLIENT_ID` is required in every mode/, 'client ID required in both families');
  assert.doesNotMatch(
    deploy,
    /complete variable\s*\nset \(`OIDC_TENANT_ID`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`\)/,
    'the stale secret-required activation rule must be gone',
  );
  assert.doesNotMatch(deploy, /A partial base set/, 'the stale "partial base set" wording must be gone');
});

test('DEPLOY.md pins the boot-time ambiguity refusals as the validation surface', () => {
  assert.match(deploy, /\*\*Boot-time validation \(fail-closed\)\.\*\*/, 'boot-validation section exists');
  assert.match(deploy, /`OIDC_CLIENT_SECRET` and `OIDC_CLIENT_CERT` both set/, 'SECRET+CERT ambiguity documented');
  assert.match(deploy, /`OIDC_CLIENT_CERT` set without `OIDC_CLIENT_KEY`/, 'CERT-without-KEY ambiguity documented');
  assert.match(deploy, /an inline var and its `_FILE` variant both set/, 'inline+_FILE ambiguity documented');
  assert.match(deploy, /not owner-only \(mode 0600\)/, 'key-file 0600 rule documented');
  assert.match(deploy, /stops the boot with a\s*\nnamed `oidc:` error/, 'fail-closed boot exit framing');
});

test('DEPLOY.md per-mode Entra setup checklists: pkce public-client flows, secret value, cert upload', () => {
  assert.match(
    deploy,
    /\*\*pkce mode:\*\* App registration → Authentication → \*\*Allow public client flows\*\* = \*\*Yes\*\*/,
    'pkce branch: the public-client flows toggle',
  );
  assert.match(deploy, /redirect-URI\s*\nallowlisting is the primary boundary/, 'pkce branch: redirect-URI allowlisting is the primary boundary');
  assert.match(deploy, /\*\*secret mode:\*\* Certificates & secrets → New client secret/, 'secret branch: the secret creation step');
  assert.match(deploy, /copy the \*\*value\*\* \(not the\s*\nsecret ID\)/, 'secret branch: value not Secret-ID');
  assert.match(deploy, /\*\*cert mode:\*\* Certificates & secrets → Certificates → Upload certificate/, 'cert branch: the cert-upload step');
  assert.match(deploy, /upload the\s*\ncertificate's \*\*public part\*\*/, 'cert branch: public part only');
  assert.match(deploy, /`x5t#S256` \(the SHA-256 of the certificate DER\)/, 'cert branch: x5t#S256 thumbprint note');
  assert.match(deploy, /RSA key of at least 2048 bits/, 'cert branch: RSA >=2048 requirement');
});

test('DEPLOY.md env-var matrix: every operator OIDC_* var with mode/default/effect', () => {
  assert.match(deploy, /\| Variable \| Modes \| Default \| Effect \|/, 'the matrix table exists');
  for (const v of [
    'OIDC_ENABLED',
    'OIDC_TENANT_ID',
    'OIDC_CLIENT_ID',
    'OIDC_CLIENT_SECRET',
    'OIDC_CLIENT_CERT',
    'OIDC_CLIENT_KEY',
    'OIDC_SSO_ONLY',
    'OIDC_SCOPES',
    'OIDC_TRUST_TENANT_EMAIL',
  ]) {
    assert.ok(deploy.includes(`\`${v}\``), `matrix must document ${v}`);
  }
  for (const v of ['OIDC_CLIENT_SECRET', 'OIDC_CLIENT_CERT', 'OIDC_CLIENT_KEY']) {
    assert.match(deploy, new RegExp(`\\\`${v}\\\` \\(\\+\\\`_FILE\\\`\\)`), `matrix must document ${v} (+_FILE variant)`);
  }
  assert.match(deploy, /`_FILE` must be owner-only 0600/, 'the key-file 0600 requirement in the matrix');
  /* W1: the selector-aware rows cannot silently regress */
  assert.match(
    deploy,
    /\| `OIDC_TENANT_ID` \| Entra selector \| — \(one selector required\) \|/,
    'OIDC_TENANT_ID is the Entra selector (exactly one selector required)',
  );
  assert.match(deploy, /\| `OIDC_ISSUER_URL` \| generic selector \|/, 'OIDC_ISSUER_URL is the generic selector');
  assert.match(deploy, /\| `OIDC_TRUST_TENANT_EMAIL` \| Entra only \|/, 'the trust flag is Entra-only');
  /* Assemble the deleted name so the COMPAT-03 grep gate (V1) has zero hits
     in tracked sources while this assertion still checks the FULL name. */
  const overrideName = ['OIDC_ISSUER', 'OVERRIDE'].join('_');
  assert.ok(!deploy.includes(overrideName), 'the test-only override is deleted (COMPAT-03); the generic selector is documented (Phase 141)');
  assert.doesNotMatch(deploy, /OIDC_TEST_CLOCK_TOKEN/, 'the test clock token is not an operator var — excluded from the matrix');
});

test('DEPLOY.md "Why PKCE always" rationale: verifier in every mode, fresh per attempt, RFC 9700/OAuth 2.1', () => {
  assert.match(deploy, /\*\*Why PKCE always\.\*\*/, 'the rationale section exists');
  assert.match(deploy, /`code_verifier` on every token exchange in all\s*\nthree modes/, 'verifier sent in every mode (oidc.js:464 unconditional)');
  assert.match(deploy, /A fresh\s*\nverifier is generated for every login attempt/, 'fresh verifier per attempt');
  assert.match(deploy, /RFC 9700 and the\s*\nOAuth 2\.1 draft/, 'RFC 9700 / OAuth 2.1 alignment');
});

test('DEPLOY.md merged AADSTS diagnosis table: verified rows, no-UI-disclosure, boot-first ordering', () => {
  assert.match(deploy, /\*\*Diagnosing a failed exchange\.\*\*/, 'the diagnosis section exists');
  assert.match(
    deploy,
    /Projects Studio surfaces \*\*no\*\* IdP error detail anywhere[^]*generic `\/login\?sso=error`/,
    'the no-UI-disclosure statement (generic sso=error, D-02)',
  );
  assert.match(
    deploy,
    /look one up \(with its trace\/correlation ID\) at\s*\n`https:\/\/login\.microsoftonline\.com\/error\?code=<code>`/,
    'the lookup pointer',
  );
  // Verified code set — semantics per Microsoft Learn (research-corrected; the
  // ROADMAP's 50148/7000215 mapping was wrong and must not return).
  for (const code of ['7000215', '7000218', '7000222', '700025', '700027', '50148']) {
    assert.match(deploy, new RegExp(`AADSTS${code}`), `the table must carry verified AADSTS row ${code}`);
  }
  assert.doesNotMatch(deploy, /AADSTS9002327/, '9002327 was verified absent from Microsoft Learn — it must not appear');
  assert.match(deploy, /AADSTS7000218[^]*not a public client/, '7000218 → pkce mode mismatch mapping');
  assert.match(deploy, /AADSTS700025[^]*stale `OIDC_CLIENT_SECRET` still set in `pkce` mode/, '700025 → stale credential mapping');
  assert.match(deploy, /AADSTS50148[^]*never occur with Projects Studio's freshly generated S256 pair/, '50148 → bug-symptom mapping (research correction)');
  assert.match(deploy, /AADSTS7000215[^]*wrong secret \*\*value\*\* was copied/, '7000215 → wrong secret value mapping (research correction)');
  assert.match(deploy, /AADSTS7000222[^]*client secret expired/, '7000222 → expired secret mapping');
  assert.match(deploy, /AADSTS700027[^]*assertion signature is invalid/, '700027 → assertion signature mapping');
  assert.match(deploy, /\| Symptom \| Cause \| Fix \|/, 'the email_verified rows are absorbed into the same merged table');
});

test('DEPLOY.md credential rotation runbook: secret and cert procedures with zero-downtime overlap', () => {
  assert.match(deploy, /\*\*Credential rotation\.\*\*/, 'the rotation section exists');
  assert.match(deploy, /- \*\*Secret rotation:\*\*/, 'secret rotation runbook');
  assert.match(
    deploy,
    /create a\s*\n {2}new secret[^]*Update `OIDC_CLIENT_SECRET` in `\.env` and restart\s*\n {2}the container[^]*remove the old secret in Entra/,
    'secret rotation: Entra new secret → env swap → restart → old secret expiry (D-133-6)',
  );
  assert.match(deploy, /- \*\*Cert rotation:\*\*/, 'cert rotation runbook');
  assert.match(
    deploy,
    /upload the new\s*\n {2}certificate's public part in Entra[^]*Update `OIDC_CLIENT_CERT` \/ `OIDC_CLIENT_KEY`[^]*remove the\s*\n {2}old certificate in Entra/,
    'cert rotation: upload new cert → env swap → restart → remove old cert (D-133-6)',
  );
  assert.match(deploy, /Entra allows overlapping credentials\s*\nduring the window, so rotation is zero-downtime/, 'the zero-downtime overlap note');
  assert.match(deploy, /every change below requires a\s*\ncontainer restart/, 'boot-frozen restart requirement');
  assert.match(deploy, /- \*\*pkce mode:\*\* nothing to rotate/, 'pkce row: nothing to rotate');
});

test('.env.example OIDC block: dual-selector comment + _FILE variants, superset consistency with the matrix', () => {
  assert.match(
    envExample,
    /SSO turns on only when OIDC_ENABLED=true AND exactly one identity\s*\n# selector is set: OIDC_TENANT_ID \(Microsoft Entra\) or OIDC_ISSUER_URL\s*\n# \(any standard OIDC provider\)\. Both set -> boot refusal \(fail-closed\);\s*\n# neither -> SSO off\. A partial selector is treated exactly like a\s*\n# disabled one\./,
    'the corrected activation comment mirrors the comment wrap (dual selector, no secret)',
  );
  assert.match(envExample, /The credential variable only SELECTS the token-endpoint auth\s*\n# mode/, 'the mode-selection comment');
  assert.match(envExample, /-> pkce \(documented default,/, 'pkce = documented default');
  for (const v of ['OIDC_CLIENT_SECRET_FILE', 'OIDC_CLIENT_CERT', 'OIDC_CLIENT_CERT_FILE', 'OIDC_CLIENT_KEY', 'OIDC_CLIENT_KEY_FILE']) {
    assert.ok(envExample.includes(v), `.env.example must carry ${v} so the matrix is a superset`);
  }
  assert.match(envExample, /the key file must be owner-only 0600/, 'the 0600 key-file note');
  assert.match(envExample, /boot refusal \(fail-closed\)/, 'the ambiguity boot-refusal note');
  assert.doesNotMatch(
    envExample,
    /complete set\s*\n# \(OIDC_TENANT_ID, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET\)/,
    'the stale secret-required comment must be gone',
  );
  assert.match(envExample, /^OIDC_ISSUER_URL=$/m, 'the generic selector is present with no default value');
  assert.match(envExample, /OIDC_CLIENT_ID is required in every mode/, 'the client-ID requirement is stated in the selector block');
  for (const example of [
    'https://accounts.google.com',
    'https://<your-org>.okta.com',
    'https://<host>/realms/<realm>',
    'https://<host>/application/o/<slug>/',
    'https://<tenant>.auth0.com/',
  ]) {
    assert.ok(envExample.includes(example), `.env.example must carry the issuer example ${example}`);
  }
});

/* =====================================================================
   Phase 141 (plan 141-01, DOCS-02, COMPAT-04) — §5 becomes a two-family
   operator surface: a neutral OIDC head, an intact Entra subsection
   (byte-preserving move; the pins above keep it honest), and a generic
   subsection with the claim-literal rule, the trust-flag no-effect rule,
   the UNMAPPED groups rule, the cert-mode limits table and the
   select_account quirk. T-141-02: nothing may suggest trusting the email.
   ===================================================================== */

test('DEPLOY.md §5 restructure: OIDC title, Entra subsection, generic subsection with rules/limits/quirk', () => {
  assert.match(deploy, /^### Optional: single sign-on \(OIDC\)$/m, 'the §5 title is provider-neutral');
  assert.match(deploy, /^#### Microsoft Entra$/m, 'the Entra subsection heading');
  assert.match(deploy, /^#### Generic OIDC providers$/m, 'the generic subsection heading');
  assert.match(deploy, /^##### Entra group mapping$/m, 'the group-mapping heading is demoted (slug preserved)');

  /* the four generic rules */
  assert.match(deploy, /Generic linking is claim-literal[^]*Fix it at the IdP\./, 'claim-literal email_verified rule');
  assert.match(deploy, /`OIDC_TRUST_TENANT_EMAIL` has no effect in generic mode/, 'the trust flag is Entra-only');
  assert.match(deploy, /resolves \*\*UNMAPPED\*\* in generic mode/, 'the groups claim is UNMAPPED in generic mode');
  /* Phase 142 (D-10): the UNMAPPED rule names the structural idp-enum gate. */
  assert.match(
    deploy,
    /structurally gated on the\s+configured IdP enum \(`idp === 'entra'`\), never on claim shape/,
    'the groups gate is the idp enum, not claim shape (Phase 142/D-08)',
  );
  assert.match(
    deploy,
    /GUID-shaped group strings that match stored mappings can never grant/,
    'the W2 exploit vector is documented as structurally impossible',
  );
  assert.match(deploy, /The AADSTS table above applies to Microsoft Entra only/, 'the AADSTS table is Entra-only');

  /* the COMPAT-04 limits table + the quirk */
  assert.match(deploy, /\| Limitation \| Detail \|/, 'the limits table exists');
  for (const phrase of [
    'kid selection is Entra-only',
    "assertion lifetime may exceed a provider's 300 s cap",
    'PS256 is the only assertion algorithm',
    '`private_key_jwt` is unsupported',
  ]) {
    assert.ok(deploy.includes(phrase), `the limits table must carry: ${phrase}`);
  }
  assert.match(deploy, /`prompt=select_account` is hardcoded in the authorize request for every mode/, 'the select_account quirk');

  /* the generic-section UI-label note, sliced to the next ## heading — D-06:
     the label is provider-aware (oidcIdp enum), generic shows "Continue with SSO" */
  const start = deploy.indexOf('#### Generic OIDC providers');
  assert.ok(start > 0, 'the generic section exists');
  const nextH2 = deploy.indexOf('\n## ', start);
  const generic = deploy.slice(start, nextH2 > 0 ? nextH2 : undefined);
  assert.ok(generic.includes('Continue with Microsoft'), 'the generic section still names the Entra label');
  assert.ok(generic.includes('Continue with SSO'), 'the generic section names the generic-provider label');
  assert.ok(generic.includes('oidcIdp'), 'the generic section cites the boot-frozen oidcIdp enum');
  assert.doesNotMatch(generic, /not yet provider-aware/i, 'the stale "not yet provider-aware" claim is gone');

  /* T-141-02: no sentence may advise trusting the email */
  assert.doesNotMatch(deploy, /trust (the )?email/i, 'no "trust the email" guidance anywhere');
});

/* =====================================================================
   Phase 141 (plan 141-01, DOCS-03, COMPAT-04) — four provider recipes
   with a deterministic six-lead shape, the Authentik claim remedy before
   its run step, Auth0 as a row, and the trailing-slash note.
   ===================================================================== */

const recipeOf = heading => {
  const start = deploy.indexOf(heading);
  assert.ok(start >= 0, `${heading} exists`);
  const rest = deploy.slice(start + heading.length);
  const next = rest.search(/\n#{1,5} /);
  return rest.slice(0, next < 0 ? undefined : next);
};

test('DEPLOY.md generic recipes: four providers, in order', () => {
  const iGoogle = deploy.indexOf('##### Google');
  const iOkta = deploy.indexOf('##### Okta');
  const iKeycloak = deploy.indexOf('##### Keycloak');
  const iAuthentik = deploy.indexOf('##### Authentik');
  assert.ok(iGoogle > 0, 'Google recipe exists');
  assert.ok(iOkta > iGoogle, 'Okta follows Google');
  assert.ok(iKeycloak > iOkta, 'Keycloak follows Okta');
  assert.ok(iAuthentik > iKeycloak, 'Authentik follows Keycloak');
});

test('DEPLOY.md generic recipes: six bold leads in every recipe', () => {
  for (const heading of ['##### Google', '##### Okta', '##### Keycloak', '##### Authentik']) {
    const body = recipeOf(heading);
    for (const lead of ['**Client.**', '**Redirect URI.**', '**Issuer.**', '**Mode.**', '**`email_verified`.**', '**Run it.**']) {
      assert.ok(body.includes(lead), `${heading} must carry the ${lead} lead`);
    }
  }
});

test('DEPLOY.md Authentik recipe: property mapping precedes the run step', () => {
  const a = deploy.indexOf('##### Authentik');
  assert.ok(a > 0, 'Authentik recipe exists');
  const mapping = deploy.indexOf('Property Mappings', a);
  const run = deploy.indexOf('**Run it.**', a);
  assert.ok(mapping > a && mapping < run, 'the property mapping must precede **Run it.**');
});

test('DEPLOY.md Authentik recipe: the exact mapping name is pinned', () => {
  assert.ok(recipeOf('##### Authentik').includes('projects-studio email (verified)'), 'the mapping name is projects-studio email (verified)');
});

test('DEPLOY.md Auth0 row: trailing-slash issuer', () => {
  assert.match(deploy, /\| Auth0 \| `https:\/\/<tenant>\.auth0\.com\/` \|/, 'the Auth0 row carries the trailing-slash issuer');
});

test('DEPLOY.md trailing-slash note: strip for discovery only, exact compares untouched', () => {
  assert.match(
    deploy,
    /Exactly one trailing slash is accepted on any issuer form\. The client strips it only\s*\nwhen building the `\/\.well-known\/openid-configuration` request \(RFC 8414 §3\.1\); the\s*\nconfigured value, the discovery `issuer` and the id_token `iss` must still match\s*\nbyte-for-byte, slash included\./,
    'the trailing-slash note is pinned',
  );
});

/* =====================================================================
   Phase 193 (plan 193-03, NV8 docs leg) — APP_URL is mandatory whenever
   OIDC_ENABLED=true: the OIDC redirect_uri is built from APP_URL and the
   boot refuses to start (exit 1, naming both variables) when it is empty.
   Pins the claim across the three operator surfaces (.env.example,
   docs/DEPLOY.md, both wiki deploy-sso-oidc twins) so the docs cannot
   drift from the 193-02 boot gate.
   ===================================================================== */

const OIDC_CALLBACK = '${APP_URL}/api/auth/oidc/callback';

test('.env.example pins APP_URL as mandatory under OIDC_ENABLED', () => {
  /* the APP_URL comment block: the mandatory rule covers OIDC_ENABLED=true */
  const appUrlBlock = envExample.match(/# Absolute URL users see in share links[^]*?^APP_URL=$/m);
  assert.ok(appUrlBlock, 'the APP_URL comment block must exist');
  assert.ok(appUrlBlock[0].includes('OIDC_ENABLED=true'), 'the APP_URL mandatory rule must cover OIDC_ENABLED=true');
  assert.match(appUrlBlock[0], /refuses to start/, 'the APP_URL block must state the boot refusal when APP_URL is empty');

  /* the OIDC redirect-URI note: exact callback form + mandatory rule */
  const start = envExample.indexOf('# Redirect URI to register in the IdP console:');
  assert.ok(start >= 0, 'the redirect-URI note must exist');
  const note = envExample.slice(start, envExample.indexOf('\nOIDC_ENABLED=', start));
  assert.ok(note.includes('OIDC_ENABLED=true'), 'the redirect note must state the OIDC_ENABLED=true mandatory rule');
  assert.ok(note.includes('/api/auth/oidc/callback'), 'the redirect note must name the callback path');
  assert.ok(envExample.includes(OIDC_CALLBACK), `the literal ${OIDC_CALLBACK} must appear in .env.example`);
});

test('docs/DEPLOY.md pins the APP_URL mandatory rule for OIDC and the exact redirect URI', () => {
  assert.match(
    deploy,
    /mandatory\*\* under OIDC as well: as soon as `OIDC_ENABLED=true`/,
    'the APP_URL section must carry the OIDC_ENABLED=true mandatory rule',
  );
  assert.ok(deploy.includes(OIDC_CALLBACK), `DEPLOY.md must give the exact ${OIDC_CALLBACK} redirect URI`);
  assert.match(deploy, /exit 1, a message naming both `OIDC_ENABLED` and `APP_URL`/, 'the refusal must be documented with exit 1 naming both variables');
  /* §5 recipe lead: mandatory APP_URL + exact redirect URI, recipes untouched */
  assert.match(
    deploy,
    /`APP_URL` is mandatory whenever\s*\n`OIDC_ENABLED=true` — the boot refuses to start without it — and the redirect URI must\s*\nbe the exact `\$\{APP_URL\}\/api\/auth\/oidc\/callback`/,
    'the §5 recipe lead must state the mandatory APP_URL rule and the exact redirect URI',
  );
});

test('wiki deploy-sso-oidc pages pin the APP_URL mandatory rule (EN + FR)', () => {
  for (const lang of ['en', 'fr']) {
    const body = read(path.join('docs', 'wiki', lang, 'deploy-sso-oidc.md'));
    assert.ok(body.includes('APP_URL') && body.includes('OIDC_ENABLED'), `${lang}: APP_URL + OIDC_ENABLED must be named`);
    assert.ok(body.includes('/api/auth/oidc/callback'), `${lang}: the callback path must be present`);
    assert.match(body, /APP_URL[^]{0,300}refus/, `${lang}: a boot-refusal statement must sit near the APP_URL rule`);
    assert.ok(body.includes(OIDC_CALLBACK), `${lang}: the exact ${OIDC_CALLBACK} redirect URI must be present`);
  }
  /* FR typography: the added sentences use U+2019, never ASCII apostrophes */
  const fr = read('docs/wiki/fr/deploy-sso-oidc.md');
  const bullet = fr.slice(fr.indexOf('`OIDC_ENABLED=true` avec un'), fr.indexOf('## Enregistrement'));
  assert.ok(bullet.includes('APP_URL'), 'the FR APP_URL boot-validation bullet must exist');
  assert.ok(!bullet.includes("'"), 'the FR APP_URL bullet must use U+2019, not ASCII apostrophes');
});
