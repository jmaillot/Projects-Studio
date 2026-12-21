/* =====================================================================
   test: release identity — the four version surfaces must agree
   (REL-01..03, Phase 121; D-121-4 commit 2, D-121-5 bump mechanics).

   WHY load-bearing: v3.13 shipped with code tagged v3.13 while
   package.json still read 3.12.0 and package-lock.json carried a
   3.6.0 / 3.12.0 split-brain (root vs packages[""] had diverged), and
   CHANGELOG.md had no entry at all — the repo's account of what
   shipped was false. Phase 121 healed the triple via
   `npm version 3.13.0 --no-git-tag-version` (D-121-5, which writes
   both lockfile fields, avoiding the split-brain class) and added the
   retroactive CHANGELOG entry (D-121-4 commit 1). This gate asserts
   equality across all four surfaces — package.json version, lockfile
   root version, lockfile packages[""].version, CHANGELOG first `## [`
   heading — with decision-cited failures. Disprovability is proven by
   recorded single-field mutation red runs, not assumed (SC 2, T-121-01).

   Zero dependencies: node: builtins + package.json only.
   ===================================================================== */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '../package.json' with { type: 'json' };

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const lock = JSON.parse(readFileSync(path.join(REPO_ROOT, 'package-lock.json'), 'utf8'));
const changelog = readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
const firstHeading = changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m);

test('REL-01: the manifest assertion message derives from the version under test (no stale literal)', () => {
  assert.equal(
    rel01Message('9.9.9'),
    'package.json version must be 9.9.9 (REL-01, D-121-5): every shipped milestone bumps the manifest in the same session',
    'the message must interpolate the version under test',
  );
  assert.doesNotMatch(rel01Message('9.9.9'), /3\.29\.12/, 'the message must never carry a stale hardcoded version literal');
});

/* ---------------------------------------------------------------------
   Release history (moved out of the operator-facing failure message —
   196-REVIEW WR-01: the message is derived from the version under test
   via rel01Message(); the historical record lives here as a comment).

   v3.13 shipped at 3.12.0 — healed in Phase 121; v3.14 left the
   tag/version gap, healed at v3.15 close; v3.24.2 healed post-161 ship;
   v3.24.5 healed post-163 bump; v3.25.0 set at the Phase 165 close;
   v3.25.4 healed the v3.25.3 manifest-only bump; v3.25.9 carries the
   Phase 167 qualification closure; v3.25.10 carries the Phase 168
   review-fix waves; v3.26.0 closes the v3.26 Fix the Candidates
   milestone — phases 168–170: qualify-instrument review fixes, webhook
   timing-safe gate, broken-windows closure, integrated qualification
   re-freeze; v3.26.1 carries the post-release 170-REVIEW info fixes
   IN-01/IN-02 — HARD-01 pin comment-shape exclusion + coarse-count
   backstop; v3.26.2 carries the Phase 171 carried-work discharge (todo
   134 record, PROC-01 tagging-rule scope, PROC-02 eslint attestation,
   PROC-03 wiki-debt adjudication, ADM-01 admission evidence walk) —
   zero product bytes; v3.27.0 closes the v3.27 Everything Carried
   milestone (phases 171–175); v3.28.0 closes the v3.28 Zero Open
   milestone (phases 176–178); v3.29.x closes the security campaign —
   phases 179–183 (SEC-01..05, everything fixed, no backlog) plus the
   audit one-shot hygiene fixes; v3.29.4 carries the phase 184 residue
   hardening (182 WR-02 symlink GET, 181 IN-02 in-tx tier re-check, 182
   IN-02 post-commit logo capture, IN-01 dedup); v3.29.6 carries phase
   185 MCP residual gates (MED-01 archived-workspace freeze, MED-02
   projection redaction, MED-03 session/key caps + tooManyKeys) plus the
   CI hygiene fixes (prettier, release-identity sync); v3.29.10 heals the
   v3.29.9 manifest-only bump (phase 187 gap closure shipped tagged but
   bumped only package.json); v3.29.11 carries the phase 187 e2e fixture
   parity (MED-06 verified-operator seed in the Playwright harnesses);
   v3.29.12 keeps the e2e wrapper fail-closed in staged roots (lazy seed
   import + wiki stage allowlist); v3.29.13 closes the phase 188
   push/email hygiene phase (SEC-09 — MED-07 test-route budget/cap/
   deadline, MED-08 sender identity, LOW-05 uniform response/no oracle,
   LOW-06 detached fan-out, LOW-07 SSRF screening behind the workspace
   gate with deny-list + fail-closed DNS seam, LOW-08 email claim lease,
   review-warning sweep); v3.29.14 heals the v3.29.13 CI build job
   (no-useless-assignment lint error in the WR-02 boot-gate test —
   test-only, docker-publish itself succeeded); v3.30.0 closes the
   v3.30 SEC-06+ Medium/Low Campaign (phases 185–190): 20/20 confirmed
   findings fixed, F15/F17 in-transaction and shared-predicate fixes,
   188 WR-01/02/03 + D-08 UI sweep, semgrep auto re-sweep triaged,
   integrated gate green at the measured candidate; v3.30.1 carries the
   phase-190 gap closure (CR-01, CR-02, WR-01..03, IN-01, IN-02 fixed by
   plans 190-09..190-12; 190-VERIFICATION gaps closed); v3.30.2 carries
   the phase-190 review round 2 fixes (CR-03, CR-04, WR-04, IN-03, IN-04,
   IN-05, CR-05, IN-06 fixed by plans 190-15, 190-16, 190-18); v3.31.0
   closes the Needs-Validation Verdicts milestone (phases 191–196):
   NV1–NV8 fixed red-first with named tests, 26 CI action refs pinned to
   40-hex SHAs, 195 review findings fixed, integrated gate green at the
   measured candidate; v3.31.1 carries the 196-REVIEW gap-closure fixes
   (WR-01..WR-03, IN-01, IN-02 fixed by plan 196-05; the v3.31.0 tag is
   immutable, so code-bearing fixes ship as a follow-up patch release);
   v3.31.2 carries the incremental 196-REVIEW WR-04 fix by plan 196-08 —
   the pin-guard scanner recognizes whitespace-before-colon and quoted
   uses/run/script keys (flow-mapping limitation documented, not
   enforced); the v3.31.0 and v3.31.1 tags are immutable; v3.31.3 ships
   the v3.31 residual debt pass + milestone archive + 2026-12-20 one-shot
   knip/semgrep audit triage (0 new findings); the v3.31.0–v3.31.2 tags
   remain immutable; v3.31.4 is a CI heal in the time-timer e2e fixture
   (grant the member edit access required by the phase-189 timer write
   gate; test-only, zero product bytes); the v3.31.0–v3.31.3 tags remain
   immutable; v3.31.5 closes the run-2 security audit (18 confirmed
   findings + 8 needs-validation leads fixed with regression pins);
   v3.31.6 carries the WR-14/WR-15 fixture coverage rebound, the run-2
   disposition ledger and the post-fix one-shot semgrep/knip triage;
   v3.31.7 fixes the D89-01 restore flake at its root (instance backups
   no longer copy live SQLite engine files, so the server's POSIX locks
   on projects.db/-wal/-shm are never dropped); the v3.31.0–v3.31.6 tags
   remain immutable.
   --------------------------------------------------------------------- */

const EXPECTED_VERSION = '3.31.7';

function rel01Message(expected) {
  return `package.json version must be ${expected} (REL-01, D-121-5): every shipped milestone bumps the manifest in the same session`;
}

test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(pkg.version, EXPECTED_VERSION, rel01Message(EXPECTED_VERSION));
  assert.equal(
    lock.version,
    pkg.version,
    'package-lock.json root version must equal package.json version (REL-02, D-121-4): the pre-existing split-brain (root 3.12.0 vs packages[""] 3.6.0) is exactly what this assertion catches',
  );
  assert.equal(
    lock.packages[''].version,
    pkg.version,
    'package-lock.json packages[""].version must equal package.json version (REL-02, D-121-5): the lockfile split-brain class (3.6.0 vs 3.12.0) must never reappear — always bump via npm version',
  );
  assert.ok(firstHeading, 'CHANGELOG.md has no `## [x.y.z]` heading (REL-01, D-121-4): v3.13 shipped with no entry at all');
  assert.equal(
    firstHeading[1],
    pkg.version,
    'CHANGELOG.md first heading version must equal package.json version (REL-03, D-121-4): the shipped release record and the manifests must tell the same story',
  );
});

/* ---------------------------------------------------------------------
   CHANGELOG link integrity, EVERY section (not just the newest).

   WHY this exists: the [3.16.0] entry wrote its three "Full detail" links
   as `milestones/v3.16-ROADMAP.md`, `milestones/v3.16-REQUIREMENTS.md` and
   `v3.16-MILESTONE-AUDIT.md` — paths that would be correct if CHANGELOG.md
   sat inside `.planning/`, which it does not. All three resolved to nothing
   for a day. The artifacts were present the whole time, one directory down.

   It survived because WIKI-15's fence checks link resolution in the
   `[3.17.0]` section ONLY, so a break in any older section is invisible.
   A release record whose detail links 404 is the same defect class this
   file was created for: the account of what shipped must be true, and a
   link that opens nothing is a false statement about where the evidence is.

   Every relative target must resolve from the repository root, because that
   is where CHANGELOG.md lives. Anchors are stripped (the file, not the
   fragment, is what can go missing). Failures are collected and reported
   together, so a sweep reports every broken link rather than the first.
   --------------------------------------------------------------------- */
test('release identity: every relative link in every CHANGELOG section resolves from the repo root', () => {
  /* `[text](target)`; skip absolute URLs, mailto and pure in-page anchors. */
  const targets = [...changelog.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)]
    .map(m => m[1].trim())
    .filter(t => !/^(?:https?:|mailto:|#)/.test(t))
    .map(t => t.split('#')[0])
    .filter(Boolean);

  /* A regex that stopped matching would otherwise make this test vacuous. */
  assert.ok(targets.length > 0, 'the sweep found no relative links in CHANGELOG.md — the extractor is broken, not the file');

  const missing = targets.filter(t => !existsSync(path.resolve(REPO_ROOT, t)));
  assert.deepEqual(
    missing,
    [],
    `CHANGELOG.md relative links must resolve from the repository root (it lives at the root, not in .planning/) — broken: ${missing.join(', ')}`,
  );
});
