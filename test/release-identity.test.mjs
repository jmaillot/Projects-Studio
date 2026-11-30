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
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '../package.json' with { type: 'json' };

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const lock = JSON.parse(readFileSync(path.join(REPO_ROOT, 'package-lock.json'), 'utf8'));
const changelog = readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
const firstHeading = changelog.match(/^## \[(\d+\.\d+\.\d+)\]/m);

test('release identity: package.json, package-lock (root + packages[""]) and CHANGELOG first heading agree', () => {
  assert.equal(
    pkg.version,
    '3.15.0',
    'package.json version must be 3.15.0 (REL-01, D-121-5): every shipped milestone bumps the manifest in the same session (v3.13 shipped at 3.12.0 — healed in Phase 121; v3.14 left the tag/version gap, healed at v3.15 close)',
  );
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
