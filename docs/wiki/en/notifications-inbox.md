---
title: Notifications & Inbox
section: user-guide
order: 7
lang: en
slug: notifications-inbox
---

# Notifications & Inbox

Projects Studio tells you when work needs you — in the app, by email, and as web push
on your devices. This page covers all three and the settings that tune them.

## Inbox

The **Inbox** is where notifications wait for action:

- Notifications arrive grouped by category, with an **Unread** filter and
  **Mark all as read** for the sweep.
- Selecting a notification opens the **conversation** right there — read the
  thread and **Reply** (use `@` to mention) without leaving your inbox;
  `Ctrl/Cmd + Enter` sends.
- Each notification can be marked read or unread again, or jump you straight
  to the task (**Open task**).

## Notifications page

The **Notifications** route is the broader activity stream — everything that
happened around you, not only what needs a reply.

![The Notifications page, with three numbered callouts](assets/notifications-inbox.png)

1. **The filter** — all or unread.
2. **Mark all as read** — clears the unread badge in one click.
3. **A notification** — click it to jump to the task or page it concerns.

## Email notifications

**Settings → Notifications → Email** chooses which emails you receive:

- **Mentions** — when someone @mentions you.
- **Assignments** — when a task is assigned to you.
- **Comments** — on tasks you created or are assigned to.
- **Daily digest** — one email at 08:00 with tasks due today and overdue,
  replacing individual reminder emails.
- **Reminder emails** — due-date and overdue reminders: a **due-day
  reminder** the morning a task is due, and **overdue nudges** the morning
  after.

Who sent a notification is always derived by the server from the
authenticated author — the author name shown in notification emails and web
push can never be forged by a client document write. And modifying an
existing notification through the document channel can only toggle
its read state: its content and sender stay pinned server-side.

Every notification email carries an unsubscribe link, so you can opt out of
that email type without opening Settings.

## Web push

**Settings → Notifications → Push** subscribes this browser/device to
desktop and mobile notifications:

- **Push on this device** asks the browser for permission and subscribes the
  device; name it (for example "Work laptop") so you can recognize it later.
- **Due-date pushes** send an OS notification when a task comes due or
  becomes overdue.
- Your subscribed devices are listed with a **Send test** button; remove a
  device you no longer use.

If the browser shows "Browser blocked", re-allow notifications for the site
in the browser's site settings, then enable again.

## Mention settings

**Settings → Notifications → Mentions** decides which mentions reach you:
`@` mentions of you in comments and descriptions, and **@team mentions**
when one of your teams is mentioned.
