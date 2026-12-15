---
title: MCP — Connect an Agent
section: developer-guide
order: 14
lang: en
slug: mcp-connect-agent
---

<!-- Derived from docs/MCP.md §1–§2; canonical lives there, any divergence is a defect in this page. -->

# MCP — Connect an Agent

Projects Studio ships a built-in MCP (Model Context Protocol) server so an
agent (OpenCode, Claude Desktop, Cursor…) can work on your workspace
programmatically.

- Transport: streamable HTTP, endpoint `https://<domain>/mcp`
- Zero runtime dependencies (protocol implemented by hand in `mcp.js`)
- One agent = one API key = **one workspace**
- Full audit of every call in the audit log (`mcp.<tool>`)
- Limit: 60 requests/minute per key (HTTP 429 beyond that)
- Limit: 32 active MCP sessions per API key (the 33rd `initialize` gets an
  HTTP 429 JSON-RPC refusal; closing a session frees a slot)
- Limit: 64 active API keys per account (the 65th creation gets a
  `409 tooManyKeys`; revoking a key frees a slot)

The full command reference lives in the
[command manual](mcp-command-manual.md); the data model and workspace
visibility rules are described in [MCP — Concepts](mcp-concepts.md).

## Create an API key

![The API keys section in Settings, with three numbered callouts](assets/mcp-connect-agent.png)

1. **API keys** — under **Security** in Settings.
2. **New API key** — label it, pick the workspace, the permissions and an expiry.
3. **An existing key** — only its prefix is stored; the full key is shown once, at creation.

1. Log in to Projects Studio in the browser (login + 2FA).
2. **Settings → API keys** → "New API key".
3. Fill in:
   - **Label** — e.g. "OpenCode — laptop" (shown in the key list);
   - **Workspace** — the key will **only ever** access that one;
   - **Permissions** — `Read-only` (the 22 read tools) or `Read + write`
     (all 61);
   - **Expiration** — 30, 90 or 365 days (mandatory, no permanent keys).
4. **Copy the key immediately**: it is displayed only once. The server
   stores only its SHA-256 hash; a lost key must be replaced.

The key looks like `psk_live_` followed by 43 random characters.

Revoking a key (the "Revoke" button on its card) cuts access immediately.
If a key's permissions are changed in the database, its current MCP
sessions are closed (`401 mcpSessionStale`) — the client redoes the
handshake.

## Connect the agent

### OpenCode

In `opencode.json` (global `~/.config/opencode/opencode.json`, or per
project):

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
`mcp-session-id` header returned by `initialize`. The server→client SSE
stream (GET) is not offered — the server never pushes unsolicited
messages.

### DeepSeek harness [DSH]

1. Edit the endpoint default in
   `integrations/deepseek-harness/cordis.patch.yml` (or set
   `PRJSTUDIO_MCP_URL` in the launch environment).
2. Set `PRJSTUDIO_MCP_TOKEN=psk_live_…` in the harness launch environment.
3. Install the bundle:
   `dsh plugin install ./integrations/deepseek-harness`
   (or Plugins → Install in the app, selecting this folder).
4. Verify by asking the agent to call `mcp__projects-studio__whoami`.

Details: `integrations/deepseek-harness/README.md` in the repository.

## Next steps

Once connected, read [MCP — Concepts](mcp-concepts.md) for the data model
and how to link a local folder to a project, then the
[command manual](mcp-command-manual.md) for the complete tool reference.
