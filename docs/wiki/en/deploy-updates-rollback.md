---
title: Updates & Rollback
section: developer-guide
order: 7
lang: en
slug: deploy-updates-rollback
---

<!-- Derived from docs/DEPLOY.md §10; canonical lives there, any divergence is a defect in this page. -->

# Updates & Rollback

Updating a running instance is pull, rebuild, verify — with a backup taken first:

```sh
cd /opt/projects
./backup.sh
git pull
docker compose up -d --build
docker compose ps
curl -fsS https://projects.example.com/api/health
```

The health endpoint answers when the container is up; check the boot log for the
full startup picture (`docker compose logs --tail=40 projects`).

## Rollback to a previous commit

```sh
git log --oneline -5
git checkout <previous-sha>
docker compose up -d --build
```

That leaves a detached HEAD; return with `git switch main` once you are done.

Database migrations are additive, so the volume survives rebuilds — but take the
backup first. See [Backups & Restore](deploy-backups-restore.md) for the archive
directory and the restore runbook, and [Updates known limits](deploy-troubleshooting-limits.md)
in the troubleshooting page for the historical release notes.
