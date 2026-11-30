# Phase 124: Reformat Zone — test/ Last, and the 19 Re-Anchors - Pattern Map

**Mapped:** 2026-11-29
**Files analyzed:** 168 (all `test/*.mjs` — the zone commit payload; zero repair sites, zero new source files)
**Analogs found:** 5/5 process patterns (this is a process phase, not a code phase — the re-anchor list is EMPTY per 124-RESEARCH.md, so the analogs are the milestone's own proof/audit/evidence conventions, not source files)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `test/*.mjs` ×168 (style(124-01)) | mechanical reformat payload | transform (prettier round-trip) | 123's four style commits (52c800ee / 916cf7f6 / e1ebecfa / 2aea8f6e) — 85 file-commits byte-equal to prettier(parent) | exact (4th wave of identical shape) |
| `notes/scratch-format-test-zone-measurement.txt` (already landed by research) | evidence transcript | record | 122 `notes/measure-deltas.txt` (Format 2 house style) | exact |
| `notes/` outputs of plan 02 (D-124-6 audit, D-124-7 FMT-09 audit, null-result record) | evidence transcripts | record | 123 `notes/criterion-5-diffw-audit.txt`, `notes/criterion-1-check.txt` | exact |
| `124-05-SUMMARY.md`-style criterion-1 table (zero re-anchor rows) | summary artifact | record | 123-05-SUMMARY "Phase annotations" section | role-match |

**No source-code analogs needed:** no `fix(124-01-a)` exists (moot per D-124-3 / research Pitfall 1); no re-anchor regex to write (measured 0). The repair-class vocabulary of 123-PATTERNS §13 applies ONLY to the A1 contingency (1–2 generic re-anchor sites if execution surprises).

## Pattern Assignments

### Pattern 1: Round-trip purity proof (D-124-2) — the 123 precedent

**Analog:** `123-05-SUMMARY.md` (Deviation 1 + Verification Results) and `123/notes/criterion-5-diffw-audit.txt` (the exhaustive reviewer-audited method, 85/85 byte-equal).

**The command shape** (from criterion-5-diffw-audit.txt:8-10):

```bash
# per file, per commit — child blob must be byte-equal to fresh prettier(parent blob)
git show <c>:<file> | npx prettier --config .prettierrc.json --stdin-filepath <file> \
  | diff - <(git show <c>:<file>)
```

**Why round-trip, not `git diff -w`** (123-05-SUMMARY:64-67, verbatim house rule):

> "Measured non-empty on the committed diff (205 hunks, 1259+/589− under `-w`) — line joins/splits survive `-w`. Identical finding to waves 2, 3, 4." → Equivalent intent: prettier(HEAD content) byte-equal to tree; stronger than `-w` emptiness because surviving byte-equality with a Prettier re-emission is impossible for any semantic edit (identifier, string literal, or behavior change).

**Reviewer's exhaustive standard** (123-REVIEW.md:68, the bar plan 01 must clear):

> "verified for whitespace purity **exhaustively, not by sample**: for every one of the 85 files, the child blob was compared byte-for-byte against a fresh Prettier 3.10.1 run (project `.prettierrc.json`) of the parent blob. **85/85 round-trip clean**"

**Apply to:** plan 01's zone-commit verify — 168 file-commits (the largest wave yet, 4th wave of the same shape), audited per file, never sampled, transcript to notes/ in the criterion-5-diffw-audit.txt header format (method statement → per-commit results → VERDICT).

---

### Pattern 2: Added-lines regex audit (D-124-6) — classification, not census

**Analog:** how 123-REVIEW.md classified the four repair commits' regex lines (§Summary, lines 70-76), plus the research census warning (124-RESEARCH.md "`.skip` anchor + census baseline", lines 116-128).

**The census anchor commands** (D-124-6, measured 3/3/3):

```bash
git grep -o '\.skip(' b4774cb1 -- test/ | wc -l          # 3 — baseline anchor
git grep -o '\.skip(' HEAD -- test/ | wc -l              # must equal 3 (compose-config ×2, export-xlsx ×1)
```

**The added-lines classification** (NOT a tree census — the census shifts 413→412 from reflow alone in `test/db-adapter.test.mjs` 13→14, `test/export-prohibition.test.mjs` 9→8, `test/static-db-audit.test.mjs` 4→3):

```bash
git diff <pre-phase-HEAD> HEAD -- test/ | grep '^+' | grep -E 'regex-like' \
  | classify: re-anchor (allowed) vs value edit (defect) vs `.*` widen (FORBIDDEN)
```

**Expected classification outcome with the measured empty list: zero added regex lines.** If execution (A1 contingency) adds one, classify against the 123 reviewer's yardsticks:

- **Allowed re-anchor** (123-REVIEW.md:72, the verbs pin): "the `\s*` repair restores 86 — the delta is exactly the reflowed dashboard GET call at src/core/api.js:718 … a genuine call site, not a comment/nested-context false match. Mutation proof (call→callRemoved drops to 85) … confirms the pin still fails on real drift." → A legitimate re-anchor has: (a) an identified reflow trigger site, (b) unchanged count semantics, (c) ideally a mutation proof the pin still bites.
- **Defect / forbidden** (123-REVIEW.md:82, WR-01 shows the line being crossed): the only 123 repair that "reduces assertion strength" (ordered-array → membership) got a WARNING finding. A `.*` widen or value edit is strictly beyond that — defect.
- **`.*` widen:** no precedent exists because none were ever allowed — the audit fails on the first one.

**Apply to:** plan 02's audit task.

---

### Pattern 3: FMT-09 milestone-wide audit (D-124-7) — classify, don't fail, the legitimate deltas

**Analog:** the invocation from D-124-7 / criterion 5's letter, plus the three sanctioned non-whitespace deltas accumulated across the milestone that the audit MUST classify as legitimate:

```bash
git diff -w b4774cb1 -- . ':!.planning'
```

**The false-positive inventory the audit must classify (all pre-existing, all sanctioned):**

1. **The 122 marker-splice line in `src/lib/timezones.js`** — commit `d48b768a fix(122-01): marker-splice gen-timezones to preserve the 87-04 hand tail (CAR-03)`. A deliberate code delta (comment/marker lines preserving the hand-maintained tail against regen), NOT a whitespace artifact. The file is otherwise a `.prettierignore` carve-out (122's `notes/measure-deltas.txt:7` measured it at 838 would-change lines before carving it out).
2. **The 123 repair commits' matching-strategy regex lines** — `fix(123-00)` verbs regex at `test/i18n-core-features.test.mjs:166` (`/call\(\s*'(\w+)'/g` — 123-05-SUMMARY:57), plus the four fix commits (167c8f4e verbs pin, 14b510ed rows 9/10, c4b9c547 row 11 comma seams, 4f3becc6) — `\s*` / `\s*,\s*` / `,?` seam tolerance edits in test/ regexes. Matching-strategy only per FMT-06; counts and messages verbatim (reviewer-verified, 123-REVIEW.md:70-76).
3. **The `fix(123-00)` regex line** (covered by #2, but the summary should cite it by commit/message name since it predates the zone commits).

**Audit verdict shape** (criterion-5-diffw-audit.txt:47-51 as template):

```
## VERDICT
whitespace/reflow only, EXCEPT the following classified legitimate deltas:
- src/lib/timezones.js marker-splice (fix(122-01), CAR-03 — sanctioned code change)
- test/ regex seam-tolerance lines (fix(123-00), fix(123-01-a..04-a) — FMT-06 matching-strategy re-anchors, counts/messages verbatim)
→ FMT-09 PROVEN; 125 inherits a proven-clean tree.
```

**Note the scope guard:** `':!.planning'` excludes the planning directory (commits/notes churn is not code); the audit runs ONCE at 124 phase end, superseding the per-commit literal `-w` check (round-trip per-commit, Pattern 1).

**Apply to:** plan 02's FMT-09 task; the verdict transcript goes to notes/.

---

### Pattern 4: Null-result evidence convention — 122's scratch proofs (Format 2)

**Analog:** `122/notes/measure-deltas.txt` — the house Format 2 transcript: a header block stating method, date, tool version, config identity; then raw measured output; then explicit no-op proofs.

**Header conventions to copy** (measure-deltas.txt:1-4):

```
# Measured prettier would-change deltas (measure-first, D-122-12)
# Measured 2026-11-29 on this tree, via `npx prettier <path> | diff - <path> | grep -c '^[<>]'`
# (read-only pipes — no --write before the .prettierignore entries existed, per RESEARCH Pitfall 1)
# prettier 3.10.1, .prettierrc.json byte-identical to b4774cb1.
```

**Key stylistic elements:** every command quoted verbatim (re-runnable); config identity asserted in the header (`.prettierrc.json` byte-identical to b4774cb1); the *absence* is proven explicitly, not implied ("No-op proof after entries: … `git status --short` empty").

**Null-result application to 124** (CONTEXT specifics, verbatim): "If the measured re-anchor count is 0 … record the null result with the scratch transcript as evidence (same discipline as 122's scratch proofs)." The empty re-anchor list is recorded as: the scratch transcript header + the suite actuals (2832/2801/31/0) + the D-124-8 sweep table (13 files, 279 tests, 0 fail) — absence proven by the runs, not asserted. Research already landed `notes/scratch-format-test-zone-measurement.txt`; the plans' summaries reference it rather than re-measure.

**Restore discipline** (from 124-RESEARCH.md:9 and 123-05-SUMMARY Task 1): after any in-place scratch format, `git checkout -- test` then verify `git status --short -- test` empty BEFORE further measurement.

**Apply to:** plan 01's measurement task and plan 02's null-result summary row.

---

### Pattern 5: One-retry flake protocol (D-124-4) — the park-family records it references

**Analog 1 — the park table rows** (121-PATTERNS.md:104-110, the WINDOWS.md:206 one-line disposition shape):

```markdown
| deviation | 118 | test/backup-scheduler.test.mjs | 197 | F1-sweep park: D-06 rows=0 transient is a sweep-side swallowed runExport throw (server.js:4147), pre-existing (5/20 A/B on original code); parked into EPIPE-class record — **CLOSED 2026-11-29 by 119-01 (SF-01/SF-02/SF-03):** ... Park record closed, not rewritten. |
```

Style elements: dates the event, cites mechanism + evidence (file:line, A/B counts), closes "closed, not rewritten" — parks close on their own evidence tier in Phase 125, never inside a mechanical zone.

**Analog 2 — the restore-overwrite record** (123-05-SUMMARY.md:84-87, "Documented flake — not a deviation, recorded per record-don't-skip"):

> **`test/restore-overwrite.test.mjs` ("the lock released" family):** failed ONCE in the first post-commit `npm test` run (2800/1), green on immediate re-run (exact baseline 2832/2801/31/0). Known park-family contention flake at `--test-concurrency=2`; src/rest reformat cannot reach server behaviour. Not "repaired"; documented.

This IS the D-124-4 one-retry protocol executed: red once → immediate re-run → green = gate passed → transcript in notes/ → explicitly "not repaired, documented".

**The protocol as executable rule for 124** (D-124-4, binding):
- Named families ONLY: `test/backup-scheduler.test.mjs:160` (D-06 skipped_overlap) and `test/restore-overwrite.test.mjs` ("lock released").
- One re-run; green = gate passed with transcript to notes/; second consecutive red = STOP, diagnose as real regression (record-don't-skip).
- ANY other failure stops immediately (no retry). Neither family fired during research's measured run — both green today.

**Apply to:** plan 01's gate task (the `npm test` step); the retry transcript lands in the same notes/ file as the gate cycle output.

---

## Shared Patterns

### Scratch discipline (every plan, every measurement)
**Source:** 124-CONTEXT.md Discretion + 123-05-SUMMARY Task 1/2 + 124-RESEARCH.md Pitfall 2.
**Apply to:** all plans.
- ALWAYS `npx prettier --write --config .prettierrc.json test` — the `--config` flag is never optional (defaults use double quotes and invalidate every measurement).
- Scratch copies under `/tmp/opencode/`; in-place scratch is always followed by `git checkout -- test` + empty-status verification.
- `.prettierrc.json` re-verified byte-identical to b4774cb1 (`git diff --exit-code b4774cb1 -- .prettierrc.json`; 123's sha256 anchor `ac7d1ee5…`).

### Record-don't-rewrite (D-124-5 and all stale figures)
**Source:** 121-PATTERNS.md:96-100 (the italic dated annotation shape: wrong value → true value → "Annotated rather than silently rewritten") and 123-05-SUMMARY:54-58.
**Apply to:** criterion-1 summary — "19" (ROADMAP estimate) and "167 files" (REQUIREMENTS, stale by 1) annotated; ROADMAP/REQUIREMENTS text never edited; verifier override if the checker flags the 2829→2832 / 19→0 deltas.

### Gate order (D-123-5 convention)
**Source:** 123-05-SUMMARY Task 2 (executed verbatim four times).
**Apply to:** plan 01's post-zone-commit verification.
```bash
node scripts/i18n-scan.mjs        # exit 0, all-zero line
npm run lint                      # exit 0
npm test                          # timeout 900; 2832/2801/31/0; D-124-4 protocol applies
git status --short                # empty
npx prettier --check .            # exit 0  ← FMT-07, FIRST time repo-wide green
npm run build                     # exit 0 (criterion 4)
# NO e2e run (D-123-7 — the one run was spent at 123's e2e zone)
```
Measured cycle wall: ≈4m55s; one cycle suffices (single content commit).

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| none | — | — | Every phase artifact maps to a 121/122/123 precedent; the re-anchor list is empty so no repair-site analogs are needed |

## Metadata

**Analog search scope:** `.planning/phases/121..124/` (PATTERNS, SUMMARY, REVIEW, notes/), `src/lib/timezones.js`, git log
**Files scanned:** ~25 planning artifacts + 2 source checks
**Pattern extraction date:** 2026-11-29
