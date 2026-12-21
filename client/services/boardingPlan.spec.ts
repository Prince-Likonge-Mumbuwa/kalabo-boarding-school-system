// Tests for services/boardingPlan.ts: hostels, beds and who boards.
import { describe, expect, it } from 'vitest';
import { boardingSummary, checkHostel, chooseHostel, hostelOccupancy, hostelProblem, hostelsWithRoom, type BoardingLearner, type Hostel } from './boardingPlan';

const H: Hostel[] = [
  { id: 'h1', name: 'Mulungushi', gender: 'male', beds: 3, isActive: true },
  { id: 'h2', name: 'Kafue', gender: 'male', beds: 5, isActive: true },
  { id: 'h3', name: 'Zambezi', gender: 'female', beds: 2, isActive: true },
  { id: 'h4', name: 'Old Block', gender: 'male', beds: 50, isActive: false },
];

const L = (id: string, o: Partial<BoardingLearner>): BoardingLearner => ({ id, fullName: id, gender: 'male', classType: 'form', classLevel: 1, ...o });

const learners: BoardingLearner[] = [
  L('a', { boarding: 'boarder', hostelId: 'h1' }),
  L('b', { boarding: 'boarder', hostelId: 'h1' }),
  L('c', { boarding: 'boarder', hostelId: 'h2' }),
  L('d', { boarding: 'boarder', hostelId: 'h3', gender: 'female' }),
  L('e', { boarding: 'boarder', hostelId: 'h3', gender: 'female' }),
  L('f', { boarding: 'boarder', hostelId: 'h1', status: 'graduated' }), // left: frees the bed
  L('g', { boarding: 'day', classLevel: 2 }),
  L('h', { classLevel: 2, gender: 'female' }),
  L('i', { boarding: 'boarder', gender: 'female', classType: 'grade', classLevel: 10 }), // boarder without a hostel
];

describe('beds', () => {
  const use = hostelOccupancy(H, learners);
  it('counts active boarders only', () => {
    expect(use.get('h1')).toEqual({ used: 2, free: 1, mismatched: 0 });
    expect(use.get('h2')!.free).toBe(4);
    expect(use.get('h3')).toEqual({ used: 2, free: 0, mismatched: 0 });
  });

  it('picks the hostel of the right sex with the most free beds, never a closed or full one', () => {
    expect(chooseHostel(H, use, 'male')!.hostel.id).toBe('h2');
    expect(chooseHostel(H, use, 'male')!.reason).toBe('Kafue has the most free beds (4 of 5).');
    expect(chooseHostel(H, use, 'female')).toBeNull(); // Zambezi full
    expect(hostelsWithRoom(H, use, 'male').map(h => h.id)).toEqual(['h2', 'h1']);
  });

  it('explains why a learner cannot go into a hostel', () => {
    expect(hostelProblem(H[2], use, { gender: 'female' })).toBe('Zambezi is full (2 beds).');
    expect(hostelProblem(H[2], use, { gender: 'female', hostelId: 'h3' })).toBeNull(); // already there
    expect(hostelProblem(H[0], use, { gender: 'female' })).toBe('Mulungushi is for boys.');
    expect(hostelProblem(H[3], use, { gender: 'male' })).toBe('Old Block is closed.');
    expect(hostelProblem(undefined, use, {})).toBe('Choose a hostel.');
  });
});

describe('hostel form', () => {
  it('checks name, sex and beds', () => {
    expect(checkHostel({ name: 'Luena', gender: 'female', beds: 40 }, H)).toEqual([]);
    expect(checkHostel({ name: ' kafue ', gender: 'male', beds: 10 }, H)).toEqual(['There is already a hostel called kafue.']);
    expect(checkHostel({ name: '', gender: 'x', beds: 0 }, [])).toHaveLength(3);
    expect(checkHostel({ name: 'Kafue', gender: 'male', beds: 1 }, [], 4)).toEqual(['4 boarders are in this hostel already, so it needs at least 4 beds.']);
  });
});

describe('summary', () => {
  it('counts boarders, day scholars and not set by form/grade', () => {
    const s = boardingSummary(learners);
    expect([s.boarders, s.day, s.notSet, s.total, s.boys, s.girls, s.noHostel]).toEqual([6, 1, 1, 8, 3, 3, 1]);
    expect(s.byLevel.map(r => [r.label, r.boarders, r.day, r.notSet])).toEqual([
      ['Form 1', 5, 0, 0], ['Form 2', 0, 1, 1], ['Grade 10', 1, 0, 0],
    ]);
  });
});
