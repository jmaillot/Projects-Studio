---
title: Off-Site Backup Destinations (S3/FTP/FTPS/SMB)
section: developer-guide
order: 6
lang: en
slug: deploy-backup-destinations
---

<!-- Derived from docs/DEPLOY.md §20–§22 (S3, FTP/FTPS, SMB destinations, FTPS hardening); canonical lives there, any divergence is a defect in this page. -->

# Off-Site Backup Destinations (S3/FTP/FTPS/SMB)

Backup tasks can mirror every archive to an off-site destination after the local publish
succeeds. Zero config = off-site copy disabled; the local-first behavior is unchanged for
all four destinations. See [Backups & Restore](deploy-backups-restore.md) for the local
engine, the archive directory and the separate-volume setup.

## S3 destination

Backup tasks can mirror every archive to an **S3-compatible object store**
(AWS S3, MinIO, Cloudflare R2, Wasabi, …) after the local publish succeeds.

### Enable the destination

Three env variables turn the surface on (`S3_BUCKET`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_KEY`); the per-task opt-in then lives in the backup UI (create/edit
form, "Upload archives to S3"):

![The backup task form with the S3 toggle, with three numbered callouts](assets/deploy-backup-destinations.png)

1. **The task name** — the label the task carries in the backup list.
2. **Retention** — the four GFS counts (daily, weekly, monthly, yearly); they
   govern the local rotation only, never the off-site copies.
3. **Upload archives to S3** — the per-task opt-in. It only renders when the
   three variables above are set.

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

## FTP/FTPS destination

Backup tasks can mirror every archive to an **FTP/FTPS server** after the
local publish succeeds. Zero config = off-site copy disabled; the
local-first behavior is unchanged (identical posture to S3).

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
| `FTP_INSECURE` | `true` accepts self-signed / untrusted-server certificates on FTPS. Default `false` = **system CA validation**; enabling it keeps the keyed warning on every probe. |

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

Archives land under the task prefix (manual Run-now runs stay local-only):

```
backup-task-<taskId>/<original archive filename>.tar.gz (+ .sha256 sidecar)
```

**Integrity (documented deviation from the S3 stream-back):** the
upload verifies by **SIZE** against the published byte count, then stores a
`.sha256` sidecar carrying the run-row hash. There is NO post-upload
read-back; **restore** is the read-back — the client's
`fetchToStaged` single-shot download sha256-verifies every byte before it
reaches the restore staging dir. A digest mismatch refuses the restore —
no unverified bytes are ever imported.

**Probe hard-refuse:** a `DELE` marker failure (`deleteFailed`) is a
refusal-class probe result, NOT an accept-with-warning: unlike the S3
probe's warning posture, an FTP server that cannot delete the probe marker
cannot be trusted for the write+delete lifecycle, so the probe reports the
failure and probe-at-save refuses the save.

## SMB destination

Backup tasks can also mirror every archive to an **SMB/CIFS server** after
the local publish succeeds — same local-first posture as FTP and S3.
Zero config = off-site copy disabled; the destination is fully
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
  client's `fetchSmbToStaged` downloads the whole archive and
  sha256-verifies it **before any staging file exists**; a mismatch
  refuses the restore. **Prune floor-guard:** a run that is the sole
  surviving S3 copy is never pruned remotely — the guard is computed
  per-run inside the rotation pass (audit `backup_prune_skipped:soleCopy`).

## FTPS hardening (passive ranges + certificate trust)

The FTP destination has two TLS postures; both have operator-side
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

- Default `false` = **system CA validation**. The server's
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
  for a future release. Do not point `FTP_PORT` at 990 with
  `FTP_SECURE=true` — the client will send plaintext AUTH on a TLS-only
  socket and the handshake will fail.
