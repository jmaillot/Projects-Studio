---
title: First Run & Accounts
section: developer-guide
order: 4
lang: en
slug: deploy-first-run-accounts
---

<!-- Derived from docs/DEPLOY.md §7 and §8 (first-run checks, accounts/workspaces, SMTP); canonical lives there, any divergence is a defect in this page. -->

# First Run & Accounts

## First-run checks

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

## Create accounts and workspaces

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

`viewer` is the role id the API and database use; the interface labels it
**Guest**.

Switching workspaces is part of the workspace menu in the sidebar, or with the command palette
(`Ctrl/Cmd+K`, then **Workspaces**).

Signing in with no workspace yet — a fresh account, or an invite to a workspace you have not
accepted — shows either the create-workspace wizard or a page telling you to ask for an
invitation, depending on the policy above.

### Members, roles and leaving

**Members** lists everyone in the workspace with the role kept in the membership table, not in
the workspace document. Owners can promote anyone to owner or admin; admins can change members
and guests but cannot touch another admin or an owner. Nobody can change their own role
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

### Invite links and email

Admins and owners can invite people from **Members → Invite**. Set `SMTP_HOST` to have the
server email each address-bound invite automatically; without it, the server still creates
the links and you copy them yourself.

![The invite dialog, with three numbered callouts](assets/deploy-first-run-accounts.png)

1. **Email addresses** — one address per person, comma-separated.
2. **The role** — the role the person lands with; it can be changed afterwards
   from the Members page.
3. **Copy invite link** — creates the reusable link with the chosen role, for
   you to copy and pass on yourself.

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
  value disables the mailer at boot (the config error is
  `MAIL_REPLY_TO must be a valid email address`), the invitation email is not sent, and
  notification/alert email kinds are silently skipped rather than thrown, because every
  enqueue path is gated on `MAILER.enabled`. A **configured** address emits `Reply-To` on
  every outgoing email, and **unset** (the default) sends no Reply-To header at all. Set it
  when replies should reach a human inbox instead of the sending address.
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
