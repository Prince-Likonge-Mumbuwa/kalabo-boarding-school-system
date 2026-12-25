// @/services/repeatNoticeService.ts — repeat notices in Firestore.
//
//   repeat_notices/{year}_{learnerId}   one per flagged learner (rules: admin only;
//                                       the Parent Portal reaches it through the
//                                       Cloud Function `portal`)
//
// Admin side (Year Transition): prepareNotices, listNotices, recordConsent,
// sendNoticeSms, sendOfficeSms.
// Parent Portal side (runs inside the `portal` function with admin rights,
// see sms-functions/portal/portalCore.ts): portalNotices, portalConsent.
//
// The rules themselves (codes, SMS wording, who must come to the office) are
// in repeatNotice.ts.
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { RepeatFlag } from './repeatFlags';
import {
  makeConsentCode, noticeId, noticeSms, normalizeConsentCode, officeSms, toPortalNotice,
  type Consent, type PortalRepeatNotice, type RepeatNotice,
} from './repeatNotice';

const COL = 'repeat_notices';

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
  };
}

export interface FlaggedLearner {
  learnerId: string;
  fullName: string;
  className: string;
  flag: RepeatFlag;
}

/**
 * Saves a notice for each flagged learner. A notice that already exists keeps
 * its code, SMS history and consent; only the subjects, class and guardian
 * details are refreshed (results may have been corrected since).
 */
export async function prepareNotices(year: number, flagged: FlaggedLearner[]): Promise<RepeatNotice[]> {
  const now = new Date().toISOString();
  const out: RepeatNotice[] = [];
  for (const f of flagged) {
    const id = noticeId(year, f.learnerId);
    const ref = doc(db, COL, id);
    const [existing, learner] = await Promise.all([getDoc(ref), getDoc(doc(db, 'learners', f.learnerId))]);
    const l: any = learner.exists() ? learner.data() : {};
    const fresh = {
      year,
      learnerId: f.learnerId,
      learnerName: f.fullName,
      className: f.className,
      failed: f.flag.failed,
      subjectsWritten: f.flag.subjectsWritten,
      guardianName: l.guardian || '',
      guardianPhone: l.guardianPhone || l.parentPhone || '',
      updatedAt: now,
    };
    if (existing.exists()) {
      await updateDoc(ref, fresh);
      out.push(fromDoc(id, { ...existing.data(), ...fresh }));
    } else {
      const created = { ...fresh, code: makeConsentCode(), smsSentAt: null, smsError: null, smsCount: 0, consent: 'pending', consentVia: null, consentAt: null, consentByName: null, note: '', createdAt: now };
      await setDoc(ref, created);
      out.push(fromDoc(id, created));
    }
  }
  return out;
}

export async function listNotices(year: number): Promise<RepeatNotice[]> {
  const snap = await getDocs(query(collection(db, COL), where('year', '==', year)));
  return snap.docs.map(d => fromDoc(d.id, d.data()));
}

/** The admin records what the parent signed at the office (or resets to "no answer"). */
export async function recordConsent(n: RepeatNotice, consent: Consent, byName: string, note?: string): Promise<void> {
  await updateDoc(doc(db, COL, n.id), {
    consent,
    consentVia: consent === 'pending' ? null : 'office',
    consentAt: consent === 'pending' ? null : new Date().toISOString(),
    consentByName: consent === 'pending' ? null : byName,
    ...(note !== undefined ? { note: note.trim().slice(0, 500) } : {}),
  });
}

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

/** Notices for a guardian's children (any year still on file), newest first. */
export async function portalNotices(childIds: string[]): Promise<PortalRepeatNotice[]> {
  const out: RepeatNotice[] = [];
  for (const id of childIds) {
    const snap = await getDocs(query(collection(db, COL), where('learnerId', '==', id)));
    snap.docs.forEach(d => out.push(fromDoc(d.id, d.data())));
  }
  return out.sort((a, b) => b.year - a.year).map(toPortalNotice);
}

/**
 * A parent answers on the portal. The code from the SMS proves they received
 * it. A decision already recorded at the office is not changed from the portal.
 */
export async function portalConsent(childIds: string[], learnerId: string, year: number, code: string, decision: 'agreed' | 'refused'): Promise<PortalRepeatNotice> {
  if (!childIds.includes(learnerId)) throw new Error('That learner is not linked to this phone number.');
  if (decision !== 'agreed' && decision !== 'refused') throw new Error('Please choose Agree or Do not agree.');
  const ref = doc(db, COL, noticeId(year, learnerId));
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('There is no repeat notice for this learner.');
  const n = fromDoc(snap.id, snap.data());
  if (!n.code || normalizeConsentCode(code) !== n.code) throw new Error('That code is not correct. Please use the code in the SMS from the school.');
  if (n.consentVia === 'office') throw new Error('Your answer was already recorded at the school office. Please contact the office to change it.');
  const now = new Date().toISOString();
  const update = { consent: decision, consentVia: 'portal', consentAt: now, consentByName: 'Parent (portal)' };
  await updateDoc(ref, update);
  return toPortalNotice({ ...n, ...update } as RepeatNotice);
}
