---
status: completed
resolves_phase: ""
---

# Deferred: MAIL_REPLY_TO listed but never read by code

Found during 134-03 (DEPLOY refresh): `server.js:38` env-var header comment lists
`MAIL_REPLY_TO`, but no code reads it (grep: only the header line). DEPLOY.md §mailer
therefore must not document it as functional until implemented.

- Discovered: phase 134 plan 134-03 (executor self-reverted a doc addition, recorded as deferred finding)
- Options: implement reading MAIL_REPLY_TO in mailer.js (set Reply-To header), or drop it from the header comment
- Also noted: docker-compose.yml `image: projects-studio:1.1.1` tag may be stale
