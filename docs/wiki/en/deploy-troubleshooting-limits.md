---
title: Troubleshooting & Operational Limits
section: developer-guide
order: 8
lang: en
slug: deploy-troubleshooting-limits
---

<!-- Derived from docs/DEPLOY.md §11–§12; canonical lives there, any divergence is a defect in this page. -->

# Troubleshooting & Operational Limits

## Symptom table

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

Restore-related symptoms (missing archives, volume layouts) live with the backup
engine: see [Backups & Restore](deploy-backups-restore.md) — including the
archive location and separate-volume setup (DEPLOY §19).

## Fix `unable to open database file`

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

## Operational limits

- **One JSON document per workspace.** Saves carry an integer `revision`; a stale write
  gets `409` instead of overwriting someone else's work, and the client asks you to reload.
  This is not real-time collaboration — changes appear after a save or reload.
- **Single Node process, SQLite WAL.** Fine for a small team. Concurrent writers serialize;
  if you outgrow it, the storage layer is isolated in `server.js` and can move to Postgres
  (see [Postgres Backend](postgres-backend.md)).
- **Sessions** are opaque random tokens stored hashed, sent in an httpOnly `SameSite=Lax`
  cookie. Passwords are scrypt hashes.
- **The entrypoint** starts as root only long enough to make `/data` writable, then drops to
  `PUID:PGID` with `su-exec`. Because the image has no default `USER`, `docker compose exec`
  runs as root; use it for the documented CLI commands, nothing else.
- **`TRUST_PROXY`** defaults to `false` in the code and must be opted into explicitly —
  the bundled compose file also defaults it to `false`, so `TRUST_PROXY=true` is an
  explicit `.env` opt-in behind Traefik: `true` makes the app trust `X-Forwarded-*`.
  Keep the container behind Traefik with `TRUST_PROXY=true`; direct exposure would let
  clients spoof their IP for throttling — with the default off, header rotation cannot.
  `TRUST_PROXY_HOPS` (default `1`) must match the number of proxies appending
  `X-Forwarded-For` in front of the container; the app resolves the client address
  from the right of that chain and falls back to the socket peer when the chain is
  short or invalid. `TRUST_PROXY_IPS` (comma-separated IPs/CIDRs, empty = loopback
  only) additionally gates which socket peers may supply forwarded headers.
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
