/* capture-lock.mjs — Phase 163 FLK-04 capture adapter (restore_lock release).
 * 163 copy of the Phase 156 adapter (D-07 as-is reuse): the classification
 * vocabulary below is byte-identical to the frozen 156-01 header and is never
 * rewritten. The single 163 extension is the token-identity block on the
 * joined row (D-09: run id/token, claim CAS result, committed release, actual
 * :882 read, in-process completion) — see `identity` in joinLock() and
 * `requireIdentityComplete()` at the end of this file.
 *
 * Boundary: test/restore-overwrite.test.mjs:882 — `claimed_by` still set after
 * a done overwrite run (FLK-04). This module is attribution code ONLY: it
 * joins real capture events (reader-preload rows + read-only sidecar samples)
 * and classifies the lock lifecycle. It never launches processes, never writes
 * to any fixture DB, and returns an attribution plus explicit coverage /
 * unknown / right-censored fields — never a bare boolean.
 *
 * Classification vocabulary (frozen, 156-01 task 01 action):
 *   clean-release          — release CAS committed by its own holder before
 *                            the actual :882 read, which saw null
 *   late                   — same generation (actor+claimed_at) still held AT
 *                            the actual :882 read, then cleared by its own
 *                            committed CAS
 *   leak                   — same generation still held through observed
 *                            in-process completion with an explained absent /
 *                            failed release
 *   distinct               — mismatched identity or a different claim at the
 *                            read
 *   visibility-indeterminate — stale view AFTER a committed release; never a
 *                            leak by itself
 */
import crypto from 'node:crypto';

export const CASE_LOCK =
  '89-05 overwrite route (BKRST-03): Backup Operator + exact CURRENT target name → 200 {runId}; the run lands done with trigger overwrite and the target doc is the archive doc (replacement, never merge)';

export const FIXTURE_DIR_PREFIX = 'projects-studio-ow-route-';

export function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function namePatternFor(caseName) {
  return `^${escapeRe(caseName)}$`;
}

export function hashId(v) {
  return v === null || v === undefined ? null : crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
}

export function parseDedupShape(k) {
  const m = /^restore-alert:(.+):(.+)$/.exec(String(k ?? ''));
  return m ? { runId: hashId(m[1]), rcpt: hashId(m[2]) } : null;
}

/* Redaction guard (T-156-01): no raw recipients/emails, no credentials, no
 * raw outbox ctx. Throws on violation — used on every persisted row. */
const FORBIDDEN = [
  /[\w.+-]+@[\w-]+\.[\w.]+/, // any email-shaped raw recipient
  /password/i,
  /MAIL_FROM|SMTP_HOST\s*=|smtp:\/\//,
  /"ctx"\s*:/,
  /"to"\s*:/,
  /cookie|authorization/i,
];
export function assertRedacted(obj) {
  const s = JSON.stringify(obj);
  for (const re of FORBIDDEN) {
    if (re.test(s)) throw new Error(`redaction violation (pattern ${re}) in persisted evidence row`);
  }
  return true;
}

/* ------------------------- FLK-04 join/classify ------------------------- */

export function joinLock({ writer = [], reader = [], samples = [], dbIdentity = null, procIdentity = {} } = {}) {
  const pick = (rows, sig) => rows.filter(r => r.sig === sig);
  const problems = [];
  const unknown = [];
  const rightCensored = [];
  const observed = [];

  const claim = pick(writer, 'lock-claim-cas').at(-1) ?? null;
  const probe = pick(writer, 'lock-held-probe').at(-1) ?? null;
  const startRun = pick(writer, 'restore-run-start').at(-1) ?? null;
  const done = pick(writer, 'restore-run-terminal').find(r => r.params?.outcome === 'done') ?? null;
  const release = pick(writer, 'lock-release-cas').at(-1) ?? null;
  const doneRead = pick(reader, 'restore-run-done-poll').find(r => r.result?.present) ?? null;
  const reads882 = pick(reader, 'lock-read-882');
  const read882 = reads882[0] ?? null;

  /* Sidecar lock series (committed-visibility plane, independent reader). */
  const lockSeries = samples
    .filter(s => s.lock !== undefined)
    .map(s => ({ wall: s.wall, claimedBy: s.lock ? s.lock.claimedBy : null, claimedAt: s.lock ? s.lock.claimedAt : null }));
  const runSeries = samples.filter(s => (s.runs ?? []).length > 0);

  for (const [name, ev] of [
    ['lock-claim-cas (writer)', claim],
    ['restore-run-start (writer)', startRun],
    ['restore-run-terminal done (writer)', done],
    ['lock-release-cas (writer)', release],
    ['actual done read (reader)', doneRead],
    ['actual :882 read (reader)', read882],
  ]) {
    if (!ev) problems.push(`missing decisive event: ${name}`);
  }
  if (done && done.changes !== 1) {
    problems.push(`terminal done update did not land (changes=${done.changes}) — duplicate-guard consumed the transition`);
  }

  /* Committed release visibility. Witness hierarchy:
     1. an independent sidecar readOnly sample seeing claimed_by null while the
        fixture was alive;
     2. the ACTUAL :882 read itself — the test's own DatabaseSync connection is
        an independent reader: if it saw null AFTER the writer-plane release
        CAS event, the release is committed and independently visible.
     If neither plane witnesses it, the tail is teardown-supplied → refuse
     (observation-horizon rule: teardown is never commit evidence). */
  let releaseCommit = null;
  if (release) {
    const sidecarWitness = lockSeries.find(s => s.claimedBy === null && s.wall >= release.wall) ?? null;
    const readerWitness =
      read882 &&
      read882.result?.present === true &&
      read882.result.claimedBy === null &&
      read882.wall >= release.wall
        ? { wall: read882.wall, by: 'actual-882-read-independent-connection' }
        : null;
    if (sidecarWitness) {
      releaseCommit = { wall: sidecarWitness.wall, by: 'sidecar-readOnly-sample' };
    } else if (readerWitness) {
      releaseCommit = readerWitness;
      observed.push('committed release visibility (independent test-reader connection saw null after the release CAS)');
    } else {
      const postExitNull = lockSeries.filter(s => s.claimedBy === null && s.wall >= (procIdentity.exitWall ?? Infinity));
      if (postExitNull.length > 0) {
        problems.push('release visibility is teardown-supplied only — no committed-release observation while the fixture was alive');
      } else {
        rightCensored.push('committed release visibility: neither the sidecar nor the actual :882 read could witness it (read did not observe null after the release event)');
      }
    }
  }

  /* Identity joins. */
  const routeRunId = startRun?.params?.runId ?? null;
  if (routeRunId && doneRead?.result?.row?.id && doneRead.result.row.id !== routeRunId) {
    problems.push('done read joined to a DIFFERENT run id than the route-returned run (restore_runs) — identity mismatch');
  }
  const sidecarRun = runSeries[0]?.runs?.[0] ?? null;
  if (routeRunId && sidecarRun && sidecarRun.id !== routeRunId) {
    problems.push('sidecar overwrite run row does not join to the route-returned run id');
  }
  if (!procIdentity.writer || procIdentity.writer.start === null) problems.push('writer process identity (pid + birth start) missing');
  if (!procIdentity.reader || procIdentity.reader.start === null) problems.push('reader process identity (pid + birth start) missing');
  if (procIdentity.writer && procIdentity.reader && procIdentity.writer.pid === procIdentity.reader.pid && procIdentity.writer.start === procIdentity.reader.start) {
    problems.push('reader and writer identity collide — observer would not be an independent join');
  }
  if (!dbIdentity || dbIdentity.dev === null || dbIdentity.ino === null) problems.push('DB identity (device/inode/canonical path) missing');

  /* Classification. */
  let classification = 'unclassified';
  const rationale = [];
  if (read882) {
    const readVal = read882.result?.present ? read882.result.claimedBy : null;
    const claimedAtRead = read882.result?.claimedAt ?? null;
    if (readVal === null) {
      if (releaseCommit) {
        classification = 'clean-release';
        rationale.push('the actual :882 read saw claimed_by null AFTER the holder CAS release was visible to an independent committed reader');
      } else if (release) {
        classification = 'clean-release';
        unknown.push('release CAS observed in-process but committed visibility not independently witnessed (right-censored)');
        rationale.push('the actual :882 read saw null; release CAS observed in-process, commit visibility right-censored');
      }
    } else {
      const sameGeneration = claim && readVal === claim.params?.actor && (claimedAtRead === null || claimedAtRead === claim.params?.claimedAt);
      const committedBeforeRead = releaseCommit && releaseCommit.wall < read882.wall;
      if (committedBeforeRead) {
        classification = 'visibility-indeterminate';
        rationale.push('release was already committed before the actual read, yet the read saw a claim — stale reader view, NOT a leak');
      } else if (!sameGeneration) {
        classification = 'distinct';
        rationale.push('the claim at the actual read differs from the joined claim generation (actor or claimed_at) — different holder');
      } else if (done && !release) {
        classification = 'leak';
        rationale.push('same generation still held through observed in-process completion with no release CAS');
      } else if (release) {
        classification = 'late';
        rationale.push('same generation was still held at the actual :882 read and only cleared afterwards');
      }
    }
    /* Interval overlap between release commitment and the read is reported
       as unknown ordering, never silently ordered. */
    if (releaseCommit && Math.abs(releaseCommit.wall - read882.wall) < 120) {
      unknown.push('release-commitment sample and the actual :882 read are within sampling resolution — ordering unknown');
    }
  }

  const coverage = {
    observed,
    unknown,
    rightCensored,
    plane: {
      writerInProcess: claim || done || release ? 'sqlite statement plane (reader-preload, writer role)' : 'absent',
      readerActual: doneRead || read882 ? 'actual assertion reads (reader-preload, reader role)' : 'absent',
      committedVisibility: lockSeries.length > 0 ? 'independent read-only sidecar samples' : 'absent',
    },
  };

  /* In-process completion (D-09): BOTH the terminal done CAS and the release
   * CAS observed in-process — the attempt's lifecycle completed inside the
   * server process regardless of their order. The ORDER is recorded as an
   * explicit fact, never assumed:
   *   releaseBeforeDone=false (old bytes) — finish-then-release, the sealed
   *     diagnosis's `late` window (export/restore.js:1879-1892);
   *   releaseBeforeDone=true  (corrected bytes, 163-03 D-04) — release
   *     precedes the terminal commit: the closed window, the structural bar
   *     the proof records.
   * (163-04 Rule 3 adaptation: the original computed `release.wall >=
   * done.wall` as "observed", which encoded the pre-fix ordering and would
   * have refused every identity-complete row on the corrected candidate.)
   * Token binding (D-01/D-02, Amendment 4 bar iii): the claimant IS the
   * attempt's run id — claimedBy digest === runId digest. */
  const tokenBinding = claim && routeRunId ? claim.params?.actor === routeRunId : null;
  const inProcess =
    done && release
      ? {
          observed: true,
          releaseBeforeDone: release.wall <= done.wall,
          note:
            release.wall <= done.wall
              ? 'release CAS precedes the terminal done CAS in-process (statement plane) — the corrected D-04 exit-gate ordering'
              : 'terminal done CAS precedes the release CAS inside the server process (statement plane)',
        }
      : { observed: false, releaseBeforeDone: null, note: 'missing done/release pair — completion not demonstrated in-process' };

  const join = {
    routeRunIdDigest: routeRunId,
    restoreRowActorDigest: startRun?.params?.createdBy ?? null,
    trigger: startRun?.params?.trigger ?? null,
    claimGeneration: claim
      ? { claimedByDigest: claim.params?.actor ?? null, claimedAt: claim.params?.claimedAt ?? null, casChanges: claim.changes }
      : null,
    heldProbeBeforeClaim: probe ? { present: probe.result?.present ?? false } : null,
    doneCas: done ? { changes: done.changes, wall: done.wall, seq: done.seq } : null,
    releaseCas: release ? { changes: release.changes, wall: release.wall, seq: release.seq, actorDigest: release.params?.actor ?? null } : null,
    releaseCommitVisibility: releaseCommit ? { wall: releaseCommit.wall, observedBy: releaseCommit.by ?? 'sidecar readOnly sample' } : null,
    actualDoneRead: doneRead
      ? {
          wall: doneRead.wall,
          seq: doneRead.seq,
          runIdDigest: doneRead.result?.row?.id ?? null,
          nullPoll: doneRead.nullPoll ?? null,
        }
      : null,
    actualLockRead882: read882
      ? {
          wall: read882.wall,
          seq: read882.seq,
          result: { present: read882.result?.present ?? false, claimedByDigest: read882.result?.claimedBy ?? null, claimedAt: read882.result?.claimedAt ?? null },
        }
      : null,
    read882TotalCount: reads882.length,
    sidecarOverwriteRunRow: sidecarRun,
    dbIdentity,
    writerProc: procIdentity.writer ?? null,
    readerProc: procIdentity.reader ?? null,
    inProcessCompletion: inProcess,
  };

  if (claim) observed.push('claim CAS (writer statement plane)');
  if (done) observed.push('terminal done CAS (writer statement plane)');
  if (release) observed.push('release CAS (writer statement plane)');
  if (doneRead) observed.push('actual done poll resolution (reader)');
  if (read882) observed.push('actual :882 lock read (reader)');
  if (releaseCommit) observed.push('committed release visibility (sidecar)');


  const identity = {
    /* D-09 token-identity fields (163 extension; field names per CONTEXT.md
     * Discretion). Every field must be populated for the row to be
     * identity-complete — an honest-gap row is refused, never persisted. */
    runIdToken: routeRunId,
    claimCas: claim
      ? {
          changes: claim.changes,
          wall: claim.wall,
          seq: claim.seq,
          claimedByDigest: claim.params?.actor ?? null,
          claimedAt: claim.params?.claimedAt ?? null,
        }
      : null,
    committedRelease: releaseCommit
      ? { wall: releaseCommit.wall, observedBy: releaseCommit.by ?? 'sidecar-readOnly-sample' }
      : release
        ? { wall: release.wall, observedBy: 'writer-cas-in-process-commit-visibility-unwitnessed' }
        : null,
    actual882Read: read882
      ? {
          wall: read882.wall,
          seq: read882.seq,
          present: read882.result?.present ?? false,
          claimedByDigest: read882.result?.claimedBy ?? null,
          claimedAt: read882.result?.claimedAt ?? null,
        }
      : null,
    inProcessCompletion: {
      observed: inProcess.observed,
      doneWall: done?.wall ?? null,
      releaseWall: release?.wall ?? null,
      releaseBeforeDone: inProcess.releaseBeforeDone ?? null,
    },
    tokenBinding,
  };

  return { join, identity, coverage, classification: { class: classification, rationale }, problems };
}

/* D-09 witness bar (160 D-08): the capture is identity-complete or invalid.
 * Returns the list of missing identity fields — empty means complete. */
export function requireIdentityComplete(identity) {
  const missing = [];
  const id = identity ?? {};
  if (!id.runIdToken) missing.push('runIdToken');
  if (!id.claimCas || typeof id.claimCas.changes !== 'number') missing.push('claimCas');
  if (!id.committedRelease || typeof id.committedRelease.wall !== 'number') missing.push('committedRelease');
  if (!id.actual882Read || typeof id.actual882Read.wall !== 'number') missing.push('actual882Read');
  if (!id.inProcessCompletion || id.inProcessCompletion.observed !== true) missing.push('inProcessCompletion');
  return missing;
}
