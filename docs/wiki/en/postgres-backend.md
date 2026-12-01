---
title: Postgres Backend
section: developer-guide
order: 10
lang: en
slug: postgres-backend
---

<!-- Derived from docs/DEPLOY.md §14 + docs/POSTGRES.md (single merged page — no duplicate postgres page exists); canonicals live there, drift checked at phase 137. -->

# Postgres Backend

By default the app stores everything in SQLite on the `/data` volume. As of Phase 45 the
server can also run on **Postgres**: when the `DB_URL` environment variable holds a
`postgres://` URL, the process connects through the `pg` driver at boot; when `DB_URL` is
unset or empty, behavior is byte-identical to before — pure `node:sqlite`, zero runtime
dependencies. `docker-compose.yml` already forwards `DB_URL` from `.env`, so switching is
a `.env` edit plus a recreate, nothing else.

Choose Postgres when a managed instance, a database you can snapshot independently of the
container, or stronger concurrency is worth one npm dependency (`pg`, loaded only when
`DB_URL` is set). Stay on SQLite otherwise — it remains the default and the
zero-dependency path.

## Fail-closed boot

Boot is **fail-closed**: if `DB_URL` is set but Postgres is unreachable (bad credentials,
host down), the server refuses to start with a clear error. It never silently falls back
to SQLite, and never prints the connection string in the error output.

## Automatic schema initialization and migrations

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

## Quick start with Docker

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

## The connection string is a secret

`DB_URL` embeds the database password. Treat it like `MASTER_KEY`:

- keep it in `/opt/projects/.env` only (mode `600`, never committed);
- never put it on a command line (arguments are visible via `ps`) and never echo it;
- the server and the copy script never log it — if you ever see a DSN in output, that is
  a bug worth reporting.

## How much TLS does Postgres need?

| Where Postgres runs                                              | `sslmode` in `DB_URL`           | Why                                                                     |
| ---------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| Same private network / Docker network / VPC                      | `disable`                       | Traffic never leaves the trusted network; TLS adds nothing              |
| Distant host with self-signed or provider TLS                    | `require`                       | Encrypts the link; server certificate is accepted without verification  |
| Managed endpoint over the public internet (RDS, Neon, Supabase…) | `verify-full` (+ `sslrootcert`) | Encrypts **and** authenticates the server — blocks man-in-the-middle    |

`sslmode` is a parameter of `DB_URL` itself
(`postgres://user:pass@host:5432/db?sslmode=require`) — it is environment configuration,
never a code change.

**Running Postgres in Docker — per mode:**

```sh
# Mode 1 — private network, no TLS (sslmode=disable)
#   Postgres listens without TLS; both containers share a Docker network.
docker network create projects-net
docker run -d --name projects-pg --network projects-net \
  -e POSTGRES_PASSWORD=secret \
  -e POSTGRES_DB=projects \
  -v projects-pgdata:/var/lib/postgresql/data \
  postgres:17-alpine
#   App side: DB_URL=postgres://postgres:secret@projects-pg:5432/projects?sslmode=disable

# Mode 2 — TLS enabled, certificate not verified (sslmode=require)
#   Generate a self-signed cert and start Postgres with TLS on:
openssl req -new -x509 -days 365 -nodes -subj "/CN=projects-pg" \
  -keyout server.key -out server.crt
chmod 600 server.key && chown 999:999 server.key server.crt
docker run -d --name projects-pg \
  -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=projects \
  -v projects-pgdata:/var/lib/postgresql/data \
  -v "$PWD/server.crt:/var/lib/postgresql/server.crt:ro" \
  -v "$PWD/server.key:/var/lib/postgresql/server.key:ro" \
  postgres:17-alpine \
  -c ssl=on
#   App side: DB_URL=postgres://postgres:secret@projects-pg:5432/projects?sslmode=require

# Mode 3 — public internet / managed endpoint (sslmode=verify-full)
#   Download the provider CA certificate and mount it into the APP container:
DB_URL='postgres://user:pass@db.example.com:5432/projects?sslmode=verify-full&sslrootcert=/certs/ca.crt'
docker run -d --name projects-app \
  -v /path/to/ca.crt:/certs/ca.crt:ro \
  --env-file /opt/projects/.env \
  -p 8080:8080 projects-studio
```

Never weaken TLS verification in code; the adapter ships no insecure default.

With docker-compose, only `.env` changes: add `DB_URL=...` to `/opt/projects/.env`
(already forwarded by `docker-compose.yml`) and `docker compose up -d`. To roll back to
SQLite, remove `DB_URL` and recreate — the old `projects.db` file is never touched by
pg mode.

## Moving an existing install to Postgres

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

## Backups under Postgres

The `server.js --backup` command (SQLite `vacuum into`) and the automatic pre-migration
backups are **SQLite-only** — they do not run under Postgres. Backups become an operator
task on the database side:

```sh
pg_dump --format=custom --file=/var/backups/projects/pg-$(date +%F-%H%M).dump "$DB_URL"
```

Schedule `pg_dump` the way the [backup engine](deploy-backups-restore.md) schedules
`--backup` (same retention and off-server copy advice applies; the dump contains password
hashes and session tokens — encrypt or restrict access). Restores use `pg_restore`
against an empty target. Uploaded files still live under `DATA_DIR/files/` regardless of
backend — keep backing that directory up.
