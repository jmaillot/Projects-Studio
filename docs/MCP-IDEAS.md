# Projects Studio — MCP: pending ideas

Features **not implemented**, proposed during the MCP server review
(branch `feat/mcp`). Ranked by effort/value ratio, to revisit later
if the need is confirmed. The server currently exposes 61 commands
(see `MCP.md`); everything below is an addition, not an open workstream.

> Update 2026-12-01 (WIKI-16 review): points 4 and 6 below have been
> **implemented since this doc was written** — see the note in each
> section. They are kept for the historical record of the review.

---

## 1. Server → client SSE stream (`GET /mcp`)

**Protocol — medium effort**

Today `GET /mcp` answers `405`: the server never pushes a message
spontaneously. Opening the SSE stream (provided for by the MCP protocol's
streamable HTTP transport) would enable server → agent notifications:

- "your task was moved", "a comment mentions you";
- `notifications/tools/list_changed` if new tools appear.

Mostly useful if **multiple agents** work the same board in parallel.
For a single-agent, polling usage, `list_notifications` polling
is enough — which is why this item stayed on hold.

## 2. MCP Resources

**Protocol — low to medium effort**

Expose readable resources (`resources/list`, `resources/read`) in addition
to tools, which some clients index differently (passive context):

- `projects-studio://workspace/labels` — the label catalogue;
- `projects-studio://project/{KEY}/summary` — project summary (statuses,
  counters, milestones, members);
- `projects-studio://project/{KEY}/board` — snapshot of the columns.

The summaries would be generated on the fly from the workspace document,
with no new persistence.

## 3. Favorites

**App — trivial effort**

`toggle_fav` on projects and tasks (the `fav` field already exists in the
documents). Limited value agent-side; only worth doing if the agent UI
makes use of it (e.g. sorting `list_projects` responses with `fav`
items first).

## 4. Outbound webhook

**Outside MCP — medium effort — implemented since** (HMAC-signed outbound
webhooks exist server-side with their 8 event types, retry and
deactivation after failures — see `DEPLOY.md §17`): this idea is done,
independently of its writing here.

A signed `POST` (HMAC) to a URL declared per API key on each mutation
(`task.created`, `task.moved`, `comment.added`…). Enables plugging in
**non-agent** systems: CI, Slack, n8n/Zapier automations. Requires:

- a `webhooks` table (url, secret, key, events);
- UI configuration on the API keys card;
- delivery with retry + deactivation after repeated failures.

## 5. Attachments

**App — high effort (binary)**

`attach_file` via MCP implies binary upload (multipart or base64 in
`tools/call`), storage, and size limits. The `attachments` field already
exists on tasks but the web client only makes light use of it. Only
consider it if an agent actually needs to drop an artifact (test report,
screenshot…).

## 6. Fine-grained invitation / role management

**App — medium effort — implemented since**: `invite_member`, `update_member`
(the former "change_role"), `remove_member` and `list_invites` are MCP tools
(still gated admin/owner server-side, with the owner guardrails:
last owner protected). The rest of the analysis below remains the
record of the deliberation.

`invite_member`, `change_role` — today reserved to the admin UI.
Deliberately rejected: giving an agent the power to bring people into
the workspace is a trust problem disproportionate to the gain.
Only open it behind a dedicated scope (`admin`) distinct from `write`.

---

## Recommendation if the workstream resumes

1. **Resources (2)** first — low cost, natural complement to the tools.
2. **Outbound webhook (4)** if usage extends beyond agents.
3. SSE (1) only in case of observed multi-agent usage.

The documented starting point remains `MCP.md` (the manual of the 61
commands) and `mcp.js` (the `TOOLS` registry — each addition follows the
same pattern: declarative entry + hand-rolled argument schema, honoring
the zero-dependency constraint D-12).
