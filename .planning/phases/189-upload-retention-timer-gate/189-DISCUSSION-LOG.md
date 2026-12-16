# Phase 189: Upload Retention + Timer Gate - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-16
**Phase:** 189-upload-retention-timer-gate
**Areas discussed:** Orphan reaper policy, MED-09 cleanup scope, Timer refusal shape, Stop & switch gate

---

## Orphan reaper policy

| Option | Description | Selected |
|--------|-------------|----------|
| 24h fixed | Fixed 24h grace; test seam via sweep options ({nowMs, graceMs}) like sweepAbandonedTimers | ✓ |
| 7 days fixed | Fixed 7-day grace — safer for long drafts, a week of accumulation | |
| 24h, env-configurable | Ops-tunable env knob (UPLOAD_GRACE_HOURS, default 24) | |
| 1h fixed | Tightest bound, risks racing a slow doc-PUT | |

**User's choice:** 24h fixed
**Notes:** Live references (ids in any stored workspace doc's data.files) never expire regardless of age.

| Option | Description | Selected |
|--------|-------------|----------|
| Boot + daily | Boot sweep + unref'd daily tick, matching purgeSnapshots | ✓ |
| Boot + hourly | Boot + hourly tick, matching session/challenge sweeps | |
| Boot only | No tick; orphans accumulate until restart | |

**User's choice:** Boot + daily
**Notes:** Worst-case orphan lifetime ≈ 48h; logInfo only when the sweep removed something.

---

## MED-09 cleanup scope

| Option | Description | Selected |
|--------|-------------|----------|
| Reaper + delete purge | Reaper + immediate binary purge on both workspace-delete routes, matched by workspace tag; no quota | ✓ |
| Also add aggregate quota | Plus per-workspace count/byte cap on POST /w/:slug/files (429 + ×5 locales) | |
| Reaper only | Deleted-workspace bytes linger until the daily sweep; smaller diff | |

**User's choice:** Reaper + delete purge
**Notes:** Matches the roadmap SC wording exactly; aggregate quota recorded as deferred idea.

---

## Timer refusal shape

| Option | Description | Selected |
|--------|-------------|----------|
| 403 projectPermDenied | Below admin, hidden project OR tier < 'Can edit' → 403 keyed projectPermDenied (PUT-funnel parity); fail-closed unresolvable project; 404 stays for missing tasks | ✓ |
| 404 hidden / 403 below-edit | Hidden project task → 404 timerTaskNotFound (no oracle), visible-but-below-edit → 403 | |

**User's choice:** 403 projectPermDenied
**Notes:** Admin/owner keep today's behavior; archived refusal below admin unchanged.

---

## Stop & switch gate

| Option | Description | Selected |
|--------|-------------|----------|
| Gate all entry writes, close-with-no-entry | Apply canSeeProject + ≥ 'Can edit' below admin to every time-entry write; stop/switch-close on now-denied project closes the timer with NO entry (archived/deleted pattern); switch target passes the start gate | ✓ |
| Gate start only | Only start refuses; stop/switch-close still write entries | |
| Refuse stop too | 403 on stop, timer left open (CR-02 dead-end risk) | |

**User's choice:** Gate all entry writes, close-with-no-entry
**Notes:** Gate lives at timerWriteStopEntry; never a refused close.

---

## the agent's Discretion

- Placement/name of the orphan-sweep helper and the workspace-delete binary purge helper.
- Exact unlink error handling/log wording (basename + error code only).
- Exact refusal message string for the 403 projectPermDenied (reuse existing code, no new locale key).
- Whether the reaper logs removed count only or also skipped/failed unlinks.

## Deferred Ideas

- Aggregate per-workspace/per-user upload quota (count/byte cap on POST /w/:slug/files) — not in Phase 189 SC; revisit if campaign-close re-raises.
- Env-configurable grace window — rejected in favor of fixed 24h; test seam via sweep options.
