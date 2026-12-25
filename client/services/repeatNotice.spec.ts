import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
const sms = vi.hoisted(() => ({ calls: [] as any[], fail: new Set<string>() }));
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
  makeConsentCode, needsOfficeVisit, noticeSms, normalizeConsentCode, officeSms, summarize, levelName, type RepeatNotice,
} from './repeatNotice';
import { listNotices, portalConsent, portalNotices, prepareNotices, recordConsent, sendNoticeSms, sendOfficeSms } from './repeatNoticeService';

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

  it('everyone who has not agreed must come to the office; summary counts', () => {
    expect([needsOfficeVisit({ consent: 'agreed' }), needsOfficeVisit({ consent: 'refused' }), needsOfficeVisit({ consent: 'pending' })]).toEqual([false, true, true]);
    const s = summarize([
      { consent: 'agreed', smsSentAt: 'x', guardianPhone: '097' },
      { consent: 'pending', smsSentAt: null, guardianPhone: '' },
    ] as RepeatNotice[]);
    expect(s).toEqual({ total: 2, smsSent: 1, smsNotSent: 1, agreed: 1, refused: 0, pending: 1, noPhone: 1 });
  });
});

describe('repeat notices in Firestore', () => {
  beforeEach(() => {
    sms.calls = []; sms.fail = new Set();
    resetStore({
      learners: {
        a: { fullName: 'Ann Phiri', guardian: 'Mrs Phiri', guardianPhone: '0977000001' },
        b: { fullName: 'Ben Zulu', guardian: 'Mr Zulu', guardianPhone: '' },
        c: { fullName: 'Cate Mumba', guardian: 'Mr Mumba', guardianPhone: '0977000003' },
      },
    });
  });

  const prepare = () => prepareNotices(2026, [
    { learnerId: 'a', fullName: 'Ann Phiri', className: 'Grade 9A', flag: flag('a') },
    { learnerId: 'b', fullName: 'Ben Zulu', className: 'Form 1B', flag: flag('b', 7) },
    { learnerId: 'c', fullName: 'Cate Mumba', className: 'Form 2A', flag: flag('c') },
  ]);

  it('prepares one notice per learner with the guardian, and keeps code and consent when prepared again', async () => {
    const first = await prepare();
    expect(first.map(n => [n.id, n.guardianName, n.consent, n.code.length])).toEqual([
      ['2026_a', 'Mrs Phiri', 'pending', 6], ['2026_b', 'Mr Zulu', 'pending', 6], ['2026_c', 'Mr Mumba', 'pending', 6],
    ]);
    await recordConsent(first[0], 'agreed', 'Head', 'Signed by mother');
    const again = await prepareNotices(2026, [{ learnerId: 'a', fullName: 'Ann Phiri', className: 'Grade 9A', flag: flag('a', 8) }]);
    expect(again[0]).toMatchObject({ code: first[0].code, consent: 'agreed', consentVia: 'office', consentByName: 'Head', note: 'Signed by mother' });
    expect(again[0].failed).toHaveLength(8);
    expect((await listNotices(2026)).length).toBe(3);
    expect(await listNotices(2025)).toEqual([]);
  });

  it('sends the SMS: skips a learner with no phone, records failures, counts reminders', async () => {
    const notices = await prepare();
    sms.fail.add('c');
    const progress: number[] = [];
    const run = await sendNoticeSms(notices, { uid: 'ADMIN', name: 'Head' }, 'KBS', 'www.kalaboboarding.com', d => progress.push(d));
    expect(run.sent).toBe(1);
    expect(run.failed).toEqual([
      { learnerName: 'Ben Zulu', reason: 'No guardian phone number on the learner record.' },
      { learnerName: 'Cate Mumba', reason: 'Network down' },
    ]);
    expect(progress).toEqual([1, 2, 3]);
    expect(sms.calls.map(c => c.target)).toEqual([{ type: 'student', studentId: 'a' }, { type: 'student', studentId: 'c' }]);
    expect(sms.calls[0].message).toContain(`code ${notices[0].code}`);
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ smsCount: 1, smsError: null });
    expect(getDocData('repeat_notices', '2026_c')).toMatchObject({ smsSentAt: null, smsError: 'Network down' });

    const [a] = await listNotices(2026);
    await sendOfficeSms([a], { uid: 'ADMIN', name: 'Head' }, 'KBS');
    expect(sms.calls[sms.calls.length - 1].message).toContain('come to the school office');
    expect(getDocData('repeat_notices', '2026_a')!.smsCount).toBe(2);
  });

  it('parent answers on the portal with the SMS code; office answers cannot be changed there', async () => {
    const [a, , c] = await prepare();
    expect((await portalNotices(['a'])).map(n => [n.learnerName, n.consent])).toEqual([['Ann Phiri', 'pending']]);
    expect(JSON.stringify(await portalNotices(['a']))).not.toContain(a.code);

    await expect(portalConsent(['a'], 'c', 2026, c.code, 'agreed')).rejects.toThrow(/not linked/);
    await expect(portalConsent(['a'], 'a', 2026, 'WRONG1', 'agreed')).rejects.toThrow(/code is not correct/);
    const r = await portalConsent(['a'], 'a', 2026, a.code.toLowerCase(), 'refused');
    expect(r).toMatchObject({ consent: 'refused', consentVia: 'portal' });
    // The parent can change their mind on the portal…
    await portalConsent(['a'], 'a', 2026, a.code, 'agreed');
    expect(getDocData('repeat_notices', '2026_a')).toMatchObject({ consent: 'agreed', consentByName: 'Parent (portal)' });
    // …but not over what was signed at the office.
    await recordConsent({ ...a, id: '2026_a' }, 'refused', 'Head');
    await expect(portalConsent(['a'], 'a', 2026, a.code, 'agreed')).rejects.toThrow(/already recorded at the school office/);
  });
});
