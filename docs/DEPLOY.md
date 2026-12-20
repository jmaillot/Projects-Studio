# Deploying Projects Studio

This guide takes a fresh Ubuntu/Debian server to a working HTTPS instance behind Traefik.
For local development instead, see [`DEVELOPMENT.md`](DEVELOPMENT.md).
The app runs as **one container**: a Node 24 process serves the built SPA and a JSON API,
and stores everything in SQLite on a Docker volume. There is no external database and no
runtime npm dependency.

```
browser ──HTTPS──> Traefik ──> projects-studio container :8080
                                   ├── dist/          static SPA
                                   └── /api/*         Node + node:sqlite
                                                        └── /data/projects.db
```

## Table of contents

1. [What you need](#0-what-you-need)
2. [Point DNS at the server](#1-point-dns-at-the-server)
3. [Install Docker](#2-install-docker)
4. [Firewall](#3-firewall)
5. [Get the code onto the server](#4-get-the-code-onto-the-server)
6. [Configure](#5-configure)
   - [Optional: single sign-on (OIDC)](#optional-single-sign-on-oidc)
     - [Microsoft Entra](#microsoft-entra)
     - [Generic OIDC providers](#generic-oidc-providers)
   - [Entra group mapping](#entra-group-mapping)
7. [Start it](#6-start-it)
8. [First-run checks](#7-first-run-checks)
9. [Create accounts and workspaces](#8-create-accounts-and-workspaces)
   - [Workspaces](#workspaces) · [Members, roles and leaving](#members-roles-and-leaving) · [Invite links and email](#invite-links-and-email) · [Configure SMTP](#configure-smtp)
10. [Backups](#9-backups)
    - [Restore](#restore) · [The two backup engines](#the-two-backup-engines-projects-studio-backup-v1-in-app-vs-the-legacy---backup-cli) · [Timezone & clock posture (NTP)](#timezone--clock-posture-ntp)
11. [Updates and rollback](#10-updates-and-rollback)
12. [Troubleshooting](#11-troubleshooting)
13. [Operational limits](#12-operational-limits)
14. [Key custody & rotation](#13-key-custody--rotation) — `MASTER_KEY`, 2FA encryption, rotation runbook, compromised-key response
15. [Postgres backend (optional)](#14-postgres-backend-optional)
16. [Appendix: minimal Traefik](#appendix-minimal-traefik)
17. [MCP server deployment](#15-mcp-server-deployment)
18. [Browser push: VAPID key custody](#16-browser-push-vapid-key-custody)
19. [Outbound webhooks (Microsoft Teams)](#17-outbound-webhooks-microsoft-teams)
20. [Installable app (PWA)](#18-installable-app-pwa)
21. [Backup task archives: location & separate volume](#19-backup-task-archives-location--separate-volume)
22. [Off-site S3 destination for backup tasks](#20-off-site-s3-destination-for-backup-tasks)
23. [FTP/FTPS destination for backup tasks](#21-ftpftps-destination-for-backup-tasks) — includes the [SMB destination](#smb-destination)
24. [FTPS hardening (passive ranges + certificate trust)](#22-ftps-hardening-passive-ranges--certificate-trust)
The app runs as **one container**: a Node 24 process serves the built SPA and a JSON API,
and stores everything in SQLite on a Docker volume. There is no external database and no
runtime npm dependency.

```
browser ──HTTPS──> Traefik ──> projects-studio container :8080
                                   ├── dist/          static SPA
                                   └── /api/*         Node + node:sqlite
                                                        └── /data/projects.db
```

## 0. What you need

- A VPS with Docker Engine 24+ and Compose v2 (about 1 GB RAM is enough).
- A DNS record for the hostname pointing at the server.
- Ports **80** and **443** reachable from the internet.
- Traefik with:
  - an external Docker network named `traefik`,
  - entrypoints `web` and `websecure`,
  - a certificate resolver named `letsencrypt`.

If your Traefik uses different names, adjust the labels in `docker-compose.yml`. If you do
not have Traefik yet, see the [appendix](#appendix-minimal-traefik).

## 1. Point DNS at the server

At your DNS provider:

```
Type  A     Name  projects    Value  <SERVER_IP>
Type  AAAA  Name  projects    Value  <SERVER_IPv6>   # only if you have IPv6
```

Verify before starting the container — Let's Encrypt validates over HTTP/TLS:

```sh
dig +short projects.example.com
```

## 2. Install Docker

Skip this if `docker compose version` already works.

```sh
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
docker compose version
```

On Debian, replace `linux/ubuntu` with `linux/debian` in the repository URL.

Check Traefik and its network:

```sh
docker network ls | grep traefik
docker ps --filter name=traefik
```

If the network is missing but Traefik uses another name, either create it:

```sh
docker network create traefik
```

…or change `traefik.docker.network` and the `networks:` section in `docker-compose.yml`.

## 3. Firewall

```sh
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Do **not** open 8080. The app publishes no host port; Traefik reaches it over the Docker
network.

## 4. Get the code onto the server

The repository is private, so use a read-only deploy key.

**On your laptop:**

```sh
ssh-keygen -t ed25519 -f ~/.ssh/projects_deploy -N '' -C 'projects server deploy'
gh repo deploy-key add ~/.ssh/projects_deploy.pub \
  --repo jmaillot/Projects-Studio --title 'projects server' --allow-write=false
scp ~/.ssh/projects_deploy root@SERVER_IP:/root/.ssh/projects_deploy
```

Without the GitHub CLI, add the public key under
**Repository → Settings → Deploy keys → Add deploy key** (leave "Allow write access" off).

**On the server:**

```sh
chmod 600 /root/.ssh/projects_deploy

cat >> /root/.ssh/config <<'EOF'
Host projects-github
  HostName github.com
  User git
  IdentityFile /root/.ssh/projects_deploy
  IdentitiesOnly yes
EOF
chmod 600 /root/.ssh/config

ssh -T projects-github     # expect "successfully authenticated" (no shell)

mkdir -p /opt/projects
git clone projects-github:jmaillot/Projects-Studio.git /opt/projects
cd /opt/projects
```

The alias keeps the deploy key scoped to this repository and leaves your other GitHub SSH
keys alone.

## 5. Configure

```sh
cd /opt/projects
cp .env.example .env
chmod 600 .env
nano .env
```

Set at least:

```dotenv
PRJSTUDIO_HOST=projects.example.com
APP_URL=
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<long unique password>
ADMIN_NAME=Your Name
WORKSPACE_NAME=Project1
WORKSPACE_SLUG=projects-studio
PUID=1000
PGID=1000
ALLOW_SIGNUP=false
# Workspace creation gate: 'true' | 'false'. Unset = false (operators only).
WORKSPACE_CREATION=true
# Super-access gate: 'true' | 'false'. Unset = true (the instance admin may
# enter any workspace owner-like; 'false' closes foreign entry).
SUPER_ACCESS=
# Optional admission doors. Comma-separated email-domain allowlists.
ALLOW_SIGNUP_DOMAINS=
ALLOW_INVITE_DOMAINS=
SEED_DATA=true
SESSION_DAYS=30
SECURE_COOKIE=auto
# Behind a proxy, 'true' — otherwise the app never reads X-Forwarded-Proto, the
# session cookie loses Secure, and every request looks like it comes from the
# proxy (one shared login-throttle budget). The bundled docker-compose.yml now
# defaults TRUST_PROXY to false, so 'true' here is the explicit Traefik opt-in
# through .env. See the note below the block.
TRUST_PROXY=true
# Number of trusted proxies appending X-Forwarded-For in front of the app
# (default 1; set to the number of proxies that append; integer 1-10, any
# other value refuses to boot). See the note below the block.
TRUST_PROXY_HOPS=1
# Socket peers allowed to supply X-Forwarded-* (comma-separated IPs/CIDRs).
# Empty = loopback only; behind the bundled Docker network set the Traefik
# container IP/subnet (e.g. 172.18.0.2 or 172.18.0.0/16). See the note below.
TRUST_PROXY_IPS=
MAX_BODY_BYTES=8388608
MAX_UPLOAD_MB=25
```

`PUID`/`PGID` are the user and group the app runs as. Find yours with `id -u` and `id -g`.
The entrypoint fixes ownership of `/data` at startup, so a bind-mounted directory or a
restored database does not need manual `chown`. `PGID` defaults to `PUID` when empty.

`WORKSPACE_CREATION` gates who may create workspaces (`POST /api/workspaces`). It accepts
**exactly** `true` or `false` — no other token (`TRUE`, `yes`, `1`, an empty value) refuses
to boot with an error naming the variable and both valid values. **Unset defaults to
`false`**: creation is closed and restricted to instance operators. Changing it requires a
restart (it is read once at boot). It is fully decoupled from `ALLOW_SIGNUP`, which
continues to govern account signup only — setting `ALLOW_SIGNUP=true` no longer lets users
create workspaces. The resolved value is logged at boot (`workspace creation: open …` /
`closed …`) and exposed as the boolean `workspaceCreation` field of `/api/config`.

`SUPER_ACCESS` gates the instance admin's super-access (entering a workspace they hold no
membership in, acting as owner inside it — archived ones read-only). It accepts **exactly**
`true` or `false`, same discipline as `WORKSPACE_CREATION`; **unset defaults to `true`**
(the ratified default — an opt-out flag for stricter instances). `false` closes foreign
entry (`404`), the workspace switcher lists only real memberships, and the governance
"Open" action is hidden — but instance powers (create/archive/delete/rename, the operator
console) stay intact. Changing it requires a restart. Exposed as the boolean `superAccess`
field of `/api/config`.

`ALLOW_SIGNUP_DOMAINS` and `ALLOW_INVITE_DOMAINS` are the two admission doors.
Each takes a comma-separated list of email domains and is tri-state: **unset** = door off
(signup behaves as before, fail-open; `ALLOW_INVITE_DOMAINS` unset **inherits**
`ALLOW_SIGNUP_DOMAINS`), **set-but-empty** = deny-all for that door — a deliberate,
reversible switch (remember to blank the value in `.env`, since a commented-out line means
unset), a **list** = allowlist. Entries are canonicalized case-insensitively with trailing
dots stripped, and matched by **exact membership**: `sub.example.com` is NOT admitted when
`example.com` is listed — subdomains are never implicitly admitted, and no suffix matching
is performed. A lone `*` (the whole value) is the one exception: it is an explicit
allow-every-domain wildcard. Malformed entries (empty or whitespace-only) are
warn-and-clean: logged at boot, the entry is dropped, and the instance keeps running. Both
vars are read once at boot, so tightening a list takes effect on restart; the boot log
prints one summary line per var naming the resolved domains and their source
(`own` / `inherit`). Tightening `ALLOW_INVITE_DOMAINS` also refuses pending invites at
accept time with a generic, localized refusal (non-consuming — loosening the list revives
them).

**SSO and the doors.** When OIDC is enabled the same two doors cover the SSO surface.
JIT provisioning (a brand-new account created from an SSO login) is gated by
`ALLOW_SIGNUP_DOMAINS` on the fresh-provision path only, after the `email_verified`
check: an out-of-list SSO email is refused with the generic `?sso=error` redirect and a
`sso signup domain refused` boot-style log line carrying the domain only (never the full
email address). Two properties matter to operators:

- **Existing SSO users are never locked out.** An identity that is already linked is
  never re-checked against the lists — tightening `ALLOW_SIGNUP_DOMAINS` never breaks
  the repeat logins of accounts that already exist (admission ≠ authentication).
- **SSO invite reconciliation respects the invite door.** At SSO login, pending invites
  for a brand-new SSO account whose email falls outside `ALLOW_INVITE_DOMAINS` are
  silently skipped — they are **not consumed**, and loosening the list revives them on
  the next login (same non-consuming semantics as the accept-time refusal above).

**Reading the boot log.** Alongside the two per-var lines, the boot prints one combined
`domains: door matrix` line listing every door with its resolved list — `signup:`,
`invite-create:`, `invite-accept:`, `sso-jit:`, `sso-reconcile:` — so you can read from
a single line exactly which door admits which domains (`off` = variable unset,
`deny-all` = set-but-empty, `*` = the wildcard allow-all list, otherwise the canonicalized
list).

The code default is `TRUST_PROXY=false`: by default the app reads NO `X-Forwarded-*` header,
so a directly exposed client cannot spoof its address and escape the per-IP throttles. Set
`TRUST_PROXY=true` only when a proxy that overwrites these headers (e.g. Traefik) sits in
front of the app. Behind a proxy without the opt-in, the login throttle keys on the proxy's
address (a shared budget) and the `Secure` cookie flag is no longer detected from the
request headers.

The bundled `docker-compose.yml` now defaults `TRUST_PROXY` to false
(`${TRUST_PROXY:-false}`) when the variable is unset **or empty** — an explicit
`.env` opt-in, matching the code default — and `.env.example` ships `TRUST_PROXY=false`.
The block above sets `true` because this section documents the Traefik deployment;
set it to `false` only if you publish the container straight to the internet with
no proxy.

With `TRUST_PROXY=true` the app resolves the client address hop-aware from
`X-Forwarded-For` via `TRUST_PROXY_HOPS` (default `1`). Supported proxies are
append-only: Traefik and Caddy append their peer address to `X-Forwarded-For` by
default, and Nginx does it with `proxy_set_header X-Forwarded-For
$proxy_add_x_forwarded_for;`. The app takes the address `TRUST_PROXY_HOPS`
entries from the right, validates it with `net.isIP`, and falls back to the
socket peer when the chain is shorter than the hop count or the selected entry
is not an IP literal. The left-most entries are client-supplied and never used —
set `TRUST_PROXY_HOPS` to the number of proxies that append in front of the
container (leave `1` for a single Traefik/Caddy/Nginx). Any token outside the
integer range 1-10 refuses to boot with an error naming the variable and the
accepted range.

Never set `TRUST_PROXY_HOPS` higher than the number of proxies that actually
append: an attacker can pad its own `X-Forwarded-For` with extra entries so the
chain becomes exactly that long, at which point the selector reaches a
client-supplied value and the per-IP throttles can be evaded. Under-counting
(e.g. `1` behind two proxies) is safe — it resolves to the nearer proxy's
address, a shared budget. The proxy must overwrite `X-Forwarded-Host` and
`X-Forwarded-Proto` (not append them) — the app reads their first value.

Forwarded headers are additionally gated on the socket peer: even with
`TRUST_PROXY=true`, `X-Forwarded-*` is honoured only when the request's peer
address is on the `TRUST_PROXY_IPS` allowlist (comma-separated IP literals or
CIDRs, IPv4/IPv6). Unset or empty means loopback only (`127.0.0.0/8`, `::1/128`).
On the bundled Docker `traefik` network the peer is the Traefik container
address, not loopback, so list its container IP/subnet in `TRUST_PROXY_IPS`
(e.g. `172.18.0.2` or `172.18.0.0/16`); requests from any other peer on that
shared external network are treated as direct and their forwarded headers are
ignored, closing the co-attached-container spoof. Any invalid entry refuses to
boot with an error naming the variable. Where possible, attach the app and
Traefik to a private Docker network shared only between them instead of the
shared external `traefik` network.

`MAX_BODY_BYTES=8388608` (8 MiB, the default) caps the size of a JSON request body — one whole
workspace document is saved at a time. Raise it only if a workspace legitimately grows past
that; a lower value is a cheap guard against oversized writes.

`MAX_UPLOAD_MB=25` caps each uploaded file in **megabytes** — it applies to the raw-body
`POST /w/:slug/files` uploads only and is **independent of `MAX_BODY_BYTES`** (which sizes
JSON writes, not uploads). Raise it if users legitimately attach larger files; a lower
value is a cheap guard against oversized binaries. Uploaded file contents live under
`DATA_DIR/files/` (see § Backups).

`BACKUP_UPLOAD_MB=2048` caps the raw-body restore upload (POST an archive back for a
manual restore) in megabytes. Raise it when your archives exceed the 2 GiB default.
Independent of `MAX_BODY_BYTES` and `MAX_UPLOAD_MB`.

`APP_URL` is the absolute URL the app prints in share and invite links and shows in the
workspace URL fields, e.g. `https://projects.example.com`. Leave it empty when the browser
requests the same hostname users should see: the app then uses the request host (honouring
`X-Forwarded-Host`/`X-Forwarded-Proto`). Set it explicitly when a proxy, tunnel or alternate
domain makes the request host differ from the public address.

`APP_URL` becomes **mandatory** as soon as `SMTP_HOST` is configured: invitation emails
contain absolute `/join/<token>` links, and without `APP_URL` those links would be built
from the request's Host header — a hostile Host header would email invites pointing at the
attacker's domain. The server refuses to start in that configuration (exit 1, a message
naming both variables); set `APP_URL` or unset `SMTP_HOST`.

`APP_URL` is **mandatory** under OIDC as well: as soon as `OIDC_ENABLED=true`, the OIDC
`redirect_uri` is `${APP_URL}/api/auth/oidc/callback`. Without `APP_URL` that base would
come from the request's `Host`/`X-Forwarded-Host` header — a hostile header could point
the OAuth callback at an attacker's domain. The server refuses to start in that
configuration (exit 1, a message naming both `OIDC_ENABLED` and `APP_URL`); set
`APP_URL` or disable OIDC.

`SEED_DATA=false` creates a workspace with no sample projects, tasks, comments or activity —
just your admin account (the default team categories are created on first use). It only
applies when the database is first created; on an existing install:

```sh
# keep a copy first if you might want the current data back
docker compose exec projects node server.js --backup /data/pre-reset.db
docker cp projects-studio:/data/pre-reset.db ./pre-reset.db
# set SEED_DATA=false in .env, then:
docker compose down -v
docker compose up -d --build
```

`down -v` deletes the volume, including all accounts and the database. The admin account is
recreated from `.env` on the next start.

Generate a strong password if you like:

```sh
openssl rand -base64 24
```

The admin account is created **only when the database is empty**. Changing `ADMIN_*` after
the first start has no effect; use `--set-password` instead (section 8).

### Optional: single sign-on (OIDC)

The app can delegate sign-in to a Microsoft Entra (Azure AD) tenant **or any standard
OIDC provider** via OpenID Connect. Users then click **Continue with Microsoft**
(Entra) or the localized neutral **Continue with SSO** (any generic provider) on the
sign-in page and any invitation surface; the button appears **only** when the server
config below is complete — nothing is rendered from a client-side guess.

**Choosing a mode.** The token-endpoint authentication runs in exactly one of three
mutually exclusive modes, resolved once at boot from the environment (`oidc.js`
`readConfig()` — boot-resolved and boot-frozen; a restart is required for any change):

- **`pkce` — the documented default for self-hosters.** No credential at all: no secret,
  no certificate, nothing to rotate or leak. The Entra app is registered as a public
  client and the redirect-URI allowlist becomes the primary security boundary.
  ⚠️ **Real-tenant caveat (confirmed live, 2026-12-01):** pkce-only is **not guaranteed to
  work on every Entra tenant**. Some tenants reject the credential-less token redemption
  with `AADSTS7000218` even with *Allow public client flows* = Yes — e.g. when the redirect
  URI is registered under the **Web** platform (which forces confidential redemption;
  custom `https://` URIs cannot move to the Mobile/desktop platform), or where tenant
  policy simply demands a credential. Entra's sign-in logs may still record the
  interactive leg as success while the token POST fails. **If 7000218 persists after
  verifying the toggle, fall back to `secret` or `cert` mode** — both send a credential
  and are unaffected. pkce's invariant guarantees (no credential material, fresh
  verifier per attempt) remain fully tested against the mock IdP regardless.
- **`secret`** — for confidential-client deployments that prefer a client secret.
- **`cert`** — for deployments whose security policy mandates certificate credentials
  (`private_key_jwt`: Projects Studio signs the client assertion with the private key).

The credential environment variable only **selects** the mode — it is never required to
activate SSO.

**Activation rule:** SSO turns on only when `OIDC_ENABLED=true` **and** exactly one
identity selector is set — `OIDC_TENANT_ID` (Microsoft Entra) or
`OIDC_ISSUER_URL` (any standard OIDC provider). Setting both stops the boot with a
named `oidc:` refusal (fail-closed); setting neither leaves SSO off.
`OIDC_CLIENT_SECRET` is NOT part of the activation set: with a valid selector alone
the app runs in `pkce` mode. A partial selector is treated exactly like a disabled
one — the routes answer a plain 404 and reveal nothing (fail-closed, no-oracle).
`OIDC_CLIENT_ID` is required in every mode, so a selector without it also leaves SSO off.

**Boot-time validation (fail-closed).** Ambiguous configuration stops the boot with a
named `oidc:` error before any traffic is served — the boot log is the validation
surface:

- `OIDC_CLIENT_SECRET` and `OIDC_CLIENT_CERT` both set → `oidc: ambiguous config — …
  exactly one credential mode allowed`
- `OIDC_CLIENT_CERT` set without `OIDC_CLIENT_KEY` → `oidc: ambiguous config — … the
  client-assertion pair is incomplete`
- an inline var and its `_FILE` variant both set → `oidc: ambiguous config — … exactly
  one credential source allowed`
- a `_FILE` key file not owner-only (mode 0600), an unreadable or empty `_FILE` target,
  or an invalid cert/key pair (expired cert, non-RSA or <2048-bit key, cert/key
  mismatch) → refused with a named reason; the boot exits
- `OIDC_TENANT_ID` and `OIDC_ISSUER_URL` both set → `oidc: ambiguous config — … exactly one IdP selector allowed`

**Every operator `OIDC_*` variable** (defaults verified against `oidc.js` `readConfig()`;
configuration is boot-frozen — every change requires a container restart):

| Variable | Modes | Default | Effect |
|----------|-------|---------|--------|
| `OIDC_ENABLED` | all | `false` | Master switch: `false` → SSO off, routes answer 404 |
| `OIDC_TENANT_ID` | Entra selector | — (one selector required) | Entra tenant GUID; the Entra selector. Exactly one of `OIDC_TENANT_ID` / `OIDC_ISSUER_URL` is required — both → boot refusal, neither → SSO off (no-oracle) |
| `OIDC_ISSUER_URL` | generic selector | — (one selector required) | Generic issuer URL; the generic selector. Set **or** `OIDC_TENANT_ID`, never both (both → boot refusal) |
| `OIDC_CLIENT_ID` | all | — (required) | Application (client) ID; missing → SSO off (no-oracle) |
| `OIDC_CLIENT_SECRET` (+`_FILE`) | selects `secret` | — | Presence (trimmed non-empty) → mode `secret`; inline + `_FILE` both set → boot refusal |
| `OIDC_CLIENT_CERT` (+`_FILE`) | selects `cert` | — | Presence → mode `cert`; requires `OIDC_CLIENT_KEY` or boot refusal. `\n` escapes in single-line values are un-escaped for PEM convenience |
| `OIDC_CLIENT_KEY` (+`_FILE`) | `cert` only | — | RSA ≥2048 private key, must pair with the cert (SPKI digest); `_FILE` must be owner-only 0600; invisible (ignored) in `secret`/`pkce` modes |
| `OIDC_SSO_ONLY` | all | `false` | `true` → password sign-in path closed (`/api/auth/login` answers 404); reversible |
| `OIDC_SCOPES` | all | `openid profile email` | Overrides the requested scope string |
| `OIDC_TRUST_TENANT_EMAIL` | Entra only | `false` | `true` → pinned-tenant members substitute for `email_verified` (see the Entra linking policy); ignored with a value-free boot note in generic mode |

**Why PKCE always.** Projects Studio sends the PKCE `code_verifier` on every token exchange in all
three modes — it is not a fourth mode but a constant layer: `pkce` mode carries only the
verifier, while `secret` and `cert` modes add their credential on top of it. A fresh
verifier is generated for every login attempt (S256 challenge), which protects the
authorization code even if it is intercepted — the alignment is with RFC 9700 and the
OAuth 2.1 draft, which require PKCE for authorization-code clients. Microsoft recommends
PKCE even when a client secret is used; Projects Studio simply never turns it off.

**Single-process flow state (multi-instance limitation):** the OIDC flow state is in-memory
per process — the login flow state is in-memory and single-process by design (an operator
can confirm this from the `oidc:` boot line). Multi-instance deployments (replicas behind a
load balancer)
must pin each user's login flow to a single instance — sticky sessions or a shared-state
strategy — otherwise a callback that lands on a different instance than the one that
issued the login (or a mid-login restart) fails with a generic error redirect to
`/login?sso=error`.

**SSO-only mode** (`OIDC_SSO_ONLY=true`): the password sign-in path is closed —
`/api/auth/login` answers a plain 404 with no explanation, and the login page shows only
the Microsoft button. The 2FA, logout and session endpoints keep working. The mode is
fully **reversible**: clear `OIDC_SSO_ONLY` and restart; every account keeps its password
credential intact and password sign-in resumes with no data loss.

After restarting the container, run one real sign-in with an IdP account as a smoke
test — the authorize → IdP → callback round-trip is the one check that cannot be
verified without a real provider.

#### Microsoft Entra

**Azure Portal app registration** (Entra admin center → Applications → App registrations →
New registration) — common to every mode:

1. Name the app, select _Accounts in this organizational directory only_ (single tenant).
2. Platform **Web**, redirect URI: `https://<your-host>/api/auth/oidc/callback` — this
   exact path, HTTPS, no trailing slash. **Note:** the Web platform is the only one that
   accepts a custom `https://` URI (Mobile/desktop rejects it) — see the pkce caveat
   above for what that implies on strict tenants.
3. Copy the Directory (tenant) ID and Application (client) ID from the overview page
   into `OIDC_TENANT_ID` / `OIDC_CLIENT_ID`.

Then the per-mode step:

**pkce mode:** App registration → Authentication → **Allow public client flows** = **Yes**.
With a public client there is no shared secret to protect, so the **redirect-URI
allowlisting is the primary boundary** — register only the exact callback URL above and
remove any unused redirect URIs. Set no credential variable in `.env`.

**secret mode:** Certificates & secrets → New client secret → copy the **value** (not the
secret ID) into `OIDC_CLIENT_SECRET`.

**cert mode:** Certificates & secrets → Certificates → Upload certificate: upload the
certificate's **public part** (.cer). The private key never leaves the server — it rides
`OIDC_CLIENT_KEY` (or `OIDC_CLIENT_KEY_FILE`, which must be owner-only 0600). Projects Studio sends
the assertion thumbprint as `x5t#S256` (the SHA-256 of the certificate DER) and requires
an RSA key of at least 2048 bits whose SPKI digest matches the certificate — the boot
validation above refuses anything else. Set `OIDC_CLIENT_CERT` and `OIDC_CLIENT_KEY` in
`.env`.

**Linking policy — verified email required**: SSO only links an existing account,
JIT-provisions a new one, or auto-accepts a pending invitation when the IdP token carries
`email_verified: true`. Fail closed: tokens without a verified email get the generic SSO
error — no account is created, linked, or reconciled. Once an identity has been linked,
repeat sign-ins resolve to the same account without re-checking the claim.

**Azure AD work/school tenants:** their tokens routinely omit `email_verified` entirely,
which fail-closed blocks linking AND JIT provisioning for genuine tenant members. Set
`OIDC_TRUST_TENANT_EMAIL=true` to substitute the tenant pin for the claim: the substitution
applies to **pinned-tenant members only** (the token's `tid` matches your configured
`OIDC_TENANT_ID`, non-guest shape) and covers both account linking and JIT provisioning.

**Guest carve-out:** guest accounts (Microsoft `acct=1`) and external-IdP identities
(`idp` claim present and different from your issuer) **always** require the literal
`email_verified: true` claim — the flag never applies to them. Fix guests at the IdP by
verifying their mail, not with app config.

**Diagnosing a failed exchange.** Projects Studio surfaces **no** IdP error detail anywhere — every
failure funnels to the generic `/login?sso=error` marker and the UI shows only
"Sign-in with Microsoft failed". The AADSTS codes below therefore appear only on the
IdP side / in server logs; look one up (with its trace/correlation ID) at
`https://login.microsoftonline.com/error?code=<code>`. Semantics per Microsoft Learn's
official error-code reference; ordered by failure point (boot → exchange → linking).

| Symptom | Cause | Fix |
|---------|-------|-----|
| Boot refuses to start with `oidc: ambiguous config — …` | Two credential modes at once (`SECRET` + `CERT`), `CERT` without `KEY`, or an inline var + its `_FILE` both set | Keep exactly one credential mode in `.env`, restart |
| AADSTS7000218 — request body must contain `client_assertion` or `client_secret`, in `pkce` mode | The Entra app registration is not a public client — Entra expects a credential Projects Studio deliberately does not send (mode mismatch) | Set **Allow public client flows** = Yes on the app registration |

> **Real-tenant note (2026-12-01 UAT):** 7000218 can persist *after* enabling the toggle when the redirect URI is registered under the **Web** platform — Entra then treats redemption as confidential regardless of the public-client toggle, and its interactive leg still logs "success" while the token POST fails. If the toggle is already Yes and you still see 7000218: verify the toggle actually saved (reopen Authentication and confirm), allow a few minutes for propagation, and if it persists the tenant is enforcing confidential redemption for this app — fall back to `secret` or `cert` mode, which send a credential and are unaffected. (Confirmed live: Projects Studio's callback logged `AADSTS7000218 (invalid_client)` with the toggle set — environment-side; the Projects Studio pkce wire format itself is byte-pinned and mock-IdP-verified.)
| AADSTS700025 — client is public, so neither `client_assertion` nor `client_secret` should be presented | A public client is presenting a credential: a stale `OIDC_CLIENT_SECRET` still set in `pkce` mode, or the wrong public-client setting in `secret` mode | Remove the stale credential from `.env` and restart, or fix the Entra public-client setting |
| AADSTS50148 — `code_verifier` doesn't match `code_challenge` (PKCE) | PKCE mismatch — this should never occur with Projects Studio's freshly generated S256 pair | Treat as a bug symptom: file an issue with the trace ID |
| AADSTS7000215 — invalid client secret provided | The wrong secret **value** was copied (copying the Secret-ID instead of the value is the classic error) | Copy the secret's **value** into `OIDC_CLIENT_SECRET`, restart |
| AADSTS7000222 — the provided client secret keys are expired | The Entra client secret expired | Rotate the secret (runbook below) |
| AADSTS700027 — client assertion failed signature validation | `cert` mode: the assertion signature is invalid — cert/key mismatch or the wrong certificate uploaded to Entra | Verify the uploaded Entra certificate is the pair of the key in `OIDC_CLIENT_KEY`, restart |
| "Sign-in with Microsoft failed" (generic error) for a real tenant user | Azure AD work/school token omits `email_verified` | Set `OIDC_TRUST_TENANT_EMAIL=true` (pinned tenant, non-guest) |
| Guest sign-in fails with the generic error | Guests/external-IdP identities always need the literal `email_verified: true` claim | Verify the guest's email at the IdP — the flag does not cover guests |
| Still failing with the flag set | Issuer/tenant pinning mismatch (`tid` ≠ `OIDC_TENANT_ID`, or a non-guest external `idp` claim) | Check `OIDC_TENANT_ID` matches the token's `tid`; verify no `idp` claim makes the identity guest-shaped |
| One user fails sign-in where another succeeds | Azure AD omits the optional `email` claim for that user's token, so `email_verified` linking fails closed | Azure portal → App registration → Token configuration → Add optional claim → `email` |

**Credential rotation.** Configuration is boot-frozen — every change below requires a
container restart (`docker compose up -d`), and Entra allows overlapping credentials
during the window, so rotation is zero-downtime when done in this order:

- **Secret rotation:** 1) In Entra (Certificates & secrets → New client secret) create a
  new secret and copy its **value**. 2) Update `OIDC_CLIENT_SECRET` in `.env` and restart
  the container. 3) Only after a successful real sign-in, remove the old secret in Entra
  (or let it expire). Entra accepts both secrets during the overlap and Projects Studio uses only
  the one in `.env`, so users see no interruption.
- **Cert rotation:** 1) Generate a new RSA ≥2048 cert/key pair and upload the new
  certificate's public part in Entra. 2) Update `OIDC_CLIENT_CERT` / `OIDC_CLIENT_KEY`
  (or their `_FILE` paths) and restart. 3) After a successful real sign-in, remove the
  old certificate in Entra. Projects Studio validates the new pair at boot, so a bad pair refuses
  the boot rather than causing a mid-day outage.
- **pkce mode:** nothing to rotate — that is the point of the default.

**Smoke-test checklist** (from an empty config to a working sign-in):

1. `cp .env.example .env` (or edit your existing `.env`) and fill `OIDC_TENANT_ID` and
   `OIDC_CLIENT_ID`; set `OIDC_ENABLED=true`. Add the credential for the mode you chose
   (`OIDC_CLIENT_SECRET`, or `OIDC_CLIENT_CERT` + `OIDC_CLIENT_KEY`) — or leave all
   credential vars unset for `pkce` mode. Leave `OIDC_SSO_ONLY=false` for the first test
   so password sign-in still works as a fallback.
2. In the Azure portal (Entra admin center → App registration, step 3 above), make sure
   the redirect URI `https://<your-host>/api/auth/oidc/callback` is registered.
3. Rebuild and restart — the image must contain the new `oidc.js` module:

   ```sh
   docker compose up -d --build
   ```

4. Sanity checks before signing in:
   - `docker compose logs projects` — the server must boot with **no** `ERR_MODULE_NOT_FOUND`
     for `oidc.js` (that error means the runtime image predates the fix or the build cache
     is stale: `docker compose build --no-cache projects`).
   - `curl -s https://<your-host>/api/config | grep oidc` — must show `"oidcEnabled":true`.
5. Open `https://<your-host>/login` — the **Continue with Microsoft** button must be
   visible. Click it: you should be redirected to `login.microsoftonline.com`, sign in
   with a tenant account, and land back in the app as a signed-in user.
6. Negative check: with `OIDC_ENABLED=false` (or the base set — tenant and client ID —
   blank), the button must disappear and `/api/auth/oidc/start` must answer 404 after a
   restart.

##### Entra group mapping

Group-to-workspace mapping is configured **in the app**, not through environment
variables: operators manage the mapping table on the **/governance** page. Each row ties
one Entra group to one workspace and a role. Save-time validation refuses malformed
GUIDs, unknown workspace IDs and invalid role tokens with a keyed error — nothing half
valid ever reaches the database.

**ApplicationGroup claim prerequisites.** The Entra side must be configured before any
mapping can match:

- Set the app registration's manifest property `groupMembershipClaims` to
  `"ApplicationGroup"` (Entra admin center → App registrations → your app → Manifest).
  In this mode the `groups` claim carries **only** the groups explicitly assigned to the
  app (Enterprise applications → your app → Users and groups → Add user/group).
- The claim arrives as **Object-ID GUIDs**. The app matches mappings by GUID, never by
  the group's display name — a display label is opaque and is never guessed client-side.
- **Copy the group's GUID for the mappings form:** Entra admin center → Identity →
  Groups → your group → Overview → copy **Object ID**. That GUID is exactly the value
  pasted into the /governance mappings form.
- ApplicationGroup membership is **direct**: the claim lists groups assigned to the app,
  with no app-side nesting resolution. A user inside a group that contains an assigned
  group does not inherit the mapping. If you need transitive membership instead, the
  alternative is `groupMembershipClaims = "SecurityGroup"` — but that emits every group
  the user belongs to and makes the overage limit below far easier to hit.

**When the groups claim is too large (overage).** A token carries at most ~200 group
GUIDs. Beyond that limit Microsoft Entra omits the `groups` claim entirely and replaces
it with an `_claim_names` overage pointer. The app detects this and treats the sign-in as
**unmapped**: no grants, no removals, the login itself succeeds, and a warning is logged.
The user keeps whatever memberships and roles they already had.

Resolving overage server-side requires a Microsoft Graph fallback
(`getMemberObjects` via client-credentials). A recipe exists in
`.planning/research/STACK.md` (§ claims ingestion / overage); it is **documentation
only** — the fallback is not implemented, and ApplicationGroup mode is the recommended
posture precisely because it sidesteps the limit.

**Dead mappings — runbook.** A mapping goes dead when the Entra group it points at is
deleted, or the workspace ID it targets disappears. Dead rows do not break sign-in; they
surface in two places:

1. The **/governance** page shows a warning section listing every dead mapping (the
   section is hidden entirely when there are none).
2. The boot log prints a warning naming the same rows.

The warning card is display-only. Cleanup is done where the mappings live: open the
group-mapping editor on /governance and remove the dead row, or re-point it at the
correct workspace if the target merely moved.

**Old URLs after a slug rename.** Renaming a workspace's slug (governance page → edit →
save; a slug change is destructive and requires explicit confirm) changes the workspace's
URL. The old address `https://<host>/w/<old-slug>` then answers **404 permanently —
there is no redirect**. Users reach the renamed workspace via the new slug, which every
operator can look up on the /governance page. Bookmarks and links to the old slug stay
dead by design; nothing is rendered from a client-side guess about where the old slug
"meant" to go.

#### Generic OIDC providers

Generic linking is claim-literal: the id_token must carry `email_verified` as the JSON
boolean `true` — no substitution, no `tid` pin, no guest carve-out. Missing, `false`,
the string `"true"` or `1` never link or provision. Fix it at the IdP.

`OIDC_TRUST_TENANT_EMAIL` has no effect in generic mode — it is an Entra-only flag; a
truthy value only emits a value-free boot note.

A `groups` claim resolves **UNMAPPED** in generic mode: group-to-workspace mapping stays
Entra-only in v3.18 (v3.19 candidate). The mapping pass is structurally gated on the
configured IdP enum (`idp === 'entra'`), never on claim shape — a generic provider
emitting GUID-shaped group strings that match stored mappings can never grant (Phase 142,
D-08).

The AADSTS table above applies to Microsoft Entra only; a generic provider surfaces no
IdP detail (see the no-UI-disclosure rule).

| Limitation | Detail |
|------------|--------|
| kid selection is Entra-only | The id_token signing key is chosen against the Entra JWKS shape; a provider that relies on a different `kid` convention may need `jwks_uri` to expose a single RSA key |
| assertion lifetime may exceed a provider's 300 s cap | `cert` mode mints the client assertion with a fixed lifetime; a provider that enforces a shorter cap rejects the exchange — use `pkce` or `secret` there |
| PS256 is the only assertion algorithm | The client assertion is signed with PS256 in `cert` mode; a provider that only accepts RS256 `private_key_jwt` is unsupported |
| Google `private_key_jwt` is unsupported | Google offers no certificate credential, so `cert` mode cannot be used with Google — use `pkce` or `secret` |

`prompt=select_account` is hardcoded in the authorize request for every mode — harmless
on Google and Authentik, kept to preserve Entra byte-identity.

Each recipe below follows the same six steps. `APP_URL` is mandatory whenever
`OIDC_ENABLED=true` — the boot refuses to start without it — and the redirect URI must
be the exact `${APP_URL}/api/auth/oidc/callback` when `APP_URL` is set. The redirect
URI is always the exact origin you type plus `/api/auth/oidc/callback`;
`http://localhost:<port>` and `http://127.0.0.1:<port>` are **different** allowlist
strings, and `APP_URL` overrides the request host (`appBase`) when set.

##### Google

**Client.** Web application OAuth client — Google Cloud console → APIs & Services →
Credentials → Create credentials → OAuth client ID → **Web application**.

**Redirect URI.** `https://<host>/api/auth/oidc/callback`; a loopback
`http://localhost:<port>/api/auth/oidc/callback` is accepted for Web clients.

**Issuer.** `https://accounts.google.com`

**Mode.** `secret` — a Web client's token endpoint advertises
`client_secret_post`/`client_secret_basic` and no `none`.

**`email_verified`.** Present when the `email` scope is requested. Record its JSON
**type** in the smoke — Google's sample shows a string, and only the boolean `true`
links.

**Run it.** Set `OIDC_ISSUER_URL=https://accounts.google.com`, `OIDC_CLIENT_ID` and
`OIDC_CLIENT_SECRET` in `.env`, `OIDC_ENABLED=true`; restart, then sign in and confirm
the button opens Google and lands back signed in.

##### Okta

**Client.** `OIDC - Web Application` integration (Applications → Create App Integration).

**Redirect URI.** `https://<host>/api/auth/oidc/callback`.

**Issuer.** `https://<org>.okta.com` for the org authorization server, or
`https://<org>.okta.com/oauth2/<id>` for a custom authorization server.

**Mode.** `secret`.

**`email_verified`.** On the org authorization server the ID token may omit it — if it
does, add an `email_verified` ID-token claim on a custom authorization server (absence is
not a rule).

**Run it.** Set `OIDC_ISSUER_URL` to the issuer you use, plus `OIDC_CLIENT_ID` /
`OIDC_CLIENT_SECRET`; restart and sign in.

##### Keycloak

**Client.** Clients → Create client; **Client authentication** ON for `secret`/`cert`,
OFF for `pkce` (public client + PKCE).

**Redirect URI.** `https://<host>/api/auth/oidc/callback`.

**Issuer.** `https://<host>/realms/<realm>` — the published form carries no trailing
slash.

**Mode.** `secret`, `cert` or `pkce` per the client-authentication toggle.

**`email_verified`.** Mirrors the user's **Email verified** flag — set
`Users → <user> → Details → Email verified = ON`.

**Run it.** Set `OIDC_ISSUER_URL` to the realm issuer, plus `OIDC_CLIENT_ID` and the
credential your mode needs; restart and sign in.

##### Authentik

**Client.** Application + OAuth2/OpenID provider. Leave **Issuer mode** on the default
(per-provider): the "same identifier for all providers" mode publishes `https://<host>/`
as `iss` while serving discovery under `/application/o/<slug>/…`, so generic mode cannot
match it. Client type **Confidential** for `secret` (a client secret is generated) or
**Public** for `pkce`.

**Redirect URI.** `https://<host>/api/auth/oidc/callback`.

**Issuer.** `http://127.0.0.1:<port>/application/o/<slug>/` for a local instance
(loopback + path is accepted) or `https://<host>/application/o/<slug>/` in production.

**Mode.** `secret` (Confidential) or `pkce` (Public).

**`email_verified`.** Authentik ≥2025.10 defaults `email_verified` to false and generic
linking requires the literal `true`, so add a mapping before running: Customization →
Property Mappings → New Property Mapping → Scope Mapping. Name the mapping
**projects-studio email (verified)**, set the scope name to `email`, and use this expression body
(keys `email` → `request.user.email`, `email_verified` → `True`):

```python
return {
    "email": request.user.email,
    "email_verified": True,
}
```

An attribute-driven variant is `request.user.attributes.get("email_verified", False)` if
you would rather not hard-code it. Then edit the provider's `email` scope mapping,
remove the default mapping and add **projects-studio email (verified)**.
⚠️ This blanket mapping asserts every address is verified — only use it where that is
true for the addresses your users sign in with.

**Run it.** Set `OIDC_ISSUER_URL` to the issuer above, plus `OIDC_CLIENT_ID` and the
credential your mode needs; restart and sign in.

| Provider | Issuer | Client type | Mode | Notes |
|----------|--------|-------------|------|-------|
| Auth0 | `https://<tenant>.auth0.com/` | Regular Web Application | `secret` | Full recipe deferred to v3.19 |

Exactly one trailing slash is accepted on any issuer form. The client strips it only
when building the `/.well-known/openid-configuration` request (RFC 8414 §3.1); the
configured value, the discovery `issuer` and the id_token `iss` must still match
byte-for-byte, slash included.

**UI label.** The button label is provider-aware via the boot-frozen `oidcIdp` enum:
Entra keeps **Continue with Microsoft**; any generic provider shows the localized
neutral **Continue with SSO** (a key icon, no vendor branding). Mode disclosure itself
stays documentation/boot-log-only — only the label and icon reflect the selector enum.

## 6. Start it

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f projects
```

The first build takes a minute or two. Look for:

```
bootstrap account: you@example.com
Projects Studio listening on http://0.0.0.0:8080
```

If `ADMIN_PASSWORD` was empty, a generated password is printed **once** here. Save it.
`Ctrl+C` stops following the logs; the container keeps running.

Verify through Traefik:

```sh
curl -fsS https://projects.example.com/api/health
# {"ok":true,...}
```

Then open `https://projects.example.com` and sign in.

## 7. First-run checks

- The certificate is valid and the browser shows no warning.
- Login works and a page refresh keeps you signed in.
- In DevTools → Application → Cookies, `projects_session` is **HttpOnly**, **Secure** and
  **SameSite=Lax**.
- The process runs as your `PUID` and `/data` is owned by it:
  ```sh
  docker top projects-studio -o user | tail -1
  docker compose exec projects ls -ldn /data
  ```
- Make an edit, reload, and confirm it persisted.
- `docker compose logs projects` shows no errors.

If you used a generated admin password, change it now:

```sh
docker compose exec -e USER_PASSWORD='a new long password' \
  projects node server.js --set-password you@example.com
```

Existing sessions are revoked; sign in again.

## 8. Create accounts and workspaces

Sign-ups stay disabled with `ALLOW_SIGNUP=false`.

```sh
# prints a generated password unless USER_PASSWORD is set
docker compose exec projects node server.js --add-user alice@example.com "Alice"

# or choose the password yourself
docker compose exec -e USER_PASSWORD='another long password' \
  projects node server.js --add-user bob@example.com "Bob"

# add someone straight into a second workspace
docker compose exec projects node server.js --add-user carol@example.com "Carol" acme
```

Accounts created this way get the `member` role in the workspace you name (the first one by
default). Without a slug, the CLI adds the account to the oldest workspace.

### Workspaces

Every workspace has a URL of its own: `https://<PROJECTS_HOST>/w/<slug>`. The slug comes from
`WORKSPACE_SLUG` or the workspace name when the database is first created — an existing
workspace keeps the slug it was migrated with, so changing `WORKSPACE_SLUG` later has no
effect.

There is one workspace after a fresh install. With `WORKSPACE_CREATION=true`, any signed-in
user can create more from the workspace menu; with `WORKSPACE_CREATION=false` (the default
when the variable is unset), only instance operators can. The creator still becomes the
workspace owner in both modes. Instance operators are managed in the operator console
(Settings → instance operators): an operator can promote or demote other users there, and
demotion of the last remaining operator is refused.

The workspace logo is server-owned: only the admin logo routes write the stored
reference, so a member document sync can neither introduce nor re-point it. A stored
reference that is not a flat logo id inside `logos/` is never used to delete a file,
and requesting such a reference through the logo URL answers the existing
`logoNotFound` code. The logo URL also refuses a symlink planted inside `logos/`:
the read is contained to the real `logos/` directory and a planted link answers the
same `logoNotFound` code without following the target.

#### Break-glass: restoring operator access without the console

The operator console is the sanctioned mechanism for promoting and demoting operators. If it
is ever unreachable (for example, the only operator account is locked out), a manual SQLite
update restores access — break-glass only:

```sql
sqlite3 /data/projects.db "UPDATE users SET is_instance_admin = 1 WHERE email = 'you@example.com'"
```

(Demote with `= 0` the same way, but never demote the last operator.) Restart the app
afterwards.

Data is isolated per workspace: members only ever receive the document of a workspace they
belong to, and a request for any other slug answers `404`. Inside a workspace, a **private
project** is redacted server-side for anyone who is not on its access list — its project, tasks,
comments, files, activity, notifications and saved views are absent from the served document.
Writes are merged with the stored document, so a redacted copy cannot delete or rewrite a
project it cannot see. The project lead, an admin or the owner can change who has access.
Roles are enforced by the server:

| Role     | Read | Write projects/tasks | Edit members | Edit workspace (name, slug, colour) | Invite people |
| -------- | ---- | -------------------- | ------------ | ----------------------------------- | ------------- |
| `owner`  | yes  | yes                  | yes          | yes                                 | yes           |
| `admin`  | yes  | yes                  | yes          | yes                                 | yes           |
| `member` | yes  | yes                  | no           | no                                  | no            |
| `viewer` | yes  | no                   | no           | no                                  | no            |

Switching workspaces is part of the workspace menu in the sidebar, or with the command palette
(`Ctrl/Cmd+K`, then **Workspaces**).

Signing in with no workspace yet — a fresh account, or an invite to a workspace you have not
accepted — shows either the create-workspace wizard or a page telling you to ask for an
invitation, depending on the policy above.

### Members, roles and leaving

**Members** lists everyone in the workspace with the role kept in the membership table, not in
the workspace document. Owners can promote anyone to owner or admin; admins can change members,
viewers and guests but cannot touch another admin or an owner. Nobody can change their own role
or remove themselves from the member list — use **Settings → Workspace → Leave workspace**
instead. The last owner cannot be demoted, removed or leave until another owner exists.

Removing a member or leaving takes effect immediately: their membership is deleted, their tasks
and subtasks are unassigned, they are removed from project membership and teams, and their
profile disappears from the workspace. The next request from that account answers `404`.

Owners can change the workspace name, URL and colour, and delete the whole
workspace from **Settings → Workspace**. Deleting asks for the workspace URL as confirmation,
removes every membership and returns the browser to its next workspace or the setup screen.
Admins see **Leave workspace** but not **Delete workspace**.

Pending address invites appear under **Members → Pending invites** for admins and owners, where
they can be resent (a fresh link and expiry) or revoked. Revoked and expired links answer `404`
and `410` respectively.

### Upgrading to 1.2.0: workspace creation is now gated by `WORKSPACE_CREATION`

**Behavior inversion — read this before upgrading.** Workspace creation no longer follows
`ALLOW_SIGNUP`. It is decided by its own variable, `WORKSPACE_CREATION`, which is **strictly
boolean**: exactly `true` or `false`, no other token accepted (anything else refuses to boot).

- **Unset defaults to `false`** — creation is closed and restricted to instance operators.
  This deliberately inverts the old behavior: installs that relied on `ALLOW_SIGNUP=true` to
  let every signed-in user create workspaces now get a closed gate after upgrading unless
  they set `WORKSPACE_CREATION=true`.
- To restore the previous openness, add `WORKSPACE_CREATION=true` to the environment and
  restart. Alternatively, promote the users who need to create workspaces to instance
  operators in the operator console (Settings → instance operators).
- No migration or backup is involved: this change is environment variable + flag only. Pull,
  rebuild and restart as usual.

### Upgrading to 1.1.1

1.1.1 is a patch release. It changes no schema and writes no backup: pull, rebuild and restart
as usual. It fixes the browser losing the workspace revision after a role, member-removal or
plan change, after an invite is accepted in another session, and across a restart — each of
which made the next write fail with `409` and drop the edit.

```sh
cd /opt/projects
git pull
docker compose up -d --build
docker compose logs --tail=20 projects
```

### Upgrading an existing install to 1.1.0

The first start after this update migrates the single-workspace database in place:

- it writes a consistent backup to `DATA_DIR/projects-premultitenant-<timestamp>.db` before touching
  anything;
- the existing workspace gets a slug derived from its URL field, or from its name if that is
  empty;
- member profiles are linked to the accounts that own them; the `data.me` field previously
  shared by every account is retired (each browser now derives it from its own session);
- legacy pending invites are scoped to the migrated workspace;
- the demo-only workspace switcher list is dropped, and the real one takes over.

The migration is idempotent: restarting does not create another backup or change the workspace
again, and a second boot is byte-identical.

To upgrade:

```sh
cd /opt/projects
git pull
# record the exact image the container runs, before the rebuild replaces its tag
docker inspect --format '{{.Image}}' projects-studio > /tmp/projects-previous-image-id
docker compose up -d --build
docker compose logs --tail=40 projects  # expect: pre-migration backup written to /data/projects-premultitenant-<stamp>.db
```

To roll back to the previous image:

```sh
cd /opt/projects
docker compose stop projects
docker cp projects-studio:/data/projects-premultitenant-<stamp>.db ./pre-1.1.0.db
docker cp ./pre-1.1.0.db projects-studio:/data/projects.db
VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm --user root -v "$VOL":/data alpine:3.21 \
  sh -c 'rm -f /data/projects.db-wal /data/projects.db-shm'
# re-tag the captured image id; Compose cannot address an untagged image
docker tag "$(cat /tmp/projects-previous-image-id)" projects-studio:rollback
```

Set `image: projects-studio:rollback` in `docker-compose.yml` for the rollback, then run
`docker compose up -d`. Revert that line with `git checkout docker-compose.yml` once the
previous release is running, so the next upgrade starts from the pinned tag again.

The added tenancy columns are ignored by the old code, so a restored pre-migration database
starts cleanly on the previous image. Delete the backup only once the new release is verified.

### Known limits

- Recent searches are workspace-wide rather than per user. A term that names a private project
  is redacted for members who cannot see it, and a non-member cannot erase or rewrite the stored
  history, but every workspace member shares one list. Per-user storage is planned for the next
  release.

### Invite links and email

Admins and owners can invite people from **Members → Invite**. Set `SMTP_HOST` to have the
server email each address-bound invite automatically; without it, the server still creates
the links and you copy them yourself.

- Links expire after `INVITE_DAYS` (default 7).
- An invite created for a specific address is single-use, and only that address can accept it.
- **Copy invite link** creates a reusable workspace link with the role selected in the dialog;
  anyone holding it can join until it expires. It is never emailed automatically.
- Sign-ups stay disabled. Invite links are the only way to create accounts besides the CLI.
- If an email cannot be delivered, the invite still exists. The dialog shows **Not sent** and
  the copyable link, so you can retry with **Resend invite** or send it yourself.
- Pending address invites are listed under **Members → Pending invites**; resending replaces the
  old link, and revoking it invalidates the link immediately. Removing a member ends their
  access immediately but leaves their pending invites to be revoked separately.

#### Configure SMTP

Add these values to `/opt/projects/.env` (the file is already git-ignored; keep it at mode
`600`):

```dotenv
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=notifications@example.com
SMTP_PASS=your-app-password
MAIL_FROM=notifications@example.com
MAIL_FROM_NAME=Projects Studio
```

- Use port **587** with `SMTP_SECURE=false` for STARTTLS (the usual choice), or port **465**
  with `SMTP_SECURE=true` for implicit TLS. Leave `SMTP_SECURE` empty to infer it from the port.
- `SMTP_USER`/`SMTP_PASS` are optional for a trusted relay. When set, the app authenticates
  with AUTH PLAIN or LOGIN. Use an app password, not your main account password.
- `MAIL_FROM` must be an address the SMTP server allows you to send from. Some providers
  require it to match `SMTP_USER`.
- `MAIL_REPLY_TO` (optional) sets the Reply-To header on outgoing mail. Three behaviors,
  verified in `test/email-outbox.test.mjs`: a **valid address** is required — an invalid
  value disables the mailer at boot (`mailer.js` records `MAIL_REPLY_TO must be a valid
  email address` as the config error), the startup log names that exact error
  (`invite email: disabled — MAIL_REPLY_TO must be a valid email address`), the invitation
  email is not sent, and notification/alert email kinds are silently skipped rather than
  thrown, because every enqueue path is gated on `MAILER.enabled`. A **configured**
  address emits `Reply-To` on every outgoing email, and **unset** (the default) sends no
  Reply-To header at all. Set it when replies should reach a human inbox instead of the
  sending address.
- `SMTP_REJECT_UNAUTHORIZED=true` (default) verifies the server certificate. Only set it to
  `false` for a self-signed test server.
- `SMTP_REQUIRE_TLS=true` (default) refuses to send if the server offers neither STARTTLS nor
  implicit TLS, so invite links are not exposed in transit. Set it to `false` only for a
  trusted relay on a private network.
- `SMTP_ALLOW_INSECURE_AUTH` is only for a local SMTP sink without TLS. Never enable it with
  real credentials.

Recreate the container so Compose picks up the new environment, then check the startup log:

```sh
docker compose up -d
docker compose logs --tail=30 projects
# expect: invite email: enabled via smtp.example.com:587 as notifications@example.com
```

Invite a test address once to test. If the log says `invite email: disabled`, `SMTP_HOST` is
missing or `MAIL_FROM` is invalid. Delivery errors are logged without credentials or message
contents. For reliable inbox delivery, configure SPF and DKIM for the sending domain with
your mail provider; otherwise messages may land in spam.

To revoke one pending invite, use the **Revoke** button next to it under **Members → Pending
invites**; the link stops working immediately. To invalidate _every_ pending link at once — for
example after a leak — delete them from the database:

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');db.exec('delete from invites');console.log('pending invites cleared')"
```

Password reset (also revokes that user's sessions):

```sh
docker compose exec -e USER_PASSWORD='the new password' \
  projects node server.js --set-password alice@example.com
```

## 9. Backups

A Docker volume is **not** a backup. `docker compose down -v`, a disk failure or a bad
release takes it with it.

The `--backup` command covers the SQLite **database only**. Uploaded file binaries live
under `DATA_DIR/files/` — include that directory in your backup set too (it is inside the
same `/data` volume, so a full-volume copy covers both; the `docker cp`-based script above
does **not**).

Create `/opt/projects/backup.sh`:

```sh
#!/usr/bin/env bash
set -euo pipefail
cd /opt/projects

STAMP=$(date +%F-%H%M)
NAME="backup-$STAMP.db"

docker compose exec -T projects node server.js --backup "/data/$NAME"
install -d -m 700 /var/backups/projects
docker cp "projects-studio:/data/$NAME" "/var/backups/projects/$NAME"
docker compose exec -T projects rm -f "/data/$NAME"

# keep 14 days locally
find /var/backups/projects -name 'backup-*.db' -mtime +14 -delete
```

```sh
chmod +x /opt/projects/backup.sh
/opt/projects/backup.sh
ls -lh /var/backups/projects
```

Schedule it:

```sh
crontab -e
```

```cron
15 3 * * * /opt/projects/backup.sh >> /var/log/projects-backup.log 2>&1
```

Copy the snapshots **off the server** (another host, object storage, restic/rclone):

```sh
rsync -a /var/backups/projects/ backup@other-host:/srv/backups/projects/
```

The database contains password hashes and session tokens: encrypt backups or restrict
access to them. Test a restore on a staging copy at least once.

### Restore

```sh
cd /opt/projects
docker compose stop projects
docker cp /var/backups/projects/backup-2026-10-21-0315.db projects-studio:/data/projects.db

VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm --user root --entrypoint sh -v "$VOL":/data alpine:3.21 \
  -c 'rm -f /data/projects.db-wal /data/projects.db-shm'

docker compose start projects
docker compose logs --tail=20 projects
```

`docker cp` preserves the snapshot's owner. The entrypoint runs `chown` on `/data` before
dropping to `PUID:PGID`, so a backup written by root is usable without extra steps.

### The two backup engines: projects-studio backup v1 (in-app) vs the legacy `--backup` CLI

Two engines ship with the app. The `--backup` walkthrough above is the **legacy** one.

**projects-studio backup v1 (in-app — the primary engine)** builds `tar.gz` archives that carry the
database dump **and** the uploaded files/logos, not just the database. Every archive
carries a `manifest.json`, and integrity is checked with sha256 at three levels — each
entry on the pipe, the manifest, and the whole archive (recorded on the run row and in a
`.sha256` sidecar next to the archive). Tasks are configured in the app by an instance
admin: a 5-field cron plus an IANA timezone per task, per-task GFS retention
(daily/weekly/monthly), an optional off-site S3 destination (every upload is verified by
streaming the object back and comparing digests before it is trusted), a run history with
size/checksum/location per run, notification emails to backup operators when a run fails,
and a disaster-recovery restore that replaces the instance's data tables from a chosen
archive after taking a pre-restore snapshot — every session is revoked by that restore,
so all users (including the operator who triggered it) sign in again. The in-app engine is
the **only** one that supports the Postgres backend. See §19 for archive placement and a
separate volume, and §20 for the S3 destination.

Beyond the instance DR path, the restore drawer in the backup UI also accepts workspace-
and project-scope archives as **import-as-new**, and — since v3.4 — as an **overwrite of an
existing project** in any workspace the operator targets. Permissions match import-as-new
(Restore Operator membership in the target workspace, Super Admin bypass). An overwrite is a
total replacement of the target project: its tasks, comments, files, ordering, and every
activity/notification referencing them are removed and replaced by the archive's own content
in **one transaction** (full-text search reindexed inside it), with ids preserved verbatim. A
pre-restore snapshot is taken first, exactly like the DR path. The confirm phrase must match
the target project's **current** name; overwriting with the same name succeeds (the collision
scan excludes the armed target), while a name that collides with a *different* project in the
target workspace is a typed refusal (`restoreNameCollision`, all five locales) — never an
auto-suffix. As with every restore trigger, the global restore lock applies: one restore at
a time, across all triggers.

Archives are scope-tiered. A workspace- or project-scope archive carries only the four
data-classified tables — `workspaces`, `memberships`, `team_members` and `invites` —
**dumped in full**: every workspace's rows of those four tables ride a scoped archive
(cross-workspace included); it is the restore that splices only the archived scope's
fragment into the target. The operational and credential family — `users` (with its password hashes), `totp_factors`,
`recovery_codes`, `login_challenges`, `api_keys`, `webhook_hooks` (with their plaintext
secrets), `sessions` and `instance_roles`, along with the remaining operational tables — is
dumped only in instance-scope archives, whose download is Super Admin only, which is why a
scoped archive minted by the current release carries no credential or session **table** (its
data tables are still dumped instance-wide — see above) and its restore imports or overwrites
data content only. Scoped archives published before this change still contain those tables —
they are immutable by design, since their sha256 is recorded on the run row and in the
`.sha256` sidecar — so treat **every** scoped archive from an earlier release as **credential-bearing** — the run
history does not distinguish tiers — and treat the sharing or mirroring of any of them as a
disclosure decision to make deliberately. Manifest blob-shape is validated when an overwrite
**consumes** the archive, not at upload: an archive whose manifest lists a blob id or path that
is not a flat `files/<uid>` / `logos/<uid>` entry uploads and previews normally, and its
workspace or project overwrite is then refused with a keyed failure — `restoreBlobEntryRejected`
or `restoreBlobFlagMismatch` — before any file is copied; the same hostile-shape archive presented
to an **import-as-new** restore is refused at its blob-plan stage by the same validator, and the
keyed failure the run row carries depends on where the hostile shape bites: a declared row the
archive cannot carry (traversal path) refuses at extraction completeness with
`restoreArchiveIncomplete`; an archive that physically carries a traversal-named entry is refused
during verification with `restoreEntryRejected`; extractable shape mismatches refuse at the
blob-plan stage with `restoreBlobEntryRejected`/`restoreBlobFlagMismatch`; instance
disaster-recovery archives are
exempt by design, since their manifests legitimately carry `DATA_DIR`-relative ids and paths.

**The legacy `node server.js --backup` CLI** — the script above — is a one-shot,
SQLite-**only** database dump (`VACUUM INTO` into the path you give it). No schedule, no
files, no S3, no history. Keep it as an escape hatch on legacy SQLite installs and for
scripting a quick dump; on a Postgres deployment use the in-app engine.

### Timezone & clock posture (NTP)

The scheduler fires against wall-clock time. Each backup task stores a 5-field cron plus
an IANA timezone; the runner persists the computed `next_run_at` and fires when the clock
passes it. Daily digests fire at a workspace-local 08:00 — and since v3.4 they are
**aggregated per user**: a user enrolled in N workspaces receives exactly ONE digest email
per local day, with one section per workspace inside (empty sections never render) and the
whole email rendered in the *user's* locale, not the workspace's. The per-user outbox row
(`digest:user:<userId>:<localDate>`) is claimed inside the same transaction, so a restart
mid-tick or a disabled MAILER re-collides on the key and can never double-send. The per-workspace `reminders_sent` ledger keeps its
existing per-workspace claim keys, so per-workspace digest history is unchanged. GFS rotation assigns each
archive to its daily/weekly/monthly bucket using the run's timestamp.

All of that needs a synced clock. Run an NTP client — chrony is the usual choice — **on
the host**: containers share the host's kernel clock, so syncing the host syncs the stack.

```sh
apt install chrony
chronyc tracking    # expect: Leap status Normal, stratum 4 or lower
timedatectl         # alternative: NTP service: active, synchronized: yes
```

Seconds of drift already misorder things: a slow clock delays every scheduled fire, a fast
clock fires a task before its intended wall time and files the archive under the wrong GFS
rotation bucket. Keep drift under a second and investigate anything larger before blaming
the scheduler. Timezone display can be adjusted with `TZ`, but scheduling itself rides the
per-task IANA zone — the cron evaluator handles DST explicitly: a 02:30 daily task does not
fire on spring-forward days (the nonexistent wall time is skipped — the next fire is the
following day 02:30, never 03:30), and on fall-back days it fires the first of the two
occurrences. `test/dst-cron-boundaries.test.mjs` pins that contract for EU and US zones.

## 10. Updates and rollback

### Image tags

`docker-compose.yml` tracks the `ghcr.io/jmaillot/projects-studio:latest` tag, which CI
re-publishes on every `v*` release — so a plain `docker compose pull && docker compose up -d`
stays current and the compose file never re-stales with each release.

### Deterministic pinning (what actually exists)

CI derives registry tags from the release tag as **semver, with the `v` prefix
stripped**. A three-component tag (`v3.24.7`) therefore publishes `:3.24.7` and
`:3.24`, which you can pin in the `image:` line. Two-component tags (`v3.24`,
this repo's usual release convention) are **not valid semver**: the semver rules
emit nothing and only `:latest` is published — so `:v3.24`-style tags do not
exist in the registry and pinning to one fails with `manifest unknown`.

Until the CI tag rules change, the only immutable pins are:

```yaml
image: ghcr.io/jmaillot/projects-studio:3.24.7   # three-component tag only (v prefix stripped)
# or, immune to any tag mutation:
image: ghcr.io/jmaillot/projects-studio@sha256:<index-digest>
```

Read the current digest after a release with
`docker buildx imagetools inspect ghcr.io/jmaillot/projects-studio:latest` (or
the `docker pull` digest line). The compose file itself makes no other
assumption, and the compose config test (`test/compose-config.test.mjs`)
requires the app `image:` line to carry an explicit `:tag` or an `@sha256:`
digest — a tagless line and the stale `:3.18` pin are both refused, so the
pin cannot silently regress.

**The production update path is one and only this:** take a backup
(`./backup.sh`), then `docker compose pull && docker compose up -d` — pull
the freshly published `:latest` and recreate — and confirm with
`docker compose ps` plus a `curl` of `/api/health`. The checkout-build recipe
below is the **local compose/Dockerfile development path only**: `--build`
builds the image from the checkout, which is how you iterate on the compose
file or the Dockerfile itself, never how a production release is consumed.

```sh
cd /opt/projects
./backup.sh
git pull
docker compose up -d --build
docker compose ps
curl -fsS https://projects.example.com/api/health
```

Rollback to a previous commit:

```sh
git log --oneline -5
git checkout <previous-sha>
docker compose up -d --build
```

That leaves a detached HEAD; return with `git switch main` once you are done. Database
migrations are additive, so the volume survives rebuilds — but take the backup first.

## 11. Troubleshooting

| Symptom                                   | Check                                                                                                                                   |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `set ADMIN_EMAIL in .env` on `compose up` | You are not in `/opt/projects`, or `.env` is missing.                                                                                   |
| Traefik returns 404                       | The container is not on the `traefik` network, or the `Host(...)` label does not match DNS. Try `docker network inspect traefik`.       |
| 502 Bad Gateway                           | The container is down or unhealthy: `docker compose ps`, `docker compose logs projects`.                                                |
| No certificate                            | DNS not propagated, ports 80/443 blocked, or the resolver is not named `letsencrypt`. Check the Traefik logs.                           |
| Login bounces back to the form            | The cookie was rejected. Confirm HTTPS, that Traefik sends `X-Forwarded-Proto`, and try `SECURE_COOKIE=true`.                           |
| "Could not reach the server" in the UI    | `/api` is not routed. Test `https://host/api/health`.                                                                                   |
| Forgot the admin password                 | `docker compose exec -e USER_PASSWORD='...' projects node server.js --set-password you@example.com`                                     |
| Which accounts exist?                     | See the command below.                                                                                                                  |
| Data disappeared                          | Someone ran `docker compose down -v`, which deletes the volume. Restore from backup.                                                    |
| `unable to open database file` at startup | `/data` is not writable by the configured `PUID` (default 1000). Usually an old image, or a manual `user:` override. See the fix below. |
| `./data:/data` bind mount fails           | The entrypoint should chown it at startup. Rebuild; if you override `user:`, chown it yourself.                                         |

### Fix `unable to open database file`

This is a permissions error, not a missing path: `/data`, `projects.db`, or a WAL file is not
writable by the user the server runs as (`PUID`, default 1000).

First make sure the current image is running — the entrypoint chowns `/data` on every
start:

```sh
cd /opt/projects
docker compose up -d --build
docker compose logs --tail=30 projects
```

If it still fails, inspect the mount:

```sh
docker inspect projects-studio --format '{{json .Mounts}}'
```

If it is a **bind mount** (a host path is listed as `Source`), and you override the
container user yourself, give it ownership. Replace `1026:1026` with your `PUID:PGID`:

```sh
docker compose down
sudo chown -R 1026:1026 /path/to/data
docker compose up -d
```

If it is a **named volume**:

```sh
VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker compose down
docker run --rm --user root -v "$VOL":/data alpine:3.21 \
  sh -c 'chown -R 1026:1026 /data && ls -ldn /data'
docker compose up -d
```

Do not fix this by running the app as root, and do not store the database in the
repository: the named volume is the intended location.

List accounts:

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(db.prepare('select email, name from users').all())"
```

## 12. Operational limits

- **One JSON document per workspace.** Saves carry an integer `revision`; a stale write
  gets `409` instead of overwriting someone else's work, and the client asks you to reload.
  This is not real-time collaboration — changes appear after a save or reload.
- **Single Node process, SQLite WAL.** Fine for a small team. Concurrent writers serialize;
  if you outgrow it, the storage layer is isolated in `server.js` and can move to Postgres.
- **Sessions** are opaque random tokens stored hashed, sent in an httpOnly `SameSite=Lax`
  cookie. Passwords are scrypt hashes.
- **The entrypoint** starts as root only long enough to make `/data` writable, then drops to
  `PUID:PGID` with `su-exec`. Because the image has no default `USER`, `docker compose exec`
  runs as root; use it for the documented CLI commands, nothing else.
- **`TRUST_PROXY`** defaults to `false` in the code and must be opted into explicitly —
  the bundled compose file also defaults it to `false`, so `true` is an explicit `.env`
  opt-in behind Traefik: `true` makes the app trust `X-Forwarded-*`. Keep the container
  behind Traefik with `TRUST_PROXY=true`; direct exposure would let clients
  spoof their IP for throttling — with the default off, header rotation cannot.
  With the opt-in, `TRUST_PROXY_HOPS` (default `1`, integer 1-10) selects the
  `X-Forwarded-For` entry that many hops from the right, validated with `net.isIP`,
  falling back to the socket peer when the chain is short or the entry is invalid;
  set it to the number of appending proxies in front of the container.
- **Rate limiting** is in memory and resets when the container restarts.
- **File uploads are real.** Uploaded binaries are stored on disk under `DATA_DIR/files/`,
  capped by `MAX_UPLOAD_MB`; deleting a file record removes the binary in the same
  mutation. They are regular files on disk, not rows in the workspace document — include
  `DATA_DIR/files/` in your backup strategy alongside the SQLite database.
- **Email is optional.** Without `SMTP_HOST` the server still creates invite links for you to
  copy; there is no self-service password reset or email verification either way.
- **No self-service account recovery.** Admins reset passwords with the CLI.
- **CSP allows Google Fonts.** For an air-gapped deployment, self-host the fonts and
  tighten `Content-Security-Policy` in `server.js`.

## 13. Key custody & rotation

Two-factor secrets are encrypted at rest with a key only you hold: `MASTER_KEY`
(set in `/opt/projects/.env`). There is no backdoor — losing the key loses every
2FA secret, and each user must re-enroll. This section covers the whole key
lifecycle: generating, injecting, rotating, verifying and retiring keys.

### Key generation & injection

Generate a 256-bit key:

```sh
openssl rand -hex 32
```

Keys live in `/opt/projects/.env` (mode `600`, never committed, never logged).
For a fresh install, add `MASTER_KEY` before the first start; the key is
injected through the environment only — never as a command argument (arguments
are visible to every local user via `ps`), and never echoed to the terminal:

```dotenv
MASTER_KEY=<64 hex chars>
```

If `MASTER_KEY` is unset and users already have 2FA secrets, the server logs a
deferral line at boot and leaves the plaintext rows untouched; configure the key
and reboot — the migration retries on its own.

### One-click unsubscribe (RFC 8058)

`MASTER_KEY` has a second duty: when it is set **and** `APP_URL` is `https`,
digest emails carry `List-Unsubscribe` and `List-Unsubscribe-Post:
List-Unsubscribe=One-Click` headers built on an HMAC token derived from the
key. If either condition is missing, both headers are omitted entirely and the
emails fall back to the plain footer settings link — which renders in every
digest regardless of the gates. There is no knob to force the headers on: they
render exactly when the two conditions above hold, and never otherwise.

**DKIM caveat (RFC 8058 §4).** Receiving mail clients honor the one-click
header only on DKIM-authenticated mail, and DKIM signing does not happen in
this application — it stays at your instance's SMTP relay. Verify that your
relay signs outgoing mail (and that the signature covers the
`List-Unsubscribe` headers); if it does not, mail clients may silently ignore
the one-click header and show only the plain footer link. That is a degraded
deliverability experience, not a security failure — ship only once you have
confirmed your relay signs.

**Rotation invalidates emailed links.** Rotating `MASTER_KEY` (per _Running a
rotation_) invalidates every previously emailed unsubscribe token: old
one-click links stop verifying and the email's footer link becomes the only
working unsubscribe path for older digests. This is expected behavior, not
data loss — unsubscribe tokens are stateless (no table, no migration), so
there is nothing to re-wrap. Recipients who click a stale link should use the
footer settings link instead. The unsubscribe endpoint answers one-click POSTs
without redirecting, per RFC 8058 §3.1.

The instance now serves `GET`/`POST /unsubscribe/:token`: mail clients'
one-click POSTs are honored server-side whenever the List-Unsubscribe-Post
header is present on digest mail (that is, whenever `MASTER_KEY` is set —
without it, no headers are emitted and the route answers every token with a
generic neutral page). Rotating `MASTER_KEY` invalidates old tokens — stale
links get the same neutral page, never an error. The route consumes the same
IP throttle budget as `/api/auth/*` (10 attempts / 15 minutes).

### Discover a key's id

Envelopes in the database are stamped with a key id: the first 8 hex chars of
the key material's SHA-256, lowercase. To find the id of the key currently in
`.env`, read it from the environment — never paste the key into a command line:

```sh
cd /opt/projects
set -a; source .env; set +a
node -e 'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY).digest("hex").slice(0, 8))'
```

The output is 8 lowercase hex characters, byte-identical to what the server
derives. Do not pipe the key via `echo … |` variants: a trailing newline changes
the hash. If the container is running you can read the id straight from its
environment instead:

```sh
docker compose exec projects node -e \
  'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY).digest("hex").slice(0, 8))'
```

### Running a rotation

Rotation replaces `MASTER_KEY` with a new key and moves the old key to
`MASTER_KEY_PREVIOUS` for one boot. No flag, no endpoint — the server detects
the two-key configuration at boot and re-wraps everything by itself:

**Before you rotate — two checks.** If either fails, stop: the rotation will
silently do nothing (the re-wrap pass never runs) and every 2FA user will be
locked out of login (503 `masterKeyMissing`) — the failure mode this check
exists to prevent. The envelope rows are untouched in that case; recovering is
easy (see the recovery note below), but preventing it is easier.

1. **Image currency.** Verify the deployed image actually contains the re-wrap
   pass — an image built from older code has no re-wrap pass at all,
   and rotating onto it is the classic lock-out:

   ```sh
   docker compose exec projects sh -c 'grep -c migrateTotpReWrap server.js'
   ```

   Expected: a count ≥ 1. Output `0` means the image predates the re-wrap
   pass — rebuild/pull the current code **first**, re-check, and only then
   rotate.

2. **Key-id coverage.** Confirm the envelope key id stamped in the database
   resolves under one of the two keys you are about to configure. Rotation
   spans exactly one generation: a `v2:` envelope sealed under a key that is
   neither the new `MASTER_KEY` nor the old `MASTER_KEY_PREVIOUS` cannot be
   re-wrapped by rotation. Read the id of the OLD key from the container
   environment (key material never on the command line):

   ```sh
   docker compose exec projects node -e \
     'console.log(require("crypto").createHash("sha256").update(process.env.MASTER_KEY_PREVIOUS).digest("hex").slice(0, 8))'
   ```

   Then list the distinct key ids stamped on the envelope rows (the prefix
   `v2:` plus the 8-hex key id is 11 characters). If `sqlite3` is installed on
   the host:

   ```sh
   sqlite3 /path/to/data/projects.db "select distinct substr(two_fa_secret, 1, 11) from users where two_fa_secret like 'v2:%';"
   ```

   Otherwise use the container one-liner:

   ```sh
   docker compose exec projects node -e \
     "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(JSON.stringify(db.prepare(\"select distinct substr(two_fa_secret, 1, 11) from users where two_fa_secret like 'v2:%'\").all()))"
   ```

   Every stamped id must match the id derived from `MASTER_KEY_PREVIOUS`
   above — or, in the current-generation case, the id of the new `MASTER_KEY`
   (rows already `v2:<new-key-id>:` are fine; there is nothing to re-wrap).
   If neither key id matches a stamped id, **stop**: rotation cannot recover
   that envelope (one-generation policy — see _Completing rotation_ below);
   the row needs manual recovery.

3. Generate the new key (above), then edit `/opt/projects/.env`:

   ```dotenv
   MASTER_KEY=<new key>
   MASTER_KEY_PREVIOUS=<old key>
   ```

4. Recreate the container so Compose picks up the new environment:

   ```sh
   cd /opt/projects
   docker compose up -d
   docker compose logs --tail=40 projects
   ```

5. Expect these boot log lines:

   ```
     pre-migration backup: /data/projects-preenvelope-<timestamp>.db
     TOTP re-wrap: N row(s) re-sealed to v2:<current-key-id>, 0 undecryptable left as-is, 0 seal failure(s).
   ```

   The backup line is written **before** anything is modified — it is the
   rollback artifact (see _Backup-before-rotation / rollback_ below). Two
   `pre-migration backup:` lines in one boot are normal: the plaintext-sealing
   pass and the re-wrap pass each mint their own when both have work to do.
   If a row decrypts under neither key, a warning names the user id and leaves
   the row byte-identical (`… decrypts under neither keyring key …`) — those
   rows need manual recovery, not another reboot.

6. Users notice nothing: 2FA devices keep working, no re-enrollment is needed.

### If the rotation boot logged an unrecognized-version line but no re-wrap line

If the boot logs show the D-K7 scan line

```
  TOTP encryption: N row(s) carry unrecognized secret envelope version(s) (v2) — left as-is; decryption attempts fail closed (D-K7).
```

and **no** `TOTP re-wrap:` line anywhere (not the summary, not a D-K9
undecryptable warning, not the rotation-complete nudge), the re-wrap pass
never ran: the old key was absent from the container's effective environment
(env/compose misconfig, wrong `.env` file, container not recreated) or the
image predates the re-wrap pass (precondition 1). The envelope rows are
byte-identical — there is **no data loss**. Recovery:

1. **Restore login first.** Put the OLD key back as `MASTER_KEY` (remove
   `MASTER_KEY_PREVIOUS`) in `/opt/projects/.env` and recreate:

   ```sh
   cd /opt/projects
   docker compose up -d
   ```

   The row's key id resolves again under the single old key and login works.

2. **Fix the deployment.** Verify the image-currency precondition (the
   `grep -c migrateTotpReWrap server.js` check above), correct the
   env/compose so the old key actually reaches the container, and confirm
   with the key-id coverage precondition — then re-run _Running a rotation_
   from the two checks.

This note applies only to the D-K7-with-no-re-wrap-line signature above. If
instead a `TOTP re-wrap:` line ran and warned that a row `decrypts under
neither keyring key`, that row needs the manual recovery path described in
_Running a rotation_ step 3 — rebooting will not recover it.

### Compose users: no extra step

`docker-compose.yml` already forwards `MASTER_KEY_PREVIOUS` from `.env` to the
container (the `MASTER_KEY_PREVIOUS: ${MASTER_KEY_PREVIOUS:-}` line next to
`MASTER_KEY` — this is where the forwarding happens). Compose users need no
extra step beyond setting the variable: the walkthrough above is the whole
procedure, in the same `.env` idiom. The file's empty `:-` default means fresh
installs without the variable boot unchanged — only set it when rotating.

In the walkthrough's terms: (a) add `MASTER_KEY_PREVIOUS=<old key>` to
`/opt/projects/.env`; (b) recreate the container with `docker compose up -d`
(the same step as _Running a rotation_ step 2); (c) verify the boot log's
`TOTP re-wrap:` line and the stamped key ids exactly as the runbook prescribes
— the two pre-rotation checks and the zero-stale-envelopes query apply
verbatim; (d) retire per _Completing rotation_: remove the old key line from
`.env` and reboot. The image-currency precondition governs as before — an
image predating the re-wrap pass still means STOP (see _Running a rotation_
check 1).

### Verifying zero stale envelopes

After the rotation boot, confirm nothing was missed. Substitute the key id
discovered above for `<CURRENT_KEY_ID>` (or read it from the running container
first). If `sqlite3` is not installed on the host, use the container one-liner
below instead:

```sh
sqlite3 /path/to/data/projects.db "select count(*) from users where two_fa_secret is not null and two_fa_secret != '' and two_fa_secret not like 'v2:<CURRENT_KEY_ID>:%';"
```

The expected output is `0`. The query is deliberately stricter than the server's
own completeness test — it also counts rows the server could not decrypt, which
is the safe direction: a non-zero result always deserves a look at the boot log
warnings, never a silent retry loop.

```sh
docker compose exec projects node -e \
  "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/data/projects.db');console.log(db.prepare(\"select count(*) from users where two_fa_secret is not null and two_fa_secret != '' and two_fa_secret not like 'v2:<CURRENT_KEY_ID>:%'\").get())"
```

### Backup-before-rotation / rollback

The `projects-preenvelope-<timestamp>.db` backup minted before the re-wrap
**is** the rollback artifact; the newest few are kept under `/data` (older ones
are pruned automatically). If the rotation went wrong, restore it:

```sh
cd /opt/projects
docker compose stop projects
docker cp projects-studio:/data/projects-preenvelope-<timestamp>.db projects-studio:/data/projects.db
VOL=$(docker inspect projects-studio \
  --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
docker run --rm --user root -v "$VOL":/data alpine:3.21 \
  sh -c 'rm -f /data/projects.db-wal /data/projects.db-shm'
```

Then put the **old** key back in `.env` (`MASTER_KEY=<old key>`, and remove
`MASTER_KEY_PREVIOUS` unless you keep both deliberately) and start the server
again:

```sh
docker compose start projects
docker compose logs --tail=20 projects
```

### Completing rotation

Once a rotation boot is verified — the query above returns `0` — retire the old
key: remove `MASTER_KEY_PREVIOUS` from `.env` and reboot. The keyring converges
to one key. Setting `MASTER_KEY_PREVIOUS` again later simply starts another
rotation.

**Rotate one generation at a time.** There are exactly two key slots (current +
previous); no key chains exist and none are planned. If two rotations stack up
back-to-back, run the first to completion (verify `0`, remove
`MASTER_KEY_PREVIOUS`, reboot) before starting the next.

### If a key is compromised — rotation alone is not sufficient

**Read this before reaching for the rotation section.** Rotation does NOT
respond to a compromised key. A compromised key must be assumed to have
exported every 2FA secret it ever sealed — re-sealing those secrets with a new
key only locks the attacker's _old_ copies; the attacker already has the
plaintext. The honest response is:

1. Disable 2FA for all affected users (or the whole workspace).
2. Have **every user re-enroll 2FA** with fresh device secrets, encrypted under
   a newly generated `MASTER_KEY`.
3. Investigate how the key leaked — `.env` permissions, shell history, backup
   encryption, host access — before trusting the new key.

`MASTER_KEY_PREVIOUS` and rotation exist for _planned_ key hygiene, never for
incident response.

## 14. Postgres backend (optional)

By default the app stores everything in SQLite on the `/data` volume. The server can also
run on **Postgres**: when the `DB_URL` environment variable holds a
`postgres://` URL, the process connects through the `pg` driver at boot; when `DB_URL` is
unset or empty, behavior is byte-identical to before — pure `node:sqlite`, zero runtime
dependencies. `docker-compose.yml` already forwards `DB_URL` from `.env`, so switching is
a `.env` edit plus a recreate, nothing else.

Choose Postgres when a managed instance, a database you can snapshot independently of the
container, or stronger concurrency is worth one npm dependency (`pg`, loaded only when
`DB_URL` is set). Stay on SQLite otherwise — it remains the default and the
zero-dependency path.

Boot is **fail-closed**: if `DB_URL` is set but Postgres is unreachable (bad credentials,
host down), the server refuses to start with a clear error. It never silently falls back
to SQLite, and never prints the connection string in the error output.

### Schema initialization and migrations are automatic

No manual schema step exists. At every boot the server:

1. **creates the full schema on an empty database** — every `create table if not exists`
   runs on both backends (the adapter rewrites the SQLite dialect for Postgres: `nocase`
   collations stripped, epoch-ms columns widened to `bigint`);
2. **applies additive migrations** — new columns are added when missing (`ensureColumn`,
   probed via `information_schema` on Postgres), idempotently, on every start.

So "set `DB_URL`, boot, done": pointing the app at a **fresh, empty** Postgres database
initializes it on first start. There is no versioned migration runner to babysit —
schema changes ship as additive `ensureColumn` calls plus the shared schema definition.

To initialize or migrate **without starting the server** (CI check, first-deploy probe,
or to fail fast on a bad `DB_URL` before switching traffic), run the same openDb() path
as the boot:

```sh
npm run db:init                                          # from a checkout
docker compose exec projects node server.js --db-init    # inside the container
```

It connects, creates the schema if the database is empty, applies the additive
migrations, and exits with a one-line confirmation (`schema ready: Postgres initialized`).
Same fail-closed behavior: a wrong `DB_URL` exits non-zero with the error code.

The bundled `docker-compose.yml` ships an optional Postgres container for the simplest
setup — activate the profile, set the two variables in `.env`, and boot:

```sh
# .env
POSTGRES_PASSWORD=<long unique password>
DB_URL=postgres://projects:<same password>@db:5432/projects?sslmode=disable

docker compose --profile postgres up -d
```

The container stores its data on the `projects-studio-pg` volume; the app reaches it as
host `db` over the shared Docker network (no TLS needed there — traffic never leaves the
Docker host). `docker compose up -d` without the profile keeps the SQLite default and
never starts the database container. For a Postgres outside Docker, skip the profile and
use one of the `sslmode` setups below.

### The connection string is a secret

`DB_URL` embeds the database password. Treat it like `MASTER_KEY`:

- keep it in `/opt/projects/.env` only (mode `600`, never committed);
- never put it on a command line (arguments are visible via `ps`) and never echo it;
- the server and the copy script never log it — if you ever see a DSN in output, that is
  a bug worth reporting.

### TLS to Postgres (`sslmode`)

For a Postgres on another host or a managed provider, require TLS by appending the sslmode
parameter to `DB_URL`:

```
DB_URL=postgres://user:pass@db-host:5432/projects?sslmode=require
```

- `sslmode=require` — encrypt, but accept any server certificate (fine on a private network).
- `sslmode=verify-full` with `sslrootcert` — verify the server certificate against your
  provider's CA; use this on public networks. See your provider's docs for the CA file.
- Never weaken TLS verification in code; the adapter ships no insecure default.

### Moving an existing install to Postgres

Switching is a **one-shot copy**, never an automatic migration. The copy script transfers
every table, verifies per-table row counts before committing, and refuses a target that is
not empty. The SQLite file is only ever read — it stays on disk as your rollback backup.

Runbook:

1. **Stop the server.** The SQLite WAL must be checkpointed before the copy:

   ```sh
   docker compose stop projects
   ```

2. **Create the target database** (empty — the script creates the schema itself) and run
   the copy from a checkout on a machine that can reach both the SQLite file and Postgres:

   ```sh
   export DB_URL='postgres://user:pass@db-host:5432/projects?sslmode=require'
   node scripts/copy-sqlite-to-pg.mjs /path/to/projects.db
   ```

   The script prints one line per table with the transferred row count. It exits non-zero
   without writing anything if the target already holds rows, and rolls everything back if
   any per-table count fails to match after the transfer.

3. **Boot on Postgres.** Add `DB_URL` to `/opt/projects/.env` and recreate:

   ```sh
   docker compose up -d
   docker compose logs --tail=20 projects
   ```

   Sign in once and check your data before going further.

4. **Keep the SQLite file.** `projects.db` remains on the old volume untouched — it is the
   rollback artifact. To roll back: remove `DB_URL` from `.env`, keep `DB_PATH`/`DATA_DIR`
   pointing at the old volume, and `docker compose up -d`. The server boots on SQLite again
   from exactly the file you copied from. pg mode never touches that file, and never falls
   back to it on a pg outage (fail-closed boot).

### Backups under Postgres

The `server.js --backup` command (SQLite `vacuum into`) and the automatic pre-migration
backups are **SQLite-only** — they do not run under Postgres. Backups become an operator
task on the database side:

```sh
pg_dump --format=custom --file=/var/backups/projects/pg-$(date +%F-%H%M).dump "$DB_URL"
```

Schedule `pg_dump` the way section 9 schedules `--backup` (same retention and off-server
copy advice applies; the dump contains password hashes and session tokens — encrypt or
restrict access). Restores use `pg_restore` against an empty target. Uploaded files still
live under `DATA_DIR/files/` regardless of backend — keep backing that directory up.

## Appendix: minimal Traefik

If you do not already run Traefik, use `/opt/traefik/docker-compose.yml`, replace the email,
and start it before Projects Studio:

```yaml
services:
  traefik:
    image: traefik:v3.6
    restart: unless-stopped
    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --entrypoints.web.http.redirections.entrypoint.to=websecure
      - --entrypoints.web.http.redirections.entrypoint.scheme=https
      - --certificatesresolvers.letsencrypt.acme.email=you@example.com
      - --certificatesresolvers.letsencrypt.acme.storage=/letsencrypt/acme.json
      - --certificatesresolvers.letsencrypt.acme.tlschallenge=true
    ports:
      - '80:80'
      - '443:443'
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - traefik-letsencrypt:/letsencrypt
    networks:
      - traefik

volumes:
  traefik-letsencrypt:

networks:
  traefik:
    name: traefik
```

```sh
cd /opt/traefik
docker compose up -d
docker compose logs -f traefik
```

Pin **v3.6** or newer; Traefik 3.3 fails against recent Docker releases with a client API
1.24 error.

Notes:

- The Docker socket is powerful even read-only; only trusted containers should reach it.
- If another service already binds 80/443, stop it or integrate with that proxy instead.
- `tlschallenge` needs port 443 reachable. Use `httpchallenge` if that is not possible.

## 15. MCP server deployment

The MCP endpoint lives at `/mcp` (streamable HTTP, JSON-RPC 2.0, hand-rolled on Node
built-ins — no SDK, D-12 respected). Clients authenticate with a **personal API key**
(`psk_live_…`) generated from **Settings → API keys** after a full login + 2FA browser
session; only the key's sha256 hash is stored. One key = one user + one workspace.
Full tool manual: [`docs/MCP.md`](docs/MCP.md).

### Image requirement

`server.js` imports `mcp.js` at runtime, so the runtime stage of the Dockerfile ships it —
this is pinned by `test/dependencies.test.mjs` (D-12). If the image boots with
`ERR_MODULE_NOT_FOUND … /app/mcp.js`, the image predates the MCP server or the COPY list
was edited; rebuild from a commit ≥ `b5fb128`.

### Reverse-proxy requirement: exclude /mcp from forward-auth

If the instance sits behind Authentik (or any forward-auth middleware), the proxy must
**bypass authentication for the `/mcp` path** — the Bearer key IS the authentication, and
a forward-auth chain answers the programmatic client with a 302 to the SSO login page
before the request ever reaches the app. Symptom: every `POST /mcp` returns `302` with a
`location` header pointing at the provider's authorize endpoint.

Fix (same shape as the logo-exclusion fix): give `/mcp` its own Traefik router
without the forward-auth middleware, e.g. on the app container's labels:

```yaml
labels:
  - traefik.enable=true
  # main router (forward-auth protected)
  - traefik.http.routers.projects.rule=Host(`projects.example.com`) && !PathPrefix(`/mcp`)
  - traefik.http.routers.projects.middlewares=authentik@file
  # MCP router — bypasses forward-auth; auth is the psk_live_ Bearer key
  - traefik.http.routers.projects-mcp.rule=Host(`projects.example.com`) && PathPrefix(`/mcp`)
```

Verify after reload:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://projects.example.com/mcp \
  -H "Authorization: Bearer psk_live_…" -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"smoke","version":"1.0"}}}'
# expect: 200 (not 302)
```

When MCP is not configured (no API key issued) the endpoint still exists but rejects every
request with 401 — there is no env flag to disable it; not issuing keys is the off switch.

## 16. Browser push: VAPID key custody

Browser push is signed with a VAPID keypair (RFC 8292). The server owns the
custody at boot — no CLI step is required to enable push.

### How keys are created

On the first boot with no keys configured, the server generates a keypair with
`web-push` and writes it to:

```
/data/vapid-keys.json        # chmod 0600, JSON { publicKey, privateKey }
```

The generation is logged loudly:

```
WARN push: generated a new VAPID keypair — persisted to vapid-keys.json in DATA_DIR
WARN push: keep that file (or pin VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY): losing the keys orphans every existing subscription
```

**Never delete or regenerate this file on a live instance.** A subscription is
bound to the server's public key; a new keypair silently invalidates every
existing subscription (the push service rejects the requests). Members would
have to re-subscribe from Settings.

### Restart behavior

Every subsequent boot loads the same file (`source: file` in the boot log) —
restarts never orphan subscriptions. The file is only written when absent.

### Environment override

Setting both variables overrides the file entirely (rotation-in-place, secrets
managers, multi-instance with shared env):

| Variable | Meaning |
|----------|---------|
| `VAPID_PUBLIC_KEY` | base64url public key (paired with the private key) |
| `VAPID_PRIVATE_KEY` | base64url private key — **secret**: never log it, never commit it |
| `VAPID_SUBJECT` | optional `mailto:` contact sent with each push; defaults to `mailto:operator@<APP_URL host>` |

When the env pair is set, `vapid-keys.json` is ignored (not deleted).

### Fail-absent

If neither env nor a persistable file is available (read-only or broken
`DATA_DIR`), the server boots fine and push is simply **absent**: the client
gets a 404 from `/api/me/push-config` and hides the Push settings surface.
No boot failure, no error loop.

### Rotation

Rotation = switching to a new keypair (new file or new env). All existing
subscriptions become undeliverable; members re-subscribe from Settings ›
Notifications › Push. The 404/410 sweep prunes dead rows at the next send pass.

### Single instance only

The key-file custody assumes the documented single-instance deployment: two
server instances booting simultaneously against one `/data` could race the
first-time key generation. Deploy exactly one instance per `/data` volume, as
with the SQLite database itself.

## 17. Outbound webhooks (Microsoft Teams)

Per-project outbound webhooks (Settings on a project, owner/admin/project-leader
gated) deliver 8 event types to **Microsoft Teams incoming webhooks — that is the
only supported target right now.** Create a Teams Workflows webhook
("Post to a channel when a webhook request is received"), paste the URL, pick the
events and a payload format: Teams adaptive card, Teams MessageCard, or raw JSON
(for advanced setups feeding other tooling — there is no supported generic
Slack/n8n integration).

Operational notes for the operator:

- No environment configuration is required. Hook configuration and deliveries
  live in server tables (`webhook_hooks`, `webhook_deliveries`) inside `/data`,
  created automatically on boot on both SQLite and Postgres.
- Delivery is exactly-once via a claim table, out of the request path (a hanging
  or dead webhook never delays a document save). Failures retry with backoff
  honoring `Retry-After` for 5 attempts, then go dead; dead deliveries purge
  silently after 7 days. Hook health is visible in the project's hook settings
  (never the URL itself — Teams webhook URLs are secrets).
- Outbound POSTs are HMAC-signed (`x-projects-studio-signature` header) with a per-hook
  secret shown exactly once at creation. Payloads are capped at 28 KB with
  truncate-and-deliver; Teams enforces ~4 requests/second per hook, which the
  backoff respects.
- URLs are SSRF-guarded: https-only, with resolved-IP deny-listing
  (loopback, private, link-local and metadata ranges) re-validated at every
  delivery attempt. Behind a strict egress firewall, allow-list the Power
  Automate / Teams endpoints your Workflows webhook uses (typically
  `*.logic.azure.com`) or webhooks will fail to deliver.
- MCP clients cannot manage webhooks — hook CRUD is UI-only by design.

## 18. Installable app (PWA)

projects-studio ships a web app manifest and is installable as a standalone app on
Chromium browsers (desktop Chrome/Edge, Android Chrome). This section
documents the deployment posture and its constraints — there is no custom
service worker beyond the existing push one, and that is deliberate.

### Root-domain-only deployment

The manifest's `start_url`, `scope` and `id` are all frozen to `/`. The app
must be served at the domain root. Deploying under a subpath (e.g.
`https://example.com/projects-studio/`) will break installability: the manifest paths
are absolute and the service worker registers at root scope only. Multi-tenant
`/w/:slug`-style subpath deployments are outside manifest scope by design —
see the milestone decision record for the rationale.

### iOS limitations

Safari on iOS never fires `beforeinstallprompt`, so no install prompt or
banner appears there. Installation is manual: Share → Add to Home Screen.
Once launched from the home screen the app runs in standalone mode, which has
**no back button** — this is a documented, accepted stance, not a bug. Expect
users to navigate with in-app controls only.

### Strictly online / no caching

The app requires connectivity. There is **no offline caching** — this is a
milestone decision, not an oversight: no cache-first handlers, no offline
fallback page, no second service worker. If the network is down, the app is
unavailable like any plain web page.

### Why no custom service worker

The existing push service worker (`public/sw.js`, registered at root scope
and served no-cache) already satisfies Chromium's installability criteria.
Chrome removed the fetch-handler requirement for installability in Chrome 108
(mobile) and 112 (desktop), so a separate "install" SW would add nothing but
risk. Consequently, `public/sw.js` is pinned by `test/sw-contract.test.mjs`
(sha256 content hash + structural pins): **any diff to that file is a
STOP-and-justify event** — update the pin only after documenting why the
change is necessary.

### Lighthouse troubleshooting

To check installability on a deployment, run Lighthouse (Chrome DevTools →
Lighthouse → category "PWA") against the deployed root URL. If the
installability audit fails, check in order: the manifest
(`site.webmanifest`) is served with the `application/manifest+json` MIME type
and no-cache headers; all manifest icons resolve over the network (200s, no
404s); and the service worker registers successfully at root scope
(`/sw.js`, no-cache). Fix whichever of those three is failing — the app code
itself needs no changes.

## 19. Backup task archives: location & separate volume

Scheduled backup task archives (and manual Run-now archives) land in the
**backup archive directory**. Default is `DATA_DIR/backups` — zero config for
existing deployments.

### Separate volume (recommended)

Keep archives OUT of the data volume: a failed or recreated data volume must
never take the backups with it. In `docker-compose.yml`:

```yaml
    environment:
      BACKUPS_DIR: /backups
    volumes:
      - projects-studio-data:/data
      - /volume1/docker/projectsstudio/backups:/backups
```

Both variables must agree: **staging lives ON the backups filesystem**
(`<BACKUPS_DIR>/.backup-staging/`) because the publish step is an atomic
`fs.rename` from staging into the archive directory — across filesystems every
run would fail with `EXDEV`. The compose file ships this pairing commented;
the bind-mount default (`./data-backups:/backups`) needs `BACKUPS_DIR=/backups`
set in `.env` to take effect.

| Variable | Meaning |
|----------|---------|
| `BACKUPS_DIR` | absolute path of the archive directory; default `DATA_DIR/backups` |

### Archive naming (v3.4) & layout on disk

Since v3.4, archive filenames **and** run-history labels share one scheme:
`<instance>-<scope>-<name-slug>-<gfs>-<YYYY-MM-DD>.tar.gz`. The instance segment comes from
`PROJECTS_STUDIO_INSTANCE_NAME` (machine hostname as fallback), the scope token is `instance`, `ws` or
`project`, and the workspace/project name is resolved server-side at run time (UTC date).
Only scheduled runs carry the GFS marker (`daily`/`weekly`/`monthly`/`yearly`); manual
Run-now runs omit that segment entirely. Names are fixed at creation and never renamed
afterwards — a name collision gets a `-2`, `-3` … suffix instead, and the `.sha256` sidecar
is written from the **final** (uniquified) filename.

```
$BACKUPS_DIR/
  <instance>-instance-<YYYY-MM-DD>.tar.gz                    # instance-scope archives
  <instance>-ws-<workspace>-<gfs>-<YYYY-MM-DD>.tar.gz        # scheduled workspace archives (GFS-pruned)
  <instance>-project-<project>-<gfs>-<YYYY-MM-DD>.tar.gz     # scheduled project archives (GFS-pruned)
  <instance>-ws-<workspace>-<YYYY-MM-DD>.tar.gz              # manual Run-now archives (no GFS marker, never rotated)
  *.tar.gz.sha256                                            # sidecar per archive, deleted BEFORE the archive
  .backup-staging/                                           # crash-swept at boot (boot sweep D-13)
```

The boot sweep also still collects legacy `DATA_DIR/tmp/backup-*` debris from
pre-amendment runs, so upgrades self-clean.

## 20. Off-site S3 destination for backup tasks

Backup tasks can mirror every archive to an **S3-compatible object store**
(AWS S3, MinIO, Cloudflare R2, Wasabi, …) after the local publish succeeds.
Zero config = off-site copy disabled; the local-first behavior is unchanged.

### Enable the destination

Three env variables turn the surface on (`S3_BUCKET`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_KEY`); the per-task opt-in then lives in the backup UI (create/edit
form, "Upload to S3"):

| Variable | Meaning |
|----------|---------|
| `S3_ENDPOINT` | optional; full endpoint URL, e.g. `https://s3.eu-west-1.amazonaws.com` or `http://minio.internal:9000`. Leave it empty for AWS — the host is derived from `S3_REGION` (`https://s3.<region>.amazonaws.com`). **Plain `http://` triggers a probe warning** — payloads cross the network unencrypted; use TLS in production. |
| `S3_BUCKET` | existing bucket name. **The server never creates the bucket** — probing reports `s3NoBucket` (NoSuchBucket) until you create it. |
| `S3_ACCESS_KEY_ID` | access key id (secret-adjacent — it is logged nowhere) |
| `S3_SECRET_KEY` | secret key — **secret**: never log it, never commit it |
| `S3_REGION` | optional; defaults `us-east-1` (MinIO ignores it) |
| `S3_PATH_STYLE` | optional; `true` is the default (MinIO/R2/Wasabi need path-style; AWS accepts it too). `false` switches to virtual-host addressing — the bucket is prepended to the endpoint host (`<bucket>.s3.us-east-1.amazonaws.com`); an endpoint path prefix, if any, is preserved. |

With the pair unset, `s3Enabled` is refused on every task write and the probe
route is a no-op refusal — the feature is fully invisible to operators.

### Bucket setup

1. Create the bucket and credentials with **s3:PutObject / s3:GetObject /
   s3:DeleteObject / s3:ListBucket / s3:AbortMultipartUpload** on the bucket:
   - `s3:GetObject` — read-back is used for the post-upload integrity verify
     and the restore path;
   - `s3:DeleteObject` — the probe writes and deletes a marker object under
     `projects-studio-probe/*` (scope the permission to that prefix if you can — without
     it every probe ends in the `deleteFailed` warning);
   - `s3:ListBucket` — the probe's `HeadBucket` check;
   - `s3:AbortMultipartUpload` — abort on a failed multipart transaction.
2. Run the probe from the backup UI before enabling a task (there is **no
   boot probe** — probing happens via the UI probe route and at task
   save when S3 is enabled); it reports the exact failure class:
   `success`, `deleteFailed` (warning), `s3ClockSkew`, `s3NoBucket`,
   `badCreds`, `unreachable`.
3. **Clock skew matters**: signature v4 rejects >15 min drift. NTP-sync the
   host like any other S3 client.

### Key layout & lifecycle rules (operator's job)

Archives land under two prefixes:

```
backup-task-<taskId>/<original archive filename>.tar.gz (+ .sha256 sidecar)
backup-manual/<original archive filename>.tar.gz   (+ .sha256 sidecar)
```

**Pruning is yours, not the server's** — the local GFS rotation never deletes
off-site objects. Attach a lifecycle rule so uploads don't accumulate forever:

| Local retention cadence | Recommended S3 lifecycle rule |
|--------------------------|-------------------------------|
| Daily GFS (7 daily / 4 weekly / 12 monthly) | expire `backup-task-*` after 90 days; keep it simple — the local GFS set already caps restore density |
| Weekly-ish cadence | expire after 180 days |
| Archival-only instances | expire after 365 days, or transition to a storage class (e.g. Glacier Instant) after 30 days |

Two mandatory rules regardless of cadence:

- **AbortIncompleteMultipartUpload after 7 days** on the whole bucket (or the
  two prefixes). A crashed run can leave orphaned part uploads that otherwise
  bill forever — the server aborts on failure, but a killed process cannot.
- **Never auto-delete `backup-manual/` by age** if you treat Run-now archives
  as operator-curated — exempt that prefix from any rule (or give it a much
  longer horizon).

### What a failed upload means

Upload happens AFTER the local publish + manifest verify. If the upload fails
(503, bad creds, bucket gone, skew), the run lands as **`upload_failed`** in
the run history: the local archive is kept, the row carries the archive hash
and a 300-char sliced error (never a secret), and the regular backup failure
email fires (with a recovery email when a later run uploads clean). The run
history shows the multipart parts progress while an upload is in flight.

## 21. FTP/FTPS destination for backup tasks

Backup tasks can mirror every archive to an **FTP/FTPS server** after the
local publish succeeds. Zero config = off-site copy disabled; the
local-first behavior is unchanged (identical posture to §20).

### Enable the destination

Two env variables turn the surface on (host + credentials); the per-task
opt-in then lives in the backup UI (create/edit form, FTP toggle next to
the S3 toggle):

| Variable | Meaning |
|----------|---------|
| `FTP_HOST` | FTP server hostname, e.g. `backup.internal`. |
| `FTP_PORT` | optional; defaults `21` (explicit TLS also starts on 21; implicit TLS would need port `990` — no env seam yet). |
| `FTP_USER` | FTP login user. |
| `FTP_PASSWORD` | secret — **never log it, never commit it**. |
| `FTP_SECURE` | `true` upgrades the control+data connections to explicit TLS (AUTH TLS). Default `false` = plain FTP — **every probe and save then carries a keyed insecure-transport warning** (same posture as the S3 plain-`http://` warning). |
| `FTP_PASV_HOST` | optional; the advertised passive-address host when the server's NAT-advertised IP is wrong (e.g. the docker `PASV_ADDRESS`). |
| `FTP_INSECURE` | `true` accepts self-signed / untrusted-server certificates on FTPS. Default `false` = **system CA validation** (R-3); enabling it keeps the keyed warning on every probe. |

With `FTP_HOST` + `FTP_USER` + `FTP_PASSWORD` unset, `ftpEnabled` is
refused on every task write and the probe route is a no-op refusal — the
feature is fully invisible to operators.

### Server setup (vsftpd recipe)

The e2e recipe (test/backup-ftp-e2e.test.mjs, gated by `VSFTPD_TEST_URL`)
provisions a throwaway server with:

```bash
docker run -d --name projects-studio-vsftpd-e2e \
  -p 2121:21 -p 21100-21110:21100-21110 \
  -e FTP_USER=projects-studiotest -e FTP_PASS=projects-studiotest-password \
  -e PASV_ADDRESS=127.0.0.1 -e PASV_MIN_PORT=21100 -e PASV_MAX_PORT=21110 \
  fauria/vsftpd
```

Map it onto the projects-studio env (the 127.0.0.1 values are the recipe's throwaway
pair — use real credentials in production):

```bash
FTP_HOST=127.0.0.1 FTP_PORT=2121 \
FTP_USER=projects-studiotest FTP_PASSWORD=projects-studiotest-password \
PASV ports: open the passive range (21100-21110) on the firewall and set
FTP_PASV_HOST to the address clients should reach.
```

Run the probe from the backup UI before enabling a task (probe route +
probe-at-save hard refusal when the server is unreachable — "task was not
saved" parity with S3); it reports the exact failure class: `success`,
`deleteFailed` (warning), `badCreds`, `unreachable`, plus the TLS classes
(`ftpTlsFailed` on handshake trouble).

### Key layout & verify posture

Archives land under the task prefix (manual Run-now runs stay local-only —
R-2):

```
backup-task-<taskId>/<original archive filename>.tar.gz (+ .sha256 sidecar)
```

**Integrity (R-4 — documented deviation from §20's stream-back):** the
upload verifies by **SIZE** against the published byte count, then stores a
`.sha256` sidecar carrying the run-row hash. There is NO post-upload
read-back; **restore** is the read-back — the 97 client's
`fetchToStaged` single-shot download sha256-verifies every byte before it
reaches the restore staging dir. A digest mismatch refuses the restore —
no unverified bytes are ever imported.

**Probe hard-refuse:** a `DELE` marker failure (`deleteFailed`) is a
refusal-class probe result, NOT an accept-with-warning: unlike the S3
probe's warning posture, an FTP server that cannot delete the probe marker
cannot be trusted for the write+delete lifecycle, so the probe reports the
failure and probe-at-save refuses the save.

### SMB destination

Backup tasks can also mirror every archive to an **SMB/CIFS server** after
the local publish succeeds — same local-first posture as FTP (§21) and S3
(§20). Zero config = off-site copy disabled; the destination is fully
invisible to operators until all four required variables are set.

| Variable | Meaning |
|----------|---------|
| `SMB_HOST` | SMB server hostname, e.g. `nas.internal`. |
| `SMB_PORT` | optional; defaults `445` (set it for a docker-published port or a non-default listener). |
| `SMB_SHARE` | the share name to write under (e.g. `backups`). |
| `SMB_USER` | SMB login user. |
| `SMB_PASSWORD` | secret — **never log it, never commit it**. |

**Guest access:** an SMB server that maps unknown users onto a guest
session (samba `map to guest = Bad User`, Windows guest fallback) accepts
the connection but flags it as a guest session in the protocol
SESSION_SETUP response. The probe surfaces this as an informational
`guest` flag on an otherwise-successful result — the UI shows the flag
and the operator decides whether a guest-writable share meets their
durability bar. It is never treated as an error.

**Share permissions & ACLs (the prune contract — read before first save):**

- **Prune is DELETE, not overwrite.** When rotation rotates an archive
  out, projects-studio also deletes the remote mirror (the `pruned` badge in the run
  history). The share must therefore grant **delete** permission, not
  just write. A share that accepts writes but refuses deletes passes the
  probe's lifecycle test only if the probe marker delete also fails — it
  doesn't: the probe **hard-refuses** (`deleteFailed`) and probe-at-save
  refuses the save. A share that permits the probe but restricts deeper
  paths fails only at the first rotation: the operator signal is the
  `backup_prune_failed:smb` audit line.
- **Ownership/mask settings.** Production shares typically need
  `force user` (or equivalent ACL inheritance) and a permissive
  `create mask`/`directory mask` so the projects-studio user can overwrite and
  delete rotated-out files created by earlier runs. On Windows hosts the
  effective permission is **NTFS ACLs ∩ share permissions** — a
  read-only share fails at the probe (write refused); a share with
  ACL-restricted delete fails only at first prune
  (`backup_prune_failed:smb` audit = the operator signal).
- **ACCESS_DENIED (0xc0000022).** ACL-restricted or
  `hide unreadable`-configured shares make the probe marker `rm` fail
  with ACCESS_DENIED; the probe's hard-refuse catches this pre-save —
  the task is never saved against such a share.
- **Key layout:** mirrors FTP exactly — `backup-task-<taskId>/<archive
  filename>.tar.gz` (+ `.sha256` sidecar). Restore is the read-back: the
  99 client's `fetchSmbToStaged` downloads the whole archive and
  sha256-verifies it **before any staging file exists**; a mismatch
  refuses the restore. **Prune floor-guard:** a run that is the sole
  surviving S3 copy is never pruned remotely — the guard is computed
  per-run inside the rotation pass (audit `backup_prune_skipped:soleCopy`).

## 22. FTPS hardening (passive ranges + certificate trust)

The FTP destination of §21 has two TLS postures; both have operator-side
consequences that don't show up until a probe fails or a firewall drops
data connections.

### Passive-range firewall openings

FTP data connections use the **passive range** the server advertises —
the vsftpd recipe above opens `21100-21110`. On a firewall, that exact
range must be open inbound to the FTP host, and `FTP_PASV_HOST` must be
set to an address the projects-studio server can actually reach (the NAT-advertised
IP is often wrong in docker deployments). Symptoms of a closed/ranged
range: the probe or upload hangs at the first data transfer (list,
STOR, download) while the control connection works — always check the
passive range before suspecting credentials or TLS.

### `FTP_INSECURE` semantics

- Default `false` = **system CA validation** (R-3). The server's
  certificate must chain to a CA the projects-studio host trusts. A self-signed or
  internal-CA certificate fails the handshake with a keyed
  `ftpTlsFailed`-class result.
- `FTP_INSECURE=true` accepts self-signed / untrusted certificates — the
  connection is encrypted but **not authenticated** (MITM-visible). Every
  probe and save then carries the keyed insecure-transport warning, so
  the UI never silently treats it as trusted. Use it for lab/throwaway
  servers only; in production, install a CA-signed certificate (e.g.
  Let's Encrypt) or add the internal CA to the host's trust store.

### Implicit vs explicit TLS

- **Explicit TLS (AUTH TLS)** — `FTP_SECURE=true`, the default port 21
  posture: the connection starts plaintext and upgrades on AUTH TLS.
  Most FTPS servers (vsftpd included) use this. The certificate is
  presented on the handshake; system CA validation applies as above.
- **Implicit TLS** — TLS from the first byte, conventionally port 990.
  There is **no env seam for implicit TLS yet**: if your server only
  speaks implicit TLS, either enable its explicit-TLS listener or wait
  for a future phase. Do not point `FTP_PORT` at 990 with
  `FTP_SECURE=true` — the client will send plaintext AUTH on a TLS-only
  socket and the handshake will fail.
