// @/services/repeatNoticeService.ts — the repeat consultation in Firestore.
//
//   repeat_consultations/{year}          the consultation: open / concluded
//   repeat_notices/{year}_{learnerId}    one flagged learner: guardian, SMS,
//                                        consent code, parent's answer, outcome
//   (rules: admin only; the Parent Portal goes through the Cloud Function `portal`)
//
// Admin (pages/admin/RepeatConsultation.tsx):
//   loadFlaggedLearners → startConsultation → sendNoticeSms / sendOfficeSms →
//   recordConsent / recordOutcome → recheckConsultation (after corrections) →
//   concludeConsultation (or reopenConsultation)
// Year Transition: loadConsultationState (gate + outcomes).
// Parent Portal (inside the `portal` function): portalNotices, portalConsent.
//
// The rules themselves are in repeatNotice.ts.
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { RepeatFlag } from './repeatFlags';
import {
  concludeBlocker, consentForOutcome, makeConsentCode, noticeId, noticeSms, normalizeConsentCode, officeSms, toPortalNotice,
  type Consent, type Outcome, type PortalRepeatNotice, type RepeatConsultation, type RepeatNotice,
} from './repeatNotice';

const COL = 'repeat_notices';
const CONSULT = 'repeat_consultations';

function fromDoc(id: string, x: any): RepeatNotice {
  return {
    id,
    year: Number(x.year),
    learnerId: x.learnerId,
    learnerName: x.learnerName || '',
    className: x.className || '',
    failed: Array.isArray(x.failed) ? x.failed : [],
    subjectsWritten: Number(x.subjectsWritten) || 0,
    guardianName: x.guardianName || '',
    guardianPhone: x.guardianPhone || '',
    code: x.code || '',
    smsSentAt: x.smsSentAt ?? null,
    smsError: x.smsError ?? null,
    smsCount: Number(x.smsCount) || 0,
    consent: (['agreed', 'refused'].includes(x.consent) ? x.consent : 'pending') as Consent,
    consentVia: x.consentVia ?? null,
    consentAt: x.consentAt ?? null,
    consentByName: x.consentByName ?? null,
    note: x.note || '',
    createdAt: x.createdAt || '',
    outcome: (['repeat', 'promote', 'transfer'].includes(x.outcome) ? x.outcome : null) as Outcome | null,
    outcomeAt: x.outcomeAt ?? null,
    outcomeByName: x.outcomeByName ?? null,
    withdrawn: x.withdrawn === true,
  };
}

function consultationFromDoc(x: any): RepeatConsultation {
  return {
    year: Number(x.year),
    status: x.status === 'concluded' ? 'concluded' : 'open',
    startedAt: x.startedAt || '',
    startedByName: x.startedByName || '',
    lastCheckedAt: x.lastCheckedAt || x.startedAt || '',
    concludedAt: x.concludedAt ?? null,
    concludedByName: x.concludedByName ?? null,
  };
}

export interface FlaggedLearner {
  learnerId: string;
  fullName: string;
  className: string;
  flag: RepeatFlag;
}

export interface Actor { uid: string; name: string }

// ───────────────────────────── Reading ─────────────────────────────

export async function getConsultation(year: number): Promise<RepeatConsultation | null> {
  const snap = await getDoc(doc(db, CONSULT, String(year)));
  return snap.exists() ? consultationFromDoc(snap.data()) : null;
}

export async function listNotices(year: number): Promise<RepeatNotice[]> {
  const snap = await getDocs(query(collection(db, COL), where('year', '==', year)));
  return snap.docs.map(d => fromDoc(d.id, d.data()));
}

/** Everything the consultation page and Year Transition need for one year. */
export async function loadConsultationState(year: number): Promise<{ consultation: RepeatConsultation | null; notices: RepeatNotice[] }> {
  const [consultation, notices] = await Promise.all([getConsultation(year), listNotices(year)]);
  return { consultation, notices };
}

/**
 * Reads the year's results and returns the flagged learners who are still
 * at school, with their name and class. (Reads every result of the year:
 * run it from a button, not on page load.)
 */
export async function loadFlaggedLearners(year: number): Promise<FlaggedLearner[]> {
  const { loadRepeatFlags } = await import('./repeatFlagsLoader');
  const flags = await loadRepeatFlags(year);
  if (flags.size === 0) return [];
  const classNames = new Map<string, string>();
  const classes = await getDocs(collection(db, 'classes'));
  classes.docs.forEach(d => classNames.set(d.id, (d.data() as any).name || ''));
  // The flagged learners are read in groups of 25 at the same time, not one by one.
  const list = [...flags];
  const snaps: Array<Awaited<ReturnType<typeof getDoc>>> = [];
  for (let i = 0; i < list.length; i += 25) {
    snaps.push(...(await Promise.all(list.slice(i, i + 25).map(([learnerId]) => getDoc(doc(db, 'learners', learnerId))))));
  }
  const out: FlaggedLearner[] = [];
  for (const [k, [learnerId, flag]] of list.entries()) {
    const snap = snaps[k]!;
    if (!snap.exists()) continue;
    const l: any = snap.data();
    if (l.status && l.status !== 'active') continue; // graduated, transferred …
    out.push({ learnerId, fullName: l.fullName || l.name || learnerId, className: l.className || classNames.get(l.classId) || '', flag });
  }
  return out.sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true }) || a.fullName.localeCompare(b.fullName));
}

// ───────────────────────────── Writing ─────────────────────────────

async function guardianOf(learnerId: string): Promise<{ guardianName: string; guardianPhone: string }> {
  const snap = await getDoc(doc(db, 'learners', learnerId));
  const l: any = snap.exists() ? snap.data() : {};
  return { guardianName: l.guardian || l.guardianName || '', guardianPhone: l.guardianPhone || l.parentPhone || '' };
}

/**
 * Saves/refreshes a notice per flagged learner and marks notices of learners
 * no longer flagged as withdrawn. A notice that exists keeps its code, SMS
 * history, answer and outcome; only the subjects, class and guardian are
 * refreshed. A withdrawn learner who is flagged again comes back.
 */
async function syncNotices(year: number, flagged: FlaggedLearner[], now: string): Promise<RepeatNotice[]> {
  const existing = new Map((await listNotices(year)).map(n => [n.learnerId, n]));
  const out: RepeatNotice[] = [];
  const flaggedIds = new Set<string>();
  for (const f of flagged) {
    flaggedIds.add(f.learnerId);
    const id = noticeId(year, f.learnerId);
    const fresh = {
      year,
      learnerId: f.learnerId,
      learnerName: f.fullName,
      className: f.className,
      failed: f.flag.failed,
      subjectsWritten: f.flag.subjectsWritten,
      ...(await guardianOf(f.learnerId)),
      withdrawn: false,
      updatedAt: now,
    };
    const old = existing.get(f.learnerId);
    if (old) {
      await updateDoc(doc(db, COL, id), fresh);
      out.push({ ...old, ...fresh });
    } else {
      const created = {
        ...fresh, code: makeConsentCode(), smsSentAt: null, smsError: null, smsCount: 0,
        consent: 'pending', consentVia: null, consentAt: null, consentByName: null, note: '', createdAt: now,
        outcome: null, outcomeAt: null, outcomeByName: null,
      };
      await setDoc(doc(db, COL, id), created);
      out.push(fromDoc(id, created));
    }
  }
  for (const old of existing.values()) {
    if (flaggedIds.has(old.learnerId)) continue;
    if (!old.withdrawn) await updateDoc(doc(db, COL, old.id), { withdrawn: true, updatedAt: now });
    out.push({ ...old, withdrawn: true });
  }
  return out;
}

/** Starts the consultation for a year (Term 3 results must be published). */
export async function startConsultation(year: number, flagged: FlaggedLearner[], by: Actor): Promise<RepeatNotice[]> {
  const { isTermReleased } = await import('./resultsPublication');
  if (!(await isTermReleased('Term 3', year))) {
    throw new Error(`Publish the Term 3 ${year} results first. The consultation starts once the year's results are final.`);
  }
  const ref = doc(db, CONSULT, String(year));
  const current = await getDoc(ref);
  if (current.exists()) throw new Error(`The ${year} consultation has already started.`);
  const now = new Date().toISOString();
  const notices = await syncNotices(year, flagged, now);
  await setDoc(ref, {
    year, status: 'open', startedAt: now, startedByUid: by.uid, startedByName: by.name, lastCheckedAt: now,
    concludedAt: null, concludedByName: null, flaggedCount: flagged.length,
  });
  return notices;
}

/** Checks the results again (e.g. after marks were corrected) while the consultation is open. */
export async function recheckConsultation(year: number, flagged: FlaggedLearner[]): Promise<{ added: number; withdrawn: number }> {
  const c = await getConsultation(year);
  if (!c) throw new Error(`The ${year} consultation has not started.`);
  if (c.status === 'concluded') throw new Error('The consultation is concluded. Reopen it to check the results again.');
  const before = await listNotices(year);
  const beforeActive = new Set(before.filter(n => !n.withdrawn).map(n => n.learnerId));
  const now = new Date().toISOString();
  const after = await syncNotices(year, flagged, now);
  await updateDoc(doc(db, CONSULT, String(year)), { lastCheckedAt: now, flaggedCount: flagged.length });
  return {
    added: after.filter(n => !n.withdrawn && !beforeActive.has(n.learnerId)).length,
    withdrawn: after.filter(n => n.withdrawn && beforeActive.has(n.learnerId)).length,
  };
}

async function requireOpen(year: number): Promise<void> {
  const c = await getConsultation(year);
  if (c?.status === 'concluded') throw new Error('The consultation is concluded. Reopen it to make changes.');
}

/** The admin records what the parent said at the office (or resets to "no answer"). */
export async function recordConsent(n: RepeatNotice, consent: Consent, byName: string, note?: string): Promise<void> {
  await requireOpen(n.year);
  await updateDoc(doc(db, COL, n.id), {
    consent,
    consentVia: consent === 'pending' ? null : 'office',
    consentAt: consent === 'pending' ? null : new Date().toISOString(),
    consentByName: consent === 'pending' ? null : byName,
    ...(note !== undefined ? { note: note.trim().slice(0, 500) } : {}),
  });
}

/**
 * The admin records the outcome (after meeting the parent, or the parent
 * agreed). The parent's answer is filled in to match when it was missing.
 */
export async function recordOutcome(n: RepeatNotice, outcome: Outcome | null, byName: string, note?: string): Promise<void> {
  await requireOpen(n.year);
  const now = new Date().toISOString();
  const consent = consentForOutcome(outcome, n.consent);
  const consentChanged = consent !== n.consent;
  await updateDoc(doc(db, COL, n.id), {
    outcome,
    outcomeAt: outcome ? now : null,
    outcomeByName: outcome ? byName : null,
    ...(consentChanged ? { consent, consentVia: 'office', consentAt: now, consentByName: byName } : {}),
    ...(note !== undefined ? { note: note.trim().slice(0, 500) } : {}),
  });
}

/** Closes the consultation. Every flagged learner must have an outcome. */
export async function concludeConsultation(year: number, by: Actor): Promise<void> {
  const c = await getConsultation(year);
  if (!c) throw new Error(`The ${year} consultation has not started.`);
  if (c.status === 'concluded') return;
  const blocker = concludeBlocker(await listNotices(year));
  if (blocker) throw new Error(`${blocker} Record an outcome for every learner first.`);
  await updateDoc(doc(db, CONSULT, String(year)), {
    status: 'concluded', concludedAt: new Date().toISOString(), concludedByUid: by.uid, concludedByName: by.name,
  });
}

/** Opens a concluded consultation again (before the transition has run). */
export async function reopenConsultation(year: number, by: Actor): Promise<void> {
  const c = await getConsultation(year);
  if (!c || c.status !== 'concluded') return;
  await updateDoc(doc(db, CONSULT, String(year)), {
    status: 'open', concludedAt: null, concludedByName: null, reopenedAt: new Date().toISOString(), reopenedByName: by.name,
  });
}

// ───────────────────────────── SMS ─────────────────────────────

export interface SmsSender { uid: string; name: string }
export interface SmsRun { sent: number; failed: Array<{ learnerName: string; reason: string }> }

async function sendOne(n: RepeatNotice, message: string, by: SmsSender): Promise<string | null> {
  if (!n.guardianPhone) return 'No guardian phone number on the learner record.';
  try {
    const { smsService } = await import('./smsService');
    const r: any = await smsService.sendAnnouncement({
      message,
      target: { type: 'student', studentId: n.learnerId } as any,
      senderName: by.name,
      senderUid: by.uid,
    });
    if (r && typeof r.sent === 'number' && r.sent < 1) return r.failedList?.[0]?.reason || 'The SMS was not sent.';
    return null;
  } catch (e) {
    return (e as Error).message || 'The SMS was not sent.';
  }
}

async function sendMany(notices: RepeatNotice[], text: (n: RepeatNotice) => string, by: SmsSender, onProgress?: (done: number, total: number) => void): Promise<SmsRun> {
  const run: SmsRun = { sent: 0, failed: [] };
  let done = 0;
  for (const n of notices) {
    const error = await sendOne(n, text(n), by);
    const now = new Date().toISOString();
    if (error) {
      run.failed.push({ learnerName: n.learnerName, reason: error });
      await updateDoc(doc(db, COL, n.id), { smsError: error });
    } else {
      run.sent++;
      await updateDoc(doc(db, COL, n.id), { smsSentAt: now, smsError: null, smsCount: n.smsCount + 1 });
    }
    onProgress?.(++done, notices.length);
  }
  return run;
}

/** First SMS: the reason, the office, and the portal code. */
export function sendNoticeSms(notices: RepeatNotice[], by: SmsSender, schoolSms: string, portalHost: string, onProgress?: (done: number, total: number) => void) {
  return sendMany(notices, n => noticeSms(n, schoolSms, portalHost), by, onProgress);
}

/** Reminder to parents who have not agreed: come to the office. */
export function sendOfficeSms(notices: RepeatNotice[], by: SmsSender, schoolSms: string, onProgress?: (done: number, total: number) => void) {
  return sendMany(notices, n => officeSms(n, schoolSms), by, onProgress);
}

// ───────────── Parent Portal (inside the `portal` Cloud Function) ─────────────

/** Notices for a guardian's children (still flagged), newest first. */
export async function portalNotices(childIds: string[]): Promise<PortalRepeatNotice[]> {
  const out: Array<{ n: RepeatNotice; closed: boolean }> = [];
  const closedByYear = new Map<number, boolean>();
  for (const id of childIds) {
    const snap = await getDocs(query(collection(db, COL), where('learnerId', '==', id)));
    for (const d of snap.docs) {
      const n = fromDoc(d.id, d.data());
      if (n.withdrawn) continue;
      if (!closedByYear.has(n.year)) closedByYear.set(n.year, (await getConsultation(n.year))?.status === 'concluded');
      out.push({ n, closed: closedByYear.get(n.year)! });
    }
  }
  return out.sort((a, b) => b.n.year - a.n.year).map(x => toPortalNotice(x.n, x.closed));
}

/**
 * A parent answers on the portal. The code from the SMS proves they received
 * it. Agreeing settles the outcome (repeats); not agreeing leaves it to a
 * meeting at the office. Answers recorded at the office, a settled outcome or
 * a concluded consultation cannot be changed from the portal.
 */
export async function portalConsent(childIds: string[], learnerId: string, year: number, code: string, decision: 'agreed' | 'refused'): Promise<PortalRepeatNotice> {
  if (!childIds.includes(learnerId)) throw new Error('That learner is not linked to this phone number.');
  if (decision !== 'agreed' && decision !== 'refused') throw new Error('Please choose Agree or Do not agree.');
  const ref = doc(db, COL, noticeId(year, learnerId));
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('There is no repeat notice for this learner.');
  const n = fromDoc(snap.id, snap.data());
  if (n.withdrawn) throw new Error('Your child is no longer recommended to repeat. Please contact the school office if you have questions.');
  if (!n.code || normalizeConsentCode(code) !== n.code) throw new Error('That code is not correct. Please use the code in the SMS from the school.');
  if ((await getConsultation(year))?.status === 'concluded') throw new Error('The school has closed this consultation. Please contact the school office.');
  if (n.consentVia === 'office' || (n.outcome && n.outcomeByName !== 'Parent (portal)')) {
    throw new Error('Your answer was already recorded at the school office. Please contact the office to change it.');
  }
  const now = new Date().toISOString();
  const update = decision === 'agreed'
    ? { consent: 'agreed', consentVia: 'portal', consentAt: now, consentByName: 'Parent (portal)', outcome: 'repeat', outcomeAt: now, outcomeByName: 'Parent (portal)' }
    : { consent: 'refused', consentVia: 'portal', consentAt: now, consentByName: 'Parent (portal)', outcome: null, outcomeAt: null, outcomeByName: null };
  await updateDoc(ref, update);
  return toPortalNotice({ ...n, ...update } as RepeatNotice, false);
}
