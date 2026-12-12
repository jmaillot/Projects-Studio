---
phase: 176-v3-27-debt-closure
reviewed: 2026-12-12T19:02:51Z
source: 176-REVIEW.md
findings:
  total: 12
  critical: 1
  warning: 5
  info: 6
---

# Phase 176 Code Review Disposition

One row per finding from [176-REVIEW.md](./176-REVIEW.md), defaulting to `open`. Edit the Disposition column by hand when triaging (values: `open` | `fixed` | `skipped` | `deferred`); keep the reason in Source.

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | `dd0194da` — `npx prettier --write e2e/time-timer-flows.spec.mjs`; repo-wide `npx prettier --check .` exits 0 (no `[warn]` line) and the post-format spec run prints `4 passed` / `0 failed` (`/tmp/opencode/176-e2e-post.log`-class run in the 176-06 summary). The `formatCheck` gate leg is green on the tree this plan leaves behind. |
| WR-01 | warning | fixed | `dd0194da` — flow 3 now writes a same-task sentinel into the live `.tb-elapsed` text node (`firstChild.nodeValue = 'RESUME-PROBE'`, never `textContent`), dispatches `visibilitychange`, and reads back inside ONE synchronous task, asserting `hidden === false`, same-node identity, non-sentinel, and server-derived containment. Recorded mutation run: listener registration removed → exactly `1 failed` (`/tmp/opencode/176-mutation.log`); restore → `git diff --exit-code -- src/components/timer-bar.js` clean, `4 passed`. |
| WR-02 | warning | fixed | `87f9585c` — case 1 walks every non-fixture `ignores` entry as a property (string, trailing slash, no `*`, no JS extension, no source-tree prefix), the header now states the bounded guarantee, and the absolute "a build-output edit can never red this suite" sentence plus the `BUILD_OUTPUT` allowlist are gone. Demonstrations: `coverage/` added → 4/4 green; `src/**` added → exactly `fail 1`; `eslint.config.js` restored byte-identical. |
| WR-03 | warning | fixed | `d5b9cbe4` — the plain-compare negative is now anchored on comparison operators (`===|!==|==|!=`) in BOTH operand orders from one `String.raw` HEADER constant, and the bare-`=` over-breadth is removed (a benign `const given = req.headers[…] \|\| ''` read no longer reds). Mutations exercised: header-left `!==` and header-right `===` inserted alongside the intact `timingSafeEqual` each red with exactly `fail 1`; `server.js` restored byte-identical. |
| WR-04 | warning | skipped | Out of this plan's four authorized gaps: the W-3 case pins the slicer's documented throw, and discriminating a match-shaped gate from a renamed route needs a match-shape extension the DEBT-02 contract (routeWindow untouched, 176-03) forbids; the route's presence is separately covered by the 176-03 window cases. Waived, not fixed. |
| WR-05 | warning | skipped | The CHANGELOG half is blocked by locked decisions D-01/D-03 — the `[3.27.0]` block takes no new heading and no non-WR-row audit — and this phase's own release note is Phase 178's per QUAL-04; the suite record's operative deferral is its own QUAL-04 paragraph. |
| IN-01 | info | fixed | `d5b9cbe4` — the W-4 case messages now assert exactly what the case checks: exactly two `createHash('sha256')` sites with one per operand (header and env token), the guard-index-before-compare-index ordering assertion, and both operand orders of the comparison-operator negatives. |
| IN-02 | info | skipped | The script-mode parse rejects a top-level return for both fixtures, and a module-mode parse would need an `--experimental-vm-modules` flag the no-flag dependency contract forbids. |
| IN-03 | info | skipped | D-18 forbids new fixture machinery; projects are cleaned run-independently and the run-keyed task orphans are inert. |
| IN-04 | info | skipped | The bar-visible assertion in `freshSignInAtProjectA` precedes every flow-4 evaluate, so the deref cannot observe a null bar. |
| IN-05 | info | skipped | The owner-approved D-15 refinement froze the honest observable — changing it would need product bytes, which this milestone forbids. |
| IN-06 | info | skipped | Pre-existing CHANGELOG history ordering, untouched by this phase, and Phase 178 owns the release note. |

## How to update

Set Disposition to `fixed` (with the fixing commit in Source), `skipped` (waived, with reason), or `deferred` (with target). `open` rows must be resolved before the phase is treated as fully triaged — CR-01 blocks the Phase 178 gate re-freeze (`npm run format:check`).
