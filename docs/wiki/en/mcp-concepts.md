---
title: MCP — Concepts
section: developer-guide
order: 15
lang: en
slug: mcp-concepts
---

<!-- Derived from docs/MCP.md §3–§4; canonical lives there, any divergence is a defect in this page. -->

# MCP — Concepts

How the MCP server models your data, what an agent can see, and how to
link a local folder to a project. For setup, see
[MCP — Connect an Agent](mcp-connect-agent.md); for the full tool
reference, see the [command manual](mcp-command-manual.md).

## Link a local folder to a project

The MCP server cannot see your filesystem. The folder → project mapping
lives in the repo, where the agent reads it at each session (equivalent
to the git URL that Kanzo stores in its settings):

```markdown
<!-- AGENTS.md at the repo root -->

## Projects Studio

The `projects-studio` MCP is connected to the "Acme" workspace.
Every task in this repo lives in the `KAN` (Kanban) project.
```

The tools accept **the key prefix** everywhere a project is expected
(`create_task {"project": "KAN"}`), and `whoami` returns the project
map — no internal ids or round-trips needed.

## Task statuses (board columns)

| id         | Column     |
| ---------- | ---------- |
| `backlog`  | Backlog    |
| `todo`     | To Do      |
| `progress` | In Progress |
| `review`   | Review     |
| `done`     | Done       |

**Priorities**: `urgent`, `high`, `medium`, `low`.
**Project statuses**: `planning`, `active`, `risk`, `hold`, `complete`.
**Dates**: always `YYYY-MM-DD`. **Estimate**: free-form string, e.g.
`2d`, `4h`.

## Visibility

An agent sees exactly what its owner sees in the browser — public
projects, private projects it is a member of or shared to its teams.
A task in an invisible project answers "not found" (no existence
oracle). A `viewer` cannot write, even with a `write` key.

## References

The `project` parameters accept the internal id **or** the key prefix
(`KAN`); `assignee` accepts the member id, **the email** or the **exact
name**. Responses are JSON inside `content[0].text`.

## Concurrency

Every write goes through the same immediate transaction as browser
synchronizations (read current row, edit, `revision + 1`) — never a
blind overwrite.
