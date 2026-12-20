---
title: Self-Hosting Quick Start
section: developer-guide
order: 1
lang: en
slug: deploy-quickstart
---

<!-- Derived from docs/DEPLOY.md §0 and §6; canonical lives there, any divergence is a defect in this page. -->

# Self-Hosting Quick Start

This page takes a fresh Ubuntu/Debian server to a working HTTPS instance behind Traefik.
For local development instead, see the [Development & Contributing](development.md) page.
The app runs as **one container**: a Node 24 process serves the built SPA and a JSON API,
and stores everything in SQLite on a Docker volume. There is no external database and no
runtime npm dependency.

```
browser ──HTTPS──> Traefik ──> projects-studio container :8080
                                   ├── dist/          static SPA
                                   └── /api/*         Node + node:sqlite
                                                    └── /data/projects.db
```

> This page is a derived copy of the canonical deployment guide (`docs/DEPLOY.md`).
> Related pages: [Reverse Proxy, DNS & Domains](deploy-proxy-dns.md),
> [SSO / OIDC](deploy-sso-oidc.md), [First Run & Accounts](deploy-first-run-accounts.md),
> [Backups & Restore](deploy-backups-restore.md),
> [Off-Site Backup Destinations](deploy-backup-destinations.md).

## What you need

- A VPS with Docker Engine 24+ and Compose v2 (about 1 GB RAM is enough).
- A DNS record for the hostname pointing at the server.
- Ports **80** and **443** reachable from the internet.
- Traefik with:
  - an external Docker network named `traefik`,
  - entrypoints `web` and `websecure`,
  - a certificate resolver named `letsencrypt`.

If your Traefik uses different names, adjust the labels in `docker-compose.yml`. If you do
not have Traefik yet, see the [Reverse Proxy, DNS & Domains](deploy-proxy-dns.md) page
(minimal Traefik appendix).

## Get the code and configure

Full deploy-key and clone walkthrough: [Reverse Proxy, DNS & Domains](deploy-proxy-dns.md).
In short, clone the repository to `/opt/projects`, then:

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
WORKSPACE_NAME=Projects Studio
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
# Behind Traefik this must be true, or the app never sees X-Forwarded-Proto:
# cookies lose Secure and every request looks like it came from the proxy.
# The bundled docker-compose defaults TRUST_PROXY to false, so true here is
# an explicit .env opt-in behind Traefik.
TRUST_PROXY=true
# Number of proxies appending X-Forwarded-For in front of the app (default 1;
# integer 1-10). See Reverse Proxy, DNS & Domains.
TRUST_PROXY_HOPS=1
# Socket peers allowed to supply X-Forwarded-* (comma-separated IPs/CIDRs;
# empty = loopback only — list the Traefik container IP/subnet behind Docker).
TRUST_PROXY_IPS=
MAX_BODY_BYTES=8388608
MAX_UPLOAD_MB=25
# 2FA and MCP API keys stay unavailable until this is set. Generate with
# openssl rand -base64 32, and keep a copy: losing it makes enrolled 2FA
# secrets undecryptable. See Key Custody & TOTP Rotation.
MASTER_KEY=
```

`PUID`/`PGID` are the user and group the app runs as — find yours with `id -u` and
`id -g`. Each variable's semantics (workspace creation gate, super-access, admission
doors, `TRUST_PROXY`, body/upload caps, `APP_URL` rules, seeding) are documented on the
[Reverse Proxy, DNS & Domains](deploy-proxy-dns.md) page.

## Start it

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

## Next steps

1. [First Run & Accounts](deploy-first-run-accounts.md) — post-boot checks, creating
   accounts and workspaces, SMTP.
2. [Backups & Restore](deploy-backups-restore.md) — set up backups **before** you go
   live; a Docker volume is not a backup.
3. [SSO / OIDC](deploy-sso-oidc.md) — optional single sign-on (Microsoft Entra or any standard OIDC provider).
