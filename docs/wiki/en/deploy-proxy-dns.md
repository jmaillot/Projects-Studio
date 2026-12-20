---
title: Reverse Proxy, DNS & Domains
section: developer-guide
order: 2
lang: en
slug: deploy-proxy-dns
---

<!-- Derived from docs/DEPLOY.md §1–§5 and the Appendix: minimal Traefik; canonical lives there, any divergence is a defect in this page. -->

# Reverse Proxy, DNS & Domains

This page covers getting the code onto the server and putting it behind a reverse proxy
(Traefik, Caddy or Nginx): DNS, Docker, firewall, deploy keys, and the environment
variables that gate access. The SSO / OIDC configuration inside DEPLOY.md §5 has its own
page: [SSO / OIDC (Three-Mode Operator Guide)](deploy-sso-oidc.md).

## Point DNS at the server

At your DNS provider:

```
Type  A     Name  projects    Value  <SERVER_IP>
Type  AAAA  Name  projects    Value  <SERVER_IPv6>   # only if you have IPv6
```

Verify before starting the container — Let's Encrypt validates over HTTP/TLS:

```sh
dig +short projects.example.com
```

## Install Docker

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

## Reverse proxy: Traefik, Caddy or Nginx

The bundled `docker-compose.yml` targets Traefik: the container joins the external
`traefik` network, publishes no host port, and carries Traefik labels. That is one
working setup, not a requirement — the app is a plain HTTP server on port 8080, and any
proxy that terminates TLS and forwards to it works, provided it:

- reaches port 8080 inside the container (or a published loopback port);
- sends `X-Forwarded-Proto` and `X-Forwarded-Host`, **appends** its peer address to
  `X-Forwarded-For` (Nginx does it with `$proxy_add_x_forwarded_for`; Traefik and Caddy
  append by default — never pass client-supplied values through), and you set
  `TRUST_PROXY=true` and `TRUST_PROXY_HOPS` in `.env`. Without them the session cookie
  loses `Secure` and the login throttle keys on the proxy's address. With them, the app
  takes the client address `TRUST_PROXY_HOPS` hops (default `1` — the number of
  appending proxies in front) from the right of `X-Forwarded-For`, validated as an IP
  literal with a socket-peer fallback — so the client-supplied left-most entries cannot
  spoof the throttles **provided `TRUST_PROXY_HOPS` never exceeds the number of proxies
  that actually append**: over-counting lets a client pad its own `X-Forwarded-For` so
  the selector lands on a client-supplied entry, while under-counting is safe (it falls
  back to the nearer proxy's address, a shared budget). Forwarded headers are also
  gated on the socket peer via `TRUST_PROXY_IPS` (comma-separated IPs/CIDRs; empty =
  loopback only) — on the shared Docker `traefik` network list the Traefik container
  IP/subnet, or co-attached workloads could spoof `X-Forwarded-*`. The proxy must
  overwrite `X-Forwarded-Host` and `X-Forwarded-Proto` (not append them) — the app
  reads their first value;
- does not buffer `GET /mcp` when the client asks for `text/event-stream` — that stream
  stays open to push MCP notifications, and a buffering proxy stalls it.

| Proxy | What to change | Documentation |
| ----- | -------------- | ------------- |
| **Traefik** | nothing — use the bundled labels and network (appends `X-Forwarded-For` by default) | <https://doc.traefik.io/traefik/> |
| **Caddy** | drop the `labels:` and `networks:` blocks, publish `127.0.0.1:8080:8080`, add `flush_interval -1` (appends `X-Forwarded-For` by default) | <https://caddyserver.com/docs/caddyfile/directives/reverse_proxy> |
| **Nginx** | same, plus `proxy_set_header` for all three forwarded headers (`X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`) and `proxy_buffering off` | <https://nginx.org/en/docs/http/ngx_http_proxy_module.html> |

For Caddy or Nginx, replace the service's networking in `docker-compose.yml` with a
loopback publish:

```yaml
services:
  projects:
    ports:
      - '127.0.0.1:8080:8080'
```

Then point the proxy at `127.0.0.1:8080`. A minimal Caddyfile:

```
projects.example.com {
  reverse_proxy 127.0.0.1:8080 {
    flush_interval -1
  }
}
```

And the Nginx location, which needs all four directives:

```nginx
location / {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-Host  $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_buffering off;
}
```

### If you keep Traefik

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

## Firewall

```sh
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Do **not** open 8080. The bundled compose publishes no host port; only the proxy
reaches the container.

## Get the code onto the server

The repository is public, so a plain clone needs no credentials — use the clone URL
your host shows on the repository page:

```sh
mkdir -p /opt/projects
git clone https://YOUR_GIT_HOST/YOUR_ORG/YOUR_REPO.git /opt/projects
cd /opt/projects
```

Replace `YOUR_GIT_HOST/YOUR_ORG/YOUR_REPO` with your fork.

If you work from a **private** fork, use a read-only deploy key instead of your own
account credentials.

**On your laptop:**

```sh
ssh-keygen -t ed25519 -f ~/.ssh/projects_deploy -N '' -C 'projects server deploy'
gh repo deploy-key add ~/.ssh/projects_deploy.pub \
  --repo YOUR_ORG/YOUR_REPO --title 'projects server' --allow-write=false
scp ~/.ssh/projects_deploy root@SERVER_IP:/root/.ssh/projects_deploy
```

Without the GitHub CLI, add the public key under
**Repository → Settings → Deploy keys → Add deploy key** (leave "Allow write access" off).

**On the server:** run `chmod 600 /root/.ssh/projects_deploy`, then create the SSH alias
`projects-github` in `/root/.ssh/config` exactly as documented in the canonical guide
(§4 — a `Host projects-github` block: GitHub's SSH hostname, `User git`,
`IdentityFile /root/.ssh/projects_deploy`, `IdentitiesOnly yes`). Then:

```sh
ssh -T projects-github     # expect "successfully authenticated" (no shell)

git clone projects-github:YOUR_ORG/YOUR_REPO.git /opt/projects
cd /opt/projects
```

The alias keeps the deploy key scoped to this repository and leaves your other GitHub SSH
keys alone.

## Configure

```sh
cd /opt/projects
cp .env.example .env
chmod 600 .env
nano .env
```

The minimum variable set lives on the [Quick Start](deploy-quickstart.md) page. The
variables below have operator-facing semantics worth reading in full.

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

`ALLOW_SIGNUP_DOMAINS` and `ALLOW_INVITE_DOMAINS` are the two admission doors. Each takes
a comma-separated list of email domains and is tri-state: **unset** = door off (signup
behaves as before, fail-open; `ALLOW_INVITE_DOMAINS` unset **inherits**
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
request headers. The bundled docker-compose file now defaults `TRUST_PROXY` to false,
so `TRUST_PROXY=true` is an explicit `.env` opt-in needed by the Traefik deployment.

`TRUST_PROXY_IPS` is the socket-peer allowlist for forwarded-header trust:
comma-separated IP literals or CIDRs (IPv4/IPv6); unset or empty trusts only
loopback (`127.0.0.0/8`, `::1/128`), and any invalid entry refuses to boot. Even
with `TRUST_PROXY=true`, a request whose peer is not on this list has all
`X-Forwarded-*` headers ignored. Behind the bundled Docker `traefik` network the
peer is the Traefik container address (not loopback), so set the Traefik
container IP or network CIDR in `TRUST_PROXY_IPS` (e.g. `172.18.0.2` or
`172.18.0.0/16`); this prevents any other co-attached container on that shared
external network from spoofing forwarded identity. Prefer a private network
shared only by the app and Traefik where possible.

`TRUST_PROXY_HOPS` (default `1`) names the number of trusted proxies that append
`X-Forwarded-For` in front of the container. It accepts an integer from 1 to 10; any
other value refuses to boot. With `TRUST_PROXY=true` the app resolves the client
address from the `X-Forwarded-For` entry that many hops from the right — validated
with `net.isIP`, falling back to the socket peer when the chain is shorter or the
selected entry is not an IP literal — so the left-most entries, which are
client-supplied, cannot spoof the throttles **only as long as `TRUST_PROXY_HOPS` does
not exceed the number of proxies that actually append**. Over-counting lets a client
pad its own `X-Forwarded-For` so the selector reaches a client-supplied entry and the
per-IP throttles can be evaded; under-counting is safe (it resolves to the nearer
proxy's address, a shared budget). Raise the hop count only when that many proxies
append (e.g. a CDN in front of Traefik → 2). The proxy must overwrite
`X-Forwarded-Host` and `X-Forwarded-Proto` (not append them) — the app reads their
first value.

`MAX_BODY_BYTES=8388608` (8 MiB, the default) caps the size of a JSON request body — one whole
workspace document is saved at a time. Raise it only if a workspace legitimately grows past
that; a lower value is a cheap guard against oversized writes.

`MAX_UPLOAD_MB=25` caps each uploaded file in **megabytes** — it applies to the raw-body
`POST /w/:slug/files` uploads only and is **independent of `MAX_BODY_BYTES`** (which sizes
JSON writes, not uploads). Raise it if users legitimately attach larger files; a lower
value is a cheap guard against oversized binaries. Uploaded file contents live under
`DATA_DIR/files/` (see [Backups & Restore](deploy-backups-restore.md)).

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
the first start has no effect; use `--set-password` instead (see
[First Run & Accounts](deploy-first-run-accounts.md)).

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
