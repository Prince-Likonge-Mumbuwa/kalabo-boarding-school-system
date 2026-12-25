// @/services/repeatNotice.ts — telling parents their child should repeat,
// and recording whether they agree. Pure rules, no Firebase (tested in
// repeatNotice.spec.ts). Firestore is in repeatNoticeService.ts.
//
// The flow (Year Transition, before the transition is run):
//   1. "Check results" flags learners who failed more than five subjects
//      (repeatFlags.ts).
//   2. "Prepare parent notices" saves one notice per flagged learner, with a
//      consent code: repeat_notices/{year}_{learnerId}.
//   3. The admin prints the class list (report) and presses "Send SMS".
//      The SMS gives the reason, asks the parent to come to the office, and
//      gives the code for the Parent Portal.
//   4. Consent comes back either way:
//        • the parent signs at the office → the admin records Agreed / Not agreed
//        • the parent taps Agree / Not agree on the Parent Portal with the code
//   5. Anyone not Agreed is marked "Parent to come to the office"; the admin
//      decides after meeting them. Nothing is blocked.

import type { SubjectAverage } from './repeatFlags';

export type Consent = 'pending' | 'agreed' | 'refused';
export type ConsentVia = 'office' | 'portal';

export interface RepeatNotice {
  id: string;                    // `${year}_${learnerId}`
  year: number;                  // the year that was failed
  learnerId: string;
  learnerName: string;
  className: string;
  failed: SubjectAverage[];
  subjectsWritten: number;
  guardianName: string;
  guardianPhone: string;
  /** Consent code given in the SMS, for the Parent Portal. */
  code: string;
  smsSentAt: string | null;
  smsError: string | null;
  /** How many SMS have gone to this parent (first notice + office reminders). */
  smsCount: number;
  consent: Consent;
  consentVia: ConsentVia | null;
  consentAt: string | null;
  consentByName: string | null;  // admin who recorded it, or 'Parent (portal)'
  note: string;
  createdAt: string;
}

export const noticeId = (year: number, learnerId: string) => `${year}_${learnerId}`;

export const CONSENT_LABEL: Record<Consent, string> = {
  pending: 'No answer yet',
  agreed: 'Agreed',
  refused: 'Not agreed',
};

/** Anyone who has not agreed is asked to come to the admin office. */
export const needsOfficeVisit = (n: Pick<RepeatNotice, 'consent'>) => n.consent !== 'agreed';

// Letters and digits that cannot be mixed up when read from an SMS (no 0/O, 1/I/L).
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** A random consent code, e.g. "K7MQ2D". */
export function makeConsentCode(random: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_CHARS[Math.floor(random() * CODE_CHARS.length) % CODE_CHARS.length];
  return s;
}

/** What a parent typed → the code as stored (case, spaces and dashes ignored). */
export const normalizeConsentCode = (s: string) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** "Grade 9" from "Form 3A"/"Grade 9B" — the year being repeated, for the SMS. */
export const levelName = (className: string) => (className || '').replace(/\s*[A-Z]$/, '').trim() || className;

export function firstName(fullName: string): string {
  return (fullName || '').trim().split(/\s+/)[0] || fullName;
}

export const PORTAL_PATH = '/parent-portal';

/** The first SMS: reason, office, portal code. Kept near 2 SMS pages (≤ 300 characters). */
export function noticeSms(n: Pick<RepeatNotice, 'learnerName' | 'className' | 'failed' | 'year' | 'code'>, schoolShort: string, portalHost: string): string {
  const who = firstName(n.learnerName);
  const text =
    `${schoolShort}: ${who} (${n.className}) failed ${n.failed.length} subjects in ${n.year} and is recommended to repeat ${levelName(n.className)}. ` +
    `Please come to the school office to discuss and sign consent, or reply on ${portalHost}${PORTAL_PATH} with code ${n.code}.`;
  return text;
}

/** Reminder for parents who have not agreed: come to the office. */
export function officeSms(n: Pick<RepeatNotice, 'learnerName' | 'className' | 'consent'>, schoolShort: string): string {
  const who = firstName(n.learnerName);
  const why = n.consent === 'refused' ? 'You did not agree to' : 'We have not received your answer on';
  return `${schoolShort}: ${why} ${who} (${n.className}) repeating. Please come to the school office before schools open so that we can agree on the way forward.`;
}

export interface NoticeSummary {
  total: number;
  smsSent: number;
  smsNotSent: number;
  agreed: number;
  refused: number;
  pending: number;
  noPhone: number;
}

export function summarize(notices: RepeatNotice[]): NoticeSummary {
  const s: NoticeSummary = { total: notices.length, smsSent: 0, smsNotSent: 0, agreed: 0, refused: 0, pending: 0, noPhone: 0 };
  for (const n of notices) {
    if (n.smsSentAt) s.smsSent++; else s.smsNotSent++;
    s[n.consent]++;
    if (!n.guardianPhone) s.noPhone++;
  }
  return s;
}

/** Order for the report and screen: class, then name. */
export const byClassThenName = (a: RepeatNotice, b: RepeatNotice) =>
  a.className.localeCompare(b.className, undefined, { numeric: true }) || a.learnerName.localeCompare(b.learnerName);

/** What the Parent Portal may show a parent (no code, no notes). */
export interface PortalRepeatNotice {
  learnerId: string;
  learnerName: string;
  className: string;
  year: number;
  failed: Array<{ subjectName: string; average: number }>;
  subjectsWritten: number;
  consent: Consent;
  consentVia: ConsentVia | null;
}

export function toPortalNotice(n: RepeatNotice): PortalRepeatNotice {
  return {
    learnerId: n.learnerId,
    learnerName: n.learnerName,
    className: n.className,
    year: n.year,
    failed: n.failed.map(f => ({ subjectName: f.subjectName, average: f.average })),
    subjectsWritten: n.subjectsWritten,
    consent: n.consent,
    consentVia: n.consentVia,
  };
}

/** Plain text that is safe to put into the printed HTML report. */
export const escapeHtml = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
