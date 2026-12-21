---
title: Backups & Restore
section: developer-guide
order: 5
lang: en
slug: deploy-backups-restore
---

<!-- Derived from docs/DEPLOY.md §9 and §19 (backups, restore, archive location/volume); canonical lives there, any divergence is a defect in this page. -->

# Backups & Restore

## Backups

![The Backup console, with three numbered callouts](assets/deploy-backups-restore.png)

1. **Scope** — instance, workspace or project.
2. **Run backup** — start a backup of that scope immediately.
3. **History** — past runs with their status, who started them and when.

A Docker volume is **not** a backup. `docker compose down -v`, a disk failure or a bad
release takes it with it.

The `--backup` command covers the SQLite **database only**. Uploaded file binaries live
under `DATA_DIR/files/` — include that directory in your backup set too (it is inside the
same `/data` volume, so a full-volume copy covers both; the `docker cp`-based script below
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
docker run --rm --user root --entrypoint sh -v "$VOL":/data projects-studio:1.1.1 \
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
(daily/weekly/monthly/yearly), an optional off-site S3 destination (every upload is verified by
streaming the object back and comparing digests before it is trusted), a run history with
size/checksum/location per run, notification emails to backup operators when a run fails,
and a disaster-recovery restore that replaces the instance's data tables from a chosen
archive after taking a pre-restore snapshot — every session is revoked by that restore,
so all users (including the operator who triggered it) sign in again. The in-app engine is
the **only** one that supports the Postgres backend. See
[Off-Site Backup Destinations](deploy-backup-destinations.md) for the archive placement,
a separate volume, and the S3/FTP/FTPS/SMB destinations.

Instance-scope archives carry the database as a consistent `snapshot.db` plus NDJSON table
dumps, and never include the live SQLite engine files (`projects.db` and its
`-wal`/`-shm`/`-journal` sidecars): copying live engine files from the server process
would release its POSIX file locks, letting another process truncate the shared-memory
index or unlink the WAL under the running server. Legacy archives that still contain those
entries restore unchanged — the restore gate skips them.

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

Archives are scope-tiered: a workspace- or project-scope archive carries just the four
data-classified tables (`workspaces`, `memberships`, `team_members` and `invites`) —
**dumped in full**: every workspace's rows of those four tables ride a scoped archive
(cross-workspace included); it is the restore that splices only the archived scope's
fragment into the target. The operational and credential family (`users` with its password hashes, `totp_factors`,
`recovery_codes`, `login_challenges`, `api_keys`, `webhook_hooks` with their plaintext
secrets, `sessions`, `instance_roles` and the remaining operational tables) is dumped only in
instance-scope archives, whose download is Super Admin only — which is why a scoped archive
minted by the current release carries no credential or session **table** (its data tables are
still dumped instance-wide — see above) and its restore imports or overwrites data content
only. One thing worth knowing: scoped archives published **before** this change still contain
those tables. They are immutable by design — their sha256 is recorded on the run row and in
the `.sha256` sidecar — so treat **every** scoped archive from an earlier release as
**credential-bearing** — the run history does not distinguish tiers — and treat the sharing
or mirroring of any of them as a disclosure decision to make deliberately. Manifest blob-shape
is validated when an overwrite consumes the archive, not at upload: a shape-hostile manifest (a
blob id or path that is not a flat `files/<uid>` / `logos/<uid>` entry) uploads and previews
normally, and the overwrite is then refused with `restoreBlobEntryRejected` or
`restoreBlobFlagMismatch` before any file is copied — instance disaster-recovery archives are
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

## Backup task archives: location & separate volume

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
