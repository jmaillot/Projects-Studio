# Phase 180: Restore Containment - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-14
**Phase:** 180-restore-containment
**Areas discussed:** gate placement (prior session), removal-path scope, keyed refusal shape, instance exemption rule

---

## Gate placement (prior session — resumed from checkpoint)

| Option | Description | Selected |
|--------|-------------|----------|
| Restore-time structural gate | One gate at blob-plan build in export/restore.js, shared validator, refused keyed before any copy | ✓ |

**User's choice:** Restore-time only, single structural gate, both overwrite branches inherit.

---

## Removal-path scope

| Option | Description | Selected |
|--------|-------------|----------|
| Gate covers everything | One validator on every manifest.files[] row makes copy dests, unlink ids, and sweep ids safe by construction; compensation paths stay as-is | ✓ |
| Copy gate + unlink clamps | Validate copy plan; also clamp each unlink with resolved-prefix check — two mechanisms to maintain | |
| Plan-derived removal lists | Unlink sites switch to staging-derived id sets from the validated plan | |

**User's choice:** Gate covers everything.
**Notes:** Follow-up — `row.path` (staging copy source, `path.join(stagingDir, row.path)`):

| Option | Description | Selected |
|--------|-------------|----------|
| Pin path to prefix | row.path must re-match the same flat entry shape as row.name/logo; staging src becomes path.join(swapDir, matchedPrefix, id) — closes copy-src read channel, keeps stage↔dest↔archive symmetry | ✓ |
| Prefix-check only | Validate row.path as staging-relative with resolved-prefix check — more permissive, weaker symmetry | |
| Skip path validation | row.path is a read source, not a write destination — leaves the copy-src channel open | |

**User's choice:** Pin path to prefix.

---

## Keyed refusal shape

| Option | Description | Selected |
|--------|-------------|----------|
| Reuse reject() keys | Existing reject(code, message) pattern with new keys for hostile ids/paths and prefix⇄flag mismatch; flows into run row failure naturally | ✓ |
| Dedicated error class | BlobContainmentError mapped to a distinct run-row status — new status surface | |
| Soft validation return | Return null/plan-skip — risks a partial-write window (gate must refuse before ANY copy) | |

**User's choice:** Reuse reject() keys.
**Notes:** Follow-up — run row surface (hostile value comes from the archive; echoing lands attacker-controlled text in logs):

| Option | Description | Selected |
|--------|-------------|----------|
| Message carries entry | Keyed message carries offending entry name and reason (existing style); SC4 test asserts on the key | ✓ |
| Structured field too | Add refusedEntry:{name,reason} to the run row — schema change | |
| No echo of value | Generic message only — avoids reflecting archive-controlled strings | |

**User's choice:** Message carries entry.

---

## Instance exemption rule

| Option | Description | Selected |
|--------|-------------|----------|
| Scope-blind | Same flat-shape rule for every scope; instance archives already carry flat ids, SC3 passes with zero special-casing, no scope branch to drift | ✓ |
| Prefix-only for instance | Instance skips flat-shape regex, still prefix-contained — guards a nonexistent non-flat case | |
| Full exemption | Skip instance-scope manifests entirely — reintroduces the tier-trust assumption Phase 179 removed | |

**User's choice:** Scope-blind, no exemption.

---

## the agent's Discretion

- Exact rejection key names and message wording (research/planning, following existing key style).
- Internal validator signature/return shape.

## Deferred Ideas

None — discussion stayed within phase scope.
