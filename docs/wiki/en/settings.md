---
title: Settings Walkthrough
section: user-guide
order: 11
lang: en
slug: settings
---

# Settings Walkthrough

**Settings** is organized into five groups — General, Workspace, Personal,
Notifications, Security — with nineteen sections in the left nav. This page
tours all of them; the group heading of each section follows below.

## General

- **Workspace** (`workspace`) — the workspace name and its URL
  (`…/w/your-workspace`, admins only; changing the URL breaks old links),
  the workspace icon and logo, plus two workspace-wide toggles: who may
  create projects and whether new projects default to private. The logo is
  server-owned: only the admin logo routes write the stored reference, and a
  member document sync can neither introduce nor re-point it; a stored
  reference that is not a flat logo id inside `logos/` is never used to delete
  a file, and serving one answers `logoNotFound`. A **danger
  zone** holds **Leave workspace** and, for the owner, **Delete workspace**.
- **Appearance** (`appearance`) — accent color and density, and how Projects Studio
  looks on this device (dark mode toggle also lives on `Ctrl/Cmd + Shift + L`).
- **Language** (`language`) — the interface language (the honest selector
  offers only the languages Projects Studio ships) and a **spellcheck** toggle for
  descriptions and comments.
- **Date & time** (`datetime`) — your time zone from a searchable list over
  the full IANA zone list (offsets computed live, so they stay honest across
  daylight-saving changes) and your date and time formats.

![The Settings page on General, with three numbered callouts in the left nav](assets/settings.png)

1. **Workspace** — the name, the URL, the icon and the two workspace-wide toggles.
2. **Appearance** — accent colour, density and this device's theme.
3. **Language** — the interface language and the spellcheck toggle.

## Workspace

- **Members** (`members`) — invitations by email or link, roles, and the
  roles & permissions overview; see [Members & Roles](members-roles.md).
- **Teams** (`teams`) — team creation, membership and team pages; see
  [Teams](teams.md).
- **Projects** (`projects`) — the project roster, including restoring
  archived projects.
- **Templates** (`templates`) — the template home: built-in starters,
  your task and project templates, and **Import .md**; see
  [Templates](templates.md).

## Personal

- **Profile** (`profile`) — your name, title and how teammates see you.
- **Preferences** (`preferences`) — how tasks open (side panel or full
  page) and whether deleting asks for confirmation.
- **Keyboard shortcuts** (`shortcuts`) — the full shortcut list in one
  scroll; mirrored by [Keyboard Shortcuts](keyboard-shortcuts.md).
- **My access** (`my-access`) — your own reachable-projects list, read fresh
  from the server each time you open the section; useful after a role
  change.

## Notifications

- **Email** (`notif-email`) — which emails you receive: mentions,
  assignments, comments, the 08:00 daily digest, due-day reminders and
  overdue nudges; see [Notifications & Inbox](notifications-inbox.md).
- **Push** (`notif-push`) — subscribe this device to web push, name it,
  choose due-date pushes, send a test, and manage your subscribed devices.
- **Mentions** (`notif-mentions`) — whether `@` mentions and `@team`
  mentions reach you.

## Security

- **Password** (`password`) — change your password with a strength meter.
- **Two-step sign-in** (`tfa`) — turn on two-factor authentication with an
  authenticator app: confirm your password, scan the QR code (or copy the
  secret), enter a 6-digit code, and store the one-time recovery codes.
  Multiple factors are supported (add a factor, remove one with step-up),
  and recovery codes can be regenerated.
- **Sessions** (`sessions`) — every signed-in device with its last activity;
  sign out individual sessions or use **Sign out others** to keep only this
  device.
- **API keys** (`apikeys`) — personal keys for external agents (MCP): each
  key is scoped to one workspace, read-only or read+write, expires on a
  fixed date, and is shown only once at creation. Creating one requires your
  signed-in, 2FA-protected session.
