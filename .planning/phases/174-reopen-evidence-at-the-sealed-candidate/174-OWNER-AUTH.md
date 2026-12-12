# Phase 174 — Owner authorization for the fresh FLK-03 bounded hunt

```
Status: OWNER-DECIDED — authorize-fresh-hunt
decidedBy: @jmaillot
decidedAt: 2026-12-12
budget: loadedCap 2 + isolatesCap 11 = 13 cells
precedent: 162-PREFLIGHT.md §4 (Owner gate — BLOCKING, silence is not assent)
```

## 1. Why a fresh authorization

The v3.24 FLK-03 reopening trigger is **CONSUMED** (2026-12-09 — see
`.planning/milestones/v3.24-phases/167-*/evidence/167-EVIDENCE-MANIFEST.jsonl:28`).
The instrument cannot self-authorize (Research Pitfall P1): a fresh attempt at
the final v3.27 candidate requires a NEW, explicit owner authorization.

**This authorization is the precondition for ANY hunt-intent row.** No
hunt-intent row exists in `.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/`
before this file, and none may be written without it.

## 2. Verbatim question posed to the owner (2026-12-12)

> QUAL-02 needs a fresh owner authorization before any hunt slot launches
> (the v3.24 reopening trigger is CONSUMED, so the instrument cannot
> self-authorize). Do you authorize a fresh bounded FLK-03 hunt at the final
> v3.27 candidate, and on which budget?

**Options offered:**

| Option | Meaning |
|---|---|
| Authorize — 13-slot budget | 2 loaded + 11 isolated (6× D-82-6 in groups-config-api + 5× T-147-01/adjacent in group-mappings-api); smaller than 162's 17 with the reason stated |
| Authorize — 162-equivalent 17 slots | Verbatim 162 cell recipe (2 loaded + 15 isolated) |
| Authorize — lean 5-slot budget | 1 loaded full suite + 4 isolated named cases |
| Not authorized — verdict stands | No hunt row; the honest outcome is "no attempt authorized; verdict stands" (a terminal note, not a failure) |

## 3. Owner's verbatim answer

> Authorize — 13-slot budget (Recommended)

- **decision:** `authorize-fresh-hunt`
- **budget:** `{loadedCap: 2, isolatesCap: 11, cells: 13}`
- **decidedBy:** @jmaillot
- **decidedAt:** 2026-12-12

## 4. Branch recorded

The **authorize** branch is recorded. (The not-authorize branch — decision
`not-authorized`, terminal note "no attempt authorized; verdict stands",
174-02/174-03 skipped — was an equally valid outcome and was not taken.)

The manifest row mirroring this decision lives in
`.planning/phases/174-reopen-evidence-at-the-sealed-candidate/evidence/174-EVIDENCE-MANIFEST.jsonl`
(`kind=owner-auth`, decision `authorize-fresh-hunt`).
