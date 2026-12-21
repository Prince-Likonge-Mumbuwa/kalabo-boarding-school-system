// Boarding care on the in-memory Firestore: roles and access, bed checks
// from start to follow-up, sick bay and exeats, welfare notes, guardian SMS.
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('firebase/firestore', async () => await import('../test/fakeFirestore'));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'T1' } }) }));
const sms = vi.hoisted(() => ({ calls: [] as any[] }));
vi.mock('@/services/smsService', () => ({ smsService: { sendAnnouncement: async (p: any) => { sms.calls.push(p); return { sent: 1, failedList: [] }; } } }));

import { resetStore, getDocData } from '../test/fakeFirestore';
import {
  addLeave, addWelfareNote, assignBoardingMaster, finishBedCheck, getBedCheck, getBoardingAccess, listBedChecks, listBoardingMasters,
  listLeave, listReferrals, listWelfareNotes, loadHostelBoarders, markReturned, recordFollowUp, saveBedCheckEntries, saveBedNumbers,
  sendGuardianSms, startBedCheck, endBoardingMaster,
} from './boardingCareService';

const admin = { uid: 'ADMIN', name: 'Head' };
const tutor = { uid: 'T1', name: 'Mr Tutor', role: 'Hostel tutor' };

beforeEach(() => {
  sms.calls = [];
  resetStore({
    hostels: { K: { name: 'Kafue', gender: 'male', beds: 10, isActive: true, tutorTeacherId: 'T1' }, Z: { name: 'Zambezi', gender: 'female', beds: 10, isActive: true } },
    learners: {
      a: { fullName: 'Abel Banda', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active', className: 'Form 1A', bedNumber: '2' },
      b: { fullName: 'Ben Phiri', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active', className: 'Form 2A' },
      c: { fullName: 'Chola Mwale', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'active' },
      old: { fullName: 'Left Learner', gender: 'male', boarding: 'boarder', hostelId: 'K', status: 'graduated' },
      d: { fullName: 'Day Scholar', gender: 'male', boarding: 'day', status: 'active' },
    },
  });
});

describe('roles and access', () => {
  it('one Boarding Master at a time; tutors are found from the hostels', async () => {
    await assignBoardingMaster({ id: 'M1', name: 'Mrs Master' }, admin);
    await assignBoardingMaster({ id: 'M2', name: 'Mr New' }, admin);
    expect((await listBoardingMasters()).map(r => [r.teacherId, r.status]).sort()).toEqual([['M1', 'ended'], ['M2', 'active']]);
    expect(await getBoardingAccess('M2', false)).toEqual({ isAdmin: false, isMaster: true, isAssistant: false, tutorOf: [] });
    expect(await getBoardingAccess('T1', false)).toMatchObject({ isMaster: false, tutorOf: ['K'] });
    await endBoardingMaster('M2', admin);
    expect((await getBoardingAccess('M2', false)).isMaster).toBe(false);
  });
});

describe('boarders and beds', () => {
  it('lists only active boarders of the hostel, and saves bed numbers', async () => {
    expect((await loadHostelBoarders('K')).map(b => b.id).sort()).toEqual(['a', 'b', 'c']);
    await saveBedNumbers({ b: ' 7 ', a: '' });
    expect([getDocData('learners', 'b')!.bedNumber, getDocData('learners', 'a')!.bedNumber]).toEqual(['7', null]);
  });
});

describe('a bed check, from start to follow-up', () => {
  it('excuses the boarder in sick bay, saves marks, finishes, and follows up the absent', async () => {
    const boarders = await loadHostelBoarders('K');
    await addLeave({ learner: boarders.find(b => b.id === 'c')!, kind: 'sickbay', from: '2020-01-01T08:00' }, tutor);
    const id = await startBedCheck({ id: 'K', name: 'Kafue' }, boarders, await listLeave('K'), tutor);
    // Starting again carries on the same unfinished check.
    expect(await startBedCheck({ id: 'K', name: 'Kafue' }, boarders, [], tutor)).toBe(id);
    let check = (await getBedCheck('K', id))!;
    expect(check.entries).toEqual({ c: { status: 'excused', reason: 'Sick bay' } });
    expect(check).toMatchObject({ status: 'open', byName: 'Mr Tutor', byRole: 'Hostel tutor' });

    await saveBedCheckEntries(check, { ...check.entries, a: { status: 'in' } });
    check = (await getBedCheck('K', id))!;
    await expect(finishBedCheck(check, check.entries)).rejects.toThrow(/1 boarder is not marked/);
    await finishBedCheck(check, { ...check.entries, b: { status: 'absent' } });
    check = (await getBedCheck('K', id))!;
    expect(check.status).toBe('done');

    await recordFollowUp(check, 'b', 'Found in the library', true);
    expect((await getBedCheck('K', id))!.entries.b).toEqual({ status: 'absent', followUp: 'Found in the library', found: true });
    await expect(recordFollowUp(check, 'a', 'x', true)).rejects.toThrow(/Only an absent boarder/);
    expect((await listBedChecks({ hostelId: 'K' })).map(c => c.id)).toEqual([id]);
    expect((await listBedChecks({ sinceIso: '2000-01-01' })).map(c => c.hostelName)).toEqual(['Kafue']);
  });

  it('a hostel with no boarders cannot be checked', async () => {
    await expect(startBedCheck({ id: 'Z', name: 'Zambezi' }, [], [], tutor)).rejects.toThrow(/no boarders/);
  });
});

describe('sick bay and exeats', () => {
  it('records an exeat once, lists those away across hostels, and marks them back', async () => {
    const a = (await loadHostelBoarders('K')).find(b => b.id === 'a')!;
    await expect(addLeave({ learner: a, kind: 'exeat', from: '2027-02-05T14:00', until: '', reason: 'x' }, tutor)).rejects.toThrow(/must be back/);
    await addLeave({ learner: a, kind: 'exeat', from: '2027-02-05T14:00', until: '2027-02-07T17:00', reason: 'Funeral' }, tutor);
    await expect(addLeave({ learner: a, kind: 'sickbay', from: '2027-02-06T08:00' }, tutor)).rejects.toThrow(/already marked on exeat/);
    const away = await listLeave();
    expect(away.map(l => [l.learnerName, l.kind, l.hostelId])).toEqual([['Abel Banda', 'exeat', 'K']]);
    await markReturned(away[0], tutor);
    expect(await listLeave()).toEqual([]);
    expect((await listLeave('K'))[0]).toMatchObject({ returnedByName: 'Mr Tutor' });
  });
});

describe('welfare notes and SMS', () => {
  it('keeps notes per hostel; referrals are listed for guidance', async () => {
    const [a] = await loadHostelBoarders('K');
    await expect(addWelfareNote({ learner: a, category: 'homesick', text: ' ' }, tutor)).rejects.toThrow(/Write the note/);
    await addWelfareNote({ learner: a, category: 'homesick', text: 'Crying at night.' }, tutor);
    await addWelfareNote({ learner: a, category: 'referral', text: 'Withdrawn for two weeks.' }, tutor);
    expect((await listWelfareNotes('K')).map(n => n.category).sort()).toEqual(['homesick', 'referral']);
    expect((await listReferrals()).map(n => [n.learnerName, n.text])).toEqual([[a.fullName, 'Withdrawn for two weeks.']]);
  });

  it('sends one SMS to the boarder\'s guardian through the SMS server', async () => {
    expect(await sendGuardianSms('a', ' Please call the school. ', tutor)).toEqual({ sent: 1, reason: undefined });
    expect(sms.calls[0]).toMatchObject({ message: 'Please call the school.', target: { type: 'student', studentId: 'a' }, senderName: 'Mr Tutor' });
    await expect(sendGuardianSms('a', 'x'.repeat(301), tutor)).rejects.toThrow(/under 300/);
  });
});
