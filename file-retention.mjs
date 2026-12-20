/* Upload retention helpers (Phase 189, MED-09) — the pure filesystem logic
   behind bounded upload retention, extracted from server.js so tests import
   it without booting the server (server.js opens its DB and listens on
   import — the tz.js / pass-token.mjs root-module pattern). Zero runtime
   deps.

   D-01: an orphan = a binary in DATA_DIR/files whose id appears in NO
   stored workspace doc's data.files set and whose mtime age exceeds the
   FIXED 24h grace (no env knob by decision — the sweep stays
   test-injectable via { nowMs, graceMs } options, the sweepAbandonedTimers
   precedent). Every live reference survives regardless of age;
   legacy/unprefixed ids follow the same referenced-or-older-than-grace rule.
   D-03: the workspace-delete purge selects ONLY exact uploadTag matches
   through the tagged-upload regex — never uploadOwnedBy, whose legacy
   allowance would delete foreign unprefixed binaries; legacy ids are left
   to the reaper.

   Unlink discipline (the uploadBinary precedent, server.js:16034-16042):
   ENOENT is silent success (idempotent removal); any other failure is
   reported through the caller's warn callback as basename + errno only —
   never an absolute path, never err.message. Neither helper ever throws
   out of the sweep. */
import fs from 'node:fs';
import path from 'node:path';

/* The fixed 24h orphan grace (D-01) — the sweep's default window AND the
   boot interval's tick period. No env knob by decision. */
export const ORPHAN_GRACE_MS = 24 * 3600 * 1000;

/* The safe-id shape the doc-PUT unlink loop already enforces
   (server.js:14248) — every enumerated name is gated before any unlink. */
const SAFE_ID_RE = /^[A-Za-z0-9_-]+$/;

/* Mirror of server.js UPLOAD_ID_RE (server.js:1343): <16-hex tag>_<36
   uuid-shaped suffix>. The delete purge matches through this regex only. */
const TAGGED_UPLOAD_RE = /^([0-9a-f]{16})_[0-9a-f-]{36}$/;

/* D-01/Pitfall 5: the reference set is the union of data.files[].id across
   ALL stored workspace docs — only string ids count; missing files arrays
   and non-string ids mean "no reference", never an error. A malformed doc
   string throws (JSON.parse) — Pitfall 4: a corrupt doc means UNKNOWN
   references, not "no references", so the caller must abort the sweep
   fail-closed rather than reap on an incomplete reference set. */
export function collectReferencedFileIds(docJsonStrings) {
  const ids = new Set();
  for (const docJson of docJsonStrings) {
    const doc = JSON.parse(docJson);
    const files = doc?.data?.files;
    if (!Array.isArray(files)) continue;
    for (const f of files) if (typeof f?.id === 'string') ids.add(f.id);
  }
  return ids;
}

/* Synchronous orphan sweep over one flat files dir. Returns
   { removed, failed } and never throws: a missing/unreadable filesDir is
   zero files; unstatable or non-regular entries are skipped (a stat
   failure warns with the bare name + errno — never unlink what you cannot
   age, Pitfall 5); a referenced id is kept regardless of age; an
   unreferenced entry is kept while nowMs - mtimeMs <= graceMs (strictly
   past the grace is reaped); unlinkSync is best-effort (ENOENT silent and
   uncounted, any other error warns basename + errno and counts failed;
   a missing or non-Set referencedIds fails CLOSED — zero removals, one
   warn; ENOENT on the dir itself stays silent, any other readdir failure
   warns basename + errno — retention must never stop invisibly). */
export function sweepOrphanFiles({ filesDir, referencedIds, nowMs = Date.now(), graceMs = ORPHAN_GRACE_MS, warn = () => {}, onRemove = null } = {}) {
  /* Fail closed on a missing/non-Set referencedIds: an empty-set default
     would reap every past-grace file. Zero removals, one warn, no throw. */
  if (!referencedIds || typeof referencedIds.has !== 'function') {
    warn('', 'invalid-referenced-ids');
    return { removed: 0, failed: 0 };
  }
  let removed = 0;
  let failed = 0;
  let names;
  try {
    names = fs.readdirSync(filesDir);
  } catch (err) {
    /* ENOENT is benign (missing dir → zero files); any other readdir
       failure (EACCES/EIO …) must surface or retention stops silently. */
    if (err?.code !== 'ENOENT') warn(path.basename(String(filesDir)), err?.code || 'unknown');
    return { removed, failed }; // enumerate only, never throw (T-189-02)
  }
  for (const name of names) {
    if (typeof name !== 'string' || !SAFE_ID_RE.test(name)) continue;
    const file = path.join(filesDir, name);
    if (path.dirname(file) !== filesDir) continue; // containment gate (T-189-02)
    let mtimeMs;
    try {
      const st = fs.lstatSync(file);
      if (!st.isFile()) continue; // non-regular entry (dir, symlink, …) — never touched
      mtimeMs = st.mtimeMs;
    } catch (err) {
      warn(name, err?.code || 'unknown'); // unstatable → skipped, never unlinked or counted
      continue;
    }
    if (referencedIds.has(name)) continue; // a live reference survives regardless of age
    if (nowMs - mtimeMs <= graceMs) continue; // within the grace window
    try {
      fs.unlinkSync(file);
      removed += 1;
      if (typeof onRemove === 'function') {
        try {
          onRemove(name);
        } catch {
          /* best-effort bookkeeping hook — never breaks the sweep */
        }
      }
    } catch (err) {
      if (err?.code === 'ENOENT') continue; // silent success — idempotent removal
      warn(name, err?.code || 'unknown');
      failed += 1;
    }
  }
  return { removed, failed };
}

/* D-03: post-commit binary purge for one deleted workspace — unlinks every
   entry whose tagged-upload id matches exactly `tag` (uploadTag(wsId)).
   NEVER an unprefixed/legacy allowance (uploadOwnedBy returns true for
   legacy ids and would delete foreign binaries): legacy/unprefixed files
   are left to the reaper. Same gates and unlink discipline as the sweep;
   returns { removed, failed }; never throws. */
export function purgeWorkspaceFiles({ filesDir, tag, warn = () => {} } = {}) {
  let removed = 0;
  let failed = 0;
  let names;
  try {
    names = fs.readdirSync(filesDir);
  } catch (err) {
    /* Same readdir discipline as the sweep: ENOENT silent, anything else
       warns basename + errno — the purge must never fail invisibly. */
    if (err?.code !== 'ENOENT') warn(path.basename(String(filesDir)), err?.code || 'unknown');
    return { removed, failed }; // missing dir → zero matches, never throw
  }
  for (const name of names) {
    if (typeof name !== 'string' || !SAFE_ID_RE.test(name)) continue;
    const file = path.join(filesDir, name);
    if (path.dirname(file) !== filesDir) continue; // containment gate
    const m = TAGGED_UPLOAD_RE.exec(name);
    if (!m || m[1] !== tag) continue; // exact tag match only — no legacy allowance
    let regular;
    try {
      regular = fs.lstatSync(file).isFile();
    } catch (err) {
      warn(name, err?.code || 'unknown');
      continue;
    }
    if (!regular) continue;
    try {
      fs.unlinkSync(file);
      removed += 1;
    } catch (err) {
      if (err?.code === 'ENOENT') continue;
      warn(name, err?.code || 'unknown');
      failed += 1;
    }
  }
  return { removed, failed };
}

/* F9 (run-2 audit server.js:handleUpload.files-unbounded-retention): measure
   the aggregate stored bytes/count of one workspace's tagged uploads in the
   flat files dir. Returns null on an unexpected readdir failure so the
   caller fails CLOSED (quota unknown → refuse the upload); a missing dir is
   zero usage. Same safe-id / exact-tag / regular-file gates as the purge. */
export function measureTaggedUploads({ filesDir, tag, warn = () => {} } = {}) {
  let names;
  try {
    names = fs.readdirSync(filesDir);
  } catch (err) {
    if (err?.code === 'ENOENT') return { count: 0, bytes: 0 };
    warn(path.basename(String(filesDir)), err?.code || 'unknown');
    return null;
  }
  let count = 0;
  let bytes = 0;
  for (const name of names) {
    if (typeof name !== 'string' || !SAFE_ID_RE.test(name)) continue;
    const m = TAGGED_UPLOAD_RE.exec(name);
    if (!m || m[1] !== tag) continue;
    const file = path.join(filesDir, name);
    if (path.dirname(file) !== filesDir) continue;
    try {
      const st = fs.lstatSync(file);
      if (!st.isFile()) continue;
      count += 1;
      bytes += st.size;
    } catch (err) {
      warn(name, err?.code || 'unknown');
    }
  }
  return { count, bytes };
}
