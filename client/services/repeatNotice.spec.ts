import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
const sms = vi.hoisted(() => ({ calls: [] as any[], fail: new Set<string>() }));
const pub = vi.hoisted(() => ({ released: true }));
vi.mock('./resultsPublication', () => ({ isTermReleased: async () => pub.released }));
const flagsHolder = vi.hoisted(() => ({ map: new Map<string, any>() }));
vi.mock('./repeatFlagsLoader', () => ({ loadRepeatFlags: async () => flagsHolder.map }));
vi.mock('./smsService', () => ({
  smsService: {
    sendAnnouncement: async (p: any) => {
      sms.calls.push(p);
      if (sms.fail.has(p.target.studentId)) throw new Error('Network down');
      return { sent: 1, failedList: [] };
    },
  },
}));

import { resetStore, getDocData } from '../test/fakeFirestore';
import {
  concludeBlocker, consultationProgress, makeConsentCode, needsOfficeVisit, noticeSms, normalizeConsentCode, officeSms, outcomeDecision,
  summarize, levelName, transitionGate, type RepeatNotice,
} from './repeatNotice';
import {
  concludeConsultation, getConsultation, listNotices, loadConsultationState, loadFlaggedLearners, portalConsent, portalNotices,
  recheckConsultation, recordConsent, recordOutcome, reopenConsultation, sendNoticeSms, sendOfficeSms, startConsultation,
} from './repeatNoticeService';

const failed = (n: number) => Array.from({ length: n }, (_, i) => ({ subjectId: `s${i}`, subjectName: `Subject ${i}`, average: 20 + i, tests: 9 }));
const flag = (id: string, n = 6) => ({ learnerId: id, subjectsWritten: 9, failed: failed(n), shouldRepeat: true });

describe('repeat notice rules', () => {
  it('makes codes without look-alike characters, and reads codes typed loosely', () => {
    const code = makeConsentCode(() => 0.5);
    expect(code).toMatch(/^[A-HJ-KMNP-Z2-9]{6}$/);
    expect(normalizeConsentCode(' k7m-q2d ')).toBe('K7MQ2D');
  });

  it('writes the SMS: reason, office and portal code, within two SMS pages', () => {
    const text = noticeSms({ learnerName: 'Chola Mwale Banda', className: 'Grade 9B', failed: failed(6), year: 2026, code: 'K7MQ2D' }, 'Kalabo Boarding Sec', 'www.kalaboboarding.com');
    expect(text).toContain('Chola (Grade 9B) failed 6 subjects in 2026');
    expect(text).toContain('repeat Grade 9');
    expect(text).toContain('school office');
    expect(text).toContain('www.kalaboboarding.com/parent-portal with code K7MQ2D');
    expect(text.length).toBeLessThanOrEqual(306);
    expect(officeSms({ learnerName: 'Chola', className: 'Form 1A', consent: 'refused' }, 'KBS')).toMatch(/^KBS: You did not agree to Chola/);
    expect(levelName('Form 1A')).toBe('Form 1');
  });

  it('everyone who has not agreed (and has no outcome yet) must come to the office; summary counts', () => {
    expect([needsOfficeVisit({ consent: 'agreed' }), needsOfficeVisit({ consent: 'refused' }), needsOfficeVisit({ consent: 'pending' })]).toEqual([false, true, true]);
    expect(needsOfficeVisit({ consent: 'refused', outcome: 'transfer' })).toBe(false);
    const s = summarize([
      { consent: 'agreed', smsSentAt: 'x', guardianPhone: '097' },
      { consent: 'pending', smsSentAt: null, guardianPhone: '' },
      { consent: 'pending', smsSentAt: null, guardianPhone: '', withdrawn: true },
    ] as RepeatNotice[]);
    expect(s).toEqual({ total: 2, smsSent: 1, smsNotSent: 1, agreed: 1, refused: 0, pending: 1, noPhone: 1 });
  });

  it('progress, concluding, and what the transition does with each outcome', () => {
    const ns = [{ outcome: 'repeat' }, { outcome: 'transfer' }, { outcome: null }, { outcome: null, withdrawn: true }] as RepeatNotice[];
    expect(consultationProgress(ns)).toEqual({ learners: 3, concluded: 2, open: 1, repeat: 1, promote: 0, transfer: 1, withdrawn: 1 });
    expect(concludeBlocker(ns)).toBe('1 learner has no outcome yet.');
    expect(concludeBlocker(ns.filter(n => n.outcome))).toBeNull();
    expect([outcomeDecision('repeat'), outcomeDecision('promote'), outcomeDecision('transfer')]).toEqual([
      { action: 'repeat' }, null, { action: 'leave', reason: 'Transferred out (parent did not agree to repeat)' },
    ]);
    expect(transitionGate(null, [], 2026).kind).toBe('none');
    expect(transitionGate({ status: 'open' } as any, ns, 2026)).toEqual({ kind: 'open', message: expect.stringContaining('2 of 3 learners concluded') });
    expect(transitionGate({ status: 'concluded' } as any, ns, 2026)).toEqual({ kind: 'concluded' });
  });
});

describe('the consultation in Firestore', () => {
  const admin = { uid: 'ADMIN', name: 'Head' };
  beforeEach(() => {
    sms.calls = []; sms.fail = new Set(); pub.released = true;
    flagsHolder.map = new Map([['a', flag('a')], ['b', flag('b', 7)], ['c', flag('c')], ['gone', flag('gone')]]);
    resetStore({
      classes: { F1A: { name: 'Form 1A' }, G9A: { name: 'Grade 9A' } },
      learners: {
        a: { fullName: 'Ann Phiri', classId: 'G9A', status: 'active', guardian: 'Mrs Phiri', guardianPhone: '0977000001' },
        b: { fullName: 'Ben Zulu', classId: 'F1A', className: 'Form 1B', status: 'active', guardian: 'Mr Zulu', guardianPhone: '' },
        c: { fullName: 'Cate Mumba', classId: 'F1A', status: 'active', guardian: 'Mr Mumba', guardianPhone: '0977000003' },
        gone: { fullName: 'Left Already', classId: 'F1A', status: 'transferred' },
      },
    });
  });

  const start = async () => startConsultation(2026, await loadFlaggedLearners(2026), admin);

  it('flags only learners still at school, and starts only once Term 3 is published', async () => {
    const flagged = await loadFlaggedLearners(2026);
    expect(flagged.map(f => [f.fullName, f.className])).toEqual([['Cate Mumba', 'Form 1A'], ['Ben Zulu', 'Form 1B'], ['Ann Phiri', 'Grade 9A']]);
    pub.released = false;
    await expect(startConsultation(2026, flagged, admin)).rejects.toThrow(/Publish the Term 3 2026 results first/);
    pub.released = true;
    const notices = await startConsultation(2026, flagged, admin);
    expect(notices.map(n => [n.id, n.guardianName, n.consent, n.outcome, n.code.length])).toEqual([
      ['2026_c', 'Mr Mumba', 'pending', null, 6], ['2026_b', 'Mr Zulu', 'pending', null, 6], ['2026_a', 'Mrs Phiri', 'pending', null, 6],
    ]);
    expect(await getConsultation(2026)).toMatchObject({ status: 'open', startedByName: 'Head' });
    await expect(startConsultation(2026, flagged, admin)).rejects.toThrow(/already started/);
  });

  it('re-checking after a correction adds new learners, withdraws those no longer flagged, keeps answers', async () => {
    await start();
    await recordConsent((await listNotices(2026)).find(n => n.learnerId === 'a')!, 'agreed', 'Head', 'Signed by mother');
    const codeA = getDocData('repeat_notices', '2026_a')!.code;
    // A Maths mark for Cate was corrected: she is no longer flagged. Dan is now flagged.
    flagsHolder.map = new Map([['a', flag('a', 8)], ['b', flag('b')], ['d', flag('d')]]);
    const { store } = await import('../test/fakeFirestore');
    store.get('learners')!.set('d', { fullName: 'Dan Lungu', classId: 'F1A', status: 'active', guardian: 'Mrs Lungu', guardianPhone: '0977000004' });
    expect(await recheckConsultation(2026, await loadFlaggedLearners(2026))).toEqual({ added: 1, withdrawn: 1 });
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ code: codeA, consent: 'agreed', note: 'Signed by mother', withdrawn: false });
    expect(getDocData('repeat_notices', '2026_a')!.failed).toHaveLength(8);
    expect(getDocData('repeat_notices', '2026_c')!.withdrawn).toBe(true);
    expect(getDocData('repeat_notices', '2026_d')).toMatchObject({ learnerName: 'Dan Lungu', withdrawn: false, outcome: null });
    // Withdrawn learners do not hold up concluding.
    const ns = await listNotices(2026);
    for (const n of ns.filter(n => !n.withdrawn)) await recordOutcome(n, 'repeat', 'Head');
    await concludeConsultation(2026, admin);
    await expect(recheckConsultation(2026, [])).rejects.toThrow(/Reopen it/);
  });

  it('records outcomes; concluding needs every learner settled; reopen; the transition gate follows', async () => {
    await start();
    let ns = await listNotices(2026);
    const byId = (id: string) => ns.find(n => n.learnerId === id)!;
    await recordOutcome(byId('a'), 'repeat', 'Head');
    await recordOutcome(byId('b'), 'transfer', 'Head', 'Moving to Mongu');
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ outcome: 'repeat', consent: 'agreed', consentVia: 'office' });
    expect(getDocData('repeat_notices', '2026_b')).toMatchObject({ outcome: 'transfer', consent: 'refused', note: 'Moving to Mongu' });
    await expect(concludeConsultation(2026, admin)).rejects.toThrow(/1 learner has no outcome yet/);
    ns = await listNotices(2026);
    expect(transitionGate(await getConsultation(2026), ns, 2026).kind).toBe('open');

    await recordOutcome(byId('c'), 'promote', 'Head');
    await concludeConsultation(2026, admin);
    const state = await loadConsultationState(2026);
    expect(state.consultation).toMatchObject({ status: 'concluded', concludedByName: 'Head' });
    expect(transitionGate(state.consultation, state.notices, 2026).kind).toBe('concluded');
    await expect(recordOutcome(byId('c'), 'repeat', 'Head')).rejects.toThrow(/concluded. Reopen it/);
    await reopenConsultation(2026, admin);
    await recordOutcome(byId('c'), 'repeat', 'Head');
    expect(getDocData('repeat_notices', '2026_c')!.outcome).toBe('repeat');
  });

  it('sends the SMS: skips a learner with no phone, records failures, counts reminders', async () => {
    const notices = await start();
    sms.fail.add('c');
    const progress: number[] = [];
    const run = await sendNoticeSms(notices, { uid: 'ADMIN', name: 'Head' }, 'KBS', 'www.kalaboboarding.com', d => progress.push(d));
    expect(run.sent).toBe(1);
    expect(run.failed).toEqual([
      { learnerName: 'Cate Mumba', reason: 'Network down' },
      { learnerName: 'Ben Zulu', reason: 'No guardian phone number on the learner record.' },
    ]);
    expect(progress).toEqual([1, 2, 3]);
    expect(sms.calls.find(c => c.target.studentId === 'a').message).toContain('code ' + notices.find(n => n.learnerId === 'a')!.code);
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ smsCount: 1, smsError: null });
    expect(getDocData('repeat_notices', '2026_c')).toMatchObject({ smsSentAt: null, smsError: 'Network down' });
    const a = (await listNotices(2026)).find(n => n.learnerId === 'a')!;
    await sendOfficeSms([a], { uid: 'ADMIN', name: 'Head' }, 'KBS');
    expect(sms.calls[sms.calls.length - 1].message).toContain('come to the school office');
    expect(getDocData('repeat_notices', '2026_a')!.smsCount).toBe(2);
  });

  it('Parent Portal: agreeing settles "repeats"; not agreeing leaves it for the office; closed after conclusion', async () => {
    const notices = await start();
    const a = notices.find(n => n.learnerId === 'a')!;
    const c = notices.find(n => n.learnerId === 'c')!;
    expect((await portalNotices(['a'])).map(n => [n.learnerName, n.consent, n.closed])).toEqual([['Ann Phiri', 'pending', false]]);
    expect(JSON.stringify(await portalNotices(['a']))).not.toContain(a.code);

    await expect(portalConsent(['a'], 'c', 2026, c.code, 'agreed')).rejects.toThrow(/not linked/);
    await expect(portalConsent(['a'], 'a', 2026, 'WRONG1', 'agreed')).rejects.toThrow(/code is not correct/);
    expect(await portalConsent(['a'], 'a', 2026, a.code.toLowerCase(), 'refused')).toMatchObject({ consent: 'refused', outcome: null });
    expect(needsOfficeVisit(fromStore('2026_a'))).toBe(true);
    expect(await portalConsent(['a'], 'a', 2026, a.code, 'agreed')).toMatchObject({ consent: 'agreed', outcome: 'repeat' });
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ outcome: 'repeat', outcomeByName: 'Parent (portal)' });

    // What the office records cannot be changed online.
    await recordOutcome(c, 'transfer', 'Head');
    await expect(portalConsent(['c'], 'c', 2026, c.code, 'agreed')).rejects.toThrow(/already recorded at the school office/);

    // Once concluded, the portal shows it closed and takes no answers.
    await recordOutcome(notices.find(n => n.learnerId === 'b')!, 'promote', 'Head');
    await concludeConsultation(2026, admin);
    expect((await portalNotices(['a']))[0].closed).toBe(true);
    await expect(portalConsent(['a'], 'a', 2026, a.code, 'refused')).rejects.toThrow(/closed this consultation/);
  });
});

function fromStore(id: string): RepeatNotice {
  return { ...(getDocData('repeat_notices', id) as any), id };
}
