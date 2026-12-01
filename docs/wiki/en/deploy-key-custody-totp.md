---
title: Key Custody & TOTP Rotation
section: developer-guide
order: 9
lang: en
slug: deploy-key-custody-totp
---

<!-- Derived from docs/DEPLOY.md §13 (byte-exact runbook copy); canonical lives there, drift checked at phase 137. -->

# Key Custody & TOTP Rotation

Two-factor secrets are encrypted at rest with a key only you hold: `MASTER_KEY`
(set in `/opt/projects/.env`). There is no backdoor — losing the key loses every
2FA secret, and each user must re-enroll. This section covers the whole key
lifecycle: generating, injecting, rotating, verifying and retiring keys.

![The Two-step sign-in section in Settings, with two numbered callouts](assets/deploy-key-custody-totp.png)

1. **Two-step sign-in** — under **Security** in Settings.
2. **Add a second step** — the enrolment a member re-runs after a key rotation.

## Key generation & injection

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

## One-click unsubscribe (RFC 8058)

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
footer settings link instead. (The Phase 42 unsubscribe endpoint will answer
one-click POSTs without redirecting, per RFC 8058 §3.1.)

The instance now serves `GET`/`POST /unsubscribe/:token`: mail clients'
one-click POSTs are honored server-side whenever the List-Unsubscribe-Post
header is present on digest mail (that is, whenever `MASTER_KEY` is set —
without it, no headers are emitted and the route answers every token with a
generic neutral page). Rotating `MASTER_KEY` invalidates old tokens — stale
links get the same neutral page, never an error. The route consumes the same
IP throttle budget as `/api/auth/*` (10 attempts / 15 minutes).

## Discover a key's id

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

## Running a rotation

Rotation replaces `MASTER_KEY` with a new key and moves the old key to
`MASTER_KEY_PREVIOUS` for one boot. No flag, no endpoint — the server detects
the two-key configuration at boot and re-wraps everything by itself:

**Before you rotate — two checks.** If either fails, stop: the rotation will
silently do nothing (the re-wrap pass never runs) and every 2FA user will be
locked out of login (503 `masterKeyMissing`) — the failure mode this check
exists to prevent. The envelope rows are untouched in that case; recovering is
easy (see the recovery note below), but preventing it is easier.

1. **Image currency.** Verify the deployed image actually contains the Phase 26
   re-wrap pass — an image built from older code has no re-wrap pass at all,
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

## If the rotation boot logged an unrecognized-version line but no re-wrap line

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

## Compose users: no extra step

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

## Verifying zero stale envelopes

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

## Backup-before-rotation / rollback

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

## Completing rotation

Once a rotation boot is verified — the query above returns `0` — retire the old
key: remove `MASTER_KEY_PREVIOUS` from `.env` and reboot. The keyring converges
to one key. Setting `MASTER_KEY_PREVIOUS` again later simply starts another
rotation.

**Rotate one generation at a time.** There are exactly two key slots (current +
previous); no key chains exist and none are planned. If two rotations stack up
back-to-back, run the first to completion (verify `0`, remove
`MASTER_KEY_PREVIOUS`, reboot) before starting the next.

## If a key is compromised — rotation alone is not sufficient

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

