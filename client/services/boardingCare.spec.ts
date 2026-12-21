// Tests for services/boardingCare.ts: roles, sick bay / exeats, bed checks, notes.
import { describe, expect, it } from 'vitest';
import {
  awayNow, bedOrder, checkLeave, checkWelfareNote, countCheck, coversAllHostels, duplicateBeds, finishProblem,
  guardianTemplate, hasBoardingDuty, isOverdue, mayManageHostels, mayWorkIn, repeatAbsentees, roleTitle, startEntries, stillMissing,
  type BedCheck, type BoardingAccess, type BoardingLeave,
} from './boardingCare';

const A = (o: Partial<BoardingAccess>): BoardingAccess => ({ isAdmin: false, isMaster: false, isAssistant: false, tutorOf: [], ...o });

describe('who may do what', () => {
  it('tutors their own hostels; master and assistant every hostel; only master and admin manage hostels', () => {
    const tutor = A({ tutorOf: ['K'] });
    expect([mayWorkIn(tutor, 'K'), mayWorkIn(tutor, 'Z'), coversAllHostels(tutor), mayManageHostels(tutor), hasBoardingDuty(tutor)]).toEqual([true, false, false, false, true]);
    const assistant = A({ isAssistant: true });
    expect([mayWorkIn(assistant, 'Z'), mayManageHostels(assistant), roleTitle(assistant)]).toEqual([true, false, 'Assistant Boarding Master']);
    const master = A({ isMaster: true });
    expect([mayManageHostels(master), roleTitle(master)]).toEqual([true, 'Boarding Master']);
    expect(hasBoardingDuty(A({}))).toBe(false);
    expect(mayWorkIn(master, null)).toBe(false);
  });
});

const leave = (o: Partial<BoardingLeave>): BoardingLeave => ({
  id: 'x', learnerId: 'a', learnerName: 'Ana', hostelId: 'K', kind: 'exeat', from: '2027-02-05T14:00', until: '2027-02-07T17:00', byName: 'Tutor', ...o,
});

describe('sick bay and exeats', () => {
  const now = new Date('2027-02-06T21:00');
  it('knows who is away and which exeats are overdue', () => {
    const list = [
      leave({ id: '1', learnerId: 'a' }),
      leave({ id: '2', learnerId: 'b', kind: 'sickbay', until: null }),
      leave({ id: '3', learnerId: 'c', returnedAt: '2027-02-06T08:00' }),
      leave({ id: '4', learnerId: 'd', from: '2027-02-08T08:00', until: '2027-02-09T08:00' }), // later
    ];
    expect([...awayNow(list, now).keys()]).toEqual(['a', 'b']);
    expect(isOverdue(list[0], now)).toBe(false);
    expect(isOverdue(list[0], new Date('2027-02-07T18:00'))).toBe(true);
    expect(isOverdue(list[1], new Date('2027-03-01'))).toBe(false); // sick bay never "overdue"
  });
  it('checks the form', () => {
    expect(checkLeave({ kind: 'exeat', from: '2027-02-05T14:00', until: '2027-02-07T17:00', reason: 'Funeral' })).toEqual([]);
    expect(checkLeave({ kind: 'exeat', from: '2027-02-05T14:00', until: '2027-02-05T13:00', reason: '' })).toEqual([
      'The return time must be after the time they leave.', 'Give the reason for the exeat.',
    ]);
    expect(checkLeave({ kind: 'sickbay', from: '2027-02-05T14:00' })).toEqual([]);
  });
});

const check = (o: Partial<BedCheck>): BedCheck => ({
  id: 'c', hostelId: 'K', hostelName: 'Kafue', startedAt: '2027-02-06T22:10', byUid: 'T', byName: 'Tutor', byRole: 'Hostel tutor', status: 'done',
  entries: {}, names: { a: 'Ana', b: 'Ben', c: 'Chola' }, ...o,
});

describe('bed checks', () => {
  it('starts with the learners who are away already excused', () => {
    const away = awayNow([leave({ learnerId: 'b', kind: 'sickbay', until: null })], new Date('2027-02-06T22:00'));
    expect(startEntries(['a', 'b', 'c'], away)).toEqual({ b: { status: 'excused', reason: 'Sick bay' } });
  });
  it('counts, and cannot finish until everyone is marked', () => {
    const c = check({ entries: { a: { status: 'in' }, b: { status: 'absent' } } });
    expect(countCheck(c)).toEqual({ total: 3, inBed: 1, absent: 1, excused: 0, unmarked: 1, stillMissing: 1 });
    expect(finishProblem(c)).toBe('1 boarder is not marked yet.');
    expect(finishProblem(check({ entries: { a: { status: 'in' }, b: { status: 'in' }, c: { status: 'excused' } } }))).toBeNull();
  });
  it('lists boarders still missing, and repeat absentees over the last checks', () => {
    const checks = [
      check({ id: '1', startedAt: '2027-02-01T22:00', entries: { a: { status: 'absent', found: true, followUp: 'Classroom' }, b: { status: 'in' }, c: { status: 'absent' } } }),
      check({ id: '2', startedAt: '2027-02-03T23:00', entries: { a: { status: 'absent' }, b: { status: 'in' }, c: { status: 'in' } } }),
      check({ id: '3', startedAt: '2027-02-05T21:30', entries: { a: { status: 'in' }, b: { status: 'in' }, c: { status: 'absent' } } }),
      check({ id: '4', status: 'open', entries: { a: { status: 'absent' } } }), // not finished: ignored
    ];
    expect(stillMissing(checks).map(m => [m.check.id, m.name])).toEqual([['3', 'Chola'], ['2', 'Ana'], ['1', 'Chola']]);
    expect(repeatAbsentees(checks).map(r => [r.name, r.absent, r.checks])).toEqual([['Ana', 2, 3], ['Chola', 2, 3]]);
    expect(repeatAbsentees(checks, { last: 2 }).map(r => r.name)).toEqual([]);
  });
});

describe('notes, SMS and beds', () => {
  it('checks welfare notes', () => {
    expect(checkWelfareNote({ category: 'homesick', text: 'Crying at night; spoke to her.' })).toEqual([]);
    expect(checkWelfareNote({ category: 'nope', text: ' ' })).toHaveLength(2);
  });
  it('has guardian message templates', () => {
    expect(guardianTemplate('unwell', 'Mutinta Mwiinga')).toMatch(/^Kalabo Boarding Secondary School: Mutinta is unwell/);
  });
  it('orders beds for walking the dorm and finds duplicate bed numbers', () => {
    const rows = [{ id: '1', fullName: 'Z', bedNumber: '10' }, { id: '2', fullName: 'A', bedNumber: null }, { id: '3', fullName: 'B', bedNumber: '2' }, { id: '4', fullName: 'C', bedNumber: 'b2' }, { id: '5', fullName: 'D', bedNumber: 'B2 ' }];
    expect(bedOrder(rows).map(r => r.id)).toEqual(['3', '1', '4', '5', '2']);
    expect([...duplicateBeds(rows)]).toEqual([['B2', ['4', '5']]]);
  });
});
