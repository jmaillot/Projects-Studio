/* capture-upload.mjs — Phase 164 FLK-06 capture adapter (upload partial-file lifecycle).
 *
 * Attribution code ONLY: it joins real capture events (upload-preload rows +
 * artifact samples) and classifies the upload partial-file lifecycle at the
 * upload seam (uploadBinary, server.js). It never launches processes, never
 * writes to any DATA_DIR, and returns an attribution plus explicit coverage /
 * unknown / right-censored fields — never a bare boolean.
 *
 * Classification vocabulary (FROZEN, D-06 / 164-SC1 discrimination framework —
 * never rewritten by later plans):
 *   clean-ordered    — the writer closed AND the unlink completed (no error,
 *                      ENOENT tolerated) BEFORE the keyed 413 was emitted
 *   pending-cleanup  — the artifact was still present at the reject instant
 *                      with the unlink still in flight (unlink-complete
 *                      observed only after reject-emitted, or never)
 *   failed-cleanup   — the unlink completed with a non-ENOENT error that the
 *                      current code swallows
 *   writer-open      — the unlink completed BEFORE the writer closed (an open
 *                      writer that re-created the artifact)
 *   right-censored   — the attempt ended (proc-exit) before either observation
 *                      boundary (reject-emitted / response-written) was stamped
 *   unclassified     — returned explicitly, never folded into a class
 *
 * Sealed identity field set (single definition, fixed here once — plans
 * 164-02's refusals and 164-06's per-slot witness consume
 * requireIdentityComplete() UNCHANGED): originatingSha, ref, stage,
 * attemptId, effectiveLimitMb, rejectEmittedStamp (monoUs + wall),
 * responseWrittenStamp (monoUs + wall). The two boundary stamps are FIELDS,
 * not decorations: a row missing either is refused for the same reason a
 * missing SHA is.
 */
import crypto from 'node:crypto';

/* sha16 hashId helper — only digests and basenames ever persist (T-164-02). */
export function hashId(v) {
  return v === null || v === undefined
    ? null
    : crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
}

const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

/* Redaction guard (T-164-02): no absolute DATA_DIR path and no raw 36-char
 * user/file id ever reaches a persisted row. Throws on violation — used on
 * EVERY persisted row. */
export function assertRedacted(row, dataDir = null) {
  const s = JSON.stringify(row);
  if (dataDir && s.includes(dataDir)) {
    throw new Error('redaction violation: absolute DATA_DIR path present in persisted evidence row (T-164-02)');
  }
  if (UUID_RE.test(s)) {
    throw new Error('redaction violation: raw 36-char id present in persisted evidence row (T-164-02)');
  }
  return true;
}

const ORDER = ['writer-open', 'overflow-detect', 'writer-destroy-issued', 'writer-close', 'writer-error', 'unlink-issued', 'unlink-complete', 'reject-emitted', 'response-written', 'proc-exit'];

function stageOf(rows, stage) {
  return rows.find(r => r.stage === stage) ?? null;
}

/* Pure classifier over a chronology (preload stage rows, any order in, sorted
 * by monoUs internally). Returns { class, rationale } — 'unclassified' and
 * 'right-censored' are explicit outcomes, never folded into a class. */
export function classifyStages(rows) {
  const stages = [...(rows ?? [])]
    .filter(r => r && typeof r.monoUs === 'number' && ORDER.includes(r.stage))
    .sort((a, b) => a.monoUs - b.monoUs);
  const open = stageOf(stages, 'writer-open');
  const close = stageOf(stages, 'writer-close') ?? stageOf(stages, 'writer-error');
  const destroy = stageOf(stages, 'writer-destroy-issued');
  const unlinkC = stageOf(stages, 'unlink-complete');
  const reject = stageOf(stages, 'reject-emitted');
  const response = stageOf(stages, 'response-written');
  const procExit = stageOf(stages, 'proc-exit');
  const rationale = [];

  /* Right-censored: the attempt ended before either boundary was stamped. */
  if (procExit && (!reject || !response)) {
    rationale.push('proc-exit observed before the reject/response boundary stamps — the tail is right-censored, never classified');
    return { class: 'right-censored', rationale };
  }
  if (!reject || !response) {
    rationale.push('missing a boundary stamp (reject-emitted / response-written) — a row carrying only one of them is refused, not classified');
    return { class: 'unclassified', rationale };
  }

  /* failed-cleanup: unlink completed with a non-ENOENT error. */
  if (unlinkC && unlinkC.errCode && unlinkC.errCode !== 'ENOENT') {
    rationale.push(`unlink completed with non-ENOENT error ${unlinkC.errCode} — the failure the current code swallows (SC1)`);
    return { class: 'failed-cleanup', rationale };
  }

  /* writer-open: the unlink landed BEFORE the writer's open, which then
     re-created the artifact (the open-writer race shape). */
  if (unlinkC && open && unlinkC.monoUs < open.monoUs) {
    rationale.push('unlink completed while the writer was still open — the open writer can re-create the artifact after cleanup');
    return { class: 'writer-open', rationale };
  }

  /* pending-cleanup: the unlink was still in flight at the reject instant —
     unlink-complete observed only after reject-emitted (or never) — with no
     pre-open unlink race (writer-open checked first). */
  if (!unlinkC || unlinkC.monoUs > reject.monoUs) {
    rationale.push('artifact not yet provably gone at the reject instant — unlink still in flight when the 413 was emitted');
    return { class: 'pending-cleanup', rationale };
  }

  /* clean-ordered: writer closed AND unlink completed before the reject. */
  if (close && close.monoUs <= reject.monoUs) {
    rationale.push('writer closed AND unlink completed before the keyed 413 was emitted — ordered cleanup observed');
    return { class: 'clean-ordered', rationale };
  }

  rationale.push('no sealed class discriminator matched the observed chronology');
  return { class: 'unclassified', rationale };
}

/* Join preload rows + artifact samples into the fixed return contract:
 * { join, identity, coverage, classification, problems }. */
export function joinUpload({ rows = [], samples = [], originatingSha = null, ref = null, stage = null, attemptId = null, effectiveLimitMb = null } = {}) {
  const problems = [];
  const unknown = [];
  const rightCensored = [];
  const observed = [];

  const chronology = [...(rows ?? [])]
    .filter(r => r && typeof r.monoUs === 'number')
    .sort((a, b) => a.monoUs - b.monoUs)
    .map(r => ({ stage: r.stage, monoUs: r.monoUs, wall: r.wall, errCode: r.errCode ?? undefined, byteCount: r.byteCount ?? undefined }));

  const reject = chronology.find(r => r.stage === 'reject-emitted');
  const response = chronology.find(r => r.stage === 'response-written');
  const unlinkC = chronology.find(r => r.stage === 'unlink-complete');
  const close = chronology.find(r => r.stage === 'writer-close') ?? chronology.find(r => r.stage === 'writer-error');
  const overflow = chronology.find(r => r.stage === 'overflow-detect');
  const procExit = chronology.find(r => r.stage === 'proc-exit');

  if (!reject) problems.push('reject-emitted stamp missing — refuse to classify a row carrying only one boundary');
  if (!response) problems.push('response-written stamp missing — refuse to classify a row carrying only one boundary');
  if (!overflow) unknown.push('overflow-detect not observed in this chronology (shape may not produce it)');
  if (!unlinkC) problems.push('unlink-complete not observed — cleanup tail unobserved');
  if (!close) unknown.push('writer close not observed (writer tail may be right-censored)');

  /* Artifact samples plane: was the partial artifact present at the reject
     instant? Sampled independently by the driver sidecar (path-free: file
     count + sha16 digests of basenames only). */
  const artifactAtReject = (() => {
    if (!reject) return null;
    const before = samples.filter(s => s.wall <= reject.wall);
    const s = before.at(-1);
    if (!s) return null;
    return { present: (s.files ?? []).length > 0, count: (s.files ?? []).length, wall: s.wall };
  })();

  for (const [name, ev] of [['unlink-complete', unlinkC], ['reject-emitted', reject], ['response-written', response]]) {
    if (ev) observed.push(`${name} (upload-preload chronology plane)`);
  }
  if (overflow) observed.push('overflow-detect with byte count (WriteStream destroy tap)');
  if (artifactAtReject) observed.push('artifact presence sampled at the reject instant (driver sidecar plane)');

  const identity = {
    originatingSha,
    ref,
    stage,
    attemptId,
    effectiveLimitMb,
    rejectEmittedStamp: reject ? { monoUs: reject.monoUs, wall: reject.wall } : null,
    responseWrittenStamp: response ? { monoUs: response.monoUs, wall: response.wall } : null,
  };

  const classification = classifyStages(chronology);
  if (classification.class === 'right-censored') rightCensored.push('chronology tail censored before a boundary stamp');

  const coverage = {
    observed,
    unknown,
    rightCensored,
    plane: {
      chronology: chronology.length > 0 ? 'upload-preload observer (in-process taps)' : 'absent',
      artifact: samples.length > 0 ? 'driver-side artifact dir samples' : 'absent',
      response: reject || response ? 'http.ServerResponse seam (reject-emitted / response-written stamps)' : 'absent',
    },
  };

  const join = {
    chronology,
    rejectEmittedStamp: identity.rejectEmittedStamp,
    responseWrittenStamp: identity.responseWrittenStamp,
    unlinkComplete: unlinkC ?? null,
    writerClose: close ?? null,
    overflowDetect: overflow ?? null,
    procExit: procExit ?? null,
    artifactAtReject,
    artifactSamples: samples.length,
  };

  return { join, identity, coverage, classification, problems };
}

/* Sealed identity bar: identity-complete or invalid. Returns EXACTLY the
 * missing subset of the seven sealed fields — empty array means complete.
 * Consumed unchanged by plan 164-02's refusals and plan 164-06's per-slot
 * witness, so the identity bar cannot drift between diagnosis and proof. */
export function requireIdentityComplete(identity) {
  const missing = [];
  const id = identity ?? {};
  if (id.originatingSha == null) missing.push('originatingSha');
  if (id.ref == null) missing.push('ref');
  if (id.stage == null) missing.push('stage');
  if (id.attemptId == null) missing.push('attemptId');
  if (typeof id.effectiveLimitMb !== 'number' || Number.isNaN(id.effectiveLimitMb)) missing.push('effectiveLimitMb');
  if (!id.rejectEmittedStamp || typeof id.rejectEmittedStamp.monoUs !== 'number' || typeof id.rejectEmittedStamp.wall !== 'number') {
    missing.push('rejectEmittedStamp');
  }
  if (!id.responseWrittenStamp || typeof id.responseWrittenStamp.monoUs !== 'number' || typeof id.responseWrittenStamp.wall !== 'number') {
    missing.push('responseWrittenStamp');
  }
  return missing;
}
