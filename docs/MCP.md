# Projects Studio — MCP Server
Complete guide to the Projects Studio MCP (Model Context Protocol) server:
installation, connecting an agent (OpenCode, Claude Desktop, Cursor…), and
**the usage manual for each of the 64 commands** (25 read, 39 write), with
parameters and
example calls/responses.

- Transport: streamable HTTP, endpoint `https://<domain>/mcp`
- Zero runtime dependencies (protocol implemented by hand in `mcp.js`)
- One agent = one API key = **one workspace**
- Full audit of every call in the audit log (`mcp.<tool>`)
- Limit: 60 requests/minute per key (HTTP 429 beyond that)
- Limit: 32 active MCP sessions per API key (the 33rd `initialize` gets an
  HTTP 429 JSON-RPC refusal; closing a session frees a slot)
- Limit: 64 active API keys per account (the 65th creation gets a
  `409 tooManyKeys`; revoking a key frees a slot)

---

## Table of contents

1. [Create an API key](#1-create-an-api-key)
2. [Connect the agent](#2-connect-the-agent)
3. [Link a local folder to a project](#3-link-a-local-folder-to-a-project)
4. [Concepts](#4-concepts)
5. [Command manual](#5-command-manual)
   - [Context](#context) — `whoami`, `list_projects`, `get_project`, `list_members`, `list_teams`, `list_labels`, `list_notifications`, `list_activity`, `get_prefs`, `list_invites`
   - [Tasks — reading](#tasks--reading) — `list_tasks`, `get_task`, `search_tasks`, `search_tasks_advanced`, `list_comments`
   - [Time tracking](#time-tracking) — `task_time`, `workspace_time_report`, `log_time`
   - [Tasks — writing](#tasks--writing) — `create_task`, `create_tasks`, `update_task`, `move_task`, `reorder_task`, `handoff_task`, `archive_task`, `restore_task`
   - [Subtasks & dependencies](#subtasks--dependencies) — `add_subtask`, `toggle_subtask`, `rename_subtask`, `remove_subtask`, `set_dependencies`
   - [Comments](#comments) — `add_comment`, `delete_comment`
   - [Prompts](#prompts) — `daily-standup`, `triage-backlog`, `prepare-review`
   - [Projects — writing](#projects--writing) — `create_project`, `update_project`, `add_milestone`, `remove_milestone`, `add_project_member`, `remove_project_member`, `archive_project`, `restore_project`
   - [Teams](#teams) — `create_team`, `update_team`, `delete_team`, `add_team_member`, `remove_team_member`
   - [Members & invitations](#members--invitations) — `invite_member`, `update_member`, `remove_member`
   - [Labels — writing](#labels--writing) — `create_label`, `update_label`
   - [Templates](#templates-1) — `list_templates`, `create_task_from_template`, `create_project_from_template`
   - [Notifications — writing](#notifications--writing) — `mark_notification_read`, `send_notification`
   - [Saved views](#saved-views) — `list_views`, `run_view`
   - [Workspace](#workspace) — `update_workspace`
   - [Backups & governance](#backups--governance) — `get_backup_status`, `list_backup_runs`, `verify_backup_checksum`, `list_group_mappings`, `list_governance_findings`
6. [Errors](#6-errors)
7. [Implementation notes](#7-implementation-notes)

---

## 1. Create an API key

1. Log in to Projects Studio in the browser (login + 2FA).
2. **Settings → API keys** → "New API key".
3. Fill in:
   - **Label** — e.g. "OpenCode — laptop" (shown in the key list);
   - **Workspace** — the key will **only ever** access that one;
   - **Permissions** — `Read-only` (the 25 read tools) or `Read + write` (all 64);
   - **Expiration** — 30, 90 or 365 days (mandatory, no permanent keys).
4. **Copy the key immediately**: it is displayed only once. The server stores
   only its SHA-256 hash; a lost key must be replaced.

The key looks like `psk_live_` followed by 43 random characters.

Revoking a key (the "Revoke" button on its card) cuts access immediately.
An account holds at most **64 active API keys** — creating the 65th answers
`409 tooManyKeys` ("At most 64 active API keys per account"); revoking a key
(or letting one expire) frees a slot.
If a key's permissions are changed in the database, its current MCP sessions
are closed (`401 mcpSessionStale`) — the client redoes the handshake.

## 2. Connect the agent

### OpenCode

In `opencode.json` (global `~/.config/opencode/opencode.json`, or per project):

```json
{
  "mcp": {
    "projects-studio": {
      "type": "remote",
      "url": "https://your-domain.example/mcp",
      "headers": {
        "Authorization": "Bearer psk_live_…"
      }
    }
  }
}
```

### Claude Desktop / Cursor

These clients use the same standard `mcpServers` shape:

```json
{
  "mcpServers": {
    "projects-studio": {
      "url": "https://your-domain.example/mcp",
      "headers": { "Authorization": "Bearer psk_live_…" }
    }
  }
}
```

The protocol is the standard streamable HTTP: `initialize` →
`notifications/initialized` → `tools/list` / `tools/call` with the
`mcp-session-id` header returned by `initialize`. The server→client SSE stream
(GET) is not offered — the server never pushes unsolicited messages.

### DeepSeek harness [DSH]

1. Edit the endpoint default in
   `integrations/deepseek-harness/cordis.patch.yml` (or set
   `PRJSTUDIO_MCP_URL` in the launch environment).
2. Set `PRJSTUDIO_MCP_TOKEN=psk_live_…` in the harness launch environment.
3. Install the bundle:
   `dsh plugin install ./integrations/deepseek-harness`
   (or Plugins → Install in the app, selecting this folder).
4. Verify by asking the agent to call `mcp__projects-studio__whoami`.

Details: [`integrations/deepseek-harness/README.md`](../integrations/deepseek-harness/README.md).

## 3. Link a local folder to a project

The MCP server cannot see your filesystem. The folder → project mapping lives
in the repo, where the agent reads it at each session (equivalent to the git
URL that Kanzo stores in its settings):

```markdown
<!-- AGENTS.md at the repo root -->

## Projects Studio

The `projects-studio` MCP is connected to the "Acme" workspace.
Every task in this repo lives in the `KAN` (Kanban) project.
```

The tools accept **the key prefix** everywhere a project is expected
(`create_task {"project": "KAN"}`), and `whoami` returns the project map —
no internal ids or round-trips needed.

## 4. Concepts

**Task statuses** (board columns):

| id         | Column      |
| ---------- | ----------- |
| `backlog`  | Backlog     |
| `todo`     | To do       |
| `progress` | In progress |
| `review`   | To validate |
| `done`     | Done        |

**Priorities**: `urgent`, `high`, `medium`, `low`.
**Project statuses**: `planning`, `active`, `risk`, `hold`, `complete`.
**Dates**: always `YYYY-MM-DD`. **Estimate**: free-form string, e.g. `2d`, `4h`.

**Visibility**: an agent sees exactly what its owner sees in the browser —
public projects, private projects it is a member of or shared to its teams.
A task in an invisible project answers "not found" (no existence oracle).
A `viewer` cannot write, even with a `write` key.

**References**: the `project` parameters accept the internal id **or** the key
prefix (`KAN`); `assignee` accepts the member id, **the email** or the
**exact name**. Responses are JSON inside `content[0].text`.

**Concurrency**: every write goes through the same immediate transaction as
browser synchronizations (read current row, edit, `revision + 1`) — never a
blind overwrite.

---

## 5. Command manual

For each command: the parameters (★ = required), an example `arguments`
payload as sent in `tools/call`, and the response.

### Context

#### `whoami`

Identifies the key and workspace — **call it first** when resuming a session.
Parameters: none.

```json
{}
```

```json
{
  "workspace": { "id": "ws_default", "name": "Acme", "slug": "acme" },
  "user": { "id": "u1", "name": "Marie", "email": "marie@example.com" },
  "role": "Owner",
  "scope": "write",
  "keyPrefix": "psk_live_9xk2ab",
  "expiresAt": 1798761600000,
  "statuses": ["backlog", "todo", "progress", "review", "done"],
  "projects": [
    { "id": "p1", "key": "KAN", "name": "Kanban" },
    { "id": "p2", "key": "WEB", "name": "Site web" }
  ]
}
```

#### `list_projects`

Lists the projects with task counters. Parameters: none.

```json
{}
```

```json
{
  "workspace": { "id": "ws_default", "name": "Acme", "slug": "acme" },
  "statuses": ["backlog", "todo", "progress", "review", "done"],
  "projects": [{ "id": "p1", "key": "KAN", "name": "Kanban", "description": "The product board", "status": "active", "openTasks": 12, "totalTasks": 40 }]
}
```

#### `get_project`

The detail of a project.

| Param       | Type   | Notes                        |
| ----------- | ------ | ---------------------------- |
| `project` ★ | string | id **or key prefix** (`KAN`) |

```json
{ "project": "KAN" }
```

Response: `id`, `key`, `name`, `description`, `status`, `private`, `lead`,
`leadName`, `members[]` (`{id, name}`), `milestones[]`, `tasksByStatus`
(counters per status, non-archived tasks).

#### `list_members`

The workspace members — the source of `assignee`. Parameters: none.

```json
{ "members": [{ "id": "m1", "name": "Marie", "email": "marie@example.com", "role": "Owner" }] }
```

#### `list_teams`

The workspace teams (definitions + resolved members). Parameters: none.

```json
{
  "teams": [
    {
      "id": "dev",
      "name": "Dev",
      "color": "#5B8DEF",
      "members": [
        { "id": "m1", "name": "Marie" },
        { "id": "m2", "name": "Karim" }
      ]
    }
  ]
}
```

#### `list_labels`

The closed catalogue of workspace labels, with counters of non-archived
tasks. Tasks store only these ids in `labels[]`.

```json
{
  "labels": [
    { "id": "design", "name": "Design", "count": 4 },
    { "id": "bug", "name": "Bug", "count": 9 }
  ],
  "other": 0
}
```

#### `list_activity`

The workspace's recent activity feed, newest to oldest, with resolved names.

| Param   | Type          | Default | Notes             |
| ------- | ------------- | ------- | ----------------- |
| `limit` | integer 1–100 | 30      | Number of entries |

```json
{ "limit": 5 }
```

```json
{
  "total": 5,
  "activity": [
    {
      "verb": "moved",
      "by": "m1",
      "byName": "Marie",
      "task": "t9",
      "taskTitle": "Fix the sorting",
      "project": "p1",
      "projectName": "Kanban",
      "at": 1762400000000,
      "extra": { "kind": "statusMoved", "from": "todo", "to": "progress" }
    }
  ]
}
```

The verbs are the same as the app's Activity page: `created`, `moved`,
`completed`, `renamed`, `assigned`, `commentedOn`, `addedSubtaskTo`,
`completedSubtaskOn`, `reopenedSubtaskOn`, `archived`, `restored`,
`createdProject`, `projectStatusChanged`, `changedPriorityOf`,
`changedDueDateOf`, `changedStartDateOf`, `updatedLabelsOn`, `estimated`,
`updatedDependenciesOf`…

#### `list_notifications`

The workspace inbox (mentions, assignments, moves), newest to oldest, with
resolved names.

| Param        | Type          | Default | Notes                 |
| ------------ | ------------- | ------- | --------------------- |
| `unreadOnly` | boolean       | `false` | Show only unread ones |
| `limit`      | integer 1–100 | 30      |                       |

```json
{ "unreadOnly": true, "limit": 10 }
```

```json
{
  "total": 1,
  "notifications": [
    {
      "id": "n7",
      "to": "m1",
      "toName": "Marie",
      "type": "assigned",
      "by": "m2",
      "byName": "Karim",
      "task": "t42",
      "taskTitle": "Add dark mode",
      "project": "p1",
      "projectName": "Kanban",
      "snippet": "",
      "at": 1762400000000,
      "read": false
    }
  ]
}
```

#### `get_prefs`

The workspace-effective preferences for this API key (code defaults merged
with the workspace doc prefs). Read-only — per-user overrides live
client-side; there is no write-shaped prefs tool. Parameters: none.

```json
{ "prefs": { "theme": "system", "weekStart": 1, "dateFmt": "MMM d" }, "scope": "workspace", "note": "per-user overrides live client-side; these are the workspace-effective values" }
```

#### `list_invites`

Pending join invites for the workspace. Admin/owner only. Parameters: none.

```json
{ "invites": [{ "email": "lea@example.com", "role": "member", "teams": [], "project": null, "createdAt": 1762400000000, "expiresAt": 1763000000000 }] }
```

### Tasks — reading

#### `list_tasks`

| Param      | Type          | Default | Notes                          |
| ---------- | ------------- | ------- | ------------------------------ |
| `project`  | string        | —       | id or key prefix               |
| `status`   | enum          | —       | one of the 5 statuses          |
| `assignee` | string        | —       | member id (see `list_members`) |
| `limit`    | integer 1–200 | 50      | Sorted by most recent update   |

```json
{ "project": "KAN", "status": "todo", "limit": 20 }
```

```json
{
  "total": 2,
  "tasks": [
    {
      "id": "t9",
      "key": "KAN-104",
      "title": "Fix the sorting",
      "status": "todo",
      "project": "p1",
      "projectKey": "KAN",
      "assignee": "m1",
      "assigneeName": "Marie",
      "priority": "high",
      "due": "2026-11-20",
      "labels": ["bug"],
      "subtasksTotal": 3,
      "subtasksDone": 1,
      "updated": 1762400000000
    }
  ]
}
```

#### `get_task`

A task in detail.

| Param  | Type   | Notes   |
| ------ | ------ | ------- |
| `id` ★ | string | task id |

```json
{ "id": "t9" }
```

Response: everything from `list_tasks` plus `description` (simple HTML), `start`,
`estimate`, `dependencies` (ids), `subtasks[]` (`{id, title, done}` — the `id`s
are used by `toggle_subtask`), `projectName`, `commentsCount`.

#### `search_tasks`

Full-text search (titles, descriptions, keys), case- and accent-insensitive.
For expressive queries — filters and full-text composition — see
`search_tasks_advanced`.

| Param     | Type         | Default | Notes                  |
| --------- | ------------ | ------- | ---------------------- |
| `query` ★ | string       | —       | e.g. `sort`, `kan-104` |
| `limit`   | integer 1–50 | 20      |                        |

```json
{ "query": "kan-104" }
```

#### `search_tasks_advanced`

Advanced search: accent-folded full-text match **composed** with filters
(status, assignee, labels, dueFrom/dueTo, project). An empty intersection
returns an empty result — never unfiltered matches. Results are ranked by
text-match rank (not last-updated). A query **or** at least one filter is
required.

| Param               | Type          | Default | Notes                            |
| ------------------- | ------------- | ------- | -------------------------------- |
| `query`             | string        | —       | free text; filters alone allowed |
| `status`            | enum          | —       | one of the 5 statuses            |
| `assignee`          | string        | —       | id, email or exact name          |
| `labels`            | string[] ≤ 10 | —       | ids from the catalogue           |
| `dueFrom` / `dueTo` | string        | —       | `YYYY-MM-DD` (inclusive bounds)  |
| `project`           | string        | —       | id or key prefix                 |
| `limit`             | integer 1–200 | 50      |                                  |

```json
{ "query": "migration", "status": "todo", "labels": ["email"] }
```

```json
{ "query": "migration", "filters": { "status": "todo", "labels": ["email"] }, "total": 1, "tasks": [{ "id": "t42", "key": "KAN-107", … }] }
```

#### `list_comments`

A task's comments, oldest to newest.

| Param    | Type   | Notes   |
| -------- | ------ | ------- |
| `task` ★ | string | task id |

```json
{
  "task": "t9",
  "total": 1,
  "comments": [{ "id": "c1", "by": "m1", "authorName": "Marie", "at": 1762400000000, "text": "Reproduced on staging." }]
}
```

### Time tracking

Three tools over the logged-time model (minutes are always **raw integers**,
0 is never a value). `task_time` and `workspace_time_report` are read tools;
`log_time` is the only write of the three and requires a `write` key **and**
the member role (viewers are refused). Visibility follows the workspace:
reports include only the projects the key's member can see, and entry
DETAILS follow roles — members see their own rows, admins/owners see every
permitted row with resolved names, viewers get totals with **zero** rows.
Totals never depend on entry visibility.

#### `task_time`

One task's logged time: the subtree total (own entries + every subtask, at
any depth), the visible entry rows, and a flat `{id, title, total}` map of
subtasks. All-time — use `workspace_time_report` for date ranges.

| Param  | Type   | Notes                                             |
| ------ | ------ | ------------------------------------------------- |
| `task` ★ | string | task id **or** full task key (e.g. `KAN-104`), exact match |

```json
{ "task": "KAN-104" }
```

```json
{
  "total": 860,
  "entries": [{ "id": "te1", "memberId": "m1", "minutes": 90, "date": "2026-12-02", "note": "", "subtaskId": "s2", "memberName": "Marie" }],
  "subtasks": [{ "id": "s1", "title": "Design", "total": 120 }, { "id": "s2", "title": "Build", "total": 45 }]
}
```

#### `workspace_time_report`

A minutes rollup across projects for a date range — totals and
per-project/per-member buckets only (never entry rows, notes or emails).

| Param     | Type   | Notes                                                                 |
| --------- | ------ | --------------------------------------------------------------------- |
| `project` | string | optional — project id or case-insensitive key; defaults to every project you can see |
| `from`    | string | optional `YYYY-MM-DD`, inclusive; omit or empty for an open bound      |
| `to`      | string | optional `YYYY-MM-DD`, inclusive; omit or empty for an open bound      |

```json
{ "project": "KAN", "from": "2026-12-01", "to": "2026-12-07" }
```

```json
{
  "range": { "from": "2026-12-01", "to": "2026-12-07" },
  "totalMinutes": 945,
  "byProject": [{ "projectId": "p1", "key": "KAN", "name": "Kanban", "minutes": 945 }],
  "byMember": [{ "memberId": "m1", "name": "Marie", "minutes": 600 }, { "memberId": "m2", "name": "Alex", "minutes": 345 }]
}
```

A malformed or inverted range refuses with `timeRangeInvalid — from/to must
each be a real date (YYYY-MM-DD), and "from" must not be after "to"`.

#### `log_time`

Logs **one** entry attributed to the API key's workspace member — there is
no member impersonation, no batch, no edit and no delete through MCP. The
date defaults to **today in the actor's stored timezone**; a past
`YYYY-MM-DD` may be given explicitly (never a future date). Notes accept an
explicit empty string. Each success bumps the document revision once, is
audited (`mcp.log_time`) and appends one activity row; time-only edits
never touch task search.

| Param     | Type    | Notes                                                              |
| --------- | ------- | ------------------------------------------------------------------ |
| `task` ★  | string  | task id **or** full task key (e.g. `KAN-104`), exact match          |
| `subtask` | string  | optional subtask id within that task (exact — no global lookup)     |
| `minutes` ★ | number | whole minutes, 1–1440 (no coercion: `"30"` or `true` is refused)   |
| `date`    | string  | optional `YYYY-MM-DD`, today in the actor's timezone when omitted   |
| `note`    | string  | optional, at most 500 characters                                    |

```json
{ "task": "KAN-104", "subtask": "s2", "minutes": 25, "note": "Trimmed the flaky test" }
```

```json
{
  "entry": { "id": "te9", "memberId": "m1", "minutes": 25, "date": "2026-12-04", "note": "Trimmed the flaky test", "created": 1791460000000, "updated": 1791460000000 },
  "taskTotal": 885,
  "projectId": "p1"
}
```

Refusals carry frozen codes with the existing texts: `timeEntryMinutes`
(1–1440 whole minutes), `timeEntryDate` (a real date, not in the future),
`timeEntryNote` (500 characters), `timeEntryInvalid`, `timeEntryForbidden`
(viewers, no member identity, or a project you cannot edit — the gate is
≥ *Can edit*), `timeEntryProjectArchived` (archived projects are read-only).

### Tasks — writing

All these commands require a `write` key **and** at least a member role.

#### `create_task`

| Param         | Type           | Notes                                                                                                      |
| ------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `project` ★   | string         | id or key prefix                                                                                           |
| `title` ★     | string ≤ 200   |                                                                                                            |
| `description` | string ≤ 20000 | plain text or simple HTML                                                                                  |
| `status`      | enum           | default `todo`                                                                                             |
| `assignee`    | string         | id, **email** or **exact name**                                                                            |
| `priority`    | enum           | `urgent`/`high`/`medium`/`low`                                                                             |
| `due`         | string         | `YYYY-MM-DD`                                                                                               |
| `start`       | string         | `YYYY-MM-DD`                                                                                               |
| `labels`      | string[] ≤ 10  | ids from the catalogue (`list_labels`)                                                                     |
| `subtasks`    | string[] ≤ 20  | titles — created unchecked                                                                                 |
| `position`    | enum           | `top`/`bottom` — default `bottom` (rank within the column)                                                 |
| `recur`       | enum           | `Daily` / `Weekly` / `Every 2 weeks` / `Monthly` — on completion, the due date rolls forward automatically |

```json
{
  "project": "KAN",
  "title": "Add dark mode",
  "status": "backlog",
  "assignee": "marie@example.com",
  "priority": "medium",
  "due": "2026-12-01",
  "labels": ["ui"]
}
```

```json
{
  "created": true,
  "task": {
    "id": "t42",
    "key": "KAN-107",
    "title": "Add dark mode",
    "status": "backlog",
    "assignee": "m1",
    "assigneeName": "Marie",
    "projectKey": "KAN",
    "due": "2026-12-01"
  }
}
```

The task key (`KAN-107`) is sequenced automatically from the project's
existing keys.

#### `update_task`

All parameters are optional except `id`; only the ones provided are changed.
Date fields/`priority`/`assignee` accept `null` to clear.

| Param           | Type           | Notes                                                                    |
| --------------- | -------------- | ------------------------------------------------------------------------ |
| `id` ★          | string         |                                                                          |
| `title`         | string ≤ 200   |                                                                          |
| `description`   | string ≤ 20000 |                                                                          |
| `due` / `start` | string \| null | `YYYY-MM-DD`, or `null` to clear                                         |
| `estimate`      | string \| null | e.g. `2d`, `4h`                                                          |
| `priority`      | enum \| null   |                                                                          |
| `labels`        | string[] ≤ 10  | replaces the list                                                        |
| `recur`         | enum \| null   | `Daily`/`Weekly`/`Every 2 weeks`/`Monthly`, or `null` to stop recurrence |
| `assignee`      | string \| null | id, email, exact name — or `null` to unassign                            |

```json
{ "id": "t42", "priority": "high", "estimate": "3d", "due": null }
```

To change column, use `move_task` (the activity verbs differ:
`moved`/`completed` vs `changedPriorityOf` etc.).

#### `move_task`

Moves a task to a column — any transition is allowed.

| Param      | Type   | Notes                 |
| ---------- | ------ | --------------------- |
| `id` ★     | string |                       |
| `status` ★ | enum   | one of the 5 statuses |

```json
{ "id": "t42", "status": "review" }
```

Moving to `done` produces the `completed` verb with `extra.statusMoved`;
other transitions produce `moved`.

#### `reorder_task`

Changes a task's position **within its column** (project + status unchanged).
Provide exactly one of the four position indicators.

| Param    | Type    | Notes                                         |
| -------- | ------- | --------------------------------------------- |
| `id` ★   | string  | task to move                                  |
| `top`    | boolean | place at the top of the column                |
| `bottom` | boolean | place at the bottom of the column             |
| `before` | string  | id of the task to insert before (same column) |
| `after`  | string  | id of the task to insert after (same column)  |

```json
{ "id": "t42", "top": true }
```

```json
{ "reordered": true, "task": { "id": "t42", "order": 41.5, "columnSize": 7 } }
```

#### `create_tasks`

Creates several tasks **in one transaction** (max 20) — ideal when an agent
splits a ticket into sub-deliverables: a single round-trip, guaranteed
atomicity, task keys sequenced without collision. Each element of `tasks[]`
carries the fields of `create_task` **minus** `project`.

| Param       | Type          | Notes                                                                    |
| ----------- | ------------- | ------------------------------------------------------------------------ |
| `project` ★ | string        | id or key prefix — common to all tasks                                   |
| `tasks` ★   | object[] ≤ 20 | `{title ★, description, status, assignee, priority, due, labels, recur}` |

```json
{
  "project": "KAN",
  "tasks": [
    { "title": "Write the sorting tests", "priority": "high", "assignee": "marie@example.com" },
    { "title": "Update the docs", "status": "backlog" }
  ]
}
```

```json
{ "created": 2, "tasks": [ { "id": "t51", "key": "KAN-108", "title": "Write the sorting tests", … }, { "id": "t52", "key": "KAN-109", … } ] }
```

#### `handoff_task`

An agent's end-of-work gesture, **atomic**: moves the task to `review`,
optionally reassigns it, and posts a summary comment — one transaction, one
coherent activity feed.

| Param      | Type          | Notes                                       |
| ---------- | ------------- | ------------------------------------------- |
| `id` ★     | string        |                                             |
| `summary`  | string ≤ 4000 | summary posted as a comment (you as author) |
| `assignee` | string        | re-assign before moving (id, email, name)   |

```json
{ "id": "t42", "assignee": "karim@example.com", "summary": "Dark mode delivered: tokens + visual tests passing." }
```

```json
{ "handedOff": true, "task": { "id": "t42", "status": "review", "assignee": "m2", … }, "commentId": "c9" }
```

Idempotent: called again with no changes, it does not duplicate the `moved`
entry; the comment is re-posted only if `summary` is provided.

#### `archive_task` / `restore_task`

Archiving makes the task invisible everywhere (it stays in the database, with
`archivedAt`); restoring brings it back.

```json
{ "id": "t42" }
```

### Subtasks & dependencies

#### `add_subtask`

| Param     | Type         | Notes   |
| --------- | ------------ | ------- |
| `task` ★  | string       | task id |
| `title` ★ | string ≤ 200 |         |

```json
{ "task": "t42", "title": "Pick the color tokens" }
```

```json
{ "added": true, "subtask": { "id": "b7c1…", "title": "Pick the color tokens", "done": false } }
```

#### `toggle_subtask`

Checks/unchecks a subtask. The `id` comes from `get_task` (`subtasks[].id`);
failing that, an `index` (0-based) works.

| Param     | Type        | Notes                       |
| --------- | ----------- | --------------------------- |
| `task` ★  | string      |                             |
| `subtask` | string      | subtask id                  |
| `index`   | integer ≥ 0 | used if `subtask` is absent |

```json
{ "task": "t42", "subtask": "b7c1…" }
```

```json
{ "toggled": true, "subtask": { "id": "b7c1…", "title": "Pick the color tokens", "done": true, "total": 4, "doneCount": 2 } }
```

#### `rename_subtask` / `remove_subtask`

Rename or delete a subtask. These two actions do not write an activity entry
(consistent with the web client).

| Param     | Type         | Notes                                                  |
| --------- | ------------ | ------------------------------------------------------ |
| `task` ★  | string       |                                                        |
| `subtask` | string       | id — required for `rename_subtask`                     |
| `index`   | integer ≥ 0  | accepted by `remove_subtask` if the id is not provided |
| `title`   | string ≤ 200 | required for `rename_subtask`                          |

```json
{ "task": "t42", "subtask": "b7c1…", "title": "Pick the tokens (v2)" }
{ "task": "t42", "index": 1 }
```

```json
{ "renamed": true }
{ "removed": true, "subtask": { "id": "b8d2…", "title": "Old subtask" } }
```

#### `set_dependencies`

Replaces **the entire** blocked-by dependency list of a task.

| Param    | Type          | Notes                                           |
| -------- | ------------- | ----------------------------------------------- |
| `task` ★ | string        |                                                 |
| `deps` ★ | string[] ≤ 50 | ids of existing tasks; self-dependency rejected |

```json
{ "task": "t42", "deps": ["t9", "t12"] }
```

### Comments

#### `add_comment`

| Param    | Type          | Notes                                   |
| -------- | ------------- | --------------------------------------- |
| `task` ★ | string        |                                         |
| `text` ★ | string ≤ 4000 | the displayed author is the key's owner |

```json
{ "task": "t42", "text": "Done on the CSS side, visual tests remain." }
```

```json
{ "posted": true, "comment": { "id": "c8", "at": 1762400000000 } }
```

#### `delete_comment`

Deletes a comment — **only yours** (those posted by the API key). Does not
write an activity entry.

| Param       | Type   | Notes                        |
| ----------- | ------ | ---------------------------- |
| `comment` ★ | string | comment id (`list_comments`) |

```json
{ "comment": "c8" }
```

```json
{ "deleted": true }
```

### Prompts

The server also exposes three MCP **prompts** (client slash commands),
available via `prompts/list` and `prompts/get`:

| Prompt           | Arguments              | Usage                                                                                                    |
| ---------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `daily-standup`  | `project` ?            | Prepares the standup: in progress, in review, blocked — from real data.                                  |
| `triage-backlog` | `project` ★, `limit` ? | Analyzes the Backlog, proposes an order for To-do, **waits for confirmation** before moving.             |
| `prepare-review` | `task` ★, `summary` ?  | Prepares the review handoff: proposed summary, then (after agreement) comment + `move_task` to `review`. |

```json
{ "method": "prompts/get", "params": { "name": "triage-backlog", "arguments": { "project": "KAN" } } }
```

The response is a `role: "user"` message ready to inject into the agent's
conversation. The two-step prompts (`triage-backlog`, `prepare-review`)
explicitly ask for human confirmation before any write.

### Projects — writing

#### `create_project`

| Param         | Type          | Notes                                                                            |
| ------------- | ------------- | -------------------------------------------------------------------------------- |
| `name` ★      | string ≤ 60   |                                                                                  |
| `key`         | string        | prefix `A-Z0-9` (2–8 chars); derived from the name if absent, uniqueness checked |
| `description` | string ≤ 2000 |                                                                                  |
| `status`      | enum          | default `active`                                                                 |
| `private`     | boolean       | default `false`; if private, you are the initial member and lead                 |
| `start` / `due` | string \| null | `YYYY-MM-DD`                                                                   |
| `icon`        | string ≤ 30   | a [Lucide](https://lucide.dev) name                                              |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate`                   |
| `lead`        | string        | id, email or exact name — default: you                                           |
| `teams`       | string[] ≤ 25 | team ids (`list_teams`)                                                          |

```json
{ "name": "Kanban", "description": "The product board", "status": "active" }
```

```json
{ "created": true, "project": { "id": "p7", "key": "KANB", "name": "Kanban", "status": "active" } }
```

#### `update_project`

| Param         | Type          | Notes                                        |
| ------------- | ------------- | -------------------------------------------- |
| `project` ★   | string        | id or key prefix                             |
| `name`        | string ≤ 60   | activity verb `renamed`                      |
| `description` | string ≤ 2000 |                                              |
| `status`      | enum          | `planning`/`active`/`risk`/`hold`/`complete` |

```json
{ "project": "KAN", "status": "hold" }
```

#### `add_milestone` / `remove_milestone`

Milestones (`{name, date}`) appear on the project overview and the timeline.
`remove_milestone` targets by **exact name** or `index` (0-based).

| Param                       | Type             | Notes                      |
| --------------------------- | ---------------- | -------------------------- |
| `project` ★                 | string           | id or key prefix           |
| `name` ★ (`add`)            | string ≤ 120     |                            |
| `date` ★ (`add`)            | string           | `YYYY-MM-DD` — target date |
| `name` / `index` (`remove`) | string / integer | one of the two             |

```json
{ "project": "KAN", "name": "Public launch", "date": "2026-12-15" }
```

```json
{ "added": true, "milestone": { "name": "Public launch", "date": "2026-12-15" }, "total": 3 }
```

#### `add_project_member` / `remove_project_member`

Manages access to a project (essential for **private** projects). Reserved for
the **project lead** or a workspace **admin/owner** — same rule as the web
client. `member` accepts id, email or exact name.

```json
{ "project": "KAN", "member": "karim@example.com" }
```

```json
{ "added": true, "member": { "id": "m2", "name": "Karim" } }
```

#### `archive_project` / `restore_project`

```json
{ "project": "KAN" }
```

### Teams

#### `create_team`

Creates a team (definition only — add members with `add_team_member`).

| Param         | Type          | Notes                                                          |
| ------------- | ------------- | -------------------------------------------------------------- |
| `name` ★      | string ≤ 60   | unique in the workspace                                        |
| `description` | string ≤ 2000 |                                                                |
| `icon`        | string ≤ 30   | Lucide name, default `users`                                   |
| `color`       | enum          | `indigo`/`blue`/`violet`/`teal`/`rose`/`amber`/`green`/`slate` |

```json
{ "name": "Dev", "color": "blue" }
```

```json
{ "created": true, "team": { "id": "tm_x1", "name": "Dev", "color": "blue" } }
```

#### `update_team`

Updates a team definition. `team` accepts the id or the exact name.

| Param         | Type                  | Notes                    |
| ------------- | --------------------- | ------------------------ |
| `team` ★      | string ≤ 60           | id or exact name         |
| `name`        | string ≤ 60           |                          |
| `description` | string ≤ 2000 \| null |                          |
| `icon`        | string ≤ 30 \| null   |                          |
| `color`       | enum \| null          |                          |

```json
{ "team": "Dev", "name": "Dev team" }
```

```json
{ "updated": true, "team": { "id": "tm_x1", "name": "Dev team" } }
```

#### `delete_team`

Deletes a team: members keep their accounts and projects, but lose this team
— and the project access it carried.

| Param    | Type   | Notes            |
| -------- | ------ | ---------------- |
| `team` ★ | string | id or exact name |

```json
{ "team": "tm_x1" }
```

```json
{ "deleted": true, "team": { "id": "tm_x1", "name": "Dev" } }
```

#### `add_team_member` / `remove_team_member`

Manages team membership. `member` accepts the id, email or exact name.

```json
{ "team": "Dev", "member": "karim@example.com" }
```

```json
{ "added": true, "team": "tm_x1", "member": "m2" }
```

### Members & invitations

#### `invite_member`

Creates a join invite for an email address — returns the one-time URL, to
deliver yourself (this server never sends email). Admin/owner only. A
`viewer` (guest) invite requires an accessible project with guest invites
enabled.

| Param     | Type          | Notes                                        |
| --------- | ------------- | -------------------------------------------- |
| `email` ★ | string ≤ 200  | must be inside the allowed domains           |
| `role`    | enum          | `admin`/`member`/`viewer` — default `member` |
| `teams`   | string[] ≤ 25 | team ids                                     |
| `project` | string ≤ 64   | required if `role: viewer` (id or key prefix)|

```json
{ "email": "lea@example.com", "role": "member", "teams": ["tm_x1"] }
```

```json
{ "invited": true, "email": "lea@example.com", "role": "member", "teams": ["tm_x1"], "project": null, "expiresAt": 1798761600000, "url": "https://…/join/tok", "joinPath": "/join/tok" }
```

#### `update_member`

Changes a member's role (`owner`/`admin`/`member`/`viewer`) or title.
Owner-tier rules: only an owner manages admins/owners, and the last owner
cannot be demoted or removed.

| Param      | Type                | Notes                       |
| ---------- | ------------------- | --------------------------- |
| `member` ★ | string ≤ 200        | id, email or exact name     |
| `role`     | enum                |                             |
| `title`    | string ≤ 60 \| null |                             |

```json
{ "member": "karim@example.com", "role": "admin" }
```

```json
{ "updated": true, "member": "m2", "role": "admin", "title": null }
```

#### `remove_member`

Removes a member from the workspace: membership, team rows and profile go;
their tasks keep existing unassigned. Owner-tier guards apply identically.

| Param      | Type         | Notes                   |
| ---------- | ------------ | ----------------------- |
| `member` ★ | string ≤ 200 | id, email or exact name |

```json
{ "member": "lea@example.com" }
```

```json
{ "removed": true, "member": "m3", "email": "lea@example.com" }
```

### Labels — writing

`create_label` / `update_label` manage the label catalog — admin/owner only,
no activity entries. `update_label` accepts `newId` to re-point the id: every
task `labels[]` entry is rewritten in the same transaction. The code's frozen
catalog must be materialized first (`create_label` does it on the first
call); `update_label` refuses constant-catalog ids until then.

| Param   | Type         | Notes                                      |
| ------- | ------------ | ------------------------------------------ |
| `id` ★  | string ≤ 40  | unique; `update_label` targets this id     |
| `name`  | string ≤ 100 | default: the id                            |
| `color` | string ≤ 9   | hex (`#C54B78`)                            |
| `newId` | string ≤ 40  | `update_label` only — rewrites the tasks   |

```json
{ "id": "ops", "name": "Operations", "color": "#23918A" }
```

```json
{ "created": true, "label": { "id": "ops", "name": "Operations", "color": "#23918A" } }
```

```json
{ "id": "ops", "newId": "operations" }
```

```json
{ "updated": true, "label": { "id": "operations", "name": "Operations" }, "repointed": 5 }
```

### Templates

#### `list_templates`

Workspace templates (`task` and `project` kinds) with a compact body summary
— subtask counts for `task`, embedded task/subtask counts for `project`.
Parameters: none.

```json
{ "total": 1, "templates": [{ "id": "tpl1", "kind": "task", "name": "Weekly report", "summary": "Weekly report · 3 subtasks" }] }
```

#### `create_task_from_template`

Instantiates a task template into a project — one transaction, one activity
entry, identical to the UI path. Subtask `dueOffsetDays` resolve against
`due` (or today).

| Param        | Type   | Notes                             |
| ------------ | ------ | --------------------------------- |
| `template` ★ | string | template id (`list_templates`)    |
| `project` ★  | string | id or key prefix                  |
| `due`        | string | `YYYY-MM-DD` — anchoring date     |

```json
{ "template": "tpl1", "project": "KAN", "due": "2026-12-08" }
```

```json
{ "created": true, "task": { "id": "t55", "key": "KAN-110", … } }
```

#### `create_project_from_template`

Instantiates a project template: the key prefix derives exactly like
`create_project` (or is given), embedded tasks land with the `<KEY>-201+`
keys, one transaction, one `createdProject` entry.

| Param        | Type          | Notes                        |
| ------------ | ------------- | ---------------------------- |
| `template` ★ | string        | template id                  |
| `name`       | string ≤ 120  | replaces the template name   |
| `key`        | string        | prefix `A-Z0-9` (2–8 chars)  |

```json
{ "template": "tpl2", "name": "Mail migration" }
```

```json
{ "created": true, "project": { "id": "p8", "key": "MIGR", "name": "Mail migration", "status": "planning" } }
```

### Notifications — writing

#### `mark_notification_read`

Marks one of **your own** notifications as read — strictly self-scope; a
notification addressed to another member answers the same "not found" error
(no existence oracle).

| Param  | Type   | Notes                      |
| ------ | ------ | -------------------------- |
| `id` ★ | string | id (`list_notifications`)  |

```json
{ "id": "n7" }
```

```json
{ "updated": true }
```

#### `send_notification`

Sends a note notification to a member — delivered **in-app only** (no email,
push or webhook). The sender is always the API key owner; you cannot notify
yourself. An identical unread notification (recipient, type, task, author) is
refreshed in place rather than duplicated.

| Param       | Type          | Notes                |
| ----------- | ------------- | -------------------- |
| `to` ★      | string        | id, email or name    |
| `type`      | enum          | `note` only (default)|
| `task`      | string        | task id (context)    |
| `project`   | string        | project id (context) |
| `snippet` ★ | string ≤ 500  | the note text        |

```json
{ "to": "m1", "task": "t42", "snippet": "PR ready for review." }
```

```json
{ "sent": true, "refreshed": false, "to": "m1" }
```

### Saved views

#### `list_views`

The API key owner's saved views in this workspace: live sentinel rows (empty
name) and named views, as summaries. A view's blob is per-user private state
— only this key's own rows are reachable. Parameters: none.

```json
{ "total": 2, "views": [{ "key": "tasks", "name": "", "kind": "live", "schemaVersion": 1 }, { "key": "tasks", "name": "Current sprint", "kind": "named", "schemaVersion": 1 }] }
```

#### `run_view`

Returns one saved view of the API key owner, verbatim (whitelisted blob keys
only) plus a describe of the shape. Project references inside `filters[].v`
are re-redacted against readable projects on every call — nothing is executed
server-side. Omit `name` for the live sentinel view; named views exist only
for the `tasks` and `mytasks` tables.

| Param   | Type          | Notes               |
| ------- | ------------- | ------------------- |
| `key` ★ | string ≤ 40   | view table (`tasks`…) |
| `name`  | string ≤ 100  | absent = live view  |

```json
{ "key": "tasks", "name": "Current sprint" }
```

```json
{ "view": { "key": "tasks", "name": "Current sprint", "blob": { "filters": […] }, "schemaVersion": 1 }, "describe": { "blobKeys": […], "filterFields": ["status", "assignee", "priority", "due", "project", "labels", "created", "updated"], "filterOps": ["is", "not"] } }
```

### Workspace

#### `update_workspace`

Updates this workspace's settings: name, URL slug or color (hex). Admin/owner
only. Changing the slug changes every workspace URL — open sessions keep
working through redirects, but anything referencing the old URL breaks.

| Param   | Type        | Notes                    |
| ------- | ----------- | ------------------------ |
| `name`  | string ≤ 60 |                          |
| `slug`  | string ≤ 40 | `a-z0-9-` (2–40 chars)   |
| `color` | string ≤ 7  | hex (`#1D1C1A`)          |

```json
{ "name": "Acme Corp", "color": "#23918A" }
```

```json
{ "updated": true, "workspace": { "id": "ws_default", "name": "Acme Corp", "slug": "acme", "color": "#23918A" } }
```

### Backups & governance

Instance-ops reads — access is governed by the **instance
roles**, not by the key's scope.

#### `get_backup_status` / `list_backup_runs`

The current backup run state (scope, stage, progress; archive filename and
sha256 once done) and the last 50 runs, newest first. `get_backup_status`
requires the `backup_operator` role; `list_backup_runs` accepts
`backup_operator` **or** `restore_operator` — runs the caller cannot see are
dropped, never error'd.

```json
{ "stage": "idle" }
```

```json
{ "runs": [{ "id": "r12", "trigger": "schedule", "status": "done", "sha256": "…", "checksumOk": true }], "count": 1 }
```

#### `verify_backup_checksum`

Re-verifies one run's sha256 against the local archive copy and persists the
checksum state. A mismatch is a **result** (`ok: false`), never an error; a
run with no local copy is `unverifiable`. Roles
`backup_operator`/`restore_operator`.

| Param     | Type        | Notes    |
| --------- | ----------- | -------- |
| `runId` ★ | string ≤ 64 | run id   |

```json
{ "runId": "r12" }
```

```json
{ "runId": "r12", "filename": "projects-2026-12-01.tar", "sha256": "…", "checksumOk": true, "ok": true }
```

#### `list_group_mappings` / `list_governance_findings`

Governance reads: all group-to-workspace mappings of the instance (cap 200)
and the anomalies derived from the same rows (dangling or orphaned mappings,
kind/team inconsistencies). Require the instance admin **and** the
`SUPER_ACCESS` boot flag — deliberately stricter than the matching REST guard
(documented D-128-1 divergence).

```json
{ "mappings": [{ "id": "gm1", "workspaceId": "ws_default", "kind": "member", "role": "member", "liveMembers": 4 }], "count": 1 }
```

```json
{ "findings": [], "count": 0 }
```

---

## 6. Errors

**HTTP errors** (before any protocol work):

| Status | Code                 | Meaning                                                                |
| ------ | -------------------- | ---------------------------------------------------------------------- |
| 401    | `mcpUnauthorized`    | Key missing, unknown, revoked, expired — or a session from another key |
| 401    | `mcpSessionStale`    | The key's permissions changed — redo `initialize`                      |
| 403    | `mcpWorkspaceArchived` | The workspace is archived — member keys are frozen until it is unarchived |
| 429    | `mcpTooManyRequests` | 60 requests/minute exceeded                                            |
| 400    | `mcpInvalidRequest`  | Body not JSON / too large                                              |
| 405    | `methodNotAllowed`   | Method other than POST/DELETE                                          |
| 409    | `tooManyKeys`        | Key creation: 64 active API keys per account exceeded (browser route)  |

**Session-cap refusal** (distinct from the `mcpTooManyRequests` shape): the
33rd `initialize` on one API key (32 active sessions per key) answers
**HTTP 429** with a **JSON-RPC error body** and **no `mcp-session-id`
header**:

```json
{ "jsonrpc": "2.0", "id": 1, "error": { "code": -32000, "message": "Too many MCP sessions for this API key" } }
```

Closing a session (`DELETE /mcp`) frees a slot; the cap is per key, never
global — another key still initializes.

**Business errors**: returned as tool results with `isError: true` and a
readable message — task not found, read-only key ("This API key is
read-only…"), unknown argument, unknown project prefix, unknown member,
project key already taken, self-dependency… Every business error is also
audited (`mcp.<tool>.error`).

## 7. Implementation notes

- **Endpoint**: `POST /mcp` (JSON-RPC 2.0), `DELETE /mcp` (session close),
  mounted before the `/api/` chain in `server.js`.
- **Keys**: `api_keys` table (SHA-256 hash, display prefix, scope,
  mandatory expiration, soft revocation). Browser routes:
  `GET/POST /api/keys`, `DELETE /api/keys/:id` — session + 2FA + same-origin.
  Key creation is capped at **64 active keys per account** (`409
  tooManyKeys`; live = not revoked and not expired — revoking or expiring
  frees a slot).
- **Audit**: every call writes to `audit_log` (`mcp.<tool>`, or
  `mcp.<tool>.error`), visible in the operators' audit log card.
- **D-12**: zero runtime dependencies; the protocol and the tools live in
  `mcp.js`, on Node's built-in modules.
- **Future Postgres**: the workspace document remains an opaque JSON column;
  the migration will only have to swap the `db` handle passed by `server.js`.
