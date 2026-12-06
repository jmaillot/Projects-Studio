/* capture-outbox.mjs — Phase 156 FLK-05 capture adapter (outbox claims).
 *
 * Boundary: test/restore-overwrite.test.mjs:1003 — `claims.length 0 !== 2`
 * restore_alert claims after done (FLK-05). Attribution code ONLY: joins real
 * capture events (reader-preload rows + read-only sidecar samples) and
 * classifies the outbox producer/reader/consumer lifecycle. Never launches,
 * never writes to a fixture DB, returns attribution + explicit coverage /
 * unknown / right-censored fields.
 *
 * Classification vocabulary (frozen, 156-01 task 02 action; D-05/D-20):
 *   clean               — expected claims committed and visible to the actual
 *                         :1002 read, identities exact
 *   lag                 — zero at the actual read, matching committed claims
 *                         appear only afterwards
 *   failed-enqueue      — eligible branch ran but inserts failed/missing
 *                         (zero recipients, dedup conflict, SQL error) through
 *                         the terminal boundary
 *   disabled-gate       — effective MAILER gate closed (distinct class)
 *   wrong-identity      — wrong DB/run/dedup/recipient identity (not lag)
 *   competing-consumer  — matching committed rows positively identified as
 *                         REMOVED or made non-matching before the read; pass
 *                         overlap or status/attempt change alone is NOT this
 *   visibility-indeterminate — committed before the read but the actual read
 *                         still missed it (stale view, never inferred as leak)
 */
import { parseDedupShape } from './capture-lock.mjs';

export const CASE_OUTBOX =
  '89-05 overwrite route outbox gate: a done overwrite claims one restore_alert per recipient (Super Admins + Backup Operators — D-89-28 via the 89-04 Task 3 machinery)';

const matchRun = (rows, runId) => (rows ?? []).filter(r => r.dedup?.runId === runId);

export function joinOutbox({ writer = [], reader = [], samples = [], dbIdentity = null, procIdentity = {}, writerBoot = null } = {}) {
  const pick = (rows, sig) => rows.filter(r => r.sig === sig);
  const problems = [];
  const unknown = [];
  const rightCensored = [];
  const observed = [];

  const startRun = pick(writer, 'restore-run-start').at(-1) ?? null;
  const done = pick(writer, 'restore-run-terminal').find(r => r.params?.outcome === 'done') ?? null;
  const triggerRead = pick(writer, 'restore-run-trigger-read').at(-1) ?? null;
  const recipients = pick(writer, 'restore-outcome-recipients').at(-1) ?? null;
  const inserts = pick(writer, 'outbox-insert');
  const purge = pick(writer, 'outbox-purge').at(-1) ?? null;
  const dueSelects = pick(writer, 'outbox-due-select');
  const attemptCas = pick(writer, 'outbox-attempt-cas');
  const delivered = pick(writer, 'outbox-delivered');
  const dead = pick(writer, 'outbox-dead');
  const failedUpd = pick(writer, 'outbox-failed');
  const errorRows = writer.filter(r => r.error === true);  const doneRead = pick(reader, 'restore-run-done-poll').find(r => r.result?.present) ?? null;
  const claimsReads = pick(reader, 'outbox-claims-read');
  const claimsRead = claimsReads[0] ?? null;

  const routeRunId = startRun?.params?.runId ?? triggerRead?.params?.runId ?? null;
  /* The boundary counts restore_alert claims only — any unrelated outbox
     traffic (invites, digests) is recorded as context, never counted. */
  const alertInserts = inserts.filter(i => i.params?.dedup != null);
  const foreignAlertInserts = alertInserts.filter(i => routeRunId && i.params.dedup.runId !== routeRunId);
  const expectedRecipients = recipients?.result?.rowCount ?? null;
  const gateEnvPresent = writerBoot?.gate?.smtpHostPresent ?? null;
  const gate = {
    smtpEnvPresent: gateEnvPresent,
    enqueuesObserved: alertInserts.length,
    effective: alertInserts.length > 0 ? 'open' : gateEnvPresent === false ? 'closed' : gateEnvPresent === true ? 'open-no-enqueue-observed' : null,
    evidence:
      alertInserts.length > 0
        ? `${alertInserts.length} restore_alert enqueue insert(s) observed on the writer statement plane (${inserts.length - alertInserts.length} unrelated outbox insert(s) excluded); SMTP env present at boot: ${gateEnvPresent === true ? 'yes' : gateEnvPresent === false ? 'no' : 'unknown'} (boot-frozen boolean, values never recorded)`
        : `zero restore_alert enqueue inserts observed; SMTP env present at boot: ${gateEnvPresent === true ? 'yes' : gateEnvPresent === false ? 'no' : 'unknown'}`,
  };

  for (const [name, ev] of [
    ['restore-run-start (writer)', startRun],
    ['terminal done CAS (writer)', done],
    ['producer trigger eligibility read (writer)', triggerRead],
    ['recipient claim-set query (writer)', recipients],
    ['outbox insert attempts/results (writer)', alertInserts.length > 0 ? alertInserts : null],
    ['actual done read (reader, :1001)', doneRead],
    ['actual claims read (reader, :1002)', claimsRead],
    ['delivery-pass footprint (writer)', dueSelects.length > 0 || attemptCas.length > 0 ? dueSelects : null],
  ]) {
    if (!ev) problems.push(`missing decisive event: ${name}`);
  }
  if (expectedRecipients === null || expectedRecipients === 0) {
    problems.push(`expected recipient claim set missing or empty (rowCount=${expectedRecipients}) — producer eligibility not demonstrated`);
  }
  if (!procIdentity.writer || procIdentity.writer.start === null) problems.push('writer process identity (pid + birth start) missing');
  if (!procIdentity.reader || procIdentity.reader.start === null) problems.push('reader process identity (pid + birth start) missing');
  if (!dbIdentity || dbIdentity.dev === null) problems.push('DB identity (device/inode/canonical path) missing');
  if (gate.effective === null) problems.push('unknown effective MAILER gate — capture errors or unknown gate cannot count as clean');
  if (errorRows.length > 0) observed.push(`${errorRows.length} captured statement error(s) recorded (errors can never count as clean)`);

  /* Identity checks — wrong DB/run/key/recipient is identity, never lag. */
  const identityMismatches = [];
  if (routeRunId && doneRead?.result?.row?.id && doneRead.result.row.id !== routeRunId) {
    identityMismatches.push('done read joined to a different run id than the route-returned run');
  }
  if (foreignAlertInserts.length > 0) {
    identityMismatches.push(`${foreignAlertInserts.length} restore_alert enqueue insert(s) keyed to a foreign run id`);
  }
  if (routeRunId && claimsRead?.result?.rows?.length) {
    const bad = claimsRead.result.rows.filter(r => !r.dedup || r.dedup.runId !== routeRunId);
    if (bad.length) identityMismatches.push(`${bad.length} claim row(s) at the actual read keyed to a foreign run id`);
  }

  /* Sidecar outbox series — independently visible committed rows. */
  const obSeries = samples
    .filter(s => s.outbox)
    .map(s => ({ wall: s.wall, count: s.outbox.count, byStatus: s.outbox.byStatus, rows: s.outbox.rows }));
  const matchingAt = runId => obSeries.filter(s => matchRun(s.rows, runId).length > 0);
  let committedBeforeRead = null;
  let matchingAfterRead = null;
  let disappearance = null;
  if (routeRunId && claimsRead) {
    const before = matchingAt(routeRunId).filter(s => s.wall <= claimsRead.wall);
    committedBeforeRead = before[0] ?? null;
    if (!committedBeforeRead && before.length === 0) {
      const after = matchingAt(routeRunId).filter(s => s.wall > claimsRead.wall);
      matchingAfterRead = after[0] ?? null;
    }
    /* Competing consumer: positively identified matching committed rows that
       later disappeared or stopped matching BEFORE the actual read. Status or
       attempt changes alone are NOT disappearance. */
    for (let i = 0; i < obSeries.length - 1; i++) {
      const a = obSeries[i];
      if (a.wall >= claimsRead.wall) break;
      const aMatch = matchRun(a.rows, routeRunId);
      if (aMatch.length === 0) continue;
      const b = obSeries.find(s => s.wall > a.wall && s.wall <= claimsRead.wall);
      if (!b) continue;
      const bMatch = matchRun(b.rows, routeRunId);
      const bIds = new Set(bMatch.map(r => r.id));
      const gone = aMatch.filter(r => !bIds.has(r.id));
      if (gone.length > 0) {
        disappearance = { wallFrom: a.wall, wallTo: b.wall, goneIds: gone.map(r => r.id) };
        break;
      }
    }
  }

  /* Delivery-pass footprint (D-20): schedule vs ACTUAL start/finish, selected
     rows, CAS/mutations and purge; confirmed finish vs right-censored. */
  const passFirstWall = [purge?.wall, dueSelects[0]?.wall, attemptCas[0]?.wall].filter(Boolean).sort((a, b) => a - b)[0] ?? null;
  const terminalRows = [...delivered, ...dead, ...failedUpd];
  const passLastWall = [attemptCas.at(-1)?.wall, terminalRows.at(-1)?.wall].filter(Boolean).sort((a, b) => a - b).at(-1) ?? null;
  const selectedIds = [...new Set(dueSelects.flatMap(d => (d.result?.rows ?? []).map(r => r.id)))];
  const terminalByRow = new Map();
  for (const t of terminalRows) {
    const id = t.params?.id;
    if (id && !terminalByRow.has(id)) terminalByRow.set(id, { id, status: t.sig === 'outbox-delivered' ? 'delivered' : t.sig === 'outbox-dead' ? 'dead' : 'failed', changes: t.changes });
  }
  const unTerminated = selectedIds.filter(id => !terminalByRow.has(id));
  const confirmedFinish = selectedIds.length > 0 && unTerminated.length === 0;
  if (passFirstWall && !confirmedFinish) {
    if (procIdentity.exitWall && passLastWall && passLastWall <= procIdentity.exitWall) {
      rightCensored.push(`delivery pass end: ${unTerminated.length} selected row(s) had no terminal status update before owned process exit`);
    } else {
      rightCensored.push('delivery pass end not observed (pass still active at observation horizon — right-censored, not a confirmed finish)');
    }
  }

  /* ------------------------------ classify ------------------------------ */
  /* The actual :1002 read is an independent reader connection: seeing the
     exact expected claims with exact identities IS committed visibility —
     exactly the reader-witness rule used for FLK-04's :882 read. The sidecar
     remains the independent plane for claims the read did NOT see. */
  let classification = 'unclassified';
  const rationale = [];
  const observedCount = claimsRead?.result?.rows?.length ?? null;
  const identitiesExact = identityMismatches.length === 0 && alertInserts.length === expectedRecipients && alertInserts.every(i => i.changes === 1) && errorRows.length === 0;
  const claimsOk = claimsRead && expectedRecipients !== null && observedCount === expectedRecipients && identitiesExact;
  if (claimsOk) {
    classification = 'clean';
    if (committedBeforeRead) {
      rationale.push(`the actual :1002 read saw ${observedCount}/${expectedRecipients} restore_alert claims, identities exact, independently corroborated by a committed-visibility sample before the read`);
    } else {
      rationale.push(`the actual :1002 read itself (independent reader connection) witnessed ${observedCount}/${expectedRecipients} restore_alert claims, identities exact, with enqueue CAS results on the writer plane before it`);
      if (matchingAfterRead) {
        unknown.push('sidecar committed-visibility sample arrived only after the actual read (sampling resolution) — read itself is the witness');
      }
    }
  } else if (identityMismatches.length > 0) {
    classification = 'wrong-identity';
    rationale.push(identityMismatches.join('; '));
  } else if (gate.effective === 'closed') {
    classification = 'disabled-gate';
    rationale.push('effective MAILER gate closed at boot — zero claims attributable to gating (distinct class)');
  } else if (disappearance) {
    classification = 'competing-consumer';
    rationale.push(`matching committed rows positively identified as removed between ${disappearance.wallFrom} and ${disappearance.wallTo}, before the actual read`);
  } else if (alertInserts.length > 0 && alertInserts.some(i => i.changes === 0) && !committedBeforeRead && !matchingAfterRead) {
    classification = 'failed-enqueue';
    rationale.push('enqueue inserts executed with zero changes (dedup conflict or refusal) and no matching committed rows appeared');
  } else if (errorRows.length > 0 && !committedBeforeRead && !matchingAfterRead) {
    classification = 'failed-enqueue';
    rationale.push('captured statement errors on the producer plane with no matching committed rows through the horizon');
  } else if (matchingAfterRead) {
    classification = 'lag';
    rationale.push(`the actual read saw ${observedCount} claim(s) but matching committed rows appeared only afterwards (first visible ${matchingAfterRead.wall})`);
  } else if (claimsRead && committedBeforeRead && observedCount < expectedRecipients) {
    classification = 'visibility-indeterminate';
    rationale.push('matching rows were committed before the actual read, yet the read saw fewer than expected — stale reader view, never inferred as a leak');
  } else if (claimsRead && !committedBeforeRead) {
    classification = 'visibility-indeterminate';
    rationale.push('enqueue results recorded but no independent committed-visibility sample joined them to the actual read');
  }

  /* Interval overlaps are reported as unknown, never silently ordered. */
  if (claimsRead && committedBeforeRead && Math.abs(committedBeforeRead.wall - claimsRead.wall) < 120) {
    unknown.push('committed-visibility sample and the actual claims read are within sampling resolution — ordering unknown');
  }
  if (passLastWall && claimsRead && Math.abs(passLastWall - claimsRead.wall) < 120) {
    unknown.push('delivery-pass last statement and the actual claims read are within sampling resolution — overlap unknown');
  }

  const join = {
    routeRunIdDigest: routeRunId,
    restoreRowActorDigest: startRun?.params?.createdBy ?? null,
    trigger: triggerRead?.result?.trigger ?? null,
    overwriteEligibility: triggerRead?.result?.trigger === 'instance' ? 'dr-skip' : triggerRead?.result?.trigger != null ? 'eligible' : 'unknown',
    gate,
    expectedRecipients,
    inserts: alertInserts.map(i => ({
      wall: i.wall,
      seq: i.seq,
      idDigest: i.params?.id ?? null,
      dedup: i.params?.dedup ?? null,
      kind: i.params?.kind ?? null,
      rcptDigest: i.params?.rcpt ?? null,
      outcome: i.params?.outcome ?? null,
      runIdDigest: i.params?.runId ?? null,
      changes: i.changes,
      lastInsertRowid: i.lastInsertRowid ?? null,
    })),
    unrelatedOutboxInserts: inserts.length - alertInserts.length,
    actualDoneRead: doneRead
      ? { wall: doneRead.wall, seq: doneRead.seq, runIdDigest: doneRead.result?.row?.id ?? null, nullPoll: doneRead.nullPoll ?? null }
      : null,
    claimsRead: claimsRead
      ? {
          wall: claimsRead.wall,
          seq: claimsRead.seq,
          count: observedCount,
          rows: claimsRead.result?.rows ?? [],
          likeRunId: claimsRead.params?.likeRunId ?? null,
        }
      : null,
    committedEnqueueVisibility: committedBeforeRead
      ? { wall: committedBeforeRead.wall, count: committedBeforeRead.count, by: 'sidecar-readOnly-sample' }
      : claimsOk
        ? { wall: claimsRead.wall, count: observedCount, by: 'actual-claims-read-independent-connection' }
        : matchingAfterRead
          ? { wall: matchingAfterRead.wall, count: matchingAfterRead.count, by: 'sidecar-readOnly-sample-after-read (lag evidence)' }
          : null,
    pass: {
      scheduleNote: 'post-commit un-awaited runEmailDeliveryPass().catch(...) — schedule site observed via its statement footprint',
      firstWall: passFirstWall,
      lastWall: passLastWall,
      purge: purge ? { changes: purge.changes, wall: purge.wall } : null,
      dueSelectCount: dueSelects.length,
      selectedIds,
      attemptCas: attemptCas.map(a => ({ idDigest: a.params?.id ?? null, prevAttempt: a.params?.prevAttempt ?? null, changes: a.changes, wall: a.wall })),
      terminalPerRow: [...terminalByRow.values()],
      confirmedFinish,
      rightCensored: rightCensored,
      sendNote: 'send outcomes failed-by-design on this fixture (loopback SMTP port 1) — claims, not delivery, are the boundary',
    },
    dbIdentity,
    writerProc: procIdentity.writer ?? null,
    readerProc: procIdentity.reader ?? null,
    inProcessCompletion:
      done && triggerRead && alertInserts.length > 0
        ? {
            observed: alertInserts.every(i => i.wall >= done.wall),
            note: 'terminal done CAS precedes the producer decision + enqueues inside the server process (statement plane)',
          }
        : { observed: false, note: 'missing done/trigger/insert pair — completion not demonstrated in-process' },
  };
  if (done && done.changes !== 1) problems.push(`terminal done update did not land (changes=${done.changes})`);
  if (alertInserts.length > 0 && alertInserts.some(i => i.error)) problems.push('enqueue insert errors captured — cannot count as clean');
  if (confirmedFinish === false && rightCensored.length === 0 && selectedIds.length > 0) {
    problems.push('delivery pass neither confirmed finished nor honestly right-censored');
  }
  if (!problems.some(p => p.includes('decisive event')) && classification === 'unclassified') {
    problems.push('outbox lifecycle could not be classified from the joined events');
  }

  if (triggerRead) observed.push('producer trigger eligibility read (writer)');
  if (recipients) observed.push('recipient claim-set query (writer)');
  if (alertInserts.length) observed.push(`${alertInserts.length} restore_alert enqueue insert(s) (writer)`);
  if (doneRead) observed.push('actual done poll resolution (reader :1001)');
  if (claimsRead) observed.push(`actual claims read (reader :1002, count=${observedCount})`);
  if (committedBeforeRead) observed.push('committed enqueue visibility (sidecar)');
  if (confirmedFinish) observed.push('delivery pass confirmed finished (statement footprint)');

  const coverage = {
    observed,
    unknown,
    rightCensored,
    plane: {
      writerInProcess: inserts.length || done ? 'sqlite statement plane (reader-preload, writer role)' : 'absent',
      readerActual: doneRead || claimsRead ? 'actual assertion reads (reader-preload, reader role)' : 'absent',
      committedVisibility: obSeries.length > 0 ? 'independent read-only sidecar samples' : 'absent',
    },
  };

  return { join, coverage, classification: { class: classification, rationale }, problems };
}
