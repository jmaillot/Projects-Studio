---
title: Members & Roles
section: user-guide
order: 5
lang: en
slug: members-roles
---

# Members & Roles

People join a workspace by invitation, and what they can do is defined by
their role. Both live under **Settings → Members**.

## Inviting people

Two ways to invite, both from the Members page:

- **Email invitations** — enter addresses; Projects Studio emails each person an invite.
- **Invite links** — create a shareable link (including **anyone with the
  link** invites); anyone opening it sees a Join screen for your workspace
  and creates their account there.

Pending invites are listed with their expiry; you can **Resend invite**,
copy the link again, or remove the invite.

![The Members page, with three numbered callouts](assets/members-roles.png)

1. **A member row** — one row per person; your own row is marked **(you)**.
2. **Tabs** — Members, Teams and Roles & permissions split the page into three registers.
3. **The role filter** — narrow the list to a single role.

## Roles

Each member carries one of four roles:

| Role | What it means |
|------|---------------|
| **Owner** | Full control, including deleting the workspace. |
| **Admin** | Manage members, settings, and all projects. |
| **Member** | Create projects and work on tasks. |
| **Guest** | Only sees the one project they are invited to — a guest is always scoped to exactly one project, enforced on every write path including document sync. |

A per-project **"members may invite guests"** toggle (`allowInviteGuests`) exists for guests, and it is admin/owner-only and **off by default**: a plain member — even a project lead — or a member creating a project cannot turn it on through a document write. Likewise, a document sync can neither widen a guest's scope to a second project nor leave it without one — the server refuses the change and keeps the stored scope.

Change a role from the member's menu (**Change role…**). The Members page
also shows each person's last activity, their pending invites, and — through
the member popover — which projects they can reach and why (everyone, lead,
member or team).

## Removing access

**Remove from workspace** takes away access immediately: the person's open
task assignments are unassigned, and they lose access to the workspace's
projects, tasks and files.

## My access

**Settings → My access** is your own self-view: the list of projects you can
currently reach, read fresh from the server every time you open the section.
Use it to check what you can see — for example after a role change — without
asking an admin.

## Governance

For workspace owners and admins, the **Governance** page records
admin-sensitive actions and grants elevated operator roles (such as Backup or
Restore Operator) to specific users — see the Developer Guide for the
operator side of those roles.
