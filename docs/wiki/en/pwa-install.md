---
title: Install as an App (PWA)
section: user-guide
order: 13
lang: en
slug: pwa-install
---

# Install as an App (PWA)

Projects Studio is an installable web app (PWA): once installed it opens in its own
window, without browser chrome, and appears in your app launcher and task
switcher like any native app.

## The install banner

On a Chromium browser (Chrome, Edge, Brave), when the browser determines the
app is installable, a banner slides in:

> Install the app for one-tap access — **Install app**

Click **Install app** and confirm the browser's prompt. The browser offers the
install prompt once per page load, so the banner is not a nag: dismissing it
with the ✕ keeps it away for 14 days on that device.

## iOS and Safari

Safari does not show an install banner. Instead: open the Share menu and
choose **Add to Home Screen** — the hint Projects Studio shows on iOS.

## Other browsers

- **Firefox (desktop)**: use the browser's "Install web app" / "Install
  this site as an app" entry where available.
- **Android (Chrome)**: menu → **Add to Home screen** → **Install**.

## After installing

- Launch Projects Studio from the launcher/dock — it opens in its own window in
  standalone display mode.
- Web push notifications keep working in the installed app; manage them in
  **Settings → Notifications → Push**.
- The app still serves from your server — sign in with the same account and
  everything syncs.

Removing it works like any app: uninstall from the launcher, or on iOS long-
press the icon and delete it.
