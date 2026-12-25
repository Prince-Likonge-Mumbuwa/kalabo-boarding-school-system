// @/services/repeatNotice.ts — the repeat consultation with parents.
// Pure rules, no Firebase (tested in repeatNotice.spec.ts). Firestore is in
// repeatNoticeService.ts; the admin page is pages/admin/RepeatConsultation.tsx.
//
// The process (between the end of the year and the year transition):
//   1. Term 3 results are published (Admin dashboard → Publish results).
//   2. Admin → Repeat Consultation → "Check results and start": learners who
//      failed more than five subjects are flagged (repeatFlags.ts) and one
//      notice is saved per learner, with a consent code:
//        repeat_consultations/{year}            the consultation (open / concluded)
//        repeat_notices/{year}_{learnerId}      one learner
//   3. The admin prints the list, SMSes the parents (reason, office, portal code).
//   4. Parents answer: at the office (the admin records it) or on the Parent
//      Portal with the code. Anyone who has not agreed is asked to come to the
//      office.
//   5. Each learner gets an OUTCOME: repeats, promoted (parent did not agree and
//      the school accepts), or transferring out. A parent agreeing on the portal
//      sets "repeats" by itself; everything else is recorded by the admin.
//   6. When every learner has an outcome the admin concludes the consultation.
//   7. Year Transition only runs once the consultation is concluded, and fills
//      in each learner from the outcome (repeat / promote / leaves school).

import type { SubjectAverage } from './repeatFlags';

export type Consent = 'pending' | 'agreed' | 'refused';
export type ConsentVia = 'office' | 'portal';
/** What will happen to the learner. null = not concluded yet. */
export type Outcome = 'repeat' | 'promote' | 'transfer';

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
  outcome: Outcome | null;
  outcomeAt: string | null;
  outcomeByName: string | null;
  /** No longer flagged after the results were checked again (e.g. a mark was corrected). */
  withdrawn: boolean;
}

export type ConsultationStatus = 'open' | 'concluded';

export interface RepeatConsultation {
  year: number;
  status: ConsultationStatus;
  startedAt: string;
  startedByName: string;
  lastCheckedAt: string;
  concludedAt: string | null;
  concludedByName: string | null;
}

export const noticeId = (year: number, learnerId: string) => `${year}_${learnerId}`;

export const CONSENT_LABEL: Record<Consent, string> = {
  pending: 'No answer yet',
  agreed: 'Agreed',
  refused: 'Not agreed',
};

export const OUTCOME_LABEL: Record<Outcome, string> = {
  repeat: 'Repeats',
  promote: 'Promoted (parent did not agree)',
  transfer: 'Transferring out',
};

/** Short form for badges. */
export const OUTCOME_SHORT: Record<Outcome, string> = { repeat: 'Repeats', promote: 'Promoted', transfer: 'Transferring out' };

/**
 * Anyone who has not agreed, and whose outcome is not settled yet, is asked to
 * come to the admin office.
 */
export const needsOfficeVisit = (n: Pick<RepeatNotice, 'consent'> & Partial<Pick<RepeatNotice, 'outcome' | 'withdrawn'>>) =>
  !n.withdrawn && !n.outcome && n.consent !== 'agreed';

/** A learner is done when they have an outcome, or are no longer flagged. */
export const isConcluded = (n: Pick<RepeatNotice, 'outcome' | 'withdrawn'>) => n.withdrawn || n.outcome !== null;

export interface ConsultationProgress {
  learners: number;      // still flagged
  concluded: number;
  open: number;
  repeat: number;
  promote: number;
  transfer: number;
  withdrawn: number;
}

export function consultationProgress(notices: RepeatNotice[]): ConsultationProgress {
  const p: ConsultationProgress = { learners: 0, concluded: 0, open: 0, repeat: 0, promote: 0, transfer: 0, withdrawn: 0 };
  for (const n of notices) {
    if (n.withdrawn) { p.withdrawn++; continue; }
    p.learners++;
    if (n.outcome) { p.concluded++; p[n.outcome]++; } else p.open++;
  }
  return p;
}

/** Why the consultation cannot be concluded yet, or null when it can. */
export function concludeBlocker(notices: RepeatNotice[]): string | null {
  const p = consultationProgress(notices);
  if (p.open > 0) return `${p.open} learner${p.open === 1 ? ' has' : 's have'} no outcome yet.`;
  return null;
}

/** The parent's answer that goes with an outcome the admin records at the office. */
export function consentForOutcome(outcome: Outcome | null, current: Consent): Consent {
  if (outcome === 'repeat') return current === 'pending' ? 'agreed' : current;
  if (outcome === 'promote' || outcome === 'transfer') return 'refused';
  return current;
}

export const TRANSFER_REASON = 'Transferred out (parent did not agree to repeat)';

/** What Year Transition does with an outcome. 'promote' keeps the normal move. */
export function outcomeDecision(outcome: Outcome | null): { action: 'repeat' } | { action: 'leave'; reason: string } | null {
  if (outcome === 'repeat') return { action: 'repeat' };
  if (outcome === 'transfer') return { action: 'leave', reason: TRANSFER_REASON };
  return null;
}

/**
 * Can Year Transition run for this year? Only once the consultation is
 * concluded. With no consultation at all the admin must say so explicitly.
 */
export type TransitionGate =
  | { kind: 'concluded' }
  | { kind: 'open'; message: string }
  | { kind: 'none'; message: string };

export function transitionGate(consultation: RepeatConsultation | null, notices: RepeatNotice[], year: number): TransitionGate {
  if (!consultation) {
    return { kind: 'none', message: `No repeat consultation was held for ${year}. Learners who failed more than five subjects have not been checked and their parents have not been consulted.` };
  }
  if (consultation.status !== 'concluded') {
    const p = consultationProgress(notices);
    return { kind: 'open', message: `The ${year} repeat consultation is still open (${p.concluded} of ${p.learners} learners concluded). Conclude it before running the transition.` };
  }
  return { kind: 'concluded' };
}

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
  const s: NoticeSummary = { total: 0, smsSent: 0, smsNotSent: 0, agreed: 0, refused: 0, pending: 0, noPhone: 0 };
  for (const n of notices) {
    if (n.withdrawn) continue;
    s.total++;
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
  outcome: Outcome | null;
  /** The consultation is concluded: answers can no longer be changed online. */
  closed: boolean;
}

export function toPortalNotice(n: RepeatNotice, closed = false): PortalRepeatNotice {
  return {
    learnerId: n.learnerId,
    learnerName: n.learnerName,
    className: n.className,
    year: n.year,
    failed: n.failed.map(f => ({ subjectName: f.subjectName, average: f.average })),
    subjectsWritten: n.subjectsWritten,
    consent: n.consent,
    consentVia: n.consentVia,
    outcome: n.outcome,
    closed,
  };
}

/** Plain text that is safe to put into the printed HTML report. */
export const escapeHtml = (s: string) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
