---
phase: 190-campaign-close
plan: 10
subsystem: webhook-ssrf + push-ui-actions
tags: [wr-03, in-01, ssrf, ipv6, deny-list, null-guard, gap-closure]
requires:
  - webhook-ssrf.js numeric IPv6 parser (deniedIp / v6Hextets / deniedV4Octets, 188 WR-03 rewrite)
  - D-08 push pending-state wrapper (A.pushTest, src/actions/actions.js:2791)
provides:
  - deniedIp coverage for IPv4-translated ::ffff:0:0:0/96 (tail via IPv4 deny-list), Teredo 2001::/32 and local-use NAT64 64:ff9b:1::/48 (fail-closed whole-prefix)
  - A.pushTest null-safe id extraction (const id = el?.dataset?.id; if (!id) return;) before the pending-state try, calling m.sendTestPush(id)
  - red-first regression cases: 3 denied IPs in the 188 WR-03 matrix cell; 4 IN-01 assertions in the D-08 static-slice cell
affects: []
tech-stack:
  added: []
  patterns:
    - "alternate-spelling deny hardening: new IPv6 shapes reuse the existing fail-closed numeric funnel (embeddedV4 tail → deniedV4Octets) or join the prefix deny-list — no parser reorder"
    - "static-slice ordering pin: guard literal indexOf before the try-block literal in the D-08 cell (settings-client idiom)"
key-files:
  created: []
  modified:
    - webhook-ssrf.js
    - src/actions/actions.js
    - test/webhook-ssrf.test.mjs
    - test/settings-client.test.mjs
decisions:
  - "Teredo 2001::/32 and local-use NAT64 64:ff9b:1::/48 are denied by prefix with no embedded-tail carve-out (per the review's fix snippet; flagged assumption confirmed) — the whole prefix is fail-closed"
  - "The IPv4-translated shape joins embeddedV4 as an OR-term so its tail is judged by the SAME deniedV4Octets extraction as mapped/NAT64 forms (public ::ffff:8.8.8.8 still passes)"
  - "IN-01 guard placed before const btn = el || null; so a falsy id exits before the try/finally — pending-state setup, finally restore, toast branch and trailing await refreshPushState() untouched"
metrics:
  duration: 5 min
  completed: 2026-12-17
status: complete
estimate:
  tokens: 40000
  tasks: 2
actuals:
  tokens: 13000
  tasks: 2
  commits: 2
plan_head_before: 159fc70d
plan_head_after: 9c0da407
---

# Phase 190 Plan 10: WR-03 IPv6 deny-list residual + IN-01 pushTest null guard Summary

**One-liner:** `deniedIp` now denies the three residual alternate IPv6 spellings — IPv4-translated `::ffff:0:10.0.0.1` (tail judged by the IPv4 deny-list), Teredo `2001::/32` and local-use NAT64 `64:ff9b:1::/48` (both denied fail-closed by prefix) — while `pushTest` guards its own `el.dataset.id` read with an early return before the pending-state try; both fixes landed red-first.

**Fix commits:** `dabd83b7` (task 1, tracer: WR-03 deny-list + red-first matrix), `9c0da407` (task 2: IN-01 pushTest guard + D-08 static pins).

**Red-first observations:**

- Task 1 — cell `188 WR-03: numeric IP deny-list blocks alternate IPv6 spellings, embedded IPv4, multicast, reserved and malformed addresses` (test/webhook-ssrf.test.mjs:88): after appending `'::ffff:0:10.0.0.1'`, `'2001::1'`, `'64:ff9b:1::a00:1'` to the `denied` array — RED: 13 pass / 1 fail (`AssertionError: IP ::ffff:0:10.0.0.1 must be denied … true !== false`); the other 13 tests passed.
- Task 2 — cell `D-08: pushEnableConfirm and pushTest disable plus aria-busy restore, and pushTest refreshes push state` (test/settings-client.test.mjs:145): after appending the IN-01 assertions — RED: 9 pass / 1 fail (`AssertionError: pushTest extracts the id through optional chaining`); all other cells passed.

**Observed test counts (post-fix):** `node --test test/webhook-ssrf.test.mjs` → tests 14 / pass 14 / fail 0; `node --test test/settings-client.test.mjs` → tests 10 / pass 10 / fail 0. Tracer gate re-ran task 1's verify end-to-end after commit — 14/14 green. Prettier --check and eslint clean on all four touched files.

## What Was Done

### Task 1 — WR-03: deny IPv4-translated, Teredo and local-use NAT64 shapes (tracer, commit dabd83b7)

- `test/webhook-ssrf.test.mjs` — the 188 WR-03 matrix cell's `denied` array gains `'::ffff:0:10.0.0.1'` (IPv4-translated `::ffff:0:0:0/96` wrapping RFC1918), `'2001::1'` (Teredo `2001::/32`) and `'64:ff9b:1::a00:1'` (local-use NAT64 `64:ff9b:1::/48`, RFC 8215, wrapping 10.0.0.1). The `allowed` array is untouched (`20.42.0.1`, `::ffff:8.8.8.8`, `2606:4700:4700::1111`, `64:ff9b::808:808`).
- `webhook-ssrf.js` `deniedIp` — `embeddedV4` gains the OR-term `(h[0..3] === 0 && h[4] === 0xffff && h[5] === 0)` so the IPv4-translated form's tail is judged by `deniedV4Octets` through the same extraction as the mapped/NAT64 shapes; the final prefix deny-list gains `(h[0] === 0x2001 && h[1] === 0)` (Tereo `2001::/32`) and `(h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 1)` (local-use NAT64 `64:ff9b:1::/48`). The block comment above `embeddedV4` now names the IPv4-translated form and the two denied prefixes. No parser reorder: `net.isIP`/`v6Hextets` fail-closed parsing and all existing deny terms (fc00::/7, fe80::/10, fec0::/10, 2002::/16, ff00::/8, ::/96, ::ffff:0:0/96, 64:ff9b::/96, IPv4 ranges) unchanged.

### Task 2 — IN-01: pushTest null guard covers its own el.dataset.id read (commit 9c0da407)

- `src/actions/actions.js` `A.pushTest` — inserts `const id = el?.dataset?.id;` and `if (!id) return;` before `const btn = el || null;` (guard fires before the try/finally), and changes the call to `const r = await m.sendTestPush(id);`. The `btn` pending-state setup (disabled + aria-busy before await), `finally` restore, toast branch and trailing `await refreshPushState()` are unchanged.
- `test/settings-client.test.mjs` D-08 cell — four new assertions on the `pushTest` slice: contains `const id = el?.dataset?.id;`; `if (!id) return;` present and positioned before `try {`; calls `m.sendTestPush(id)`; and no `sendTestPush(el.dataset.id)` unguarded dereference remains.

## Verification

- Red-first per task (counts above), green after each fix.
- Plan-level verification: both suites green post-fix (webhook-ssrf 14/14, settings-client 10/10).
- `<fails_when>` criteria checked: none of the three new denied addresses is allowed post-fix; the four previously allowed public forms still pass; the existing D-08 pending-state/ordering assertions (disabled/aria-busy before await, finally restore, refresh after toast) still pass alongside the new pins.

## Deviations from Plan

None — plan executed exactly as written. (Branch note: this plan committed to `main` per the orchestrator's sequential-executor instruction — the established pattern for all phase-190 commits; not a plan deviation.)

## Threat Model Mitigations Applied

- **T-190-22** (Spoofing/Information Disclosure, `deniedIp`, high): all three mitigation clauses applied — IPv4-translated deny via `embeddedV4` OR-term with IPv4 deny-list tail, Teredo `2001::/32` + local-use NAT64 `64:ff9b:1::/48` prefix denies, fail-closed parse kept, red-first deny matrix in `test/webhook-ssrf.test.mjs`.
- **T-190-23** (Denial of Service, `A.pushTest`, low): `id = el?.dataset?.id` extraction with early return before the try; D-08 static-slice cell pins the ordering.
- **T-190-SC** (Tampering, package installs, high): no package installs or dependency changes — disposition met by inaction.

## Self-Check: PASSED

- All four modified files verified in `git diff --stat 159fc70d..HEAD` (27 insertions / 4 deletions, exactly the four plan files; no other source/test/planning files touched — `.planning/STATE.md` carries the orchestrator's pre-existing modification, left unstaged).
- Commits verified in `git log`: dabd83b7, 9c0da407 (2 commits, measured `git rev-list --count 159fc70d..HEAD`).
- Post-commit deletion check: no tracked-file deletions in either commit; no untracked files left behind.
