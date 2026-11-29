# Pitfalls Research

**Domain:** Housekeeping / debt-closure milestone on a mature, test-pinned, template-literal-heavy SPA (`Projects Studio`, v3.14 Backlog Debt Clearance)
**Researched:** 2026-11-29
**Confidence:** HIGH — every pitfall below was reproduced against this repository's real tree, not inferred. Commands and outputs are quoted inline.

> **Scope note.** This is not a greenfield-domain survey. It answers one question: *what goes wrong when you reformat a 2,829-test codebase whose tests assert on source text, archive phase directories that belong to seven different milestones at once, and declare a flake fixed on isolated evidence?* The phase names in this document (`121`–`124`) are **proposals for the roadmapper**; v3.14 has no phases yet. Each pitfall names the phase that must own it.

---

## Headline: the "zero-risk" parts of this milestone are the risky ones

Measured on this tree at `b4774cb1`:

| Measurement | Value | Command |
|---|---|---|
| Files failing `prettier --check .` | **260** | `npx prettier --check .` |
| Changed lines a single `--write` produces | **17,108** | see §P6 |
| Tests that read source files and assert on their bytes | **113 of 200** | `grep -rl readFileSync test/*.mjs \| wc -l` |
| Line-oriented source parses that break on any re-wrap | **46 sites in 23 files** (+25 `.find(l => l.includes(…))`) | `grep -rn "split('\\\\n')" test/*.mjs \| wc -l` |
| Test assertions a blind `--write` **breaks today** | **19**, across **14 test files** (full-suite measured: 20 failures − 1 pre-existing contention flake) | see §P1 |
| Operator docs whose fenced snippets the formatter rewrites | **5 files**, incl. a YAML fragment dedented to column 0 | see §P4 |
| Phase dirs in `.planning/phases/` | **18**, spanning **7** milestones | `ls .planning/phases/` |
| Of those, already archived as byte-identical duplicates | **5** (101–105) | `diff -rq` vs `milestones/v3.6-phases/` |

The milestone's premise — "reformatted, never rewritten" implies a no-op — does not survive contact with the tree. **A blind `prettier --write .`, followed by `npm test`, produces 2829 tests / 2778 pass / 20 fail — and 19 of those 20 are caused by the reformat itself**, spread across **14 test files** (`sw-contract`, `oidc-docs`, `i18n-scan`, `governance-console`, `pwa-banner`, `export-client`, `i18n-core-features`, `mappings-client`, `backup-ftp-wiring`, `backup-smb-restore-gates`, `restore-client`, `xws-gate`, `backup-history-client`, `restore-created-by`). On top of that, `npm run build` fails at the `i18n:scan` prebuild step. That is the central pitfall; everything else is containment.

Note how unpredictable that file list is: the FTP save-path pin lives in `backup-ftp-wiring`, but the "ftp legs are byte-identical" pin lives in `backup-smb-restore-gates` — an SMB suite. No reviewer would have predicted it from either file's topic. The only reliable census is a full-suite run.

The twentieth failure is the `backup-routes` "restore upload … uploaded-<name>" contention flake firing under full-suite load — appearing, uninvited, in the very run that was measuring the reformat. That is Pitfall 8 demonstrating itself: a full-suite run on a reformatted tree cannot distinguish "I broke it" from "the family fired", which is precisely why the two problems must be sequenced, not interleaved.

---

## Critical Pitfalls

### Pitfall 1: A repo-wide `--write` silently breaks the gates it was supposed to satisfy

**What goes wrong:**
`prettier --write` is assumed to be behaviour-neutral. It is — for *runtime* behaviour. It is **not** neutral for this codebase's static gates, because several of them read source text positionally rather than semantically. Proven by copying `HEAD` to `/tmp`, running `prettier --write .` there, then running the full suite at the project's own `--test-concurrency=2`:

```
ℹ tests 2829   ℹ pass 2778   ℹ fail 20   (baseline: 0 failures)

Reformat-caused (19 leaf assertions, 5 mechanisms):
✖ sha256 of sw.js equals the Phase 48/59 contract pin — zero byte drift   ← P2
✖ the notificationclick handler registration line is present verbatim     ← (b)
✖ the push handler registration line is present verbatim                  ← (b)
✖ DEPLOY.md carries the symptom→cause table                               ← (c)
✖ the scan finds NO user-visible literal anywhere under src/              ← (a)
✖ the allow-list is EMPTY and the scan verdict … is green                 ← (a)
✖ the scanner exits 0 on the live tree today (D-07)                       ← (a)
✖ the i18n scan gate reports zero findings across the fixture lifecycle   ← (a)
✖ the roster-empty guard is keyed and carries the grant CTA               ← (d)
✖ the modal format list is xlsx, mspdi, csv …                             ← (e)
✖ main.js wires the banner through the [73-01] lazy-import block          ← (b)
✖ the HTTP verbs and the API paths are byte-identical                     ← (e) + P10
✖ CARRY-02: exactly THREE start-event emit sites carry createdBy          ← (e)
✖ ftp_enabled persists: INSERT columns/binding AND UPDATE SET …           ← (e)
✖ the ftp legs are byte-identical to their 98-04 posture                  ← (e)
✖ A.mapEditAsk/Save/Cancel stage the draft and PATCH all four…            ← (e)
✖ 95-05: the overwrite payload carries targetId + targetProjectId …       ← (e)
✖ the Run-now workspace picker renders from S.ui.backupScopes             ← (e)
✖ 90-03 → UAT round-5: the missing-blob state is a run-level WARNING      ← (e)

Pre-existing, NOT caused by the reformat (1):
✖ restore upload: a re-uploaded instance archive publishes …              ← the R-16 contention flake (P8)
```

**Nineteen of the twenty are caused by the reformat** (the twentieth is the known `backup-routes` contention flake, which is green 45/45 in isolation — see P8). They collapse into five mechanisms, each needing a different repair:

**(a) `i18n:scan` — the prebuild gate — goes red.** `node scripts/i18n-scan.mjs` on the reformatted tree:
```
i18n scan — 2 literals, 0 pending, 2 unlisted, 0 stale, 0 unresolved, 0 placeholder-mismatch, 0 dead
unlisted  src/pages/inbox.js:65  ruleDisplayName  dueReminder
unlisted  src/pages/inbox.js:65  ruleDisplayName  pastDue
i18n scan FAILED — 2 violation(s).
```
Mechanism: Prettier removes the redundant parens in
`const tName = ({ due_reminder: 'dueReminder', past_due: 'pastDue' })[first.type] || first.type;`
→ `const tName = { due_reminder: 'dueReminder', … }[first.type] || first.type;`
The object literal now **begins a statement**, so the scanner's `ruleDisplayName` positional rule (documented in the scanner header: *"it answers by POSITION, not by a lexical blacklist"*) reads two machine identifiers as display names. `i18n:scan` runs as `prebuild`/`prebuild:en`, so **`npm run build` fails**, and `.github/workflows/ci.yml` runs `format:check` → `build` → `test` in that order — the build step dies before the test step even starts.

**(b) `arrowParens: avoid` breaks verbatim call-site pins.** `self.addEventListener('push', (e) => {` → `self.addEventListener('push', e => {`, and `bannerMod().then(m => m.checkIos())` survives only if the test's regex was written paren-free. `test/sw-contract.test.mjs:86` and `test/pwa-banner.test.mjs:526` assert the *literal text*.

**(c) Markdown table padding breaks `test/oidc-docs.test.mjs:61`.** The test asserts `/\| Symptom \| Cause \| Fix \|/`. Prettier aligns table pipes to the widest cell; on the real `docs/DEPLOY.md` the exact header string disappears (`grep -c '| Symptom | Cause | Fix |'` → **0** after formatting, 189-line diff). The same file's fenced YAML snippets are also rewritten — see **P4**, which is a content regression, not just a test failure.

**(d) Argument reflow breaks single-line call-shape regexes.** `governance-console.test.mjs:181` expects `empty('users', t('…Title'), t('…Body'), \`` on one line; at `printWidth: 160` the call exceeds the width and Prettier splits it across six lines.

**(e) Line-oriented source parsing — the largest and least predictable class.** `test/export-client.test.mjs:212` does
`const formatsLine = modal.split('\n').find(l => l.includes('const FORMATS')); formatsLine.split('?')[1]` — it assumes the whole ternary fits on one physical line. Prettier wraps it, `split('?')[1]` is `undefined`, and the test dies. The tree contains **46 `split('\n')` sites across 23 test files** and **25 `.find(l => l.includes(…))` sites**. No grep can tell you which of those 71 sites will break: it depends on whether *that particular* statement crosses `printWidth: 160` after formatting. The blast radius is only knowable by running the suite.

**Why it happens:**
The suite's defensive style is *byte-pinned by design* — the project has shipped a decade of milestones whose verification story is "the assertion is byte-identical, diff-gated" (R-25, D-12 pins, "zero-diff" parks). Byte-pinning source text is exactly the property Prettier destroys. Nobody wrote those assertions expecting a formatter; the formatter arrived after them.

And the damage is **not predictable by reading**. A hand-picked batch of 8 source-scraping suites surfaced 5 failures; the full suite surfaced 19. Every additional file that reformats is another chance to hit a `split('\n')` site or a statement that crosses `printWidth: 160`. Plan for each zone's suite run to be **red on first contact**, and budget a repair pass per zone rather than assuming a clean run. The one genuinely unpredictable line — the FTP save-path pin — is in a suite nobody would have predicted from the file's topic.

**How to avoid:**
1. **Never run `--write` on the whole tree.** The milestone already plans four zone commits; make the *first* action a census (`npx prettier --list-different . > files.txt`) so the 260-file set is known and frozen before anything moves.
2. **Run the gate triple per zone, in this order:** `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test`. `prettier --check` is *not* a valid gate during the milestone (it is the thing being changed).
3. **Triage every failure into one of three buckets, explicitly, per zone:**
   - **Re-anchor** (test-side, in scope): the assertion's *intent* is unchanged, only its text-matching strategy. `split('\n').find(...)` → `slice(indexOf(…), indexOf(…))`; `(e) =>` → `e =>`; padded table regex → whitespace-tolerant `/\|\s*Symptom\s*\|\s*Cause\s*\|\s*Fix\s*\|/`.
   - **Exclude** (config-side): `sw.js`, `timezones.js` → `.prettierignore` (P2/P3).
   - **Ratify** (source-side, needs the owner): the `i18n-scan` false positive. **Prefer fixing `scripts/i18n-scan.mjs`** — it is *not* `src/`, so the milestone's "src may only be reformatted" constraint does not bind, and the scanner already owns an `isDisplayTableObject()` helper for exactly this "object literal used as a lookup table" shape. The scanner has **42 tests, all green today**; a rule fix must keep them green and add one regression case for the paren-stripped form. This is a far better answer than editing `src/pages/inbox.js` or polluting the allow-list.
4. **Never widen a regex to `.*` to make it pass.** That converts a shape assertion into a vacuous one — a silent loss of coverage disguised as a formatting fix.

**Warning signs:**
- `npm run build` fails *after* a reformat with an `i18n scan FAILED` line and a line number that looks innocent.
- A test failure whose message contains a regex source (`expected: /empty\('users', t\(…/`) — that is a shape assertion, not a logic assertion.
- `format:check` green but `build` red: you have formatted yourself into a gate failure.
- Someone proposes adding `dueReminder`/`pastDue` to `test/fixtures/i18n-pending.json` — that is **pin-laundering** of a false positive and would enshrine the scanner's positional bug.
- A test diff where an expected value changed (a number, a threshold) rather than a parsing strategy.

**Phase to address:** Phase 122 (pre-flight) discovers, buckets, and ratifies; Phase 123 (zones) enforces the gate triple and the bucket discipline. Discovery must happen *before* the first zone commit, not during.

---

### Pitfall 2: `public/sw.js` is byte-identity-pinned — a 48-line reformat costs a security contract

**What goes wrong:**
`public/sw.js` appears in Prettier's 260-file list. Reformatting it (48 lines: `(e) =>` → `e =>`, the `catch` comment moved inside the block, `waitUntil` re-wrapped) is a pure-formatting, zero-behaviour diff that nonetheless **fails three assertions** in `test/sw-contract.test.mjs`:

```
✖ sha256 of sw.js equals the Phase 48/59 contract pin — zero byte drift
✖ the notificationclick handler registration line is present verbatim
✖ the push handler registration line is present verbatim
```

The pin's failure message is itself the instruction: *"public/sw.js drifted from the Phase 48/59 contract — STOP and justify; **do NOT update the pin to make this pass**."* And `PROJECT.md`'s v2.7 decisions carry a standing ruling: *"Zero edits to `public/sw.js` — any sw.js diff is STOP-and-justify."*

**Why it happens:**
`sw.js` is a security boundary (same-origin check on `notificationclick`, T-48-03) shipped to browsers where it is cached and hard to revoke. The byte pin is the only cheap proof that the reviewed handler is the served handler. It is a 48-line file — it never needed formatting, and it sits in the "rest 30" zone, which the plan describes as the trivial leftovers. Nobody would think to look there.

**How to avoid:**
Add `public/sw.js` to `.prettierignore` **with a justification comment naming `test/sw-contract.test.mjs` and the Phase 48/59 pin**. The file is already readable at 48 lines; the reformat buys nothing and the pin is a real control. If the owner insists on formatting it, then the *only* honest path is: reformat → recompute the pin → rewrite the two verbatim-line assertions → record a dated justification in the phase report. Do not do this silently, and do not do it in the same commit as 29 other files.

**Warning signs:**
- `sw-contract` in the failure list of a zone that "only touched formatting".
- A diff that modifies `SW_HASH_PIN` without a paragraph of justification beside it.
- Any commit whose message says "chore: prettier" and whose diff touches `public/`.

**Phase to address:** Phase 122 (carve-outs) — decide and write `.prettierignore` before any zone runs. Verification: `npx prettier --check public/sw.js` reports it as ignored, and `node --test test/sw-contract.test.mjs` is 100% green.

---

### Pitfall 3: `src/lib/timezones.js` is generator-owned — formatting it creates a permanent drift loop

**What goes wrong:**
`src/lib/timezones.js` is 838 lines of Prettier churn because `scripts/gen-timezones.mjs` emits every entry as
`{ id: ${JSON.stringify(z.id)}, name: ${JSON.stringify(z.name)} }` — i.e. **double quotes** — while `.prettierrc.json` sets `singleQuote: true`. There are **419** `id: "…"` occurrences. After formatting, the file is Prettier-clean and generator-dirty.

The generator's own header states: *"Deterministic: sorted by id, stable formatting — re-running produces a byte-identical file."* It will not. The next person who runs `node scripts/gen-timezones.mjs` (the header documents this as the regeneration path, and it is the obvious move during any timezone work) silently reverts 419 lines, re-breaking `format:check` and producing a diff that looks like an unrelated regression.

**Why it happens:**
Prettier does not format the *contents* of template literals — it only formats `${…}` expressions. The generator builds its output by string concatenation from a template-literal header plus `JSON.stringify` calls, so Prettier can never reach the emitted code. A generated file and its generator must agree on style *by construction*; formatting the artifact alone guarantees disagreement.

**How to avoid:**
Two acceptable answers, pick one and record it:
- **(preferred, cheapest)** `.prettierignore` gets `src/lib/timezones.js` with a comment: *"generated by scripts/gen-timezones.mjs — formatting the artifact makes the generator drift."*
- **(better, more work)** change the generator to emit single quotes (`z.id.replace(/'/g, "\\'")` guarded, or a small `q()` helper) **and** regenerate, so artifact and generator agree. Then formatting is idempotent.

Either way: **`node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` must be a green gate** at the end of the milestone. That single command is the whole prevention.

**Warning signs:**
- A zone commit that changes a file whose first line says "Generated by".
- `format:check` passing, then failing after a routine script run.
- A 419-line diff in a file nobody edited.

**Phase to address:** Phase 122 (carve-outs / generator alignment), verified in Phase 123's per-zone gate.

---

### Pitfall 4: Documentation is not code — the formatter rewrites copy-pasteable operator snippets

**What goes wrong:**
`docs/` is in the 260-file list (`DEPLOY.md`, `POSTGRES.md`, `project-templates.md`, `notification-audit.md`, `MCP-TEMPLATE-PROMPT.md`) plus root `README.md`. Formatting Markdown is treated as inert. On this repo it is not: the docs contain **fenced code blocks that operators copy verbatim into their own files**, and Prettier reformats *inside* them.

Measured on `docs/DEPLOY.md` (189-line diff):

| Line | Before | After `--write` | Consequence |
|---|---|---|---|
| 347 | `\| Symptom \| Cause \| Fix \|` | `\| Symptom <27 spaces> \| Cause …` | **Breaks `test/oidc-docs.test.mjs:61`** (P1c) |
| 838, 855 | `*different*`, `*user's*` | `_different_`, `_user's_` | Emphasis marker swapped — semantically equal, but an unvetted content diff |
| 1464 | `- '80:80'` | `- "80:80"` | YAML quote style changed inside a Traefik compose snippet |
| **1703** | `    environment:` / `      BACKUPS_DIR: /backups` (4-space fragment) | `environment:` / `  BACKUPS_DIR: /backups` (**dedented to column 0**) | **Real regression.** §19 says *"In `docker-compose.yml`:"* and the fragment is meant to be pasted **inside a service** — the real `docker-compose.yml` has `BACKUPS_DIR:` at 6-space depth under `environment:`. Prettier's dedent produces a snippet that is invalid where the doc tells the operator to put it. |

That last row is the milestone's own claim falsified: a "formatting-only" pass silently degraded an operator-facing instruction. Nothing in the test suite covers it — the only doc assertion in the repo checks the symptom table.

**Why it happens:**
Two unexamined assumptions compound. (1) "Markdown has no behaviour, so formatting it is safe" — true for prose, false for fenced blocks that are *code the user runs*. (2) "Prettier preserves fenced code content" — false; Prettier infers the fence's language (`yaml`, `json`, `bash`) and formats it with that parser. A 4-space-indented YAML fragment has no enclosing context, so the parser reads it as a top-level mapping and normalises the indentation away.

**How to avoid:**
1. **Exclude the operator docs from the reformat**: add `docs/` and `README.md` to `.prettierignore` with the justification *"fenced snippets are copy-paste contracts; Prettier dedents YAML fragments and rewrites table pipes asserted by test/oidc-docs.test.mjs"*. The `docs/` diff is 5 files and buys nothing; the milestone's goal is `format:check` green, which exclusion also achieves.
2. If the owner wants docs formatted anyway, then **every fenced block must be reviewed by hand** against the file it is pasted into — a per-block checklist, not a skim. And the `oidc-docs` regex gets re-anchored (P5's "re-anchor not re-aim" rule).
3. **Never format a doc whose content a test asserts**, without reading that test first. `grep -rn "docs/" test/*.mjs` is a 1-second check that finds `oidc-docs.test.mjs`.

**Warning signs:**
- A docs diff where a fenced block's **first line loses leading whitespace** — that is the dedent signature.
- A docs diff touching quote characters inside a code fence.
- `*emphasis*` → `_emphasis_` anywhere.
- A doc snippet that no longer matches the real file it was copied from (`diff <(sed -n '…' docs/DEPLOY.md) docker-compose.yml` fails).

**Phase to address:** Phase 122 (carve-out decision + `.prettierignore`), verified in Phase 123's "rest" zone by a manual fenced-block review or by exclusion.

---

### Pitfall 5: Two stated rules collide — "src/ is never rewritten" vs "the suite must be green"

**What goes wrong:**
The `i18n:scan` breakage (P1a) has exactly three repairs:

| Repair | Cost | Conflicts with |
|---|---|---|
| Add the two literals to `test/fixtures/i18n-pending.json` | 1 line | **Pin-laundering.** The allow-list is documented as "the progress meter" of the i18n sweep; adding machine identifiers pollutes it and hides a scanner false positive permanently. |
| Teach the scanner that a paren-stripped object literal indexed by `[` is still a lookup table, not a display table | ~5 lines in `scripts/i18n-scan.mjs` | Nothing structural. `scripts/` is not `src/`, so the "reformat only" constraint does not bind. But it edits a gate, which needs its own evidence (42 existing scanner tests + 1 new regression case). |
| Extract `const BURST_NAMES = { due_reminder: 'dueReminder', past_due: 'pastDue' }` above the line | 1 line moved | **"`src/` may only be reformatted, never rewritten."** This is a code change in `src/`, in a milestone whose contract is zero product change. |

The trap is that a well-meaning executor takes the third option, sees the suite go green, and reports success — having silently rewritten `src/pages/inbox.js` inside a "formatting" commit, invalidating the milestone's central claim. Note the false positive is *genuine*: the scanner already has an `isDisplayTableObject()` helper for "object literal immediately followed by `[`", and it stops matching once Prettier removes the parens, because the `{` then sits at statement position. That is a scanner bug, not a source bug — which is why the fix belongs in `scripts/`.

**Why it happens:**
The milestone's constraint was written for *behaviour* ("zero product behavior change") but reads as *"no edits"*. The scanner's positional rule turns a formatting-neutral paren removal into a semantic-looking edit, so the executor must choose between two stated rules. Under time pressure, the one that makes the suite green wins.

The same collision exists on the **test** side, and it is bigger: v3.12's R-25 ruling is *"assertions unchanged, enforced by diff gates"*. But the reformat breaks 19 assertions whose failure mode is purely textual (P1b–e). Fixing them means editing assertions — which reads as a direct violation of R-25. It is not the same thing: R-25 existed so that a *behavioural* fix could not be smuggled in by weakening an assertion; here the assertion's **intent** is identical and only its text-matching strategy changes (`split('\n').find(...)` → block slice, `(e) =>` → `e =>`, padded table → whitespace-tolerant table). But that distinction must be **stated**, per zone, or the next auditor will read the diff as an R-25 violation.

**How to avoid:**
Decide **before** zone 2, in writing, as a numbered decision (the project's `D-NNN-N` convention). Recommended: **scanner-rule fix**, because it is the only option that (a) leaves `src/` byte-for-byte semantically identical, (b) does not pollute the allow-list, and (c) fixes the false positive for every future paren removal rather than this one instance. Whatever is chosen, the phase report must state: *"`src/` diff in this milestone is formatting-only; the one exception is X, ratified on <date>, reason Y."*

For the test side, ratify the mirror-image rule in the same decision: **an assertion may be re-anchored (parsing strategy) but never re-aimed (expected value, threshold, or scope)**. Concretely: `split('\n').find(l => …)` → `slice(indexOf(…), indexOf(…))` is a re-anchor; `assert.equal(a, 634)` → `assert.equal(a, 633)` is a re-aim and is out of scope. State that each test-side diff in the phase report is one or the other, with a count.

**Warning signs:**
- A zone-2 diff that removes or adds a *statement* rather than re-indenting one.
- `git diff --stat` for the src zone showing a changed line count that is not explainable by wrapping.
- The allow-list gaining an entry during a formatting milestone.
- A test diff where a numeric expectation moved.

**Phase to address:** Phase 122 (decision + scanner fix), Phase 123 zone 2 (enforcement), Phase 123 close (audit: `git diff -w` between zone commits should show only line breaks, plus the one ratified exception).

---

### Pitfall 6: 17,108 changed lines — the diff is unreviewable, so it must be un-revertable-proof instead

**What goes wrong:**
A single `prettier --write .` on this tree produces **17,108 changed lines across 260 files**:

| Zone | Changed lines | Files |
|---|---|---|
| `test/` (incl. `test/helpers/`) | **11,067** | 167 |
| `src/` | **1,745** | 43 |
| `e2e/` | **400** | 20 |
| rest (root, `docs/`, `scripts/`, `export/`, `public/`, `integrations/`) | **3,896** | 30 |
| **total** | **17,108** | **260** |

Largest single files: `server.js` **1,279** changed lines (14,152 total), `src/lib/timezones.js` **838**, `export/smb.js` **646**, `export/restore.js` **508**, `test/groups-sso.test.mjs` **462**.

Nobody reviews 17k lines. In practice reviewers do one of three things: skim, approve blind, or read the *test* diff and assume the rest. All three mean the reformat lands unverified — and a formatting-only diff is precisely where a real change hides (`git log` will show "chore: prettier" forever).

**Why it happens:**
The milestone describes the zones by *file count* ("test 167 / src 43 / e2e 20 / rest 30"), which sounds balanced. By *changed lines* the zones are wildly unbalanced — `test/` is 65% of the churn, and the "rest 30" zone contains a 14k-line server file. File count is the wrong planning unit.

**How to avoid:**
1. **Zone commits, one per zone, in an order where each is independently green** (see ordering below). Revertability comes from the commit, not the phase.
2. **Make `git diff -w --ignore-blank-lines` the review artefact**, not the raw diff. Prettier's output is whitespace-dominant; `-w` collapses the review surface to the genuinely reflowed lines. Record the `-w` line count per zone in the phase report — if zone N's `-w` diff is non-trivial, that is the review target.
3. **Split the "rest" zone.** It is not homogeneous: `server.js` (1,279 lines, the app's spine) does not belong in the same commit as `integrations/opencode/opencode.jsonc`. Either `server.js` gets its own commit, or the zone is renamed to reflect that it carries the riskiest file.
4. **No commit may mix a zone with a decision.** `.prettierignore` changes, pin updates, scanner-rule edits, and CHANGELOG/version work are all separate commits from formatting.

**Zone ordering (matters, and the obvious order is wrong):**
- Do **`src/` + `docs/` + `public/` first** — they are the ones that break tests. Landing them first means the test-zone commit can absorb the assertion updates in one pass.
- Do **`test/` last** — the test zone is where the repair for P1b/c/d lives; formatting tests before you know what breaks means reformatting them twice.
- `e2e/` anywhere (400 lines, no source-scraping pins).
- If you do `test/` first, expect two rounds of failures and a second reformat of the same files.

**Warning signs:**
- A zone commit whose `git show --stat` exceeds ~400 changed lines and is not `test/`.
- A reviewer comment of "LGTM" on a 11k-line diff — that is not a review.
- `git revert <zone>` failing to apply cleanly, or reverting more than the zone.
- Two zones in one commit "to save time".

**Phase to address:** Phase 123. Each zone = one plan task = one commit; the phase's success criterion is *"each zone commit reverts cleanly on its own AND the gate triple is green at every one of the five checkpoints."*

---

### Pitfall 7: Six milestones in one folder — and five of the "unarchived" directories are already archived

**What goes wrong:**
`.planning/phases/` holds **18** directories, not 13, and they belong to **seven** milestones:

| Range | Milestone | Target archive folder | Exists? |
|---|---|---|---|
| 101–105 | v3.6 | `milestones/v3.6-phases/` | **yes — and the dirs are byte-identical duplicates** |
| 106–108 | v3.7 | `milestones/v3.7-phases/` | no |
| 109–110 | v3.8 | `milestones/v3.8-phases/` | no |
| 111–113 | v3.9 | `milestones/v3.9-phases/` | no |
| 114–115 | v3.10 | `milestones/v3.10-phases/` | no |
| 116–117 | v3.11 | `milestones/v3.11-phases/` | no |
| 118 | v3.12 | `milestones/v3.12-phases/` | no |

`diff -rq .planning/phases/101-* .planning/milestones/v3.6-phases/101-*` reports **identical** for all five. The milestone goal says "13 unarchived phase directories" and "archive phases 106→118" — which is right about 106–118 but **silently leaves 101–105 in place**, where they will be mistaken for unarchived work in the next milestone's census and possibly copied into `v3.6-phases` a second time.

The mislabeling risk is concrete: 13 directories must be **moved** and split across **six new folders** that do not yet exist, while 5 must be **deleted**. A `git mv .planning/phases/* milestones/v3.7-phases/` gesture would file v3.6, v3.8…v3.12 work under v3.7 — and the directories carry no milestone field, only a phase number. The mapping lives only in `ROADMAP.md`'s "Phases 106–108" lines, which the same milestone is about to rewrite.

**Why it happens:**
Archiving is the last, least-loved step of every milestone; it has been skipped five times in a row, so the folder became a stack. Phase numbers are globally monotonic, which makes the stack *look* ordered and lulls the reader into thinking a range maps to a milestone. It doesn't — the boundaries are only in the roadmap text.

**How to avoid:**
1. **Derive the mapping from `ROADMAP.md` before touching anything**, and write it into the phase's `PLAN.md` as an explicit table (the one above). Do not derive it from directory listing order.
2. **Create the six destination folders first**, then `git mv` per-milestone, one commit per milestone folder (`git mv` preserves rename detection; a copy-then-delete does not, and the history becomes unattributable).
3. **Delete 101–105 as a separate, earlier commit** with the message *"phases 101–105: already archived in v3.6-phases (byte-identical) — remove duplicates"*. Verify with `diff -rq` **before** deleting, and record the verification in the summary.
4. **Fix the in-code evidence pointers in the same commit as the move.** Three test headers cite live phase paths as the R-16 evidence trail — `test/backup-routes.test.mjs:41` and `test/locale-registry-fixture.test.mjs:6` both name `.planning/phases/110-docs-test-housekeeping/110-VERIFICATION.md`, and `test/governance.test.mjs:7` names `.planning/phases/111-VERIFICATION.md`. After the archive these are dangling. Update them to the `milestones/v3.x-phases/…` paths (a comment-only edit; annotate, don't delete). A dangling evidence pointer is worse than no pointer: it reads as "the evidence was never produced".
5. **After the move, assert the invariant**: `.planning/phases/` contains exactly the phases of the in-flight milestone (v3.14 → zero, since its phases are not created yet), and every `*-phases` folder's contents match its `*-ROADMAP.md` phase range. A one-line shell check in the verification report.
6. **Fix the counts in the milestone text at close** — "13 unarchived" → "13 moved + 5 duplicates removed". The project's annotate-not-rewrite discipline (D-119-6) applies: annotate the original claim, don't quietly rewrite it.

**Warning signs:**
- `.planning/phases/` still contains a directory numbered below the current milestone's first phase after the archive commit.
- A `*-phases` folder containing a phase number outside its roadmap's range.
- Two directories with the same phase prefix anywhere under `.planning/`.
- `git log --follow` breaking on a phase file (symptom of copy+delete instead of `git mv`).
- `grep -rn "\.planning/phases/" test/` still returning hits after the archive commit.

**Phase to address:** Phase 121 (Release & Archive Bookkeeping). Verification: a listed `ls` of `.planning/phases/` + `milestones/v3.7-phases` … `v3.12-phases` in the phase report, the `diff -rq` transcript for 101–105, and a `grep` proving no test header points at a moved path.

---

### Pitfall 8: "Green ×20 in isolation" is the *expected* result of a contention flake — it is not evidence

**What goes wrong:**
The milestone's plan for the three R-16 parks is: *"reproduced ×20 in isolation; green closes the park with evidence, red documents the real cause."* For this family, **green is the null result.** The files themselves say so. From `test/backup-routes.test.mjs`'s own header:

> *"It never reproduces isolated — 110 verification: 16/16 x2 isolated green."*

…and that file is still a documented flake. From `test/locale-registry-fixture.test.mjs`:

> *"during phase 110 verification the i18n scan gate here failed under FULL-SUITE load only, and an isolated rerun was 5/5 green."*

So the historical record already contains **32 isolated-green runs of a flake that still fails in the suite**. Running 20 more and calling it closed is not new evidence; it is the same evidence, repeated, misinterpreted.

**Reproduced live during this research** (reformatted copy of `HEAD`, 2026-11-29):

```
# full suite, --test-concurrency=2, the project's own npm test command
✖ restore upload: a re-uploaded instance archive publishes as uploaded-<name> …
ℹ tests 2829   pass 2778   fail 20

# the same file, isolated, three consecutive runs
ℹ pass 15  ℹ fail 0   (run 1)
ℹ pass 15  ℹ fail 0   (run 2)
ℹ pass 15  ℹ fail 0   (run 3)
```

45/45 green in isolation, one failure in the suite — **in the same hour, on the same tree**. If the milestone's protocol ("×20 isolated; green closes the park") were applied here, this park would be closed as *fixed* while the suite still fails it. That is the failure mode in one screenshot.

The mechanism is structural, not probabilistic:
- `package.json` runs `node --test --test-concurrency=2 test/*.test.mjs` — **two test files in flight at once**. An isolated run is `--test-concurrency=1` by construction: the second party to the race is *deleted*, not avoided. You cannot observe a two-process race from a one-process run.
- `test/locale-registry-fixture.test.mjs` is not merely *sensitive* to concurrency, it **mutates global state**: it copies a fixture `xx.json` into `src/locales/` and runs a real `vite build`, because `server.js` snapshots `LOCALE_CODES = readdirSync(src/locales)` **at import time**. Its own header documents a lockfile mutex added after a cross-file race. Under full-suite load the `vite build` competes for CPU with the backup suites, and the scan gate fails. In isolation, there is no competitor and no second importer.
- The suite is CPU-bound: **4m36 real at concurrency-2** (user 7m12 + sys 54s), so "load" is the normal condition, not an anomaly.

And the gate *institutionalises* the error. `research/TEST-STABILITY.md:31` records the current tolerance:

> *"verification gates tolerate **[0, ≤1 transient]** with isolated-green proof."*

So the sequence "full suite shows 1 failure → rerun that file 20× isolated → all green → record as transient → park closed" is a *gate-compliant* path to a false closure. Nothing in the process objects.

**Why it happens:**
Isolation is the right first move for a *deterministic* bug (it shrinks the search space). The team has internalised "isolated-green ⇒ transient" from a decade of real cases, and Phase 119 reinforced it: `backup-scheduler.test.mjs:198` was declared fixed on "20/20 isolated green" **plus** a full suite — but the actual proof there was different in kind: the flake was a **missing code path** (the sweep catch swallowed the throw), proven by reading `server.js:4141-4148` and finding `rows=0`. The 20 runs corroborated; the code path convinced. Losing that distinction is the whole trap.

**How to avoid:**
1. **Classify before you measure.** For each of the three parks, answer one question first: *is there a code path that makes the failure deterministic?* Phase 119's pattern is the template — read the throwing site, find the swallowed branch, prove the failure is *unconditional* under a specific input. If such a path exists, the fix is a code change and the runs are corroboration. If no such path exists, the flake is contention by elimination, and **no number of isolated runs can close it.**
2. **Evidence hierarchy, written into the phase plan:**
   - **Tier 1 (closes a park):** a deterministic reproduction (fails reliably under a named condition) **or** a full-suite run set that is green **N times in a row at `--test-concurrency=2`** — the same configuration that failed. Recommend **N ≥ 3**, because the failure rate is low: `HOUSEKEEPING-DEBTS.md:110` notes the family "doesn't even fire reliably" (one recorded run produced 2 failures, the next produced none).
   - **Tier 2 (does not close):** isolated green, any multiple. Records as *"expected for a contention flake; carries no information"*.
   - **Tier 3 (actively misleading):** isolated green **at `--test-concurrency=1`** presented as proof. `--test-isolation=none` is worse than useless — `TEST-STABILITY.md:78` records it as *"actively harmful (locale-registry-fixture depends on process isolation)"*.
3. **Close a park only with the words that match the evidence.** "Fixed" requires Tier 1. "Documented, cause identified, unfixed" is a legitimate and honest close — and the project has shipped three milestones on exactly that posture (R-16, R-20). Do not upgrade the label because the runs came back green.
4. **Do not run the parks' evidence during the reformat.** Suite evidence taken on a tree mid-reformat is worthless — zone 3 changes 11,067 lines in `test/`. Parks are last, on the settled tree.

**Warning signs:**
- A phase report whose evidence section contains only `node --test test/<file>.test.mjs` invocations.
- The phrase "20/20 green, park closed" with no full-suite run at concurrency 2 in the same report.
- Evidence collected before the last zone commit.
- A "fixed" claim with no `file:line` pointing at the cause.
- Any proposal to add `--test-concurrency=1` or `--test-isolation=none` "to stabilise CI" — that is R-20's +60% tax (4m36 → ~7–8 min on every run) paid to hide a flake the gate already tolerates.

**Phase to address:** Phase 124 (Park Closure), and it must be **last** — after all four zones — so the full-suite evidence describes the tree that ships.

---

### Pitfall 9: The release tag that says `3.12.0` — and nothing in the repo tests release identity

**What goes wrong:**
`git tag -l` shows `v3.13`. At that tag:
- `package.json` → `"version": "3.12.0"`
- `CHANGELOG.md` top entry → `## [3.12.0] — 2026-11-29 — Test Stability & Polish`
- There is **no `3.13.0` anywhere**, and `package-lock.json` also still says `3.12.0` (two version fields: root and `packages[""]`).

So **two different annotated tags (`v3.12` and `v3.13`) both claim version 3.12.0**, and `git checkout v3.13 && cat package.json` answers the release-identity question wrongly. The tag is annotated (`git cat-file -t v3.13` → `tag`) and points at `43859394 docs(v3.13): PROJECT.md evolution + retrospective` — the *docs* commit, not an archive/version commit, which is a second deviation from the v3.5–v3.9 convention where each tag sits on `chore: archive vX.Y milestone … version bump`.

Mitigating fact, worth stating because it changes the urgency calculus: `/api/health` returns `{ ok, uptime }` only, and the `Dockerfile` stamps no version — so this is **release identity, not runtime behaviour**. Nothing breaks. That is exactly why it has survived, and exactly why it needs a gate rather than vigilance.

**Why it happens:**
Release bookkeeping is the only part of the milestone lifecycle with no test. `grep -rn "CHANGELOG\|pkg.version" test/*.mjs` → **no matches**. `dependencies.test.mjs` pins the dependency set but not the version. The step is a human remembering to edit two JSON files and prepend a Markdown section after a long verification run — the highest-friction, lowest-feedback moment in the cycle. v3.13's own closeout commit message says "archive v3.13 milestone files" and does not mention version or changelog; the omission was invisible because nothing checks.

**How to avoid:**
1. **Add the missing gate** — a ~15-line test (`test/release-identity.test.mjs`) asserting: `package.json.version === package-lock.json.version` (both fields), `CHANGELOG.md`'s first `## [` heading equals `package.json.version`, and the date is parseable. This is the durable fix; everything else is this milestone's one-off repair.
2. **Retroactive repair, decided explicitly (this is a real fork):**
   - **Option A — new commit, tag left in place.** Bump to `3.13.0`, add the CHANGELOG entry, accept that `v3.13`'s *tree* still says 3.12.0, and annotate `milestones/v3.13-ROADMAP.md` with the discrepancy. History is honest; the tag's content stays wrong forever.
   - **Option B — re-point `v3.13`** at the repair commit (`git tag -f -a v3.13`). The tag then describes a release correctly — but anyone who already fetched has a different object under the same name, and any image/artefact built from `v3.13` is now ambiguous. For a self-hosted single-maintainer repo this is defensible **only** if recorded in the phase report and the tag message.
   - Recommended: **A**, plus the gate, plus a `3.13.0` CHANGELOG entry that names the mis-tag. Cheap, honest, no rewritten history.
3. **Version bump is a three-file edit**: `package.json`, `package-lock.json` (root + `packages[""]`), `CHANGELOG.md`. The lockfile is the one everybody forgets; `npm version --no-git-tag-version` does all of `package.json`/lock correctly and is the safer tool.
4. **Ordering:** do this in Phase 121, *before* the reformat. Otherwise the reformat's 260-file diff and the version bump land in the same window and neither is attributable.

**Warning signs:**
- `git describe --tags` returning `v3.13-1-g…` while `package.json` says `3.12.0`.
- A tag whose commit subject does not contain "version bump".
- A CHANGELOG whose top heading is older than the newest tag.
- `package-lock.json` and `package.json` versions disagreeing (silent `npm ci` drift).

**Phase to address:** Phase 121 (Release & Archive Bookkeeping) — including the new `release-identity` test, so v3.14 cannot repeat it.

---

## Moderate Pitfalls

### Pitfall 10: The four pins live in three files, in two different shapes, and the milestone touches all of them

The project's standing gates are `data-a 634 / data-v 95 / data-r 64 / verbs 86`. They are asserted as:

| Pin | File(s) | Shape |
|---|---|---|
| `data-a 634` | `test/i18n-shell.test.mjs:349` **and** `test/i18n-toast.test.mjs:301` | `assert.equal(a, 634, 'data-a sites')` |
| `data-v 95` | `test/i18n-shell.test.mjs:350` **and** `test/i18n-toast.test.mjs:302` | `assert.equal(v, 95, …)` |
| `data-r 64` | `test/i18n-shell.test.mjs:351` **and** `test/i18n-toast.test.mjs:303` | `assert.equal(r, 64, …)` |
| `verbs 86` | `test/i18n-core-features.test.mjs:171` — **one file only** | `assert.equal(verbs.length, 86, 'a call site moved')` |

Two things follow, and both are traps:

**(a) The numeric pins survive the reformat; the verbs pin does not.** Measured: the data-a/data-v/data-r counters were green on the reformatted tree (the source-scrape batch ran 49/49, including *"the machine identifiers survived the wave — tree-wide data-a / data-r / data-v counts"*). But `the HTTP verbs and the API paths are byte-identical` **failed**, because it does not only count — it also asserts three literal call shapes:
```js
assert.ok(src.includes("call('GET', '/api/config')"), 'the config call moved');
assert.ok(src.includes("call('PUT', `/api/workspaces/${encodeURIComponent(slug)}`"), 'the put call moved');
assert.ok(src.includes("call('DELETE', `/api/workspaces/${encodeURIComponent(slug)}/members/"), 'the delete call moved');
```
Prettier reflows those calls across lines and all three `includes()` go false. So the **verbs pin is a re-anchor target (P5), while the three counter pins are not** — and they are not in the same file, so a "pins are fine" conclusion from `i18n-shell` would miss it.

**(b) The duplicated pairs must move together.** The `////`-annotated changelogs in `i18n-shell` and `i18n-toast` are byte-identical copies of the same rationale (D-12 "annotate same-commit" discipline). An executor who edits one and leaves the other produces two files that disagree about the same number — and the next reader cannot tell which is authoritative.

**Prevention:** treat "the pins" as a **four-row, three-file** check, not a two-file one; grep all four numbers before and after each zone (`grep -rn "634\|, 95,\|, 64,\|, 86," test/i18n-*.test.mjs`); and when the verbs pin needs a re-anchor, change only the parsing strategy — never `86`. **Phase:** 123 (per-zone verification), 124 (re-measured at close).

### Pitfall 11: `prettier` is caret-pinned, so `format:check` is not reproducible

`devDependencies` carries `"prettier": "^3.10.1"`. A caret range means a fresh `npm ci` can install a different minor with different formatting decisions, flipping `format:check` green → red on a machine that changed nothing. The milestone's entire deliverable is "`format:check` is green" — that claim must be reproducible.
**Prevention:** pin `prettier` exactly (`"3.10.1"`, no caret) in the same commit as the carve-outs, or record the resolved version in the phase report and treat a change as a reformat event. **Phase:** 122.

### Pitfall 12: Reformatting while the suite runs corrupts source

`test/i18n-scan.test.mjs:357` **writes into `src/views/table.js`** (appends a probe line, runs the scanner, restores the original in a `finally`), then asserts `fs.readFileSync(file) === original` with the message *"the probe did not restore the source file"*. A `prettier --write` running concurrently with `npm test` therefore either (a) gets its output overwritten by the probe's restore, or (b) trips that assertion. `test/locale-registry-fixture.test.mjs` similarly materialises `src/locales/xx.json` and runs `vite build`.
**Prevention:** never run `--write` while a suite is running; after any interrupted suite, `git status --short src/` must be empty before the next zone. **Phase:** 123 (execution discipline).

### Pitfall 13: Line references in the planning corpus rot the moment `server.js` moves

`WINDOWS.md` carries 13 open rows with `file` + `line` (e.g. `src/actions/actions.js:2180`, `src/pages/dashboard.js:36`), and `PROJECT.md`/`STATE.md` cite `server.js:8760`, `server.js:12681`, `server.js:4141-4148`. `server.js` alone takes **1,279** changed lines in the reformat; every one of those anchors drifts. The ledger is the milestone's own input (13 open items), so a reformat that invalidates it creates work for the next milestone.
**Prevention:** in Phase 121, convert `WINDOWS.md` line refs to symbol/function names where possible (the entries already name the test and the behaviour); where a line number must stay, annotate it `(pre-v3.14 reformat)` the way the project annotates everything else. **Phase:** 121 (before the reformat), 123 (re-verify the surviving refs).

### Pitfall 14: `.planning/` is protected from Prettier by two independent accidents

`.prettierignore` lists `.planning` **and** `.gsd` with the comment *"GSD-managed planning artifacts: written by tooling, not hand-formatted source."* Prettier also skips dot-directories by default. So `prettier --write .` today leaves **1,781 tracked planning files** untouched — including every `[correction v3.x: …]` annotation the project's annotate-not-rewrite discipline depends on. Both protections are implicit; either one being "cleaned up" (a `.prettierignore` rewrite, a `--ignore-path` override, `prettier .planning/**/*.md --write`) would reformat the entire planning corpus in one pass — unreviewable and, per D-119-6, destructive of the audit trail.
**Prevention:** treat the `.planning` line in `.prettierignore` as load-bearing; add a one-line test or a phase-report check (`npx prettier --check .planning/PROJECT.md` reports *"All matched files use Prettier code style"* because the file is **ignored**, not because it is formatted — know which). **Phase:** 122.

### Pitfall 15: Two different test-count numbers are in circulation

`STATE.md:56` says baseline **2829** (corrected at v3.13 close, with the correction annotation); `research/TEST-STABILITY.md:31,103` still says **2836**. The milestone's done-clause will cite one of them, and the wrong one makes a green suite look like 7 lost tests.
**Prevention:** Phase 121 (bookkeeping) establishes the single number by measurement (`npm test` on the pre-reformat tree) and annotates the stale reference rather than editing it silently. **Phase:** 121, re-measured at 123 close.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|---|---|---|---|
| Add scanner false positives to `test/fixtures/i18n-pending.json` | One-line green | The allow-list stops being "the progress meter"; a real bug in the positional rule is enshrined | **Never** — this is pin-laundering |
| Update `SW_HASH_PIN` to make `sw-contract` pass | Reformat lands in one pass | Discards the only proof that the reviewed service-worker handler is the served one; the test's own text forbids it | Only with a dated owner justification in the phase report |
| `git mv .planning/phases/* milestones/v3.7-phases/` in one gesture | Fast | Files seven milestones under one label; history unattributable; unfixable without a second archaeology pass | **Never** |
| Close a park on 20 isolated greens | Milestone closes on schedule | Baseline identity becomes fiction; the next milestone re-litigates it (this is R-16's fourth round) | **Never** for a contention flake; acceptable as *corroboration* of a proven code-path fix |
| One "chore: prettier" commit for all 260 files | One green `format:check` | Unreviewable, un-revertable in parts, hides any real change for the life of the repo | **Never** |
| `--test-concurrency=1` "to stabilise CI" | Flake disappears | 4m36 → ~7–8 min on every run (+60%), permanently, to hide a tolerated class | Only if a determinism gate is worth +3 min/run to the owner (R-20 says no, four times) |
| Re-point the `v3.13` tag at a repair commit | Tag content becomes correct | Two different objects under one tag name for anyone who fetched; image provenance ambiguous | Acceptable for a single-maintainer self-hosted repo **if recorded** |

---

## Integration Gotchas

The "integrations" that matter here are the CI gates and the generator seam, not external services.

| Integration | Common Mistake | Correct Approach |
|---|---|---|
| `.github/workflows/ci.yml` | Assuming `format:check` is advisory. It runs **before** `build` and `test` on every push to `main` and every PR — **CI is red today** (260 files). | Treat "make `format:check` green" as the milestone's headline deliverable, and know the step order: `lint` → `format:check` → `build` (→ `prebuild: i18n:scan`) → `test`. A reformat that trips the scanner fails at `build`, before `test` even runs. |
| `npm run build` | Forgetting that `prebuild` runs `i18n:scan`, so the i18n gate *is* a build gate. | Run `node scripts/i18n-scan.mjs` as the first post-zone command, not the last. |
| `scripts/gen-timezones.mjs` → `src/lib/timezones.js` | Formatting the artifact and leaving the generator emitting `JSON.stringify` double quotes. | Make artifact and generator agree, then gate with `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js`. |
| `test/sw-contract.test.mjs` ↔ `public/sw.js` | Treating the sha256 pin as a test to update. | The pin is a contract; exclude the file from Prettier or justify in writing. |
| `test/locale-registry-fixture.test.mjs` ↔ `src/locales/` | Running it concurrently with anything that reads `src/locales/` (including a reformat of `src/locales/*.json`, which are currently clean). | Leave `src/locales/` alone (it is not in the 260) and never run the suite during a `--write`. |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|---|---|---|---|
| Suite evidence taken mid-reformat | Green one minute, red the next, "flaky" label applied to a file you just formatted | Parks last, on the settled tree (Phase 124) | Immediately — zone 3 rewrites 11,067 lines of `test/` |
| Zone commits sized by file count | "test 167 / rest 30" looks balanced; `test/` is 65% of the churn and `server.js` alone is 1,279 lines | Size by changed lines; `git diff -w` as the review artefact | At review time, when nobody reads the diff |
| Repeated full-suite runs for park evidence | 4m36 each; N=3 runs = 14 min per park, ×3 parks | Batch the three parks' evidence into one run set, and only after Phase 123 | When evidence is collected per-park, per-attempt |
| Serialising the runner to "fix" contention | Suite 4m36 → ~7–8 min every run, forever | Keep `--test-concurrency=2`; R-20 is settled four times over | Permanently, on every CI run |

---

## The concrete carve-out set and zone plan

This is the part of the research the roadmapper should lift directly. Measured at `b4774cb1`.

### `.prettierignore` additions (Phase 122)

| Path | Why | Evidence |
|---|---|---|
| `public/sw.js` | sha256 byte-identity pin + two verbatim-line assertions; standing v2.7 ruling "zero edits to sw.js" | P2 |
| `src/lib/timezones.js` | generated by `scripts/gen-timezones.mjs`; formatting the artifact guarantees generator drift (419 lines) | P3 |
| `docs/` | fenced operator snippets are copy-paste contracts; Prettier dedents the §19 compose fragment and rewrites table pipes asserted by a test | P4 |
| `README.md` | same class as `docs/` (41-line churn, no gate benefit) | P4 |
| *(already there)* `.planning`, `.gsd` | tooling-written planning corpus + the annotate-not-rewrite audit trail | P14 |

That removes 2 of the 260 files plus the whole `docs/` group — the remaining set is the 252 code files, and `format:check` is still green.

### Zones (Phase 123) — ordered by "breaks things first"

| Order | Zone | Files | Changed lines | Why here |
|---|---|---|---|---|
| 1 | `src/` | 43 | 1,745 | The zone that breaks the most: the i18n scanner (4 assertions) plus a large share of the 19. Land it while `test/` is still unfrozen so the repairs go in with it. |
| 2 | `e2e/` | 20 | 400 | No unit test scrapes e2e sources; safe, and it de-risks the milestone early. |
| 3a | `server.js` **alone** | 1 | 1,279 | The app's spine, 14,152 lines. It must not share a commit with 24 unrelated files — this is the single riskiest file in the milestone. |
| 3b | `rest` remainder (`export/`, `scripts/`, `mailer.js`, `mcp.js`, `groups.js`, `domains.js`, `db-adapter.mjs`, `vite.config.js`, `eslint.config.js`, `webhook-ssrf.js`, `search-terms.mjs`, `integrations/`) | 24 | ~2,600 | Heterogeneous leftovers; safe once `server.js` has landed separately. |
| 4 | `test/` | 167 | 11,067 | Last, because the repairs from zones 1–3b live here. Formatting tests first means formatting them twice. |

Per-zone gate, in this order, all four green before the commit: `node scripts/i18n-scan.mjs` → `npm run lint` → `npm test` → `git status --short` (empty, proving the suite restored its probes).

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Reformatting `public/sw.js` and updating the sha256 pin to match | The only mechanical proof that the reviewed `notificationclick` same-origin check (T-48-03) is the *served* handler is destroyed; a future silent change to `sw.js` would be indistinguishable from a formatting diff | Exclude from Prettier (P2); the pin's own message says do not update it |
| Using `--write` as a way to "fix" a gate failure | Every gate in this repo is text-based; laundering a failing assertion into a formatting change is indistinguishable from an intentional weakening | `git diff -w` review per zone; no zone commit may touch an assertion's *semantics* |
| Adding literals to `i18n-pending.json` to pass the scanner | The allow-list is the i18n sweep's progress meter; polluting it hides unextracted user-visible strings | Fix the rule or ratify the rewrite (P5) |
| Re-pointing an annotated release tag | Two artefacts under one version label; supply-chain provenance for a self-hosted image becomes ambiguous | Prefer a forward-fix commit + annotation; if re-pointing, record it |

---

## "Looks Done But Isn't" Checklist

- [ ] **`format:check` green:** verify `npx prettier --check .` exits 0 **and** that every `.prettierignore` addition is justified in a comment — diff `.prettierignore` against `HEAD~` and count the new lines.
- [ ] **Reformat is behaviour-neutral:** `git diff -w` per zone reviewed; the only non-whitespace hunks are the ratified P5 exception and the P1b–e test-assertion **re-anchors** (no expected *value* moved).
- [ ] **Docs unbroken:** if `docs/` was formatted, every fenced block still matches the file it is pasted into — specifically `docs/DEPLOY.md` §19's `environment:`/`BACKUPS_DIR:` fragment must still nest under a service (compare against `docker-compose.yml:80`), and `grep -c '| Symptom | Cause | Fix |' docs/DEPLOY.md` → 1.
- [ ] **Scanner gate:** `node scripts/i18n-scan.mjs` exits 0, and `test/fixtures/i18n-pending.json` is still empty.
- [ ] **Generator agreement:** `node scripts/gen-timezones.mjs && git diff --exit-code src/lib/timezones.js` exits 0.
- [ ] **Service worker:** `node --test test/sw-contract.test.mjs` 100% green, and `SW_HASH_PIN` unchanged.
- [ ] **Suite identity:** `npm test` at `--test-concurrency=2` reports **2829 tests / 0 documented failures**, and the number matches the one recorded in Phase 121 (not the stale 2836).
- [ ] **Pins:** `data-a 634 / data-v 95 / data-r 64` unchanged **in both** `i18n-shell` and `i18n-toast` (same-commit annotations, byte-identical), and `verbs 86` unchanged in `i18n-core-features` — a **four-row, three-file** check, not two.
- [ ] **Archive integrity:** `.planning/phases/` contains no directory numbered below v3.14's first phase; `v3.7-phases` … `v3.12-phases` each contain exactly their roadmap's range; 101–105 deleted after a recorded `diff -rq`; no test header points at a moved path.
- [ ] **Release identity:** `package.json`, `package-lock.json` (both fields), and the first `CHANGELOG.md` heading agree, and a test asserts it.
- [ ] **Park closure:** each of the three parks is closed by Tier-1 evidence (P8), or explicitly closed as *"documented, cause identified, unfixed"* — never by isolated green alone.
- [ ] **Bookkeeping:** `milestone.lock` (currently phase 100, stale pid) and `state.json` (`next: /gsd:discuss-phase`, "Project initialized") agree with the real milestone state.

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---|---|---|
| Blind `--write` landed in one commit | **HIGH** | `git revert <commit>`; the four gates are known, so re-plan as four zones; nothing is lost but a day |
| `sw.js` reformatted + pin updated silently | **MEDIUM** | Restore `sw.js` from the parent commit, recompute the pin, and record the incident — the pin was doing its job |
| `i18n-pending.json` polluted | **LOW** | Remove the entries, fix the rule; re-run `i18n-scan` |
| `src/` rewritten under the guise of formatting | **HIGH** | `git diff -w` the src zone against the parent; any semantic hunk is reverted and re-proposed as its own ratified change |
| Phase dirs moved to the wrong milestone folder | **MEDIUM** | `git log --follow` still resolves if `git mv` was used; re-move per the roadmap table; if copy+delete was used, restore from the parent commit and redo with `git mv` |
| Park closed on isolated green, later fails in CI | **MEDIUM** | Reopen as R-16 round five; this is the known cost of the false close, and it is why P8 exists |
| Docs formatted, snippet dedented, operator pastes it | **LOW–MEDIUM** | Restore the fenced block from the parent commit; re-nest it against the real `docker-compose.yml`; add `docs/` to `.prettierignore` |
| Tag re-pointed and someone built from it | **LOW–MEDIUM** | Annotate the tag message with the date of the re-point; publish the correction in CHANGELOG 3.13.0 |

---

## Pitfall-to-Phase Mapping

Proposed phase shape (v3.14 currently has **zero** phases; numbers continue from 120):

| # | Phase | Owns | Why this order |
|---|---|---|---|
| **121** | Release & Archive Bookkeeping | P7, P9, P13 (prep), P15 | Independent of all code; fixes release identity *before* any churn so the reformat is attributable to 3.14; establishes the one true test count and the roadmap→folder mapping |
| **122** | Prettier Carve-Outs & Gate Repair (pre-flight) | P2, P3, P4, P11, P14, P5 (decision) | Defines the file set the zones may touch and resolves the scanner/generator/service-worker conflicts **before** anything is formatted. Without this, zone 1 is a guess |
| **123** | Prettier Zones (5 commits: src → e2e → server.js → rest → test) | P1, P5 (enforcement), P6, P10, P12 | The only phase that writes; ordered so the breaking zone lands while the test zone is still unfrozen |
| **124** | Park Closure on Full-Suite Evidence | P8 | Must be **last**: full-suite evidence describes the shipped tree. Running it before Phase 123 guarantees re-litigation |

| Pitfall | Prevention Phase | Verification |
|---|---|---|
| P1 blind `--write` breaks gates | 122 (census + bucket), 123 (gate triple) | `i18n-scan` exit 0, `npm run build` green, all 19 named tests green |
| P2 `sw.js` byte pin | 122 | `SW_HASH_PIN` unchanged; `sw-contract` 100% |
| P3 generator drift | 122 | `gen-timezones.mjs && git diff --exit-code` |
| P4 docs snippet regression | 122 (exclusion) | docs excluded, or every fenced block reviewed + §19 snippet still nests under a service |
| P5 rewrite-under-formatting | 122 (ratify), 123 (audit) | `git diff -w` per zone shows only the ratified exception; no expected *value* moved |
| P6 unreviewable diff | 123 | `git diff -w --stat` recorded per zone; each zone reverts alone |
| P7 archive mislabeling | 121 | `ls` transcript + `diff -rq` for 101–105 + range check per folder + no test header points at a moved path |
| P8 isolated-green closure | 124 | 3× full suite at concurrency 2, or a named deterministic repro with a `file:line` |
| P9 stale release tag | 121 | `release-identity.test.mjs` green; tag annotated |
| P10 duplicated pins | 123 | four numbers across three files grepped before and after each zone (634/95/64/86) |
| P11 caret-pinned prettier | 122 | exact pin in `package.json` |
| P12 concurrent write/test | 123 | `git status --short src/` empty between zones |
| P13 line-ref rot | 121, 123 | `WINDOWS.md` rows resolve by symbol, not line |
| P14 `.planning` ignore | 122 | `.prettierignore` diff shows only the intended additions |
| P15 count drift | 121 | one number, one place, re-measured at 123 close |

---

## Sources

All findings reproduced against this repository at `b4774cb1` on 2026-11-29 (confidence HIGH — direct measurement, not documentation):

- `npx prettier --check .` → **260 files**; `--list-different` grouped by zone (test 160 + test/helpers 7, src 43, e2e 20, rest 30).
- Prettier 3.x applied to a `git archive HEAD` copy at `/tmp/gr8r-copy`, then the project's own command `node --test --test-concurrency=2 test/*.test.mjs` → **2829 tests / 2778 pass / 20 fail**, 19 attributable to the reformat, 1 the pre-existing `backup-routes` contention flake.
- The same file (`test/backup-routes.test.mjs`) isolated ×3 on the same reformatted tree → **15/15 pass each run** (45/45 total) — the P8 demonstration.
- A targeted batch on the reformatted tree (`i18n-shell`, `i18n-toast`, `activity-verbs`, `client-surfaces`) → **49/49 green**, proving the data-a/data-v/data-r pins survive formatting.
- `node scripts/i18n-scan.mjs` on the reformatted tree → `2 unlisted` at `src/pages/inbox.js:65` (`ruleDisplayName`), non-zero exit; the same scanner is **42/42 green** on the unformatted tree.
- `.prettierrc.json` (`printWidth 160`, `singleQuote`, `trailingComma: all`, `arrowParens: avoid`) vs `public/sw.js` / `src/lib/timezones.js` / `docs/DEPLOY.md`, verified by `diff -u` (incl. the `    environment:` → `environment:` dedent at `docs/DEPLOY.md:1703` vs the 6-space depth in `docker-compose.yml:80`).
- `scripts/gen-timezones.mjs` (HEADER + `JSON.stringify` emitter, "re-running produces a byte-identical file") vs `src/lib/timezones.js` (419 `id: "…"`).
- `test/sw-contract.test.mjs:72-77` (sha256 pin + "do NOT update the pin"), `:86` (verbatim registration line).
- `test/oidc-docs.test.mjs:61` (table header regex), `test/governance-console.test.mjs:181` (single-line `empty()` regex), `test/pwa-banner.test.mjs:526` (`.then(m => …)` shape), `test/export-client.test.mjs:212` (`split('\n').find(...)` line parse).
- `test/i18n-scan.test.mjs:349-364` (probe writes `src/views/table.js` and restores it), `test/locale-registry-fixture.test.mjs:1-35` (known-flake header, `xx.json` fixture, `vite build`, import-time `LOCALE_CODES` snapshot).
- `test/backup-routes.test.mjs:31-45` ("never reproduces isolated — 16/16 x2 isolated green"), `test/governance.test.mjs:242`, `package.json` `"test": "node --test --test-concurrency=2 test/*.test.mjs"`.
- `.planning/research/TEST-STABILITY.md:31,78,103` (`[0, ≤1 transient]` tolerance; `--test-isolation=none` harmful; 4m36 vs +60%).
- `.planning/research/HOUSEKEEPING-DEBTS.md:11,15,71,104,110` (R-16 family correction; serialization trade-off table).
- `.planning/PROJECT.md` v2.7 decisions (`Zero edits to public/sw.js`), v3.13 decisions D-119-6 (annotate-not-rewrite), `STATE.md:56` (baseline 2829 + the correction annotation).
- `.github/workflows/ci.yml` (step order: `lint` → `format:check` → `build` → `test`).
- `git tag -n1 v3.13`; `git show v3.13:package.json` → `3.12.0`; `git show v3.13:CHANGELOG.md` → top heading `3.12.0`; `git show v3.12:package.json` → `3.12.0`; `git cat-file -t v3.13` → `tag`.
- `.planning/phases/` (18 dirs, 7 milestones) vs `.planning/milestones/*-phases` (24 folders, **no** `v3.7`–`v3.12`); `diff -rq` on 101–105 → identical to `v3.6-phases`.
- `.planning/WINDOWS.md` (13 open rows with `file`+`line`), `.planning/milestone.lock` (phase 100, stale pid), `.planning/state.json` (`next: /gsd:discuss-phase`).
- `.prettierignore` (`.planning`, `.gsd`, `dist`, `node_modules`, `package-lock.json`); `git ls-files .planning | wc -l` → 1781.
- `grep -rl readFileSync test/*.mjs | wc -l` → 113; `grep -rn "split('\\\\n')" test/*.mjs` → 46 sites / 23 files; `grep -rn "\.find(l => l\.includes"` → 25 sites.

---

*Pitfalls research for: v3.14 Backlog Debt Clearance (housekeeping/debt-closure on a mature, test-pinned SPA)*
*Researched: 2026-11-29*
