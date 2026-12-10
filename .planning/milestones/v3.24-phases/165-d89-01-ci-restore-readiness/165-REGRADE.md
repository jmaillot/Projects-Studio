# 165 RE-GRADE — the classifier false negative, corrected (2026-12-08)

Status: **diagnostics-side fix landed; sealed ledgers untouched; SC1 credit still requires CI-venue
evidence.** This document is the append-only record of the falsification and the re-grade. It is NOT
a re-label of any sealed row.

## What was wrong

The carried classifier's `legIsFull` (verbatim from the frozen 158 driver) required
`typeof leg.journal_mode === 'string'`. The live seam emits `pragma journal_mode').get()`, which
`node:sqlite` returns as an **object** — `{ journal_mode: 'wal' }`. Evidence:

- The 150-01 induced smoke bundle (v3.22) already carried the object shape.
- All six committed Phase 165 hunt bundles (`evidence/raw/D89H-01..06/stdout.tap`) carry it.

Consequence: **every complete live bundle graded `degraded`** → `repairedSeamPass` always false →
`qualify --stage red` could never credit anything. The campaign's "budget exhausted, no qualifying
bundle" was an instrument false negative, not a clean negative. The sealed diagnosis verdict
(`indistinguishable-with-this-bundle`) was reached on evidence the instrument had already discarded.

## The fix (diagnostics bytes only)

`legIsFull` now accepts both shapes: the raw object (`{journal_mode: '<non-empty string>'}`) and a
pre-unwrapped string; null/number/empty-value objects stay incomplete. New fixture 8 pins the live
shape (grades `full`, `repairedSeamPass: true`) and the malformed variants. Driver tests 10/10,
`selftest classify`/`controls`/`preload` green, `reseal-manifest` resealed
(`driverSha256 f09f5b60…`), `audit contract`/`capture`/`budget`/`diagnosis` all green.

## Re-grade of the retained bundles (through the FIXED classifier, as-emitted bytes)

| Bundle | Venue | As-emitted grade (old classifier) | Re-grade (fixed) | repairedSeamPass | shape |
|---|---|---|---|---|---|
| D89H-01 | local | degraded | **full** | true | instance-seam, pre_restore, rowNull both legs, ticks 1493, deadline 60000 |
| D89H-02 | local | degraded | **full** | true | same, ticks 1492 |
| D89H-03 | local | degraded | **full** | true | same, ticks 1492 |
| D89H-04 | local | degraded | **full** | true | same, ticks 1493 |
| D89H-05 | local | degraded | **full** | true | same, ticks 1492 |
| D89H-06 | local | degraded | **full** | true | same, ticks 1493 |
| D89W-05 | ci-dispatch | degraded | **not re-gradeable** — the parsed bundle was not retained in the run artifact (Gap 3); the classification in `report.json` was computed by the old classifier at capture time | — | — |

**What this means for SC1:** the six full-grade re-grades are all `venue: local` — by the sealed
D-03 join rule a local red shapes the diagnosis but can never satisfy SC1. The one ci-dispatch red
(D89W-05) is almost certainly the same full-grade bundle (identical leg shape), but its parsed
payload was not persisted, so SC1 credit still requires either (a) a new CI capture at the fixed
classifier (budget: exhausted — owner extension or a single authorized re-capture), or (b) an
induced capture (D-06, owner authorization). Nothing was re-labelled silently: the sealed ledger
rows stand as written; this file and the STATE.md post-phase note carry the correction.

## What the re-grade tells us about the mechanism (informative, not a causal verdict)

All six reds: `restore_runs` row present-but-null on BOTH legs across the whole timeout window
(ticks 1492–1493 at 40 ms cadence ≈ full 60 s), zero errors, checkpoint counts healthy, journal_mode
wal. The loop was never starved; the row simply never matched `snapshot_tag === 'pre_restore'` while
existing. This is now discriminating evidence for the hypothesis table — but the sealed diagnosis's
verdict can only be amended after an owner-routed re-adjudication, never silently here.

## Carried decisions (owner)

1. Re-adjudicate the sealed diagnosis by amendment (new full-grade evidence exists) or leave OPEN.
2. Budget for the CI re-capture that could actually credit SC1 (extend, single re-capture, or D-06).
3. Gap 3 fix (retain the parsed bundle in the CI artifact) — driver-side, no protected byte.
