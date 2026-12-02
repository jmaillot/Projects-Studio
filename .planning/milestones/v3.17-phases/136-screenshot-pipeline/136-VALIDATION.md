---
phase: "136"
slug: "screenshot-pipeline"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 136 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node 24 built-in `node:test` (`node --test`) |
| **Config file** | none — no config; files are `test/*.test.mjs` |
| **Quick run command** | `node --test test/wiki-validation-136.test.mjs` |
| **Full suite command** | `npm test` (= `node --test --test-concurrency=2 test/*.test.mjs`) |
| **Estimated runtime** | ~2 s for the phase suites; ~5 min for the full suite |

The capture script (`scripts/wiki-screenshots.mjs`) is **not** part of this harness and must never
be: it needs Playwright + Chromium and a full app boot (D-08). It is validated by the live-run
evidence in `136-VERIFICATION.md` and by the source-contract test below, never by `npm test`
executing it.

---

## Sampling Rate

- **After every task commit:** Run the suite the task touches (per-task command below).
- **After every plan wave:** Run `node --test test/wiki-validation-136.test.mjs test/wiki-images.test.mjs test/wiki-figures.test.mjs test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 s for the phase suites

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 136-01-01 | 01 | 1 | WIKI-11 | T-136-01 | Alt text escaped once; src whitelisted | unit | `node --test test/wiki-images.test.mjs` | ✅ | ✅ green |
| 136-01-02 | 01 | 1 | WIKI-11 | T-136-02 / T-136-03 | No foreign scheme, traversal or `.svg` reaches an `<img src>` | unit | `node --test test/wiki-images.test.mjs` | ✅ | ✅ green |
| 136-01-03 | 01 | 1 | — | — | 62 existing pages unchanged; `wiki.css` token-only | unit | `node --test test/wiki-site.test.mjs test/wiki-phase-gate.test.mjs test/wiki-structure.test.mjs` | ✅ | ✅ green |
| 136-02-01 | 02 | 1 | WIKI-11 | T-136-05 | Manifest carries routes/selectors only, no credential | unit | `node --test test/wiki-screenshots.test.mjs` | ✅ | ✅ green |
| 136-02-02 | 02 | 1 | WIKI-10 / WIKI-11 | T-136-04 | Emitted-attribute whitelist; 12 captures, 2–4 numbered targets | unit | `node --test test/wiki-screenshots.test.mjs` | ✅ | ✅ green |
| 136-02-03 | 02 | 1 | WIKI-10 | — | `npm run wiki:screenshots` wired; `npm test` never reaches it | unit | `node --test test/wiki-screenshots.test.mjs` | ✅ | ✅ green |
| 136-03-01 | 03 | 2 | WIKI-10 | T-136-07 / T-136-09 | Loopback, temp `DATA_DIR`, `DB_URL` neutralised, allowlisted env | unit (source contract) + manual live run | `node --test test/wiki-validation-136.test.mjs` | ✅ | ✅ green |
| 136-03-02 | 03 | 2 | WIKI-10 | T-136-08 / T-136-10 | Per-run secrets generated, never literal; fictional seed only | unit (source scan) + manual live run | `node --test test/wiki-validation-136.test.mjs` | ✅ | ✅ green |
| 136-03-03 | 03 | 2 | WIKI-10 | T-136-07 / T-136-09b | Fail-closed preflight; SIGINT cleanup | manual (live, destructive) | see Manual-Only | ✅ | ✅ manual |
| 136-04-01 | 04 | 3 | WIKI-11 | T-136-11 | Overlay mounted via `page.evaluate`, never `addScriptTag` | unit + manual live run | `node --test test/wiki-screenshot-overlay.test.mjs` | ✅ | ✅ green |
| 136-04-02 | 04 | 3 | WIKI-11 | T-136-14 | Zero-size / non-finite / off-frame target throws; pixel-delta guard | unit | `node --test test/wiki-screenshot-overlay.test.mjs` | ✅ | ✅ green |
| 136-04-03 | 04 | 3 | WIKI-12 | T-136-13 | One real 2880×1800 PNG per manifest shot; fence replaced, not weakened | unit | `node --test test/wiki-phase-gate.test.mjs` | ✅ | ✅ green |
| 136-05-01 | 05 | 4 | WIKI-11 | T-136-16 | Figure is inert markup; legend is real text | unit | `node --test test/wiki-figures.test.mjs` | ✅ | ✅ green |
| 136-05-02 | 05 | 4 | WIKI-11 | T-136-15 | One figure per page; arity equals manifest targets | unit | `node --test test/wiki-figures.test.mjs` | ✅ | ✅ green |
| 136-05-03 | 05 | 4 | WIKI-11 | T-136-15 | EN/FR arity parity; per-item label tracks the manifest | unit | `node --test test/wiki-figures.test.mjs` | ✅ | ✅ green |
| 136-06-01 | 06 | 5 | WIKI-12 | T-136-18 | Record row names the boxed element, not an assertion | manual (vision) | see Manual-Only | ✅ | ✅ manual |
| 136-06-02 | 06 | 5 | WIKI-12 | T-136-20 | Corrections land in the manifest + a re-shot, never a PNG edit | manual (vision) + record contract | `node --test test/wiki-validation-136.test.mjs` | ✅ | ✅ green |
| 136-06-03 | 06 | 5 | WIKI-12 | T-136-19 | Per-slug privacy sweep; non-determinism stated | manual (pixel reading) + record contract | `node --test test/wiki-validation-136.test.mjs` | ✅ | ✅ green |
| **VAL-01** | 136 | audit | WIKI-10 | — | `npm test` cannot import the orchestrator or Playwright | unit | `node --test test/wiki-validation-136.test.mjs` | ✅ | ✅ green |
| **VAL-02** | 136 | audit | WIKI-10 | T-136-07 / T-136-09 | Throwaway instance contract (temp dir, loopback, `DB_URL: ''`, allowlist) | unit (source contract) | same | ✅ | ✅ green |
| **VAL-03** | 136 | audit | WIKI-10 | T-136-08 / T-136-10 | No literal credential, key or non-fictional email in script/manifest | unit (source scan) | same | ✅ | ✅ green |
| **VAL-04** | 136 | audit | WIKI-11 | T-136-14 | No annotation coordinate typed by hand anywhere | unit (source scan) | same | ✅ | ✅ green |
| **VAL-05** | 136 | audit | WIKI-11 | T-136-12 | Every committed PNG contains the annotation red in its decoded pixels | integration (PNG decode) | same | ✅ | ✅ green |
| **VAL-06** | 136 | audit | WIKI-12 | T-136-18 | Committed record covers every capture, counts agree, no FAIL | unit (record parse) | same | ✅ | ✅ green |
| **VAL-07** | 136 | audit | WIKI-11 | — | Arrow deferral recorded; no shipped doc or code claims arrows | unit (doc scan) | same | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `test/wiki-images.test.mjs` — renderer image matrix (136-01)
- [x] `test/wiki-screenshots.test.mjs` — manifest contract (136-02)
- [x] `test/wiki-screenshot-overlay.test.mjs` — geometry + guard matrix (136-04)
- [x] `test/wiki-figures.test.mjs` — corpus ↔ manifest ↔ assets (136-05)
- [x] `test/wiki-phase-gate.test.mjs` — the manifest-completeness fence (136-04)
- [x] `test/wiki-validation-136.test.mjs` — the retrofitted WIKI-10/11/12 gaps (this audit)

*Existing infrastructure covers all phase requirements; no framework install or fixture work was needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The per-badge judgement: is the control inside box *n* the one legend item *n* names? | WIKI-12 | Not assertable — the deliverable is the visual judgement itself (D-12). The mechanical half (record exists, covers all 12, counts agree, no FAIL) is now asserted by VAL-06. | Open each `docs/wiki/assets/<slug>.png`; for every numbered badge name the enclosed control and compare it with `docs/wiki/en/<slug>.md`'s legend item of the same number. Record expected vs observed in `136-VISUAL-REVIEW.md`. |
| End-to-end run: one command boots a cold seeded instance and writes 12 annotated 2880×1800 PNGs; a second run reproduces the same filenames | WIKI-10 | Needs Chromium + a full app boot; D-08 forbids it in `npm test`. Re-runs are deliberately not byte-stable (seeded relative timestamps, today's date). | `WIKI_SHOTS_OUT=/tmp/opencode/wiki-shots-a node scripts/wiki-screenshots.mjs` then again into `…-b`; compare `ls` filenames and IHDR dimensions. |
| Fail-closed preflight: missing `seed.json`, stale `dist/`, occupied port, unknown slug, SIGINT mid-run | WIKI-10 | Destructive/environmental: moves `seed.json`, corrupts a build stamp, binds a port, interrupts a live run. | Follow `136-VERIFICATION.md` §Behavioral Spot-Checks; each must exit 1 with the named fix and leave no `/tmp/wiki-shots-*` behind. |
| Pixel-level privacy sweep (no full API key, password value, signing secret, non-fictional email, browser chrome) | WIKI-12 | A reading of the images; structurally supported (API-key row shows a prefix, TFA shot is the OFF state, webhook URL is `example.com`). | Re-read all twelve frames against `136-VISUAL-REVIEW.md` §Privacy sweep. |
| French legend register, glossary and UI-label fidelity | WIKI-11 | Editorial judgement (136-05 coverage D4). The test proves arity and translation presence, not native readability. | Read each `docs/wiki/fr/<slug>.md` legend against `docs/i18n-fr-glossary.md` and the French UI labels in `src/locales/fr.json`. |
| Directional arrows | WIKI-11 | Deliberately deferred by the owner-approved D-05; boxes + numbered badges shipped instead. VAL-07 pins that the deferral is recorded and nothing claims arrows. | No action. Follow-on: add a `from` point per target and a `marker-end` path. |

---

## Findings from this audit

1. **Coverage refs hold up.** The six summaries carry 30 `ref:` entries: 21 name a test and every
   one of them resolves to a literal `test('…')` title in the cited file, with zero missing titles
   and zero missing files. The other 9 are command/live-run claims (1 in 136-01, 4 in 136-04,
   4 in 136-06), not test refs; they are classified MANUAL-ONLY above.
   `136-03-SUMMARY.md` carries **no `coverage:` block at all** — the orchestrator's checkable
   contract was unasserted until VAL-01..03. `136-06`'s "48/48" count is stale: the same four
   suites (figures, screenshots, overlay, phase-gate) now report 54 tests, because Phase 137
   added fences to the phase gate. It was accurate at the time.
2. **Arrow deferral is recorded, and claimed nowhere user-facing.** `136-CONTEXT.md` §deferred
   records "deferred rather than silently dropped"; no overlay construct, no test and no
   `docs/wiki/{en,fr}` page mentions arrows (VAL-07). **WARNING:** `ROADMAP.md` SC-2 and
   `REQUIREMENTS.md` WIKI-11 (ticked `[x]`) still carry the original "red boxes, arrows, numbered
   callouts" wording. That is a milestone-level documentation inconsistency, not a behavioural
   gap — the amendment is owner-approved (D-05) and recorded in the phase artefacts. It should be
   reconciled at milestone archival.
3. **The annotations are real, not just claimed.** Decoding all twelve committed PNGs in-process
   (8-bit RGB, non-interlaced) finds 8 919–40 309 exact `#e11d2a` pixels per frame; a stripped
   copy of `teams.png` yields 0, so VAL-05 is not vacuous (VAL-05).

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (the two live-run tasks are
      documented MANUAL-ONLY, per D-08's explicit exclusion of the capture pipeline from `npm test`)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5 s for the phase suites
- [x] `nyquist_compliant: true` set in frontmatter

**Commands run in this audit**

```
node --test test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs \
  test/wiki-figures.test.mjs test/wiki-images.test.mjs
→ tests 44, pass 44, fail 0

node --test test/wiki-phase-gate.test.mjs
→ tests 23, pass 23, fail 0

node --test test/wiki-validation-136.test.mjs
→ tests 7, pass 7, fail 0

node --test test/wiki-validation-136.test.mjs test/wiki-images.test.mjs test/wiki-figures.test.mjs \
  test/wiki-screenshots.test.mjs test/wiki-screenshot-overlay.test.mjs test/wiki-phase-gate.test.mjs \
  test/wiki-site.test.mjs test/wiki-structure.test.mjs
→ tests 105, pass 105, fail 0

npx prettier --check test/wiki-validation-136.test.mjs  → clean
npx eslint test/wiki-validation-136.test.mjs            → 0 problems
```

**Approval:** approved 2026-12-02 (gsd-nyquist-auditor). Full-suite sweep remains the
orchestrator's (`npm test`), not re-run here by design.
